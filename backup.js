/* ===== Резервні копії пісень: автоматичні знімки, відновлення, захист від втрати ===== */
Object.assign(D,{
  bkBtn:['Backups','Резервні копії'],
  bkNote:['Copies are made automatically and stored on this device only. Also save a file from time to time: copies disappear if app data is cleared or the app is removed.','Копії створюються автоматично і зберігаються лише на цьому пристрої. Час від часу зберігайте ще й файл: копії зникнуть, якщо очистити дані застосунку або видалити його.'],
  bkNow:['Back up now','Зробити копію зараз'],bkExport:['Save to file…','Зберегти у файл…'],
  bkNone:['No copies yet','Копій ще немає'],bkN:['songs: ','пісень: '],
  bkWauto:['automatic','автоматична'],bkWmanual:['manual','вручну'],bkWdelete:['before deleting','перед видаленням'],bkWimport:['before import','перед імпортом'],bkWrestore:['before restore','перед відновленням'],
  bkRestore:['tap to restore','торкніться, щоб відновити'],bkAsCopy:['already in library · tap to add a copy','вже є в бібліотеці · торкніться, щоб додати копію'],bkMissing:['not in library','немає в бібліотеці'],
  bkReplace:['Replace the whole library with this copy','Замінити всю бібліотеку цією копією'],bkSure:['Tap again to confirm','Торкніться ще раз для підтвердження'],
  bkDone:['Restored','Відновлено'],bkSaved:['Copy saved','Копію збережено'],bkSame:['Nothing changed since the last copy','Відтоді нічого не змінилося'],
  bkUnavail:['Copies are unavailable here','Копії тут недоступні'],bkCopy:['copy','копія'],bkAudio:['Audio files are not included in copies.','Аудіофайли в копії не входять.'],
  bkBig:['The library is getting large. Save a file and remove songs you no longer need.','Бібліотека стає завеликою. Збережіть файл і видаліть пісні, які більше не потрібні.'],
  bkStore:['Storage used','Зайнято сховища'],bkPersOn:['protected from clearing','захищено від очищення'],bkPersOff:['not protected from clearing','не захищено від очищення'],
  bkDeleted:['Song deleted. You can bring it back: Backups → “before deleting”.','Пісню видалено. Її можна повернути: Резервні копії → «перед видаленням».'],
  fail:['Could not save: storage is full. Export your songs to a file now.','Не вдалося зберегти: сховище переповнене. Експортуйте пісні у файл зараз.']
});

const BK_RECENT=8, BK_GAP=10*60*1000, BK_DAY=864e5;

/* швидкий відбиток тексту, щоб не зберігати однакові копії */
function bkHash(s){let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)+'.'+s.length}

/* які копії залишити: 8 останніх, по одній за день (14 днів) і до 10 важливих (видалення, імпорт, відновлення, ручні) за 30 днів */
function bkPlan(recs,now=Date.now()){
  const list=[...recs].sort((a,b)=>b.id-a.id),keep=new Set(),days=new Set();
  list.slice(0,BK_RECENT).forEach(r=>{keep.add(r.id);days.add(new Date(r.id).toDateString())});
  let special=0;
  for(const r of list){
    if(keep.has(r.id))continue;
    if(r.why!=='auto'&&special<10&&now-r.id<30*BK_DAY){keep.add(r.id);special++;continue}
    const d=new Date(r.id).toDateString();
    if(now-r.id<14*BK_DAY&&!days.has(d)){days.add(d);keep.add(r.id)}
  }
  return keep;
}

/* окрема база IndexedDB: не чіпає базу з аудіо */
let bkDbPromise=null;
const bkDb=()=>bkDbPromise||(bkDbPromise=new Promise((res,rej)=>{
  const r=indexedDB.open('songeditor-backup',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('snaps',{keyPath:'id'});
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);
}).catch(e=>{bkDbPromise=null;throw e}));
async function bkTx(mode,fn){
  const db=await bkDb();
  return new Promise((res,rej)=>{
    const tx=db.transaction('snaps',mode),rq=fn(tx.objectStore('snaps'));
    tx.oncomplete=()=>res(rq&&rq.result);tx.onerror=tx.onabort=()=>rej(tx.error);
  });
}
async function bkPrune(){
  const recs=(await bkTx('readonly',s=>s.getAll())).map(r=>({id:r.id,why:r.why})),keep=bkPlan(recs),drop=recs.filter(r=>!keep.has(r.id));
  if(drop.length)await bkTx('readwrite',s=>{drop.forEach(r=>s.delete(r.id))});
}

/* зробити копію. Дані серіалізуються одразу (до будь-яких змін), запис іде у фоні */
let bkChain=Promise.resolve(),bkPend=null,bkLastId=0;
function bkSave(why){
  try{snap()}catch(e){}
  if(lib.every(e=>!e.text.trim()&&!(e.notes.title||'').trim()))return Promise.resolve('same');
  const data=JSON.stringify({app:'song-editor',v:1,songs:lib}),h=bkHash(data),meta=bkPend||load('bkmeta',{});
  if(meta.h===h)return Promise.resolve('same');
  if(why==='auto'&&Date.now()-(meta.t||0)<BK_GAP)return Promise.resolve('wait');
  const rec={id:Math.max(Date.now(),bkLastId+1),why,n:lib.length,size:data.length,data};
  bkLastId=rec.id;bkPend={h,t:rec.id};
  bkChain=bkChain.then(()=>bkTx('readwrite',s=>s.put(rec))).then(bkPrune).then(()=>{store('bkmeta',{h,t:rec.id});return 'ok'}).catch(()=>{bkPend=null;return 'error'});
  return bkChain;
}

/* пісні з копії; id зберігається, щоб відновлене аудіо (якщо ще є) лишалося прив'язаним */
function bkSongs(rec){
  let d;try{d=JSON.parse(rec.data)}catch(e){return []}
  return (Array.isArray(d.songs)?d.songs:[]).map(r=>{
    const c=cleanSong(r);if(!c)return null;
    return {...c,id:typeof r.id==='string'&&/^[\w-]{1,40}$/.test(r.id)?r.id:newEntry().id,updated:Number.isFinite(r.updated)?r.updated:Date.now()};
  }).filter(Boolean);
}
function bkRestoreSong(s){
  bkSave('restore');
  const e={...s,notes:copy(s.notes),sync:copy(s.sync)};
  if(lib.some(x=>x.id===s.id)){e.id=newEntry().id;e.notes.title=nameOf(s)+' ('+T('bkCopy')+')'}
  lib.push(e);store('songs',lib);renderList();say(T('bkDone'));
}
function bkReplace(rec){
  const songs=bkSongs(rec);if(!songs.length)return say(T('badData'));
  bkSave('restore');
  lib=songs;if(!lib.some(x=>x.id===curId))curId=sorted()[0].id;
  openSong(lib.find(x=>x.id===curId));store('songs',lib);renderList();io();say(T('bkDone'));
}

/* автоматичні копії: через 4 с після запуску, кожні 2 хв (не частіше за раз на 10 хв), при згортанні й закритті */
const bkAuto=()=>{bkSave('auto')};
setTimeout(bkAuto,4000);setInterval(()=>{if(!document.hidden)bkAuto()},120000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)bkAuto()});window.addEventListener('pagehide',bkAuto);

/* копія перед небезпечними діями */
{
  const del=deleteSong,imp=importSongs;
  deleteSong=function(){bkSave('delete');const r=del.apply(this,arguments);say(T('bkDeleted'));return r};
  importSongs=function(){bkSave('import');return imp.apply(this,arguments)};
}

/* екран «Резервні копії» */
const bkDate=id=>new Date(id).toLocaleString(lg?'uk':'en',{dateStyle:'medium',timeStyle:'short'});
async function bkInfo(){
  const parts=[];
  try{if(navigator.storage&&navigator.storage.estimate){const e=await navigator.storage.estimate();parts.push((Math.round(e.usage/1048576*10)/10)+' / '+Math.round(e.quota/1048576)+' MB')}}catch(e){}
  try{if(navigator.storage&&navigator.storage.persisted)parts.push(T(await navigator.storage.persisted()?'bkPersOn':'bkPersOff'))}catch(e){}
  return parts.length?T('bkStore')+': '+parts.join(' · '):'';
}
function showBackups(){
  io('bk');
  const box=$('ioBox'),info=el('small',{}),big=el('small',{}),body=el('div',{});
  const draw=async()=>{
    body.innerHTML='';let recs;
    try{recs=(await bkTx('readonly',s=>s.getAll())).sort((a,b)=>b.id-a.id)}catch(e){body.append(el('small',{textContent:T('bkUnavail')}));return}
    if(!recs.length){body.append(el('small',{textContent:T('bkNone')}));return}
    recs.forEach(r=>body.append(el('div',{className:'songRow'},el('button',{className:'song',onclick:()=>open(r)},bkDate(r.id),el('small',{textContent:T('bkN')+r.n+' · '+T('bkW'+r.why)})))));
  };
  const open=r=>{
    body.innerHTML='';
    const songs=bkSongs(r).map(s=>({s,missing:!lib.some(x=>x.id===s.id)})).sort((a,b)=>b.missing-a.missing||nameOf(a.s).localeCompare(nameOf(b.s)));
    body.append(el('div',{className:'row'},ioButton('back',draw),el('b',{textContent:bkDate(r.id)})));
    songs.forEach(({s,missing})=>body.append(el('div',{className:'songRow'},el('button',{className:'song',onclick:()=>{bkRestoreSong(s);open(r)}},nameOf(s),el('small',{textContent:missing?T('bkMissing')+' · '+T('bkRestore'):T('bkAsCopy')})))));
    let armed=0;
    body.append(el('div',{className:'row'},el('button',{className:'danger',textContent:T('bkReplace'),onclick:()=>{if(Date.now()-armed<3000)bkReplace(r);else{armed=Date.now();say(T('bkSure'))}}})));
  };
  box.append(ioButton('back',()=>io()),el('div',{className:'row'},el('b',{textContent:T('bkBtn')})),el('small',{textContent:T('bkNote')}),info,big,
    el('div',{className:'row'},ioButton('bkNow',async()=>{
      const r=await bkSave('manual');say(T(r==='ok'?'bkSaved':r==='error'?'bkUnavail':'bkSame'));draw();
    },'on'),ioButton('bkExport',showExport)),body,el('small',{textContent:T('bkAudio')}));
  bkInfo().then(t=>{info.textContent=t});
  if(JSON.stringify(lib).length>1.5e6)big.textContent=T('bkBig');
  draw();
}
{const b=el('button',{id:'bkBtn',onclick:showBackups});$('ioRow').append(b);const lab=()=>b.textContent=T('bkBtn');lab();$('libBtn').addEventListener('click',lab);$('lang').addEventListener('change',lab)}

window.bkTest={bkPlan,bkHash};
