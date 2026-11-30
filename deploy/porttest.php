<?php
/**
 * AINOS hosting feasibility probe.
 *
 * Upload this ONE file into your GoDaddy cPanel web root (public_html) and open
 *   https://YOUR-DOMAIN/porttest.php?key=YOUR_KEY
 * then DELETE the file. It answers the only two questions that decide whether
 * AINOS can run on this host:
 *
 *   1. Can this server open outbound TCP to the database and Redis ports?
 *      AINOS uses Aiven PostgreSQL on 22002 and Upstash Redis on 6379. Shared
 *      hosting firewalls usually allow 80/443 only - if 22002/6379 fail here,
 *      no amount of configuration will make the app work on this plan.
 *   2. Does the box have the tools + limits to build and run a Next.js server?
 *
 * It never prints a credential. From connection strings only the host and port
 * are shown, the user/password/database part is dropped.
 */

// Change this before uploading, or set AINOS_PROBE_KEY in the environment.
$KEY = getenv('AINOS_PROBE_KEY') ?: 'change-me-before-uploading';
if (($_GET['key'] ?? '') !== $KEY || $KEY === 'change-me-before-uploading') {
    http_response_code(403);
    header('Content-Type: text/plain');
    echo "Edit \$KEY (or set AINOS_PROBE_KEY) before running this file.\n";
    exit;
}

header('Content-Type: text/plain; charset=utf-8');

function line($s = '') { echo $s . "\n"; }
function hr() { line(str_repeat('-', 74)); }

/** Strip credentials: keep only host and port from a URL-ish connection string. */
function hostport($value) {
    if ($value === null || $value === '') return null;
    if (preg_match('#^(?:postgres(?:ql)?|rediss?|redis|https?)://(?:[^@/]*@)?([^:/?#]+)(?::(\d+))?#i', $value, $m)) {
        return $m[1] . ':' . ($m[2] ?? '');
    }
    if (preg_match('#^([^:/?#\s]+):(\d+)$#', $value, $m)) return $m[1] . ':' . $m[2];
    return null;
}

/** Load NAME=value pairs from a .env file if one is reachable. Values stay in memory only. */
function read_env($paths) {
    foreach ($paths as $p) {
        if (is_file($p) && is_readable($p)) {
            $out = [];
            foreach (file($p, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $l) {
                $l = trim($l);
                if ($l === '' || $l[0] === '#' || strpos($l, '=') === false) continue;
                list($k, $v) = explode('=', $l, 2);
                $out[trim($k)] = trim(trim($v), "\"'");
            }
            if ($out) return [$out, $p];
        }
    }
    return [[], null];
}

function tcp($host, $port, $timeout = 6) {
    $start = microtime(true);
    $errNo = 0; $errStr = '';
    $sock = @fsockopen($host, (int)$port, $errNo, $errStr, $timeout);
    $ms = round((microtime(true) - $start) * 1000);
    if ($sock) { fclose($sock); return ['PASS', $ms, '']; }
    return ['FAIL', $ms, trim((string)$errStr) ?: "errno $errNo"];
}

line('AINOS hosting feasibility probe');
line('server time : ' . gmdate('Y-m-d H:i:s') . ' UTC');
line('php         : ' . PHP_VERSION . '  sapi=' . PHP_SAPI);
line('script dir  : ' . getcwd());
hr();

// ---------------------------------------------------------------- env targets
list($env, $envPath) = read_env([__DIR__ . '/.env', dirname(__DIR__) . '/.env', dirname(__DIR__, 2) . '/.env']);
$db  = $env['DATABASE_URL'] ?? (getenv('DATABASE_URL') ?: null);
$red = $env['REDIS_URL'] ?? (getenv('REDIS_URL') ?: null);

line('.env found  : ' . ($envPath ?: 'no - using defaults + platform env'));
$dbHp  = hostport($db);
$redHp = hostport($red);
line('DB target   : ' . ($dbHp ?: 'DATABASE_URL not found - set the host below manually'));
line('Redis target: ' . ($redHp ?: 'REDIS_URL not found - set the host below manually'));
line();

// ------------------------------------------------------- the go/no-go section
line('GO / NO-GO  - outbound TCP from THIS server');
hr();
$rows = [];
if ($dbHp) {
    [$h, $p] = explode(':', $dbHp);
    $rows[] = ['Aiven PostgreSQL', $h, ($p ?: '22002')];
} else {
    $rows[] = ['Aiven PostgreSQL', 'REPLACE_WITH_YOUR_AIVEN_HOST', '22002'];
}
if ($redHp) {
    [$h, $p] = explode(':', $redHp);
    $rows[] = ['Upstash Redis', $h, ($p ?: '6379')];
} else {
    $rows[] = ['Upstash Redis', 'REPLACE_WITH_YOUR_UPSTASH_HOST', '6379'];
}
// Control + the ports every third-party integration actually uses.
$rows[] = ['Google OAuth (control)', 'oauth2.googleapis.com', '443'];
$rows[] = ['Razorpay', 'api.razorpay.com', '443'];
$rows[] = ['Cloudinary', 'api.cloudinary.com', '443'];
$rows[] = ['Brevo email API', 'api.brevo.com', '443'];
$rows[] = ['Brevo/other SMTP', 'smtp-relay.brevo.com', '587'];
$rows[] = ['Firebase auth', 'identitytoolkit.googleapis.com', '443'];
$rows[] = ['Gemini / Groq / HF', 'api.groq.com', '443'];

$hardFail = false;
foreach ($rows as [$label, $host, $port]) {
    if (strpos($host, 'REPLACE_WITH') !== false) {
        line(sprintf('  %-26s %-34s %-6s %s', $label, $host, $port, 'SKIPPED'));
        continue;
    }
    [$res, $ms, $msg] = tcp($host, $port);
    if ($res === 'FAIL' && (strpos($label, 'PostgreSQL') !== false || strpos($label, 'Redis') !== false)) {
        $hardFail = true;
    }
    line(sprintf('  %-26s %-34s %-6s %s  %5dms %s', $label, $host, $port, $res, $ms, $msg));
}
line();
line($hardFail
    ? '  VERDICT: NO-GO. This plan cannot reach the database/cache ports, so AINOS'
      . "\n  " . str_repeat(' ', 10) . 'will serve pages and then 500 on every data screen. A VPS is required.'
    : '  VERDICT: ports look open. Continue to the build/run checks below.');
hr();
line();

// ----------------------------------------------------------- build/run checks
line('RUNTIME TOOLS  - needed to clone, install, build and keep the server up');
hr();
$execOn = function_exists('exec') && !((bool)ini_get('disable_functions') && stripos((string)ini_get('disable_functions'), 'exec') !== false);
line('  exec() available      : ' . ($execOn ? 'yes' : 'NO  (build/prisma steps must run over SSH instead)'));
foreach (['git', 'node', 'npm', 'npx', 'prisma', 'pm2', 'python3', 'pip3', 'curl', 'tar'] as $bin) {
    $v = 'missing';
    if ($execOn) {
        $out = [];
        @exec("command -v " . escapeshellarg($bin) . ' 2>/dev/null', $out);
        if (!empty($out[0])) {
            $ver = [];
            @exec($bin . ' --version 2>/dev/null', $ver);
            $v = trim($out[0]) . '  ' . ($ver[0] ?? '');
        }
    }
    line(sprintf('  %-22s : %s', $bin, $v));
}
line();

line('RESOURCE LIMITS  - a 291-page Next.js build and a persistent server need headroom');
hr();
foreach (['memory_limit', 'max_execution_time', 'post_max_size', 'upload_max_filesize'] as $k) {
    line(sprintf('  %-22s : %s', $k, (string)ini_get($k)));
}
line('  open_basedir            : ' . ((string)(ini_get('open_basedir') ?: 'none')));
line('  disable_functions       : ' . (substr((string)ini_get('disable_functions'), 0, 200) ?: 'none'));
$free = function_exists('disk_free_space') ? @disk_free_space('.') : false;
line('  disk free (script dir)  : ' . ($free === false ? 'n/a' : round($free / 1048576) . ' MB'));
$mem = @file_get_contents('/proc/meminfo');
if ($mem && preg_match('/MemAvailable:\s+(\d+)/', $mem, $m)) {
    line('  MemAvailable (/proc)    : ' . round(((int)$m[1]) / 1024) . ' MB');
}
line();

line('HOW TO READ THIS');
hr();
line('  1. Aiven/PostgreSQL or Upstash/Redis = FAIL  ->  this hosting plan is out.');
line('     Move the app to a server with root (VPS). Nothing in the app fixes a blocked port.');
line('  2. Ports PASS but node/npm/pm2 missing or memory_limit under ~1 GB -> the app can run');
line('     only if you build locally and upload the .next output; the host cannot build it.');
line('  3. exec() = NO and no SSH -> a persistent Node process is not possible on this plan.');
line();
line('DELETE THIS FILE AFTER THE TEST.');
