// Prints a local HTML file to PDF with headless Chrome, so page fit can be checked.
// Usage: node sales/_printpdf.cjs
const { spawnSync } = require('child_process');
const path = require('path');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const here = __dirname;
const src = path.join(here, 'ainos-marketing-one-pager.html');
const out = path.join(here, 'AINOS-Marketing-Suite-One-Pager.pdf');

const toUrl = (p) => 'file:///' + p.replace(/\\/g, '/');

const res = spawnSync(
  CHROME,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-pdf-header-footer',
    '--virtual-time-budget=2500',
    `--print-to-pdf=${out}`,
    toUrl(src),
  ],
  { encoding: 'utf8' },
);

console.log('exit:', res.status);
if (res.stdout) console.log(res.stdout.trim());
if (res.stderr) console.log(res.stderr.trim());
console.log('written:', out);
