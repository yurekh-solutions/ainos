// Submit every URL in the live sitemap to IndexNow.
//
// IndexNow is honoured by Bing, Yandex, Naver and Seznam instantly - it is the
// only free way to get an unindexed site into a search engine within hours.
// Google does NOT use IndexNow: it only accepts Search Console submissions, so
// a Search Console property + sitemap submission stays a manual step.
//
// Usage:  node scripts/submit-indexnow.cjs [--dry-run]
const path = require('path');

const SITE = 'https://ainossuite.com';
const HOST = 'ainossuite.com';
const KEY_FILE = 'a7f3c9e14b2d68f05c3a9d7e6b4182f0.txt';
const KEY = path.basename(KEY_FILE, '.txt');
const ENDPOINTS = [
  'https://api.indexnow.org/indexnow',
  'https://www.bing.com/indexnow',
];

async function main() {
  const dryRun = process.argv.includes('--dry-run');

  const keyRes = await fetch(`${SITE}/${KEY_FILE}`);
  const served = (await keyRes.text()).trim();
  if (!keyRes.ok || served !== KEY) {
    throw new Error(
      `key file ${SITE}/${KEY_FILE} must serve exactly "${KEY}" (got ${keyRes.status}: "${served.slice(0, 60)}")`,
    );
  }

  const sitemapRes = await fetch(`${SITE}/sitemap.xml`);
  if (!sitemapRes.ok) throw new Error(`sitemap returned ${sitemapRes.status}`);
  const xml = await sitemapRes.text();
  const urls = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
  if (urls.length === 0) throw new Error('sitemap has no <loc> entries');

  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: `${SITE}/${KEY_FILE}`,
    urlList: urls,
  };

  console.log(`key verified, ${urls.length} urls from sitemap`);
  if (dryRun) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  for (const endpoint of ENDPOINTS) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
    });
    // 200 = accepted, 202 = accepted but key still being validated.
    console.log(`${endpoint} -> ${res.status} ${res.statusText}`);
  }
}

main().catch((err) => {
  console.error('indexnow failed:', err.message);
  process.exit(1);
});
