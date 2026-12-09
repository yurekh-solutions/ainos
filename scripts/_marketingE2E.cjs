/**
 * Marketing module end-to-end — walks the marketing toolset exactly the way a
 * company uses it: research the market, write and publish, repurpose the
 * content, send it out, then let the agent keep publishing on a schedule.
 *
 * Run from the ainos folder:  node --env-file=.env scripts/_marketingE2E.cjs
 *
 * Seeds its own tenant (registration needs an emailed OTP, so the tenant is
 * written directly), funds the wallet, and removes every row it created.
 */
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { qaPassword } = require('./qaEnv.cjs');

const prisma = new PrismaClient();
const BASE = 'http://localhost:3000';
const stamp = Date.now();
const PASSWORD = qaPassword();

const TENANT = {
  email: `mkt.audit.${stamp}@ainos-test.com`,
  name: 'Marketing Auditor',
  company: `Marketing QA ${stamp}`,
};
const OTHER = {
  email: `mkt.other.${stamp}@ainos-test.com`,
  name: 'Other Tenant',
  company: `Marketing Other ${stamp}`,
};

const results = [];
let currentArea = '';

function area(name) {
  currentArea = name;
  console.log(`\n=== ${name} ===`);
}

function record(name, ok, detail = '') {
  results.push({ area: currentArea, name, ok, detail });
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}${detail ? ' — ' + detail : ''}`);
  return ok;
}

// ---------------------------------------------------------------- http ------

async function call(method, pathname, body, opts = {}) {
  const { cookie = '', timeout = 120000 } = opts;
  const started = Date.now();
  try {
    const res = await fetch(BASE + pathname, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'manual',
      signal: AbortSignal.timeout(timeout),
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* not json */ }
    return { status: res.status, json, text, ms: Date.now() - started };
  } catch (error) {
    return { status: 0, json: null, text: error.message, ms: Date.now() - started };
  }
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

async function seedTenant({ email, name, company, credits }) {
  const password = await bcrypt.hash(PASSWORD, 10);
  const row = await prisma.company.create({
    data: {
      name: company,
      companyType: 'Private Limited',
      email,
      createdBy: 'MKT-AUDIT',
      onboardingStatus: 'approved',
    },
  });
  await prisma.user.create({
    data: {
      email,
      name,
      password,
      role: 'owner',
      companyId: row.id,
      emailVerifiedAt: new Date(),
    },
  });
  await prisma.creditBalance.create({ data: { companyId: row.id, balance: credits } });
  return row;
}

async function balanceOf(companyId) {
  const wallet = await prisma.creditBalance.findUnique({ where: { companyId } });
  return wallet?.balance ?? 0;
}

const COSTS = {
  'ai-blog-generate': 25,
  'ai-blog-translate': 15,
  'seo-keyword-research': 20,
  'seo-content-ideas': 15,
  'seo-competitor': 25,
  'seo-site-audit': 30,
  'social-caption': 10,
  'lead-magnet': 20,
};

/** Asserts the wallet moved by exactly the catalog cost for that tool. */
async function expectCharge(companyId, before, key, res, label) {
  const after = await balanceOf(companyId);
  const spent = before - after;
  const expected = COSTS[key];
  return record(
    label,
    spent === expected && res.json?.creditsUsed === expected,
    `spent ${spent} credits (catalog ${expected}), reported ${res.json?.creditsUsed}, balance ${after}`,
  );
}

// ------------------------------------------------------------- helper ------

function nonEmptyString(value, min = 1) {
  return typeof value === 'string' && value.trim().length >= min;
}

function hasMarkdownHeadings(content) {
  return typeof content === 'string' && /##\s/.test(content);
}

const PLATFORM_LIMITS = {
  instagram: 2200,
  tiktok: 300,
  youtube: 5000,
  linkedin: 3000,
  twitter: 280,
  facebook: 63206,
};

// ---------------------------------------------------------------- main -----

async function main() {
  console.log(`Marketing E2E against ${BASE} — tenant ${TENANT.company}`);

  const company = await seedTenant({ ...TENANT, credits: 5000 });
  const otherCompany = await seedTenant({ ...OTHER, credits: 0 });
  let cookie = await login(TENANT.email);
  const otherCookie = await login(OTHER.email);

  const session = await call('GET', '/api/auth/session', undefined, { cookie });
  if (!session.json?.user?.email) {
    throw new Error('Login failed — cannot continue: ' + session.text.slice(0, 200));
  }
  console.log(`signed in as ${session.json.user.email}`);
  const otherSession = await call('GET', '/api/auth/session', undefined, { cookie: otherCookie });
  if (!otherSession.json?.user?.email) throw new Error('Second tenant login failed');

  // =========================================================== 1. RESEARCH
  area('1. Research the market (SEO Platform)');

  let before = await balanceOf(company.id);
  const kw = await call('POST', '/api/seo/keywords', {
    keyword: 'gst billing for small business',
    niche: 'accounting software',
  }, { cookie });
  const kwList = Array.isArray(kw.json?.keywords) ? kw.json.keywords : [];
  record('keyword research returns real keyword rows',
    kw.status === 200 && kwList.length >= 5 && nonEmptyString(kwList[0]?.keyword),
    `${kwList.length} keywords, first="${kwList[0]?.keyword ?? ''}" difficulty=${kwList[0]?.difficulty ?? '?'} (${kw.ms}ms)`);
  await expectCharge(company.id, before, 'seo-keyword-research', kw, 'keyword research bills 20 credits');

  before = await balanceOf(company.id);
  const ideas = await call('POST', '/api/seo/content-ideas', {
    niche: 'accounting software for Indian SMEs',
    keyword: 'gst invoice format',
  }, { cookie });
  const ideaList = Array.isArray(ideas.json?.ideas) ? ideas.json.ideas : [];
  record('content ideas come back with outlines',
    ideas.status === 200 && ideaList.length >= 3 && Array.isArray(ideaList[0]?.outline),
    `${ideaList.length} ideas, first="${ideaList[0]?.title ?? ''}" (${ideas.ms}ms)`);
  await expectCharge(company.id, before, 'seo-content-ideas', ideas, 'content ideas bill 15 credits');

  before = await balanceOf(company.id);
  const audit = await call('POST', '/api/seo/site-audit', { url: 'https://example.com' }, { cookie });
  const checks = Array.isArray(audit.json?.checks) ? audit.json.checks : [];
  record('site audit scores a live site and lists checks',
    audit.status === 200 && typeof audit.json?.score === 'number' && checks.length >= 8,
    `score ${audit.json?.score}/100 across ${checks.length} checks, aiSummary=${audit.json?.aiSummary ? 'yes' : 'no'} (${audit.ms}ms)`);
  await expectCharge(company.id, before, 'seo-site-audit', audit, 'site audit bills 30 credits');

  before = await balanceOf(company.id);
  const comp = await call('POST', '/api/seo/competitors', {
    yourUrl: 'https://example.com',
    competitorUrl: 'https://www.iana.org',
  }, { cookie });
  record('competitor analysis compares two real sites',
    comp.status === 200 && nonEmptyString(comp.json?.analysis, 80) && Array.isArray(comp.json?.actionPlan),
    `scraped yours=${comp.json?.scrapedYours} theirs=${comp.json?.scrapedTheirs}, plan steps=${comp.json?.actionPlan?.length ?? 0} (${comp.ms}ms)`);
  await expectCharge(company.id, before, 'seo-competitor', comp, 'competitor analysis bills 25 credits');

  // ============================================================== 2. WRITE
  area('2. Write and publish (AI Blog + Blog Agent)');

  before = await balanceOf(company.id);
  const gen = await call('POST', '/api/blog-posts/generate', {
    topic: 'How small businesses should prepare GST invoices',
    keywords: 'gst invoice format, gst billing',
    tone: 'practical',
    length: 'short',
    industry: 'accounting software',
    language: 'en',
    idempotencyKey: `mkt-${stamp}`,
  }, { cookie });
  record('blog generation accepts the brief and queues a job',
    gen.status === 200 && gen.json?.pending === true && nonEmptyString(gen.json?.jobId),
    `jobId=${gen.json?.jobId ?? 'none'} returned in ${gen.ms}ms`);

  let jobDone = null;
  if (gen.json?.jobId) {
    const deadline = Date.now() + 300000;
    let last = null;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 5000));
      const poll = await call('GET', `/api/jobs/${gen.json.jobId}`, undefined, { cookie });
      last = poll;
      const status = poll.json?.job?.status;
      if (status === 'completed' || status === 'failed') { jobDone = poll.json.job; break; }
    }
    if (!jobDone && last) {
      record('blog generation job polls to completion', false,
        `last status=${last.json?.job?.status ?? last.status}, text=${last.text.slice(0, 120)}`);
    }
  }

  const article = jobDone?.result ?? null;
  record('generated article has title, slug, content and image',
    Boolean(jobDone && article && nonEmptyString(article.title) && nonEmptyString(article.slug) &&
      nonEmptyString(article.content, 500) && nonEmptyString(article.featuredImage)),
    jobDone
      ? `status=${jobDone.status} title="${article?.title ?? ''}" words=${String(article?.content ?? '').split(/\s+/).length} seo=${article?.seoScore ?? '?'} image=${article?.featuredImage ? 'yes' : 'no'}`
      : `job ${jobDone ? jobDone.status : 'never finished'}: ${jobDone?.error ?? 'timeout'}`);
  record('generated article is structurally SEO-clean',
    Boolean(article && hasMarkdownHeadings(article.content) && /FAQ|faq|frequently/i.test(article.content) &&
      Array.isArray(article.tags) && article.tags.length >= 3),
    `h2=${hasMarkdownHeadings(article?.content)} faq=${/FAQ|faq|frequently/i.test(String(article?.content ?? ''))} tags=${article?.tags?.length ?? 0}`);

  if (article) {
    const after = await balanceOf(company.id);
    record('blog generation bills 25 credits only on success',
      before - after === 25 && article.creditsUsed === 25,
      `spent ${before - after}, reported ${article.creditsUsed}`);
  }

  let blogId = null;
  let blogSlug = null;
  if (article) {
    const saved = await call('POST', '/api/blog-posts', {
      title: article.title,
      slug: article.slug,
      excerpt: article.excerpt,
      content: article.content,
      category: article.category || 'Compliance',
      tags: article.tags,
      featuredImage: article.featuredImage,
      status: 'published',
    }, { cookie });
    blogId = saved.json?.id ?? null;
    blogSlug = saved.json?.slug ?? null;
    record('the article saves and publishes', saved.status === 201 && Boolean(blogId),
      `status=${saved.status} id=${blogId ?? 'none'} slug=${blogSlug ?? 'none'}`);

    const listed = await call('GET', '/api/blog-posts', undefined, { cookie });
    const found = (listed.json?.posts ?? []).some((p) => p.id === blogId);
    record('published article appears in the company blog list', listed.status === 200 && found,
      `${(listed.json?.posts ?? []).length} posts visible`);

    if (blogSlug) {
      const pub = await call('GET', `/api/blog-public?slug=${encodeURIComponent(blogSlug)}`);
      record('the published article is reachable on the public blog', pub.status === 200 && nonEmptyString(pub.json?.content, 100),
        `public status=${pub.status}, title="${pub.json?.title ?? ''}"`);
    }
  }

  // ========================================================= 3. REPURPOSE
  area('3. Repurpose the content (Social, Lead Magnet, Drip, Translate)');

  before = await balanceOf(company.id);
  const caption = await call('POST', '/api/social-caption', {
    topic: 'How small businesses should prepare GST invoices',
    tone: 'engaging',
    platforms: ['instagram', 'linkedin', 'twitter', 'facebook', 'youtube', 'tiktok'],
    language: 'english',
  }, { cookie });
  const caps = Array.isArray(caption.json?.platforms) ? caption.json.platforms : [];
  record('social captions are written for every selected platform',
    caption.status === 200 && caps.length === 6,
    `platforms=${caps.map((c) => c.platform).join(',') || 'none'} (${caption.ms}ms)`);
  const withinLimits = caps.every((c) => {
    const limit = PLATFORM_LIMITS[c.platform];
    return limit === undefined || (typeof c.caption === 'string' && c.caption.length <= limit);
  });
  record('each caption respects its platform character limit', caps.length > 0 && withinLimits,
    caps.map((c) => `${c.platform}:${c.caption?.length ?? 0}`).join(' '));
  record('captions carry hooks and hashtags',
    caps.length > 0 && caps.every((c) => Array.isArray(c.hashtags) && c.hashtags.length > 0),
    `hashtags first=${caps[0]?.hashtags?.slice(0, 3).join(' ')}`);
  await expectCharge(company.id, before, 'social-caption', caption, 'social captions bill 10 credits');

  if (blogId) {
    before = await balanceOf(company.id);
    const magnet = await call('POST', '/api/lead-magnet', { blogId, type: 'checklist' }, { cookie });
    const magnetParsed = (() => {
      if (magnet.status !== 200) return null;
      if (magnet.json?.data && typeof magnet.json.data === 'object') return magnet.json.data;
      try { return JSON.parse(magnet.json?.content ?? ''); } catch { return null; }
    })();
    // Either the tool delivers structured output, or it refuses without taking
    // credits. What it must never do is bill for a payload the caller cannot use.
    record('lead magnet delivers structured output or refuses cleanly',
      magnet.status === 200 ? magnetParsed !== null : magnet.status === 502,
      magnet.status === 200
        ? `type=${magnet.json?.type} keys=${magnetParsed ? Object.keys(magnetParsed).join(',') : 'none'} (${magnet.ms}ms)`
        : `status=${magnet.status} body=${(magnet.json?.error || magnet.text).slice(0, 120)} (${magnet.ms}ms)`);

    const magnetSpent = before - (await balanceOf(company.id));
    record('lead magnet bills 20 credits only for usable output',
      magnet.status === 200 ? magnetSpent === COSTS['lead-magnet'] : magnetSpent === 0,
      `spent ${magnetSpent}, status ${magnet.status}`);

    const dripBefore = await balanceOf(company.id);
    const drip = await call('POST', '/api/drip-campaign', {
      blogIds: [blogId],
      intervalDays: 2,
      campaignName: 'GST readiness course',
    }, { cookie });
    const emails = drip.json?.campaign?.emails ?? [];
    record('drip campaign is assembled from the article',
      drip.status === 200 && emails.length >= 1 && nonEmptyString(emails[0]?.subject),
      `${emails.length} emails, first="${emails[0]?.subject ?? ''}"`);
    const dripAfter = await balanceOf(company.id);
    record('drip campaign is metered like other tools',
      dripBefore - dripAfter === 10,
      dripBefore - dripAfter === 10
        ? 'charged 10 credits'
        : `charged ${dripBefore - dripAfter} credits but the catalog lists 10 for "drip-campaign"`);

    before = await balanceOf(company.id);
    const translated = await call('POST', '/api/blog-translate', { blogId, targetLang: 'hi' }, { cookie });
    record('article translates into Hindi',
      translated.status === 200 && translated.json?.success === true,
      translated.status === 200
        ? `slug=${translated.json?.slug} updated=${translated.json?.updated} (${translated.ms}ms)`
        : `status=${translated.status} body=${(translated.json?.error || translated.text).slice(0, 140)} (${translated.ms}ms)`);
    await expectCharge(company.id, before, 'ai-blog-translate', translated, 'translation bills 15 credits');

    // The wallet must not be lighter after a failed run. Charging on failure is
    // the one billing outcome a company will always notice.
    if (translated.status !== 200) {
      const after = await balanceOf(company.id);
      record('a failed translation refunds the company',
        after === before,
        `balance went ${before} -> ${after} while the request returned ${translated.status}`);
    }
  }

  // ======================================================== 4. DISTRIBUTE
  area('4. Send it out (Email Campaigns)');

  const campaign = await call('POST', '/api/email-campaigns', {
    name: 'GST readiness — March',
    subject: 'Three things before you raise a GST invoice',
    content: '<p>Hello {{name}}, here is the checklist.</p>',
    recipients: [TENANT.email],
    status: 'draft',
  }, { cookie });
  const campaignId = campaign.json?.id ?? null;
  record('email campaign is created as a draft',
    campaign.status === 201 && Boolean(campaignId) && Array.isArray(campaign.json?.recipients),
    `id=${campaignId ?? 'none'} recipients=${campaign.json?.recipients?.length ?? 0}`);

  if (campaignId) {
    const list = await call('GET', '/api/email-campaigns', undefined, { cookie });
    const rows = Array.isArray(list.json) ? list.json : [];
    record('campaign list is scoped to the company',
      list.status === 200 && rows.some((c) => c.id === campaignId),
      `${rows.length} campaigns`);

    const send = await call('PUT', `/api/email-campaigns?id=${campaignId}&action=send`, {}, { cookie });
    record('campaign send reaches the mail provider',
      send.status === 200,
      send.status === 200
        ? `sent=${send.json?.send?.sent ?? 'n/a'} failed=${send.json?.send?.failed ?? 'n/a'} status=${send.json?.status ?? '?'}`
        : `provider rejected the send: ${(send.json?.error || send.text).slice(0, 160)}`);

    const removed = await call('DELETE', `/api/email-campaigns?id=${campaignId}`, undefined, { cookie });
    record('campaign deletes cleanly', removed.status === 200 && removed.json?.success === true,
      `status=${removed.status}`);
  }

  // ======================================================= 5. BLOG AGENT
  area('5. Hand over to the agent (Blog Agent)');

  // The agent reads the page before it can plan anything, so the fixture has to
  // be a real site with real body copy. A stub page yields zero topics and the
  // schedule call then fails for the wrong reason.
  const SITE_CANDIDATES = [
    'https://www.yurekh.com',
    'https://ainossuite.com',
    'https://en.wikipedia.org/wiki/Invoice',
  ];
  let connected = null;
  let websiteId = null;
  let topics = [];
  for (const url of SITE_CANDIDATES) {
    connected = await call('POST', '/api/blog-agent/connect-website', {
      url,
      publishMethod: 'ainos',
    }, { cookie, timeout: 180000 });
    websiteId = connected.json?.website?.id ?? connected.json?.id ?? null;
    topics = connected.json?.website?.topics ?? connected.json?.topics ?? [];
    if (websiteId && Array.isArray(topics) && topics.length > 0) break;
    // A site the agent could not read has to be released before trying the next
    // one, because the account allows only one active website at a time.
    if (websiteId) {
      await call('DELETE', `/api/blog-agent/websites?id=${websiteId}`, undefined, { cookie });
      websiteId = null;
    }
  }
  record('agent connects a website and derives topics',
    connected?.status === 200 && Boolean(websiteId) && Array.isArray(topics) && topics.length > 0,
    `websiteId=${websiteId ?? 'none'} topics=${Array.isArray(topics) ? topics.length : 0}` +
      (websiteId ? '' : ` lastStatus=${connected?.status} body=${(connected?.json?.error || connected?.text || '').slice(0, 140)}`) +
      ` (${connected?.ms ?? 0}ms)`);

  if (websiteId) {
    const scheduled = await call('POST', '/api/blog-agent/schedule', {
      websiteId,
      count: 5,
    }, { cookie, timeout: 180000 });
    record('agent schedules a publishing plan',
      scheduled.status === 200,
      `status=${scheduled.status} scheduled=${scheduled.json?.scheduled ?? scheduled.json?.count ?? '?'} (${scheduled.ms}ms)` +
        (scheduled.status === 200 ? '' : ` error=${(scheduled.json?.error || scheduled.text).slice(0, 140)}`));

    const sites = await call('GET', '/api/blog-agent/websites', undefined, { cookie });
    const active = (sites.json?.websites ?? sites.json ?? []);
    const count = Array.isArray(active) ? active.length : 0;
    record('connected website is listed back to the company', sites.status === 200 && count >= 1,
      `${count} website(s) on the account`);

    // Connecting starts detached writing. Disconnect straight away so the
    // server stops queueing new articles and the tenant can be cleaned up.
    const off = await call('DELETE', `/api/blog-agent/websites?id=${websiteId}`, undefined, { cookie });
    record('agent can be disconnected again', off.status === 200,
      `status=${off.status}`);
  }

  // ====================================================== 6. INVITATIONS
  area('6. Invitations (template library)');

  const invitationPage = await call('GET', '/marketing/invitations', undefined, { cookie, timeout: 60000 });
  record('invitations screen loads for the company',
    invitationPage.status === 200 && invitationPage.text.length > 2000,
    `status=${invitationPage.status}, ${invitationPage.text.length} bytes`);

  const templateDir = path.join(__dirname, '..', 'public', 'templates');
  let templateCount = 0;
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else templateCount++;
    }
  };
  walk(templateDir);
  record('invitation template library is present', templateCount >= 50,
    `${templateCount} template files on disk`);

  // ========================================================= 7. GUARDRAILS
  area('7. Guardrails a paying company depends on');

  const guard1 = await call('POST', '/api/social-caption', { tone: 'engaging' }, { cookie });
  record('social captions reject a request with no brief', guard1.status === 400, `status=${guard1.status}`);

  const guard2 = await call('POST', '/api/blog-posts/generate', {}, { cookie });
  record('blog generation rejects an empty topic', guard2.status === 400, `status=${guard2.status}`);

  const guard3 = await call('POST', '/api/seo/competitors', { yourUrl: 'https://example.com' }, { cookie });
  record('competitor analysis requires both URLs', guard3.status === 400, `status=${guard3.status}`);

  const guard4 = await call('POST', '/api/seo/keywords', { keyword: 'gst' }, { cookie: '' });
  record('marketing tools refuse anonymous callers', guard4.status === 401, `status=${guard4.status}`);

  // Second tenant with an empty wallet: paid work must be refused before it runs.
  const broke = await call('POST', '/api/seo/keywords', { keyword: 'gst billing' }, { cookie: otherCookie });
  record('a company with no credits is stopped before the AI call',
    broke.status === 402 && broke.json?.balance === 0,
    `status=${broke.status} required=${broke.json?.creditsRequired} balance=${broke.json?.balance}`);

  // Tenant isolation: company B must not see or touch company A's content.
  if (blogId) {
    const leak = await call('GET', '/api/blog-posts', undefined, { cookie: otherCookie });
    const visible = (leak.json?.posts ?? []).some((p) => p.id === blogId);
    record('another company cannot list this company\'s posts', leak.status === 200 && !visible,
      `${(leak.json?.posts ?? []).length} posts visible to the other tenant`);

    const steal = await call('POST', '/api/lead-magnet', { blogId, type: 'checklist' }, { cookie: otherCookie });
    record('another company cannot repurpose this company\'s article',
      steal.status === 402 || steal.status === 404,
      `status=${steal.status}`);

    const edit = await call('PUT', `/api/blog-posts?id=${blogId}`, { title: 'hijacked' }, { cookie: otherCookie });
    record('another company cannot edit this company\'s article',
      edit.status === 404 || edit.status === 403,
      `status=${edit.status}`);
  }

  // ============================================================== SUMMARY
  const failed = results.filter((r) => !r.ok);
  const byArea = results.reduce((acc, r) => {
    acc[r.area] = acc[r.area] || { pass: 0, fail: 0 };
    acc[r.area][r.ok ? 'pass' : 'fail']++;
    return acc;
  }, {});

  console.log('\n================ SUMMARY ================');
  for (const [name, tally] of Object.entries(byArea)) {
    console.log(`${tally.fail === 0 ? 'OK  ' : 'FAIL'} ${name}: ${tally.pass} passed, ${tally.fail} failed`);
  }
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) {
    console.log('\nFailures to fix:');
    for (const f of failed) console.log(` - [${f.area}] ${f.name} :: ${f.detail}`);
  }

  await cleanup([company.id, otherCompany.id]);
}

async function cleanup(companyIds) {
  const ids = companyIds.filter(Boolean);
  try {
    const websites = await prisma.connectedWebsite.findMany({ where: { companyId: { in: ids } }, select: { id: true } });
    const siteIds = websites.map((w) => w.id);
    if (siteIds.length) {
      await prisma.blogSchedule.deleteMany({ where: { connectedWebsiteId: { in: siteIds } } });
      await prisma.blogSubscription.deleteMany({ where: { connectedWebsiteId: { in: siteIds } } });
      await prisma.connectedWebsite.deleteMany({ where: { id: { in: siteIds } } });
    }
    await prisma.blogSchedule.deleteMany({ where: { companyId: { in: ids } } });
    await prisma.blogPost.deleteMany({ where: { companyId: { in: ids } } });
    await prisma.emailCampaign.deleteMany({ where: { companyId: { in: ids } } });
    await prisma.creditTransaction.deleteMany({ where: { companyId: { in: ids } } });
    await prisma.creditBalance.deleteMany({ where: { companyId: { in: ids } } });
    await prisma.user.deleteMany({ where: { companyId: { in: ids } } });
    await prisma.company.deleteMany({ where: { id: { in: ids } } });
    console.log('\ncleanup done');
  } catch (error) {
    console.log('\ncleanup skipped:', error.message);
  }
}

main()
  .catch((error) => console.error('FATAL:', error.message))
  .finally(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
