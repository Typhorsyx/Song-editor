// Checks before a build: JS syntax, www contents, Capacitor config, version, sync output.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..');
let bad = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) bad++; };
const rd = p => fs.readFileSync(path.join(root, p), 'utf8');

// 1. JS syntax
const js = ['sync-web.js', 'sync-app.js', 'main.js', 'android-bridge.js', 'tests/check.js', 'scripts/release.js', 'scripts/clean.js'];
for (const f of fs.readdirSync(path.join(root, 'www'))) if (f.endsWith('.js')) js.push('www/' + f);
for (const f of js) {
  const r = cp.spawnSync(process.execPath, ['--check', path.join(root, f)]);
  ok(r.status === 0, 'syntax ' + f + (r.status ? '\n' + r.stderr : ''));
}

// 2. www
const html = rd('www/index.html');
ok(!/cloud\.js/.test(html), 'www/index.html: no cloud.js (Google sign-in is off)');
ok(html.indexOf('android-bridge.js') > -1 && html.indexOf('android-bridge.js') < html.indexOf('app.js'), 'www/index.html: android-bridge.js loaded before app.js');
for (const f of ['style.css', 'app.js', 'translate.js', 'backup.js', 'icon-192.png', 'icon-512.png']) ok(fs.existsSync(path.join(root, 'www', f)), 'www/' + f);
ok(!fs.existsSync(path.join(root, 'www', 'sw.js')) && !fs.existsSync(path.join(root, 'www', 'cloud.js')), 'www: no sw.js and no cloud.js');
for (const m of html.matchAll(/<script src="([^"]+)"/g)) ok(fs.existsSync(path.join(root, 'www', m[1])), 'script exists: ' + m[1]);
ok(/var\(--safe-area-inset-top/.test(rd('www/style.css')), 'style.css: safe-area insets via Capacitor variables');

// 3. config and version
const cfg = JSON.parse(rd('capacitor.config.json'));
ok(cfg.appId === 'com.typhorsyx.songeditor' && cfg.appName === 'Song Editor' && cfg.webDir === 'www', 'capacitor.config.json');
const pkg = JSON.parse(rd('package.json'));
const gradle = rd('android/app/build.gradle');
ok(gradle.includes('versionName "' + pkg.version + '"'), 'version ' + pkg.version + ' matches android/app/build.gradle');
ok(gradle.includes('applicationId "com.typhorsyx.songeditor"'), 'applicationId');
ok(fs.existsSync(path.join(root, 'android/app/song-editor-debug.keystore')), 'debug keystore present');
ok(/Song Editor/.test(rd('android/app/src/main/res/values/strings.xml')), 'app name in strings.xml');

// 3b. Windows (Electron) wrapper and copies of the web files
const WEB = ['index.html', 'style.css', 'app.js', 'translate.js', 'cloud.js', 'ai-import.js', 'backup.js', 'pwa.js', 'sw.js',
             'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
// compare ignoring line endings (Windows git checkouts turn LF into CRLF); binary files byte by byte
const same = (a, b) => {
  if (!fs.existsSync(path.join(root, a)) || !fs.existsSync(path.join(root, b))) return false;
  let x = fs.readFileSync(path.join(root, a)), y = fs.readFileSync(path.join(root, b));
  if (/\.(png|ico)$/i.test(a)) return x.equals(y);
  return x.toString('utf8').replace(/\r\n/g, '\n') === y.toString('utf8').replace(/\r\n/g, '\n');
};
const staleApp = WEB.filter(f => !same(f, 'app/' + f));
ok(!staleApp.length, 'app/ (exe) matches the root web files' + (staleApp.length ? ' | OUT OF DATE: ' + staleApp.join(', ') + ' -> run: npm run sync:all' : ''));
const staleWww = ['app.js', 'translate.js', 'ai-import.js', 'backup.js'].filter(f => !same(f, 'www/' + f));
ok(!staleWww.length, 'www/ (apk) matches the root web files' + (staleWww.length ? ' | OUT OF DATE: ' + staleWww.join(', ') + ' -> run: npm run sync:all' : ''));
ok(pkg.main === 'main.js' && fs.existsSync(path.join(root, 'main.js')), 'package.json main = main.js');
ok(Array.isArray(pkg.build && pkg.build.files) && pkg.build.files.includes('app/**/*'), 'electron-builder packs app/');
ok(pkg.devDependencies && pkg.devDependencies.electron && pkg.devDependencies['electron-builder'], 'electron and electron-builder in devDependencies');
const png = fs.readFileSync(path.join(root, 'build/icon.png'));
ok(png.readUInt32BE(16) >= 256 && png.readUInt32BE(20) >= 256, 'build/icon.png is at least 256x256 (needed for the exe icon)');

// 3c. backups: retention plan and hash (backup.js run in a stub environment)
{
  const vm = require('vm');
  const noop = () => {}, stubEl = () => ({ append: noop, addEventListener: noop });
  const ctx = { D: {}, lg: 0, T: k => k, el: stubEl, $: stubEl, document: { addEventListener: noop }, navigator: {},
    setTimeout: noop, setInterval: noop, deleteSong: noop, importSongs: noop, console };
  ctx.window = ctx; ctx.window.addEventListener = noop;
  vm.createContext(ctx);
  let loaded = true;
  try { vm.runInContext(rd('backup.js'), ctx, { filename: 'backup.js' }); } catch (e) { loaded = false; console.log(e); }
  ok(loaded && ctx.bkTest, 'backup.js runs in a stub environment');
  if (loaded && ctx.bkTest) {
    const { bkPlan, bkHash } = ctx.bkTest, NOW = Date.UTC(2026, 11, 15, 12), H = 36e5, DAY = 24 * H;
    const recs = [];
    for (let i = 0; i < 40; i++) recs.push({ id: NOW - i * 20 * 60000, why: 'auto' });          // 40 snapshots, every 20 min
    for (let d = 1; d <= 20; d++) recs.push({ id: NOW - d * DAY - 3 * H, why: 'auto' });         // one per day, 20 days
    recs.push({ id: NOW - 5 * DAY, why: 'delete' }, { id: NOW - 40 * DAY, why: 'delete' });
    const keep = bkPlan(recs, NOW);
    ok(recs.slice(0, 8).every(r => keep.has(r.id)), 'plan: 8 newest snapshots are kept');
    ok(keep.has(NOW - 5 * DAY), 'plan: a "delete" snapshot from 5 days ago is kept');
    ok(!keep.has(NOW - 40 * DAY), 'plan: a 40-day-old snapshot is dropped');
    ok(!keep.has(NOW - 18 * DAY - 3 * H), 'plan: old daily snapshots beyond 14 days are dropped');
    ok(keep.size < recs.length / 2, 'plan: keeps far fewer than all snapshots (' + keep.size + ' of ' + recs.length + ')');
    ok(bkHash('abc') === bkHash('abc') && bkHash('abc') !== bkHash('abd'), 'hash: stable and sensitive to changes');
  }
}

// 3d. security settings that must not regress
{
  const main = rd('main.js'), man = rd('android/app/src/main/AndroidManifest.xml'), fp = rd('android/app/src/main/res/xml/file_paths.xml');
  ok(/contextIsolation: true/.test(main) && /nodeIntegration: false/.test(main) && /sandbox: true/.test(main), 'main.js: contextIsolation, no nodeIntegration, sandbox');
  ok(/Content-Security-Policy/.test(main) && /script-src 'self'/.test(main) && !/script-src[^"]*unsafe-inline/.test(main), 'main.js: CSP without unsafe-inline scripts');
  ok(/setPermissionRequestHandler/.test(main), 'main.js: device permissions are denied by default');
  ok(!/external-path/.test(fp), 'file_paths.xml: no access to external storage');
  ok(/usesCleartextTraffic="false"/.test(man), 'AndroidManifest: cleartext traffic off');
}

// 4. the bridge: simulated Android run
const sandbox = { calls: [] };
global.window = sandbox; global.HTMLAnchorElement = function () {};
HTMLAnchorElement.prototype.click = function () { sandbox.calls.push('browser-click'); };
global.fetch = async () => ({ text: async () => '{"app":"song-editor"}' });
sandbox.Capacitor = { isNativePlatform: () => true, Plugins: {
  Filesystem: { writeFile: async o => { sandbox.calls.push('write:' + o.path); return { uri: 'file:///x/' + o.path }; } },
  Share: { share: async o => { sandbox.calls.push('share:' + o.url); } } } };
require(path.join(root, 'android-bridge.js'));
const a = Object.create(HTMLAnchorElement.prototype);
a.href = 'blob:https://localhost/abc'; a.hasAttribute = n => n === 'download'; a.getAttribute = () => 'My: song.json';
a.click();
setTimeout(() => {
  ok(sandbox.calls.join('|') === 'write:My_ song.json|share:file:///x/My_ song.json', 'bridge: blob download -> file in cache -> Share sheet');
  console.log(bad ? '\n' + bad + ' check(s) FAILED' : '\nAll checks passed');
  process.exit(bad ? 1 : 0);
}, 50);
