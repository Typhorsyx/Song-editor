// Loads the real web app (translate.js, app.js, ai-import.js) into jsdom so the logic can be tested without a browser.
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');

function loadApp(opts = {}) {
  const problems = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => problems.push(e.message.split('\n')[0]));
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script src="[^"]+"><\/script>/g, '').replace(/<link[^>]*>/g, '');
  const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'http://localhost/', virtualConsole: vc, pretendToBeVisual: true });
  const w = dom.window;
  // browser features jsdom does not have
  w.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {} });
  for (const f of ['scrollTo', 'scrollBy', 'scrollIntoView']) w.Element.prototype[f] = function () {};
  w.scrollTo = () => {};
  const grad = { addColorStop() {} };
  w.HTMLCanvasElement.prototype.getContext = () => ({ canvas: {}, measureText: () => ({ width: 10 }), createLinearGradient: () => grad, createRadialGradient: () => grad,
    getImageData: () => ({ data: [] }), fillRect() {}, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {}, arc() {}, save() {}, restore() {},
    scale() {}, translate() {}, setTransform() {}, fillText() {}, rect() {}, clip() {}, closePath() {}, quadraticCurveTo() {}, bezierCurveTo() {}, drawImage() {}, setLineDash() {}, roundRect() {} });
  if (opts.before) opts.before(w);
  if (opts.storage) for (const k in opts.storage) w.localStorage.setItem(k, opts.storage[k]);
  for (const f of opts.scripts || ['translate.js', 'app.js', 'ai-import.js']) {
    const sc = w.document.createElement('script');
    sc.textContent = fs.readFileSync(path.join(root, f), 'utf8');
    w.document.body.append(sc);
  }
  // top-level let/const of the page are not window properties: evaluate code inside the page scope
  const run = code => w.eval(code);
  const close = () => { try { w.close() } catch (e) {} };
  return { w, run, problems, close, msg: () => w.document.getElementById('msg').textContent };
}
module.exports = { loadApp };
