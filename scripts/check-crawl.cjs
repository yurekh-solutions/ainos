#!/usr/bin/env node
/**
 * Full crawl audit for the production site.
 *
 * Fetches every URL in sitemap.xml and asserts the things Google actually
 * checks: 200 status, indexable, self-referencing canonical, a title, a meta
 * description and JSON-LD. Then checks the surrounding surface — sitemap
 * hygiene, robots.txt conflicts, soft 404s and duplicate URL shapes.
 *
 * Exit code 1 if any sitemap URL fails, so it can gate a deploy.
 *
 *   node scripts/check-crawl.cjs
 *   node scripts/check-crawl.cjs https://staging.example.com
 */

const SITE = (process.argv[2] || process.env.SITE_URL || 'https://ainossuite.com').replace(/\/+$/, '');
const CONCURRENCY = 6;
const TIMEOUT = 40000;
const UA = 'Mozilla/5.0 (compatible; AINOS-CrawlCheck/2.0; +' + SITE + ')';

const esc = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");

async function get(url, { manual = false } = {}) {
  const res = await fetch(url, {
    headers: { 'user-agent': UA, accept: '*/*' },
    redirect: manual ? 'manual' : 'follow',
    signal: AbortSignal.timeout(TIMEOUT),
  });
  return { status: res.status, location: res.headers.get('location'), finalUrl: res.url, redirected: res.redirected, ctype: res.headers.get('content-type') || '', xRobots: res.headers.get('x-robots-tag'), text: await res.text() };
}

function attr(tag, name) {
  const m = tag.match(new RegExp('\\b' + name + '\\s*=\\s*["\']([^"\']*)["\']', 'i'));
  return m ? m[1] : null;
}

function tags(html, name) {
  const out = [];
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const n = attr(m[0], 'name') || attr(m[0], 'http-equiv') || attr(m[0], 'property');
    if (n && n.toLowerCase() === name) out.push(attr(m[0], 'content') || '');
  }
  return out;
}

function canonical(html) {
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    if ((attr(m[0], 'rel') || '').toLowerCase() === 'canonical') return attr(m[0], 'href');
  }
  return null;
}

function title(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? m[1].trim() : null;
}

/** Compare URLs ignoring a trailing slash, so "x/" matches "x". */
function shape(u) {
  try {
    const x = new URL(u);
    return x.origin + (x.pathname.replace(/\/+$/, '') || '/');
  } catch {
    return u;
  }
}

async function audit(url) {
  const issues = [];
  let status = null;
  let html = '';
  try {
    const r = await get(url);
    status = r.status;
    if (r.ctype.includes('html')) html = r.text;
    if (r.redirected) issues.push('redirected to ' + r.finalUrl);
    if (status !== 200) issues.push('status ' + status);
    if (r.xRobots && /noindex/i.test(r.xRobots)) issues.push('X-Robots-Tag: ' + r.xRobots);

    if (status === 200 && html) {
      const robots = [...tags(html, 'robots'), ...tags(html, 'googlebot')].join(',').toLowerCase();
      if (robots.includes('noindex')) issues.push('meta robots: ' + robots);

      const can = canonical(html);
      if (!can) issues.push('missing canonical');
      else if (shape(can) !== shape(url)) issues.push('canonical -> ' + can);

      if (!title(html)) issues.push('missing <title>');
      if (!tags(html, 'description').length) issues.push('missing meta description');
      if (!/application\/ld\+json/i.test(html)) issues.push('missing JSON-LD');
    } else if (status === 200) {
      issues.push('not HTML: ' + r.ctype);
    }
  } catch (e) {
    issues.push('fetch error: ' + e.message);
  }
  return { url, status, issues, html };
}

function parseRobots(txt) {
  const groups = [];
  let cur = null;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) continue;
    const i = line.indexOf(':');
    if (i < 0) continue;
    const key = line.slice(0, i).trim().toLowerCase();
    const val = line.slice(i + 1).trim();
    if (key === 'user-agent') {
      if (!cur || cur.rules.length) groups.push((cur = { agents: [], rules: [] }));
      cur.agents.push(val.toLowerCase());
    } else if ((key === 'allow' || key === 'disallow') && cur) {
      cur.rules.push({ type: key, path: val });
    }
  }
  return groups;
}

/** Longest match wins, Allow wins ties — Google and Bing both behave this way. */
function allowed(groups, ua, path) {
  const named = groups.filter((g) => g.agents.some((a) => a !== '*' && ua.toLowerCase().includes(a)));
  const active = named.length ? named : groups.filter((g) => g.agents.includes('*'));
  let best = null;
  for (const r of active.flatMap((g) => g.rules)) {
    if (!r.path) continue;
    const exact = r.path.endsWith('$');
    const pat = exact ? r.path.slice(0, -1) : r.path;
    if (exact ? path !== pat : !path.startsWith(pat)) continue;
    const score = pat.length;
    if (!best || score > best.score || (score === best.score && r.type === 'allow')) best = { score, type: r.type };
  }
  return best ? best.type === 'allow' : true;
}

(async () => {
  console.log('crawl target: ' + SITE + '\n');

  const sm = await get(SITE + '/sitemap.xml');
  let urls = [...sm.text.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => esc(m[1]));

  if (/<sitemapindex/i.test(sm.text)) {
    console.log('sitemap index with ' + urls.length + ' children, expanding');
    const all = [];
    for (const child of urls) {
      try {
        const c = await get(child);
        all.push(...[...c.text.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => esc(m[1])));
      } catch (e) {
        console.log('  child failed: ' + child + ' (' + e.message + ')');
      }
    }
    urls = [...new Set(all)];
  }
  urls = [...new Set(urls)];

  console.log('sitemap ' + sm.status + ', ' + urls.length + ' unique urls\n');

  const results = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < urls.length) {
        const url = urls[next++];
        const r = await audit(url);
        results.push(r);
        console.log(String(results.length).padStart(3) + ' ' + (r.issues.length ? 'FAIL' : 'ok  ') + ' ' + (r.status ?? '---') + ' ' + url + (r.issues.length ? '  <- ' + r.issues.join(' | ') : ''));
      }
    }),
  );

  // Duplicate titles across pages are the usual sign of a template that forgot
  // to interpolate, so they are worth failing on.
  const byTitle = new Map();
  for (const r of results) {
    const t = r.html ? title(r.html) : null;
    if (!t) continue;
    byTitle.set(t, [...(byTitle.get(t) || []), r.url]);
  }
  const dupTitles = [...byTitle.entries()].filter(([, v]) => v.length > 1);

  const bad = results.filter((r) => r.issues.length);
  const tally = results.reduce((acc, r) => ({ ...acc, [r.status ?? 'ERR']: (acc[r.status ?? 'ERR'] || 0) + 1 }), {});

  console.log('\n--- sitemap hygiene ---');
  const lastmods = [...sm.text.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => Date.parse(m[1])).filter((n) => !Number.isNaN(n));
  const future = lastmods.filter((n) => n > Date.now() + 86400000).length;
  const hygiene = [
    ['duplicate locs', urls.length - new Set(urls).size],
    ['http:// locs', urls.filter((u) => u.startsWith('http://')).length],
    ['www locs', urls.filter((u) => u.includes('//www.')).length],
    ['trailing-slash locs', urls.filter((u) => u.endsWith('/') && u !== SITE + '/').length],
    ['query-string locs', urls.filter((u) => u.includes('?')).length],
    ['foreign-origin locs', urls.filter((u) => !u.startsWith(SITE + '/')).length],
    ['urls missing lastmod', urls.length - lastmods.length],
    ['future lastmods', future],
    ['relative hreflang hrefs', (sm.text.match(/<xhtml:link[^>]+href=["']\//g) || []).length],
  ];
  for (const [label, n] of hygiene) console.log((n ? '  FAIL ' : '  ok   ') + label + ': ' + n);

  console.log('\n--- robots.txt vs sitemap ---');
  const rb = await get(SITE + '/robots.txt');
  const groups = parseRobots(rb.text);
  let blockedAny = 0;
  for (const agent of ['*', 'Googlebot', 'Bingbot']) {
    const blocked = urls.filter((u) => !allowed(groups, agent, new URL(u).pathname));
    blockedAny += blocked.length;
    console.log('  ' + (blocked.length ? 'FAIL ' : 'ok   ') + agent + ': ' + blocked.length + ' blocked sitemap urls');
    for (const u of blocked.slice(0, 5)) console.log('         ' + u);
  }

  console.log('\n--- soft 404 + duplicate shapes ---');
  for (const p of ['/this-page-does-not-exist-xyz123', '/blog/no-such-post-xyz']) {
    try {
      const r = await get(SITE + p, { manual: true });
      const soft = r.status === 200 ? 'FAIL soft 404 (200)' : r.status === 404 ? 'ok   404' : '??   ' + r.status;
      console.log('  ' + soft + '  ' + p);
    } catch (e) {
      console.log('  ERR  ' + p + ' ' + e.message);
    }
  }
  for (const p of ['/pricing/', '/about/']) {
    try {
      const r = await get(SITE + p, { manual: true });
      console.log('  ' + (r.status >= 300 && r.status < 400 ? 'ok   ' + r.status : 'FAIL ' + r.status + ' (duplicate)') + '  ' + p + (r.location ? ' -> ' + r.location : ''));
    } catch (e) {
      console.log('  ERR  ' + p + ' ' + e.message);
    }
  }

  console.log('\n--- summary ---');
  console.log('  crawled      : ' + results.length);
  console.log('  clean        : ' + (results.length - bad.length));
  console.log('  failed       : ' + bad.length);
  console.log('  status tally : ' + JSON.stringify(tally));
  console.log('  unique titles: ' + byTitle.size + (dupTitles.length ? ', ' + dupTitles.length + ' duplicate group(s)' : ''));

  for (const [t, list] of dupTitles) {
    console.log('\n  duplicate title "' + t + '"');
    for (const u of list) console.log('    ' + u);
  }

  if (bad.length) {
    console.log('\n--- failures ---');
    for (const r of bad) console.log('  ' + (r.status ?? 'ERR') + ' ' + r.url + '\n      ' + r.issues.join('\n      '));
  }

  const failed = bad.length + hygiene.filter(([, n]) => n).length + (dupTitles.length ? 1 : 0);
  console.log('\n' + (failed ? failed + ' problem(s) found' : 'clean: every sitemap url is 200, indexable, self-canonical, with title, description and JSON-LD'));
  process.exitCode = failed ? 1 : 0;
})();
