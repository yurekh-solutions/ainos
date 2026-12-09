// Renders the one-pager to a PNG for visual review.
const path = require('path');
const { spawnSync } = require('child_process');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const here = __dirname;
const src = path.join(here, 'ainos-marketing-one-pager.html');
const out = path.join(here, '_preview.png');

const res = spawnSync(
  CHROME,
  [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1.5',
    '--window-size=794,1225',
    '--virtual-time-budget=3000',
    `--screenshot=${out}`,
    'file:///' + src.replace(/\\/g, '/'),
  ],
  { encoding: 'utf8' },
);
console.log('exit:', res.status, res.stderr && res.stderr.trim());
console.log('png:', out);
