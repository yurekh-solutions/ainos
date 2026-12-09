/**
 * Does the article the AI screen hands you actually save?
 *
 * The blog screen keeps the generated object in state and posts it back whole:
 *   JSON.stringify({ ...generated, status: 'published' })
 * where `generated` is exactly what the job returned. /api/blog-posts then does
 *   data: { ...body, slug, companyId, author }
 * so every key on the generated object has to be a real BlogPost column.
 *
 * This replays that payload byte-for-byte, then the same payload with the
 * analysis-only keys removed, so a failure can be pinned on a specific field.
 *
 * Run from the ainos folder:  node --env-file=.env scripts/_blogSavePayload.cjs
 */
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { qaPassword } = require('./qaEnv.cjs');

const prisma = new PrismaClient();
const BASE = 'http://localhost:3000';
const stamp = Date.now();
const PASSWORD = qaPassword();
const EMAIL = `blog.payload.${stamp}@ainos-test.com`;

async function call(method, pathname, body, cookie = '') {
  const res = await fetch(BASE + pathname, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual',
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
  const absorb = (h) => {
    for (const entry of h.getSetCookie()) {
      const [kv] = entry.split(';');
      const [k, ...v] = kv.split('=');
      jar[k.trim()] = v.join('=');
    }
  };
  absorb(csrfRes.headers);
  const header = () => Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
  const res = await fetch(BASE + '/api/auth/callback/credentials', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: header() },
    body: new URLSearchParams({
      csrfToken, email, password: PASSWORD, callbackUrl: BASE + '/dashboard', json: 'true',
    }),
    redirect: 'manual',
  });
  absorb(res.headers);
  return header();
}

async function main() {
  const company = await prisma.company.create({
    data: {
      name: `Blog Payload ${stamp}`, companyType: 'Private Limited', email: EMAIL,
      createdBy: 'BLOG-PAYLOAD', onboardingStatus: 'approved',
    },
  });
  await prisma.user.create({
    data: {
      email: EMAIL, name: 'Blog Payload', password: await bcrypt.hash(PASSWORD, 10),
      role: 'owner', companyId: company.id, emailVerifiedAt: new Date(),
    },
  });
  await prisma.creditBalance.create({ data: { companyId: company.id, balance: 500 } });
  const cookie = await login(EMAIL);

  const session = await call('GET', '/api/auth/session', undefined, cookie);
  if (!session.json?.user?.email) throw new Error('login failed');
  console.log(`signed in as ${EMAIL}\n`);

  // Shape returned by the 'blog_generate' job handler (src/lib/blog-generate-job.ts
  // returns { ...result, creditsUsed, creditsBalance }), which the screen stores
  // in `generated` verbatim and then spreads into the save request.
  const generated = {
    title: 'GST Invoice Format: A Field Guide for Small Businesses',
    slug: `gst-invoice-format-${stamp}`,
    excerpt: 'A practical walkthrough of the fields a GST invoice needs, in the order you fill them, so a small business raises one that holds up under review.',
    content: '## Why the format matters\n\nAn invoice is the document that decides whether input credit is allowed.\n\n## The fields\n\n- Legal name\n- GSTIN\n- Invoice number\n\n## FAQ\n\n**Is a serial number required?** Yes, consecutive within a financial year.\n\n---\n\n**Share this article:** #GST #Invoice',
    tags: ['gst', 'invoice', 'compliance', 'small-business', 'billing', 'india', 'tax'],
    category: 'Compliance',
    featuredImage: 'https://images.pexels.com/photos/6863183/pexels-photo-6863183.jpeg',
    seoScore: 80,
    seoTips: ['Add FAQ section for AI citation (AEO)'],
    creditsUsed: 25,
    creditsBalance: 475,
  };

  console.log('--- 1. payload exactly as the blog screen posts it ---');
  const asIs = await call('POST', '/api/blog-posts', { ...generated, status: 'published', publishedAt: new Date().toISOString() }, cookie);
  console.log(`status=${asIs.status}`);
  console.log(`body=${(asIs.json?.error || asIs.text).slice(0, 400)}\n`);

  console.log('--- 2. same payload, analysis-only keys removed ---');
  const { seoScore, seoTips, creditsUsed, creditsBalance, ...saveable } = generated;
  const stripped = await call('POST', '/api/blog-posts', { ...saveable, slug: `${saveable.slug}-b`, status: 'published', publishedAt: new Date().toISOString() }, cookie);
  console.log(`status=${stripped.status}`);
  console.log(`body=${stripped.status === 201 ? `saved id=${stripped.json?.id}` : (stripped.json?.error || stripped.text).slice(0, 400)}\n`);

  console.log('--- verdict ---');
  if (asIs.status !== 201 && stripped.status === 201) {
    console.log('The screen payload fails while the same article saves once the analysis');
    console.log('keys are dropped: publish-from-AI-screen is broken by the extra fields.');
  } else if (asIs.status === 201) {
    console.log('The screen payload saves. No defect here.');
  } else {
    console.log('Both payloads fail, so the problem is not the analysis keys.');
  }

  await prisma.blogPost.deleteMany({ where: { companyId: company.id } });
  await prisma.blogSchedule.deleteMany({ where: { companyId: company.id } });
  await prisma.creditBalance.deleteMany({ where: { companyId: company.id } });
  await prisma.user.deleteMany({ where: { companyId: company.id } });
  await prisma.company.delete({ where: { id: company.id } });
  console.log('\ncleanup done');
}

main()
  .catch((e) => console.error('FATAL:', e.message))
  .finally(async () => { await prisma.$disconnect(); process.exit(0); });
