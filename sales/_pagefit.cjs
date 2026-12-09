// Confirms the one-pager still prints to a single A4 page after copy edits.
// Usage: node sales/_pagefit.cjs
const fs = require('fs');
const path = require('path');

const pdf = path.join(__dirname, 'AINOS-Marketing-Suite-One-Pager.pdf');
const buf = fs.readFileSync(pdf);
const text = buf.toString('latin1');

// Page objects look like "/Type /Page" while the tree root is "/Type /Pages".
const pages = (text.match(/\/Type\s*\/Page[^s]/g) || []).length;
const mediaBox = text.match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/);
const inches = mediaBox ? [mediaBox[1] / 72, mediaBox[2] / 72] : null;

console.log('file:', path.basename(pdf), `${(buf.length / 1024).toFixed(0)} KB`);
console.log('page objects:', pages);
console.log('page size:', inches ? `${inches[0].toFixed(2)}in x ${inches[1].toFixed(2)}in` : 'unknown');
console.log(pages === 1 ? 'OK: single page' : `WARN: ${pages} pages`);
