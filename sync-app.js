// Copies the web files of the project root into ./app (the folder the Windows exe is built from).
// Usage: node sync-app.js            (source = project root)
//        node sync-app.js "D:\path\to\folder with index.html"
const fs = require('fs'), path = require('path');
const src = path.resolve(process.argv[2] || __dirname);
if (!fs.existsSync(path.join(src, 'index.html'))) { console.error('index.html not found in: ' + src); process.exit(1); }
const FILES = ['index.html', 'style.css', 'errors.js', 'app.js', 'translate.js', 'cloud.js', 'ai-import.js', 'backup.js', 'pwa.js', 'sw.js',
               'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const dst = path.join(__dirname, 'app');
fs.mkdirSync(dst, { recursive: true });
let n = 0; const missing = [];
for (const f of FILES) {
  const p = path.join(src, f);
  if (fs.existsSync(p)) { if (path.resolve(p) !== path.resolve(dst, f)) fs.copyFileSync(p, path.join(dst, f)); n++; }
  else missing.push(f);
}
console.log('Source: ' + src + '\nCopied ' + n + ' files into app/.' + (missing.length ? ' MISSING: ' + missing.join(', ') : ''));
if (missing.length) process.exit(1);
