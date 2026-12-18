// Checks before a build: JS syntax, www contents, Capacitor config, version, sync output.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..');
let bad = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) bad++; };
const rd = p => fs.readFileSync(path.join(root, p), 'utf8');

// 1. JS syntax
const js = ['errors.js', 'cloud.js', 'sw.js', 'pwa.js', 'tests/cloud.js', 'scripts/build-pages.js', 'tests/logic.js', 'tests/harness.js', 'sync-web.js', 'sync-app.js', 'main.js', 'android-bridge.js', 'tests/check.js', 'scripts/release.js', 'scripts/clean.js'];
for (const f of fs.readdirSync(path.join(root, 'www'))) if (f.endsWith('.js')) js.push('www/' + f);
for (const f of js) {
  const r = cp.spawnSync(process.execPath, ['--check', path.join(root, f)]);
  ok(r.status === 0, 'syntax ' + f + (r.status ? '\n' + r.stderr : ''));
}

// 2. www
const html = rd('www/index.html');
ok(!/cloud\.js/.test(html), 'www/index.html: no cloud.js (Google sign-in is off)');
ok(html.indexOf('android-bridge.js') > -1 && html.indexOf('android-bridge.js') < html.indexOf('app.js'), 'www/index.html: android-bridge.js loaded before app.js');
for (const f of ['style.css', 'errors.js', 'app.js', 'translate.js', 'backup.js', 'icon-192.png', 'icon-512.png']) ok(fs.existsSync(path.join(root, 'www', f)), 'www/' + f);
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
// files copied unchanged; index.html and pwa.js are rewritten by sync-app.js (checked below), the exe has no cloud.js, firebase-sdk.js, sw.js
const WEB = ['style.css', 'errors.js', 'app.js', 'translate.js', 'ai-import.js', 'backup.js',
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
const staleWww = ['errors.js', 'app.js', 'translate.js', 'ai-import.js', 'backup.js'].filter(f => !same(f, 'www/' + f));
ok(!staleWww.length, 'www/ (apk) matches the root web files' + (staleWww.length ? ' | OUT OF DATE: ' + staleWww.join(', ') + ' -> run: npm run sync:all' : ''));
{
  const ai = rd('app/index.html'), ap = path.join(root, 'app');
  ok(!['cloud.js', 'firebase-sdk.js', 'sw.js'].some(f => fs.existsSync(path.join(ap, f))), 'app/ (exe): no cloud.js, firebase-sdk.js, sw.js (there is no cloud in the exe)');
  ok(!/cloud\.js/.test(ai) && !/Content-Security-Policy/.test(ai), 'app/index.html: no cloud.js and no CSP meta (main.js sends the CSP header)');
  ok(!/serviceWorker/.test(rd('app/pwa.js')), 'app/pwa.js: no service worker');
  for (const m of ai.matchAll(/<script src="([^"]+)"/g)) ok(fs.existsSync(path.join(ap, m[1])), 'app/ script exists: ' + m[1]);
}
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
  const dx = rd('android/app/src/main/res/xml/data_extraction_rules.xml'), bx = rd('android/app/src/main/res/xml/backup_rules.xml');
  ok(/dataExtractionRules="@xml\/data_extraction_rules"/.test(man) && /fullBackupContent="@xml\/backup_rules"/.test(man), 'AndroidManifest: backup rules attached');
  ok(/<cloud-backup>[\s\S]*IndexedDB[\s\S]*<\/cloud-backup>/.test(dx) && /IndexedDB/.test(bx) && !/Local Storage/.test(dx + bx), 'backup rules: IndexedDB (AI keys) excluded, songs (Local Storage) stay');
  const www = rd('www/index.html'), idx = rd('index.html');
  ok(idx.indexOf('errors.js') > -1 && idx.indexOf('errors.js') < idx.indexOf('translate.js'), 'index.html: errors.js is the first script');
  ok(www.indexOf('errors.js') > -1 && www.indexOf('errors.js') < www.indexOf('app.js'), 'www/index.html: errors.js before app.js');
}

// 3d2. CSP for the browser/PWA, none inside the Android WebView, Firestore rules guards
{
  const idx = rd('index.html'), www = rd('www/index.html'), rules = rd('firestore.rules'), cloud = rd('cloud.js');
  const m = idx.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
  ok(m && /script-src 'self'/.test(m[1]) && !/script-src[^;]*unsafe-inline/.test(m[1]) && !/unsafe-eval/.test(m[1]), 'index.html: CSP meta without unsafe-inline/unsafe-eval scripts');
  ok(!/Content-Security-Policy/.test(www), 'www/index.html: no CSP meta (Capacitor bridge)');
  ok(!/<script>|\son[a-z]+="/.test(idx), 'index.html: no inline scripts or inline handlers (CSP would block them)');
  ok(/getAfter\(\/databases\/\$\(database\)\/documents\/users\/\$\(request\.auth\.uid\)\)\.data\.code == code/.test(rules) && /request\.resource\.data\.code == resource\.data\.code/.test(rules), 'firestore.rules: one code per account, code never changes');
  ok(/expireAt <= request\.time \+ duration/.test(rules) && /expireAt:new Date/.test(cloud), 'shares have expireAt (rules + cloud.js)');
  ok(/function listenInbox[\s\S]*expired\(d\.data\(\)\)[\s\S]*deleteDoc/.test(cloud) && /async function sweepSent/.test(cloud), 'cloud.js: expired shares are deleted by the app (no paid TTL)');
  ok(/writeBatch\(db\);b\.set\(c,/.test(cloud), 'cloud.js: profile and code are created in one batch');
  ok(/expireAt:new Date\(serverNow\(\)/.test(cloud) && /const expired=x=>skew!==null[^\n]*serverNow\(\)/.test(cloud) && !/Date\.now\(\)[^\n]*expireAt|expireAt[^\n]*<Date\.now\(\)/.test(cloud), 'cloud.js: share expiry uses server time (a wrong device clock must not delete or reject shares)');
  ok(/clock-probe/.test(cloud) && /Date'\)/.test(cloud) && !/clock-probe/.test(rd('sw.js')), 'cloud.js: server time from a probe request that sw.js does not precache');
  ok(!/\bsay\(T\('fbErr'\)\+\((e|err)\.code\|\|''\)\)/.test(cloud), 'cloud.js: repeating sync errors go through sayErr (once a minute)');
  const daysClient = +(cloud.match(/serverNow\(\)\+(\d+)\*864e5/) || [])[1], daysRule = +(rules.match(/duration\.value\((\d+), 'd'\)/) || [])[1];
  ok(daysClient > 0 && daysRule > daysClient, 'cloud.js expiry (' + daysClient + ' days) is shorter than the limit in firestore.rules (' + daysRule + ' days)');
}

// 3d3. CSP of the exe (main.js) is never wider than the CSP of the PWA (index.html meta); version in Settings follows package.json
{
  const parse = str => Object.fromEntries(str.split(';').map(x => x.trim()).filter(Boolean).map(x => { const [k, ...v] = x.split(/\s+/); return [k, v.filter(y => y !== "'none'")]; }));
  const m = rd('index.html').match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/), c = rd('main.js').match(/const CSP = \[([\s\S]*?)\]\.join/);
  if (m && c) {
    const web = parse(m[1]), exe = parse([...c[1].matchAll(/"([^"]+)"/g)].map(x => x[1]).join('; '));
    const wider = Object.keys(exe).filter(k => exe[k].some(v => !(web[k] || web['default-src'] || []).includes(v)));
    ok(!wider.length, 'CSP: main.js (exe) is not wider than the index.html meta (PWA)' + (wider.length ? ' | WIDER: ' + wider.join(', ') : ''));
    ok(!/google/.test(rd('main.js').replace(/\/\/.*$/gm, '')), 'main.js: CSP names no Google hosts (no cloud in the exe)');
  } else ok(false, 'CSP: could not read the CSP from index.html and main.js');
  ok(rd('app.js').includes("const VERSION='" + pkg.version + "'"), "app.js: VERSION shown in Settings = package.json version " + pkg.version + ' (release.js keeps it in step)');
}

// 3e. global error log (errors.js in a stub environment)
{
  const vm = require('vm');
  const mem = {}, listeners = {}, toasts = [];
  const ctx = { localStorage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v) }, removeItem: k => { delete mem[k] } },
    say: m => toasts.push(m), lg: 1, document: { getElementById: () => null }, console };
  ctx.window = ctx; ctx.addEventListener = (n, f) => { (listeners[n] = listeners[n] || []).push(f) };
  vm.createContext(ctx);
  let loaded = true;
  try { vm.runInContext(rd('errors.js'), ctx, { filename: 'errors.js' }); } catch (e) { loaded = false; console.log(e); }
  ok(loaded && ctx.errLog && listeners.error && listeners.unhandledrejection, 'errors.js: handlers for error and unhandledrejection are installed');
  if (loaded && ctx.errLog) {
    listeners.error[0]({ message: 'ResizeObserver loop limit exceeded' });
    listeners.error[0]({ message: 'Script error.' });
    ok(ctx.errLog.read().length === 0, 'errors.js: harmless browser noise is not logged');
    listeners.error[0]({ message: 'boom', filename: 'http://x/app.js?v=1', lineno: 7, colno: 3 });
    ok(ctx.errLog.read().length === 1 && ctx.errLog.read()[0].at === 'app.js:7:3', 'errors.js: error is logged with file and line');
    ok(toasts.length === 1 && /Журнал помилок/.test(toasts[0]), 'errors.js: user gets a message (in the chosen language)');
    listeners.unhandledrejection[0]({ reason: new Error('async fail') });
    ok(toasts.length === 1, 'errors.js: messages are not repeated within a few seconds');
    for (let i = 0; i < 30; i++) listeners.error[0]({ message: 'e' + i });
    ok(ctx.errLog.read().length === 20 && ctx.errLog.read()[19].msg === 'e29', 'errors.js: only the last 20 errors are kept');
    ctx.errLog.clear();
    ok(ctx.errLog.read().length === 0, 'errors.js: log can be cleared');
  }
}

// 3f. AI import: keys are not written to localStorage, https-only address, request timeout and no redirects
let aiDone;
{
  const vm = require('vm');
  const stored = { ai: { p: 'compat', key: { claude: 'sk-old-1', compat: 'sk-old-2' }, model: {}, base: 'https://openrouter.ai/api/v1' } };
  const noop = () => {}, fakeEl = () => ({ append: noop, addEventListener: noop });
  const fetches = [];
  const ctx = { D: {}, lg: 0, T: k => k, el: fakeEl, $: fakeEl, document: { addEventListener: noop }, URL, AbortController, setTimeout, clearTimeout, console,
    load: (k, d) => (k in stored ? JSON.parse(JSON.stringify(stored[k])) : d), store: (k, v) => { stored[k] = JSON.parse(JSON.stringify(v)) },
    fetch: async (url, opt) => { fetches.push({ url, opt }); return { ok: true, json: async () => ({ choices: [{ message: { content: '{"sections":[]}' } }] }) } } };
  ctx.window = ctx;
  vm.createContext(ctx);
  let loaded = true;
  try { vm.runInContext(rd('ai-import.js'), ctx, { filename: 'ai-import.js' }); } catch (e) { loaded = false; console.log(e); }
  ok(loaded, 'ai-import.js runs in a stub environment');
  if (loaded) {
    const run = c => vm.runInContext(c, ctx);
    aiDone = (async () => {
      await run('aiKeysReady');
      ok(!/sk-old/.test(JSON.stringify(stored.ai)), 'AI keys: old plaintext keys are removed from localStorage');
      ok(run('aiCfg.key.compat') === 'sk-old-2', 'AI keys: still usable in memory during this session');
      run('aiCfg.key.compat="sk-new"; aiCfg.model.compat="m"; aiSave()');
      ok(!/sk-/.test(JSON.stringify(stored.ai)) && stored.ai.model.compat === 'm', 'AI keys: saving settings never writes the key');
      for (const bad of ['http://api.example.com/v1', 'ftp://x/y', 'https://user:pw@x.com/v1', 'https://x.com/v1?key=1', 'not a url', '']) {
        run('aiCfg.p="compat"; aiCfg.base=' + JSON.stringify(bad));
        let err = ''; try { await run('aiAsk([])'); } catch (e) { err = e.message; }
        ok(bad === '' ? err !== 'https' : err === 'https', 'AI address "' + bad + '" ' + (bad === '' ? 'falls back to the default https address' : 'is rejected'));
      }
      ok(!fetches.some(f => !/^https:/.test(f.url) && !/^https:/.test(String(f.url))), 'AI: no request is ever sent to a non-https address');
      run('aiCfg.base="https://my.host.com/api/v1/"');
      fetches.length = 0;
      try { await run('aiAsk([])'); } catch (e) { }
      const f = fetches[0];
      ok(f && f.url === 'https://my.host.com/api/v1/chat/completions', 'AI: valid https address is used as is');
      ok(f && f.opt.signal && f.opt.redirect === 'error' && f.opt.credentials === 'omit', 'AI: request has a timeout signal, no redirects, no cookies');
    })();
  }
}

// 3h. app/ and www/ are generated, not committed; every entry point builds them first
{
  const gi = rd('.gitignore').split(/\r?\n/).map(l => l.trim()), sc = pkg.scripts, wf = rd('.github/workflows/release.yml');
  ok(gi.includes('/app/') && gi.includes('/www/'), '.gitignore: app/ and www/ are generated and not committed');
  ok(/sync-app\.js/.test(sc.pretest) && /sync-web\.js/.test(sc.pretest) && /sync-app\.js/.test(sc.prestart) && /sync-app\.js/.test(sc.predist), 'package.json: npm test, start and dist build app/ (and www/) first');
  ok(/npm run sync:app[\s\S]*electron-builder/.test(wf) && /npm run cap/.test(wf) && !/npx cap sync/.test(wf), 'release.yml: the exe job builds app/, the apk job builds www/ before packing');
  ok(!/app\/sw\.js/.test(rd('scripts/release.js')), 'release.js stamps only the tracked sw.js');
}

// 3i. GitHub Pages: tests run before every deploy, only the web files are published
{
  const pg = rd('.github/workflows/pages.yml'), rel = rd('scripts/release.js');
  ok(/npm test[\s\S]*build-pages\.js[\s\S]*upload-pages-artifact[\s\S]*deploy-pages/.test(pg) && /needs: build/.test(pg), 'pages.yml: npm test runs before the deploy, the deploy job needs the build job');
  ok(/pages: write/.test(pg) && !/^permissions:[\s\S]{0,40}pages: write/m.test(pg), 'pages.yml: pages: write only in the deploy job');
  ok(rd('.gitignore').split(/\r?\n/).includes('_site/'), '.gitignore: _site/');
  ok(/'test'/.test(rel) && /'main'/.test(rel), 'release.js: runs npm test and releases only from main');
  ok(/cloud\.test\.js|tests\/cloud\.js/.test(pkg.scripts.test), 'npm test runs tests/cloud.js');
}

// 3g. no remote code or fonts, local fonts and SDK are complete, cache name follows the version
{
  const fontsCss = rd('fonts/fonts.css'), fontFiles = [...fontsCss.matchAll(/url\(([^)]+\.woff2)\)/g)].map(m => m[1]);
  ok(fontFiles.length >= 12 && fontFiles.every(f => fs.existsSync(path.join(root, 'fonts', f))), 'fonts/: every font file named in fonts.css exists (' + fontFiles.length + ')');
  const diffFonts = f => ['app', 'www'].filter(d => !fs.existsSync(path.join(root, d, 'fonts', f)) || !fs.readFileSync(path.join(root, 'fonts', f)).equals(fs.readFileSync(path.join(root, d, 'fonts', f))));
  const stale = ['fonts.css', ...fontFiles].filter(f => diffFonts(f).length);
  ok(!stale.length, 'fonts are copied into app/ and www/' + (stale.length ? ' | OUT OF DATE -> run: npm run sync:all' : ''));
  const remote = /(fonts\.googleapis|fonts\.gstatic|gstatic\.com)/;
  ok(!remote.test(rd('index.html')) && !remote.test(rd('www/index.html')) && !remote.test(rd('style.css')), 'html and css load no fonts or scripts from Google servers');
  ok(!remote.test(rd('cloud.js')) && !remote.test(rd('main.js').replace(/\/\/.*$/gm, '')) && !remote.test(rd('sw.js')), 'cloud.js, main.js and sw.js do not mention gstatic or Google Fonts hosts');
  const sdk = rd('firebase-sdk.js');
  ok(/export\{[^}]*\bas app\b/.test(sdk) || /export\s*\{[^}]*\bapp\b/.test(sdk), 'firebase-sdk.js exports app, auth, fs');
  ok(/import\('\.\/firebase-sdk\.js'\)/.test(rd('cloud.js')), 'cloud.js loads the local firebase-sdk.js');
  const sw = rd('sw.js'), files = [...sw.match(/const FILES=\[(.*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './');
  const miss = files.filter(f => !fs.existsSync(path.join(root, f)));
  ok(!miss.length, 'sw.js: every precached file exists' + (miss.length ? ' | MISSING: ' + miss.join(', ') : ''));
  ok(fontFiles.every(f => files.includes('fonts/' + f)) && files.includes('errors.js') && files.includes('firebase-sdk.js'), 'sw.js: fonts, errors.js and firebase-sdk.js are precached');
  ok(sw.includes("const CACHE='song-editor-v" + pkg.version + "'"), 'sw.js: cache name = song-editor-v' + pkg.version + ' (release.js keeps it in step)');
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
Promise.resolve(aiDone).then(() => setTimeout(() => {
  ok(sandbox.calls.join('|') === 'write:My_ song.json|share:file:///x/My_ song.json', 'bridge: blob download -> file in cache -> Share sheet');
  console.log(bad ? '\n' + bad + ' check(s) FAILED' : '\nAll checks passed');
  process.exit(bad ? 1 : 0);
}, 50));
