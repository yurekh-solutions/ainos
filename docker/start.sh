#!/usr/bin/env bash
# Container entrypoint for AINOS.
#
# Four processes, one instance:
#   gst-scraper        -> 127.0.0.1:5001   (GSTIN lookup, captcha flow)
#   template-extractor -> 127.0.0.1:5003   (invoice PDF -> template)
#   content-studio     -> 127.0.0.1:5005   (captions, blogs, cover images)
#   Next.js app        -> $PORT            (the port the host assigns)
#
# The Python services listen on loopback only. The app calls them through
# GST_SCRAPER_URL, TEMPLATE_EXTRACTOR_URL and CONTENT_STUDIO_URL, so they
# never need a public port, a second host or a second certificate.
set -u

# Shared secret between the Next.js app and the loopback-only studio service.
# Generated per container start when the host did not provide one, exported so
# both the Python process and node server.js receive the same value.
if [ -z "${CONTENT_STUDIO_TOKEN:-}" ]; then
  CONTENT_STUDIO_TOKEN="$(od -An -N32 -tx1 /dev/urandom | tr -d ' \n')"
  export CONTENT_STUDIO_TOKEN
fi

# Keeps a side service alive without systemd (not available in a container).
# The app degrades one feature if a service is restarting; it never goes down.
run_forever() {
  local name="$1" port="$2" python="$3" dir="$4"
  while true; do
    echo "[start] ${name} on 127.0.0.1:${port}"
    ( cd "/app/${dir}" && PORT="${port}" "${python}" app.py ) || true
    echo "[start] ${name} exited - restarting in 3s"
    sleep 3
  done
}

run_forever "gst-scraper" 5001 /opt/gstenv/bin/python gst-scraper &
run_forever "template-extractor" 5003 /opt/extractenv/bin/python template-extractor &
run_forever "content-studio" 5005 /opt/studioenv/bin/python content-studio &

# The app runs in the foreground so the container lives and dies with it, which
# is what the host's health checks and restarts are watching.
exec node server.js
