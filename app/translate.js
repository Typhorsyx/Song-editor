/* Переклад ремарок EN → UK / RU.
   Ремарка розбирається по частинах: предмет (інструменти з прикметниками) + дія + динаміка.
   Відмінки та узгодження: називний, знахідний, родовий, місцевий. Без залежностей.
   Невпізнане → null (в огляді показується оригінал). */
(function(root){
'use strict';
const LANG={uk:0,ru:1};
const CS={nom:0,acc:1,gen:2,loc:3};

/* ---------- іменники: [ключі] , рід(uk/ru) , 4 форми uk , 4 форми ru; «=» — як називний ---------- */
const NOUN={};
function N(keys,g,uk,ru){
  const gs=g.split('/'),forms=s=>{const a=s.split('|');return a.map(f=>f==='='?a[0]:f)};
  const e={g:[gs[0],gs[1]||gs[0]],f:[forms(uk),forms(ru)]};
  keys.split(',').forEach(k=>NOUN[k]=e);
}
N('pad','m','пед|=|педа|педі','пэд|=|пэда|пэде');
N('pads','p','педи|=|педів|педах','пэды|=|пэдов|пэдах');
N('synth,synthesizer','m','синтезатор|=|синтезатора|синтезаторі','синтезатор|=|синтезатора|синтезаторе');
N('synth bass','m','синт-бас|=|синт-баса|синт-басі','синт-бас|=|синт-баса|синт-басе');
N('bass','m','бас|=|баса|басі','бас|=|баса|басе');
N('bass guitar','f','бас-гітара|бас-гітару|бас-гітари|бас-гітарі','бас-гитара|бас-гитару|бас-гитары|бас-гитаре');
N('drums,drum kit','p','барабани|=|барабанів|барабанах','барабаны|=|барабанов|барабанах');
N('drum loop','f','барабанна петля|барабанну петлю|барабанної петлі|барабанній петлі','барабанная петля|барабанную петлю|барабанной петли|барабанной петле');
N('loop','m','луп|=|лупа|лупі','луп|=|лупа|лупе');
N('groove','m','грув|=|грува|груві','грув|=|грува|груве');
N('tom groove','m','грув на томах|=|грува на томах|груві на томах','грув на томах|=|грува на томах|груве на томах');
N('toms,tom toms','p','томи|=|томів|томах','томы|=|томов|томах');
N('electric guitar,electric,e guitar','f','електрогітара|електрогітару|електрогітари|електрогітарі','электрогитара|электрогитару|электрогитары|электрогитаре');
N('electric guitars','p','електрогітари|=|електрогітар|електрогітарах','электрогитары|=|электрогитар|электрогитарах');
N('acoustic guitar,acoustic','f','акустична гітара|акустичну гітару|акустичної гітари|акустичній гітарі','акустическая гитара|акустическую гитару|акустической гитары|акустической гитаре');
N('acoustic guitars','p','акустичні гітари|=|акустичних гітар|акустичних гітарах','акустические гитары|=|акустических гитар|акустических гитарах');
N('guitar','f','гітара|гітару|гітари|гітарі','гитара|гитару|гитары|гитаре');
N('guitars','p','гітари|=|гітар|гітарах','гитары|=|гитар|гитарах');
N('lead guitar','f','соло-гітара|соло-гітару|соло-гітари|соло-гітарі','соло-гитара|соло-гитару|соло-гитары|соло-гитаре');
N('rhythm guitar','f','ритм-гітара|ритм-гітару|ритм-гітари|ритм-гітарі','ритм-гитара|ритм-гитару|ритм-гитары|ритм-гитаре');
N('piano','n','фортепіано|=|=|=','фортепиано|=|=|=');
N('keys,keyboard,keyboards','p','клавіші|=|клавіш|клавішах','клавиши|=|клавиш|клавишах');
N('piano/keys','p','фортепіано/клавіші|=|=|=','фортепиано/клавиши|=|=|=');
N('strings','p','струнні|=|струнних|струнних','струнные|=|струнных|струнных');
N('vocals,vocal,vox','m','вокал|=|вокалу|вокалі','вокал|=|вокала|вокале');
N('backing vocals,bgv,bgvs','m','бек-вокал|=|бек-вокалу|бек-вокалі','бэк-вокал|=|бэк-вокала|бэк-вокале');
N('choir','m','хор|=|хору|хорі','хор|=|хора|хоре');
N('organ','m','орган|=|органа|органі','орган|=|органа|органе');
N('percussion','f','перкусія|перкусію|перкусії|перкусії','перкуссия|перкуссию|перкуссии|перкуссии');
N('kick,kick drum,bass drum','f','бочка|бочку|бочки|бочці','бочка|бочку|бочки|бочке');
N('snare,snare drum','m','малий барабан|=|малого барабана|малому барабані','малый барабан|=|малого барабана|малом барабане');
N('cymbals','p','тарілки|=|тарілок|тарілках','тарелки|=|тарелок|тарелках');
N('hi hat,hihat','m','хай-хет|=|хай-хета|хай-хеті','хай-хэт|=|хай-хэта|хай-хэте');
N('ride','m','райд|=|райда|райді','райд|=|райда|райде');
N('shaker','m','шейкер|=|шейкера|шейкері','шейкер|=|шейкера|шейкере');
N('tambourine','m','тамбурин|=|тамбурина|тамбурині','тамбурин|=|тамбурина|тамбурине');
N('cajon','m','кахон|=|кахона|кахоні','кахон|=|кахона|кахоне');
N('claps','p','оплески|=|оплесків|оплесках','хлопки|=|хлопков|хлопках');
N('click','m','клік|=|кліка|кліку','клик|=|клика|клике');
N('violin','f','скрипка|скрипку|скрипки|скрипці','скрипка|скрипку|скрипки|скрипке');
N('cello','f','віолончель|віолончель|віолончелі|віолончелі','виолончель|виолончель|виолончели|виолончели');
N('flute','f','флейта|флейту|флейти|флейті','флейта|флейту|флейты|флейте');
N('trumpet','f','труба|трубу|труби|трубі','труба|трубу|трубы|трубе');
N('sax,saxophone','m','саксофон|=|саксофона|саксофоні','саксофон|=|саксофона|саксофоне');
N('brass,horns','p','духові|=|духових|духових','духовые|=|духовых|духовых');
N('full band,whole band,entire band','m/f','весь гурт|=|всього гурту|всьому гурті','вся группа|всю группу|всей группы|всей группе');
N('band','m/f','гурт|=|гурту|гурті','группа|группу|группы|группе');
N('everyone,everybody,all','p','усі|усіх|усіх|усіх','все|всех|всех|всех');
N('swells','p','наростання|=|наростань|наростаннях','нарастания|=|нарастаний|нарастаниях');
N('layers','p','шари|=|шарів|шарах','слои|=|слоёв|слоях');
N('more layers','p','більше шарів|=|більшої кількості шарів|більшій кількості шарів','больше слоёв|=|большего количества слоёв|большем количестве слоёв');
N('energy','f','енергія|енергію|енергії|енергії','энергия|энергию|энергии|энергии');
N('dynamics','f','динаміка|динаміку|динаміки|динаміці','динамика|динамику|динамики|динамике');
N('intensity','f','інтенсивність|інтенсивність|інтенсивності|інтенсивності','интенсивность|интенсивность|интенсивности|интенсивности');
N('instrument','m','інструмент|=|інструмента|інструменті','инструмент|=|инструмента|инструменте');

/* ---------- прикметники: основи uk/ru (твердий тип), «дуже …» — префікс ---------- */
const ADJ={};
function A(key,uk,ru,oj){
  const sp=s=>{const i=s.lastIndexOf(' ');return i<0?['',s]:[s.slice(0,i+1),s.slice(i+1)]};
  ADJ[key]=[sp(uk),sp(ru)];ADJ[key].oj=!!oj;
}
A('soft','м’як','мягк');A('light','легк','лёгк');A('muted','приглушен','приглушённ');
A('big','потужн','мощн');A('huge','дуже потужн','очень мощн');A('heavy','важк','тяжёл');
A('ambient','атмосферн','атмосферн');A('driving','напорист','напорист');A('simple','прост','прост',true);
A('full','повн','полн');A('quiet','тих','тих');A('steady','рівн','ровн');A('gentle','ніжн','нежн');
A('sparse','розріджен','разрежённ');A('low','низьк','низк');A('high','висок','высок');
A('warm','тепл','тёпл');A('bright','яскрав','ярк');A('dark','темн','тёмн');A('clean','чист','чист');
A('rhythmic','ритмічн','ритмичн');A('slow','повільн','медленн');A('fast','швидк','быстр');
A('open','відкрит','открыт');A('loud','гучн','громк');A('epic','епічн','эпичн');
function adjForm(a,l,g,cs){
  const [pre,stem]=a[l];let e;
  if(l===0)e={m:['ий','ий','ого','ому'],f:['а','у','ої','ій'],n:['е','е','ого','ому'],p:['і','і','их','их']}[g][cs];
  else{
    const hush=/[гкхжшчщ]$/.test(stem),m0=a.oj?'ой':hush?'ий':'ый',p0=hush?'ие':'ые',p2=hush?'их':'ых';
    e={m:[m0,m0,'ого','ом'],f:['ая','ую','ой','ой'],n:['ое','ое','ого','ом'],p:[p0,p0,p2,p2]}[g][cs];
  }
  return pre+stem+e;
}

/* ---------- секції пісні: [uk наз, uk род, uk знах, ru наз, ru род, ru знах] ---------- */
const SECT={
  intro:['вступ','вступу','вступ','вступление','вступления','вступление'],
  verse:['куплет','куплету','куплет','куплет','куплета','куплет'],
  prechorus:['пре-приспів','пре-приспіву','пре-приспів','пре-припев','пре-припева','пре-припев'],
  chorus:['приспів','приспіву','приспів','припев','припева','припев'],
  refrain:['рефрен','рефрену','рефрен','рефрен','рефрена','рефрен'],
  bridge:['бридж','бриджу','бридж','бридж','бриджа','бридж'],
  interlude:['програш','програшу','програш','проигрыш','проигрыша','проигрыш'],
  instrumental:['інструментал','інструменталу','інструментал','инструментал','инструментала','инструментал'],
  turnaround:['турнараунд','турнараунду','турнараунд','турнараунд','турнараунда','турнараунд'],
  breakdown:['брейкдаун','брейкдауну','брейкдаун','брейкдаун','брейкдауна','брейкдаун'],
  vamp:['вамп','вампу','вамп','вамп','вампа','вамп'],
  tag:['тег','тегу','тег','тэг','тэга','тэг'],
  outro:['аутро','аутро','аутро','аутро','аутро','аутро'],
  ending:['закінчення','закінчення','закінчення','окончание','окончания','окончание'],
  solo:['соло','соло','соло','соло','соло','соло'],
  section:['секція','секції','секцію','секция','секции','секцию']
};
SECT['pre chorus']=SECT.prechorus;
function parseSec(s,l){
  const m=s.replace(/-/g,' ').match(/^(the )?([a-z ]+?)(?: (\d+))?$/);if(!m)return null;
  const e=SECT[m[2]];if(!e)return null;const n=m[3]?' '+m[3]:'';
  return {nom:e[l*3]+n,gen:e[l*3+1]+n,acc:e[l*3+2]+n};
}

/* ---------- такти ---------- */
function barWord(n,l){
  if(n==='n')return l?'тактов':'тактів';
  n=+n;const a=n%10,b=n%100;
  if(l===0)return a===1&&b!==11?'такт':a>=2&&a<=4&&(b<12||b>14)?'такти':'тактів';
  return a===1&&b!==11?'такт':a>=2&&a<=4&&(b<12||b>14)?'такта':'тактов';
}
const BARBASE={vamp:['вамп','вамп'],interlude:['програш','проигрыш'],breakdown:['брейкдаун','брейкдаун'],intro:['вступ','вступление'],outro:['аутро','аутро'],turnaround:['турнараунд','турнараунд'],solo:['соло','соло'],tag:['тег','тэг'],pause:['пауза','пауза'],hold:['тримаємо','держим'],instrumental:['інструментал','инструментал'],ending:['закінчення','окончание'],groove:['грув','грув'],build:['наростання','нарастание'],dropdown:['стихаємо','затихаем'],'drop down':['стихаємо','затихаем']};

/* ---------- готові фрази (нижній регістр; першу літеру піднімає translate) ---------- */
const FIXED={};
function F(keys,uk,ru){keys.split('|').forEach(k=>FIXED[k]=[uk,ru])}
/* динаміка */
F('softly|quietly','тихо','тихо');
F('gently','м’яко','мягко');
F('bigger|big','потужніше','мощнее');
F('a little bigger|a bit bigger|slightly bigger','трохи потужніше','чуть мощнее');
F('a little more|a bit more','трохи більше','чуть больше');
F('louder','гучніше','громче');
F('softer|quieter','тихіше','тише');
F('building anticipation','наростає очікування','нарастает ожидание');
F('increase dynamics','посилюємо динаміку','усиливаем динамику');
F('increase dynamics slightly','трохи посилюємо динаміку','слегка усиливаем динамику');
F('decrease dynamics|reduce dynamics|lower dynamics|dynamics down|bring down dynamics','знижуємо динаміку','снижаем динамику');
F('gradually grow dynamics|gradually increase dynamics','поступово нарощуємо динаміку','постепенно наращиваем динамику');
F('medium dynamics','середня динаміка','средняя динамика');
F('build|build up','наростання','нарастание');
F('start building','починаємо нарощувати','начинаем наращивать');
F('keep building|continue building','продовжуємо нарощувати','продолжаем наращивать');
F('continue increasing intensity','продовжуємо підвищувати інтенсивність','продолжаем повышать интенсивность');
F('still soft','ще тихо','ещё тихо');
F('lots of energy','багато енергії','много энергии');
/* структура */
F('dropdown|drop down|drop-down|drop','стихаємо','затихаем');
F('breakdown','стихаємо (брейкдаун)','затихаем (брейкдаун)');
F('breakdown on last chord','стихаємо на останньому акорді','затихаем на последнем аккорде');
F('vamp','вамп','вамп');F('interlude','програш','проигрыш');
F('hold','тримаємо','держим');F('stop','стоп','стоп');F('hard stop','різкий стоп','резкий стоп');
F('pause','пауза','пауза');F('repeat','повтор','повтор');
F('a cappella|acapella|a capella','акапела','акапелла');
F('key change','зміна тональності','смена тональности');
F('slow down','сповільнюємо','замедляем');F('speed up','пришвидшуємо','ускоряем');
F('big ending','великий фінал','большой финал');F('fade out','затухання','затухание');
F('last time','останній раз','последний раз');F('last time only','лише останній раз','только последний раз');
/* грув */
F('four on the floor','«чотири на підлогу» (бочка на кожну долю)','«четыре на пол» (бочка на каждую долю)');
F('full band groove','грув усім гуртом','грув всей группой');

/* ---------- дієслова ---------- */
const VERBS=[
  ['in|enters?|joins?|comes? in',['заходить','заходять'],['заходит','заходят']],
  ['out|drops? out|leaves?',['виходить','виходять'],['уходит','уходят']],
  ['plays? (?:the )?(?:line|part)',['грає партію','грають партію'],['играет партию','играют партию']],
  ['plays? (?:the )?melody',['грає мелодію','грають мелодію'],['играет мелодию','играют мелодию']],
  ['builds?',['наростає','наростають'],['нарастает','нарастают']],
  ['stays?|remains?',['залишається','залишаються'],['остаётся','остаются']],
  ['continues?',['продовжує','продовжують'],['продолжает','продолжают']],
  ['stops?|cuts? off',['замовкає','замовкають'],['замолкает','замолкают']],
  ['holds?|sustains?',['тримає','тримають'],['держит','держат']]
].map(([src,uk,ru])=>({re:src,v:[uk,ru]}));
const ADV={softly:['тихо','тихо'],quietly:['тихо','тихо'],gently:['м’яко','мягко'],lightly:['легко','легко'],slowly:['повільно','медленно'],gradually:['поступово','постепенно'],big:['потужно','мощно'],loud:['гучно','громко']};
const ADVRE=Object.keys(ADV).join('|');
const IMPS=[
  ['add|bring in',['додаємо','добавляем']],
  ['remove|take out|take off',['прибираємо','убираем']],
  ['mute',['приглушуємо','приглушаем']],
  ['hold',['тримаємо','держим']],
  ['keep',['залишаємо','оставляем']],
  ['double',['дублюємо','дублируем']]
];

/* ---------- розбір іменних груп та списків ---------- */
function parseNP(s){
  const tk=s.replace(/-/g,' ').split(/\s+/).filter(Boolean);if(tk[0]==='the')tk.shift();if(!tk.length)return null;
  if(tk.length>1&&tk[tk.length-1]==='swells'){ /* «Electric Guitar swells» = наростання + родовий */
    const inner=parseList(tk.slice(0,-1).join(' '));
    if(inner){const f=l=>{const g=listForm(inner,l,2),w=l?['нарастания','нарастаний','нарастаниях']:['наростання','наростань','наростаннях'];return [w[0]+' '+g,w[0]+' '+g,w[1]+' '+g,w[2]+' '+g]};
      return {noun:{g:['p','p'],f:[f(0),f(1)]},mods:[]}}
  }
  for(let i=0;i<tk.length;i++){
    const noun=NOUN[tk.slice(i).join(' ')];
    if(noun){const mods=tk.slice(0,i);return mods.every(w=>ADJ[w])?{noun,mods:mods.map(w=>ADJ[w])}:null}
  }
  return null;
}
const isAdjOnly=s=>{const tk=s.split(/\s+/).filter(Boolean);return tk.length>0&&tk.every(w=>ADJ[w])};
function parseList(s){
  const raw=s.split(/(\s*,\s*|\s*&\s*|\s*\+\s*|\s+and\s+|\s+\/\s+)/),segs=[],seps=[];
  for(let i=0;i<raw.length;i+=2){segs.push(raw[i]);if(i+1<raw.length)seps.push(raw[i+1].trim()||' ')}
  for(let i=0;i<segs.length-1;){ /* «light, ambient layers»: прикметники через кому приклеюємо до наступного */
    if(isAdjOnly(segs[i])&&seps[i]===','){segs[i+1]=segs[i]+' '+segs[i+1];segs.splice(i,1);seps.splice(i,1)}else i++;
  }
  const items=[],kinds=[];
  segs.forEach((g,i)=>{
    const sep=i?seps[i-1]:'';let np=parseNP(g);
    if(np){items.push(np);kinds.push(sep==='/'?'/':sep?'&':'')}
    else if(g.includes('/')){
      const sub=g.split('/').map(parseNP);
      if(sub.every(Boolean))sub.forEach((n,j)=>{items.push(n);kinds.push(j?'/':sep==='/'?'/':sep?'&':'')});else items.push(null);
    }else items.push(null);
  });
  return items.length&&items.every(Boolean)?{items,kinds}:null;
}
function npForm(np,l,cs){
  const g=np.noun.g[l];return np.mods.map(a=>adjForm(a,l,g,cs)).concat(np.noun.f[l][cs]).join(' ');
}
function listForm(L,l,cs){
  const and=l?' и ':' і ';let out='';
  L.items.forEach((np,i)=>{
    if(i)out+=L.kinds[i]==='/'?' / ':i===L.items.length-1?and:', ';
    out+=npForm(np,l,cs);
  });
  return out;
}
const isPlural=(L,l)=>L.items.length>1||L.items[0].noun.g[l]==='p';
const list=(s,l)=>parseList(s,l);

function beatText(t,l){
  const m=t.match(/^beat (\d)$/);if(m)return (l?'долю ':'долю ')+m[1];
  if(t==='downbeat'||t==='the downbeat')return l?'сильную долю':'сильну долю';
  return t;
}

/* ---------- одна клауза ---------- */
function clause(x,c){
  const l=c.l;let m;
  if(c.user){const u=c.user(x);if(u)return u}
  if(FIXED[x])return FIXED[x][l];
  /* N bar X / X for N bars */
  if((m=x.match(/^(\d+|n)[ -]bars?(?: of)? (.+)$/))||((m=x.match(/^(.+?) (?:for |x ?)?(\d+|n) bars?$/))&&(m=[m[0],m[2],m[1]]))){
    const b=BARBASE[m[2]];if(b)return b[l]+' '+(l?'на ':'на ')+(m[1]==='n'?'N':m[1])+' '+barWord(m[1],l);
  }
  /* breakdown on last N bars */
  if((m=x.match(/^(?:breakdown|drop ?down|drop|down) on (?:the )?last (\d+|n) bars?$/))){
    const n=m[1]==='n'?'N':m[1];
    if(m[1]==='1')return l?'затихаем в последнем такте':'стихаємо в останньому такті';
    return (l?'затихаем в последних ':'стихаємо в останніх ')+n+(l?' тактах':' тактах');
  }
  /* steady build on X */
  if((m=x.match(/^(?:(\w+) )?build(?: up)? on (.+)$/))){
    const a=m[1]?ADJ[m[1]]:null;
    if(!m[1]||a){const L=list(m[2],l);if(L)return (a?adjForm(a,l,'n',0)+' ':'')+(l?'нарастание на ':'наростання на ')+listForm(L,l,CS.loc)}
  }
  /* build to / swell into <секція> */
  if((m=x.match(/^(build|swell)(?: up)? (?:to|into|towards?) (.+)$/))){
    const s=parseSec(m[2],l);
    if(s)return m[1]==='build'?(l?'нарастание до ':'наростання до ')+s.gen:(l?'нарастание в ':'наростання у ')+s.acc;
  }
  /* breakdown to X */
  if((m=x.match(/^(?:breakdown|drop ?down|drop|down) to (.+)$/))){
    const L=list(m[1],l);if(L)return (l?'затихаем до ':'стихаємо до ')+listForm(L,l,CS.gen);
  }
  /* more / less X */
  if((m=x.match(/^add more (.+)$/))){const L=list(m[1],l);if(L)return (l?'добавляем больше ':'додаємо більше ')+listForm(L,l,CS.gen)}
  if((m=x.match(/^(more|less) (.+)$/))){const L=list(m[2],l);if(L)return (m[1]==='more'?(l?'больше ':'більше '):(l?'меньше ':'менше '))+listForm(L,l,CS.gen)}
  /* add / remove / hold … X */
  for(const [re,vb] of IMPS)if((m=x.match(new RegExp('^(?:'+re+') (.+)$')))){
    const L=list(m[1],l);if(L)return vb[l]+' '+listForm(L,l,CS.acc);
  }
  if((m=x.match(/^no (.+)$/))){const L=list(m[1],l);if(L)return (l?'без ':'без ')+listForm(L,l,CS.gen)}
  if((m=x.match(/^(.+) only$/))||(m=x.match(/^only (.+)$/))){const L=list(m[1],l);if(L)return (l?'только ':'тільки ')+listForm(L,l,CS.nom)}
  if((m=x.match(/^(.+) swells$/))){const L=list(m[1],l);if(L)return (l?'нарастания ':'наростання ')+listForm(L,l,CS.gen)}
  if((m=x.match(/^(.+) hits$/))){const L=list(m[1],l);if(L)return (l?'удары ':'удари ')+listForm(L,l,CS.gen)}
  if((m=x.match(/^chord lands on (.+)$/)))return (l?'аккорд приходится на ':'акорд припадає на ')+beatText(m[1],l);
  if((m=x.match(/^(.+) on (1\/4|1\/8|1\/16) notes$/))){
    const L=list(m[1],l);if(L)return listForm(L,l,CS.nom)+(l?' на ':' на ')+({'1/4':['чвертях','четвертях'],'1/8':['восьмих','восьмых'],'1/16':['шістнадцятих','шестнадцатых']})[m[2]][l];
  }
  /* S + дієслово [+ прислівник] */
  for(const vb of VERBS)if((m=x.match(new RegExp('^(.+?) ('+vb.re+')(?: ('+ADVRE+'))?$')))){
    const L=list(m[1],l);if(!L)continue;
    return listForm(L,l,CS.nom)+' '+vb.v[l][isPlural(L,l)?1:0]+(m[3]?' '+ADV[m[3]][l]:'');
  }
  /* просто іменна група / список */
  const L=list(x,l);if(L)return listForm(L,l,CS.nom);
  return null;
}

/* ---------- ключ: однакові ремарки мають один ключ ---------- */
function norm(s){
  return String(s).toLowerCase().replace(/[’‘`]/g,"'").replace(/[–—]/g,'-').replace(/[“”«»"]/g,'')
    .replace(/\s+/g,' ').replace(/([a-z])\s*\/\s*([a-z])/g,'$1/$2').replace(/\s*&\s*/g,' & ')
    .replace(/[.!?;:]+$/,'').trim();
}
const cap=s=>s.replace(/[a-zа-яіїєґё]/i,c=>c.toUpperCase());

function translate(src,lang,user){
  const l=LANG[lang];if(l===undefined)return null;
  const x=norm(src);if(!/[a-z]/.test(x))return null;
  const c={l,user};
  let r=null;
  if(/[,;]/.test(x)){ /* спершу кожна клауза окремо: «Full Band, soft groove» — це дві частини, а не список */
    const parts=x.split(/\s*[,;]\s*/).filter(Boolean);
    if(parts.length>1){const all=parts.map(p=>clause(p,c));if(all.every(v=>v!=null))r=all.join(', ')}
  }
  if(r==null)r=clause(x,c);
  return r==null?null:cap(r);
}
/* шаблон зі змінною — для підпису в списку ремарок */
function tpl(src,lang,user){
  return translate(String(src).replace('{inst}','instrument').replace('{sec}','section').replace('{n}','n').replace('{text}','…'),lang,user);
}

const api={translate,tpl,norm};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.RemTr=api;
})(typeof window!=='undefined'?window:globalThis);
