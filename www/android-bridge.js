// Song Editor: Android bridge. Loaded only inside the Capacitor app; in a browser it does nothing.
// The web app saves exports through <a download href="blob:...">, which the Android WebView ignores.
// Here such clicks are caught, the data is written to a cache file and the system Share sheet opens
// ("Save to Drive / Files", messengers, e-mail...).
(function () {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const P = C.Plugins || {};
  const origClick = HTMLAnchorElement.prototype.click;

  async function shareBlob(url, name) {
    try {
      const text = await (await fetch(url)).text();
      const safe = String(name).replace(/[\\/:*?"<>|]+/g, '_') || 'song.json';
      const f = await P.Filesystem.writeFile({ path: safe, data: text, directory: 'CACHE', encoding: 'utf8' });
      await P.Share.share({ title: safe, dialogTitle: safe, url: f.uri });
    } catch (e) {
      console.error('Song Editor: save failed', e);
    }
  }

  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute('download') && /^blob:/.test(this.href) && P.Filesystem && P.Share) {
      shareBlob(this.href, this.getAttribute('download'));
      return;
    }
    return origClick.call(this);
  };
})();
