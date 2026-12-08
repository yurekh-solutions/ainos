// One-shot verification for the /billing/workspaces checkout fix (Dec 8, 2026).
// Replays the EXACT request the CRM pricing page sends on "Pay": POST
// /api/billing/workspaces { key, cycle, seats, country } with an authenticated
// session. With no Razorpay keys loaded the route must auto-activate (dev-stub).
//
//   node --env-file=.env scripts/_wsCheckoutProbe.cjs
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { qaPassword } = require('./qaEnv.cjs');

const prisma = new PrismaClient();
const BASE = 'http://localhost:3000';
let cookie = '';

const results = [];
function pass(name, detail = '') { results.push(true); console.log(`[PASS] ${name}${detail ? ' -> ' + detail : ''}`); }
function fail(name, detail = '') { results.push(false); console.log(`[FAIL] ${name}${detail ? ' -> ' + detail : ''}`); }

async function req(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual',
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text: text.slice(0, 300) };
}

async function login(email, password) {
  const csrfRes = await fetch(BASE + '/api/auth/csrf');
  const jar = {};
  for (const c of csrfRes.headers.getSetCookie()) {
    const [kv] = c.split(';'); const [k, ...v] = kv.split('='); jar[k.trim()] = v.join('=');
  }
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
  for (const c of loginRes.headers.getSetCookie()) {
    const [kv] = c.split(';'); const [k, ...v] = kv.split('='); jar[k.trim()] = v.join('=');
  }
  cookie = Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
  const sess = await req('GET', '/api/auth/session');
  return Boolean(sess.json?.user?.email);
}

(async () => {
  const stamp = Date.now();
  const email = `wsprobe${stamp}@example.com`;
  const password = qaPassword();

  // Seed the throwaway approved tenant (same shape as the regression suites).
  const company = await prisma.company.create({
    data: {
      name: `WsProbe Co ${stamp}`, companyType: 'Private Limited', email,
      phone: '9876500000', address: 'Test Address', country: 'India',
      createdBy: 'WSPROBE', onboardingStatus: 'approved',
    },
  });
  await prisma.user.create({
    data: { email, name: 'WsProbe Owner', password: await bcrypt.hash(password, 10), role: 'owner', companyId: company.id, emailVerifiedAt: new Date() },
  });

  try {
    if (!(await login(email, password))) { fail('login'); return; }
    pass('login', email);

    // The exact click the pricing page makes ([key]/page.tsx handlePay, India).
    const post = await req('POST', '/api/billing/workspaces', { key: 'crm', cycle: 'monthly', seats: 1, country: 'IN' });
    if (post.status === 200 && post.json?.ok && post.json?.directlyActivated) {
      pass('POST /api/billing/workspaces', `200 directlyActivated=true (was the 400 "Razorpay rejected the API keys")`);
    } else {
      fail('POST /api/billing/workspaces', `${post.status} ${post.text}`);
    }

    const list = await req('GET', '/api/billing/workspaces');
    const crm = (list.json?.workspaces ?? []).find((w) => w.key === 'crm');
    if (crm?.subscription?.status === 'active') {
      pass('CRM subscription active', `status=${crm.subscription.status} cycle=${crm.subscription.billingCycle}`);
    } else {
      fail('CRM subscription active', JSON.stringify(crm ?? list.text));
    }
  } finally {
    // Leave no probe rows behind.
    await prisma.workspaceSubscription.deleteMany({ where: { companyId: company.id } });
    await prisma.user.deleteMany({ where: { companyId: company.id } });
    await prisma.company.delete({ where: { id: company.id } });
    await prisma.$disconnect();
  }

  console.log(results.every(Boolean) ? '\nALL CHECKS PASSED — checkout works end to end.' : '\nSOME CHECKS FAILED');
  process.exit(results.every(Boolean) ? 0 : 1);
})();
