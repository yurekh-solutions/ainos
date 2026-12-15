# AINOS in ONE container: the Next.js app plus three Python side services.
#
# Why one container matters: the free hosting plan gives a single always-on
# instance, and its 750 monthly instance-hours are shared across every service
# in the account. Running the GST scraper and the invoice template extractor as
# separate services drains that pool (3 x 744 h) and gets everything suspended.
# Started as child processes they cost nothing extra and are reached on
# localhost, so no second host, no public ports, no extra certificate.
FROM node:20-bookworm-slim

ENV NEXT_TELEMETRY_DISABLED=1 \
    PYTHONUNBUFFERED=1 \
    DEBIAN_FRONTEND=noninteractive

# openssl: Prisma's engine links against it. python3 + venv: the side services.
# fonts-dejavu-core: fallback font for the Content Studio cover renderer.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      openssl ca-certificates curl python3 python3-venv python3-pip fonts-dejavu-core \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Manifests first: code edits then reuse this layer instead of reinstalling.
COPY package.json package-lock.json ./
COPY prisma ./prisma
# ARM/CI parity fallback: the lockfile was written on Windows, so a strict
# install can miss platform-specific optional packages and fail the whole build.
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund
RUN npx prisma generate

COPY . .

# One virtualenv per service, because their pins disagree.
RUN python3 -m venv /opt/gstenv \
 && /opt/gstenv/bin/pip install --no-cache-dir -q -U pip \
 && /opt/gstenv/bin/pip install --no-cache-dir -q -r gst-scraper/requirements.txt
RUN python3 -m venv /opt/extractenv \
 && /opt/extractenv/bin/pip install --no-cache-dir -q -U pip \
 && /opt/extractenv/bin/pip install --no-cache-dir -q -r template-extractor/requirements.txt
RUN python3 -m venv /opt/studioenv \
 && /opt/studioenv/bin/pip install --no-cache-dir -q -U pip \
 && /opt/studioenv/bin/pip install --no-cache-dir -q -r content-studio/requirements.txt

# NEXT_PUBLIC_* values are inlined into the client bundle at build time, so they
# must be present here rather than at runtime. Production values, not secrets.
ENV NEXT_PUBLIC_APP_URL=https://ainossuite.com \
    NEXT_PUBLIC_SITE_URL=https://ainossuite.com

# The build renders pages that read configuration (site metadata, auth URLs)
# and, on some hosts, supplies these values as build arguments only when the
# Dockerfile declares them. Declaring them keeps a fresh build identical to the
# working native build, and changes nothing when they are absent.
ARG DATABASE_URL
ARG REDIS_URL
ARG NEXTAUTH_SECRET
ARG NEXTAUTH_URL=https://ainossuite.com
ENV DATABASE_URL=${DATABASE_URL} \
    REDIS_URL=${REDIS_URL} \
    NEXTAUTH_SECRET=${NEXTAUTH_SECRET} \
    NEXTAUTH_URL=${NEXTAUTH_URL}

# The build needs its own heap; the running instance does not, which is why the
# limit is set for this step only.
RUN NODE_OPTIONS=--max-old-space-size=2048 npx next build --webpack

ENV NODE_ENV=production \
    GST_SCRAPER_URL=http://127.0.0.1:5001 \
    TEMPLATE_EXTRACTOR_URL=http://127.0.0.1:5003 \
    CONTENT_STUDIO_URL=http://127.0.0.1:5005 \
    NODE_OPTIONS=--max-old-space-size=420

EXPOSE 3000
CMD ["bash", "docker/start.sh"]
