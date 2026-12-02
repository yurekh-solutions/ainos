# AINOS — Agentic Business Suite

Live: **https://ainossuite.com**

AINOS is a multi-tenant business platform that puts one login in front of every
business workspace: GST invoicing and accounting, CRM, HR and payroll, inventory,
POS, manufacturing, eCommerce, projects, field service, marketing automation and
AI agents. Built for Indian compliance (GST, e-invoice, e-way bill) and usable
worldwide.

## Stack

- **Next.js 16** (App Router) + React 19, TypeScript, Tailwind CSS
- **Prisma + PostgreSQL** (Aiven) and **Upstash Redis** for cache and rate limits
- **NextAuth** for Google and email/password sign-in, tenant isolation per company
- Two Python side services, both reverse-proxied through nginx:
  - `gst-scraper` (Flask, `:5001`) — GSTIN lookup and auto-fill, served at `/gst/`
  - `template-extractor` (Flask, `:5003`) — invoice template OCR, served at `/extract/`

## Run locally

```bash
npm install
cp .env.example .env      # then fill DATABASE_URL, REDIS_URL, NEXTAUTH_SECRET, ...
npx prisma generate
npm run dev
```

The dev server runs on http://localhost:3000 with the webpack pipeline
(`next dev --webpack`); Turbopack stays enabled for production builds.

## Production

A custom [`server.js`](server.js) serves the production build under PM2 behind
nginx with a Let's Encrypt certificate. `deploy/vps-setup.sh` provisions a fresh
Ubuntu host end to end (Node 20, swap, deps, Prisma, build, PM2, the two Python
services under systemd, nginx vhost, SSL).

Build on a normal machine, not on the smallest cloud shape: a 1 GB / 1-vCPU
instance thrashes swap and a full build never finishes. Ship the result instead:

```bash
npm run build:win
tar -czf - -C . .next --exclude ".next/cache*" | ssh <host> "tar -xzf - -C /srv/ainos"
ssh <host> "cd /srv/ainos && NODE_ENV=production PORT=3000 pm2 restart ainos --update-env"
```

## SEO and answer-engine readiness

- `robots.txt`, a 134-URL `sitemap.xml`, canonical URLs and hreflang (`en-IN`, `en`)
- JSON-LD for `Organization`, `WebSite`, `SoftwareApplication`, `FAQPage`
- `llms.txt` / `llms-full.txt` for AI answer engines
- IndexNow submission for Bing, Yandex, Naver and Seznam: `node scripts/submit-indexnow.cjs`

Google indexing is driven from Search Console only — it does not accept IndexNow.
