// Builds firebase-sdk.js (the Firebase SDK, bundled locally) from sdk/entry.js. Run after changing the SDK version or sdk/entry.js:
//   npm run build:sdk   then   npm run sync:all
const esbuild = require('esbuild'), path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..');
esbuild.build({
  entryPoints: [path.join(root, 'sdk/entry.js')], outfile: path.join(root, 'firebase-sdk.js'),
  bundle: true, minify: true, format: 'esm', target: 'es2020', platform: 'browser', legalComments: 'none', logLevel: 'info',
  banner: { js: '/* Firebase JS SDK ' + require('firebase/package.json').version + ' (Apache-2.0), bundled locally. Built by scripts/build-sdk.js */' }
}).then(() => console.log((fs.statSync(path.join(root, 'firebase-sdk.js')).size / 1024).toFixed(0) + ' KB')).catch(() => process.exit(1));
