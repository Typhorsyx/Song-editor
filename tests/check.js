// Checks before a build: JS syntax, www contents, Capacitor config, version, sync output.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..');
let bad = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) bad++; };
const rd = p => fs.readFileSync(path.join(root, p), 'utf8');

// 1. JS syntax
const js = ['sync-web.js', 'android-bridge.js', 'tests/check.js'];
for (const f of fs.readdirSync(path.join(root, 'www'))) if (f.endsWith('.js')) js.push('www/' + f);
for (const f of js) {
  const r = cp.spawnSync(process.execPath, ['--check', path.join(root, f)]);
  ok(r.status === 0, 'syntax ' + f + (r.status ? '\n' + r.stderr : ''));
}

// 2. www
const html = rd('www/index.html');
ok(!/cloud\.js/.test(html), 'www/index.html: no cloud.js (Google sign-in is off)');
ok(html.indexOf('android-bridge.js') > -1 && html.indexOf('android-bridge.js') < html.indexOf('app.js'), 'www/index.html: android-bridge.js loaded before app.js');
for (const f of ['style.css', 'app.js', 'translate.js', 'icon-192.png', 'icon-512.png']) ok(fs.existsSync(path.join(root, 'www', f)), 'www/' + f);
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
