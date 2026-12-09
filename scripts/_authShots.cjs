// Screenshots the signed-in billing surfaces for visual review.
// Seeds a throwaway approved tenant (same shape as the regression suites),
// signs in, hands the session cookie to scripts/_shots.cjs, then removes the
// tenant so nothing is left behind.
//
//   node --env-file=.env scripts/_authShots.cjs [--width=1440] [routes...]
//   BASE=http://127.0.0.1:3001 ... to point at another port.
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { qaPassword } = require('./qaEnv.cjs');

const prisma = new PrismaClient();
const BASE = (process.env.BASE || 'http://127.0.0.1:3000').replace(/\/$/, '');
const COOKIE_FILE = path.join(__dirname, '..', '_auth-cookie.txt');

const argv = process.argv.slice(2);
const width = (argv.find((a) => a.startsWith('--width=')) || '--width=1440').split('=')[1];
// Turbopack compiles a route on first hit in dev, so give the page time to paint.
const settle = (argv.find((a) => a.startsWith('--settle=')) || '--settle=4000').split('=')[1];
const routes = argv.filter((a) => !a.startsWith('--'));
const targets = routes.length ? routes : ['/dashboard', '/billing/workspaces/crm'];
// --trial seeds a running trial: every workspace is open through the plan, which
// is the state where a card must say "Included" instead of selling it again.
const withTrial = argv.includes('--trial');
// Framing flags go straight to the shot runner (--scrollTo=<heading>).
const framing = argv.filter((a) => a.startsWith('--scrollTo=') || a.startsWith('--height='));
const frameSection = framing.some((a) => a.startsWith('--scrollTo='));

let cookie = '';

async function api(method, url, body) {
  const res = await fetch(BASE + url, {
    method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual',
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* html */ }
  return { status: res.status, json, text };
}

function absorb(res, jar) {
  for (const c of res.headers.getSetCookie()) {
    const [pair] = c.split(';');
    const i = pair.indexOf('=');
    if (i > 0) jar[pair.slice(0, i).trim()] = pair.slice(i + 1);
  }
}

async function login(email, password) {
  const jar = {};
  const csrfRes = await fetch(BASE + '/api/auth/csrf');
  absorb(csrfRes, jar);
  const csrf = (await csrfRes.json()).csrfToken;
  const loginRes = await fetch(BASE + '/api/auth/callback/credentials', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; '),
    },
    body: new URLSearchParams({ csrfToken: csrf, email, password, callbackUrl: BASE + '/dashboard', json: 'true' }),
    redirect: 'manual',
  });
  absorb(loginRes, jar);
  cookie = Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
  const session = await api('GET', '/api/auth/session');
  return Boolean(session.json?.user?.email);
}

(() => {
  (async () => {
    const stamp = Date.now();
    const email = `shots${stamp}@example.com`;
    const password = qaPassword();

    const company = await prisma.company.create({
      data: {
        name: `Shots Co ${stamp}`, companyType: 'Private Limited', email,
        phone: '9876500000', address: 'Test Address', country: 'India',
        createdBy: 'SHOTS', onboardingStatus: 'approved',
        // Self-serve tenants start with nothing open, which is the locked
        // "Add a workspace" view this script exists to capture.
        aLaCarteEnabled: true,
      },
    });
    await prisma.user.create({
      data: {
        email, name: 'Shots Owner', password: await bcrypt.hash(password, 10),
        role: 'owner', companyId: company.id, emailVerifiedAt: new Date(),
      },
    });
    if (withTrial) {
      await prisma.subscription.create({
        data: {
          companyId: company.id, plan: 'starter', planName: 'AINOS Starter',
          status: 'trialing', startDate: new Date(),
          trialEndsAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        },
      });
    }

    try {
      if (!(await login(email, password))) throw new Error('login failed');
      fs.writeFileSync(COOKIE_FILE, cookie);

      // Country is money only: moving the market must leave every workspace's
      // own access exactly as it was.
      const readAccess = async (label) => {
        const [bill, ws] = await Promise.all([
          api('GET', '/api/billing'),
          api('GET', '/api/billing/workspaces'),
        ]);
        const rows = ws.json?.workspaces ?? [];
        console.log(`[country] ${label} market=${bill.json?.billingCountry} open=${rows.filter((w) => w.open).length}/${rows.length} paid=${rows.filter((w) => w.subscription?.status === 'active').length}`);
      };
      await readAccess('before');
      const moved = await api('PUT', '/api/company', { country: 'United States', currency: 'USD' });
      if (moved.status !== 200) console.log(`[country] switch failed ${moved.status} ${moved.text.slice(0, 120)}`);
      await readAccess('after ');

      for (const route of targets) {
        const page = await api('GET', route);
        console.log(`[page] ${route} -> ${page.status} (${page.text.length} chars head)`);
      }

      execFileSync(process.execPath, [
        path.join(__dirname, '_shots.cjs'),
        `--width=${width}`,
        `--settle=${settle}`,
        ...(frameSection ? [] : ['--full']),
        ...framing,
        `--cookie=${COOKIE_FILE}`,
        ...targets,
      ], { stdio: 'inherit', cwd: path.join(__dirname, '..') });
    } finally {
      await prisma.workspaceSubscription.deleteMany({ where: { companyId: company.id } });
      await prisma.subscription.deleteMany({ where: { companyId: company.id } });
      await prisma.user.deleteMany({ where: { companyId: company.id } });
      await prisma.company.delete({ where: { id: company.id } });
      await prisma.$disconnect();
      if (fs.existsSync(COOKIE_FILE)) fs.unlinkSync(COOKIE_FILE);
    }
  })().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
})();
