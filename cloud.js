(function(){
if(window.claude)return; /* inside the Claude preview Firebase is blocked: sharing exists only in the installed app */
const CONFIG={apiKey:"AIzaSyCpnKxyFf8p7i1k25vVC9CfM4fboirD75E",authDomain:"song-editor-d40e8.firebaseapp.com",projectId:"song-editor-d40e8",storageBucket:"song-editor-d40e8.firebasestorage.app",messagingSenderId:"295716848259",appId:"1:295716848259:web:b1b36c8274a18082fe11b6"};
Object.assign(D,{
  fbFriends:['Friends','Друзі'],
  fbInfo:['Sign in with Google to get your ID and exchange songs with friends. Others see only your name and ID.','Увійдіть через Google, щоб отримати свій ID і обмінюватися піснями з друзями. Інші бачать лише ваше ім’я та ID.'],
  fbSignIn:['Sign in with Google','Увійти через Google'],
  fbSignOut:['Sign out','Вийти'],
  fbYourId:['Your ID','Ваш ID'],
  fbCopyId:['Copy ID','Копіювати ID'],
  fbInbox:['Incoming songs','Вхідні пісні'],
  fbEmpty:['Nothing yet','Поки нічого'],
  fbAccept:['Accept','Прийняти'],
  fbDecline:['Decline','Відхилити'],
  fbFriendsH:['Friends','Друзі'],
  fbFriendId:["Friend's ID",'ID друга'],
  fbAdd:['Add','Додати'],
  fbSend:['Send','Надіслати'],
  fbSendTo:['Send songs to ','Надіслати пісні: '],
  fbSent:['Sent. It will appear after the friend accepts.','Надіслано. З’явиться після підтвердження друга.'],
  fbBadId:['Check the ID: 8 letters and digits','Перевірте ID: 8 літер і цифр'],
  fbOwnId:["That's your own ID",'Це ваш власний ID'],
  fbNoUser:['No user with this ID','Користувача з таким ID не знайдено'],
  fbTooBig:['Too much data, choose fewer songs','Забагато даних, виберіть менше пісень'],
  fbNeedNet:['Internet is required','Потрібен інтернет'],
  fbErr:['Error: ','Помилка: '],fbWait:['Not sent. Wait 10 seconds and try again.','Не надіслано. Зачекайте 10 секунд і спробуйте ще раз.'],
  fbFrom:['From ','Від '],
  fbSongs:[' songs',' пісень'],
  fbNotFriend:['not in your friends','немає у ваших друзях'],
  fbClock:['Check the date and time on this device: it is off by %m min','Перевірте дату й час на пристрої: розбіжність з сервером %m хв']
});
const mk=(text,onclick,className='',id='')=>{const b=el('button',{textContent:text,onclick,className});if(id)b.id=id;return b};
const ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeCode=()=>{const b=new Uint8Array(8);crypto.getRandomValues(b);return [...b].map(x=>ALPHA[x%32]).join('')};
const pretty=c=>c.slice(0,4)+'-'+c.slice(4);
const online=()=>navigator.onLine!==false;
let F=null,me=null,profile=null,unsub=null,inbox=[],friends=[],fbError=null,authReady=false;
/* The device clock may be wrong. Server time comes from the Date header of a same-origin request (a 404 that is never cached by sw.js).
   skew = server time - device time. Share expiry (expireAt) and deleting expired shares use server time, never the raw device clock. */
let skew=null,clockReady=Promise.resolve();
const serverNow=()=>Date.now()+(skew||0);
const clockOff=()=>skew!==null&&Math.abs(skew)>5*60000;
async function syncClock(){
  if(!online())return;
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),4000);
  try{
    const t0=Date.now(),r=await fetch('clock-probe?'+t0,{method:'HEAD',cache:'no-store',signal:ac.signal}),t1=Date.now(),d=Date.parse(r.headers.get('Date')||'');
    if(Number.isFinite(d))skew=d-Math.round((t0+t1)/2);
  }catch(e){}finally{clearTimeout(to)}
}
/* the same error message is shown at most once a minute (sync retries must not spam the screen) */
const sayErr=(()=>{let last='',at=0;return m=>{if(m===last&&Date.now()-at<60000)return;last=m;at=Date.now();say(m)}})();

document.head.append(el('style',{textContent:'.dot{position:relative}.dot::after{content:"";position:absolute;top:6px;right:6px;width:10px;height:10px;border-radius:50%;background:#e0527d;box-shadow:0 0 0 2px var(--bg)}.idBox{margin:6px 0;padding:12px;text-align:center;font:700 26px/1 "JetBrains Mono",monospace;letter-spacing:3px;background:var(--panel);border:1px solid var(--line);border-radius:16px;user-select:all}#ioBox .row>input{flex:1;min-width:0;width:0;margin-top:0}'}));
const friendsBtn=el('button',{textContent:T('fbFriends'),onclick:showFriends});
$('ioRow').append(friendsBtn);
const baseIo=io;io=function(v){baseIo(v);$('ioBox').dataset.view=v||''};
$('libBtn').addEventListener('click',()=>{friendsBtn.textContent=T('fbFriends')+(inbox.length?' ('+inbox.length+')':'')});

async function loadFb(){
  if(F)return F;
  const {app,auth,fs}=await (window.cloudSdk||import('./firebase-sdk.js'));   // the SDK is bundled locally (npm run build:sdk), not loaded from gstatic; window.cloudSdk is only set by tests/cloud.js
  const a=app.initializeApp(CONFIG);
  F={auth,fs,A:auth.getAuth(a),db:fs.getFirestore(a)};
  clockReady=syncClock();
  auth.getRedirectResult(F.A).catch(()=>{});
  auth.onAuthStateChanged(F.A,onUser);
  return F;
}
async function onUser(user){
  authReady=true;me=user||null;store('signed',!!user);
  if(!user){stopSync();stopInbox();profile=null;friends=[];inbox=[];badge();drawFriends();return}
  try{await clockReady;await ensureProfile(user);await loadFriends()}catch(e){fbError=e}
  startSync();listenInbox();drawFriends();
}
async function ensureProfile(user){
  const {fs,db}=F,ref=fs.doc(db,'users',user.uid),s=await fs.getDoc(ref);
  if(s.exists()){profile=s.data();return}
  const name=String(user.displayName||'Musician').slice(0,80);
  for(let i=0;i<6;i++){
    const code=makeCode(),c=fs.doc(db,'codes',code);
    if((await fs.getDoc(c)).exists())continue;
    // one batch: firestore.rules lets /codes/{code} be created only together with the profile that holds the same code
    const b=fs.writeBatch(db);b.set(c,{uid:user.uid,name});b.set(ref,{code,name});
    try{await b.commit()}catch(e){if(e.code==='permission-denied')continue;throw e}
    profile={code,name};return;
  }
  throw new Error('no free ID');
}
async function loadFriends(){
  const {fs,db}=F,s=await fs.getDocs(fs.collection(db,'users',me.uid,'friends'));
  friends=s.docs.map(d=>({code:d.id,...d.data()})).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
}
function listenInbox(){
  stopInbox();const {fs,db}=F;
  sweepSent();
  unsub=fs.onSnapshot(fs.query(fs.collection(db,'shares'),fs.where('to','==',me.uid)),snap=>{
    // Firestore TTL needs a paid plan, so the app deletes expired shares itself (hidden from the inbox, then removed)
    const live=snap.docs.filter(d=>{if(!expired(d.data()))return true;fs.deleteDoc(d.ref).catch(()=>{});return false});
    inbox=live.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0));
    badge();drawFriends();
  },e=>sayErr(T('fbErr')+(e.code||'')));
}
const expired=x=>skew!==null&&(x.expireAt?.toMillis?.()||0)>0&&x.expireAt.toMillis()<serverNow();   /* unknown server time: delete nothing */
async function sweepSent(){  /* once per sign-in: remove my own sent shares that nobody accepted within 30 days */
  try{const {fs,db}=F,s=await fs.getDocs(fs.query(fs.collection(db,'shares'),fs.where('from','==',me.uid)));
    s.docs.forEach(d=>{if(expired(d.data()))fs.deleteDoc(d.ref).catch(()=>{})})}catch(e){}
}
const stopInbox=()=>{if(unsub){unsub();unsub=null}};
function badge(){$('libBtn').classList.toggle('dot',inbox.length>0);friendsBtn.textContent=T('fbFriends')+(inbox.length?' ('+inbox.length+')':'')}
const viewIs=v=>$('ioBox').dataset.view===v&&!$('lib').hidden;

async function showFriends(){
  fbError=null;io('friends');drawFriends();
  if(!online())return;
  try{await loadFb()}catch(e){fbError=e;drawFriends()}
}
function drawFriends(){
  if(!viewIs('friends'))return;
  const box=$('ioBox'),note=t=>box.append(el('small',{textContent:t}));
  box.innerHTML='';box.append(ioButton('back',()=>io()));
  if(!online())return note(T('fbNeedNet'));
  if(fbError)return note(T('fbErr')+(fbError.code||fbError.message||''));
  if(!F||!authReady)return note('…');
  if(!me)return box.append(el('small',{textContent:T('fbInfo')}),mk(T('fbSignIn'),signIn,'on','fbSignIn'));
  if(!profile)return note('…');
  box.append(el('small',{textContent:T('fbYourId')+' · '+profile.name}),el('div',{className:'idBox',id:'fbCode',textContent:pretty(profile.code)}),
    el('div',{className:'row'},mk(T('fbCopyId'),copyId,'on','fbCopy'),mk(T('fbSignOut'),()=>F.auth.signOut(F.A))));
  box.append(el('div',{className:'row'},el('small',{id:'fbSyncInfo',textContent:syncText()}),mk(T('fbSyncNow'),()=>{capture();reconcile()},'','fbSyncNow')));
  if(clockOff())note(T('fbClock').replace('%m',Math.round(Math.abs(skew)/60000)));
  box.append(el('h3',{textContent:T('fbInbox')}));
  if(!inbox.length)note(T('fbEmpty'));
  inbox.forEach(s=>{
    const fr=friends.find(x=>x.uid===s.from),who=fr?fr.name:String(s.fromName||'?')+' · '+T('fbNotFriend');
    box.append(el('div',{className:'songEdit'},el('b',{textContent:T('fbFrom')+who}),el('div',{textContent:String(s.title||'')+' · '+(+s.count||0)+T('fbSongs')}),
      el('div',{className:'row'},mk(T('fbAccept'),()=>accept(s),'on fbAccept'),mk(T('fbDecline'),()=>decline(s)))));
  });
  box.append(el('h3',{textContent:T('fbFriendsH')}));
  const input=el('input',{id:'fbAddInput',placeholder:T('fbFriendId'),maxLength:12,autocomplete:'off',autocapitalize:'characters'});
  input.onkeydown=e=>{if(e.key==='Enter')addFriend(input.value)};
  box.append(el('div',{className:'row'},input,mk(T('fbAdd'),()=>addFriend(input.value),'on','fbAdd')));
  friends.forEach(f=>box.append(el('div',{className:'songRow'},
    el('button',{className:'song fbFriend',onclick:()=>showSend(f)},String(f.name),el('small',{textContent:pretty(f.code)+' · '+T('fbSend')})),
    mk('✕',()=>removeFriend(f)))));
}
async function signIn(){
  try{
    const {auth,A}=F,p=new auth.GoogleAuthProvider();
    try{await auth.signInWithPopup(A,p)}
    catch(e){if(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment')return auth.signInWithRedirect(A,p);throw e}
  }catch(e){if(!['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(e.code))say(T('fbErr')+(e.code||e.message))}
}
async function copyId(){
  try{await navigator.clipboard.writeText(pretty(profile.code));say(T('copied'))}catch(e){say(pretty(profile.code))}
}
async function addFriend(raw){
  const code=String(raw).toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!/^[A-HJ-NP-Z2-9]{8}$/.test(code))return say(T('fbBadId'));
  if(code===profile.code)return say(T('fbOwnId'));
  try{
    const {fs,db}=F,d=await fs.getDoc(fs.doc(db,'codes',code));
    if(!d.exists())return say(T('fbNoUser'));
    const u=d.data();
    await fs.setDoc(fs.doc(db,'users',me.uid,'friends',code),{uid:u.uid,name:String(u.name||'').slice(0,80)});
    await loadFriends();drawFriends();
  }catch(e){say(T('fbErr')+(e.code||e.message))}
}
async function removeFriend(f){
  try{const {fs,db}=F;await fs.deleteDoc(fs.doc(db,'users',me.uid,'friends',f.code));await loadFriends();drawFriends()}
  catch(e){say(T('fbErr')+(e.code||e.message))}
}
function showSend(f){
  io('send');const box=$('ioBox'),chosen=new Set();
  box.append(ioButton('back',()=>{io('friends');drawFriends()}),el('h3',{textContent:T('fbSendTo')+f.name}));
  sorted().forEach(e=>{
    const c=el('input',{type:'checkbox'});c.onchange=()=>{c.checked?chosen.add(e.id):chosen.delete(e.id)};
    box.append(el('label',{className:'opt'},el('span',{textContent:nameOf(e)}),c));
  });
  box.append(el('div',{className:'row'},mk(T('fbSend'),()=>sendTo(f,chosen),'on','fbSendGo')));
}
async function sendTo(f,chosen){
  const songs=sorted().filter(e=>chosen.has(e.id));if(!songs.length)return say(T('noneSel'));
  const slim=songs.map(e=>({text:e.text,notes:e.notes,key:e.key,sync:{...e.sync,keys:undefined,bak:undefined}}));
  const payload=JSON.stringify({app:'song-editor',v:1,songs:slim});
  if(new Blob([payload]).size>300000)return say(T('fbTooBig'));
  const names=songs.map(nameOf),title=(names.slice(0,3).join(', ')+(names.length>3?' +'+(names.length-3):'')).slice(0,200);
  try{
    const {fs,db}=F;
    // the share and the "last sent" marker go in one batch: firestore.rules allows a share only if the marker is also updated (max 1 per 10 s)
    const batch=fs.writeBatch(db);
    batch.set(fs.doc(fs.collection(db,'shares')),{from:me.uid,fromName:profile.name,to:f.uid,title,count:songs.length,payload,createdAt:fs.serverTimestamp(),expireAt:new Date(serverNow()+30*864e5)});  /* expireAt: after 30 days the app deletes the share itself (sweepSent / listenInbox); the Firestore TTL policy needs a paid plan */
    batch.set(fs.doc(db,'users',me.uid,'meta','shareRate'),{t:fs.serverTimestamp()});
    await batch.commit();
    say(T('fbSent'));io('friends');drawFriends();
  }catch(e){say(e.code==='permission-denied'?T('fbWait'):T('fbErr')+(e.code||e.message))}
}
async function accept(s){
  try{
    const d=JSON.parse(String(s.payload));if(d.app!=='song-editor'||!Array.isArray(d.songs))throw 0;
    importSongs(s.payload);
    const {fs,db}=F;await fs.deleteDoc(fs.doc(db,'shares',s.id));
    io('friends');drawFriends();
  }catch(e){say(T('badData'))}
}
async function decline(s){
  try{const {fs,db}=F;await fs.deleteDoc(fs.doc(db,'shares',s.id))}catch(e){say(T('fbErr')+(e.code||e.message))}
}

/* ---------- cloud sync of songs and setlists (same Google account on many devices) ---------- */
Object.assign(D,{fbSync:['Sync','Синхронізація'],fbSyncNow:['Sync now','Синхронізувати']});
let remote=new Map(),remoteReady=false,remoteSets=null,setsReady=false,offSongs=null,offSets=null,timer=0,lastSig='',syncAt=0,pushedSets=-1;
const pushed=new Map(),retryAt=new Map();   /* retryAt: a failed upload is tried again after 30 s, not every 5 s */
let cloudIds=new Set(load('cloudIds',[])),setsMeta=load('setsMeta',null)||{updated:0,sig:JSON.stringify(sets)};
const syncText=()=>T('fbSync')+': '+(syncAt?new Date(syncAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'…');
function startSync(){
  stopSync();
  if(load('cloudOwner','')!==me.uid){cloudIds=new Set();store('cloudIds',[]);store('cloudOwner',me.uid)}
  const {fs,db}=F;
  offSongs=fs.onSnapshot(fs.collection(db,'users',me.uid,'songs'),s=>{remote=new Map(s.docs.map(d=>[d.id,d.data()]));remoteReady=true;reconcile()},e=>sayErr(T('fbErr')+(e.code||'')));
  offSets=fs.onSnapshot(fs.doc(db,'users',me.uid,'meta','sets'),s=>{remoteSets=s.exists()?s.data():null;setsReady=true;reconcile()},()=>{});
  timer=setInterval(()=>{if(remoteReady){capture();reconcile()}},5000);
}
function stopSync(){
  if(offSongs){offSongs();offSongs=null}if(offSets){offSets();offSets=null}
  clearInterval(timer);remoteReady=false;setsReady=false;remote=new Map();pushed.clear();retryAt.clear();
}
/* put what is on screen into the library entry (only when something changed) */
function capture(){
  const sig=curId+'|'+t.value+'|'+JSON.stringify(S)+'|'+JSON.stringify(SY);
  if(sig!==lastSig){if(lib.some(e=>e.id===curId))snap();lastSig=sig}
}
function parseRemote(r){try{return cleanSong(JSON.parse(r.data))}catch(e){return null}}
function reconcile(){
  if(!remoteReady||!me)return;
  capture();
  const {fs,db}=F,writes=[],tombs=[],locked=document.activeElement===t||!$('pv').hidden||rec;
  let changed=false,reopen=false;
  for(const [id,r] of remote){
    const e=lib.find(x=>x.id===id),skip=!!e&&id===curId&&locked;
    if(r.deleted){
      if(!e)continue;
      if(e.updated<=r.updated){if(skip)continue;lib=lib.filter(x=>x!==e);changed=true;if(id===curId)reopen=true}
      else writes.push(e);
    }else if(!e){
      if(cloudIds.has(id))continue;   /* it was synced before and is gone here: deleted on this device */
      const s=parseRemote(r);if(s){lib.push({...newEntry(),...s,id,updated:r.updated});pushed.set(id,r.updated);changed=true}
    }else if(r.updated>e.updated){
      if(skip)continue;const s=parseRemote(r);
      if(s){Object.assign(e,s,{updated:r.updated});pushed.set(id,r.updated);changed=true;if(id===curId)reopen=true}
    }else if(e.updated>r.updated)writes.push(e);
  }
  for(const e of lib)if(!remote.has(e.id)&&!isBlank(e))writes.push(e);
  for(const id of cloudIds)if(!lib.some(e=>e.id===id)&&!remote.get(id)?.deleted)tombs.push(id);
  for(const e of writes){
    if(pushed.get(e.id)===e.updated||(retryAt.get(e.id)||0)>Date.now())continue;
    const data=JSON.stringify({text:e.text,notes:e.notes,key:e.key,sync:{...e.sync,bak:undefined}});if(data.length>300000)continue;
    pushed.set(e.id,e.updated);
    fs.setDoc(fs.doc(db,'users',me.uid,'songs',e.id),{data,updated:e.updated,deleted:false}).catch(err=>{pushed.delete(e.id);retryAt.set(e.id,Date.now()+30000);sayErr(T('fbErr')+(err.code||''))});
  }
  for(const id of tombs){
    if(pushed.get(id)==='x')continue;pushed.set(id,'x');
    fs.setDoc(fs.doc(db,'users',me.uid,'songs',id),{data:'',updated:Date.now(),deleted:true}).catch(()=>pushed.delete(id));
  }
  const ids=[...remote].filter(([,r])=>!r.deleted).map(([id])=>id);writes.forEach(e=>ids.push(e.id));
  cloudIds=new Set(ids);store('cloudIds',ids);
  if(changed){
    const cur0=lib.find(e=>e.id===curId);
    lib=lib.filter(e=>!isBlank(e)||e.id===curId);
    if(!lib.some(e=>e.id===curId)){if(!lib.length)lib.push(newEntry());openSong(sorted()[0])}
    else if(isBlank(cur0)&&lib.length>1&&!locked){lib=lib.filter(e=>e.id!==curId);openSong(sorted()[0])}
    else if(reopen)openSong(lib.find(e=>e.id===curId));
    store('songs',lib);
    if(!$('lib').hidden&&$('ioBox').hidden)renderList();
  }
  syncSets(fs,db);
  syncAt=Date.now();const info=document.getElementById('fbSyncInfo');if(info)info.textContent=syncText();
}
function syncSets(fs,db){
  if(!setsReady)return;
  const sig=JSON.stringify(sets);
  if(sig!==setsMeta.sig){setsMeta={updated:Date.now(),sig};store('setsMeta',setsMeta)}
  const rs=remoteSets;
  if(rs&&rs.updated>setsMeta.updated){
    try{
      let v=JSON.parse(rs.data);
      if(Array.isArray(v)){
        let extra=false;
        if(setsMeta.updated===0){const have=new Set(v.map(x=>x.id)),mine=sets.filter(x=>!have.has(x.id));extra=mine.length>0;v=[...v,...mine]}
        sets=v;saveSets();setsMeta={updated:extra?Date.now():rs.updated,sig:JSON.stringify(sets)};store('setsMeta',setsMeta);pushedSets=extra?-1:rs.updated;
        if(!$('lib').hidden&&$('ioBox').dataset.view==='sets')showSets?.();
      }
    }catch(e){}
  }else if((rs?setsMeta.updated>rs.updated:sets.length>0)&&pushedSets!==(setsMeta.updated||-2)){
    if(!setsMeta.updated){setsMeta.updated=Date.now();store('setsMeta',setsMeta)}
    pushedSets=setsMeta.updated;
    fs.setDoc(fs.doc(db,'users',me.uid,'meta','sets'),{data:JSON.stringify(sets),updated:setsMeta.updated}).catch(()=>{pushedSets=-1});
  }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&remoteReady){capture();reconcile()}});
if(window.cloudSdk)window.cloudTest={loadFb,onUser,reconcile,sendTo,cloudIds:()=>[...cloudIds]};   /* test hook (tests/cloud.js) */
/* if the user was signed in, wake Firebase quietly so the “new songs” dot can appear */
if(load('signed',false)&&online())setTimeout(()=>loadFb().catch(()=>{}),1500);
})();
