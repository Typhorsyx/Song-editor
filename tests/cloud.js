// Cloud tests: the real cloud.js runs in jsdom on top of the real app, with an in-memory fake of Firebase (no network, no account).
// The Firestore rules are not checked here (they need the Firebase emulator); only what the app writes and deletes.
const { loadApp } = require('./harness.js');
let bad = 0, n = 0;
const ok = (c, m, extra) => { n++; console.log((c ? 'OK   ' : 'FAIL ') + m + (!c && extra !== undefined ? '\n       got: ' + JSON.stringify(extra) : '')); if (!c) bad++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DAY = 864e5;

// ---------- fake Firebase SDK (the parts cloud.js uses) ----------
function makeSdk(clock) {
  const data = new Map(), listeners = new Set(), SERVER = { server: true }, batches = [];
  const ref = path => ({ path, id: path.split('/').pop() }), col = path => ({ col: true, path });
  const conv = v => { const o = {}; for (const k in v) { const x = v[k]; o[k] = Object.prototype.toString.call(x) === '[object Date]' ? { toMillis: () => x.getTime() } : x === SERVER ? { toMillis: () => clock.server() } : x; } return o; };
  const snapDoc = path => ({ id: path.split('/').pop(), ref: ref(path), exists: () => data.has(path), data: () => data.get(path) });
  const list = q => [...data.keys()].filter(k => k.startsWith(q.path + '/') && !k.slice(q.path.length + 1).includes('/')).map(snapDoc).filter(d => (q.w || []).every(c => d.data()[c.f] === c.v));
  const notify = () => listeners.forEach(f => Promise.resolve().then(f));
  let ids = 0;
  const fs = {
    getFirestore: () => ({}), serverTimestamp: () => SERVER, where: (f, op, v) => ({ f, op, v }),
    collection: (db, ...p) => col(p.join('/')), query: (c, ...w) => ({ col: true, path: c.path, w }),
    doc: (a, ...p) => a && a.col ? ref(a.path + '/auto' + (++ids)) : ref(p.join('/')),
    getDoc: async r => snapDoc(r.path), getDocs: async q => ({ docs: list(q) }),
    setDoc: async (r, v) => { data.set(r.path, conv(v)); notify(); },
    deleteDoc: async r => { data.delete(r.path); notify(); },
    writeBatch: () => { const ops = []; return { set: (r, v) => ops.push([r, v]), commit: async () => { batches.push(ops.map(([r, v]) => [r.path, conv(v)])); ops.forEach(([r, v]) => data.set(r.path, conv(v))); notify(); } }; },
    onSnapshot: (t, cb) => {
      const fire = () => { if (!listeners.has(fire)) return; cb(t.col ? { docs: list(t) } : { exists: () => data.has(t.path), data: () => data.get(t.path) }); };
      listeners.add(fire); Promise.resolve().then(fire); return () => listeners.delete(fire);
    }
  };
  const auth = { GoogleAuthProvider: function () {}, getAuth: () => ({}), getRedirectResult: async () => null, onAuthStateChanged: () => () => {}, signInWithPopup: async () => {}, signInWithRedirect: async () => {}, signOut: async () => {} };
  return { app: { initializeApp: () => ({}) }, auth, fs, data, batches };
}
const song = (text, updated) => ({ data: JSON.stringify({ text, notes: { title: '', author: '', bpm: '82', sig: '4/4', beat: '1', params: [] }, key: [0, 0], sync: {} }), updated, deleted: false });
const ts = ms => ({ toMillis: () => ms });

// mode: 'ok' = the server Date header is right, 'behind' = server is 5 days behind this device, 'fail' = the probe fails
async function boot({ mode = 'ok', seed, local } = {}) {
  const clock = { server: () => Date.now() + (mode === 'behind' ? -5 * DAY : 0) }, sdk = makeSdk(clock);
  const a = loadApp({ scripts: ['translate.js', 'app.js', 'cloud.js', 'ai-import.js'], before: w => {
    w.cloudSdk = sdk;
    w.fetch = async url => { if (mode === 'fail') throw new Error('offline'); return { ok: false, headers: { get: h => (/date/i.test(h) ? new Date(clock.server()).toUTCString() : null) } }; };
  } });
  if (local) local(a);
  if (seed) seed(sdk, a);
  await a.run('cloudTest.loadFb()');
  await a.w.cloudTest.onUser({ uid: 'u1', displayName: 'Tester' });
  await sleep(80);
  return { a, sdk };
}
const lib = a => JSON.parse(a.run('JSON.stringify(lib.map(e=>({id:e.id,text:e.text,updated:e.updated})))'));
const remoteSong = (sdk, id) => sdk.data.get('users/u1/songs/' + id);
const finish = (...rs) => rs.forEach(r => r.a.close());

(async () => {
  // 1. first sign-in: the profile is created in one batch, the local song goes up
  {
    const r = await boot({ local: a => a.run("t.value='[C] local song';record();snap()") });
    const id = r.a.run('curId'), prof = r.sdk.data.get('users/u1'), rs = remoteSong(r.sdk, id);
    ok(prof && /^[A-HJ-NP-Z2-9]{8}$/.test(prof.code) && r.sdk.data.get('codes/' + prof.code)?.uid === 'u1', 'sign-in: profile and ID code are created');
    ok(r.sdk.batches.some(b => b.some(([p]) => p === 'users/u1') && b.some(([p]) => p.startsWith('codes/'))), 'sign-in: profile and code are written in one batch (the rules need that)');
    ok(rs && !rs.deleted && JSON.parse(rs.data).text === '[C] local song', 'sign-in: the local song is uploaded');
    ok(!r.sdk.data.has('users/u1/songs/' + lib(r.a).find(e => e.id !== id)?.id), 'sign-in: an empty song is not uploaded');
    finish(r);
  }
  // 2. a song that exists only in the cloud appears here
  {
    const r = await boot({ seed: sdk => sdk.data.set('users/u1/songs/cloud1', song('[G] from the cloud', Date.now())) });
    ok(lib(r.a).some(e => e.id === 'cloud1' && e.text === '[G] from the cloud'), 'sync: a cloud-only song is added to the library');
    finish(r);
  }
  // 3. newer in the cloud wins, newer here wins
  {
    let id;
    const r = await boot({ local: a => { a.run("t.value='old local';record();snap()"); id = a.run('curId'); }, seed: (sdk, a) => sdk.data.set('users/u1/songs/' + id, song('NEWER CLOUD', Date.now() + 5000)) });
    ok(r.a.run('t.value') === 'NEWER CLOUD' && lib(r.a).find(e => e.id === id).text === 'NEWER CLOUD', 'sync: a newer cloud version replaces the local one (and the open editor)');
    finish(r);
    let id2;
    const q = await boot({ local: a => { a.run("t.value='NEWER LOCAL';record();snap()"); id2 = a.run('curId'); }, seed: sdk => sdk.data.set('users/u1/songs/' + id2, song('older cloud', 1000)) });
    ok(JSON.parse(remoteSong(q.sdk, id2).data).text === 'NEWER LOCAL' && q.a.run('t.value') === 'NEWER LOCAL', 'sync: a newer local version is uploaded, the local text stays');
    finish(q);
  }
  // 4. deletions
  {
    let other;
    const r = await boot({ local: a => { a.run("t.value='keep me';record();snap()"); a.run("lib.push({...newEntry(),text:'delete me',notes:{...fresh(),title:'Del'}});store('songs',lib)"); other = a.run("lib[lib.length-1].id"); },
      seed: (sdk, a) => sdk.data.set('users/u1/songs/' + a.run("lib[lib.length-1].id"), { data: '', updated: Date.now() + 5000, deleted: true }) });
    ok(!lib(r.a).some(e => e.id === other), 'sync: a newer deletion in the cloud removes the song here');
    finish(r);
    let id;
    const q = await boot({ local: a => { a.run("t.value='first';record();snap()"); a.run("lib.push({...newEntry(),text:'second',notes:{...fresh(),title:'Two'}});store('songs',lib)"); id = a.run("lib[lib.length-1].id"); } });
    ok(q.a.w.cloudTest.cloudIds().includes(id) && !remoteSong(q.sdk, id).deleted, 'sync: both songs are in the cloud after sign-in');
    q.a.run("deleteSong(songOf(" + JSON.stringify(id) + "))"); await q.a.w.cloudTest.reconcile(); await sleep(30);
    ok(remoteSong(q.sdk, id).deleted === true, 'sync: a song deleted here gets a deletion mark in the cloud');
    finish(q);
    let id3;
    const s = await boot({ local: a => { a.run("t.value='first';record();snap()"); a.run("lib.push({...newEntry(),text:'restore me',notes:{...fresh(),title:'Three'}});store('songs',lib)"); id3 = a.run("lib[lib.length-1].id"); },
      seed: (sdk, a) => sdk.data.set('users/u1/songs/' + a.run("lib[lib.length-1].id"), { data: '', updated: 1000, deleted: true }) });
    ok(lib(s.a).some(e => e.id === id3) && remoteSong(s.sdk, id3).deleted === false, 'sync: a local edit newer than an old deletion mark brings the song back');
    finish(s);
  }
  // 5. expired shares are deleted by the app, by SERVER time
  const share = (id, expireAt) => (sdk, a) => sdk.data.set('shares/' + id, { from: 'u2', fromName: 'Bob', to: 'u1', title: 'Old', count: 1, payload: '{}', createdAt: ts(1), expireAt: ts(expireAt) });
  {
    const r = await boot({ mode: 'ok', seed: share('exp', Date.now() - DAY) });
    ok(!r.sdk.data.has('shares/exp'), 'shares: an expired share is deleted (device clock is right)');
    finish(r);
    const f = await boot({ mode: 'ok', seed: (sdk, a) => { share('fresh', Date.now() + 10 * DAY)(sdk, a); } });
    ok(f.sdk.data.has('shares/fresh'), 'shares: a share that has not expired is kept');
    finish(f);
    const b = await boot({ mode: 'behind', seed: share('ahead', Date.now() - DAY) });
    ok(b.sdk.data.has('shares/ahead'), 'shares: device clock 5 days ahead of the server does NOT delete a share that is still alive');
    finish(b);
    const x = await boot({ mode: 'fail', seed: share('nosrv', Date.now() - DAY) });
    ok(x.sdk.data.has('shares/nosrv'), 'shares: server time unknown (no connection to the probe) → nothing is deleted');
    finish(x);
  }
  // 6. sending: expireAt follows the server clock, so a device clock that runs ahead cannot be rejected by the rules (max 31 days)
  {
    const r = await boot({ mode: 'behind', local: a => { a.run("t.value='[C] share me';record();snap()"); } });
    const id = r.a.run('curId');
    await r.a.w.eval("cloudTest.sendTo({uid:'u2',name:'Bob',code:'ABCDEFGH'},new Set([" + JSON.stringify(id) + "]))");
    const batch = r.sdk.batches.find(b => b.some(([p]) => p.startsWith('shares/'))), sh = batch && batch.find(([p]) => p.startsWith('shares/'))[1];
    const serverNow = Date.now() - 5 * DAY, exp = sh && sh.expireAt.toMillis();
    ok(sh && Math.abs(exp - (serverNow + 30 * DAY)) < 10000 && exp - serverNow <= 31 * DAY, 'send: expireAt = server time + 30 days, below the 31-day limit of the rules even with a device clock that is 5 days ahead');
    ok(batch.some(([p]) => p === 'users/u1/meta/shareRate'), 'send: the "last sent" marker is written in the same batch (rate limit)');
    finish(r);
  }
  console.log(bad ? '\n' + bad + ' of ' + n + ' cloud check(s) FAILED' : '\nAll ' + n + ' cloud checks passed');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
