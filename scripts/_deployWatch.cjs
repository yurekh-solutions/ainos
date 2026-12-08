/**
 * _deployWatch.cjs — watch the "Deploy to Oracle VM" Actions run for a commit
 * and confirm https://www.ainossuite.com comes back healthy. Read-only.
 *
 * Usage: node ainos/scripts/_deployWatch.cjs [full-or-short-sha]
 */
const { spawnSync } = require('child_process');
const path = require('path');

const REPO_DIR = path.resolve(__dirname, '..');
const SHA = (process.argv[2] || '9a690b6fdd76f271923f529fbe57eb006e5783f2').trim();
const SITE = 'https://www.ainossuite.com';
const DEPLOY_RUN_NAME = 'Deploy to Oracle VM';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getGithubToken() {
  const res = spawnSync('git', ['credential', 'fill'], {
    input: 'protocol=https\nhost=github.com\n\n',
    encoding: 'utf8',
    timeout: 45000,
  });
  const m = ((res.stdout || '') + (res.stderr || '')).match(/^password=(.+)$/m);
  if (!m) throw new Error('no stored github credential found');
  return m[1].trim();
}

(async () => {
  const token = getGithubToken();
  const headers = {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'ainos-deploy-watch',
  };
  const slug = 'yurekh-solutions/ainos';

  // 1) Wait for the deploy run to finish (max ~12 min).
  let deploy = null;
  const deadline = Date.now() + 12 * 60 * 1000;
  while (Date.now() < deadline) {
    const res = await fetch(
      `https://api.github.com/repos/${slug}/actions/runs?head_sha=${SHA}&per_page=20`,
      { headers },
    );
    if (!res.ok) throw new Error('Actions API HTTP ' + res.status);
    const data = await res.json();
    const runs = data.workflow_runs || [];
    deploy = runs.find((r) => r.name === DEPLOY_RUN_NAME);
    const others = runs.map((r) => `${r.name}: ${r.status}${r.conclusion ? '/' + r.conclusion : ''}`);
    if (deploy && deploy.status === 'completed') {
      console.log(`[run] ${DEPLOY_RUN_NAME} completed -> ${deploy.conclusion}`);
      break;
    }
    console.log(`[poll] waiting... (${others.join(' | ') || 'no runs yet'})`);
    await sleep(20000);
  }
  if (!deploy) throw new Error('deploy run not found before deadline');
  if (deploy.conclusion !== 'success') {
    console.log('DEPLOY FAILED — job url: ' + deploy.html_url);
    process.exit(1);
  }

  // 2) Health-poll the site (transient 502 right after pm2 restart is normal).
  const healthDeadline = Date.now() + 150 * 1000;
  let healthy = false;
  while (Date.now() < healthDeadline) {
    try {
      const res = await fetch(SITE + '/api/health');
      const body = res.ok ? await res.json() : null;
      if (res.ok) {
        console.log('[health] /api/health ->', res.status, JSON.stringify(body));
        healthy = true;
        break;
      }
      console.log('[health] HTTP ' + res.status + ' — retrying...');
    } catch (e) {
      console.log('[health] network error — retrying...');
    }
    await sleep(10000);
  }
  if (!healthy) {
    console.log('Deploy run succeeded but the site did not turn healthy in time.');
    process.exit(1);
  }

  // 3) Homepage sanity (fetch follows the www -> apex 308 automatically).
  const home = await fetch(SITE);
  console.log('[home] / ->', home.status);
  console.log('DEPLOY OK for ' + SHA.slice(0, 7));
})();
