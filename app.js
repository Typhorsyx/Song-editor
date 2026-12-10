const $=id=>document.getElementById(id),t=$('t');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('song:'+k))??d}catch(e){return d}};
const D={sBtn:['Find & replace','Пошук і заміна'],copy:['Copy','Копіювати'],clear:['Clear','Стерти'],q:['Find','Знайти'],r:['Replace with','Замінити на'],one:['Replace','Замінити'],all:['All','Всі'],only:['Chords only','Лише акорди'],case:['Match case','Враховувати регістр'],t:['Type or paste your song. Place the cursor and tap a section or chord below.','Пишіть або вставте текст пісні. Поставте курсор і натисніть секцію чи акорд унизу.'],tabS:['Sections','Секції'],tabC:['Chords','Акорди'],hide:['Collapse','Згорнути'],show:['Expand','Розгорнути'],note:['! Note','! Ремарка'],numL:['Section number','Номер секції'],keyL:['Key','Тональність'],mineL:['My chords','Мої акорди'],add:['+ Custom','+ Свій'],del:['Delete…','Видалити…'],done:['Done','Готово'],new:['e.g. Bsus4','Наприклад Bsus4'],save:['Save and insert','Зберегти і вставити'],major:['major','мажор'],minor:['minor','мінор'],main:['Main','Основні'],bass:['Slash chords','З басом'],color:['Color chords','Прикраси'],fail:['Could not save, copy your text','Не вдалося зберегти, скопіюйте текст'],type:['Type a chord','Впишіть акорд'],none:['Nothing found','Нічого не знайдено'],replaced:['Replaced: ','Замінено: '],copied:['Copied','Скопійовано'],manual:['Select the text and copy it manually','Виділіть текст і скопіюйте вручну'],cleared:['Cleared, ↶ restores it','Очищено, ↶ поверне'],again:['Tap again to clear','Натисніть ще раз'],undo:['Undo','Скасувати'],redo:['Redo','Повернути'],prev:['Previous','Назад'],next:['Next','Далі'],close:['Close','Закрити'],key:['Root note','Нота'],mode:['Mode','Лад']};
let lg=load('lang','en')==='uk'?1:0;
const T=k=>D[k][lg];
const store=(k,v)=>{try{localStorage.setItem('song:'+k,JSON.stringify(v))}catch(e){say(T('fail'))}};
let timer;function say(m){$('msg').textContent=m;clearTimeout(timer);timer=setTimeout(()=>$('msg').textContent='',2500)}
t.value=load('text','');
let hist=[{v:t.value,s:0}],pos=0,last=0,cur=0,num='',deleting=false,only=false,cs=false;
let mine=load('mine',[]);

function matches(){
  const q=$('q').value,res=[];if($('find').hidden||!q)return res;
  const norm=s=>cs?s:s.toLowerCase();
  if(only){const want=norm(q.replace(/^\[|\]$/g,''));
    for(const m of t.value.matchAll(/\[([^\]\n]*)\]/g))if(norm(m[1])===want)res.push([m.index+1,m.index+1+m[1].length]);
  }else{
    const re=new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),cs?'g':'gi');
    for(const m of t.value.matchAll(re))res.push([m.index,m.index+m[0].length]);
  }
  return res;
}
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const SEC={Intro:['I','#2b858c'],Verse:['V','#5b55a8'],Prechorus:['Pc','#917019'],Chorus:['C','#a2491e'],Refrain:['Rf','#3b7a50'],Bridge:['B','#9c4c6a'],Interlude:['It','#2469b0'],Instrumental:['Is','#66731c'],Turnaround:['Ta','#7d3d9e'],Breakdown:['Bd','#53647c'],Vamp:['Vp','#8d3636'],Tag:['Tg','#c25a0c'],Outro:['O','#12806a'],Ending:['E','#285d7c']};
document.head.append(Object.assign(document.createElement('style'),{textContent:Object.entries(SEC).map(([n,[,c]])=>`.k-${n}{--k:${c}}`).join('')}));
const secClass=s=>{const x=s.slice(1).toLowerCase().replace(/^pre[- ]/,'pre'),n=Object.keys(SEC).find(k=>x.startsWith(k.toLowerCase()));return n?'sec k-'+n:'c'};
/* структура пісні */
let spots=[],groupOf=[],mapKey='',curG=-1,pin=-1;
const smooth=matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
const scroller=document.querySelector('main'),marksIn=()=>$('back').querySelectorAll('.sm');
function structure(){
  const groups=[],box=$('map');
  groupOf=spots.map((s,i)=>{const g=groups[groups.length-1];if(g&&g.id===s.id)g.n+=s.n;else groups.push({...s,first:i});return groups.length-1});
  const key=JSON.stringify(groups.map(g=>[g.id,g.n,g.first]));
  box.hidden=!groups.length;
  if(key!==mapKey){
    mapKey=key;curG=-1;box.innerHTML='';
    groups.forEach(g=>{const b=btn(box,SEC[g.name][0]+g.num,()=>jump(g.first),'k-'+g.name);b.title=g.name+' '+g.num;if(g.n>1)b.append(Object.assign(document.createElement('sup'),{textContent:g.n}))});
  }
  spy();
}
function spy(){
  const marks=marksIn();if(!marks.length)return;
  const top=scroller.getBoundingClientRect().top+60;let i=0;
  marks.forEach((e,k)=>{if(e.getBoundingClientRect().top<=top)i=k});
  if(scroller.scrollTop>0&&scroller.scrollTop+scroller.clientHeight>=scroller.scrollHeight-4)i=marks.length-1;
  if(pin>=0&&pin<marks.length)i=pin;
  const g=groupOf[i];if(g===curG)return;curG=g;
  const box=$('map');[...box.children].forEach((b,k)=>{b.classList.toggle('cur',k===g);b.setAttribute('aria-current',k===g)});
  const b=box.children[g];if(b)box.scrollTo({left:b.offsetLeft-(box.clientWidth-b.offsetWidth)/2,behavior:smooth});
}
function jump(i){pin=i;const e=marksIn()[i];if(e)scroller.scrollBy({top:e.getBoundingClientRect().top-scroller.getBoundingClientRect().top-10,behavior:smooth});spy()}
scroller.addEventListener('scroll',()=>requestAnimationFrame(spy));
['touchstart','wheel','mousedown'].forEach(n=>scroller.addEventListener(n,()=>{pin=-1},{passive:true}));
window.addEventListener('resize',spy);
/* акорди цієї пісні */
D.pvBtn=['View','Огляд'];
D.author=['Author or band','Автор або гурт'];
D.usedL=['Chords in this song','Акорди цієї пісні'];
const CHORD=/^([A-G][#b♯♭]?)((?:maj|min|dim|aug|sus|add|m|M|\+|°|ø|\(|\)|#|b|\d)*)(?:\/([A-G][#b♯♭]?))?$/;
let usedKey='';
function usedChords(){
  const list=[...new Set([...t.value.matchAll(/\[([^\]\n]*)\]/g)].map(m=>m[1].trim()).filter(x=>CHORD.test(x)))],key=list.join(' ');
  if(key===usedKey)return;usedKey=key;
  const box=$('used');box.innerHTML='';list.forEach(c=>btn(box,c,()=>chord(c),'chip'));$('usedRow').hidden=!list.length;
}
function paint(){
  const v=t.value,c=Array(v.length).fill(''),mark=(a,b,k)=>c.fill(k,a,b);
  for(const m of v.matchAll(/^!.*$/gm))mark(m.index,m.index+m[0].length,'n');
  for(const m of v.matchAll(/\[[^\]\n]*\]/g))mark(m.index,m.index+m[0].length,secClass(m[0]));
  const f=matches();cur=Math.min(cur,Math.max(f.length-1,0));
  f.forEach(([a,b],i)=>mark(a,b,i===cur?'x':'h'));
  $('cnt').textContent=f.length?(cur+1)+'/'+f.length:'0';
  const caret=(!mode||WIDE.matches)&&document.activeElement===t?-1:t.selectionStart;
  spots=[];const starts=new Set();
  for(const m of v.matchAll(/\[([^\]\n]*)\]/g)){
    const x=m[1].trim().match(SECRE);if(!x||v.slice(v.lastIndexOf('\n',m.index)+1).trimStart()[0]==='!')continue;
    const name=Object.keys(SEC).find(k=>k.toLowerCase()===x[1].toLowerCase().replace(/[- ]/,'')),r=x[2].match(/^(\d*)\s*(?:[x×]\s*(\d+))?/i);
    spots.push({name,num:r[1],n:+r[2]||1,id:name+r[1]});starts.add(m.index);
  }
  let h='',i=0;
  while(i<=v.length){
    if(i===caret)h+='<i class="car"></i>';
    if(i===v.length)break;
    if(starts.has(i))h+='<i class="sm"></i>';
    let j=i+1;while(j<v.length&&c[j]===c[i]&&j!==caret&&!starts.has(j))j++;
    h+=c[i]?`<span class="${c[i]}">${esc(v.slice(i,j))}</span>`:esc(v.slice(i,j));i=j;
  }
  $('back').innerHTML=h+' ';structure();usedChords();
}
function record(group){
  const now=Date.now(),st={v:t.value,s:t.selectionStart};
  hist.length=pos+1;
  if(group&&pos>0&&now-last<700)hist[pos]=st;else{hist.push(st);if(hist.length>200)hist.shift();pos=hist.length-1}
  last=group?now:0;store('text',t.value);paint();
}
function travel(d){const n=pos+d;if(n<0||n>=hist.length)return;pos=n;last=0;t.value=hist[n].v;t.setSelectionRange(hist[n].s,hist[n].s);store('text',t.value);paint()}
function reveal(){requestAnimationFrame(()=>{const e=$('back').querySelector('.x,.car');e&&e.scrollIntoView({block:'nearest'})})}
function put(str,a=t.selectionStart,b=t.selectionEnd){t.setRangeText(str,a,b,'end');record();if(document.activeElement!==t)reveal()}
function chord(name){
  const a=t.selectionStart,space=a===t.selectionEnd&&t.value[a-1]===']'&&!/^\[(Verse|Chorus|Bridge)/.test(t.value.slice(t.value.lastIndexOf('[',a-1),a))?' ':'';
  put(space+'['+name+']');tidy();
}
function line(str){
  const a=t.selectionStart,before=t.value.slice(0,a),after=t.value.slice(t.selectionEnd);
  let pre='';
  if(before){if(str[0]==='!')pre=before.endsWith('\n')?'':'\n';else pre=before.endsWith('\n\n')?'':before.endsWith('\n')?'\n':'\n\n'}
  put(pre+str+(after.startsWith('\n')?'':'\n'));
  if(after.startsWith('\n')){const p=t.selectionStart+1;t.setSelectionRange(p,p);paint()}
}
/* акорд як у чартах: усе, крім літери та m, верхнім індексом */
function pretty(c){
  const x=c.match(/^([A-G])([#b♯♭]?)(min|m(?!aj))?((?:maj|dim|aug|sus|add|M|\+|°|ø|\(|\)|#|b|♯|♭|\d)*)(?:\/([A-G])([#b♯♭]?))?$/);
  if(!x)return c;
  const f=document.createDocumentFragment(),up=s=>{if(s)f.append(Object.assign(document.createElement('sup'),{textContent:s.replace(/#/g,'♯').replace(/b/g,'♭')}))};
  f.append(x[1]);up(x[2]);if(x[3])f.append(x[3]);up(x[4]);
  if(x[5]){f.append('/'+x[5]);up(x[6])}
  return f;
}
function btn(box,label,fn,cls){const b=document.createElement('button');b.append(cls==='chip'?pretty(label):label);if(cls)b.className=cls;b.onclick=()=>fn(b);box.append(b);return b}

Object.entries(SEC).forEach(([s,[short]])=>{const b=btn($('secList'),'',()=>section(s),'chip k-'+s);b.append(Object.assign(document.createElement('i'),{textContent:short}),s)});
['—','1','2','3','4'].forEach((n,i)=>btn($('nums'),n,b=>{num=i?n:'';[...$('nums').querySelectorAll('button')].forEach(x=>x.classList.toggle('on',x===b))},i?'chip':'chip on'));
$('note').onclick=()=>{line('! ');const p=t.value.lastIndexOf('! ',t.selectionStart)+2;setMode(null);t.setSelectionRange(p,p);t.focus()};

const KEYS=[['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'],['C','C#','D','Eb','E','F','F#','G','G#','A','Bb','B']];
const L='CDEFGAB',N=[0,2,4,5,7,9,11];
function scale(major){
  const li=L.indexOf(major[0]),root=N[li]+(major[1]==='#'?1:major[1]==='b'?-1:0);
  return (step,semi)=>{const i=(li+step)%7;let d=((root+semi-N[i])%12+12)%12;if(d>6)d-=12;
    const s=L[i]+(d>0?'#'.repeat(d):'b'.repeat(-d));return {'Cb':'B','Fb':'E','E#':'F','B#':'C'}[s]||s};
}
function chords(){
  const m=+$('mode').value,k=+$('key').value;
  const major=m?KEYS[0][(k+3)%12].replace('F#','Gb'):KEYS[0][k];
  const f=scale(major),n=N.map((s,i)=>f(i,s)),[I,II,III,IV,V,VI,VII]=n;
  let main=[I,II+'m',III+'m',IV,V,VI+'m',VII+'dim'];if(m)main=[...main.slice(5),...main.slice(0,5)];
  const groups=[[T('main'),main],
    [T('bass'),[I+'/'+III,IV+'/'+VI,V+'/'+VII,I+'/'+V,IV+'/'+I,V+'/'+II]],
    [T('color'),[I+'sus4',I+'sus2',IV+'sus2',V+'sus4',V+'6',II+'m7',III+'m7',VI+'m7',IV+'maj7',V+'7',IV+'m',f(6,10)]]];
  $('auto').innerHTML='';
  groups.forEach(([name,list])=>{const d=document.createElement('div');d.className='row grp';d.innerHTML='<small>'+name+'</small>';list.map(spellAcc).forEach(c=>btn(d,c,()=>chord(c),'chip'));$('auto').append(d)});
  store('key',[k,m]);
}
function names(){const k=$('key').value||0;$('key').innerHTML=KEYS[+$('mode').value].map(spellAcc).map((n,i)=>`<option value="${i}">${n}</option>`).join('');$('key').value=k}
const sk=load('key',[2,0]);$('mode').value=sk[1];names();$('key').value=sk[0];chords();
$('key').onchange=chords;$('mode').onchange=()=>{names();chords()};
function renderMine(){$('mine').innerHTML='';mine.forEach(c=>btn($('mine'),deleting?c+' ✕':c,()=>{if(deleting){mine=mine.filter(x=>x!==c);store('mine',mine);renderMine()}else chord(c)},'chip'))}
renderMine();
$('del').onclick=()=>{deleting=!deleting;$('del').textContent=T(deleting?'done':'del');renderMine()};
$('add').onclick=()=>{$('addRow').hidden=!$('addRow').hidden;if(!$('addRow').hidden){$('new').focus();$('new').scrollIntoView({block:'nearest'})}};
$('save').onclick=()=>{let c=$('new').value.replace(/[\[\]\s]/g,'');if(!c)return say(T('type'));c=c[0].toUpperCase()+c.slice(1);if(!mine.includes(c))mine.push(c);store('mine',mine);renderMine();$('new').value='';$('addRow').hidden=true;chord(c)};
$('new').onkeydown=e=>{if(e.key==='Enter')$('save').click()};

let mode=null,lastTab='s';
const WIDE=matchMedia('(min-width:900px)');
function setMode(m){
  /* широкий екран: бічна панель завжди відкрита, редактор лишається доступним для набору */
  if(WIDE.matches&&!m)m=lastTab;
  if(m)lastTab=m;
  mode=m;const lock=!!m&&!WIDE.matches;if(!WIDE.matches)t.blur();
  if(lock)t.setAttribute('inputmode','none');else t.removeAttribute('inputmode');
  t.readOnly=lock;document.body.classList.toggle('placing',lock);t.style.caretColor=lock?'transparent':'';
  $('secs').hidden=m!=='s';$('chords').hidden=m!=='c';$('pane').hidden=!m;
  [['tabS','s'],['tabC','c']].forEach(([i,k])=>{$(i).classList.toggle('on',m===k);$(i).setAttribute('aria-pressed',m===k)});
  closePick();paint();
}
/* автоформат після вставки: курсор лишається після вставленого */
function tidy(){
  if(!mode||!cfg.auto){reveal();return}
  const before=t.value.slice(0,t.selectionStart),word=/[\p{L}\p{N}]/u;
  let v=format(t.value),n=[...before].filter(c=>word.test(c)).length,p=0;
  while(n&&p<v.length){if(word.test(v[p]))n--;p++}
  if(before.trimEnd().endsWith(']'))p=v.indexOf(']',p)+1||p;else{const e=v.indexOf('\n',p);p=e<0?v.length:e}
  if(before.endsWith('\n')){if(p===v.length)v+='\n';if(v[p]==='\n')p++}
  t.value=v;t.setSelectionRange(p,p);hist[pos]={v,s:p};store('text',v);paint();reveal();
}
const noKeyboard=()=>{if(mode&&!WIDE.matches){t.blur();$('new').blur()}};
document.addEventListener('visibilitychange',noKeyboard);
['blur','focus','pagehide','pageshow'].forEach(e=>window.addEventListener(e,()=>{if(mode&&!WIDE.matches)t.blur()}));
document.addEventListener('selectionchange',()=>{if(mode&&document.activeElement===t)paint()});
t.addEventListener('click',()=>{if(mode)paint()});
$('tabS').onclick=()=>setMode(mode==='s'?null:'s');$('tabC').onclick=()=>setMode(mode==='c'?null:'c');
/* перехід між розкладками синхронізує режим */
WIDE.addEventListener('change',()=>setMode(WIDE.matches?lastTab:null));
document.addEventListener('DOMContentLoaded',()=>{if(WIDE.matches)setMode(lastTab)});

function go(d){const f=matches();if(!f.length)return;cur=(cur+d+f.length)%f.length;t.setSelectionRange(...f[cur]);paint();reveal()}
function openFind(toReplace){const s=t.value.slice(t.selectionStart,t.selectionEnd);$('find').hidden=false;if(s&&!s.includes('\n'))$('q').value=s;cur=0;paint();$(toReplace&&$('q').value?'r':'q').focus()}
function closeFind(){$('find').hidden=true;paint()}
$('sBtn').onclick=()=>$('find').hidden?openFind():closeFind();$('close').onclick=closeFind;
$('q').oninput=()=>{cur=0;paint();reveal()};
$('q').onkeydown=e=>{if(e.key==='Enter')go(e.shiftKey?-1:1)};
$('next').onclick=()=>go(1);$('prev').onclick=()=>go(-1);
$('only').onclick=()=>{only=!only;$('only').classList.toggle('on',only);cur=0;paint()};
$('case').onclick=()=>{cs=!cs;$('case').classList.toggle('on',cs);cur=0;paint()};
const repl=()=>only?$('r').value.replace(/^\[|\]$/g,''):$('r').value;
$('one').onclick=()=>{const f=matches();if(!f.length)return say(T('none'));const [a,b]=f[cur],end=a+repl().length;t.setRangeText(repl(),a,b,'end');record();const nx=matches().findIndex(x=>x[0]>=end);cur=Math.max(nx,0);paint();reveal()};
$('all').onclick=()=>{const f=matches();if(!f.length)return say(T('none'));for(let i=f.length-1;i>=0;i--)t.setRangeText(repl(),...f[i]);record();say(T('replaced')+f.length)};

$('undo').onclick=()=>travel(-1);$('redo').onclick=()=>travel(1);
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(t.value);say(T('copied'))}catch(e){const a=t.selectionStart;t.select();const ok=document.execCommand('copy');t.setSelectionRange(a,a);say(T(ok?'copied':'manual'))}};
let armed=0;$('clear').onclick=()=>{if(Date.now()-armed<3000){t.value='';record();armed=0;say(T('cleared'))}else{armed=Date.now();say(T('again'))}};

/* кнопки не забирают курсор из текста */
document.addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
t.oninput=e=>record(e.inputType==='insertText'||e.inputType==='insertCompositionText'||e.inputType==='deleteContentBackward');
t.onfocus=t.onblur=()=>paint();
t.addEventListener('beforeinput',e=>{if(e.inputType==='historyUndo'){e.preventDefault();travel(-1)}if(e.inputType==='historyRedo'){e.preventDefault();travel(1)}});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')closeFind();
  if(!(e.ctrlKey||e.metaKey))return;
  const k=e.code;
  if(k==='KeyF'||k==='KeyH'){e.preventDefault();openFind(k==='KeyH')}
  else if(e.target===t&&(k==='KeyZ'||k==='KeyY')){e.preventDefault();travel(k==='KeyY'||e.shiftKey?1:-1)}
});
Object.assign(D,{fmt:['Format','Форматувати'],fmtOk:['Formatted, ↶ undoes','Відформатовано, ↶ поверне'],fmtSame:['Already tidy','Вже впорядковано']});
const SECRE=/^(intro|verse|pre[- ]?chorus|chorus|refrain|bridge|interlude|instrumental|turnaround|breakdown|vamp|tag|outro|ending)(?![a-z])\s*(.*)$/i;
function header(x){
  const m=x.trim().match(SECRE);if(!m)return null;
  const name=Object.keys(SEC).find(k=>k.toLowerCase()===m[1].toLowerCase().replace(/[- ]/,''));
  return {text:'['+name+(m[2]?' '+m[2].trim():'')+']',rest:m[2]};
}
function format(src){
  const out=[],heads=new Set();let gap=false,inHead=false;
  for(const raw of src.replace(/\r/g,'').split('\n')){
    let s=raw.replace(/[ \t\u00a0]+/g,' ').trim();
    if(!s){gap=true;continue}
    const plain=header(s.replace(/\s*:$/,''));
    if(plain&&/^[\d ()x×]*$/i.test(plain.rest)){heads.add(plain.text);s=plain.text}
    else if(s[0]!=='!')s=s.replace(/\[([^\]]*)\]/g,(m,x)=>{const h=header(x);if(!h)return '['+x.trim()+']';heads.add(h.text);return '\n'+h.text+'\n'});
    for(let l of s.split('\n')){
      l=l.trim();if(!l)continue;
      const head=heads.has(l);
      if(l[0]==='!')l=('! '+l.slice(1).trim()).trim();
      else if(!head&&/^(\[[^\]]*\] ?)+$/.test(l))l=l.replace(/\] ?\[/g,'] [');
      if(out.length&&(head||(gap&&!inHead)))out.push('');
      out.push(l);gap=false;
      if(head)inHead=true;else if(l[0]!=='!')inHead=false;
    }
  }
  return out.join('\n');
}
$('fmt').onclick=()=>{const v=format(t.value);if(v===t.value)return say(T('fmtSame'));const p=Math.min(t.selectionStart,v.length);t.value=v;t.setSelectionRange(p,p);record();say(T('fmtOk'))};
Object.assign(D,{withText:['With section text','З текстом секції'],which:['which one?','який варіант?'],latest:['Latest','Останній'],earlier:['Earlier','Раніший'],titleOnly:['Title only','Лише назва'],cancel:['Cancel','Скасувати']});
/* тексти вже написаних секцій з такою самою назвою й номером, остання перша */
function variants(key){
  const found=[];let body=null;
  for(const raw of t.value.split('\n')){
    const s=raw.trim(),h=/^\[[^\]]*\]$/.test(s)&&header(s.slice(1,-1));
    if(h){body=h.text===key?[]:null;if(body)found.push(body);continue}
    if(body&&s[0]!=='!')body.push(s);
  }
  return [...new Set(found.map(b=>b.join('\n').replace(/\n{3,}/g,'\n\n').trim()).filter(Boolean).reverse())];
}
function closePick(){$('pick').hidden=true;$('secs').hidden=mode!=='s';$('pane').classList.remove('picking')}
function add(block){closePick();line(block);tidy()}
function section(name){
  const key='['+name+(num?' '+num:'')+']',list=cfg.withText?variants(key):[];
  if(list.length<2)return add(list.length?key+'\n'+list[0]:key);
  const box=$('pick');box.innerHTML='';
  box.append(Object.assign(document.createElement('b'),{textContent:key+' — '+T('which')}));
  list.forEach((body,i)=>btn(box,body,()=>add(key+'\n'+body),'var').prepend(Object.assign(document.createElement('small'),{textContent:T(i?'earlier':'latest')})));
  const row=Object.assign(document.createElement('div'),{className:'row'});box.append(row);
  btn(row,T('titleOnly'),()=>add(key));btn(row,T('cancel'),closePick);
  box.hidden=false;$('secs').hidden=true;$('pane').classList.add('picking');$('pane').scrollTop=0;
}
Object.assign(D,{undo:['Undo','Назад'],redo:['Redo','Вперед'],sBtn:['Search','Пошук'],fmt:['Format','Формат'],copy:['Copy','Копія'],settings:['Settings','Налаштування'],oLang:['Language','Мова'],oTheme:['Theme','Тема'],tAuto:['Auto','Авто'],tLight:['Light','Світла'],tDark:['Dark','Темна'],oSize:['Text size','Розмір тексту'],gTool:['Top buttons','Верхні кнопки'],gEditor:['Editor','Редактор'],gPanel:['Bottom panel','Нижня панель'],gSecs:['Section buttons','Кнопки секцій'],oUndo:['Undo and redo','Назад і вперед'],oLabels:['Button captions','Підписи кнопок'],oMap:['Song structure','Структура пісні'],oAuto:['Auto-format after insert','Автоформат після вставки'],oNote:['! Note button','Кнопка «! Ремарка»']});
const cfg=Object.assign({undo:true,sBtn:true,fmt:true,clear:true,labels:true,map:true,auto:true,withText:load('withText',true),nums:true,note:true,slash:true,color:true,mine:true,used:true,pvBtn:true,shift:true,theme:'auto',fs:15,hidden:[]},load('cfg',{}));
const baseTheme=document.documentElement.getAttribute('data-theme');
function applyCfg(){
  const show=(e,v)=>e.classList.toggle('off',!v),root=document.documentElement;
  show($('undo'),cfg.undo);show($('redo'),cfg.undo);
  ['sBtn','fmt','clear','map','nums','pvBtn'].forEach(i=>show($(i),cfg[i]));
  show($('note').parentNode,cfg.note);show($('usedRow'),cfg.used);show($('mine').parentNode,cfg.mine);
  ['labels','slash','color'].forEach(k=>document.body.classList.toggle('no-'+k,!cfg[k]));
  Object.keys(SEC).forEach((n,i)=>show($('secList').children[i],!cfg.hidden.includes(n)));
  const th=cfg.theme==='auto'?baseTheme:cfg.theme;th?root.setAttribute('data-theme',th):root.removeAttribute('data-theme');
  root.style.setProperty('--fs',cfg.fs+'px');$('gear').setAttribute('aria-label',T('settings'));
}
function saveCfg(k,v){cfg[k]=v;store('cfg',cfg);applyCfg();paint()}
function renderSet(){
  const box=$('setBody');box.innerHTML='';
  $('setTitle').textContent=T('settings');$('langL').textContent=T('oLang');$('setClose').setAttribute('aria-label',T('close'));
  const row=(label,c)=>box.append(el('label',{className:'opt'},el('span',{textContent:label}),c));
  const head=k=>box.append(el('h3',{textContent:T(k)}));
  const check=(label,on,fn)=>{const c=el('input',{type:'checkbox',checked:on});c.onchange=()=>fn(c.checked);row(label,c)};
  const flags=list=>list.forEach(([k,label])=>check(T(label),cfg[k],v=>saveCfg(k,v)));
  const theme=options([['auto',T('tAuto')],['light',T('tLight')],['dark',T('tDark')]],cfg.theme);theme.onchange=()=>saveCfg('theme',theme.value);row(T('oTheme'),theme);
  const size=el('input',{type:'range',min:12,max:20});size.value=cfg.fs;size.oninput=()=>saveCfg('fs',+size.value);row(T('oSize'),size);
  head('gTool');flags([['undo','oUndo'],['sBtn','sBtn'],['fmt','fmt'],['pvBtn','pvBtn'],['clear','clear'],['labels','oLabels']]);
  head('gEditor');flags([['shift','oShift'],['map','oMap'],['auto','oAuto'],['withText','withText']]);
  head('gPanel');flags([['nums','numL'],['note','oNote'],['slash','bass'],['color','color'],['mine','mineL'],['used','usedL']]);
  head('gSecs');Object.keys(SEC).forEach(n=>check(n,!cfg.hidden.includes(n),v=>saveCfg('hidden',v?cfg.hidden.filter(x=>x!==n):[...cfg.hidden,n])));
}
const closeSet=()=>{$('set').hidden=true};
$('gear').onclick=()=>{t.blur();renderSet();$('set').hidden=false};
$('setClose').onclick=closeSet;$('set').onclick=e=>{if(e.target===$('set'))closeSet()};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSet()});
$('lang').addEventListener('change',()=>setTimeout(renderSet));
function applyLang(){
  document.documentElement.lang=lg?'uk':'en';
  ['undo','redo','sBtn','fmt','clear','copy','pvBtn'].forEach(i=>$(i).lastElementChild.textContent=T(i));
  ['one','all','only','case','tabS','tabC','note','numL','keyL','mineL','usedL','add','save'].forEach(i=>$(i).textContent=T(i));
  ['q','r','new','t'].forEach(i=>$(i).placeholder=T(i));
  ['undo','redo','prev','next','close','key','mode'].forEach(i=>$(i).setAttribute('aria-label',T(i)));
  [...$('mode').options].forEach((o,i)=>o.text=T(i?'minor':'major'));
  $('del').textContent=T(deleting?'done':'del');$('msg').textContent='';chords();applyCfg();
}
$('lang').value=lg?'uk':'en';$('lang').onchange=()=>{lg=$('lang').value==='uk'?1:0;store('lang',$('lang').value);applyLang()};
applyLang();paint();

Object.assign(D,{vSong:['Song','Пісня'],vNotes:['Notes','Нотатки'],nTitle:['Song title','Назва пісні'],manualV:['Manual','Вручну'],addV:['+ Value','+ Значення'],addF:['+ Add field','+ Додати поле'],fname:['Field name','Назва поля'],val:['Value','Значення'],remove:['Remove','Прибрати'],nCopy:['Copy notes','Копіювати нотатки'],nReset:['New song','Нова пісня'],resetQ:['Tap again to reset','Натисніть ще раз, щоб скинути']});
Object.assign(D,{beatL:['BPM counts','BPM рахує'],hint8:['x/8: main pulse = 1/4., one 6/8 bar = 1/2.','x/8: основна доля = 1/4., такт 6/8 = 1/2.']});
const NOTES={'1/1':4,'1/2.':3,'1/2':2,'1/4.':1.5,'1/4':1,'1/8.':.75,'1/4T':2/3,'1/8':.5,'1/8T':1/3,'1/16':.25,'1/32':.125,'1/64':1/16,'1/128':1/32};
const fresh=()=>({title:'',author:'',bpm:'82',sig:'4/4',params:[['Reverb','ms','1/2'],['Delay','ms','1/4'],['Predelay','ms','1/128'],['Rate','Hz','1/4']].map(([name,unit,n])=>({name,unit,vals:[{n,v:''}]}))});
let S=load('notes',null)||fresh(),links=[];
const el=(tag,props,...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const options=(list,value)=>{const s=el('select',{},...list.map(([v,x])=>el('option',{value:v,textContent:x})));s.value=value;return s};
function calc(p,x){
  if(!x.n||!['ms','Hz'].includes(p.unit))return x.v.trim();
  const b=parseFloat(String(S.bpm).replace(',','.'));if(!(b>=20&&b<=400))return '';
  const ms=60000/(b*(+S.beat||1))*NOTES[x.n];
  return (p.unit==='ms'?ms.toFixed(1):(1000/ms).toFixed(2)).replace('.',',');
}
function lines(){
  const out=[];if(S.title.trim())out.push(S.title.trim());if(S.author?.trim())out.push(S.author.trim());
  if(S.bpm)out.push('BPM: '+S.bpm+({'1.5':' (♩.)','0.5':' (♪)'}[S.beat]||''));out.push('Signature: '+S.sig);
  S.params.forEach(p=>{const v=p.vals.map(x=>calc(p,x)).filter(Boolean).map(v=>p.unit?v+(p.unit==='%'?'':' ')+p.unit:v);if(p.name.trim()&&v.length)out.push(p.name.trim()+': '+v.join(' / '))});
  return out;
}
const html=()=>lines().map((l,i)=>i===0&&S.title.trim()?'<b>'+esc(l)+'</b>':esc(l)).join('<br>');
function update(){$('hint').textContent=S.sig.endsWith('/8')?T('hint8'):'';links.forEach(([i,p,x])=>{if(x.n)i.value=calc(p,x)});$('pre').innerHTML=html().replace(/<br>/g,'\n');store('notes',S)}
function renderNotes(){
  $('beat').value=S.beat||'1';['vSong','vNotes','addF','nCopy','nReset','beatL'].forEach(i=>$(i).textContent=T(i));
  $('nAuthor').placeholder=T('author');$('nAuthor').value=S.author||'';$('nTitle').placeholder=T('nTitle');$('nTitle').value=S.title;$('bpm').value=S.bpm;$('bRange').value=S.bpm;$('sig').value=S.sig;
  links=[];$('params').innerHTML='';
  S.params.forEach((p,pi)=>{
    const card=el('div',{className:'card'}),timed=['ms','Hz'].includes(p.unit),std=pi<4&&!p.custom;
    if(std)card.append(el('div',{className:'val'},el('b',{textContent:p.name})));
    else{
      const name=el('input',{value:p.name,placeholder:T('fname'),oninput:()=>{p.name=name.value;update()}});
      const unit=options([['','—'],['ms','ms'],['Hz','Hz'],['%','%'],['dB','dB']],p.unit);
      unit.onchange=()=>{p.vals.forEach(x=>{x.v=calc(p,x);x.n=''});p.unit=unit.value;renderNotes()};
      card.append(el('div',{className:'val'},name,unit,el('button',{textContent:'✕',ariaLabel:T('remove'),onclick:()=>{S.params.splice(pi,1);renderNotes()}})));
    }
    p.vals.forEach((x,vi)=>{
      const input=el('input',{value:x.n?'':x.v,placeholder:T('val'),inputMode:p.unit?'decimal':'text'}),row=el('div',{className:'val'},input,el('span',{textContent:p.unit}));
      input.oninput=()=>{x.v=input.value;x.n='';if(sel)sel.value='';update()};
      let sel;
      if(timed){sel=options([['',T('manualV')],...Object.keys(NOTES).map(k=>[k,k])],x.n);sel.onchange=()=>{if(!sel.value)x.v=calc(p,x);x.n=sel.value;input.value=x.v;update()};row.append(sel)}
      if(p.vals.length>1)row.append(el('button',{textContent:'✕',ariaLabel:T('remove'),onclick:()=>{p.vals.splice(vi,1);renderNotes()}}));
      links.push([input,p,x]);card.append(row);
    });
    card.append(el('div',{className:'val'},el('button',{textContent:T('addV'),onclick:()=>{p.vals.push({n:'',v:''});renderNotes()}})));
    $('params').append(card);
  });
  update();
}
['4/4','3/4','2/4','6/8','12/8','5/4','7/8'].forEach(s=>$('sig').append(el('option',{textContent:s})));
const setBpm=v=>{S.bpm=String(v);$('bpm').value=v;$('bRange').value=v;update()};
$('nTitle').oninput=()=>{S.title=$('nTitle').value;update()};
$('nAuthor').oninput=()=>{S.author=$('nAuthor').value;update()};
$('bpm').oninput=()=>{S.bpm=$('bpm').value.trim();$('bRange').value=parseFloat(S.bpm)||82;update()};
$('bRange').oninput=()=>setBpm($('bRange').value);
$('sig').onchange=()=>{S.sig=$('sig').value;update()};
$('beat').onchange=()=>{S.beat=$('beat').value;update()};
[['bDown',-1],['bUp',1]].forEach(([i,d])=>$(i).onclick=()=>setBpm(Math.min(400,Math.max(20,(parseInt(S.bpm)||82)+d))));
let taps=[];$('tap').onclick=()=>{const n=performance.now();if(taps.length&&n-taps[taps.length-1]>2000)taps=[];taps.push(n);if(taps.length>6)taps.shift();if(taps.length>1)setBpm(Math.round(60000*(taps.length-1)/(n-taps[0])))};
$('addF').onclick=()=>{S.params.push({name:'',unit:'',custom:true,vals:[{n:'',v:''}]});renderNotes()};
$('nCopy').onclick=async()=>{
  const plain=lines().join('\n');
  try{await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([plain],{type:'text/plain'}),'text/html':new Blob([html()],{type:'text/html'})})]);say(T('copied'))}
  catch(e){try{await navigator.clipboard.writeText(plain);say(T('copied'))}catch(e2){const a=el('textarea',{value:plain});document.body.append(a);a.select();const ok=document.execCommand('copy');a.remove();say(T(ok?'copied':'manual'))}}
};
let armedN=0;$('nReset').onclick=()=>{if(Date.now()-armedN<3000){S={...fresh(),title:S.title,author:S.author};armedN=0;renderNotes()}else{armedN=Date.now();say(T('resetQ'))}};
function view(n){document.body.classList.toggle('notes',n);$('np').hidden=!n;$('vSong').classList.toggle('on',!n);$('vNotes').classList.toggle('on',n);store('view',n);if(!n)paint()}
$('vSong').onclick=()=>view(false);$('vNotes').onclick=()=>view(true);
$('lang').addEventListener('change',renderNotes);
renderNotes();view(load('view',false));

/* список пісень */
Object.assign(D,{nReset:['Reset notes','Скинути нотатки'],songs:['Songs','Пісні'],libName:['Name of the open song','Назва відкритої пісні'],libQ:['Search songs','Пошук пісень'],newSong:['+ New song','+ Нова пісня'],untitled:['Untitled','Без назви'],delQ:['Tap again to delete','Натисніть ще раз, щоб видалити'],trL:['Transpose whole song','Транспонувати всю пісню'],trTo:['to key…','в тональність…'],trOk:['Transposed to ','Транспоновано в ']});
const copy=o=>JSON.parse(JSON.stringify(o)),keyNow=()=>[+$('key').value,+$('mode').value];
let SY={times:[],n:0,off:120,snap:false};
const newEntry=()=>({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),text:'',notes:fresh(),key:keyNow(),updated:Date.now()});
let lib=load('songs',[]),curId=load('cur',null),armedDel='';
function snap(){
  const e=lib.find(x=>x.id===curId),data={text:t.value,notes:S,key:keyNow(),sync:SY};
  if(JSON.stringify(data)!==JSON.stringify({text:e.text,notes:e.notes,key:e.key,sync:e.sync}))Object.assign(e,copy(data),{updated:Date.now()});
  store('songs',lib);
}
if(!lib.some(x=>x.id===curId)){const e=newEntry();lib.push(e);curId=e.id;store('cur',curId);snap()}
SY=Object.assign(SY,copy(lib.find(x=>x.id===curId).sync||{}));
const nameOf=e=>e.notes.title.trim()||e.text.split('\n').map(l=>l.startsWith('!')?'':l.replace(/\[[^\]]*\]/g,'').trim()).find(Boolean)||T('untitled');
function openSong(e){
  curId=e.id;store('cur',curId);setMode(null);
  $('mode').value=e.key[1];names();$('key').value=e.key[0];chords();
  t.value=e.text;t.setSelectionRange(0,0);hist=[{v:t.value,s:0}];pos=0;last=0;cur=0;mapKey='';curG=-1;pin=-1;store('text',t.value);
  SY=Object.assign({times:[],n:0,off:SY.off,snap:SY.snap},copy(e.sync||{}));resetAudio();loadAcc();S=copy(e.notes);renderNotes();scroller.scrollTop=0;paint();renderTrans();
}
Object.assign(D,{newName:['Name of the new song','Назва нової пісні'],create:['Create','Створити'],saveName:['Save','Зберегти'],rename:['Rename','Перейменувати'],delSong:['Delete','Видалити'],delAsk:['Delete this song? It cannot be restored.','Видалити цю пісню? Відновити її не можна.'],opened:['✓ open now','✓ відкрита'],autoSaved:['Songs are saved automatically','Пісні зберігаються автоматично'],needName:['Type the song name','Впишіть назву пісні']});
let rowState={id:'',type:''};
const sorted=()=>[...lib].sort((a,b)=>nameOf(a).localeCompare(nameOf(b),undefined,{sensitivity:'base'}));
const isBlank=e=>!e.text.trim()&&!e.notes.title.trim()&&!e.sync?.times?.length;
const setRow=(id,type)=>{rowState={id,type};renderList()};
function renameSong(e,name){
  if(!name)return say(T('needName'));
  if(e.id===curId){S.title=name;$('nTitle').value=name;update();snap()}else{e.notes.title=name;store('songs',lib)}
  setRow('','');
}
function deleteSong(e){
  audioDelete(e.id);lib=lib.filter(x=>x.id!==e.id);
  if(e.id===curId){if(!lib.length)lib.push(newEntry());openSong(sorted()[0])}
  store('songs',lib);setRow('','');
}
function renderList(){
  const box=$('libList'),q=$('libQ').value.trim().toLowerCase();box.innerHTML='';
  const button=(label,onclick,cls='')=>el('button',{textContent:label,onclick,className:cls});
  const found=sorted().filter(e=>(nameOf(e)+'\n'+(e.notes.author||'')+'\n'+e.text).toLowerCase().includes(q));
  if(!found.length)box.append(el('p',{textContent:T('none')}));
  found.forEach(e=>{
    if(rowState.id===e.id&&rowState.type==='edit'){
      const input=el('input',{value:nameOf(e),maxLength:120});const who=el('input',{value:e.notes.author||'',placeholder:T('author'),maxLength:120});
      const save=()=>{const name=input.value.trim(),a=who.value.trim();if(name){if(e.id===curId){S.author=a;$('nAuthor').value=a}else e.notes.author=a}renameSong(e,name)};
      input.onkeydown=who.onkeydown=k=>{if(k.key==='Enter')save()};who.style.setProperty('margin-top','8px','important');
      box.append(el('div',{className:'songEdit'},input,who,el('div',{className:'row'},button(T('saveName'),save,'on'),button(T('cancel'),()=>setRow('','')))));return;
    }
    if(rowState.id===e.id){
      box.append(el('div',{className:'songEdit'},el('b',{textContent:nameOf(e)}),el('div',{textContent:T('delAsk')}),el('div',{className:'row'},button(T('delSong'),()=>deleteSong(e),'danger'),button(T('cancel'),()=>setRow('','')))));return;
    }
    const info=(e.notes.author?e.notes.author+' · ':'')+KEYS[e.key[1]][e.key[0]]+(e.key[1]?'m':'')+' · '+e.notes.bpm+' BPM'+(e.id===curId?' · '+T('opened'):'');
    const pickSong=el('button',{className:e.id===curId?'song on':'song',onclick:()=>{snap();openSong(e);closeLib()}},nameOf(e),el('small',{textContent:info}));
    const edit=button('✎',()=>setRow(e.id,'edit')),del=button('🗑',()=>setRow(e.id,'del'));
    edit.setAttribute('aria-label',T('rename'));del.setAttribute('aria-label',T('delSong'));
    box.append(el('div',{className:'songRow'},pickSong,edit,del));
  });
}
function showForm(open){$('libForm').hidden=!open;$('libNew').hidden=open;$('libName').value='';$('libAuthor').value='';$('libAuthor').placeholder=T('author');if(open)$('libName').focus()}
function createSong(){
  const name=$('libName').value.trim();if(!name)return say(T('needName'));
  snap();const old=lib.find(x=>x.id===curId),e=newEntry();e.notes.title=name;e.notes.author=$('libAuthor').value.trim();
  if(isBlank(old)){audioDelete(old.id);lib=lib.filter(x=>x!==old)}
  lib.push(e);openSong(e);store('songs',lib);closeLib();
}
const closeLib=()=>{$('lib').hidden=true};
$('libBtn').onclick=()=>{
  t.blur();snap();rowState={id:'',type:''};$('libTitle').textContent=T('songs');$('libNew').textContent=T('newSong');
  $('libName').placeholder=T('newName');$('libQ').placeholder=T('libQ');$('libOk').textContent=T('create');$('libCancel').textContent=T('cancel');$('libHint').textContent=T('autoSaved');
  $('libQ').value='';showForm(false);renderList();$('lib').hidden=false;
};
$('libBtn').setAttribute('aria-label','Songs');
$('libClose').onclick=closeLib;$('lib').onclick=e=>{if(e.target===$('lib'))closeLib()};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeLib()});
$('libQ').oninput=renderList;
$('libNew').onclick=()=>showForm(true);$('libCancel').onclick=()=>showForm(false);$('libOk').onclick=createSong;
$('libName').onkeydown=e=>{if(e.key==='Enter')createSong()};

/* транспонування */
function transpose(d){
  d=(d+12)%12;if(!d)return;
  const [k,m]=keyNow(),to=(k+d)%12,flats=accPref?accPref==='b':[1,3,5,8,10].includes(m?(to+3)%12:to);
  const scaleNames=(flats?'C Db D Eb E F Gb G Ab A Bb B':'C C# D D# E F F# G G# A A# B').split(' ');
  const shift=n=>scaleNames[(N[L.indexOf(n[0])]+(/[#♯]/.test(n)?1:n.length>1?-1:0)+d+12)%12];
  const p=t.selectionStart;
  t.value=t.value.replace(/\[([^\]\n]*)\]/g,(all,x)=>{const c=x.trim().match(CHORD);return c?'['+shift(c[1])+c[2]+(c[3]?'/'+shift(c[3]):'')+']':all});
  t.setSelectionRange(p,p);$('key').value=to;chords();record();snap();say(T('trOk')+KEYS[m][to]+(m?'m':''));
}
function renderTrans(){
  $('trL').textContent=T('trL');
  $('trTo').innerHTML='';$('trTo').append(el('option',{value:'',textContent:T('trTo')}),...KEYS[+$('mode').value].map(spellAcc).map((n,i)=>el('option',{value:i,textContent:n})));
}
$('trDown').onclick=()=>transpose(-1);$('trUp').onclick=()=>transpose(1);
$('trTo').onchange=()=>{const v=$('trTo').value;if(v!=='')transpose(+v-keyNow()[0]);$('trTo').value=''};
$('mode').addEventListener('change',renderTrans);$('lang').addEventListener('change',renderTrans);
renderTrans();

/* перегляд: акорди над словами */
function chartLine(text){
  const row=el('div',{className:'ln'});let word=null,chordText=null,atStart=true,free=true;
  const push=(c,x)=>{if(!word){word=el('span',{className:'w'});row.append(word)}word.append(el('span',{className:'sg'},c?el('b',{},pretty(c)):el('b'),el('span',{textContent:x})))};
  for(const tok of text.split(/(\[[^\]]*\]|\s+)/).filter(Boolean)){
    if(/^\[[^\]]*\]$/.test(tok)){
      if(chordText!==null){push(chordText,'');row.append(' ');word=null;free=true}
      chordText=tok.slice(1,-1);atStart=free;
    }else if(/^\s+$/.test(tok)){
      if(chordText!==null&&atStart)continue;
      if(chordText!==null){push(chordText,'');chordText=null}
      row.append(' ');word=null;free=true;
    }else{push(chordText||'',tok);chordText=null;free=false}
  }
  if(chordText!==null)push(chordText,'');
  if(!text.replace(/\[[^\]]*\]/g,'').trim())row.classList.add('only');
  return row;
}
function openPreview(){
  t.blur();const [k,m]=keyNow(),box=el('div',{});let part=box;
  for(const raw of t.value.split('\n')){
    const s=raw.trim(),h=/^\[[^\]]*\]$/.test(s)&&header(s.slice(1,-1));
    if(!s){if(part.lastChild&&!part.lastChild.matches('.gap,.sec'))part.append(el('div',{className:'gap'}))}
    else if(h){part=el('div',{className:secClass(h.text).replace('sec','frame')},el('div',{className:secClass(h.text),textContent:h.text.slice(1,-1)}));box.append(part)}
    else if(s[0]==='!')part.append(el('div',{className:'ln n',textContent:s.slice(1).trim()}));
    else part.append(s.includes('[')?chartLine(shownLine(s)):el('div',{className:'ln',textContent:s}));
  }
  box.querySelectorAll('.frame>.gap:last-child').forEach(e=>e.remove());
  $('pvTitle').textContent=nameOf({notes:S,text:t.value});
  $('pvSub').textContent=KEYS[m][k]+(m?'m':'')+' \u00b7 '+S.bpm+' BPM \u00b7 '+S.sig;
  $('pvBody').innerHTML='';$('pvBody').append(box);$('pv').hidden=false;$('pvBody').scrollTop=0;renderKeys();realign();pvReady();$('pvClose').setAttribute('aria-label',T('close'));
}
const closePreview=()=>{$('pv').hidden=true;au.pause();setRec(false)};
$('pvBtn').onclick=openPreview;$('pvClose').onclick=closePreview;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&['ch','pvOpt','chooser'].every(i=>$(i).hidden))closePreview()});

/* аплікатури: гітара та клавіші */
Object.assign(D,{guitar:['Guitar','Гітара'],piano:['Keys','Клавіші'],noShape:['No shape found','Аплікатуру не знайдено'],noChords:['No chords in this song','У пісні немає акордів']});
const ROOTS='C C# D Eb E F F# G Ab A Bb B'.split(' ');
const OPEN={C:'x32010',D:'xx0232',E:'022100',F:'133211',G:'320003',A:'x02220',B:'x24442',Bb:'x13331',Eb:'x68886',Ab:'466544',Am:'x02210',Bm:'x24432',Cm:'x35543','C#m':'x46654',Dm:'xx0231',Em:'022000',Fm:'133111','F#m':'244222',Gm:'355333','D/F#':'200232','G/B':'x20003','C/E':'032010','A/C#':'x42220','E/Ab':'422100',Cadd9:'x32033',Csus2:'x30013',Dsus2:'xx0230',Dsus4:'xx0233',Asus2:'x02200',Asus4:'x02230',Esus4:'022200',A7sus4:'x02030',A6:'x02222',A7:'x02020',D7:'xx0212',E7:'020100',G7:'320001',Em7:'022030',Am7:'x02010',Bm7:'x24232',Cm7:'x35343',Fm7:'131111',Cmaj7:'x32000'};
function parseChord(name){
  const x=name.match(/^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?))?$/),pc=n=>(N[L.indexOf(n[0])]+(n[1]==='#'?1:n[1]==='b'?-1:0)+12)%12;
  let q=x[2].replace(/[()]/g,'').replace(/♭/g,'b').replace(/♯/g,'#');
  const minor=/^(min|m(?!aj))/.test(q);q=q.replace(/^(min|m(?!aj))/,'');
  let third=minor?3:4,fifth=7,sev=null;const add=[];
  if(/dim|°/.test(q)){third=3;fifth=6;if(/(dim|°)7/.test(q))sev=9}
  if(q.includes('ø')){third=3;fifth=6;sev=10}
  if(/aug|\+/.test(q))fifth=8;
  q=q.replace(/dim7?|°7?|ø7?|aug|\+/g,'');
  if(q.includes('sus2'))third=2;else if(q.includes('sus'))third=5;
  q=q.replace(/sus[24]?/g,'').replace(/(add|b|#)(\d+)/g,(all,k,d)=>{const base={2:2,4:5,5:7,9:14,11:17,13:21}[d];if(base!==undefined){const v=base+(k==='b'?-1:k==='#'?1:0);if(d==='5')fifth=v;else add.push(v)}return ''});
  const num=(q.match(/\d+/)||[''])[0];
  if(num==='5')third=null;else if(num==='2')add.push(14);else if(num==='4')third=5;else if(num==='6')add.push(9);else if(num==='69')add.push(9,14);
  else if(['7','9','11','13'].includes(num)){sev=/maj|M/.test(q)?11:10;if(+num>=9)add.push(14);if(num==='11')add.push(17);if(num==='13')add.push(21)}
  const root=pc(x[1]),bass=x[3]?pc(x[3]):root;
  return {root,bass,ints:[0,third,fifth,sev,...add].filter(v=>v!==null),key:ROOTS[root]+x[2]+(x[3]?'/'+ROOTS[bass]:''),flats:/.b/.test(x[1])||/\/.b/.test(name)||x[1]==='F'||(minor&&'CDG'.includes(x[1]))};
}
const shapes={};
const fromText=s=>[...s].map(f=>f==='x'?-1:+f);
function shape(c,all){
  if(!all){if(OPEN[c.key])return fromText(OPEN[c.key]);if(c.key in shapes)return shapes[c.key]}
  const pcs=new Set(c.ints.map(i=>(c.root+i)%12)),fifth=(c.root+7)%12,need=[...pcs].filter(p=>!(p===fifth&&c.ints.length>2));
  let best=null,top=-1e9;
  for(let start=1;start<=9;start++){
    const opts=[40,45,50,55,59,64].map(o=>[-1,0,start,start+1,start+2,start+3].filter(f=>f<0||pcs.has((o+f)%12)||(o+f)%12===c.bass).map(f=>[f,f<0?-1:(o+f)%12]));
    const walk=(s,pick)=>{
      if(s<6){for(const o of opts[s])walk(s+1,[...pick,o]);return}
      const f=pick.map(p=>p[0]),low=f.findIndex(v=>v>=0),on=f.filter(v=>v>=0).length;
      if(on<3||pick[low][1]!==c.bass||!need.every(n=>pick.some(p=>p[1]===n)))return;
      const fr=f.filter(v=>v>0),mn=Math.min(...fr),mx=fr.length?Math.max(...fr):0;if(mx-mn>3)return;
      let fingers=fr.length;
      if(fingers>4){if(f.slice(f.indexOf(mn)).includes(0))return;fingers=1+fr.filter(v=>v>mn).length;if(fingers>4)return}
      const score=on*10-mx*2-f.slice(low).filter(v=>v<0).length*25-(pick.some(p=>p[1]===fifth)?0:8)-fingers*3+f.filter(v=>v===0).length*2;
      if(all)all.push({f,score});if(score>top){top=score;best=f}
    };
    walk(0,[]);
  }
  return shapes[c.key]=best;
}
function guitarSvg(c,f=shape(c)){
  if(!f)return '<small>'+T('noShape')+'</small>';
  const fr=f.filter(v=>v>0),base=Math.max(0,...fr)<=5?1:Math.min(...fr);
  let s='<svg viewBox="0 0 120 134" fill="currentColor" stroke-linecap="round">';
  for(let i=0;i<6;i++){const x=24+i*16;s+=`<path d="M${x} 24v100" stroke="currentColor" opacity=".45"/><path d="M24 ${24+i*20}h80" stroke="currentColor" opacity=".45"/>`;
    if(f[i]>0)s+=`<circle cx="${x}" cy="${34+(f[i]-base)*20}" r="6.5" style="fill:var(--ch)"/>`;else s+=`<text x="${x}" y="17" text-anchor="middle" font-size="12">${f[i]?'×':'○'}</text>`}
  s+=base===1?'<path d="M24 24h80" stroke="currentColor" stroke-width="4"/>':`<text x="9" y="38" text-anchor="middle" font-size="12">${base}</text>`;
  const low=Math.min(...fr);
  if(fr.length>4){const a=f.indexOf(low),z=f.lastIndexOf(low);if(z>a)s+=`<path d="M${24+a*16} ${34+(low-base)*20}H${24+z*16}" stroke-width="9" opacity=".75" style="stroke:var(--ch)"/>`}
  return s+'</svg>';
}
function pianoSvg(c,forced){
  const pcs=c.ints.map(i=>(c.root+i)%12);
  let notes;
  if(c.bass===c.root)notes=c.ints.map(i=>c.root+i>23?c.root+i-12:c.root+i);
  else notes=[c.bass,...pcs.filter(p=>p!==c.bass).map(p=>c.bass+(p-c.bass+12)%12)];
  if(forced)notes=forced;
  const fill=(n,plain)=>n===notes[0]?'#e0527d':notes.includes(n)?'#f39b6d':plain;
  let white='',black='',w=0;
  for(let n=0;n<24;n++){
    if([1,3,6,8,10].includes(n%12))black+=`<rect x="${w*20-6}" width="12" height="52" rx="2" fill="${fill(n,'#2b2233')}" stroke="#2b2233"/>`;
    else white+=`<rect x="${w++*20}" width="20" height="84" rx="3" fill="${fill(n,'#fff')}" stroke="#6b5a70"/>`;
  }
  const names=(c.flats?'C D♭ D E♭ E F G♭ G A♭ A B♭ B':'C C♯ D D♯ E F F♯ G G♯ A A♯ B').split(' ');
  return `<svg viewBox="-1 -1 282 86">${white}${black}</svg><small>${[...notes].sort((a,b)=>a-b).map(n=>names[n%12]).join(' · ')}</small>`;
}
function card(name,kind){
  const d=el('div',{className:'cc'}),pic=el('div',{});pic.innerHTML=(kind==='g'?guitarSvg:pianoSvg)(parseChord(sounding(name,kind).replace(/♭/g,'b').replace(/♯/g,'#')));
  d.append(el('b',{},pretty(sounding(name,kind))),pic);d.tabIndex=0;d.setAttribute('role','button');
  d.onclick=()=>showForms(name,kind);d.onkeydown=e=>{if(e.key==='Enter')d.click()};return d;
}
let kind=load('chKind','g'),detail=null;
function showChords(one){
  detail=null;
  const body=$('chBody');body.innerHTML='';
  $('chTitle').textContent=T('tabC');$('chG').textContent=T('guitar');$('chK').textContent=T('piano');$('chClose').setAttribute('aria-label',T('close'));
  $('chG').classList.toggle('on',kind==='g');$('chK').classList.toggle('on',kind==='k');$('chKind').hidden=!!one;
  body.style.setProperty('--cw',one||kind==='k'?'240px':'130px');
  const list=[...new Set([...t.value.matchAll(/\[([^\]\n]*)\]/g)].map(m=>m[1].trim()).filter(x=>CHORD.test(x)).map(x=>shiftName(x,viewShift()-capo())))];
  if(one)body.append(card(one,'g'),card(one,'k'));else if(list.length)list.forEach(n=>body.append(card(n,kind)));else body.textContent=T('noChords');
  $('ch').hidden=false;
}
const closeChords=()=>{$('ch').hidden=true};
$('pvChords').onclick=()=>showChords();
[['chG','g'],['chK','k']].forEach(([i,k])=>$(i).onclick=()=>{kind=k;store('chKind',k);detail?showForms(detail):showChords()});
$('chClose').onclick=closeChords;$('ch').onclick=e=>{if(e.target===$('ch'))closeChords()};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeChords()});
/* варіанти одного акорду */
Object.assign(D,{allChords:['← All chords','← Усі акорди'],fOpen:['Open','Відкриті'],fBarre:['Barre','Баре'],fCompact:['Compact (3–4 strings and more)','Компактні'],fRing:['Up the neck with open strings','Вище по грифу з відкритими'],inv0:['Root position','Основний вид'],inv1:['1st inversion','1-е обернення'],inv2:['2nd inversion','2-е обернення'],inv3:['3rd inversion','3-є обернення'],inv4:['4th inversion','4-е обернення'],inv5:['5th inversion','5-е обернення'],leftHand:['Left hand plays the bass: ','Ліва рука грає бас: ']});
function guitarForms(c){
  const all=[];shape(c,all);const seen=new Set();
  const list=all.sort((a,b)=>b.score-a.score).map(a=>a.f).filter(f=>{
    const k=f.join();if(seen.has(k))return false;seen.add(k);
    const low=f.findIndex(v=>v>=0);let high=5;while(f[high]<0)high--;return !f.slice(low,high+1).includes(-1);
  });
  if(OPEN[c.key])list.unshift(fromText(OPEN[c.key]));
  const groups={fOpen:[],fBarre:[],fCompact:[],fRing:[]},inside=(a,b)=>a.every((v,i)=>v<0||v===b[i]);
  for(const f of list){
    const open=f.includes(0),g=groups[open?(Math.max(...f)<=4?'fOpen':'fRing'):(f.filter(v=>v>0).length>4?'fBarre':'fCompact')];
    if(g.length<4&&!g.some(p=>inside(f,p)||inside(p,f)))g.push(f);
  }
  return groups;
}
function showForms(name,k){
  if(k)kind=k;detail=name;
  const body=$('chBody'),c=parseChord(sounding(name,kind).replace(/♭/g,'b').replace(/♯/g,'#'));
  body.innerHTML='';$('chKind').hidden=false;$('chG').classList.toggle('on',kind==='g');$('chK').classList.toggle('on',kind==='k');
  body.style.setProperty('--cw',kind==='k'?'240px':'130px');
  const full=node=>{node.style.gridColumn='1/-1';body.append(node)};
  const addForm=(svg,label)=>{const d=el('div',{className:'cc'});d.innerHTML=svg;if(label)d.append(el('small',{textContent:label}));body.append(d)};
  full(el('button',{textContent:T('allChords'),onclick:()=>showChords()}));
  full(el('div',{className:'cc'},el('b',{},pretty(sounding(name,kind)))));
  if(kind==='g'){
    const found=Object.entries(guitarForms(c)).filter(([,l])=>l.length);
    found.forEach(([g,l])=>{full(el('h3',{textContent:T(g)}));l.forEach(f=>addForm(guitarSvg(c,f)))});
    if(!found.length)full(el('small',{textContent:T('noShape')}));
  }else{
    const pcs=[...new Set(c.ints.map(i=>(c.root+i)%12))].sort((a,b)=>(a-c.root+12)%12-(b-c.root+12)%12);
    if(c.bass!==c.root)full(el('small',{textContent:T('leftHand')+ROOTS[c.bass]}));
    pcs.forEach((p,i)=>{const notes=[p];for(let j=1;j<pcs.length;j++){const prev=notes[j-1];notes.push(prev+((pcs[(i+j)%pcs.length]-prev%12+12)%12))}addForm(pianoSvg(c,notes),T('inv'+i))});
  }
  $('ch').hidden=false;$('ch').firstElementChild.scrollTop=0;
}
let tapEl=null,tapAt=0;
$('pvBody').addEventListener('click',e=>{
  const b=e.target.closest('.sg b');if(!b||!b.textContent)return;
  const now=Date.now(),name=b.textContent.replace(/♭/g,'b').replace(/♯/g,'#');
  if(tapEl===b&&now-tapAt<450&&CHORD.test(name)){tapEl=null;showChords(name)}else{tapEl=b;tapAt=now}
});
$('pvChords').textContent=T('tabC');$('lang').addEventListener('change',()=>{$('pvChords').textContent=T('tabC')});

/* аудіо й синхронізація акордів */
Object.assign(D,{auAdd:['♪ Add mp3','♪ Додати mp3'],auChange:['Change file','Змінити файл'],auRec:['● Record marks','● Записати відмітки'],auStop:['Stop recording','Зупинити запис'],auClear:['Clear marks','Скинути відмітки'],auMarks:['Marks','Відмітки'],auHint:['Play the song and tap at every chord change','Увімкніть пісню й натискайте на кожну зміну акорду'],auSkip:['Skip','Пропустити'],auOff:['Tap delay, ms','Затримка тапа, мс'],auSnap:['Snap to beats (BPM)','Вирівняти по долях (BPM)'],auStale:['text changed since recording','текст змінився після запису'],auErr:['Could not play this file','Не вдалося відтворити файл'],auDone:['All chords marked','Усі акорди відмічено'],auPlayFirst:['Press play first','Спочатку натисніть ▶']});
const au=new Audio();au.preload='auto';au.preservesPitch=true;
let events=[],rec=false,ptr=0,curI=-1,nextI=-1,raf=0,hold=0,auUrl='',auTitle='';
const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const lastDef=(a,i)=>{for(;i>=0;i--)if(a[i]!=null)return a[i];return null};
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('songeditor',1);r.onupgradeneeded=()=>r.result.createObjectStore('audio');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function dbOp(mode,fn){const db=await idb();return new Promise((res,rej)=>{const tx=db.transaction('audio',mode),rq=fn(tx.objectStore('audio'));tx.oncomplete=()=>res(rq&&rq.result);tx.onerror=()=>rej(tx.error)})}
const audioPut=(id,v)=>dbOp('readwrite',s=>s.put(v,id)).catch(()=>{});
const audioGet=id=>dbOp('readonly',s=>s.get(id)).catch(()=>null);
const audioDelete=id=>dbOp('readwrite',s=>s.delete(id)).catch(()=>{});
function setAudio(blob,name){
  au.pause();if(auUrl)URL.revokeObjectURL(auUrl);auUrl='';auTitle='';
  if(!blob){au.removeAttribute('src');au.load();return}
  auUrl=URL.createObjectURL(blob);au.src=auUrl;auTitle=name||'';
  au.defaultPlaybackRate=au.playbackRate=+$('auRate').value;
}
function resetAudio(){setAudio(null);rec=false;ptr=0;curI=-1;nextI=-1}
function marks(){
  const tm=Array.from({length:events.length},(_,i)=>SY.times[i]??null),a=tm.find(v=>v!=null),bpm=parseFloat(String(S.bpm).replace(',','.'));
  if(!SY.snap||a==null||!(bpm>=20))return tm;
  const p=60/bpm;return tm.map(v=>v==null?v:a+Math.round((v-a)/p)*p);
}
function follow(b){
  if(Date.now()<hold)return;
  const box=$('pvBody'),r=b.getBoundingClientRect(),bx=box.getBoundingClientRect();
  if(r.top<bx.top+bx.height*.2||r.bottom>bx.top+bx.height*.7)box.scrollBy({top:r.top-bx.top-bx.height*.35,behavior:smooth});
}
function setNow(i){
  if(i===curI)return;
  events[curI]?.classList.remove('now');curI=i;const b=events[i];if(!b)return;b.classList.add('now');follow(b);
}
function setNext(i){
  events[nextI]?.classList.remove('next');nextI=i;const b=events[i];
  $('auTap').textContent=rec&&events[ptr]?'● '+events[ptr].textContent:'';
  if(b){b.classList.add('next');hold=0;follow(b)}
}
let glowEl=null;
const CURVE=[.75,0,.9,.15];
function bez(x,[a,b,c,d]){
  const at=(u,p,q)=>3*(1-u)**2*u*p+3*(1-u)*u*u*q+u**3;let lo=0,hi=1;
  for(let n=0;n<20;n++){const u=(lo+hi)/2;if(at(u,a,c)<x)lo=u;else hi=u}
  return at(lo,b,d);
}
function glow(i,tm,t){
  let k=i+1,el=null,g=0;while(k<tm.length&&tm[k]==null)k++;
  if(k<tm.length&&events[k]){
    const next=tm[k],prev=i>=0?tm[i]:0,win=Math.min((next-prev)*.9,cfg.lead||2),x=win>0?(t-(next-win))/win:0;
    if(x>0&&x<1){g=bez(x,cfg.curve||CURVE);el=events[k]}
  }
  if(glowEl&&glowEl!==el){glowEl.classList.remove('soon');glowEl.removeAttribute('style')}
  glowEl=el;if(!el)return;
  el.classList.add('soon');
  el.style.setProperty('--g',g.toFixed(3));
}
function tick(){
  const t=au.currentTime,tm=marks();let i=-1;
  for(let k=0;k<tm.length;k++)if(tm[k]!=null&&tm[k]<=t)i=k;
  setNow(i);glow(i,tm,t);
  if(document.activeElement!==$('auSeek'))$('auSeek').value=au.duration?t/au.duration*1000:0;
  const clock=mmss(t)+' / '+mmss(au.duration||0);if($('auTime').textContent!==clock)$('auTime').textContent=clock;
  raf=au.paused?0:requestAnimationFrame(tick);
}
au.addEventListener('play',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);$('auPlay').textContent='❚❚'});
au.addEventListener('pause',()=>{$('auPlay').textContent='▶';tick()});
au.addEventListener('ended',()=>{$('auPlay').textContent='▶';tick()});
['seeked','loadedmetadata'].forEach(n=>au.addEventListener(n,tick));
au.addEventListener('error',()=>{if(au.getAttribute('src'))say(T('auErr'))});
function renderBar(){
  const has=!!au.getAttribute('src'),nm=marks().filter(v=>v!=null).length;
  $('auAdd').textContent=T(has?'auChange':'auAdd');$('auAdd').classList.toggle('on',!has);
  $('auName').textContent=auTitle;$('auCtl').hidden=$('auMark').hidden=!has;
  $('auRecBtn').textContent=T(rec?'auStop':'auRec');$('auRecBtn').classList.toggle('on',rec);$('auTapRow').hidden=!rec;
  $('auInfo').textContent=rec?T('auHint'):has?T('auMarks')+': '+nm+'/'+events.length+(nm&&SY.n&&SY.n!==events.length?' · '+T('auStale'):''):'';
}
function setRec(v){
  rec=v&&!!au.getAttribute('src');
  if(rec){let last=-1;SY.times.forEach((x,i)=>{if(x!=null)last=i});ptr=last+1;if(ptr>=events.length){const gap=events.findIndex((x,i)=>SY.times[i]==null);if(gap<0){SY.times=[];ptr=0}else{ptr=gap;const p=lastDef(SY.times,gap-1);au.currentTime=Math.max(0,(p||0)-3)}}SY.n=events.length;setNext(ptr)}else setNext(-1);
  renderBar();
}
function advance(){
  ptr++;SY.n=events.length;snap();
  if(ptr>=events.length){setRec(false);say(T('auDone'));tick()}else{setNext(ptr);renderBar();tick()}
}
function tap(){
  if(!rec)return;if(au.paused)return say(T('auPlayFirst'));
  let v=Math.max(0,au.currentTime-SY.off/1000);const p=lastDef(SY.times,ptr-1);if(p!=null&&v<p)v=p;
  SY.times[ptr]=+v.toFixed(3);advance();
}
function back(){
  if(!rec||ptr<=0)return;
  ptr--;SY.times[ptr]=null;const p=lastDef(SY.times,ptr-1);au.currentTime=Math.max(0,(p!=null?p:au.currentTime-3)-.5);
  snap();setNext(ptr);renderBar();tick();
}
function skip(){if(!rec)return;SY.times[ptr]=null;advance()}
async function pvReady(){
  events=[...$('pvBody').querySelectorAll('.sg b')].filter(b=>b.textContent);
  $('pvBody').querySelectorAll('.frame').forEach(f=>{const i=events.indexOf(f.querySelector('.sg b:not(:empty)'));if(i>=0){f.firstElementChild.dataset.ci=i;f.firstElementChild.classList.add('seek')}});
  curI=-1;nextI=-1;glowEl=null;
  $('auOffL').textContent=T('auOff');$('auSnapL').textContent=T('auSnap');$('auClear').textContent=T('auClear');$('auSkip').textContent=T('auSkip');
  $('auOff').value=SY.off;$('auOffV').textContent=SY.off;$('auSnap').checked=SY.snap;
  if(!au.getAttribute('src')){const id=curId,r=await audioGet(id);if(id===curId&&r&&r.b)setAudio(r.b,r.n)}
  renderBar();tick();
}
$('auAdd').onclick=()=>$('auPick').click();
$('auPick').onchange=()=>{const f=$('auPick').files[0];if(!f)return;setAudio(f,f.name);audioPut(curId,{b:f,n:f.name});$('auPick').value='';renderBar()};
$('auGear').onclick=()=>{$('auOpt').hidden=!$('auOpt').hidden};
$('auOff').oninput=()=>{SY.off=+$('auOff').value;$('auOffV').textContent=SY.off};$('auOff').onchange=snap;
$('auSnap').onchange=()=>{SY.snap=$('auSnap').checked;snap();tick();renderBar()};
$('auPlay').onclick=()=>{au.paused?au.play().catch(()=>say(T('auErr'))):au.pause()};
$('auSeek').oninput=()=>{if(au.duration){au.currentTime=$('auSeek').value/1000*au.duration;tick()}};
$('auRate').onchange=()=>{au.defaultPlaybackRate=au.playbackRate=+$('auRate').value};
$('auRecBtn').onclick=()=>setRec(!rec);
$('auClear').onclick=()=>{SY.times=[];SY.n=0;snap();setRec(false);tick()};
$('auTap').onclick=tap;$('auBack').onclick=back;$('auSkip').onclick=skip;
['touchstart','wheel'].forEach(n=>$('pvBody').addEventListener(n,()=>{hold=Date.now()+3500},{passive:true}));
$('pvBody').addEventListener('click',e=>{
  const b=e.target.closest('.sg b'),h=e.target.closest('.sec.seek');
  if(rec&&b&&events.includes(b)){e.stopPropagation();ptr=events.indexOf(b);setNext(ptr);return}
  if(h&&au.getAttribute('src')){const tm=marks();for(let i=+h.dataset.ci;i<tm.length;i++)if(tm[i]!=null){au.currentTime=Math.max(0,tm[i]-.05);break}}
},true);
document.addEventListener('keydown',e=>{
  if(e.code!=='Space'||$('pv').hidden||!$('ch').hidden||/INPUT|SELECT|TEXTAREA|BUTTON/.test(document.activeElement.tagName))return;
  e.preventDefault();rec?tap():au.getAttribute('src')&&(au.paused?au.play():au.pause());
});

/* перелив кольорів: блакитний, бірюза, лайм, пурпур, персик. У кожному рядку 3 кольори фону та світіння */
D.oShift=['Color-shifting background','Перелив кольорів фону'];
const HUES={
  dark:['3a6cb0 7650b0 252b4d 94d2ff','17888c 8a5596 223244 6cf5dc','2f9a86 4a6cc0 213247 a6f5a0','7448bc b04c8c 2d2450 e0b0ff','b8686c 5e5cb0 342a48 ffc09c'],
  light:['a6d2ff d6bfff f4f7ff 1668d6','99ede2 ffcdb5 f5fcfb 007f72','d8f696 aedcff fbfdf2 4a7a00','d0b2ff ffbfe0 fbf6ff 8636d0','ffcaa8 aeeee4 fff9f5 cf5712']
};
const PROPS=['--g1','--g2','--g3','--gl'],SEG=11000,sysDark=matchMedia('(prefers-color-scheme:dark)'),still=matchMedia('(prefers-reduced-motion:reduce)');
const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));
/* легкий фон: крихітне полотно, розтягнуте на екран (розмиття безкоштовне) */
const canvases=[document.body,$('pv')].map(h=>{const c=document.createElement('canvas');c.className='bg';c.setAttribute('aria-hidden','true');h.prepend(c);return c});
let glowColor='';
function shiftColors(){
  if(document.hidden)return;const root=document.documentElement,off=!cfg.shift;
  root.classList.toggle('calm',off);
  if(off){$('pv').style.removeProperty('--gl');glowColor='';return}
  const th=root.getAttribute('data-theme'),dark=th==='dark'||(th!=='light'&&sysDark.matches),list=HUES[dark?'dark':'light'];
  const now=Date.now(),pos=now/SEG,i=Math.floor(pos)%list.length,f=pos%1,k=f*f*(3-2*f),a=list[i].split(' '),b=list[(i+1)%list.length].split(' ');
  const col=a.map((h,n)=>{const x=rgb(h),y=rgb(b[n]);return x.map((v,j)=>Math.round((v+(y[j]-v)*k)/2)*2).join(',')});
  const open=!$('pv').hidden,c=canvases[open?1:0],g=c.getContext('2d'),w=48,h=Math.round(w*innerHeight/Math.max(innerWidth,1))||96;
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  g.fillStyle='rgb('+col[2]+')';g.fillRect(0,0,w,h);
  const s=still.matches?0:now/1000,size=Math.max(w,h);
  const blob=(x,y,r,rgbText,al)=>{const q=g.createRadialGradient(x*w,y*h,0,x*w,y*h,r*size);q.addColorStop(0,`rgba(${rgbText},${al})`);q.addColorStop(.45,`rgba(${rgbText},${al*.7})`);q.addColorStop(1,`rgba(${rgbText},0)`);g.fillStyle=q;g.fillRect(0,0,w,h)};
  blob(.1+.3*Math.sin(s/6),.08+.17*Math.cos(s/8),.68,col[0],1);
  blob(.9-.3*Math.sin(s/9),.92-.17*Math.cos(s/7),.68,col[1],1);
  const white=dark?.12:.92;
  blob(.5+.5*Math.sin(s/5),.36+.22*Math.cos(s/6.5),.36,'255,255,255',white);
  blob(.25+.35*Math.cos(s/7),.74+.17*Math.sin(s/4.5),.28,'255,255,255',white);
  if(open&&col[3]!==glowColor&&now%500<70){glowColor=col[3];$('pv').style.setProperty('--gl','rgb('+glowColor+')')}
}
if(!cfg.v){cfg.v=2;cfg.theme='light';store('cfg',cfg);applyCfg()}
(function loop(){shiftColors();setTimeout(loop,66)})();

setTimeout(()=>{
/* шаблони ремарок */
Object.assign(D,{remTitle:['Remarks','Ремарки'],remSearch:['Search remarks…','Пошук ремарок…'],catAll:['All','Усі'],catInst:['Instruments','Інструменти'],catDyn:['Dynamics','Динаміка'],catStruct:['Structure','Структура'],catGroove:['Groove','Грув'],catMine:['My phrases','Мої фрази'],remOwn:['✎ Write my own','✎ Написати свою'],remInsert:['Insert','Вставити'],remTyped:['Insert as typed: ','Вставити як є: '],remPick:['Pick one or more','Виберіть одне чи кілька'],remOwnItem:['Add your own…','Додати своє…'],remBars:['How many bars','Скільки тактів'],remSec:['Which section','Яка секція'],remText:['Text','Текст']});
Object.assign(CMDS,{'bigger':['потужніше','мощнее'],'a little bigger':['трохи потужніше','чуть мощнее'],'a bit bigger':['трохи потужніше','чуть мощнее'],'a little more':['трохи більше','чуть больше'],'keep building':['продовжуємо нарощувати','продолжаем наращивать'],'start building':['починаємо нарощувати','начинаем наращивать'],'continue building':['продовжуємо нарощувати','продолжаем наращивать'],'dynamics down':['знижуємо динаміку','снижаем динамику'],'bring down dynamics':['знижуємо динаміку','снижаем динамику'],'increase dynamics slightly':['трохи посилюємо динаміку','слегка усиливаем динамику'],'gradually grow dynamics':['поступово нарощуємо динаміку','постепенно наращиваем динамику'],'continue increasing intensity':['далі підвищуємо інтенсивність','продолжаем повышать интенсивность'],'medium dynamics':['середня динаміка','средняя динамика'],'full band in':['заходить весь гурт','заходит вся группа'],'full band in gently':['весь гурт заходить м’яко','вся группа заходит мягко'],'full band groove':['весь гурт, грув','вся группа, грув'],'four on the floor':['«чотири на підлогу» (бочка на кожну долю)','«четыре на пол» (бочка на каждую долю)'],'driving kick':['рухлива бочка','напористая бочка'],'full groove':['повний грув','полный грув'],'huge groove':['потужний грув','мощный грув'],'snare hits':['удари малого барабана','удары малого барабана'],'still soft':['ще тихо','ещё тихо'],'kick on 1/4 notes':['бочка на чвертях','бочка на четвертях'],'breakdown on last chord':['спад на останньому акорді','спад на последнем аккорде'],'more layers':['більше шарів','больше слоёв'],'ambient layers':['атмосферні шари','атмосферные слои'],'add light, ambient layers':['додаємо легкі атмосферні шари','добавляем лёгкие атмосферные слои'],'building anticipation':['нарощуємо очікування','нарастает ожидание'],'lots of energy':['багато енергії','много энергии'],'vamp':['вамп','вамп'],'interlude':['програш','проигрыш']});
Object.assign(TERMS,{'guitars':['гітари','гитары'],'shaker':['шейкер','шейкер'],'piano/keys':['фортепіано/клавіші','фортепиано/клавиши'],'electric guitar swells':['наростання електрогітари (свели)','нарастания электрогитары (свеллы)'],'light drums':['легкі барабани','лёгкие барабаны'],'bass & drums':['бас і барабани','бас и барабаны']});
const SECTR={Intro:['вступ','вступление'],Verse:['куплет','куплет'],Prechorus:['пре-приспів','пре-припев'],Chorus:['приспів','припев'],Refrain:['рефрен','рефрен'],Bridge:['бридж','бридж'],Interlude:['програш','проигрыш'],Instrumental:['інструментал','инструментал'],Outro:['аутро','аутро'],Ending:['закінчення','окончание']};
const basePhrase=trPhrase;
trPhrase=function(x,i){
  let m;
  if((m=x.match(/^(?:build to|swell into) (.+)$/))){const s=Object.keys(SECTR).find(k=>k.toLowerCase()===m[1]);if(s)return [x.startsWith('build')?['наростання до: ','нарастание до: ']:['нагнічуємо перед: ','нагнетаем перед: ']][0][i]+SECTR[s][i]}
  if((m=x.match(/^(.+) in softly$/))){const r=trList(m[1],i);if(r)return ['тихо вступає: ','тихо вступает: '][i]+r}
  if((m=x.match(/^(.+) plays line$/))){const r=trList(m[1],i);if(r)return ['грає партію: ','играет партию: '][i]+r}
  if((m=x.match(/^breakdown on last (\d+) bars?$/)))return ['спад на останніх тактах: ','спад на последних тактах: '][i]+m[1];
  return basePhrase(x,i);
};
/* дані: інструменти, готові фрази та шаблони зі змінною */
const INST=['Guitars','Electric Guitar','muted Electric Guitar','Acoustic Guitar','soft Acoustic Guitar','Piano','Keys','Piano/Keys','Pad','soft Pad','Synth','Synth Bass','Bass','Strings','light Strings','Organ','Drums','Light Drums','Drum Loop','soft Drum Loop','Loop','Tom groove','Light Tom groove','Kick','Shaker','Percussion','Vocals','Choir','Full Band','Bass & Drums','huge swells','Electric Guitar swells','ambient layers','more layers'];
const SECNAMES=Object.keys(SEC).filter(n=>n!=='Vamp'&&n!=='Tag'&&n!=='Breakdown'&&n!=='Turnaround');
const REMCATS=[['inst','catInst'],['dyn','catDyn'],['struct','catStruct'],['groove','catGroove']];
const REM={
  inst:{fixed:['Full Band in','Full Band in gently','All in','Bass & Drums in, still soft','Piano & Pad','Piano & soft Pad','Piano & light Strings','Acoustic Guitar & Piano','Pad & Synth Bass','Piano only'],tpl:['{inst} in','Add {inst}','{inst} only','{inst} out','{inst} in softly','{inst} plays line','Breakdown to {inst}','{inst}']},
  dyn:{fixed:['Softly','Bigger','A little bigger','A bit bigger','A little more','Bigger, more layers','A little bigger, more layers','Bigger, building anticipation','Increase dynamics','Increase dynamics slightly','Dynamics down','Bring down dynamics','Gradually grow dynamics','Medium dynamics','Build','Start building','Start building, more layers','Keep building','Continue building','Continue increasing intensity','Add light, ambient layers'],tpl:['Build to {sec}','Swell into {sec}']},
  struct:{fixed:['Dropdown','Breakdown','Breakdown, softly','Breakdown on last chord','Trash Can Ending'],tpl:['{n} bar Vamp','{n} bar Interlude','{n} bar breakdown','Breakdown on last {n} bars','Chord lands on {text}']},
  groove:{fixed:['Four on the floor','Driving Kick','Kick on 1/4 notes','Tom groove','Light Tom groove','Full groove','Huge groove','Huge groove, Snare hits','Full groove, lots of energy','Full Band groove','Full Band, soft driving groove','Full Band, Tom groove','Full Band, Electric Guitar plays line'],tpl:[]}
};
const joinList=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' & '+a[a.length-1];
const TOKEN=/\{(inst|n|sec|text)\}/;
const tplLabel=s=>s.replace(TOKEN,'…');
function minePhrases(){
  const count=new Map(),scan=txt=>{for(const l of txt.split('\n')){const s=l.trim();if(s[0]==='!'){const p=s.slice(1).trim();if(p)count.set(p,(count.get(p)||0)+1)}}};
  lib.forEach(e=>scan(e.id===curId?t.value:e.text));
  return [...count].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([p])=>p);
}
function insertRemark(text){closeChooser();line('! '+text);tidy()}
function writeOwn(){closeChooser();line('! ');const p=t.value.lastIndexOf('! ',t.selectionStart)+2;setMode(null);t.setSelectionRange(p,p);t.focus()}
function remarkPicker(cat='all',q=''){
  const sheet=el('div',{className:'sheet'}),top=el('div',{className:'remTop'}),list=el('div',{});
  sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label',T('remTitle'));
  top.append(el('div',{className:'opt'},el('b',{textContent:T('remTitle')}),el('button',{textContent:'✕',onclick:closeChooser,ariaLabel:T('close')})));
  const search=el('input',{type:'search',id:'remQ',placeholder:T('remSearch'),value:q,autocomplete:'off'});top.append(search);
  const cats=el('div',{className:'remCats'});
  [['all','catAll'],...REMCATS,['mine','catMine']].forEach(([id,key])=>cats.append(el('button',{className:cat===id&&!search.value?'on':'',textContent:T(key),onclick:()=>{search.value='';cat=id;draw()}})));
  top.append(cats,el('button',{className:'pickRow',style:'margin-top:8px',textContent:T('remOwn'),onclick:writeOwn}));
  const row=(text,tpl)=>{
    const tr=cfg.tr?translation(text.replace(TOKEN,'')):null;
    const b=el('button',{className:'pickRow remRow'+(tpl?' tpl':''),onclick:()=>tpl?openBuilder(text,cat,search.value):insertRemark(text)},el('b',{textContent:tpl?tplLabel(text):text}));
    if(tr)b.append(el('small',{textContent:tr}));return b;
  };
  const expand=()=>{
    const out=[];
    for(const [,r] of Object.entries(REM))for(const s of r.tpl){
      const tok=s.match(TOKEN)[1];
      const values=tok==='inst'?INST:tok==='n'?['1','2','3','4']:tok==='sec'?SECNAMES:[];
      for(const v of values)out.push(s.replace(TOKEN,v));
    }
    return out;
  };
  function draw(){
    list.innerHTML='';const query=search.value.trim().toLowerCase();
    [...cats.children].forEach((b,i)=>b.classList.toggle('on',!query&&['all',...REMCATS.map(c=>c[0]),'mine'][i]===cat));
    if(query){
      const seen=new Set(),all=[...Object.values(REM).flatMap(r=>r.fixed),...minePhrases(),...expand()].filter(p=>{const k=p.toLowerCase();if(seen.has(k))return false;seen.add(k);return k.includes(query)||(cfg.tr&&(translation(p)||'').toLowerCase().includes(query))});
      if(!seen.has(query))list.append(el('button',{className:'pickRow remRow on',onclick:()=>insertRemark(search.value.trim())},el('b',{textContent:T('remTyped')+'«'+search.value.trim()+'»'})));
      all.slice(0,40).forEach(p=>list.append(row(p)));if(!all.length)list.append(el('small',{textContent:T('none')}));return;
    }
    const part=(id,key)=>{
      const r=REM[id];if(!r)return;if(cat==='all')list.append(el('h3',{textContent:T(key)}));
      r.tpl.forEach(s=>list.append(row(s,true)));r.fixed.forEach(p=>list.append(row(p)));
    };
    if(cat==='mine'){const m=minePhrases();m.forEach(p=>list.append(row(p)));if(!m.length)list.append(el('small',{textContent:T('none')}))}
    else if(cat==='all'){REMCATS.forEach(([id,key])=>part(id,key));const mine=minePhrases(),known=new Set(Object.values(REM).flatMap(r=>r.fixed).map(p=>p.toLowerCase())),extra=mine.filter(p=>!known.has(p.toLowerCase()));if(extra.length){list.append(el('h3',{textContent:T('catMine')}));extra.forEach(p=>list.append(row(p)))}}
    else part(cat,REMCATS.find(c=>c[0]===cat)[1]);
  }
  search.oninput=draw;sheet.append(top,list);chooser.innerHTML='';chooser.append(sheet);chooser.hidden=false;draw();
}
function openBuilder(tpl,cat,q){
  const tok=tpl.match(TOKEN)[1],items=tok==='inst'?[...INST]:tok==='sec'?SECNAMES:tok==='n'?['1','2','3','4','5','6','7','8']:[];
  let picked=tok==='n'?['2']:[],typed='';
  const sheet=el('div',{className:'sheet'}),prev=el('div',{className:'remPrev'}),chips=el('div',{className:'remChips'}),go=el('button',{className:'on',style:'width:100%;margin-top:10px',textContent:T('remInsert')});
  sheet.setAttribute('role','dialog');
  const value=()=>tok==='inst'?joinList(picked):tok==='text'?typed:picked[0]||'';
  const refresh=()=>{const v=value();prev.textContent=tpl.replace(TOKEN,v||'…');go.disabled=!v;go.style.opacity=v?1:.45;[...chips.querySelectorAll('button')].forEach(b=>b.classList.toggle('on',picked.includes(b.dataset.v)))};
  const choose=v=>{if(tok==='inst'){const at=picked.indexOf(v);at<0?picked.push(v):picked.splice(at,1)}else picked=[v];refresh()};
  const addChip=v=>chips.append(el('button',{textContent:v,onclick:()=>choose(v)}));
  items.forEach(v=>addChip(v));[...chips.children].forEach((b,i)=>b.dataset.v=items[i]);
  const own=el('input',{type:'text',placeholder:T(tok==='text'?'remText':'remOwnItem'),autocomplete:'off',maxLength:80});
  const ownAdd=()=>{const v=own.value.trim();if(!v)return;if(tok==='text'){typed=v}else{const b=el('button',{textContent:v,onclick:()=>choose(v)});b.dataset.v=v;chips.append(b);if(tok==='inst')picked.push(v);else picked=[v];own.value=''}refresh()};
  own.oninput=()=>{if(tok==='text'){typed=own.value.trim();refresh()}};own.onkeydown=e=>{if(e.key==='Enter'){ownAdd()}};
  sheet.append(el('div',{className:'opt'},el('button',{textContent:T('back'),onclick:()=>remarkPicker(cat,q)}),el('button',{textContent:'✕',onclick:closeChooser,ariaLabel:T('close')})),el('small',{textContent:T(tok==='inst'?'remPick':tok==='n'?'remBars':tok==='sec'?'remSec':'remText')}),prev);
  if(tok!=='text')sheet.append(chips);
  if(tok!=='sec'&&tok!=='n')sheet.append(own);
  go.onclick=()=>{ownAdd();const v=value();if(v)insertRemark(tpl.replace(TOKEN,v))};
  sheet.append(go);chooser.innerHTML='';chooser.append(sheet);chooser.hidden=false;refresh();
}
$('note').onclick=()=>remarkPicker();
},0);

/* структура в огляді та підказки капо */
Object.assign(D,{pvMapH:['Song structure','Структура пісні'],showMap:['Show structure','Показувати структуру'],tapPlay:['Tap on a section plays mp3','Натискання на секцію вмикає mp3'],structure:['Structure','Структура'],noBarre:['no barre','без баре']});
let pvGroups=[],pvCur=-1,pvPin=null;
function buildPvMap(){
  const rowEl=$('pvMapRow'),box=$('pvMap');box.innerHTML='';pvGroups=[];pvCur=-1;pvPin=null;
  $('pvBody').querySelectorAll('.frame').forEach(f=>{
    const name=[...f.classList].find(c=>c.startsWith('k-'))?.slice(2);if(!SEC[name])return;
    const rest=f.firstElementChild.textContent.slice(name.length).trim(),r=rest.match(/^(\d*)\s*(?:[x×]\s*(\d+))?/i),id=name+r[1],n=+r[2]||1,last=pvGroups[pvGroups.length-1];
    if(last&&last.id===id){last.n+=n;last.frames.push(f)}else pvGroups.push({id,name,num:r[1],n,frames:[f]});
  });
  rowEl.hidden=!pvGroups.length||cfg.pvMapOn===false;
  const folded=!!cfg.pvFolded;rowEl.classList.toggle('folded',folded);
  $('pvFold').textContent=folded?'▾ '+T('structure'):'▴';$('pvFold').setAttribute('aria-label',T('structure'));$('pvFold').setAttribute('aria-expanded',!folded);
  pvGroups.forEach((g,i)=>{
    const b=el('button',{className:'k-'+g.name,textContent:SEC[g.name][0]+g.num,onclick:()=>goSection(i)});b.title=g.name+' '+g.num;
    if(g.n>1)b.append(el('sup',{textContent:g.n}));box.append(b);
  });
  requestAnimationFrame(spyPv);
}
function spyPv(){
  if($('pv').hidden||!pvGroups.length)return;
  const body=$('pvBody'),line=body.getBoundingClientRect().top+70;let i=0;
  const playing=!au.paused&&events[curI]?.closest('.frame');
  if(pvPin&&Date.now()<pvPin.until)i=pvPin.i;
  else if(playing)i=pvGroups.findIndex(g=>g.frames.includes(playing));
  else{
    pvGroups.forEach((g,k)=>{if(g.frames[0].getBoundingClientRect().top<=line)i=k});
    if(body.scrollTop>0&&body.scrollTop+body.clientHeight>=body.scrollHeight-4)i=pvGroups.length-1;
  }
  if(i<0||i===pvCur)return;pvCur=i;
  const box=$('pvMap');[...box.children].forEach((b,k)=>{b.classList.toggle('cur',k===i);b.setAttribute('aria-current',k===i)});
  const b=box.children[i];if(b)box.scrollTo({left:b.offsetLeft-box.clientWidth*.22,behavior:smooth});
}
function goSection(i){
  const f=pvGroups[i]?.frames[0];if(!f)return;
  const body=$('pvBody');pvPin={i,until:Date.now()+1500};hold=0;
  body.scrollBy({top:f.getBoundingClientRect().top-body.getBoundingClientRect().top-8,behavior:smooth});spyPv();
  if(rec||!au.getAttribute('src'))return;
  const first=events.findIndex(b=>f.contains(b)||f.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING);if(first<0)return;
  const tm=marks(),at=tm.find((v,k)=>k>=first&&v!=null);if(at==null)return;
  au.currentTime=Math.max(0,at-.05);tick();
  if(cfg.tapPlay!==false&&au.paused){wake();au.play().catch(()=>say(T('auErr')))}
}
$('pvFold').onclick=()=>{cfg.pvFolded=!cfg.pvFolded;store('cfg',cfg);buildPvMap()};
$('pvBody').addEventListener('scroll',()=>requestAnimationFrame(spyPv));
['touchstart','wheel'].forEach(n=>$('pvBody').addEventListener(n,()=>{pvPin=null},{passive:true}));
const baseNow=setNow;
setNow=function(i){baseNow(i);spyPv()};
/* лади капо, де форми беруться без баре */
function easyChord(x){
  const m=x.match(/^([A-G][#b♯♭]?)(min|m(?!aj))?(.*)$/);if(!m)return false;const [,root,minor,rest]=m;
  if(root==='F'&&!minor&&/^(maj7|2|add9|sus2)/.test(rest))return true;
  if(root==='B'&&!minor&&/^7/.test(rest))return true;
  return (minor?['A','D','E']:['C','D','E','G','A']).includes(root);
}
/* власні списки «Тон» і «Капо» замість браузерних */
Object.assign(D,{pickCapo:['Capo','Каподастр'],pickKey:['Key','Тональність'],goodHint:['Highlighted frets give comfortable guitar keys: C, D, E, G, A','Підсвічені лади дають зручні для гітари форми: C, D, E, G, A']});
const comfy=name=>['C','D','E','G','A','Am','Em','Dm'].includes(name);
const chooser=el('div',{id:'chooser',hidden:true});document.body.append(chooser);
const closeChooser=()=>{chooser.hidden=true};
chooser.onclick=e=>{if(e.target===chooser)closeChooser()};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeChooser()});
const pickBtns=['pvView','pvCapo'].map(id=>{
  const b=el('button',{id:id+'Btn',className:'pickBtn',type:'button',onclick:()=>openChooser(id)});
  $(id).before(b);$(id).classList.add('off');b.setAttribute('aria-haspopup','dialog');return b;
});
function openChooser(id){
  const capoList=id==='pvCapo',select=$(id),now=+select.value;
  const title=T(capoList?'pickCapo':'pickKey'),sheet=el('div',{className:'sheet'});sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label',title);
  sheet.append(el('div',{className:'opt'},el('b',{textContent:title}),el('button',{textContent:'✕',onclick:closeChooser,ariaLabel:T('close')})));
  if(capoList)sheet.append(el('small',{textContent:T('goodHint')}));
  const chords=[...t.value.matchAll(/\[([^\]\n]*)\]/g)].map(m=>m[1].trim()).filter(x=>CHORD.test(x));
  [...select.options].forEach(o=>{
    const v=+o.value,name=keyName(capoList?viewShift()-v:v),good=capoList&&comfy(name);
    let label,note='';
    if(capoList){
      label=v?v+' '+T('fret'):T('noCapo');
      if(chords.length){const share=chords.filter(x=>easyChord(shiftName(x,viewShift()-v))).length/chords.length;if(share===1)note=T('noBarre');else if(good)note=T('noBarre')+' '+Math.floor(share*100)+'%'}
    }else{label=T('pickKey');if(!v)note='★ '+T('orig')}
    const row=el('button',{className:'pickRow'+(good?' good':'')+(v===now?' sel':''),onclick:()=>{select.value=v;closeChooser();select.onchange()}},el('i',{textContent:name}),el('span',{textContent:label}),el('small',{textContent:note}));
    row.setAttribute('aria-pressed',v===now);row.dataset.v=v;sheet.append(row);
  });
  chooser.innerHTML='';chooser.append(sheet);chooser.hidden=false;
  sheet.querySelector('.sel')?.scrollIntoView({block:'nearest'});
}
function markCapo(){
  const [keyB,capoB]=pickBtns,c=capo(),shape=keyName(viewShift()-c);
  const set=(b,text)=>b.replaceChildren(el('span',{textContent:text}),el('span',{textContent:'▾'}));
  set(keyB,keyName(viewShift())+(viewShift()?'':' ★'));
  set(capoB,(c?c+' '+T('fret'):T('noCapo'))+' · '+shape);
  capoB.classList.toggle('good',comfy(shape));
}
const mapKeys=renderKeys;
renderKeys=function(){mapKeys();markCapo();if(S.author?.trim())$('pvSub').textContent=S.author.trim()+' · '+$('pvSub').textContent;buildPvMap()};

/* налаштування перегляду: переклад ремарок і крива підсвічування */
Object.assign(D,{pvOpt:['View settings','Налаштування огляду'],trH:['Translate notes','Переклад ремарок'],trOff:['Off (original)','Вимкнено (оригінал)'],trNet:['Translate unknown phrases online','Перекладати незнайоме онлайн'],trNetNote:['Sends only the note text to the free MyMemory service.','До безкоштовного сервісу MyMemory надсилається лише текст ремарки.'],trHint:['Tap a note in the view to correct its translation.','Торкніться ремарки в огляді, щоб виправити переклад.'],trReset:['Reset','Скинути'],glowH:['Chord light-up','Загоряння акордів'],glowType:['Curve','Крива'],glowLead:['Starts before the chord','Починається до акорду за'],sec:['s','с'],glowHint:['Drag the two dots or paste cubic-bezier values. Left to right is time, bottom to top is brightness.','Перетягніть дві точки або вставте значення cubic-bezier. Зліва направо час, знизу вгору яскравість.'],badCurve:['Enter four numbers, x from 0 to 1','Впишіть чотири числа, x від 0 до 1']});
/* словник музичних ремарок: [укр, рос] */
const TERMS={'pad':['пед','пэд'],'pads':['педи','пэды'],'synth bass':['синт-бас','синт-бас'],'bass':['бас','бас'],'bass guitar':['бас-гітара','бас-гитара'],'drums':['барабани','барабаны'],'drum loop':['барабанна петля','барабанная петля'],'loop':['луп','луп'],'tom groove':['грув на томах','грув на томах'],'toms':['томи','томы'],'groove':['грув','грув'],'electric guitar':['електрогітара','электрогитара'],'electric guitars':['електрогітари','электрогитары'],'electric':['електрогітара','электрогитара'],'acoustic guitar':['акустична гітара','акустическая гитара'],'acoustic':['акустика','акустика'],'guitar':['гітара','гитара'],'piano':['фортепіано','фортепиано'],'piano line':['партія фортепіано','партия фортепиано'],'keys':['клавіші','клавиши'],'strings':['струнні','струнные'],'vocals':['вокал','вокал'],'vocal':['вокал','вокал'],'full band':['весь гурт','вся группа'],'band':['гурт','группа'],'kick':['бочка','бочка'],'snare':['малий барабан','малый барабан'],'cymbals':['тарілки','тарелки'],'synth':['синтезатор','синтезатор'],'organ':['орган','орган'],'choir':['хор','хор'],'percussion':['перкусія','перкуссия'],'click':['клік','клик'],'swells':['наростання (свели)','нарастания (свеллы)'],'huge swells':['великі наростання (свели)','большие нарастания (свеллы)'],'everyone':['усі','все']};
const ADJ={soft:['м’яко','мягко'],light:['легко','легко'],big:['потужно','мощно'],huge:['дуже потужно','очень мощно'],muted:['приглушено','приглушённо'],driving:['з рухом','с движением'],simple:['просто','просто'],full:['повний звук','полный звук'],quiet:['тихо','тихо'],heavy:['важко','тяжело'],ambient:['атмосферно','атмосферно']};
const CMDS={'dropdown':['стихаємо','затихаем'],'drop down':['стихаємо','затихаем'],'breakdown':['стихаємо (брейкдаун)','затихаем (брейкдаун)'],'build':['наростання','нарастание'],'build up':['наростання','нарастание'],'increase dynamics':['посилюємо динаміку','усиливаем динамику'],'decrease dynamics':['зменшуємо динаміку','уменьшаем динамику'],'all in':['усі вступають','все вступают'],'hold':['тримаємо','держим'],'stop':['стоп','стоп'],'softly':['тихо','тихо'],'repeat':['повтор','повтор'],'a cappella':['акапела','акапелла'],'acapella':['акапела','акапелла']};
function trItem(x,i){
  if(TERMS[x])return TERMS[x][i];if(CMDS[x])return CMDS[x][i];
  const words=x.split(' '),how=[];
  while(words.length>1&&Object.hasOwn(ADJ,words[0])){how.push(ADJ[words.shift()][i]);const rest=words.join(' ');if(TERMS[rest])return TERMS[rest][i]+' ('+how.join(', ')+')'}
  return null;
}
function trList(x,i){const all=x.split(/\s*(?:,|&|\+|\band\b)\s*/).filter(Boolean).map(p=>trItem(p,i));return all.length&&all.every(Boolean)?all.join(', '):null}
function trPhrase(x,i){
  if(CMDS[x])return CMDS[x][i];
  const rules=[[/^add (.+)$/,['додаємо: ','добавляем: ']],[/^(?:breakdown|drop down|dropdown|drop|down) to (.+)$/,['стихаємо, залишається: ','затихаем, остаётся: ']],[/^(?:no) (.+)$/,['без: ','без: ']],[/^(.+) only$/,['тільки: ','только: ']],[/^(.+) in$/,['вступає: ','вступает: ']],[/^(.+) out$/,['виходить: ','уходит: ']]];
  const bars=x.match(/^(\d+) bars? (.+)$/);if(bars){const r=trPhrase(bars[2],i);return r&&r+' ('+['тактів: ','тактов: '][i]+bars[1]+')'}
  for(const [re,pre] of rules){const m=x.match(re);if(m){const r=trList(m[1],i);if(r)return pre[i]+r}}
  return trList(x,i);
}
function trDict(src,lang){
  const i=lang==='ru'?1:0,x=src.toLowerCase().replace(/[.!]+$/,'').replace(/\s+/g,' ').trim();
  let r=trPhrase(x,i);
  if(!r){const parts=x.split(/\s*[,;]\s*/);if(parts.length>1){const all=parts.map(p=>trPhrase(p,i));if(all.every(Boolean))r=all.join(', ')}}
  return r?r[0].toUpperCase()+r.slice(1):null;
}
let trMine=load('trMine',{}),trCache=load('trCache',{});
const trAsked=new Set(),trKey=src=>cfg.tr+'|'+src.toLowerCase();
function translation(src){
  if(!cfg.tr||!/[a-z]/i.test(src))return null;const k=trKey(src);
  return trMine[k]||trDict(src,cfg.tr)||trCache[k]||null;
}
async function trOnline(src){
  const k=trKey(src),lang=cfg.tr;if(trAsked.has(k)||window.claude||!cfg.trNet||navigator.onLine===false)return;trAsked.add(k);
  try{
    const q=new URLSearchParams({q:src.slice(0,450),langpair:'en|'+lang}),d=await (await fetch('https://api.mymemory.translated.net/get?'+q)).json();
    const text=d?.responseData?.translatedText;
    if(+d.responseStatus!==200||d.quotaFinished||!text)throw 0;
    trCache[k]=String(text).slice(0,600);store('trCache',trCache);applyTr();
  }catch(e){trAsked.delete(k)}
}
function applyTr(){
  $('pvBody').querySelectorAll('.ln.n').forEach(d=>{
    const src=d.dataset.src??(d.dataset.src=d.textContent),r=translation(src);
    d.textContent=r||src;d.classList.toggle('tap',!!cfg.tr);if(!r&&cfg.tr&&/[a-z]/i.test(src))trOnline(src);
  });
}
$('pvBody').addEventListener('click',e=>{
  const d=e.target.closest('.ln.n');if(!d||!cfg.tr)return;
  const open=d.nextElementSibling?.classList.contains('trEdit');$('pvBody').querySelectorAll('.trEdit').forEach(x=>x.remove());if(open)return;
  const src=d.dataset.src,k=trKey(src),input=el('input',{value:translation(src)||src,maxLength:600});
  const done=v=>{if(v)trMine[k]=v;else delete trMine[k];store('trMine',trMine);box.remove();applyTr()};
  const box=el('div',{className:'trEdit'},el('div',{textContent:src}),input,el('div',{className:'row'},el('button',{className:'on',textContent:T('saveName'),onclick:()=>done(input.value.trim())}),el('button',{textContent:T('trReset'),onclick:()=>done('')}),el('button',{textContent:T('cancel'),onclick:()=>box.remove()})));
  d.after(box);
});
const baseKeys=renderKeys;
renderKeys=function(){baseKeys();applyTr()};
/* крива */
const CURVES=[['Sharp / Різко',[.75,0,.9,.15]],['Flash / Спалах',[.9,0,.95,.2]],['ease-in',[.42,0,1,1]],['ease-out',[0,0,.58,1]],['ease-in-out',[.42,0,.58,1]],['linear',[0,0,1,1]]];
const curveNow=()=>cfg.curve||CURVE,curveText=c=>c.map(v=>+v.toFixed(2)).join(', ');
let demoRaf=0;
function buildOpt(){
  const body=$('pvOptBody');body.innerHTML='';$('pvOptTitle').textContent=T('pvOpt');$('pvOptClose').setAttribute('aria-label',T('close'));
  const save=()=>store('cfg',cfg),h=k=>body.append(el('h3',{textContent:T(k)})),row=(label,c)=>body.append(el('label',{className:'opt'},el('span',{textContent:label}),c));
  h('pvMapH');
  [['pvMapOn','showMap'],['pvTapPlay','tapPlay']].forEach(([field,label])=>{const c=el('input',{type:'checkbox',id:field,checked:cfg[field]!==false});c.onchange=()=>{cfg[field]=c.checked;save();buildPvMap()};row(T(label),c)});
  h('trH');
  const lang=options([['',T('trOff')],['uk','Українською'],['ru','На русском']],cfg.tr||'');lang.id='trLang';
  lang.onchange=()=>{cfg.tr=lang.value;save();$('pvBody').querySelectorAll('.trEdit').forEach(x=>x.remove());applyTr()};row(T('trH'),lang);
  if(!window.claude){const c=el('input',{type:'checkbox',checked:!!cfg.trNet});c.onchange=()=>{cfg.trNet=c.checked;save();applyTr()};row(T('trNet'),c);body.append(el('small',{textContent:T('trNetNote')}))}
  body.append(el('small',{textContent:T('trHint')}));
  h('glowH');
  const found=CURVES.findIndex(([,c])=>c.join()===curveNow().join());
  const preset=options([...CURVES.map(([n],i)=>[i,n]),[-1,'cubic-bezier']],found);preset.id='curvePreset';row(T('glowType'),preset);
  const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');svg.id='curve';svg.setAttribute('viewBox','-16 -16 232 232');
  svg.innerHTML='<path d="M0 0V200H200" fill="none" stroke="currentColor" opacity=".35"/><path data-l fill="none" stroke="currentColor" opacity=".45" stroke-dasharray="5 5"/><path data-c fill="none" style="stroke:var(--cur)" stroke-width="5" stroke-linecap="round"/><circle r="13" data-p="0"/><circle r="13" data-p="2"/>';
  const text=el('input',{type:'text',id:'curveText',autocomplete:'off',spellcheck:false});
  const draw=(keepText)=>{
    const [a,b,c,d]=curveNow(),X=v=>v*200,Y=v=>200-v*200;
    svg.querySelector('[data-c]').setAttribute('d',`M0 200C${X(a)} ${Y(b)} ${X(c)} ${Y(d)} 200 0`);
    svg.querySelector('[data-l]').setAttribute('d',`M0 200L${X(a)} ${Y(b)}M200 0L${X(c)} ${Y(d)}`);
    svg.querySelectorAll('circle').forEach(p=>{const n=+p.dataset.p;p.setAttribute('cx',X(curveNow()[n]));p.setAttribute('cy',Y(curveNow()[n+1]))});
    if(!keepText)text.value=curveText(curveNow());
    preset.value=CURVES.findIndex(([,x])=>x.join()===curveNow().join());
  };
  const clamp=v=>Math.round(Math.min(1,Math.max(0,v))*100)/100;
  let drag=null;
  const move=e=>{if(drag===null)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()),c=[...curveNow()];c[drag]=clamp(p.x/200);c[drag+1]=clamp(1-p.y/200);cfg.curve=c;draw()};
  svg.addEventListener('pointerdown',e=>{const p=e.target.dataset?.p;if(p===undefined)return;drag=+p;svg.setPointerCapture(e.pointerId);e.preventDefault()});
  svg.addEventListener('pointermove',move);
  ['pointerup','pointercancel'].forEach(n=>svg.addEventListener(n,()=>{if(drag!==null){drag=null;save()}}));
  preset.onchange=()=>{const i=+preset.value;if(i>=0){cfg.curve=[...CURVES[i][1]];save();draw()}else text.focus()};
  text.onchange=()=>{
    const n=(text.value.replace(/cubic-bezier/i,'').match(/-?\d*\.?\d+/g)||[]).map(Number);
    if(n.length!==4||n[0]<0||n[0]>1||n[2]<0||n[2]>1)return say(T('badCurve'));
    cfg.curve=[n[0],clamp(n[1]),n[2],clamp(n[3])];save();draw();
  };
  const lead=el('input',{type:'range',min:.5,max:8,step:.5,id:'lead'});lead.value=cfg.lead||2;
  const leadText=el('span',{}),showLead=()=>leadText.textContent=T('glowLead')+' '+(cfg.lead||2)+' '+T('sec');
  lead.oninput=()=>{cfg.lead=+lead.value;showLead()};lead.onchange=save;showLead();
  const chip=el('b',{textContent:'G'});
  body.append(svg,text,el('small',{textContent:T('glowHint')}),el('label',{className:'opt'},leadText,lead),el('div',{className:'sg demo'},chip));
  draw();cancelAnimationFrame(demoRaf);const start=performance.now();
  (function run(now=start){
    if($('pvOpt').hidden||!chip.isConnected)return;
    const len=cfg.lead||2,x=((now-start)/1000)%(len+.8),on=x>=len;
    chip.className=on?'now':'soon';if(on)chip.style.removeProperty('--g');else chip.style.setProperty('--g',bez(x/len,curveNow()).toFixed(3));
    demoRaf=requestAnimationFrame(run);
  })();
}
const closeOpt=()=>{$('pvOpt').hidden=true};
$('pvSet').onclick=()=>{$('pvOpt').hidden=false;buildOpt();$('pvOpt').firstElementChild.scrollTop=0};
$('pvSet').setAttribute('aria-label','View settings');
$('pvOptClose').onclick=closeOpt;$('pvOpt').onclick=e=>{if(e.target===$('pvOpt'))closeOpt()};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeOpt()});

/* списки на служіння */
const VERSION='2.3';
renderNotes();
const gearBar=renderBar;
renderBar=function(){gearBar();const has=!!au.getAttribute('src');$('auGear').hidden=!has;if(!has)$('auOpt').hidden=true};
Object.assign(D,{sets:['Setlists','Списки'],newSet:['Setlist name, e.g. Sunday','Назва списку, напр. Неділя'],addSong:['+ Add a song…','+ Додати пісню…'],startSet:['▶ Start','▶ Почати'],delSet:['Delete setlist','Видалити список'],emptySet:['Add songs first','Спочатку додайте пісні'],setsIn:['Setlists imported: ','Імпортовано списків: ']});
let sets=load('sets',[]),playing=null;
const saveSets=()=>store('sets',sets),newId=()=>newEntry().id,songOf=id=>lib.find(e=>e.id===id),current=()=>playing.set.items[playing.i];
async function saveFile(filename,data){
  try{
    const d=await downloads;
    if(d)await d.save({filename,data});
    else if(!window.claude)el('a',{href:URL.createObjectURL(new Blob([data],{type:'application/json'})),download:filename}).click();
    else return say(T('saveFail'));
    say(T('saved'));
  }catch(e){say(T('saveFail'))}
}
function showSets(){
  snap();io('sets');const box=$('ioBox'),name=el('input',{placeholder:T('newSet'),maxLength:80});
  const create=()=>{const v=name.value.trim();if(!v)return say(T('needName'));const s={id:newId(),name:v,items:[]};sets.push(s);saveSets();showSet(s)};
  name.onkeydown=e=>{if(e.key==='Enter')create()};
  box.append(ioButton('back',()=>io()),name,el('div',{className:'row'},ioButton('create',create,'on')));
  sets.forEach(s=>box.append(el('div',{className:'songRow'},el('button',{className:'song',onclick:()=>showSet(s)},s.name,el('small',{textContent:s.items.filter(i=>songOf(i.song)).map(i=>nameOf(songOf(i.song))).join(' · ')})))));
}
function showSet(s){
  io('set');const box=$('ioBox');s.items=s.items.filter(i=>songOf(i.song));
  const again=()=>{saveSets();showSet(s)},btnText=(textContent,onclick)=>el('button',{textContent,onclick});
  box.append(ioButton('back',showSets),el('h3',{textContent:s.name}));
  s.items.forEach((item,n)=>{
    const e=songOf(item.song),[k,m]=e.key,key=v=>KEYS[m][((k+v)%12+12)%12]+(m?'m':'');
    const tone=options(Array.from({length:12},(_,i)=>[i,T('pvKeyL')+' '+key(i)]),item.view);
    const fret=options(Array.from({length:10},(_,i)=>[i,i?T('pvCapoL')+' '+i+' · '+key(item.view-i):T('noCapo')]),item.capo);
    tone.onchange=()=>{item.view=+tone.value;again()};fret.onchange=()=>{item.capo=+fret.value;again()};
    const move=d=>{const j=n+d;if(j<0||j>=s.items.length)return;[s.items[n],s.items[j]]=[s.items[j],s.items[n]];again()};
    box.append(el('div',{className:'songEdit'},el('b',{textContent:(n+1)+'. '+nameOf(e)}),el('div',{className:'row'},tone,fret),el('div',{className:'row'},btnText('↑',()=>move(-1)),btnText('↓',()=>move(1)),btnText('✕',()=>{s.items.splice(n,1);again()}))));
  });
  const add=options([['',T('addSong')],...sorted().map(e=>[e.id,nameOf(e)])],'');
  add.onchange=()=>{const e=songOf(add.value);if(e){s.items.push({song:e.id,view:e.sync?.view||0,capo:e.sync?.capo||0});again()}};
  let armed=0;
  const send=()=>{if(!s.items.length)return say(T('emptySet'));const ids=new Set(s.items.map(i=>i.song));saveFile('setlist-'+s.items.length+'.json',JSON.stringify({app:'song-editor',v:1,songs:lib.filter(e=>ids.has(e.id)),sets:[s]}))};
  box.append(el('div',{className:'row'},add),el('div',{className:'row'},ioButton('startSet',()=>{if(!s.items.length)return say(T('emptySet'));playing={set:s,i:0};showItem()},'on'),ioButton('saveFile',send)),
    el('div',{className:'row'},ioButton('delSet',()=>{if(Date.now()-armed>3000){armed=Date.now();return say(T('delQ'))}sets=sets.filter(x=>x!==s);saveSets();showSets()},'danger')));
}
const setNav=el('div',{id:'setNav',hidden:true}),prevB=el('button',{textContent:'‹',ariaLabel:'Previous song'}),nextB=el('button',{textContent:'›',ariaLabel:'Next song'}),navText=el('span',{});
setNav.append(prevB,navText,nextB);$('pvKey').before(setNav);
function showItem(){
  const item=current(),e=songOf(item.song),keep=playing;if(!e)return;
  snap();openSong(e);closeLib();playing=keep;openPreview();moreOpen=false;renderBar();
  setNav.hidden=false;prevB.disabled=!playing.i;nextB.disabled=playing.i===playing.set.items.length-1;
  const after=playing.set.items[playing.i+1],ne=after&&songOf(after.song);
  navText.textContent=(playing.i+1)+'/'+playing.set.items.length+(ne?' · → '+nameOf(ne):'');
}
function stepSong(d){if(!playing||rec)return;const i=playing.i+d;if(i<0||i>=playing.set.items.length)return;playing.i=i;showItem()}
prevB.onclick=()=>stepSong(-1);nextB.onclick=()=>stepSong(1);
let swipe=null;
$('pvBody').addEventListener('touchstart',e=>{swipe=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
$('pvBody').addEventListener('touchend',e=>{if(!swipe)return;const dx=e.changedTouches[0].clientX-swipe[0],dy=e.changedTouches[0].clientY-swipe[1];swipe=null;if(Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(dy))stepSong(dx<0?1:-1)},{passive:true});
new MutationObserver(()=>{if($('pv').hidden){playing=null;setNav.hidden=true}}).observe($('pv'),{attributes:true,attributeFilter:['hidden']});
capo=function(){return playing?current().capo:SY.capo||0};
viewShift=function(){return playing?current().view:SY.view||0};
[['pvView','view'],['pvCapo','capo']].forEach(([id,field])=>$(id).onchange=()=>{
  if(playing){current()[field]=+$(id).value;saveSets()}else{SY[field]=+$(id).value;snap()}
  const y=$('pvBody').scrollTop;openPreview();$('pvBody').scrollTop=y;
});
const setsBtn=el('button',{onclick:showSets});$('ioRow').prepend(setsBtn);
$('libBtn').addEventListener('click',()=>{setsBtn.textContent=T('sets')});
const baseImport=importSongs;
importSongs=function(source){
  baseImport(source);let d;try{d=JSON.parse(source.trim())}catch(e){return}
  if(d.app!=='song-editor'||!Array.isArray(d.sets))return;let added=0;
  for(const s of d.sets){
    const items=(s.items||[]).map(item=>{
      const src=cleanSong((d.songs||[]).find(x=>x.id===item.song));if(!src)return null;
      const title=src.notes.title,local=lib.find(e=>e.text===src.text&&e.notes.title===title)||lib.find(e=>e.text===src.text&&e.notes.title.startsWith(title+' ('));
      return local?{song:local.id,view:(+item.view||0)%12,capo:Math.min(9,Math.max(0,+item.capo||0))}:null;
    }).filter(Boolean);
    const copyOf={name:String(s.name||'Setlist').slice(0,80),items};
    if(items.length&&!sets.some(x=>x.name===copyOf.name&&JSON.stringify(x.items)===JSON.stringify(items))){sets.push({id:newId(),...copyOf});added++}
  }
  saveSets();if(added)say(T('setsIn')+added);
};
const baseSet=renderSet;
renderSet=function(){baseSet();$('setBody').append(el('h3',{textContent:'Song Editor · v'+VERSION}))};

/* захист відміток */
Object.assign(D,{auRestore:['↶ Restore marks','↶ Повернути відмітки'],askClear:['Tap again to clear marks','Натисніть ще раз, щоб скинути відмітки'],askRedo:['Tap again to record from the start','Натисніть ще раз, щоб записати заново'],moved:['Marks adjusted to the new text. Without a mark: ','Відмітки підлаштовано під новий текст. Без відмітки: ']});
const hasMarks=()=>SY.times.some(v=>v!=null);
function keepMarks(){if(hasMarks())SY.bak={times:[...SY.times],n:SY.n,keys:SY.keys}}
/* кожен акорд: [назва, слова рядка + номер у рядку] */
function chordKeys(){
  const out=[];
  for(const raw of t.value.split('\n')){
    const s=raw.trim();if(!s||s[0]==='!'||(/^\[[^\]]*\]$/.test(s)&&header(s.slice(1,-1))))continue;
    const words=s.replace(/\[[^\]]*\]/g,'').replace(/[^\p{L}\p{N}]/gu,'').toLowerCase();let k=0;
    for(const m of s.matchAll(/\[([^\]]*)\]/g))if(m[1].trim())out.push([m[1].trim(),words+'#'+k++]);
  }
  return out;
}
function realign(){
  const now=chordKeys(),old=SY.keys;
  if(!hasMarks()){SY.keys=now;return}
  if(!old){if(SY.n===now.length){SY.keys=now;snap()}return}
  if(JSON.stringify(old)===JSON.stringify(now))return;
  const a=old.length,b=now.length,score=(i,j)=>(old[i][1]===now[j][1]?2:0)+(old[i][0]===now[j][0]?1:0);
  const best=Array.from({length:a+1},()=>new Array(b+1).fill(0));
  for(let i=a-1;i>=0;i--)for(let j=b-1;j>=0;j--){const s=score(i,j);best[i][j]=Math.max(best[i+1][j],best[i][j+1],s?best[i+1][j+1]+s:0)}
  const times=new Array(b).fill(null);
  for(let i=0,j=0;i<a&&j<b;){const s=score(i,j);if(s&&best[i][j]===best[i+1][j+1]+s){times[j]=SY.times[i]??null;i++;j++}else if(best[i][j]===best[i+1][j])i++;else j++}
  keepMarks();SY.times=times;SY.n=b;SY.keys=now;snap();say(T('moved')+times.filter(v=>v==null).length);
}
const restoreBtn=el('button',{});$('auMark').append(restoreBtn);
let askedClear=0,askedRedo=0;
$('auClear').onclick=()=>{
  if(!hasMarks())return;if(Date.now()-askedClear>3000){askedClear=Date.now();return say(T('askClear'))}
  askedClear=0;keepMarks();SY.times=[];SY.n=0;snap();setRec(false);tick();
};
$('auRecBtn').onclick=()=>{
  if(rec){setRec(false);return}
  const full=events.length&&events.every((x,i)=>SY.times[i]!=null);
  if(full&&Date.now()-askedRedo>3000){askedRedo=Date.now();return say(T('askRedo'))}
  askedRedo=0;keepMarks();SY.keys=chordKeys();setRec(true);snap();
};
restoreBtn.onclick=()=>{
  const b=SY.bak;if(!b)return;setRec(false);keepMarks();
  SY.times=[...b.times];SY.n=b.n;SY.keys=b.keys;realign();snap();renderBar();tick();
};
const markBar=renderBar;
renderBar=function(){markBar();restoreBtn.textContent=T('auRestore');restoreBtn.hidden=!SY.bak||rec};

/* екран не гасне у перегляді */
let screenLock=null;
async function keepAwake(){
  try{
    if($('pv').hidden){if(screenLock){const l=screenLock;screenLock=null;await l.release()}}
    else if(navigator.wakeLock&&!document.hidden&&(!screenLock||screenLock.released))screenLock=await navigator.wakeLock.request('screen');
  }catch(e){}
}
new MutationObserver(keepAwake).observe($('pv'),{attributes:true,attributeFilter:['hidden']});
document.addEventListener('visibilitychange',keepAwake);
$('pv').addEventListener('click',keepAwake);

/* перемикач ♭ / ♯ для відкритої пісні */
var accPref;
function spellAcc(name){
  if(!accPref)return name;
  const list=(accPref==='b'?'C Db D Eb E F Gb G Ab A Bb B':'C C# D D# E F F# G G# A A# B').split(' ');
  return name.replace(/(^|\/)([A-G])([#b♯♭])/g,(all,pre,l,a)=>pre+list[(N[L.indexOf(l)]+(a==='#'||a==='♯'?1:-1)+12)%12]);
}
function loadAcc(){
  accPref=SY.acc||'';names();chords();
  [['accB','b'],['accS','#']].forEach(([id,a])=>{$(id).classList.toggle('on',accPref===a);$(id).setAttribute('aria-pressed',accPref===a)});
}
function setAcc(a){
  SY.acc=a;loadAcc();renderTrans();
  const p=t.selectionStart,v=t.value.replace(/\[([^\]\n]*)\]/g,(all,x)=>CHORD.test(x.trim())?'['+spellAcc(x.trim())+']':all);
  if(v!==t.value){t.value=v;t.setSelectionRange(Math.min(p,v.length),Math.min(p,v.length));record()}
  snap();
}
$('accB').onclick=()=>setAcc('b');$('accS').onclick=()=>setAcc('#');

/* експорт і імпорт пісень */
Object.assign(D,{ex:['Export','Експорт'],im:['Import','Імпорт'],selAll:['Select all','Вибрати всі'],saveFile:['Save as file','Зберегти файл'],copyText:['Copy as text','Копіювати текстом'],back:['← Back','← Назад'],pickFile:['Choose a file','Вибрати файл'],pasteHere:['…or paste the copied text here','…або вставте сюди скопійований текст'],doImport:['Import text','Імпортувати текст'],noneSel:['Select at least one song','Виберіть хоча б одну пісню'],imported:['Imported: ','Імпортовано: '],skipped:[', already here: ',', вже були: '],badData:['This is not a song export','Це не експорт пісень'],saved:['File saved','Файл збережено'],saveFail:['File not saved, use copy','Файл не збережено, скопіюйте текстом'],noAudio:['mp3 files are not included','mp3-файли не передаються']});
const downloads=window.claude&&window.claude.use?window.claude.use('downloads').catch(()=>null):Promise.resolve(null);
const ioButton=(key,onclick,className='')=>el('button',{textContent:T(key),onclick,className});
function io(view){
  const box=$('ioBox');box.hidden=!view;box.innerHTML='';$('libForm').hidden=true;
  ['libNew','ioRow','libQ','libHint','libList'].forEach(i=>$(i).hidden=!!view);
}
function showExport(){
  snap();io('ex');const box=$('ioBox'),chosen=new Set(lib.map(e=>e.id)),checks=[];
  const line=(label,fn)=>{const c=el('input',{type:'checkbox',checked:true});c.onchange=()=>fn(c.checked);box.append(el('label',{className:'opt'},el('span',{textContent:label}),c));return c};
  box.append(ioButton('back',()=>io()));
  const all=line(T('selAll'),on=>{checks.forEach(([c,id])=>{c.checked=on;on?chosen.add(id):chosen.delete(id)})});
  sorted().forEach(e=>checks.push([line(nameOf(e),on=>{on?chosen.add(e.id):chosen.delete(e.id);all.checked=chosen.size===lib.length}),e.id]));
  const pack=()=>{const songs=sorted().filter(e=>chosen.has(e.id));if(!songs.length){say(T('noneSel'));return null}return {songs,data:JSON.stringify({app:'song-editor',v:1,songs})}};
  const save=async()=>{
    const p=pack();if(!p)return;
    const base=p.songs.length===1?nameOf(p.songs[0]).replace(/[\\/:*?"<>|.]+/g,' ').trim().slice(0,60):'songs-'+p.songs.length,filename=(base||'song')+'.json';
    try{
      const d=await downloads;
      if(d)await d.save({filename,data:p.data});
      else if(!window.claude){const a=el('a',{href:URL.createObjectURL(new Blob([p.data],{type:'application/json'})),download:filename});a.click()}
      else return say(T('saveFail'));
      say(T('saved'));
    }catch(err){say(T('saveFail'))}
  };
  const copyOut=async()=>{
    const p=pack();if(!p)return;
    try{await navigator.clipboard.writeText(p.data);say(T('copied'))}
    catch(err){const a=el('textarea',{value:p.data});box.append(a);a.select();const ok=document.execCommand('copy');if(ok)a.remove();say(T(ok?'copied':'manual'))}
  };
  box.append(el('div',{className:'row'},ioButton('saveFile',save,'on'),ioButton('copyText',copyOut)),el('small',{textContent:T('noAudio')}));
}
function cleanSong(raw){
  if(!raw||typeof raw.text!=='string')return null;
  const base=fresh(),n=raw.notes||{},s=raw.sync||{},str=v=>String(v??'').slice(0,200),num=(v,min,max,def)=>Number.isFinite(v)?Math.min(max,Math.max(min,v)):def;
  const params=Array.isArray(n.params)?n.params.filter(Boolean).map(p=>({name:str(p.name),unit:['','ms','Hz','%','dB'].includes(p.unit)?p.unit:'',custom:!!p.custom,vals:(Array.isArray(p.vals)?p.vals:[]).filter(Boolean).map(v=>({n:Object.hasOwn(NOTES,v.n)?v.n:'',v:str(v.v)}))})):base.params;
  const notes={title:str(n.title),author:str(n.author),bpm:str(n.bpm||base.bpm),sig:/^\d{1,2}\/\d{1,2}$/.test(n.sig)?n.sig:'4/4',beat:['1','1.5','0.5'].includes(n.beat)?n.beat:'1',params};
  const key=[Math.round(num(raw.key?.[0],0,11,0)),raw.key?.[1]===1?1:0];
  const sync={times:(Array.isArray(s.times)?s.times:[]).slice(0,5000).map(v=>Number.isFinite(v)?v:null),n:num(s.n,0,5000,0),off:num(s.off,0,400,120),snap:!!s.snap,capo:Math.round(num(s.capo,0,9,0)),view:Math.round(num(s.view,0,11,0)),acc:['b','#'].includes(s.acc)?s.acc:'',met:!!s.met,vol:num(s.vol,0,100,60),nudge:num(s.nudge,-300,300,0),beat1:Number.isFinite(s.beat1)?s.beat1:null,rate:[.5,1,2,3,4,6].includes(s.rate)?s.rate:1,keys:Array.isArray(s.keys)?s.keys.slice(0,5000).filter(Array.isArray).map(k=>[String(k[0]),String(k[1])]):null};
  return {text:raw.text,notes,key,sync};
}
function importSongs(source){
  let list;
  try{const d=JSON.parse(source.trim());if(d.app!=='song-editor')throw 0;list=d.songs.map(cleanSong).filter(Boolean)}catch(err){return say(T('badData'))}
  if(!list.length)return say(T('badData'));
  snap();const print=e=>{const c=cleanSong(e);return JSON.stringify([c.text,c.notes,c.key])},have=new Set(lib.map(print)),names=new Set(lib.map(nameOf));
  const old=lib.find(e=>e.id===curId),blank=isBlank(old);let added=0,first=null;
  for(const song of list){
    const p=print(song);if(have.has(p))continue;have.add(p);
    const e={...newEntry(),...song};
    if(e.notes.title&&names.has(e.notes.title)){let i=2;while(names.has(e.notes.title+' ('+i+')'))i++;e.notes.title+=' ('+i+')'}
    names.add(nameOf(e));lib.push(e);first=first||e;added++;
  }
  if(blank&&first){lib=lib.filter(e=>e!==old);openSong(first)}
  store('songs',lib);io();renderList();say(T('imported')+added+(list.length>added?T('skipped')+(list.length-added):''));
}
function showImport(){
  io('im');const file=el('input',{type:'file',accept:'.json,.txt,application/json,text/plain',hidden:true}),area=el('textarea',{placeholder:T('pasteHere')});
  file.onchange=async()=>{const f=file.files[0];if(f)importSongs(await f.text())};
  $('ioBox').append(ioButton('back',()=>io()),el('div',{className:'row'},ioButton('pickFile',()=>file.click(),'on')),file,area,el('div',{className:'row'},ioButton('doImport',()=>importSongs(area.value))));
}
$('exBtn').onclick=showExport;$('imBtn').onclick=showImport;
$('libBtn').addEventListener('click',()=>{io();$('exBtn').textContent=T('ex');$('imBtn').textContent=T('im')});
loadAcc();renderTrans();

/* каподастр і тональність лише для перегляду: текст пісні не змінюється */
Object.assign(D,{pvKeyL:['Key','Тон'],pvCapoL:['Capo','Капо'],noCapo:['No capo','Без капо'],fret:['fret','лад'],shapesL:['shapes','форми'],orig:['original','оригінал']});
function capo(){return SY.capo||0}
function viewShift(){return SY.view||0}
function keyName(shift){const [k,m]=keyNow();return spellAcc(KEYS[m][((k+shift)%12+12)%12])+(m?'m':'')}
function shiftName(x,d,spell=d){
  const c=x.match(CHORD);d=(d%12+12)%12;if(!c||!d)return x;
  const [k,m]=keyNow(),to=((k+spell)%12+12)%12,flats=accPref?accPref==='b':[1,3,5,8,10].includes(m?(to+3)%12:to);
  const list=(flats?'C Db D Eb E F Gb G Ab A Bb B':'C C# D D# E F F# G G# A A# B').split(' ');
  const move=n=>list[(N[L.indexOf(n[0])]+(/[#♯]/.test(n)?1:n.length>1?-1:0)+d+12)%12];
  return move(c[1])+c[2]+(c[3]?'/'+move(c[3]):'');
}
function sounding(name,type){return type==='k'?shiftName(name,capo(),viewShift()):name}
function shownLine(s){return s.replace(/\[([^\]]*)\]/g,(all,x)=>'['+shiftName(x.trim(),viewShift()-capo())+']')}
function renderKeys(){
  const opt=(value,textContent)=>el('option',{value,textContent}),v=viewShift(),c=capo();
  $('pvKeyL').textContent=T('pvKeyL');$('pvCapoL').textContent=T('pvCapoL');
  $('pvView').replaceChildren(...Array.from({length:12},(_,i)=>opt(i,keyName(i)+(i?'':' ★'))));$('pvView').value=v;
  $('pvCapo').replaceChildren(...Array.from({length:10},(_,i)=>opt(i,i?i+' '+T('fret')+' · '+T('shapesL')+' '+keyName(v-i):T('noCapo'))));$('pvCapo').value=c;
  $('pvSub').textContent=keyName(v)+(c?' · '+T('pvCapoL')+' '+c:'')+' · '+S.bpm+' BPM · '+S.sig;
}
[['pvView','view'],['pvCapo','capo']].forEach(([id,field])=>$(id).onchange=()=>{
  SY[field]=+$(id).value;snap();const y=$('pvBody').scrollTop;openPreview();$('pvBody').scrollTop=y;
});

/* компактний плеєр і метроном */
D.metRate=['Click frequency','Частота кліку'];
D.metRates=[['2× more often','Normal','2× less often','3× less often','4× less often','6× less often'],['Вдвічі частіше','Звичайно','Вдвічі рідше','Утричі рідше','Учетверо рідше','У 6 разів рідше']];
Object.assign(D,{metName:['Metronome','Метроном'],metVol:['Click volume','Гучність кліку'],metNudge:['Click shift','Зсув кліку'],metHere:['Beat 1 is now','«Раз» тут'],metAuto:['Auto align','Автовирівнювання'],metBad:['marks do not fit this BPM, check the tempo','відмітки не збігаються з BPM, перевірте темп'],auPanel:['Player settings','Налаштування плеєра']});
const more=el('div',{id:'auMore'}),metBtn=el('button',{textContent:'♩'}),moreBtn=el('button',{});
const slider=(min,max)=>el('input',{type:'range',min,max}),volIn=slider(0,100),nudgeIn=slider(-300,300),volL=el('small',{}),nudgeL=el('small',{});
const rateL=el('small',{}),rateSel=el('select',{});
const hereBtn=el('button',{}),autoBtn=el('button',{}),row=(...kids)=>el('div',{className:'aRow'},...kids);
$('auInfo').parentNode.classList.add('aInfo');
more.append(row(volL,volIn),row(rateL,rateSel),row(nudgeL,nudgeIn),row(hereBtn,autoBtn,$('auRate')),$('auAdd').parentNode,$('auOpt'),$('auMark'),$('auInfo').parentNode);
rateSel.onchange=()=>{SY.rate=+rateSel.value;metReset();snap()};
$('auCtl').append(metBtn,moreBtn);$('pvAudio').prepend($('auCtl'),more);
$('auGear').addEventListener('click',()=>{const open=!$('auOpt').hidden;$('auGear').classList.toggle('on',open);if(open)$('auOpt').scrollIntoView({block:'nearest'})});
let moreOpen=false,wasRec=false,actx=null,metGain=null,metTimer=0,metNext=null,metBase=null,metData=null;
function metInfo(){
  const bpm=parseFloat(String(S.bpm).replace(',','.'));if(!(bpm>=20&&bpm<=400))return null;
  const [num,den]=S.sig.split('/').map(Number),p=60/(bpm*(+S.beat||1))*4/den,compound=den===8&&num%3===0,pulse=compound?3*p:p;
  const list=marks().filter(v=>v!=null);let x=0,y=0;
  list.forEach(v=>{const g=v/pulse*2*Math.PI;x+=Math.cos(g);y+=Math.sin(g)});
  let a=SY.beat1;
  if(a==null){const phase=Math.atan2(y,x)/(2*Math.PI)*pulse;a=list.length?phase+Math.round((list[0]-phase)/pulse)*pulse:0}
  const k=+SY.rate||1;return {step:p*k,k,num,compound,a:a+(SY.nudge||0)/1000,bad:list.length>7&&Math.hypot(x,y)/list.length<.45};
}
function metReset(){metNext=null;metBase=null;metData=null;if(metGain){metGain.disconnect();metGain=null}}
function metTick(){
  if(au.paused||!SY.met||!actx)return;
  const m=metData||(metData=metInfo());if(!m)return;
  if(!metGain){metGain=actx.createGain();metGain.connect(actx.destination)}
  metGain.gain.value=(SY.vol??60)/100;
  const r=au.playbackRate,b=actx.currentTime-au.currentTime/r;metBase=metBase==null||Math.abs(b-metBase)>.06?b:metBase*.9+b*.1;
  for(let n=metNext??Math.ceil((au.currentTime-m.a)/m.step);;n++){
    const when=metBase+(m.a+n*m.step)/r;if(when>actx.currentTime+.15)break;
    metNext=n+1;if(when<actx.currentTime-.01)continue;
    const i=((n*m.k)%m.num+m.num)%m.num,o=actx.createOscillator(),g=actx.createGain();
    o.frequency.value=i===0?1760:m.compound&&i%3===0?1320:880;
    g.gain.setValueAtTime(i===0?1:.6,when);g.gain.exponentialRampToValueAtTime(.001,when+.05);
    o.connect(g).connect(metGain);o.start(when);o.stop(when+.06);
  }
}
const wake=()=>{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume()};
au.addEventListener('play',()=>{metReset();clearInterval(metTimer);metTimer=setInterval(metTick,25)});
au.addEventListener('pause',()=>{clearInterval(metTimer);metReset()});
['seeking','ratechange'].forEach(n=>au.addEventListener(n,metReset));
const baseBar=renderBar;
renderBar=function(){
  baseBar();const has=!!au.getAttribute('src');
  if(wasRec&&!rec&&ptr>=events.length)moreOpen=false;wasRec=rec;
  $('pvAudio').classList.toggle('rec',rec);more.hidden=has&&!moreOpen&&!rec;
  rateL.textContent=T('metRate');rateSel.setAttribute('aria-label',T('metRate'));
  rateSel.replaceChildren(...[.5,1,2,3,4,6].map((v,i)=>el('option',{value:v,textContent:T('metRates')[i]})));rateSel.value=SY.rate||1;
  [rateSel.parentNode,volIn.parentNode,nudgeIn.parentNode,hereBtn.parentNode].forEach(e=>e.hidden=!has);
  metBtn.classList.toggle('on',!!SY.met);metBtn.setAttribute('aria-label',T('metName'));metBtn.setAttribute('aria-pressed',!!SY.met);
  moreBtn.textContent=moreOpen?'▾':'▴';moreBtn.setAttribute('aria-label',T('auPanel'));
  volIn.value=SY.vol??60;nudgeIn.value=SY.nudge||0;volL.textContent=T('metVol');nudgeL.textContent=T('metNudge')+' '+(SY.nudge||0)+' ms';
  hereBtn.textContent=T('metHere');autoBtn.textContent=T('metAuto');
  const m=has&&metInfo();if(m&&m.bad&&!rec)$('auInfo').textContent+=' · '+T('metBad');
};
const metChange=()=>{metData=null;metNext=null;snap();renderBar()};
metBtn.onclick=()=>{wake();SY.met=!SY.met;metReset();snap();renderBar()};
moreBtn.onclick=()=>{moreOpen=!moreOpen;renderBar()};
$('auPlay').addEventListener('click',wake);
volIn.oninput=()=>{SY.vol=+volIn.value};volIn.onchange=snap;
nudgeIn.oninput=()=>{SY.nudge=+nudgeIn.value;metData=null;nudgeL.textContent=T('metNudge')+' '+SY.nudge+' ms'};nudgeIn.onchange=metChange;
hereBtn.onclick=()=>{SY.beat1=Math.max(0,au.currentTime-SY.off/1000);SY.nudge=0;metReset();metChange()};
autoBtn.onclick=()=>{SY.beat1=null;SY.nudge=0;metReset();metChange()};
$('auPick').addEventListener('change',()=>{SY.beat1=null;SY.nudge=0;moreOpen=true;snap();renderBar()});
$('pvBtn').addEventListener('click',()=>{moreOpen=!SY.times.some(v=>v!=null);renderBar()});
