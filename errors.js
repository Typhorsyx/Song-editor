/* ===== Глобальні помилки: повідомлення користувачу й журнал останніх помилок (Бібліотека → Журнал помилок) ===== */
(function () {
  const KEY = 'song:errlog', MAX = 20, QUIET = 8000;
  const uk = () => { try { return lg === 1 } catch (e) { return false } };   // lg оголошено в app.js; до його завантаження мова невідома
  const ignore = m => /^ResizeObserver loop/.test(m) || m === 'Script error.';
  let lastToast = 0;
  function read() {
    try { const a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a : [] } catch (e) { return [] }
  }
  function add(kind, msg, where) {
    msg = String(msg || '').slice(0, 300);
    if (!msg || ignore(msg)) return;
    const rec = { t: Date.now(), kind, msg, at: String(where || '').slice(0, 300) };
    try { localStorage.setItem(KEY, JSON.stringify(read().concat(rec).slice(-MAX))) } catch (e) {}
    if (rec.t - lastToast > QUIET) {
      lastToast = rec.t;
      try { say(uk() ? 'Щось пішло не так. Подробиці: Бібліотека → Журнал помилок' : 'Something went wrong. Details: Library → Error log') } catch (e) {}
    }
  }
  const base = s => String(s || '').split('?')[0].split('/').pop();
  window.addEventListener('error', e => {
    if (e.target && e.target !== window) return;                               // помилки завантаження картинок/шрифтів сюди не потрапляють
    add('error', e.message || (e.error && e.error.message), base(e.filename) + ':' + e.lineno + ':' + e.colno);
  });
  window.addEventListener('unhandledrejection', e => {
    const r = e.reason;
    add('promise', r && r.message ? r.message : r, r && r.stack ? String(r.stack).split('\n').slice(1, 2).join('').trim().replace(/\(?https?:\/\/[^/]*\//, '(') : '');
  });
  window.errLog = { add, read, clear() { try { localStorage.removeItem(KEY) } catch (e) {} } };

  /* екран журналу: кнопка в Бібліотеці поруч з Експортом/Імпортом */
  window.addEventListener('load', () => {
    try {
      if (typeof el !== 'function' || typeof io !== 'function' || !document.getElementById('ioRow')) return;
      const L = { en: ['Error log', 'No errors recorded', 'Copy', 'Clear', 'Copied'], uk: ['Журнал помилок', 'Помилок немає', 'Копіювати', 'Очистити', 'Скопійовано'] };
      const tx = i => L[uk() ? 'uk' : 'en'][i], b = el('button', { id: 'errBtn' });
      const show = () => {
        io('err');
        const box = document.getElementById('ioBox'), list = read().reverse();
        const text = list.map(r => new Date(r.t).toISOString() + ' [' + r.kind + '] ' + r.msg + (r.at ? ' @ ' + r.at : '')).join('\n');
        box.append(el('div', { className: 'row' }, el('button', { textContent: T('back'), onclick: () => io() }), el('b', { textContent: tx(0) })));
        if (!list.length) { box.append(el('small', { textContent: tx(1) })); return }
        box.append(el('div', { className: 'row' },
          el('button', { className: 'on', textContent: tx(2), onclick: async () => { try { await navigator.clipboard.writeText(text); say(tx(4)) } catch (e) { const a = el('textarea', { value: text }); box.append(a); a.select() } } }),
          el('button', { textContent: tx(3), onclick: () => { window.errLog.clear(); show() } })));
        list.forEach(r => box.append(el('small', { textContent: new Date(r.t).toLocaleString() + ' · ' + r.msg + (r.at ? ' · ' + r.at : ''), style: 'display:block;margin:6px 0;word-break:break-word' })));
      };
      b.onclick = show;
      const lab = () => { b.textContent = tx(0) };
      lab(); document.getElementById('ioRow').append(b);
      document.getElementById('libBtn').addEventListener('click', lab);
      document.getElementById('lang').addEventListener('change', lab);
    } catch (e) {}
  });
})();
