// Builds ./_site: only the files of the web app (what sw.js precaches, plus sw.js itself) for GitHub Pages.
// Usage: node scripts/build-pages.js   (the Pages workflow runs it after npm test)
// The repository root is NOT published as it is: tests/, android/, scripts/, firestore.rules and the like stay out.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, '_site');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const list = [...sw.match(/const FILES=\[(.*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './');
const files = [...new Set([...list, 'sw.js'])];
fs.rmSync(out, { recursive: true, force: true });
for (const f of files) {
  const from = path.join(root, f);
  if (!fs.existsSync(from)) { console.error('Missing web file: ' + f); process.exit(1); }
  fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true });
  fs.copyFileSync(from, path.join(out, f));
}
console.log('_site: ' + files.length + ' files');
