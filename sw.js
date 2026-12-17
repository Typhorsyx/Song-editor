const CACHE='song-editor-v2.4.4';   // release.js keeps this equal to the package.json version
const FILES=['./','index.html','style.css','errors.js','app.js','translate.js','cloud.js','pwa.js','ai-import.js','backup.js','firebase-sdk.js','fonts/fonts.css','fonts/jetbrains-mono-cyrillic-400-normal.woff2','fonts/jetbrains-mono-cyrillic-700-normal.woff2','fonts/jetbrains-mono-latin-400-normal.woff2','fonts/jetbrains-mono-latin-700-normal.woff2','fonts/jetbrains-mono-latin-ext-400-normal.woff2','fonts/jetbrains-mono-latin-ext-700-normal.woff2','fonts/nunito-cyrillic-500-normal.woff2','fonts/nunito-cyrillic-700-normal.woff2','fonts/nunito-latin-500-normal.woff2','fonts/nunito-latin-700-normal.woff2','fonts/nunito-latin-ext-500-normal.woff2','fonts/nunito-latin-ext-700-normal.woff2','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('song-editor-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>clients.claim())));
// network first (so updates arrive), cache when offline
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r})
    .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()))));
});
