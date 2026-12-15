#!/usr/bin/env bash
# AINOS one-shot server setup for a fresh Ubuntu VPS (22.04 / 24.04).
#
#   curl -fsSL https://raw.githubusercontent.com/yurekh-solutions/ainos/main/deploy/vps-setup.sh | sudo bash
#
# What it does: Node 20, swap if RAM is small, clone the repo, install deps,
# prisma generate, production build, PM2 process, the Python side services
# (GST scraper + template extractor + content studio) under systemd, one Nginx
# server block that fronts the app (the studio is loopback-only), then SSL
# with Let's Encrypt (skipped if DNS is not pointing here yet). Safe to re-run:
# every step checks before acting.
#
# All public routes share ONE domain, so no extra DNS records or certificates:
#   /          -> Next.js app      on 127.0.0.1:3000
#   /gst/      -> GST scraper      on 127.0.0.1:5001
#   /extract/  -> template extract on 127.0.0.1:5003
#   (content studio on 127.0.0.1:5005 is reached only through the Node app's
#    /api/content-image route and server-side calls)
#
# The .env file is NOT created here. Upload it from your own machine first:
#   scp "C:\...\ainos\.env" root@<VPS_IP>:/srv/ainos/.env
set -euo pipefail

DOMAIN="ainossuite.com"
CERT_EMAIL="admin@ainossuite.com"
REPO="https://github.com/yurekh-solutions/ainos.git"
APP_DIR="/srv/ainos"
APP_USER="ainos"
APP_PORT=3000
NODE_MAJOR=20
GST_PORT=5001
EXTRACTOR_PORT=5003
STUDIO_PORT=5005

log() { printf '\n\033[1;36m>>> %s\033[0m\n' "$*"; }
warn() { printf '\n\033[1;33m!! %s\033[0m\n' "$*"; }

[ "${EUID:-1}" -eq 0 ] || { echo "Run as root:  curl ... | sudo bash"; exit 1; }
# shellcheck disable=SC1091
. /etc/os-release
log "OS: ${PRETTY_NAME:-unknown}"

log "1/9  base packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq git curl ca-certificates nginx ufw openssl \
  python3 python3-venv python3-pip build-essential fonts-dejavu-core

log "2/9  swap (only when RAM is below 4 GB)"
MEM_KB=$(awk '/MemTotal/{print $2}' /proc/meminfo)
if [ "$MEM_KB" -lt 3800000 ] && [ ! -f /swapfile ]; then
  fallocate -l 4G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=4096
  chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  warn "4 GB swap added (build will be slow but will fit)"
fi
sysctl -w vm.swappiness=20 >/dev/null || true

log "3/9  Node ${NODE_MAJOR}"
if ! command -v node >/dev/null || [ "$(node -v | cut -c2- | cut -d. -f1)" -lt "$NODE_MAJOR" ]; then
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash -
  apt-get install -y -qq nodejs
fi
node -v && npm -v

log "4/9  application user + code"
id -u "$APP_USER" >/dev/null 2>&1 || useradd -m -s /bin/bash "$APP_USER"
mkdir -p "$(dirname "$APP_DIR")"
if [ ! -d "$APP_DIR/.git" ]; then
  git clone --depth 1 "$REPO" "$APP_DIR"
else
  sudo -u "$APP_USER" git -C "$APP_DIR" fetch --depth 1 origin main
  sudo -u "$APP_USER" git -C "$APP_DIR" reset --hard origin/main
fi
chown -R "$APP_USER:$APP_USER" "$APP_DIR"

if [ ! -f "$APP_DIR/.env" ] && [ -f /root/ainos.env ]; then
  mv /root/ainos.env "$APP_DIR/.env"
  log "found /root/ainos.env - moved it into place"
fi

if [ ! -f "$APP_DIR/.env" ]; then
  cat <<MSG

$(warn ".env is missing - stopping here")

Upload it from your Windows PC (PowerShell), then run this script again:

  scp "C:\\Users\\yurek\\OneDrive\\Desktop\\yuvraj\\ainos\\.env" root@<VPS_IP>:/root/ainos.env

MSG
  exit 2
fi
chown "$APP_USER:$APP_USER" "$APP_DIR/.env"
chmod 600 "$APP_DIR/.env"

log "5/9  normalise .env (host values + required keys)"
# Trailing slash in NEXTAUTH_URL breaks OAuth redirect matching.
sed -i -E "s#^(NEXTAUTH_URL|NEXT_PUBLIC_APP_URL)=https://${DOMAIN}/+\$#\1=https://${DOMAIN}#" "$APP_DIR/.env"
grep -q '^NEXTAUTH_URL=' "$APP_DIR/.env" || echo "NEXTAUTH_URL=https://${DOMAIN}" >> "$APP_DIR/.env"
grep -q '^NEXT_PUBLIC_APP_URL=' "$APP_DIR/.env" || echo "NEXT_PUBLIC_APP_URL=https://${DOMAIN}" >> "$APP_DIR/.env"
grep -q '^NEXTAUTH_URL_BASE=' "$APP_DIR/.env" || echo "NEXTAUTH_URL_BASE=https://${DOMAIN}" >> "$APP_DIR/.env"
grep -q '^NEXT_PUBLIC_SITE_URL=' "$APP_DIR/.env" || echo "NEXT_PUBLIC_SITE_URL=https://${DOMAIN}" >> "$APP_DIR/.env"
if ! grep -q '^CRON_SECRET=' "$APP_DIR/.env"; then
  echo "CRON_SECRET=$(openssl rand -hex 32)" >> "$APP_DIR/.env"
fi
for key in DATABASE_URL NEXTAUTH_SECRET GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET REDIS_URL; do
  grep -q "^${key}=" "$APP_DIR/.env" || warn "missing in .env: ${key}"
done
# The Python services live on this host (or loopback for the studio). Pointing
# them at the old Render hosts would make GST lookup, template extraction and
# content generation fail, so set them.
sed -i -E '/^(GST_SCRAPER_URL|TEMPLATE_EXTRACTOR_URL|CONTENT_STUDIO_URL)=/d' "$APP_DIR/.env"
echo "GST_SCRAPER_URL=https://${DOMAIN}/gst" >> "$APP_DIR/.env"
echo "TEMPLATE_EXTRACTOR_URL=https://${DOMAIN}/extract" >> "$APP_DIR/.env"
echo "CONTENT_STUDIO_URL=http://127.0.0.1:${STUDIO_PORT}" >> "$APP_DIR/.env"
# Shared secret for the loopback-only studio service. Generated once and kept
# in both env files (mode 600, git-ignored); the service rejects requests
# without it and never gets a public Nginx route or open firewall port.
if ! grep -q '^CONTENT_STUDIO_TOKEN=' "$APP_DIR/.env"; then
  echo "CONTENT_STUDIO_TOKEN=$(openssl rand -hex 32)" >> "$APP_DIR/.env"
fi
STUDIO_TOKEN=$(grep -m1 '^CONTENT_STUDIO_TOKEN=' "$APP_DIR/.env" | cut -d= -f2-)
mkdir -p "$APP_DIR/content-studio"
touch "$APP_DIR/content-studio/.env"
sed -i -E '/^CONTENT_STUDIO_TOKEN=/d' "$APP_DIR/content-studio/.env"
echo "CONTENT_STUDIO_TOKEN=${STUDIO_TOKEN}" >> "$APP_DIR/content-studio/.env"
chown "$APP_USER:$APP_USER" "$APP_DIR/content-studio" "$APP_DIR/content-studio/.env"
chmod 600 "$APP_DIR/content-studio/.env"

log "6/9  dependencies + Prisma client + production build"
sudo -u "$APP_USER" bash -lc "cd '$APP_DIR' && npm ci --no-audit --no-fund" \
  || sudo -u "$APP_USER" bash -lc "cd '$APP_DIR' && npm install --no-audit --no-fund"
# npm ci can refuse on ARM64 when the lockfile was written on Windows, because a
# few optional native packages were never recorded for this platform. The
# plain install fallback resolves them instead of failing the whole deploy.
sudo -u "$APP_USER" bash -lc "cd '$APP_DIR' && npx prisma generate"
HEAP=$([ "$MEM_KB" -lt 3800000 ] && echo 3072 || echo 4096)
log "     build with NODE_OPTIONS=--max-old-space-size=${HEAP} (10-25 min on small VPS)"
sudo -u "$APP_USER" bash -lc "cd '$APP_DIR' && NODE_OPTIONS=--max-old-space-size=${HEAP} npx next build --webpack"

log "7/9  Python side services (GST scraper + template extractor + content studio)"
# Each service gets its own virtualenv and a systemd unit that restarts it
# automatically, so they survive reboots and crashes - no manual step ever.
install_python_service() {
  local unit="$1" dir="$2" port="$3" desc="$4"
  if [ ! -f "$APP_DIR/$dir/app.py" ]; then
    warn "$dir/app.py not found - skipping $unit"
    return
  fi
  if [ ! -x "$APP_DIR/$dir/.venv/bin/python" ]; then
    sudo -u "$APP_USER" python3 -m venv "$APP_DIR/$dir/.venv" \
      || python3 -m venv "$APP_DIR/$dir/.venv"
  fi
  sudo -u "$APP_USER" "$APP_DIR/$dir/.venv/bin/pip" install -q -U pip
  sudo -u "$APP_USER" "$APP_DIR/$dir/.venv/bin/pip" install -q -r "$APP_DIR/$dir/requirements.txt" \
    || warn "$dir: pip install reported an error - check: journalctl -u $unit -n 40"
  chown -R "$APP_USER:$APP_USER" "$APP_DIR/$dir/.venv"

  cat > "/etc/systemd/system/${unit}.service" <<UNIT
[Unit]
Description=${desc}
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=${APP_USER}
WorkingDirectory=${APP_DIR}/${dir}
Environment=PORT=${port}
Environment=PYTHONUNBUFFERED=1
EnvironmentFile=-${APP_DIR}/${dir}/.env
ExecStart=${APP_DIR}/${dir}/.venv/bin/python ${APP_DIR}/${dir}/app.py
Restart=always
RestartSec=3
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
UNIT

  systemctl daemon-reload
  systemctl enable "$unit" >/dev/null 2>&1 || true
  systemctl restart "$unit" >/dev/null 2>&1 \
    || warn "$unit did not start - journalctl -u $unit -n 40"
}
install_python_service ainos-gst gst-scraper "$GST_PORT" "AINOS GST scraper"
install_python_service ainos-extractor template-extractor "$EXTRACTOR_PORT" "AINOS invoice template extractor"
install_python_service ainos-studio content-studio "$STUDIO_PORT" "AINOS content studio"
sleep 4
curl -fsS "http://127.0.0.1:${GST_PORT}/api/v1/health" >/dev/null 2>&1 \
  && echo "  gst-scraper answering on ${GST_PORT}" \
  || warn "gst-scraper is not answering on ${GST_PORT} (journalctl -u ainos-gst -n 40)"
curl -fsS "http://127.0.0.1:${EXTRACTOR_PORT}/api/v1/health" >/dev/null 2>&1 \
  && echo "  extractor answering on ${EXTRACTOR_PORT}" \
  || warn "extractor is not answering on ${EXTRACTOR_PORT} (journalctl -u ainos-extractor -n 40)"
curl -fsS -H "X-Studio-Token: ${STUDIO_TOKEN}" "http://127.0.0.1:${STUDIO_PORT}/api/v1/health" >/dev/null 2>&1 \
  && echo "  content-studio answering on ${STUDIO_PORT}" \
  || warn "content-studio is not answering on ${STUDIO_PORT} (journalctl -u ainos-studio -n 40)"

log "8/9  PM2 process"
command -v pm2 >/dev/null || npm i -g pm2 >/dev/null 2>&1
sudo -u "$APP_USER" bash -lc "cd '$APP_DIR' && PORT=${APP_PORT} pm2 delete ainos >/dev/null 2>&1 || true"
sudo -u "$APP_USER" bash -lc "cd '$APP_DIR' && PORT=${APP_PORT} pm2 start server.js --name ainos --update-env"
sudo -u "$APP_USER" bash -lc "pm2 save"
env PATH="$PATH:/usr/bin" pm2 startup systemd -u "$APP_USER" --hp "/home/$APP_USER" >/dev/null || true
sleep 3
curl -fsS "http://127.0.0.1:${APP_PORT}/api/ping" && echo "  <- app is answering on 127.0.0.1:${APP_PORT}"

log "9/9  Nginx + firewall"
cat > /etc/nginx/sites-available/ainos <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN} www.${DOMAIN};

    client_max_body_size 30M;

    # GST scraper. The trailing slash on proxy_pass strips the /gst prefix, so
    # the Flask app still sees its own /api/v1/... paths unchanged.
    location /gst/ {
        proxy_pass http://127.0.0.1:${GST_PORT}/;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 180s;
    }

    # Invoice template extractor (accepts PDF uploads, so a larger body limit).
    location /extract/ {
        proxy_pass http://127.0.0.1:${EXTRACTOR_PORT}/;
        client_max_body_size 30M;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }

    location / {
        proxy_pass http://127.0.0.1:${APP_PORT};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }
}
NGINX
ln -sf /etc/nginx/sites-available/ainos /etc/nginx/sites-enabled/ainos
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
ufw allow OpenSSH >/dev/null 2>&1 || true
ufw allow 'Nginx Full' >/dev/null 2>&1 || true
ufw --force enable >/dev/null 2>&1 || true

# Oracle Cloud's Ubuntu images carry their own iptables ruleset that drops 80/443
# no matter what the cloud security list says. Missing this looks exactly like a
# DNS failure: the site is unreachable while everything reports healthy locally.
# Idempotent, and harmless on hosts that do not do this.
if command -v iptables >/dev/null 2>&1; then
  for port in 80 443; do
    if ! iptables -C INPUT -p tcp --dport "$port" -j ACCEPT 2>/dev/null; then
      iptables -I INPUT 5 -m state --state NEW -p tcp --dport "$port" -j ACCEPT 2>/dev/null \
        || iptables -I INPUT -m state --state NEW -p tcp --dport "$port" -j ACCEPT
      log "     opened tcp/${port} in iptables"
    fi
  done
  if command -v netfilter-persistent >/dev/null 2>&1; then
    netfilter-persistent save >/dev/null 2>&1 || true
  elif [ -d /etc/iptables ]; then
    iptables-save > /etc/iptables/rules.v4 2>/dev/null || true
  fi
fi

POINTED_HERE=$(getent hosts "$DOMAIN" | awk '{print $1}' | head -n1 || true)
PUBLIC_IP=$(curl -fsS https://api.ipify.org || echo -)
if [ "$POINTED_HERE" = "$PUBLIC_IP" ]; then
  log "DNS already points here - requesting SSL"
  apt-get install -y -qq certbot python3-certbot-nginx
  certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --agree-tos -m "$CERT_EMAIL" --non-interactive --redirect || warn "certbot failed - re-run: certbot --nginx -d ${DOMAIN} -d www.${DOMAIN}"
else
  warn "DNS for ${DOMAIN} resolves to ${POINTED_HERE:-nothing}, not this server (${PUBLIC_IP:-unknown})."
  warn "Point the GoDaddy A record here and DELETE the old GoDaddy Node.js app, then run:"
  warn "  certbot --nginx -d ${DOMAIN} -d www.${DOMAIN}"
fi

log "Done"
echo "  app dir : $APP_DIR"
echo "  process : pm2 status   |   logs: pm2 logs ainos"
echo "  python  : systemctl status ainos-gst ainos-extractor ainos-studio"
echo "  health  : curl -s http://127.0.0.1:${APP_PORT}/api/health"
