// Copies the Song Editor web files into ./www for the Android build.
// Usage: node sync-web.js ["D:\path\to\folder with index.html"]
// Without an argument it takes ..\Song_Editor\app (the web copy inside the Electron project).
const fs = require('fs'), path = require('path');

const src = path.resolve(process.argv[2] || path.join(__dirname, '..', 'Song_Editor', 'app'));
if (!fs.existsSync(path.join(src, 'index.html'))) {
  console.error('index.html not found in: ' + src + '\nUsage: node sync-web.js <folder with index.html>');
  process.exit(1);
}

// cloud.js (Google sign-in / Firebase) is left out: sign-in does not work in the Android WebView yet.
// sw.js is left out: the files are already inside the APK, so the service worker is not needed.
const COPY = ['style.css', 'app.js', 'translate.js', 'ai-import.js', 'manifest.webmanifest',
              'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const REQUIRED = ['index.html', 'style.css', 'app.js', 'translate.js', 'pwa.js', 'android-bridge.js'];

const dst = path.join(__dirname, 'www');
fs.rmSync(dst, { recursive: true, force: true });
fs.mkdirSync(dst, { recursive: true });

let n = 0;
for (const f of COPY) {
  const p = path.join(src, f);
  if (fs.existsSync(p)) { fs.copyFileSync(p, path.join(dst, f)); n++; }
  else console.warn('Not found in source: ' + f);
}

// index.html: drop cloud.js, add the Android bridge (saving files through the system Share sheet)
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
html = html.replace(/[ \t]*<script src="cloud\.js"><\/script>\r?\n?/g, '');
if (!html.includes('android-bridge.js')) {
  html = html.replace('<script src="translate.js"></script>', '<script src="android-bridge.js"></script>\n<script src="translate.js"></script>');
}
fs.writeFileSync(path.join(dst, 'index.html'), html); n++;

// style.css: on Android the system bars insets come from Capacitor CSS variables (--safe-area-inset-*),
// env() is used as the fallback
let css = fs.readFileSync(path.join(dst, 'style.css'), 'utf8');
css = css.replace(/env\(safe-area-inset-(top|bottom|left|right),\s*0px\)/g, 'var(--safe-area-inset-$1,env(safe-area-inset-$1,0px))');
fs.writeFileSync(path.join(dst, 'style.css'), css);

// pwa.js without the service worker
fs.writeFileSync(path.join(dst, 'pwa.js'), "if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();\n"); n++;

fs.copyFileSync(path.join(__dirname, 'android-bridge.js'), path.join(dst, 'android-bridge.js')); n++;

const missing = REQUIRED.filter(f => !fs.existsSync(path.join(dst, f)));
console.log('Source: ' + src);
console.log('Copied ' + n + ' files into www/.' + (missing.length ? ' MISSING: ' + missing.join(', ') : ''));
if (missing.length) process.exit(1);
