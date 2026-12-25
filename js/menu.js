// Main menu (home, region, best times, settings with colour picker) and the search in the learn mode.
// ---- learn mode: search. Finds countries and territories, far-away parts (e.g. Hawaii, Französisch-Guayana) and capitals;
// picking a hit flies there, rings it and opens the info card. Case, accents and ä/ae spellings do not matter.
const sIn=$('sIn'),sRes=$('sres');let sIdx=null,sHits=[],sAt=0;
const PLAIN={'ß':'ss','ı':'i','ł':'l','ø':'o','đ':'d','ð':'d','æ':'ae','œ':'oe','þ':'th','ə':'e','ɔ':'o'}; // letters normalize() does not take apart
const sNorm=s=>s.toLowerCase().replace(/[ßıłøđðæœþəɔ]/g,m=>PLAIN[m]).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const sNormAe=s=>sNorm(s.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue'));
const tKey=s=>sNorm(s).replace(/ /g,''); // spaces, hyphens and apostrophes do not matter either: "cote divoire", "Äquatorial Guinea"
const softKey=s=>s.toLowerCase().normalize('NFC').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[’‘´`ʻʼ]/g,"'").replace(/\s+/g,' ').trim(); // same spelling, only typed on another keyboard
const contOf=k=>CONT.find(r=>r.k===k)?.n||'';
function buildIdx(){sIdx=[];const add=(n,sub,c,o,w,alts=[])=>sIdx.push({n,sub,c,o,w,k:[n,...alts].flatMap(x=>[sNorm(x),sNormAe(x)])}); // alts = the name in the other languages, so all can be searched
  for(const id of setFor('world','learn')){const c=byId[id];add(c.n,c.st||contOf(c.r),c,null,0,namesOf(c));
    for(const o of c.o)add(o.n,pieceSt(o,c),c,o,1,allNames('part',o.k,o.k));
    // "Sucre (La Paz)" → both; "keine (unbewohnt)" / "Brades (Plymouth verlassen)" → only real place names
    const cap=capOf(id);if(!cap||INFO[id].cap.startsWith('keine'))continue;const m=cap.match(/^(.*?)\s*(?:\((.*)\))?$/),names=[m[1]];if(m[2]&&!/(^|\s)\p{Ll}/u.test(m[2]))names.push(m[2]);
    // the names in the other languages and in the country's own count for the first one
    const more=[...allNames('cap',id,INFO[id].cap).map(x=>x.replace(/\s*\(.*/,'')),...INFO[id].capNat||[]];
    names.forEach((n,i)=>{if(n)add(n,tx('capOf',{n:c.n}),c,null,2,i?[]:more)})}}
function srchFind(q){q=sNorm(q);if(!q)return[];if(!sIdx)buildIdx();const out=[],seen=new Set(),qk=q.replace(/ /g,'');
  for(const e of sIdx){let s=9;for(const k of e.k){const kk=k.replace(/ /g,'');if(kk===qk)s=Math.min(s,0);else if(kk.startsWith(qk))s=Math.min(s,1);else if((' '+k).includes(' '+q))s=Math.min(s,2);else if(k.includes(q))s=Math.min(s,3)}
    if(s<9)out.push([s*3+e.w,e])}
  out.sort((a,b)=>a[0]-b[0]||a[1].n.localeCompare(b[1].n,lang));
  return out.map(x=>x[1]).filter(e=>{const key=e.n+'|'+e.c.id;if(seen.has(key))return false;seen.add(key);return true}).slice(0,8)}
function srchRender(){sRes.innerHTML='';const q=sIn.value.trim();sHits=srchFind(q);sAt=0;
  if(!q){sRes.hidden=true;return}
  if(!sHits.length){const li=document.createElement('li');li.className='none';li.textContent=tx('search.none');sRes.appendChild(li)}
  sHits.forEach((e,i)=>{const li=document.createElement('li');li.setAttribute('role','option');li.setAttribute('aria-selected',i===sAt);
    const im=document.createElement('img');im.src=flagSrc(e.c.id);im.alt='';const b=document.createElement('b');b.textContent=e.n;const s=document.createElement('span');s.textContent=e.sub;
    li.append(im,b,s);li.onpointerdown=ev=>ev.preventDefault(); // keep focus in the field until the click
    li.onclick=()=>srchGo(e);li.onpointermove=()=>srchMark(i);sRes.appendChild(li)});
  sRes.hidden=false}
function srchMark(i){sAt=i;[...sRes.children].forEach((li,j)=>li.setAttribute('aria-selected',j===i));sRes.children[i]?.scrollIntoView({block:'nearest'})}
function srchClear(){sIn.value='';sRes.hidden=true;sHits=[]}
function srchGo(e){if(G.mode!=='learn')return;const c=e.c,o=e.o,r=o?o.r:c.r;sfx('soft');
  // the hit lies outside the highlighted continent: light up the whole world so it is not greyed out
  if(G.region!=='world'&&r!==G.region){G.region='world';savePref();renderLg();$('plabel').textContent=learnLabel();setCenter('world')}
  showInfo(c);sel=c;hover=null;
  zoomTo(c,o,[40,22]); // a little more surroundings than the double click, for orientation
  pulse={c:o?{c:o.c}:c,s:performance.now(),end:performance.now()+3600,col:col.hi,sel:1};
  srchClear();sIn.blur();dirty=true}
sIn.addEventListener('input',srchRender);sIn.addEventListener('focus',()=>{if(sIn.value.trim())srchRender()});
sIn.addEventListener('blur',()=>{sRes.hidden=true});
sIn.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(sHits.length)srchMark((sAt+(e.key==='ArrowDown'?1:-1)+sHits.length)%sHits.length)}
  else if(e.key==='Enter'){e.preventDefault();if(sHits[sAt])srchGo(sHits[sAt])}
  // Esc: first empty the field, then leave it – never straight back to the menu
  else if(e.key==='Escape'){e.stopPropagation();if(sIn.value)srchClear();else sIn.blur()}});

// ---- main menu: home (mode cards) → region → start; plus best times, settings and about (sources, privacy)
function showView(v,anim_=true){if(v==='home'){net.invite=false;if(net.tr)mpReset()} // back to the main menu while still connecting: give up
  mv=v;if(v==='lobby')net.fitR=null;for(const s of document.querySelectorAll('#menu .view'))s.hidden=s.dataset.v!==v;
  // head with title, best times, settings, language and the tabs Allein spielen | Gegeneinander: only on those two views
  $('mHead').hidden=v!=='home'&&v!=='mp';$('bSolo').setAttribute('aria-pressed',v==='home');$('bMp').setAttribute('aria-pressed',v==='mp');
  $('menu').scrollTop=0;
  renderView();
  if(v==='home'){G.set=setFor('world','name');fitRegion('world',anim_)}
  else if(v==='region')fitRegion(G.region,anim_);
  dirty=true}
function renderView(){const v=mv; // draws the visible menu view and the labels of the prompt (again after a language change)
  if(G.mode!=='pause'){$('plabel').textContent=v==='region'?tx('reg.pick'):tx('menu.title');$('target').textContent=v==='region'?regName()+proTag():'World Map Guesser';
  $('prog').style.width='0';$('sub').textContent=tx('ready');$('time').textContent='0:00.0'} // settings from the pause menu: they stay those of the round
  if(v==='home')renderHome();else if(v==='region')renderRegions();else if(v==='scores')renderScores();else if(v==='mp')renderMp();else if(v==='lobby')renderLobby();else if(v==='settings')renderSettings()} // about: only fixed texts
for(const b of document.querySelectorAll('#menu [data-back]'))b.onclick=menuBack;
function menuBack(){if(pauseSet())pauseSettings(false);else showView('home')}
// a click on the free space beside the menu (or Esc on the home view) closes it and lets you roam the map (learn mode);
// the selected game mode stays, and the Menü button brings the menu back. Press and release must both be on the backdrop,
// so a drag that starts inside the sheet does not close it.
function freeRoam(){if(G.mode!=='menu'||net.on)return;sfx('tap');startLearn()}
function onBeside(m,f){let down=false;m.addEventListener('pointerdown',e=>{down=e.target===m});m.addEventListener('click',e=>{if(down&&e.target===m)f();down=false})}
onBeside($('menu'),freeRoam);
// a question before something is lost (#drop): texts k.h, k.p, k.yes, k.no (v = placeholders), yes = go(). Esc, back or a click beside it = no,
// then the focus goes back to the button it came from
let askGo=null,askFrom=null;
function ask(k,go,from,v){askGo=go;askFrom=from;for(const[id,s]of[['dropH','h'],['dropP','p'],['bDropYes','yes'],['bDropNo','no']])$(id).textContent=tx(k+'.'+s,v);
  $('drop').hidden=false;$('bDropNo').focus()}
function askOff(){$('drop').hidden=true;askFrom?.focus()}
$('bDropNo').onclick=askOff;$('bDropYes').onclick=()=>{$('drop').hidden=true;askGo()};onBeside($('drop'),askOff);
// the bin beside "Runde fortsetzen": the held round is gone (no result, no best time; save() deletes it)
function dropHeld(){net.held=false;save();renderView()}
$('bHeldX').onclick=()=>ask('held.end',dropHeld,$('bHeldX'));
$('bScores').onclick=()=>showView('scores');$('bSolo').onclick=()=>showView('home');$('bMp').onclick=()=>showView('mp');$('bSettings').onclick=()=>showView('settings');$('bAbout').onclick=()=>showView('about');

// the modes in their groups (MODES[].g): find on the map (big cards), recognize and name, puzzle (one wide card); learn (no clock) as a banner below
const MGROUPS=['map','id','puzzle'];
function renderHome(){const db=store.get(),box=$('mcards'),d=heldRun();box.innerHTML='';
  $('held').hidden=!d;if(d){const gm=runGm(d);$('bHeld').children[2].textContent=`${regName(d.region,d.custom||[])} · ${modeOf(gm).n}${proTag(gm,d.pro===true)} · ${progressText(gm,d.idx|0,d.order.length)} · ${fmt((+d.el||0)+(d.pen|0)*1000)}`}
  const card=m=>{const b=document.createElement('button');b.className='mcard'+(m.k===G.gm?' last':'');b.dataset.k=m.k;b.style.setProperty('--c',m.c);
    b.innerHTML=`<span class="ic">${icon(m)}</span><b></b><span></span><small class="num"></small>`;
    b.children[1].textContent=m.n;b.children[2].textContent=m.s;
    const regs=regionsFor(m.k).filter(r=>r.k!=='custom'),times=regs.filter(r=>db[scoreKey(m.k,r.k)]?.length);
    const here=regs.find(r=>r.k===G.region),best=here&&db[scoreKey(m.k,here.k)]?.[0];
    let meta=best?`${here.n}: ${fmt(best.t)}`:times.length?tp('best',times.length,{n:times.length}):tx('best.none');
    if(proOn(m.k))meta+=' · '+tx('pro.on'); // the times shown are those of the pro list
    b.children[3].textContent=meta;b.onclick=()=>{G.gm=m.k;savePref();showView('region')};return b};
  for(const g of MGROUPS){const sec=document.createElement('div'),h=document.createElement('h3'),grid=document.createElement('div');sec.className='mgroup';
    h.textContent=tx('menu.g.'+g);grid.className='mgrid g-'+g;for(const m of MODES.filter(m=>m.g===g))grid.appendChild(card(m));sec.append(h,grid);box.appendChild(sec)}
  const l=modeOf('learn'),b=document.createElement('button');b.className='mlearn'+(G.gm==='learn'?' last':'');b.dataset.k='learn';b.style.setProperty('--c',l.c);
  b.innerHTML=`<span class="ic">${icon(l)}</span><b></b><span></span><i aria-hidden="true">→</i>`;b.children[1].textContent=l.n;b.children[2].textContent=l.s;
  b.onclick=()=>{G.gm='learn';savePref();startGame()};box.appendChild(b)}

// a switch: one button per item [value, label], on = the chosen value, pick(value) on a click, off = only to look at
function segBtns(box,items,on,pick,off=false){box.innerHTML='';
  for(const[v,n]of items){const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-pressed',on===v);b.disabled=off;b.onclick=()=>pick(v);box.appendChild(b)}}
const proItems=()=>[[false,tx('pro.off')],[true,tx('pro.on')]],onOff=()=>[[true,tx('set.on')],[false,tx('set.off')]];
// Normal | Profi switch (region view and best times): sets G.pro and draws the view again via done()
function proSeg(box,done){segBtns(box,proItems(),G.pro,v=>{if(G.pro===v)return;G.pro=v;savePref();done()})}
function renderScores(){const db=store.get(),t=$('sTable'),ms=MODES.filter(m=>m.k!=='learn');t.innerHTML='';proSeg($('scPro'),renderScores);
  const hr=t.insertRow();hr.appendChild(document.createElement('th'));
  for(const m of ms){const th=document.createElement('th');th.textContent=m.n;hr.appendChild(th)}
  for(const r of REG){const tr=t.insertRow(),th=document.createElement('th');th.scope='row';th.textContent=r.n;tr.appendChild(th);
    for(const m of ms){const b=document.createElement('button'),ok=regionsFor(m.k).some(x=>x.k===r.k),best=db[scoreKey(m.k,r.k)]?.[0];
      b.textContent=!ok?'–':best?fmt(best.t):'–';if(!best)b.className='none';b.disabled=!ok;
      b.title=ok?tx('scores.play',{m:m.n,r:r.n}):tx('scores.na',{m:m.n,r:r.n});
      b.onclick=()=>{G.gm=m.k;G.region=r.k;savePref();showView('region')};tr.insertCell().appendChild(b)}}}

let resetT=0;
const rgbHex=c=>{const m=c.match(/\d+(\.\d+)?/g);return m&&m.length>=3?'#'+m.slice(0,3).map(v=>Math.round(+v).toString(16).padStart(2,'0')).join(''):'#000000'};
let pk='sea',hsv={h:0,s:0,v:0}; // picker: which colour is edited, its current value
// the picker only changes the palette while it is on screen: only then has renderSettings filled hsv with the shown colour.
// Before that hsv is black, and a stray input event on the hidden slider (e.g. a browser restoring form fields) would turn the water black
const pickOn=()=>$('sv').getClientRects().length>0;
const palNow=()=>pal||{sea:rgbHex(col.sea),land:rgbHex(col.land),edge:rgbHex(col.edge)};
const palIs=c=>!!pal&&PKEYS.every(k=>pal[k].toLowerCase()===c[k]);
function renderSettings(){
  {const b=document.querySelector('[data-v=settings] [data-back]'),k=pauseSet()?'pause.back':'menu.back';b.dataset.i18nAria=k;b.setAttribute('aria-label',tx(k))}
  segBtns($('theme'),['system','light','dark'].map(k=>[k,tx('set.'+k)]),theme,k=>{theme=k;applyTheme();readColors();savePref();renderSettings()});
  segBtns($('projSeg'),PROJS.map(k=>[k,tx('proj.'+k)]),pj,k=>{pin=shot=null;setProj(k);savePref();renderSettings()});
  const pb=$('pals');pb.innerHTML='';
  const own=pal&&!PALS.some(p=>p.c&&palIs(p.c))?[{n:tx('pal.own'),c:pal,own:true}]:[];
  for(const p of[...PALS,...own]){const b=document.createElement('button');b.setAttribute('aria-pressed',p.own||(p.c?palIs(p.c):!pal));
    const sw=p.c||{sea:'var(--sea0)',land:'var(--land0)',edge:'var(--edge0)'}; // design defaults, untouched by an own palette
    b.innerHTML=`<i>${PKEYS.map(k=>`<s style="background:${sw[k]}"></s>`).join('')}</i><span></span>`;b.lastChild.textContent=p.n;
    if(!p.own)b.onclick=()=>{pal=p.c?{...p.c}:null;applyPal();readColors();savePref();renderSettings()};pb.appendChild(b)}
  const pn=palNow(),tb=$('pTab');tb.innerHTML='';
  for(const[k,n]of[['sea',tx('set.water')],['land',tx('set.land')],['edge',tx('set.edge')]]){const b=document.createElement('button');b.setAttribute('aria-pressed',pk===k);
    b.innerHTML=`<i style="background:${pn[k]}"></i><span></span>`;b.lastChild.textContent=n;b.onclick=()=>{pk=k;renderSettings()};tb.appendChild(b)}
  hsv=toHsv(pn[pk]);drawPick();
  segBtns($('snd'),onOff(),sound,v=>{sound=v;savePref();renderSettings();sfx('ok')});
  const vi=$('vol');vi.value=vol;vi.disabled=!sound;$('volV').textContent=vol+' %';
  segBtns($('cfm'),[[false,tx('set.click1')],[true,tx('set.click2')]],cfmOn,v=>{cfmOn=v;disarm();savePref();setBody();renderSettings();sfx('tap')});
  const r=$('bReset');clearTimeout(resetT);r.classList.remove('armed');r.textContent=tx('set.reset')}
// volume: live while dragging (with a click as preview), saved on release
let volT=0;
$('vol').oninput=e=>{setVol(+e.target.value);$('volV').textContent=vol+' %';const now=performance.now();if(now-volT>90){volT=now;sfx('tap')}};
$('vol').onchange=()=>{savePref();sfx('ok')};
// colour picker: tab chooses water / land / borders; square = saturation (x) and brightness (y), slider = hue.
// hsv is kept separately, so the hue survives when the colour is pure black, white or grey
function drawPick(){const sv=$('sv');sv.style.setProperty('--h',hsv.h);$('hue').style.setProperty('--h',hsv.h);$('hue').value=Math.round(hsv.h);
  const t=sv.firstChild,c=toHex(hsv);t.style.left=hsv.s*100+'%';t.style.top=(1-hsv.v)*100+'%';t.style.background=c;$('hexSw').style.background=c;
  const hx=$('hex');if(document.activeElement!==hx){hx.value=c.toUpperCase();hx.classList.remove('bad')}}
function pickSet(){if(!pickOn())return;const c=toHex(hsv);pal={...palNow(),[pk]:c};applyPal();readColors();drawPick();
  const dot=$('pTab').querySelector('[aria-pressed=true] i');if(dot)dot.style.background=c}
function pickDone(){if(!pickOn())return;savePref();const h=hsv;renderSettings();hsv=h;drawPick()} // keep the exact hsv (hex round trip would lose the hue)
{const sv=$('sv');let drag=false;
  const at=e=>{const r=sv.getBoundingClientRect();hsv={...hsv,s:Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),v:1-Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))};pickSet()};
  sv.onpointerdown=e=>{drag=true;sv.setPointerCapture(e.pointerId);at(e)};
  sv.onpointermove=e=>{if(drag)at(e)};
  sv.onpointerup=sv.onpointercancel=()=>{if(drag){drag=false;pickDone()}}}
$('hue').oninput=e=>{hsv={...hsv,h:+e.target.value};pickSet()};
$('hue').onchange=pickDone;
// hex code: type or paste (with or without #, also 3 digits), Enter/leaving the field saves; Kopieren puts it on the clipboard
const hexIn=v=>{v=v.trim().replace(/^#/,'');if(/^[0-9a-f]{3}$/i.test(v))v=v.replace(/./g,'$&$&');return/^[0-9a-f]{6}$/i.test(v)?'#'+v.toLowerCase():null};
$('hex').oninput=e=>{const c=hexIn(e.target.value);e.target.classList.toggle('bad',!c&&e.target.value.trim().length>=6);if(c){hsv=toHsv(c);pickSet()}};
$('hex').onchange=()=>{$('hex').blur();pickDone()};
$('hex').onblur=()=>drawPick();
$('hex').onkeydown=e=>{if(e.key==='Enter')$('hex').blur();e.stopPropagation()}; // no game hotkeys while typing
$('bCopy').onclick=async()=>{const c=toHex(hsv).toUpperCase();
  try{await navigator.clipboard.writeText(c)}catch(e){const h=$('hex');h.value=c;h.select();document.execCommand('copy')}
  toast(tx('copied',{c}),2200)};
$('bReset').onclick=()=>{const r=$('bReset');
  if(!r.classList.contains('armed')){r.classList.add('armed');r.textContent=tx('set.reset.armed');clearTimeout(resetT);resetT=setTimeout(renderSettings,4000);return}
  store.set({});if(G.mode==='pause')loadRef();renderSettings();toast(tx('set.reset.done'))};

function renderRegions(){const db=store.get();if(!regionsFor(G.gm).some(r=>r.k===G.region))G.region='eu';
  G.set=setFor(G.region);dirty=true;const m=modeOf(G.gm);$('rHeld').hidden=!heldRun();
  $('rTitle').textContent=m.n;$('rIcon').innerHTML=icon(m);$('rIcon').style.setProperty('--c',m.c);
  $('mdesc').textContent=modeOf(G.gm).d+(G.gm==='chain'?' '+tx('reg.pen.chain'):G.gm==='blind'?' '+tx('reg.pen.blind'):G.gm==='type'?' '+tx('reg.pen.type'):G.gm==='sil'?' '+tx('reg.pen.sil'):timed()?' '+tx('reg.pen.std'):'');
  const box=$('regions');box.innerHTML='';
  for(const r of regionsFor(G.gm)){const n=setFor(r.k,G.gm==='learn'?'name':G.gm).size,best=timed()&&r.k!=='custom'?db[scoreKey(G.gm,r.k)]?.[0]:null;const b=document.createElement('button');b.id='r-'+r.k;b.setAttribute('aria-pressed',r.k===G.region);
    const what=G.gm==='chain'?tp('chains',CHAINS,{n:CHAINS}):tp('countries',n,{n});
    b.innerHTML=`<b></b><span class="num"></span>`;b.firstChild.textContent=r.n;b.lastChild.textContent=r.k==='custom'&&!n?'':best?`${what} · ${fmt(best.t)}`:what;
    b.onclick=()=>{G.region=r.k;renderRegions();savePref();fitRegion(r.k)};box.appendChild(b)}
  const cb=$('cust');cb.hidden=G.region!=='custom';
  if(!cb.hidden){cb.innerHTML='<span></span>';cb.firstChild.textContent=tx('reg.which');const avail=CONT.filter(r=>G.gm!=='chain'||r.k!=='oc');
    if(G.gm==='chain')custom=custom.filter(k=>k!=='oc');
    for(const r of avail){const b=document.createElement('button');b.textContent=r.n;b.setAttribute('aria-pressed',custom.includes(r.k));
      b.onclick=()=>{if(custom.includes(r.k))custom=custom.filter(k=>k!==r.k);else custom=[...custom,r.k];renderRegions();savePref();fitRegion('custom')};cb.appendChild(b)}}
  // pro mode: not for the chain (no territories there)
  $('proBox').hidden=G.gm==='chain'||G.gm==='learn';proSeg($('proSeg'),renderRegions);$('proNote').textContent=tx(G.pro?'reg.pro.on':'reg.pro.off');
  $('bStart').disabled=G.gm!=='learn'&&!G.set.size;$('bStart').textContent=tx(G.gm==='learn'?'reg.explore':'reg.start');
  $('plabel').textContent=tx('reg.pick');$('target').textContent=regName()+proTag();$('prog').style.width='0';$('sub').textContent=tx('ready');$('time').textContent='0:00.0'}
$('bStart').onclick=startGame;
