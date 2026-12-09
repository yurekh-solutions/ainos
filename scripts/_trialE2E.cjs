/**
 * Trial end-to-end — proves the 14-day trial is real, not copy on a screen.
 *
 *   1. Seed a company inside its trial and check the whole suite is open.
 *   2. Move the trial end into the past and check the tools lock.
 *
 * Run from the ainos folder:  node --env-file=.env scripts/_trialE2E.cjs
 */
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { qaPassword } = require('./qaEnv.cjs');

const prisma = new PrismaClient();
const BASE = 'http://localhost:3000';
const stamp = Date.now();
const PASSWORD = qaPassword();
const DAY = 24 * 60 * 60 * 1000;

const GATED_SLUG = 'autoBlog';
const results = [];

function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}${detail ? ' — ' + detail : ''}`);
  return ok;
}

async function call(method, pathname, body, cookie = '') {
  const res = await fetch(BASE + pathname, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual',
    signal: AbortSignal.timeout(60000),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: res.status, json, text };
}

async function login(email) {
  const csrfRes = await fetch(BASE + '/api/auth/csrf');
  const { csrfToken } = await csrfRes.json();
  const jar = {};
  const absorb = (headers) => {
    for (const entry of headers.getSetCookie()) {
      const [kv] = entry.split(';');
      const [key, ...value] = kv.split('=');
      jar[key.trim()] = value.join('=');
    }
  };
  absorb(csrfRes.headers);
  const header = () => Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
  const res = await fetch(BASE + '/api/auth/callback/credentials', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: header() },
    body: new URLSearchParams({
      csrfToken,
      email,
      password: PASSWORD,
      callbackUrl: BASE + '/dashboard',
      json: 'true',
    }),
    redirect: 'manual',
  });
  absorb(res.headers);
  return header();
}

/** A gated tool's entry from the catalogue listing the tool screen reads. */
async function gatedTool(cookie) {
  const res = await call('GET', '/api/tools', undefined, cookie);
  const list = Array.isArray(res.json) ? res.json : [];
  return list.find((t) => t.slug === GATED_SLUG) || null;
}

(async () => {
  const email = `trial.audit.${stamp}@ainos-test.com`;
  let companyId = null;
  let madeTool = false;

  try {
    // -------- seed a tenant that is three days into its trial --------
    const password = await bcrypt.hash(PASSWORD, 10);
    const company = await prisma.company.create({
      data: {
        name: `Trial QA ${stamp}`,
        companyType: 'Private Limited',
        email,
        createdBy: 'TRIAL-AUDIT',
        onboardingStatus: 'approved',
        // What register-company writes for a self-serve signup.
        aLaCarteEnabled: true,
        autoBlog: 1, invoiceGen: 1, crmAccess: 1, inventoryMgmt: 1,
        hrPayroll: 1, emailMarketing: 1, aiAssistant: 1, websiteGen: 1,
        subscriptionStatus: 'trialing',
      },
    });
    companyId = company.id;

    await prisma.user.create({
      data: { email, name: 'Trial Auditor', password, role: 'owner', companyId, emailVerifiedAt: new Date() },
    });
    await prisma.creditBalance.create({ data: { companyId, balance: 100 } });

    const trialEndsAt = new Date(Date.now() + 11 * DAY); // day 3 of 14
    await prisma.subscription.create({
      data: { companyId, plan: 'one', status: 'trialing', trialEndsAt },
    });

    // The catalogue may or may not ship this slug; own it only if we add it.
    const existingTool = await prisma.tool.findUnique({ where: { slug: GATED_SLUG } });
    if (!existingTool) {
      await prisma.tool.create({
        data: { name: 'Auto Blog', slug: GATED_SLUG, category: 'marketing', creditCost: 25, isActive: true },
      });
      madeTool = true;
    }

    const cookie = await login(email);

    // -------- inside the trial --------
    const billing = await call('GET', '/api/billing', undefined, cookie);
    const plan = billing.json?.plan || {};
    record('binding: subscription reads as trialing', billing.json?.subscription?.status === 'trialing',
      `status=${billing.json?.subscription?.status}`);
    record('inside the trial: state is "trial" and live', plan.state === 'trial' && plan.live === true,
      `state=${plan.state} live=${plan.live}`);
    record('inside the trial: the whole suite is unlocked', plan.fullSuite === true, `fullSuite=${plan.fullSuite}`);
    record('inside the trial: 11 days left of the 14', plan.daysLeft === 11, `daysLeft=${plan.daysLeft}`);

    const open = await gatedTool(cookie);
    record('inside the trial: a gated tool is open at premium level',
      open?.accessible === true && open?.level === 3, `level=${open?.level} accessible=${open?.accessible}`);

    // -------- day 15: the trial end moves into the past --------
    await prisma.subscription.updateMany({
      where: { companyId },
      data: { trialEndsAt: new Date(Date.now() - DAY) },
    });

    const ended = await call('GET', '/api/billing', undefined, cookie);
    const endedPlan = ended.json?.plan || {};
    record('after 14 days: state is "expired"', endedPlan.state === 'expired', `state=${endedPlan.state}`);
    record('after 14 days: flagged as an ended trial', endedPlan.trialEnded === true, `trialEnded=${endedPlan.trialEnded}`);
    record('after 14 days: no days left', endedPlan.daysLeft === 0, `daysLeft=${endedPlan.daysLeft}`);

    const locked = await gatedTool(cookie);
    record('after 14 days: the gated tool is locked in the listing',
      locked?.accessible === false && locked?.level === 0, `level=${locked?.level} accessible=${locked?.accessible}`);

    const run = await call('POST', '/api/tools/execute', { toolSlug: GATED_SLUG, input: {} }, cookie);
    record('after 14 days: running the tool is refused with 402',
      run.status === 402, `status=${run.status} error=${(run.json?.error || '').slice(0, 80)}`);
    record('after 14 days: the refusal names the trial',
      /trial has ended/i.test(run.json?.error || ''), `error=${run.json?.error || ''}`);

    // -------- the billing screen data survives the lock --------
    const sub = await prisma.subscription.findFirst({ where: { companyId } });
    record('the trial row is kept, so the screen can still show the plan',
      Boolean(sub && sub.trialEndsAt), `status=${sub?.status} trialEndsAt=${sub?.trialEndsAt?.toISOString?.()}`);
  } catch (error) {
    record('script completed without throwing', false, error.message);
  } finally {
    if (companyId) {
      await prisma.subscription.deleteMany({ where: { companyId } }).catch(() => {});
      await prisma.creditBalance.deleteMany({ where: { companyId } }).catch(() => {});
      await prisma.user.deleteMany({ where: { companyId } }).catch(() => {});
      await prisma.company.delete({ where: { id: companyId } }).catch(() => {});
    }
    if (madeTool) await prisma.tool.deleteMany({ where: { slug: GATED_SLUG } }).catch(() => {});
    await prisma.$disconnect();

    const passed = results.filter((r) => r.ok).length;
    console.log(`\n${passed}/${results.length} checks passed`);
    process.exit(results.every((r) => r.ok) ? 0 : 1);
  }
})();
