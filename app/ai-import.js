/* ===== Імпорт структури, акордів і ремарок з фото через ШІ ===== */
Object.assign(D,{
  aiBtn:['From photo (AI)','З фото (ШІ)'],aiTitle:['Import from photos','Імпорт з фото'],
  aiProv:['AI provider','ШІ-сервіс'],aiModel:['Model','Модель'],aiKey:['API key','API-ключ'],aiBase:['API address (OpenAI-compatible)','Адреса API (сумісне з OpenAI)'],
  aiKeyNote:['By default the key is kept only until the app is closed. If you tick “Remember”, it is stored on this device unencrypted. Photos are sent to the chosen service.','За замовчуванням ключ зберігається лише до закриття застосунку. Якщо поставити «Запам’ятати», він буде збережений на цьому пристрої без шифрування. Фото надсилаються обраному сервісу.'],
  aiRemember:['Remember the key on this device','Запам’ятати ключ на цьому пристрої'],aiForget:['Forget keys','Забути ключі'],aiForgot:['Keys removed','Ключі видалено'],
  aiHttps:['The API address must start with https:// (no login, no parameters)','Адреса API має починатися з https:// (без логіна й параметрів)'],aiTimeout:['No answer for 90 seconds. Check the connection or try again.','Немає відповіді 90 секунд. Перевірте з’єднання або спробуйте ще раз.'],
  aiPick:['Choose photos…','Обрати фото…'],aiRun:['Recognize','Розпізнати'],aiNoKey:['Enter the API key first','Спочатку введіть API-ключ'],aiNoImg:['Choose at least one photo','Оберіть хоча б одне фото'],
  aiWait:['Recognizing…','Розпізнаю…'],aiBad:['Could not read the answer. Try again or another model.','Не вдалося розібрати відповідь. Спробуйте ще раз або іншу модель.'],aiErr:['Error: ','Помилка: '],
  aiFiles:['photos: ','фото: '],aiOver:['Replace existing chords','Замінити наявні акорди'],aiOverNote:['Off: sections that already have chords stay unchanged.','Вимкнено: секції, де вже є акорди, не чіпаю.'],
  aiApply:['Apply to current song','Застосувати до поточної пісні'],aiCheck:['Check the result and fix it if needed:','Перевірте результат і за потреби виправте:'],aiDone:['Applied. Undo is available.','Застосовано. Можна скасувати (Undo).'],aiExp:['Write repeats as separate sections (Chorus ×2 → two Choruses)','Повтори окремими секціями (Chorus ×2 → два Chorus)'],aiMeta:['Also fill key, tempo and time signature','Також заповнити тональність, темп і розмір']
});
const AI_DEF={claude:'claude-sonnet-5-5',openai:'gpt-4o',gemini:'gemini-3.5-flash-lite',compat:'google/gemini-2.5-flash'};
const AI_NAMES={claude:'Claude (Anthropic)',openai:'OpenAI',gemini:'Gemini (Google)',compat:'OpenRouter / OpenAI-compatible'};
const AI_BASE={openai:'https://api.openai.com/v1',compat:'https://openrouter.ai/api/v1'};
const aiCfg=Object.assign({p:'claude',key:{},model:{},base:AI_BASE.compat,remember:false},load('ai',{}));
/* API-ключі. Старі версії клали їх у localStorage відкритим текстом, звідти вони потрапляли в резервну копію Android.
   Тепер: за замовчуванням ключі лише в пам'яті (до закриття застосунку); з галочкою «Запам'ятати» вони йдуть в окрему
   базу IndexedDB, яку Android не бере в хмарну копію (див. data_extraction_rules.xml). У localStorage ключів немає. */
const aiLegacy=aiCfg.key&&typeof aiCfg.key==='object'?aiCfg.key:{};
aiCfg.key={};aiCfg.model=aiCfg.model&&typeof aiCfg.model==='object'?aiCfg.model:{};aiCfg.remember=!!aiCfg.remember;
const aiSave=()=>{const {key,...rest}=aiCfg;store('ai',rest)};
let aiKdb=null;
const aiKeyDb=()=>aiKdb||(aiKdb=new Promise((res,rej)=>{
  const r=indexedDB.open('songeditor-keys',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('k',{keyPath:'p'});
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);
}).catch(e=>{aiKdb=null;throw e}));
async function aiKeyTx(mode,fn){
  const db=await aiKeyDb();
  return new Promise((res,rej)=>{const tx=db.transaction('k',mode),rq=fn(tx.objectStore('k'));tx.oncomplete=()=>res(rq&&rq.result);tx.onerror=tx.onabort=()=>rej(tx.error)});
}
const aiKeyPut=(p,v)=>aiKeyTx('readwrite',s=>v?s.put({p,v}):s.delete(p));
const aiKeyWipe=()=>aiKeyTx('readwrite',s=>s.clear());
const aiKeysReady=(async()=>{
  try{
    for(const r of await aiKeyTx('readonly',s=>s.getAll()))if(r&&typeof r.v==='string')aiCfg.key[r.p]=r.v;
    if(Object.keys(aiCfg.key).length)aiCfg.remember=true;
    const old=Object.keys(aiLegacy).filter(k=>typeof aiLegacy[k]==='string'&&aiLegacy[k].trim());
    if(old.length){                                   // перенесення зі старого сховища
      for(const k of old){if(!aiCfg.key[k])aiCfg.key[k]=aiLegacy[k];await aiKeyPut(k,aiCfg.key[k])}
      aiCfg.remember=true;
    }
    aiSave();                                         // перезаписує 'ai' вже без ключів
  }catch(e){                                          // IndexedDB недоступна: ключі лише в пам'яті цієї сесії, з localStorage вони зникають
    for(const k in aiLegacy)if(typeof aiLegacy[k]==='string'&&!aiCfg.key[k])aiCfg.key[k]=aiLegacy[k];
    aiCfg.remember=false;aiSave();
  }
})();
const AI_PROMPT=`You read photos of a band/worship song chart: a structure map (round section badges), a chord chart and/or a page with remarks (notes per section). Extract everything into ONE JSON object. Output JSON only, no markdown.
{"title":"","artist":"","key":"D","bpm":68,"time":"4/4","sections":[{"name":"Intro","number":"","repeat":1,"remarks":["Piano, Pad & soft Brass"],"chords":["D/A Bm7 G","D/A Bm7 G"]}]}
Rules:
- "sections" in playing order. "name" is one of: Intro, Verse, Prechorus, Chorus, Refrain, Bridge, Interlude, Instrumental, Turnaround, Breakdown, Vamp, Tag, Outro, Ending.
- Badges: I=Intro, V=Verse, Pc=Prechorus, C=Chorus, Rf=Refrain, B=Bridge, It=Interlude, Is=Instrumental, Ta=Turnaround, Bd=Breakdown, Vp=Vamp, Tg=Tag, O=Outro, E=Ending. A digit written after the letters (V1, V2) is "number". A small circled digit on the badge is the repeat count ("repeat"); otherwise 1. The structure map is the authority for order and repeats. An empty duplicate frame in the chart or an empty row in the remarks page just means that the section repeats: do NOT add it as a separate entry, raise "repeat" instead. Remarks rows follow the same order as the badges (one row per played occurrence): put each remark on the occurrence it belongs to.
- Merge data from all photos by section order. If the same section occurs several times with different content, list each occurrence separately, in order, each with its own chords and remarks.
- "chords": one string per chord row of that section, chords separated by single spaces. Use plain ASCII: # and b (not ♯ ♭), Bm7 (not Bm⁷), Aadd4, Gsus2, G2, slash chords like D/F#. Never invent chords; if unreadable, skip it. Use [] if the section has no chords.
- "remarks": the section's notes/instructions exactly as written (original language), one array item per line. Do not include the section name. Use [] if none.
- Unknown values: "" (text) or null (bpm). Key like "D" or "Bm".`;
const AI_SUP=s=>s.replace(/[♯]/g,'#').replace(/[♭]/g,'b').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).replace(/\^/g,'');
async function aiImage(file,max=1800){
  const bmp=await createImageBitmap(file),k=Math.min(1,max/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');
  c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(bmp,0,0,c.width,c.height);
  return {mime:'image/jpeg',b64:c.toDataURL('image/jpeg',.88).split(',')[1]};
}
const AI_TIMEOUT=90000;
/* адреса сумісного API: лише https, без логіна, параметрів і фрагмента: ключ не піде на http чи чужу схему */
function aiBaseUrl(){
  let u;try{u=new URL(String(aiCfg.base||AI_BASE.compat).trim())}catch(e){throw new Error('https')}
  if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw new Error('https');
  return (u.origin+u.pathname).replace(/\/+$/,'');
}
async function aiAsk(imgs){
  await aiKeysReady;
  const p=aiCfg.p,key=(aiCfg.key[p]||'').trim(),model=(aiCfg.model[p]||'').trim()||AI_DEF[p];let r,j,txt;
  const base=p==='openai'?AI_BASE.openai:p==='compat'?aiBaseUrl():'';      // перевірка до будь-якого запиту
  const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),AI_TIMEOUT);
  const post=(url,headers,body)=>fetch(url,{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(body),signal:ac.signal,redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'});
  try{
    if(p==='claude'){
      r=await post('https://api.anthropic.com/v1/messages',{'x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},{model,max_tokens:8000,messages:[{role:'user',content:[...imgs.map(i=>({type:'image',source:{type:'base64',media_type:i.mime,data:i.b64}})),{type:'text',text:AI_PROMPT}]}]});
      j=await r.json();if(!r.ok)throw new Error(j.error?.message||r.status);txt=(j.content||[]).map(c=>c.text||'').join('');
    }else if(p==='gemini'){
      r=await post('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{'x-goog-api-key':key},{contents:[{parts:[...imgs.map(i=>({inline_data:{mime_type:i.mime,data:i.b64}})),{text:AI_PROMPT}]}],generationConfig:{responseMimeType:'application/json'}});
      j=await r.json();if(!r.ok)throw new Error(j.error?.message||r.status);txt=(j.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('');
    }else{
      r=await post(base+'/chat/completions',{authorization:'Bearer '+key},{model,messages:[{role:'user',content:[{type:'text',text:AI_PROMPT},...imgs.map(i=>({type:'image_url',image_url:{url:'data:'+i.mime+';base64,'+i.b64}}))]}]});
      j=await r.json();if(!r.ok)throw new Error(j.error?.message||r.status);txt=j.choices?.[0]?.message?.content||'';
      if(Array.isArray(txt))txt=txt.map(x=>x.text||'').join('');
    }
  }catch(e){if(e&&e.name==='AbortError')throw new Error('timeout');throw e}
  finally{clearTimeout(timer)}
  const a=txt.indexOf('{'),b=txt.lastIndexOf('}');if(a<0||b<a)throw new Error('format');
  return JSON.parse(txt.slice(a,b+1));
}
/* розбір поточного тексту на секції */
const AI_CHORDROW=/^(\s*\[[^\]]*\]\s*)+$/;
function aiParse(text){
  const pre=[],secs=[];let cur=null;
  for(const raw of text.replace(/\r/g,'').split('\n')){
    const s=raw.trim(),h=/^\[[^\]]*\]$/.test(s)&&header(s.slice(1,-1));
    if(h){const m=h.text.slice(1,-1).match(/^(\S+(?:\s*)?)/),name=h.text.slice(1).split(/[\s\]]/)[0],num=(h.rest.match(/^\s*(\d+)/)||[,''])[1];cur={name,num,head:h.text,lines:[]};secs.push(cur);continue}
    (cur?cur.lines:pre).push(raw);
  }
  return {pre,secs};
}
function aiBuild(ai,text,over,expand){
  const {pre,secs}=aiParse(text),used=new Set(),out=[];
  const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
  const norm=n=>{const k=Object.keys(SEC).find(x=>x.toLowerCase()===clean(n).toLowerCase().replace(/[- ]/g,''));return k};
  if(pre.join('').trim())out.push(pre.join('\n').trim());
  for(const s of ai.sections||[]){
    const name=norm(s.name);if(!name)continue;
    const num=String(s.number||'').replace(/\D/g,''),rep=Math.max(1,Math.min(9,Math.round(+s.repeat)||1)),times=expand?rep:1;
    const head='['+name+(num?' '+num:'')+(!expand&&rep>1?' ×'+rep:'')+']';
    const rem=(s.remarks||[]).map(clean).filter(Boolean).map(r=>'! '+r),rows=(s.chords||[]).map(r=>AI_SUP(clean(r))).filter(Boolean);
    let first=null;
    for(let n=0;n<times;n++){
      let ex=secs.find((x,i)=>!used.has(i)&&x.name===name&&x.num===num)||secs.find((x,i)=>!used.has(i)&&x.name===name&&(!num||!x.num));
      if(ex)used.add(secs.indexOf(ex));
      let body=ex?ex.lines.map(l=>l.trim()).filter(Boolean):[],oldRem=body.filter(l=>l[0]==='!');body=body.filter(l=>l[0]!=='!');
      if(!ex&&first)body=[...first];   /* повтор без власного тексту — копія першого входження */
      else{
        const hasCh=body.some(l=>l.includes('['));
        if(hasCh&&over)body=body.filter(l=>!AI_CHORDROW.test(l)).map(l=>l.replace(/\[[^\]]*\]/g,'').replace(/\s+/g,' ').trim()).filter(Boolean);
        if(!hasCh||over){
          const cr=rows.map(r=>r.split(' ').map(c=>'['+c+']').join(' '));
          if(!body.length)body=cr;
          else if(cr.length===body.length)body=body.flatMap((l,i)=>[cr[i],l]);
          else body=[...cr,...body];
        }
      }
      if(!first)first=body;
      /* ремарки зі сторінки — лише для першого входження; у копій лишаються їхні власні */
      out.push([head,...(n?oldRem:(rem.length?rem:oldRem)),...body].join('\n'));
    }
  }
  secs.forEach((x,i)=>{if(!used.has(i))out.push([x.head,...x.lines.map(l=>l.trim()).filter(Boolean)].join('\n'))});
  return format(out.join('\n\n'));
}
function aiMeta(ai){
  const pc={C:0,D:2,E:4,F:5,G:7,A:9,B:11},m=String(ai.key||'').trim().match(/^([A-G])([#b♯♭]?)\s*(m|min|minor)?/i);
  if(m){let k=pc[m[1].toUpperCase()]+(/[#♯]/.test(m[2])?1:/[b♭]/.test(m[2])?-1:0);k=(k+12)%12;const minor=/^m/i.test(m[3]||'')&&!/^maj/i.test(m[3]||'')?1:0;
    $('mode').value=minor;names();$('key').value=k;chords();renderTrans()}
  if(+ai.bpm>20&&+ai.bpm<300)S.bpm=String(Math.round(ai.bpm));
  if(/^\d{1,2}\/\d{1,2}$/.test(ai.time||''))S.sig=ai.time;
  if(!S.title.trim()&&clean0(ai.title))S.title=clean0(ai.title);
  if(!S.author.trim()&&clean0(ai.artist))S.author=clean0(ai.artist);
  renderNotes();update();
}
const clean0=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,120);
function showAi(){
  io('ai');const box=$('ioBox'),saveCfg=aiSave;let files=[];
  const prov=options(Object.keys(AI_NAMES).map(k=>[k,AI_NAMES[k]]),aiCfg.p),model=el('input',{placeholder:T('aiModel'),autocomplete:'off'}),key=el('input',{type:'password',placeholder:T('aiKey'),autocomplete:'off'}),base=el('input',{placeholder:T('aiBase'),autocomplete:'off'});
  const rem=el('input',{type:'checkbox',checked:aiCfg.remember}),forget=el('button',{textContent:T('aiForget')});
  const fill=()=>{model.value=aiCfg.model[aiCfg.p]||'';model.placeholder=T('aiModel')+' ('+AI_DEF[aiCfg.p]+')';key.value=aiCfg.key[aiCfg.p]||'';base.value=aiCfg.base||'';base.hidden=aiCfg.p!=='compat';rem.checked=aiCfg.remember};
  const warnBase=()=>{if(aiCfg.p==='compat'){try{aiBaseUrl();base.style.removeProperty('border-color')}catch(e){base.style.setProperty('border-color','#d33','important');say(T('aiHttps'))}}};
  prov.onchange=()=>{aiCfg.p=prov.value;saveCfg();fill()};
  model.oninput=()=>{aiCfg.model[aiCfg.p]=model.value;saveCfg()};
  key.oninput=()=>{aiCfg.key[aiCfg.p]=key.value;if(aiCfg.remember)aiKeyPut(aiCfg.p,key.value.trim()).catch(()=>say(T('fail')))};
  base.oninput=()=>{aiCfg.base=base.value;saveCfg()};base.onchange=warnBase;
  rem.onchange=async()=>{
    aiCfg.remember=rem.checked;saveCfg();
    try{if(rem.checked){for(const k in aiCfg.key)if((aiCfg.key[k]||'').trim())await aiKeyPut(k,aiCfg.key[k].trim())}else await aiKeyWipe()}
    catch(e){say(T('fail'))}
  };
  forget.onclick=async()=>{
    for(const k in aiCfg.key)delete aiCfg.key[k];aiCfg.remember=false;saveCfg();key.value='';rem.checked=false;
    try{await aiKeyWipe()}catch(e){}
    say(T('aiForgot'));
  };
  const file=el('input',{type:'file',accept:'image/*',multiple:true,hidden:true}),info=el('small',{}),status=el('small',{}),out=el('div',{});
  file.onchange=()=>{files=[...file.files].slice(0,8);info.textContent=files.length?T('aiFiles')+files.map(f=>f.name).join(', '):''};
  const over=el('input',{type:'checkbox'}),exp=el('input',{type:'checkbox',checked:true}),meta=el('input',{type:'checkbox',checked:true});
  const run=el('button',{className:'on',textContent:T('aiRun')});
  run.onclick=async()=>{
    await aiKeysReady;
    if(!(aiCfg.key[aiCfg.p]||'').trim())return say(T('aiNoKey'));if(!files.length)return say(T('aiNoImg'));
    run.disabled=true;out.innerHTML='';status.textContent=T('aiWait');
    try{
      const ai=await aiAsk(await Promise.all(files.map(f=>aiImage(f)))),area=el('textarea',{value:aiBuild(ai,t.value,over.checked,exp.checked),style:'height:260px'});
      status.textContent=T('aiCheck');
      const ok=el('button',{className:'on',textContent:T('aiApply'),onclick:()=>{
        snap();t.value=area.value;t.setSelectionRange(0,0);record();if(meta.checked)aiMeta(ai);snap();closeLib();say(T('aiDone'))}});
      out.append(area,el('div',{className:'row'},ok));
    }catch(e){status.textContent=e.message==='format'||e instanceof SyntaxError?T('aiBad'):e.message==='https'?T('aiHttps'):e.message==='timeout'?T('aiTimeout'):T('aiErr')+e.message}
    run.disabled=false;
  };
  box.append(ioButton('back',()=>io()),el('div',{className:'row'},el('b',{textContent:T('aiTitle')})),el('div',{className:'row'},prov),model,key,base,el('label',{className:'opt'},el('span',{textContent:T('aiRemember')}),rem),el('div',{className:'row'},forget),el('small',{textContent:T('aiKeyNote')}),
    el('div',{className:'row'},ioButton('aiPick',()=>file.click(),'on')),file,info,
    el('label',{className:'opt'},el('span',{textContent:T('aiOver')}),over),el('small',{textContent:T('aiOverNote')}),
    el('label',{className:'opt'},el('span',{textContent:T('aiExp')}),exp),el('label',{className:'opt'},el('span',{textContent:T('aiMeta')}),meta),el('div',{className:'row'},run),status,out);
  fill();aiKeysReady.then(()=>{if(box.isConnected&&!key.value)fill()});
}
{const b=el('button',{id:'aiBtn',onclick:showAi});$('ioRow').append(b);const lab=()=>b.textContent=T('aiBtn');lab();$('libBtn').addEventListener('click',lab);$('lang').addEventListener('change',lab)}
/* миша: колесо прокручує горизонтальні ряди */
document.addEventListener('wheel',e=>{const r=e.target.closest&&e.target.closest('#pvMap,#map');if(r&&r.scrollWidth>r.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){r.scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
