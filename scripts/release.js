#!/usr/bin/env node
'use strict';
// Usage: npm run release -- patch|minor|major|1.2.3
// Bumps the version in package.json, package-lock.json and android/app/build.gradle,
// commits, tags vX.Y.Z and pushes. The tag starts the GitHub Actions workflows
// (.github/workflows), which build the apps and attach them to the GitHub Release.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const GRADLE = 'android/app/build.gradle';

// On Windows only npm (npm.cmd) needs a shell; git must NOT go through one, or a message
// like "Release v1.1.0" is split into separate arguments.
const needsShell = (cmd) => process.platform === 'win32' && cmd === 'npm';
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', shell: needsShell(cmd), cwd: root, ...opts });
const out = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', shell: needsShell(cmd), cwd: root }).trim();

const bump = process.argv[2];
if (!bump || !/^(patch|minor|major|\d+\.\d+\.\d+)$/.test(bump)) {
  console.error('Usage: npm run release -- patch|minor|major|1.2.3');
  process.exit(1);
}
if (out('git', ['status', '--porcelain'])) {
  console.error('Working tree is not clean: commit or stash your changes first.');
  process.exit(1);
}
const branch = out('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
if (branch !== 'main') {
  console.error(`Releases are made from main, you are on ${branch}.`);
  process.exit(1);
}
console.log(`Releasing from branch ${branch}`);
// everything must be green BEFORE the version is bumped and the tag is pushed (CI runs the same tests, but then the tag already exists)
console.log('Running npm test first...');
try { run('npm', ['test']); } catch { console.error('Tests failed: nothing was changed, fix them and run the release again.'); process.exit(1); }
if (out('git', ['status', '--porcelain'])) { console.error('npm test changed tracked files (see git status): commit them first.'); process.exit(1); }

const files = ['package.json', 'package-lock.json'];
const gradlePath = path.join(root, GRADLE);
const hasGradle = fs.existsSync(gradlePath);
const gradleBefore = hasGradle ? fs.readFileSync(gradlePath, 'utf8') : null;
const revert = () => {
  run('git', ['checkout', '--', ...files]);
  if (hasGradle) fs.writeFileSync(gradlePath, gradleBefore);
};

run('npm', ['version', bump, '--no-git-tag-version']);
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const tag = `v${version}`;
if (out('git', ['tag', '--list', tag])) {
  console.error(`Tag ${tag} already exists.`);
  revert();
  process.exit(1);
}

// Android: versionName = 1.2.3, versionCode = 1*10000 + 2*100 + 3 = 10203 (always grows with the version)
if (hasGradle) {
  const [ma, mi, pa] = version.split('-')[0].split('.').map(Number);
  const code = ma * 10000 + mi * 100 + pa;
  let g = gradleBefore;
  const next = g
    .replace(/versionName\s+"[^"]*"/, `versionName "${version}"`)
    .replace(/versionCode\s+\d+/, `versionCode ${code}`);
  if (next === g && !g.includes(`versionName "${version}"`)) {
    console.error(`Could not update versionName/versionCode in ${GRADLE}.`);
    revert();
    process.exit(1);
  }
  fs.writeFileSync(gradlePath, next);
  files.push(GRADLE);
  console.log(`Android: versionName ${version}, versionCode ${code}`);
}

// the service worker cache name follows the release version (otherwise installed copies keep stale files)
for (const f of ['sw.js']) {   // app/ is generated from the root files, only the root sw.js is tracked
  const p = path.join(root, f);
  if (!fs.existsSync(p)) continue;
  const t = fs.readFileSync(p, 'utf8'), n = t.replace(/song-editor-v[\w.]+/, `song-editor-v${version}`);
  if (n !== t) fs.writeFileSync(p, n);
  files.push(f);
}

// the version shown in Settings (app.js: const VERSION='x.y.z')
{
  const p = path.join(root, 'app.js'), t = fs.readFileSync(p, 'utf8'), n = t.replace(/const VERSION='[^']*'/, `const VERSION='${version}'`);
  if (n === t && !t.includes(`const VERSION='${version}'`)) { console.error('Could not update VERSION in app.js.'); revert(); process.exit(1); }
  if (n !== t) fs.writeFileSync(p, n);
  files.push('app.js');
}

run('git', ['add', ...files]);
run('git', ['commit', '-m', `Release ${tag}`]);
run('git', ['tag', '-a', tag, '-m', `Song Editor ${tag}`]);
run('git', ['push', 'origin', branch]);
run('git', ['push', 'origin', tag]);

let repo = 'Typhorsyx/Song-editor';
try {
  const m = out('git', ['remote', 'get-url', 'origin']).match(/github\.com[:/](.+?)(?:\.git)?$/);
  if (m) repo = m[1];
} catch { /* keep default */ }
console.log(`\nDone. GitHub Actions is now building ${tag}; the Release appears in a few minutes:`);
console.log(`https://github.com/${repo}/releases`);
