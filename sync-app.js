// Copies the web app files into ./app (for the Electron exe). Usage: node sync-app.js "D:\path\to\Song_Editor"
const fs = require('fs'), path = require('path');
const src = process.argv[2];
if (!src || !fs.existsSync(src)) { console.error('Usage: node sync-web.js <folder with index.html>'); process.exit(1); }
const FILES = ['index.html','style.css','app.js','translate.js','cloud.js','ai-import.js','pwa.js','sw.js','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
const dst = path.join(__dirname, 'app');
fs.mkdirSync(dst, { recursive: true });
let n = 0;
for (const f of fs.readdirSync(src)) {
  if (/\.(html|css|js|png|webmanifest)$/.test(f)) { fs.copyFileSync(path.join(src, f), path.join(dst, f)); n++; }
}
const missing = FILES.filter(f => !fs.existsSync(path.join(dst, f)));
console.log('Copied ' + n + ' files.' + (missing.length ? ' MISSING: ' + missing.join(', ') : ''));
