// Logic tests: the real app code (app.js, ai-import.js) runs in jsdom; no browser needed. Run: npm test
const { loadApp } = require('./harness.js');
let bad = 0, n = 0;
const ok = (c, m, extra) => { n++; console.log((c ? 'OK   ' : 'FAIL ') + m + (!c && extra !== undefined ? '\n       got: ' + JSON.stringify(extra) : '')); if (!c) bad++; };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m, a);
const J = JSON.stringify;

// ---------- the app starts without errors ----------
{
  const a = loadApp();
  ok(!a.problems.length, 'app: translate.js, app.js, ai-import.js load without errors', a.problems);
  ok(a.run('typeof lib') === 'object' && a.run('lib.length') === 1, 'app: starts with one empty song');
  a.close();
}

// ---------- transposition (text of the song) ----------
{
  const a = loadApp(), set = (txt, key = 0, mode = 0) => a.run(`$('mode').value=${mode};names();$('key').value=${key};chords();t.value=${J(txt)};t.setSelectionRange(0,0)`);
  const SRC = '[Verse 1]\n[C] [G/B] [Am7] [F#m] [Bb] [Dsus4/A]\n! remark: play C G softly\nC G lyrics stay as they are [Chorus ×2]';
  set(SRC); a.run('transpose(2)');
  eq(a.run('t.value'), '[Verse 1]\n[D] [A/C#] [Bm7] [G#m] [C] [Esus4/B]\n! remark: play C G softly\nC G lyrics stay as they are [Chorus ×2]', 'transpose +2 (to D, sharps): chords move, section names, remarks and lyrics stay');
  eq(a.run('keyNow()'), [2, 0], 'transpose +2: the song key moves with it (C → D)');
  set(SRC); a.run('transpose(5)');
  eq(a.run('t.value').split('\n')[1], '[F] [C/E] [Dm7] [Bm] [Eb] [Gsus4/D]', 'transpose +5 (to F, flats): Bb-side spelling');
  set(SRC); a.run('transpose(-1)');
  eq(a.run('t.value').split('\n')[1], '[B] [F#/A#] [G#m7] [Fm] [A] [C#sus4/G#]', 'transpose -1 (to B, sharps)');
  set('[C] [Dm] [Em] [F] [G] [Am] [Bdim]'); a.run('transpose(3)'); a.run('transpose(-3)');
  eq(a.run('t.value'), '[C] [Dm] [Em] [F] [G] [Am] [Bdim]', 'transpose +3 then -3 returns the original');
  set('[C] [G]'); a.run('transpose(0)'); a.run('transpose(12)');
  eq(a.run('t.value'), '[C] [G]', 'transpose by 0 or by an octave changes nothing');
  set('[C] [G]'); for (let i = 0; i < 12; i++) a.run('transpose(1)');
  eq(a.run('t.value'), '[C] [G]', 'twelve half-steps up come back to the same chords');
  a.close();
}

// ---------- chord parsing ----------
{
  const a = loadApp(), P = c => a.run(`(()=>{const x=parseChord(${J(c)});return [x.root,x.bass,x.ints]})()`);
  eq(P('C'), [0, 0, [0, 4, 7]], 'parseChord C');
  eq(P('Am7'), [9, 9, [0, 3, 7, 10]], 'parseChord Am7');
  eq(P('C/E'), [0, 4, [0, 4, 7]], 'parseChord C/E (bass E)');
  eq(P('Csus4')[2], [0, 5, 7], 'parseChord Csus4');
  eq(P('Gsus2')[2], [0, 2, 7], 'parseChord Gsus2');
  eq(P('Cdim')[2], [0, 3, 6], 'parseChord Cdim');
  eq(P('Caug')[2], [0, 4, 8], 'parseChord Caug');
  eq(P('Cmaj7')[2], [0, 4, 7, 11], 'parseChord Cmaj7');
  eq(P('C9')[2], [0, 4, 7, 10, 14], 'parseChord C9');
  eq(P('Cadd9')[2], [0, 4, 7, 14], 'parseChord Cadd9');
  eq(P('C5')[2], [0, 7], 'parseChord C5 (power chord, no third)');
  eq(P('Cm6')[2], [0, 3, 7, 9], 'parseChord Cm6');
  eq(P('Bb')[0], 10, 'parseChord Bb root = 10');
  eq(P('F#m')[0], 6, 'parseChord F#m root = 6');
  a.close();
}

// ---------- spelling and capo/view shift ----------
{
  const a = loadApp(), r = c => a.run(c);
  r("accPref='b'"); eq(r("spellAcc('C#m/G#')"), 'Dbm/Ab', 'spellAcc: flats'); eq(r("spellAcc('F#')"), 'Gb', 'spellAcc: F# → Gb');
  r("accPref='#'"); eq(r("spellAcc('Bb')"), 'A#', 'spellAcc: sharps'); eq(r("spellAcc('Ebm/Bb')"), 'D#m/A#', 'spellAcc: slash chord');
  r("accPref=''"); eq(r("spellAcc('Bb')"), 'Bb', 'spellAcc: no preference leaves names alone');
  r('$("mode").value=0;names();$("key").value=0;chords()');
  eq(r("shiftName('C',2,2)"), 'D', 'shiftName C +2 = D'); eq(r("shiftName('G/B',2,2)"), 'A/C#', 'shiftName slash chord');
  eq(r("shiftName('Am7',-3,-3)"), 'F#m7', 'shiftName Am7 -3 = F#m7'); eq(r("shiftName('C',12,12)"), 'C', 'shiftName by an octave = same');
  eq(r("shiftName('Verse',2,2)"), 'Verse', 'shiftName: a non-chord stays as it is');
  r("accPref='b'"); eq(r("shiftName('C',1,1)"), 'Db', 'shiftName with the flats preference: Db');
  a.close();
}

// ---------- cleanSong: data from files and from the cloud is untrusted ----------
{
  const a = loadApp(), C = o => a.run(`cleanSong(JSON.parse(${J(J(o))}))`), S = x => J(x);
  eq(a.run('cleanSong(null)'), null, 'cleanSong(null) = null'); eq(C({}), null, 'cleanSong without text = null'); eq(C({ text: 5 }), null, 'cleanSong: text must be a string');
  const s = C({ text: '[C] hello', notes: { title: 'x'.repeat(500), author: 'y', sig: 'abc', beat: '9', bpm: 90 }, key: [99, 5], sync: { capo: 20, off: 999, times: Array(6000).fill(1.5).concat([NaN]), view: -4 }, evil: 'drop me' });
  ok(s.text === '[C] hello', 'cleanSong keeps the text exactly');
  ok(s.notes.title.length === 200, 'cleanSong: title cut to 200 characters');
  ok(s.notes.sig === '4/4' && s.notes.beat === '1', 'cleanSong: bad signature and beat fall back to defaults', [s.notes.sig, s.notes.beat]);
  eq(s.key, [11, 0], 'cleanSong: key clamped to 0..11, mode to 0/1');
  ok(s.sync.capo === 9 && s.sync.off === 400 && s.sync.view === 0, 'cleanSong: capo ≤ 9, offset ≤ 400, view ≥ 0', s.sync);
  ok(s.sync.times.length === 5000, 'cleanSong: at most 5000 sync marks', s.sync.times.length);
  ok(!('evil' in s), 'cleanSong drops unknown fields');
  const p = a.run(`(()=>{const x=cleanSong(JSON.parse('{"text":"a","notes":{"params":[{"name":"p","unit":"zz","vals":[{"n":"__proto__","v":1},{"n":"1/4","v":"9"}]}]},"__proto__":{"polluted":1}}'));return [x,({}).polluted]})()`);
  ok(p[1] === undefined, '__proto__ in imported data does not pollute Object');
  const s2 = C(JSON.parse(S(s)));   // default notes get a "custom" flag on the second pass; after that the result is stable
  ok(S(C(JSON.parse(S(s2)))) === S(s2), 'cleanSong is stable: cleaning an already clean song changes nothing');
  a.close();
}

// ---------- import ----------
{
  const a = loadApp(), say = () => a.msg();
  const pack = songs => J({ app: 'song-editor', v: 1, songs });
  const song = (title, text) => ({ text, notes: { title }, key: [0, 0] });
  a.run(`importSongs(${J(pack([song('One', '[C] one'), song('Two', '[G] two')]))})`);
  ok(a.run('lib.length') === 2 && /2/.test(say()), 'import: two songs added, the empty starting song is replaced', [a.run('lib.length'), say()]);
  a.run(`importSongs(${J(pack([song('One', '[C] one')]))})`);
  ok(a.run('lib.length') === 2 && /1/.test(say()), 'import: an identical song is skipped, not duplicated', [a.run('lib.length'), say()]);
  a.run(`importSongs(${J(pack([song('One', '[D] other text')]))})`);
  ok(a.run('lib.length') === 3 && a.run('lib.some(e=>e.notes.title==="One (2)")'), 'import: same title, different text → "One (2)"', a.run('lib.map(e=>e.notes.title)'));
  const before = a.run('lib.length');
  for (const [name, src] of [['text that is not JSON', 'hello'], ['another app', J({ app: 'x', songs: [song('A', 'a')] })], ['songs is not a list', J({ app: 'song-editor', songs: 'no' })],
    ['empty list', pack([])], ['no valid song inside', pack([{ foo: 1 }])]]) {
    a.run(`importSongs(${J(src)})`);
    ok(a.run('lib.length') === before && say() === 'This is not a song export', 'import rejects: ' + name, [a.run('lib.length'), say()]);
  }
  ok(JSON.parse(a.w.localStorage.getItem('song:songs')).length === a.run('lib.length'), 'import: the library is saved to storage');
  a.run(`importSongs(${J(pack([song('<img src=x onerror=alert(1)>', '<script>alert(1)</script>')]))})`);
  a.run('renderList()');
  ok(!a.w.document.querySelector('#libList img, #libList script'), 'import: HTML in a title or text is shown as text, never as markup');
  a.close();
}

// ---------- AI import: merging the recognized structure into the song text ----------
{
  const a = loadApp(), B = (ai, text, over = false, expand = false) => a.run(`aiBuild(${J(ai)},${J(text)},${over},${expand})`);
  const lines = s => s.split('\n').map(l => l.trim()).filter(Boolean);
  eq(a.run("AI_SUP('F♯m⁷ B♭ C^')"), 'F#m7 Bb C', 'AI_SUP: ♯ ♭ and superscripts become plain ASCII');
  const ps = a.run("aiParse('x\\n[Verse 1]\\na\\n[Pre-chorus 2]\\nb\\n[Chorus]\\nc')");
  ok(ps.pre.join() === 'x' && ps.secs.map(s => s.name + s.num).join() === 'Verse1,Prechorus2,Chorus', 'aiParse: sections, numbers and text before the first section', ps);
  const text = '[Verse 1]\nHello world\nSecond line\n\n[Chorus]\nSing out';
  const ai = { sections: [{ name: 'Verse', number: '1', repeat: 1, remarks: ['soft'], chords: ['C G', 'Am F'] }, { name: 'Chorus', repeat: 2, chords: ['F C'] }, { name: 'Banana', chords: ['X'] }] };
  let r = lines(B(ai, text));
  eq(r, ['[Verse 1]', '! soft', '[C] [G]', 'Hello world', '[Am] [F]', 'Second line', '[Chorus ×2]', '[F] [C]', 'Sing out'], 'aiBuild: chord rows go above the matching lyric lines, remarks under the header, repeats as ×2, unknown section dropped');
  r = lines(B(ai, text, false, true));
  ok(r.filter(l => l === '[Chorus]').length === 2 && r.filter(l => l === 'Sing out').length === 2, 'aiBuild (expand): ×2 becomes two Chorus sections with the lyrics copied', r);
  r = lines(B({ sections: [{ name: 'Verse', chords: ['G'] }] }, '[Verse]\n[C] Hello'));
  eq(r, ['[Verse]', '[C] Hello'], 'aiBuild: existing chords are kept when "replace" is off');
  r = lines(B({ sections: [{ name: 'Verse', chords: ['G'] }] }, '[Verse]\n[C] Hello', true));
  eq(r, ['[Verse]', '[G]', 'Hello'], 'aiBuild: existing chords are replaced when "replace" is on');
  r = lines(B({ sections: [{ name: 'Chorus', chords: ['F'] }] }, '[Verse]\nla la'));
  ok(r.includes('[Verse]') && r.includes('la la') && r.includes('[Chorus]') && r.includes('[F]'), 'aiBuild: sections missing from the answer stay, new ones are added', r);
  ok(B({}, 'plain text').includes('plain text'), 'aiBuild: an empty answer does not lose the text');
  a.close();
}

// ---------- setlist: key and capo chosen in the view belong to the setlist item, not to the song ----------
{
  const a = loadApp();
  a.run("t.value='[C] hello [G] world';record();snap()");
  a.run("playing={set:{items:[{song:lib[0].id,view:0,capo:0}]},i:0};openPreview()");
  a.run("$('pvView').value='3';$('pvView').onchange()");
  eq([a.run('playing.set.items[0].view'), a.run('SY.view||0'), a.run('viewShift()')], [3, 0, 3], 'setlist: key change in the view goes to the setlist item, the song keeps its own key');
  a.run("$('pvCapo').value='2';$('pvCapo').onchange()");
  eq([a.run('playing.set.items[0].capo'), a.run('SY.capo||0'), a.run('capo()')], [2, 0, 2], 'setlist: capo change in the view goes to the setlist item');
  a.run("playing=null;$('pvView').value='5';$('pvView').onchange()");
  eq([a.run('SY.view'), a.run('viewShift()')], [5, 5], 'no setlist: key change in the view is stored with the song');
  a.close();
}

console.log(bad ? '\n' + bad + ' of ' + n + ' logic check(s) FAILED' : '\nAll ' + n + ' logic checks passed');
process.exit(bad ? 1 : 0);
