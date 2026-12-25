// Rounds: start, countdown, answers in every mode (blind map, reverse, neighbour chain …), end screen, pause and resume.
// ---- game
const cur=()=>G.gm==='chain'?null:byId[G.order[G.idx]];
// who takes part in mode gm: countries always. Territories (own shape, c.par) and far-away parts (c.sub, e.g. Hawaii):
// the well-known ones (c.known, from KNOWN) always, all others only in the pro mode – in every mode where they fit:
// capitals only with an own capital, flags only with an own flag, never in the chain (it needs land borders)
const ownCap=c=>{const k=INFO[c.id]?.cap;return!!k&&!k.startsWith('keine')&&k!==c.n0}; // Hongkong / Macao: the capital would give the answer away
function inRound(c,gm,pro){if(!c.p)return false;
  if(!c.par)return gm==='name'||gm==='sil'||!!INFO[c.id];
  if(gm==='chain'||!(c.known||pro))return false;
  if(gm==='cap')return!c.sub&&ownCap(c);
  if(gm==='flag')return!c.sub&&!FLAG_SAME.includes(c.id);
  return true}
// learn mode: select c (info card, outline, pulse on its dot)
function learnSelect(c){showInfo(c);sel=c;hover=c;pulse=markerOn(c)?{c,s:performance.now(),end:Infinity,col:col.hi,sel:1}:null;dirty=true}
// learn = everything with facts (territories too)
function setFor(r,gm=G.gm,pro=G.pro){if(gm==='learn')r='world';const cs=gm==='chain'?custom.filter(k=>k!=='oc'):custom;
  const ok=c=>gm==='learn'?INFO[c.id]&&!c.sub:inRound(c,gm,pro);
  return new Set(C.filter(c=>ok(c)&&(r==='world'||(r==='custom'?cs.includes(c.r):c.r===r))).map(c=>c.id))}
function regionsFor(gm){const l=gm==='chain'?REG.filter(r=>r.k!=='oc'):REG;return gm==='learn'?l:[...l,{k:'custom',n:tx('reg.custom')}]}
function setBody(){const b=document.body.classList;b.toggle('playing',active());b.toggle('learn',G.mode==='learn');
  b.toggle('rev',G.gm==='rev'&&G.mode==='play');b.toggle('chain',G.gm==='chain'&&active());b.toggle('blind',blindOn());b.toggle('type',G.gm==='type'&&active());b.toggle('sil',G.gm==='sil'&&active());b.toggle('silOn',silVis&&G.gm==='sil'&&active());
  b.toggle('confirm',cfmOn&&G.gm!=='rev'&&G.gm!=='type'&&G.gm!=='sil');b.toggle('mp',net.on&&active());setHint()}
function hideVeils(){$('menu').hidden=true;$('end').hidden=true;$('pause').hidden=true;$('quit').hidden=true;$('drop').hidden=true}

// multiplayer: rounds start only in the room (net.js, mpStart); Nochmal / Enter on the end screen is the host's rematch
function startGame(){if(net.on){if(G.mode==='end')mpStart();return}
  if(G.gm==='learn')return startLearn();
  if(!setFor(G.region).size)return;
  G.set=setFor(G.region);let order;
  if(G.gm==='chain')order=makeChains(G.set);
  else{order=shuffle([...G.set]);if(order.length>1&&order[0]===lastFirst){const j=1+Math.floor(Math.random()*(order.length-1));[order[0],order[j]]=[order[j],order[0]]}lastFirst=order[0]}
  beginRound(order)}
// a round with this order of targets (G.set, G.gm, G.region are set): reset, countdown, then the first target
function beginRound(order){G.order=order;G.path=G.gm==='chain'&&order.length?[order[0].s]:[];
  Object.assign(G,{idx:0,st:{},tries:0,err:0,pen:0,el:0,opts:[],wrong:[],km:{},sp:[],needCd:false,t0:performance.now(),mode:'play'});clearTimeout(settleT);lock=false;silVis=false;pin=shot=null;typeReset();loadRef();
  hideVeils();setBody();flash={};pulse=null;disarm();infoOff();fitRegion(G.region);preFlags();
  // 3-2-1 first; the target stays hidden and the clock starts afterwards
  $('plabel').textContent=tx('cd.soon');$('target').textContent='…';$('prog').style.width='0';
  countdown(()=>{G.t0=performance.now();showTarget();save()})}
function stopCd(){clearTimeout(cdT);cd=false;$('cd').hidden=true}
function countdown(done){stopCd();let n=3;cd=lock=true;const el=$('cd');
  const step=()=>{if(n>0){sfx('count');el.textContent=n--;el.hidden=false;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');cdT=setTimeout(step,750)}
    else{el.hidden=true;cd=lock=false;sfx('go');done()}};step()}
function renderLg(){const b=$('lgR');b.innerHTML='<span></span>';b.firstChild.textContent=tx('lg.hl');
  for(const r of REG){const x=document.createElement('button');x.textContent=r.n;x.setAttribute('aria-pressed',r.k===G.region);if(r.k==='world')x.title=tx('lg.world.t');
    x.onclick=()=>{G.region=r.k;savePref();renderLg();$('plabel').textContent=learnLabel();fitRegion(r.k);dirty=true};b.appendChild(x)}}
function startLearn(){G.region='world';renderLg();G.mode='learn';G.set=setFor(G.region,'learn');G.st={};G.path=[];hideVeils();setBody();flash={};pulse=null;infoOff();
  fitRegion(G.region);$('plabel').textContent=learnLabel();$('target').textContent=tx('learn.click');$('prog').style.width='0';srchClear();save()}


// flags of the current and the next targets are loaded ahead (online each one takes a moment, and the clock runs): as target or for the info card.
// Only these few are held, older ones are released. Not in the type mode and the chain: the next country is not known there
const PRE_N=5;let preF=[];
function preFlags(){const ids=G.gm==='type'||G.gm==='chain'?[]:G.order.slice(G.idx,G.idx+PRE_N).filter(id=>INFO[id]);
  preF=ids.map(id=>preF.find(p=>p.id===id)||{id,im:Object.assign(new Image(),{src:flagSrc(id)})})}
function setTarget(){const t=$('target'),c=cur();
  if(G.gm==='chain'){const k=G.order[G.idx];$('plabel').textContent=tx('tg.chain',{n:byId[k.s].n});t.textContent=byId[k.t].n}
  else if(G.gm==='flag'){$('plabel').textContent=tx('tg.flag');t.innerHTML='';const im=document.createElement('img');im.className='flag';im.src=flagSrc(c.id);im.alt=tx('flag.alt');t.appendChild(im)}
  else if(G.gm==='cap'){$('plabel').textContent=tx('tg.cap');t.textContent=capOf(c.id)}
  else if(G.gm==='rev')$('plabel').textContent=tx('tg.rev'),t.textContent=tx('tg.rev.n',{i:G.idx+1,n:G.order.length});
  else if(G.gm==='blind'){$('plabel').textContent=tx('tg.blind');t.textContent=c?c.n:''}
  else if(G.gm==='type'){$('plabel').textContent=tx('tg.type',{i:G.idx,n:G.order.length});t.textContent=''}
  else if(G.gm==='sil'){$('plabel').textContent=tx('tg.sil');t.textContent='';silDraw();silRender(false)}
  else{const R=regionBox(G.region),out=c&&(c.c[0]<R[0]||c.c[0]>R[2]||c.c[1]<R[1]||c.c[1]>R[3]);
    // e.g. Hawaii in Oceania: the map is not wrapped, so it lies at the other edge
    $('plabel').textContent=tx(out?'tg.find.out':'tg.find');t.textContent=c?c.n:''}}
function showTarget(){preFlags();const t=$('target');t.classList.remove('pop');if(G.gm==='sil'){silSet(true);infoOff()}setTarget();if(G.gm==='rev'){makeOpts();focusTarget()}if(G.gm==='type'||G.gm==='sil')typeFocus();
  void t.offsetWidth;t.classList.add('pop');hud();dirty=true}
function elapsed(){return G.mode==='play'?performance.now()-G.t0:G.el}
function hud(){const n=G.order.length;if(G.mode==='play'||G.mode==='pause')split();$('prog').style.width=(n?G.idx/n*100:0)+'%';
  $('sub').textContent=G.gm==='chain'?tx('hud.chain',{i:Math.min(G.idx+1,n),n,s:stepsTx(Math.max(0,G.path.length-1))}):tx('hud.std',{i:G.idx,n,e:errs(G.err)})}
// ---- splits (like a speedrun): the gap to the best time of this region and mode runs along in the clock
// G.sp = total time (clock + penalties, ms) at which each target was done; the best record keeps its splits (rec.sp), the round compares to them.
// Best times from before the splits have none: then the pace of the best time stands in (even steps, shown with ~)
let ref=null; // {sp: splits of the best time, est: they are estimated}
// a new split in the running round (not when a saved one is restored) also pops up its gap at the last click (popDelta);
// not the last one: the end screen comes up there and shows that gap itself
function split(){if(!G.sp)return;const t=Math.round(elapsed()+G.pen*1000),n0=G.sp.length;while(G.sp.length<G.idx)G.sp.push(t);
  if(ref&&G.sp.length>n0&&G.mode==='play'){const i=G.sp.length-1,r=refAt(i);if(r!=null)popDelta(G.sp[i]-r)}}
// split i of the reference; multiplayer: an opponent who has not got there yet stands at their time now (the gap grows)
const refAt=i=>ref.sp[i]??(ref.live?ref.live():null);
function loadRef(){ref=null;const el=$('delta');el.hidden=true;el.dataset.i18nTitle=net.on?'mp.delta.t':'delta.t';el.title=tx(el.dataset.i18nTitle);
  // multiplayer: the gap to the opponent (net.js keeps ref.sp up to date with their splits)
  if(net.on){ref={sp:mpOpp()?.prog?.sp||[],est:false,mp:true,live:()=>{const o=mpOpp();return o&&mpSt(o)==='play'&&o.prog?mpNow(o):null}};el.hidden=false;el.textContent='–';el.className='num';return}
  if(G.region==='custom'||G.gm==='learn'||!G.sp)return;
  const n=G.order.length,b=(store.get()[scoreKey(G.gm,G.region)]||[])[0];if(!b||b.n!==n)return;
  const ok=Array.isArray(b.sp)&&b.sp.length===n&&b.sp.every((v,i)=>Number.isFinite(v)&&(!i||v>=b.sp[i-1]));
  ref={sp:ok?b.sp:Array.from({length:n},(_,i)=>Math.round(b.t*(i+1)/n)),est:!ok};
  el.hidden=false;el.textContent='–';el.className='num'}
// gap to the best run in ms (+ = behind), null = nothing to say yet. As long as the next split of the best run has not passed, the gap of the last
// split stands; once the clock runs past it, the gap grows with the clock
function splitDelta(){if(!ref)return null;const i=G.idx,t=elapsed()+G.pen*1000;
  if(i<ref.sp.length&&t>ref.sp[i])return t-ref.sp[i];
  if(i>0&&G.sp&&G.sp[i-1]!=null){const r=refAt(i-1);return r==null?null:G.sp[i-1]-r}return null}
// gap as text and class: "+3,2 s" late (red), "−1,1 s" early (green), "±0,0 s"; ~ = estimated splits (tilde = false: not marked); a minute or more as 1:05.3
function fmtDelta(d,tilde=true){const r=Math.round(Math.abs(d)/100)/10;
  return[(tilde&&ref.est?'~':'')+(r===0?'±':d>0?'+':'−')+(r>=60?fmt(r*1000):nf(r,1)+' s'),r===0?'':d>0?'late':'early']}
function showDelta(){if(!ref)return;const d=cd?null:splitDelta(),el=$('delta'),[s,k]=d==null?['–','']:fmtDelta(d);
  if(s!==el.textContent){el.textContent=s;el.className='num '+k}}
// the gap of a split as a small number that floats up and fades out, beside the point of the last click (popAt), so it is seen right away.
// popAt: the pointer (any pointerdown); keys set it themselves: the answer button (reverse), the pin (blind map, Enter), the input (type mode)
let popAt=null;document.addEventListener('pointerdown',e=>{popAt=[e.clientX,e.clientY]},true);
function popDelta(d){if(!popAt)return;const[s,k]=fmtDelta(d,false),el=document.createElement('div');el.className='dpop num '+k;el.textContent=s; // read at a glance: no ~ (the clock has it)
  el.style.left=Math.min(popAt[0]+14,innerWidth-90)+'px';el.style.top=popAt[1]+16+'px'; // right below the cursor: the name tip sits above it
  el.addEventListener('animationend',()=>el.remove());document.body.appendChild(el)}
function penalty(s,label){G.pen+=s;const p=$('pen');p.textContent='+'+s+' s'+(label?' '+label:'');p.classList.remove("fly");void p.offsetWidth;p.classList.add("fly")}

function click(x,y){
  if(G.mode==='learn'){const c=pick(x,y);if(!c){infoOff();return}sfx('soft');if(INFO[c.id])learnSelect(c);else tipC(x,y,'',c,'',1100);return}
  if(G.mode==='play'&&(G.gm==='type'||G.gm==='sil')){typeFocus();return} // the map only shows what was found; answers are typed
  if(G.mode!=='play'||lock||G.gm==='rev')return;
  if(G.gm==='chain')return chainClick(x,y);
  if(G.gm==='blind')return blindClick(x,y);
  const c=pick(x,y);if(!c){disarm();return}
  if(!G.set.has(c.id)){disarm();sfx('soft');tipC(x,y,'tip.out',c,'',1100);return}
  if(G.st[c.id]){disarm();sfx('soft');tipC(x,y,'tip.done',c,'ok',900);return}
  if(armed(c))return;
  const t=cur();
  if(c===t){G.st[c.id]='ok';sfx('ok');tipC(x,y,'',c,'ok',700);showInfo(c);next()}
  else{G.err++;G.tries++;penalty(PEN);flash[c.id]={c:col.bad,t:performance.now()+650};tipC(x,y,'tip.is',c,'bad',1300);
    if(G.tries>=MAXTRY)reveal(tx('toast.here',{n:t.n}));else{sfx('bad');hud()}}
  dirty=true;save()}
function reveal(msg){const t=cur();G.st[t.id]='miss';sfx('miss');pulse={c:t,s:performance.now(),end:performance.now()+2200};toast(msg);showInfo(t);
  const x=t.c[0]*view.k+view.x,y=t.c[1]*view.k+view.y;if(x<40||x>cw-40||y<110||y>ch-60){const k=view.k;tween({k,x:cw/2-t.c[0]*k,y:ch/2-t.c[1]*k})}next()}
function next(){disarm();pin=null;G.idx++;G.tries=0;G.opts=[];G.wrong=[];if(G.idx>=G.order.length)finish();else showTarget()}

// ---- blind map: no borders, drop a pin where the country is; penalty by the distance to it
// with confirm clicks: the 1st click drops the pin, a click on the pin (tip or head) answers, a click elsewhere moves it
function blindClick(x,y){const mx=(x-view.x)/view.k,my=(y-view.y)/view.k;
  if(cfmOn&&pin){const r=matchMedia('(pointer:coarse)').matches?32:24,px=pin[0]*view.k+view.x,py=pin[1]*view.k+view.y;
    if(Math.hypot(x-px,y-py)<=r||Math.hypot(x-px,y-py+19)<=r)return blindGuess()}
  pin=[mx,my];moved=true;if(cfmOn){sfx('soft');return}blindGuess()}
function blindGuess(){if(!pin||G.mode!=='play'||lock||G.gm!=='blind')return;const t=cur(),[mx,my]=pin;let d=0,q=null;
  // unproj works relative to the current central meridian, the shapes (t.G) relative to 11°
  // a far-away part (Hawaii …) has its lon/lat rings on its source piece
  if(!hit.isPointInPath(t.P,mx,my)){const sh=(lon0-LON0)*DEG,[l0,p0]=unproj(mx,my),n=nearestGeo((t.sub?t.src:t).G,wrapPi(l0+sh),p0),f=PJ[pj](wrapPi(n.l-sh),n.p);d=n.d;q=[PS*f[0]+PX,-PS*f[1]+PY];
    if(Math.abs(q[0]-mx)>M.W/2)q=null} // the nearest point lies across the map edge (date line): no line
  const ok=d<=BTOL,sx=mx*view.k+view.x,sy=my*view.k+view.y;popAt=[sx,sy];G.km[t.id]=Math.round(d);G.st[t.id]=ok?'ok':'miss'; // popAt: the pin, also when Enter confirms it
  if(ok){sfx('ok');tipFor(sx,sy-28,t.n,'ok',1100)}
  else{G.err++;penalty(Math.min(BMAX,Math.ceil(d/BKM)));sfx('bad');tipFor(sx,sy-28,tx('tip.km',{n:t.n,d:nf(Math.round(d))}),'bad',1800)}
  shot={p:pin,q:ok?null:q,d,ok,t:performance.now()};showInfo(t);
  // the nearest point is off screen: zoom out / pan (never in) so that it and the pin are both visible
  if(shot.q){const qx=q[0]*view.k+view.x,qy=q[1]*view.k+view.y;
    if(qx<20||qx>cw-20||qy<80||qy>ch-140){const w=Math.abs(q[0]-mx)*1.4+20/view.k,h=Math.abs(q[1]-my)*1.4+20/view.k,cx=(q[0]+mx)/2,cy=(q[1]+my)/2;
      const k=Math.max(fitK*.9,Math.min(view.k,cw/w,(ch-260)/h));tween({k,x:cw/2-cx*k,y:(ch-60)/2-cy*k})}}
  next();dirty=true;save()}

// ---- reverse mode: a country lights up, pick its name out of four
function focusTarget(){const t=cur(),R=regionBox(G.region),tb=t.sp?t.sp.main:t.b,cx=(tb[0]+tb[2])/2,cy=(tb[1]+tb[3])/2; // scattered (Kiribati …): its main island group
  // show the country with some surroundings, so it can be recognised by its neighbours
  const w=Math.max((tb[2]-tb[0])*2.6,(R[2]-R[0])*.35),h=Math.max((tb[3]-tb[1])*2.6,(R[3]-R[1])*.35);
  fitBox([cx-w/2,cy-h/2,cx+w/2,cy+h/2],.12);pulse={c:t,s:performance.now(),end:Infinity,col:col.hi}}
function makeOpts(){const t=cur(),rnd=net.on?mulberry32((net.seed^Math.imul(G.idx+1,0x9E3779B1))>>>0):Math.random; // multiplayer: the same answers for everyone
  if(!(G.opts.length===4&&G.opts.includes(t.id))){
    // wrong answers: preferably neighbours, otherwise the closest countries (so it is not too easy);
    // measured on the globe, not in map pixels: players in a room may have different projections
    const nb=shuffle((INFO[t.id]?.nb||[]).filter(id=>byId[id]?.p),rnd).slice(0,2);
    const near=C.filter(c=>inRound(c,'rev',G.pro)&&c!==t&&!nb.includes(c.id)).map(c=>[havKm(...t.mid,...c.mid),c.id]).sort((a,b)=>a[0]-b[0]).slice(0,6).map(x=>x[1]);
    const pool=[...nb];for(const id of shuffle(near,rnd))if(pool.length<3)pool.push(id);
    G.opts=shuffle([t.id,...pool],rnd);G.wrong=[]}
  renderAns()}
function renderAns(){const a=$('ans');a.innerHTML='';
  G.opts.forEach((id,i)=>{const b=document.createElement('button');b.innerHTML='<kbd></kbd><span></span>';b.firstChild.textContent=i+1;b.lastChild.textContent=byId[id].n;
    if(G.wrong.includes(id)){b.className='bad';b.disabled=true}b.onclick=()=>answer(i);a.appendChild(b)})}
function answer(i){if(G.mode!=='play'||G.gm!=='rev'||lock)return;const id=G.opts[i],t=cur();if(!id||G.wrong.includes(id))return;const btns=$('ans').children;
  {const r=btns[i].getBoundingClientRect();popAt=[r.left+r.width/2,r.top-24]} // also for keys 1–4: above the button
  if(id===t.id){G.st[t.id]='ok';sfx('ok');btns[i].className='ok';showInfo(t);settle(650)}
  else{G.err++;G.tries++;G.wrong.push(id);penalty(PEN);btns[i].className='bad';btns[i].disabled=true;
    if(G.tries>=REVTRY){G.st[t.id]='miss';sfx('miss');btns[G.opts.indexOf(t.id)].className='ok';toast(tx('toast.was',{n:t.n}));showInfo(t);settle(1300)}else{sfx('bad');hud()}}
  dirty=true;save()}
let settleT=0;
function settle(ms){lock=true;clearTimeout(settleT);settleT=setTimeout(()=>{lock=false;if(G.mode!=='play')return;next();save()},ms)}

// ---- silhouette: only the outline of a country (silGeom in geo.js), without its place on the map; the name is typed like in the type mode
// (typeIdx: every language and alias). Every wrong country name costs PEN seconds and uncovers the next clue; G.tries = clues shown (saved
// with the round). After the facts comes the name itself, letter by letter, so every country gets solved in the end. Typos (no country at all)
// cost nothing. "Hinweis" buys the next clue for PEN seconds. After the answer the outline goes away and the map flies to the country.
let silVis=false; // the outline card is up (off while the answer is shown on the map, and in the countdown)
function silSet(v){silVis=v;document.body.classList.toggle('silOn',v&&G.gm==='sil'&&active())}
// clues of c in their order; each is a list of [label, text] or [label, null, image]. Missing facts are left out (Hawaii … have no INFO entry).
// Continent and size come first. Then the graded clues, ordered by how many countries of the round share them (n; many = weak = earlier):
// "Lettisch" or "Ringgit" give the country away like its capital, "Englisch" or "Euro" hardly. Same n: the order of SIL_RANK
// (languages last: their names often say the country). Capital and flag always come last, then the letters of the name.
const SIL_RANK=['pos','par','nb','cur','lang'];
const silSame=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x)),silHas=(a,b)=>b.every(x=>a.includes(x));
function silFacts(c){const i=c.sub?null:INFO[c.id],L=[],G2=[];
  // countries of the round with an INFO entry that pass f (the target itself counts too)
  const n=f=>{let k=0;for(const id of G.set){const j=INFO[id];if(j&&f(j))k++}return k};
  if(G.region==='world'||G.region==='custom'&&custom.length>1)L.push([[tx('sil.cont'),contN(c.r)]]);
  if(i){const sz=[];if(i.area)sz.push([tx('info.area'),fmtArea(i.area)]);if(i.pop)sz.push([tx('info.pop'),fmtPop(i.pop)]);if(sz.length)L.push(sz);
    const nb=i.nb||[],pos=j=>!(j.nb||[]).length?'island':j.ll?'land':'coast';
    G2.push({k:'pos',p:[[tx('sil.pos'),tx('sil.pos.'+pos(i))]],n:n(j=>pos(j)===pos(i))});
    if(nb.length){const ns=nb.map(id=>byId[id]?.n).filter(Boolean);if(ns.length)G2.push({k:'nb',p:[[tx('sil.nb'),ns.join(', ')]],n:n(j=>silSame(j.nb||[],nb))})}
    if(i.cur.length)G2.push({k:'cur',p:[[tx('info.cur'),cursOf(i).join(', ')]],n:n(j=>silHas(j.cur,i.cur))});
    if(i.lang.length)G2.push({k:'lang',p:[[tx(i.lang.length>1?'info.langN':'info.lang1'),langsOf(i).join(', ')]],n:n(j=>silHas(j.lang,i.lang))})}
  if(c.par)G2.push({k:'par',p:[[tx('sil.par'),c.par.n]],n:[...G.set].filter(id=>byId[id].par===c.par).length}); // far-away parts (Hawaii) have no INFO: counted here too
  G2.sort((a,b)=>b.n-a.n||SIL_RANK.indexOf(a.k)-SIL_RANK.indexOf(b.k));for(const g of G2)L.push(g.p);
  if(i&&ownCap(c))L.push([[tx('info.cap'),capOf(c.id)]]);
  if(!c.sub&&!FLAG_SAME.includes(c.id))L.push([[tx('sil.flag'),null,flagSrc(c.id)]]);
  return L}
const silLetterN=c=>(c.n.match(/[\p{L}\p{N}]/gu)||[]).length;
// the name with the first k letters shown: "Fr_______"; spaces, hyphens and dots show from the start
function silLetters(c,k){let j=0;return[...c.n].map(ch=>/[\p{L}\p{N}]/u.test(ch)?(j++<k?ch:'_'):ch===' '?'  ':ch).join('')}
const silTotal=c=>silFacts(c).length+silLetterN(c);
// clue list under the outline; fresh = a clue was just added (it lights up)
function silRender(fresh){const c=cur(),ol=$('silClues');if(!c)return;const F=silFacts(c),k=Math.min(G.tries,F.length+silLetterN(c));ol.innerHTML='';
  const add=(pairs,last)=>{const li=document.createElement('li');if(fresh&&last)li.className='new';
    for(const[a,b,img]of pairs){const s=document.createElement('span');s.className='pair';const lb=document.createElement('b');lb.textContent=a;s.appendChild(lb);
      if(img){const im=document.createElement('img');im.src=img;im.alt=tx('flag.alt');s.appendChild(im)}else{const v=document.createElement('span');v.textContent=b;s.appendChild(v)}
      li.appendChild(s)}ol.appendChild(li);return li};
  F.slice(0,k).forEach((p,i)=>add(p,i===k-1));
  if(k>F.length){const li=add([[tx('sil.name'),silLetters(c,k-F.length)]],true);li.lastChild.lastChild.className='letters'}
  ol.scrollTop=ol.scrollHeight;$('bHint').disabled=k>=F.length+silLetterN(c)}
// the outline, fitted into its canvas, plus a scale bar of a round length (1, 2 or 5 × 10ⁿ km) about a quarter of the width
function silDraw(){const c=cur(),el=$('silCv');if(!c)return;const r=el.getBoundingClientRect();if(!r.width||!r.height)return;
  el.width=Math.round(r.width*dpr);el.height=Math.round(r.height*dpr);const g=el.getContext('2d'),W=r.width,H=r.height,pad=8;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
  const{r:rings,b}=silGeom(c),bw=Math.max(b[2]-b[0],1e-9),bh=Math.max(b[3]-b[1],1e-9),s=Math.min((W-2*pad)/bw,(H-2*pad)/bh),ox=W/2-(b[0]+bw/2)*s,oy=H/2+(b[1]+bh/2)*s;
  g.beginPath();for(const a of rings){for(let i=0;i<a.length;i+=2){const x=ox+a[i]*s,y=oy-a[i+1]*s;if(i)g.lineTo(x,y);else g.moveTo(x,y)}g.closePath()}
  g.fillStyle=col.ink;g.fill();g.lineJoin='round';g.lineWidth=1.2;g.strokeStyle=col.ink;g.stroke(); // the stroke keeps specks of islands visible
  const kmPx=6371/s,want=W*.25*kmPx,e=10**Math.floor(Math.log10(want)),km=[5,2,1].map(f=>f*e).find(v=>v<=want)||e;
  $('silScale').firstChild.style.width=Math.round(km/kmPx)+'px';$('silScale').lastChild.textContent=km>=1?nf(km)+' km':nf(Math.round(km*1000))+' m'}
// new size (window, keyboard, first clue beside it): draw again, the newest clue stays in sight
new ResizeObserver(()=>{if(silVis&&G.gm==='sil'){silDraw();const o=$('silClues');o.scrollTop=o.scrollHeight}}).observe($('silCv'));
// the hidden map takes no pointer: a click on the empty background must not take the focus from the input
document.addEventListener('mousedown',e=>{if(silVis&&G.gm==='sil'&&G.mode==='play'&&(e.target===document.body||e.target===document.documentElement))e.preventDefault()});
function silMore(){const c=cur();if(G.tries<silTotal(c)){G.tries++;silRender(true)}}
function silGuess(){const el=$('tIn'),q0=el.value.trim();if(G.mode!=='play'||G.gm!=='sil'||lock||!q0)return;
  popInput(el);
  const f=typeFind(q0),ids=f.ids,t=cur();
  if(f.near)typeNear(f,q0); // for every misspelled country, the right one or not: yellow must not give the answer away
  else if(ids.includes(t.id)){G.st[t.id]='ok';sfx('ok');el.value='';typeMark();typeSpelled(f,t.id,q0);silSolve(true)}
  else if(ids.length){G.err++;penalty(PEN);sfx('bad');toast(tx('sil.wrong',{n:byId[ids[0]].n}),1600);el.value='';silMore();hud()}
  else{sfx('soft');toast(tx('type.none',{q:q0}),1600);typeMark('bad');el.select()}
  dirty=true;save()}
$('bHint').onclick=()=>{if(G.mode!=='play'||G.gm!=='sil'||lock)return;const c=cur();
  if(G.tries<silTotal(c)){penalty(PEN);silMore();dirty=true;save()}typeFocus()};
// answer given or skipped: the outline goes, the map shows where the country lies (green / red), then the next one
function silSolve(ok){const t=cur(),now=performance.now();nearSeen.clear();silSet(false);showInfo(t);zoomTo(t);pulse={c:t,s:now,end:now+1800,col:ok?col.ok:col.bad};
  settle(1700);dirty=true}

// ---- neighbour chain
const nbIn=(set,id)=>(INFO[id]?.nb||[]).filter(n=>set.has(n));
function bfs(set,s){const prev={[s]:null},q=[s];for(let i=0;i<q.length;i++)for(const n of nbIn(set,q[i]))if(!(n in prev)){prev[n]=q[i];q.push(n)}return prev}
function route(set,s,t){const prev=bfs(set,s);if(!(t in prev))return[];const r=[];for(let x=t;x;x=prev[x])r.unshift(x);return r}
function makeChains(set){const nodes=[...set].filter(id=>nbIn(set,id).length),out=[],used=new Set();
  for(let n=0;out.length<CHAINS&&n<400;n++){const s=nodes[Math.floor(Math.random()*nodes.length)];if(used.has(s))continue;
    const prev=bfs(set,s),dist={};for(const id of Object.keys(prev)){let d=0;for(let x=id;prev[x];x=prev[x])d++;dist[id]=d}
    const cand=Object.keys(dist).filter(id=>dist[id]>=3&&dist[id]<=7&&!used.has(id));if(!cand.length)continue;
    const t=cand[Math.floor(Math.random()*cand.length)];out.push({s,t,o:dist[t]});used.add(s);used.add(t)}
  return out}
function chainClick(x,y){const c=pick(x,y);if(!c){disarm();return}const last=G.path[G.path.length-1];
  if(!G.set.has(c.id)){disarm();sfx('soft');tipC(x,y,'tip.out',c,'',1100);return}
  const pi=G.path.indexOf(c.id);
  // going back on the path costs nothing: no confirm click needed
  if(pi>=0){disarm();if(pi<G.path.length-1){sfx('soft');G.path=G.path.slice(0,pi+1);tipFor(x,y,tx('tip.back',{n:c.n}),'',800);hud();dirty=true;save()}return}
  if(armed(c))return;
  if(!nbIn(G.set,last).includes(c.id)){G.err++;sfx('bad');penalty(PEN);flash[c.id]={c:col.bad,t:performance.now()+650};
    tipFor(x,y,tx('tip.nonb',{a:c.n,b:byId[last].n}),'bad',1500);hud();dirty=true;save();return}
  G.path.push(c.id);tipFor(x,y,c.n,'ok',700);
  if(c.id===G.order[G.idx].t)chainDone(false);else{sfx('step',G.path.length-1);hud()}dirty=true;save()}
function undo(){if(cd||G.mode!=='play'||G.gm!=='chain'||G.path.length<2)return;sfx('soft');disarm();G.path.pop();hud();dirty=true;save()}
function chainDone(skipped){disarm();const k=G.order[G.idx],best=route(G.set,k.s,k.t),names=best.map(id=>byId[id].n).join(' → '),now=performance.now();
  const lastChain=G.idx>=G.order.length-1;
  if(skipped){G.st['#'+G.idx]='miss';if(!lastChain)sfx('miss');penalty(SKIP);for(const id of best)flash[id]={c:col.hi,t:now+2600};toast(tx('toast.skipChain',{s:SKIP,r:names}),4200)}
  else{G.st['#'+G.idx]='ok';const steps=G.path.length-1,extra=Math.max(0,steps-k.o);if(!lastChain)sfx('chain',!extra);for(const id of G.path)flash[id]={c:col.ok,t:now+1400};
    if(extra){penalty(extra*DETOUR,tx('pen.detour'));toast(tx('toast.reached',{steps,o:k.o,s:extra*DETOUR,r:names}),4200)}
    else toast(tx('toast.perfect',{steps}),2200)}
  G.idx++;G.tries=0;if(G.idx>=G.order.length){G.path=[];finish()}else{G.path=[G.order[G.idx].s];showTarget()}dirty=true}

$('bSkip').onclick=()=>{if(G.mode!=='play'||lock||G.gm==='type')return;
  if(G.gm==='chain')chainDone(true);
  else if(G.gm==='rev'){const t=cur();penalty(SKIP);G.st[t.id]='miss';sfx('miss');toast(tx('toast.skip',{n:t.n,s:SKIP}));showInfo(t);next()}
  else if(G.gm==='sil'){const t=cur();penalty(SKIP);G.st[t.id]='miss';sfx('miss');toast(tx('toast.skip',{n:t.n,s:SKIP}));$('tIn').value='';typeMark();silSolve(false)}
  else{penalty(SKIP);reveal(tx('toast.skip',{n:cur().n,s:SKIP}))}
  dirty=true;save()};
$('bUndo').onclick=undo;
for(const[b,s]of[['bSkip',SKIP],['bHint',PEN]])$(b).lastChild.textContent='+'+s+' s'; // what it costs, on the button itself
$('bGive').querySelector('b').textContent='+'+SKIP+' s';

// ---- type mode: name every country of the region from memory; Enter checks the input.
// Every name in every language counts, plus the aliases in data.alt of the language files (USA, Holland …) and the names in the country's own
// languages (INFO nat). Case, accents, ä/ae, spaces, hyphens and apostrophes do not matter (tKey in menu.js); the proper spelling is shown then.
// A typo (typeFind: near) turns the input yellow and costs nothing; the second one at the same country shows the spelling, to type it out.
let tIdx=null,giveT=0;
const namesOf=c=>[...allNames('n',c.id,c.n0),...LANG_KEYS.flatMap(l=>LANGS[l].data?.alt?.[c.id]||[]),...INFO[c.id]?.nat||[]];
// key → Map(id → [name as it is written, …]); all countries and territories with a name, so "Japan" in a Europe round can say "not in this round"
function typeIdx(){if(tIdx)return tIdx;tIdx=new Map();
  const add=(s,id)=>{for(const k of[tKey(s),tKey(sNormAe(s))]){if(!k)continue;if(!tIdx.has(k))tIdx.set(k,new Map());const m=tIdx.get(k);if(!m.has(id))m.set(id,[]);m.get(id).push(s)}};
  for(const c of C){if(c.sub){for(const n of allNames('part',c.src.k,c.src.k))add(n,c.id);continue} // far-away parts that are own targets (Hawaii …)
    if(!(c.p||INFO[c.id]))continue;for(const n of namesOf(c))add(n,c.id)}
  return tIdx}
// letters wrong, missing, too many or swapped between a and b; more than max: Infinity
function typoDist(a,b,max){if(Math.abs(a.length-b.length)>max)return Infinity;let p2,p=[...Array(b.length+1).keys()];
  for(let i=1;i<=a.length;i++){const r=[i];for(let j=1;j<=b.length;j++){r[j]=Math.min(p[j]+1,r[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])r[j]=Math.min(r[j],p2[j-2]+1)}
    p2=p;p=r}
  return p[b.length]<=max?p[b.length]:Infinity}
const typoMax=n=>n<4?0:n<8?1:n<12?2:3; // typos allowed in a name of n letters
// what was typed → {ids, names: Map(id → spellings), near: true if only similar}; ids is empty if it is no country at all
function typeFind(q0){const ix=typeIdx(),q=tKey(q0),hit=ix.get(q)||ix.get(tKey(q0.replace(/^\s*the\s+/i,'')));if(hit)return{ids:[...hit.keys()],names:hit};
  let best=Infinity,names=new Map();
  for(const[k,m]of ix){const d=typoDist(q,k,Math.min(best,typoMax(Math.min(k.length,q.length))));if(d===Infinity)continue;
    if(d<best){best=d;names=new Map()}
    for(const[id,n]of m)if(!names.has(id)||n.includes(byId[id].n))names.set(id,n)}
  return{ids:[...names.keys()],names,near:names.size>0}}
// colour of the input: 'bad' (red, shakes), 'near' (yellow) or none
function typeMark(k){const el=$('tIn');el.classList.remove('bad','near');if(k){void el.offsetWidth;el.classList.add(k)}}
const spellOf=(f,id)=>{const n=f.names.get(id);return n.includes(byId[id].n)?byId[id].n:n[0]}; // the one of the chosen language first
const nearSeen=new Map(); // country id → {q: last typo, shown: its spelling was shown}
function typeNear(f,q0){const el=$('tIn'),id=f.ids.length===1?f.ids[0]:null,q=tKey(q0),s=nearSeen.get(id),show=!!s&&(s.shown||s.q!==q);
  if(id)nearSeen.set(id,{q,shown:show});
  sfx('soft');toast(show?tx('type.spell',{n:spellOf(f,id)}):tx('type.near'),show?4000:2600);typeMark('near');el.setSelectionRange(el.value.length,el.value.length)}
// right, but written differently (not just case, ä/ae, ß/ss or another apostrophe): show how it is spelled. The gap of the split moves out of its way:
// above it, on phones below
function typeSpelled(f,id,q0){const soft=s=>softKey(s).replace(/^the /,''),q=soft(q0);if(f.names.get(id).some(n=>soft(n)===q))return;
  toast(tx('type.spelled',{n:spellOf(f,id)}),2400);const r=toastEl.getBoundingClientRect();if(!topIn())popAt[1]=r.top-42;else if(!topWide())popAt[1]=r.bottom+8}
const typeFocus=()=>{if(G.mode==='play'&&(G.gm==='type'||G.gm==='sil')&&!cd)$('tIn').focus({preventScroll:true})};
// place of the split gap: above the input, on phones below it (there it stands at the top)
function popInput(el){const r=el.getBoundingClientRect();popAt=[r.left+r.width/2-40,topIn()?r.bottom+8:r.top-34]}
function typeReset(){tIdx=null;$('tIn').value='';typeMark();nearSeen.clear();giveReset()}
function typeGuess(){const el=$('tIn'),q0=el.value.trim();if(G.mode!=='play'||G.gm!=='type'||lock||!q0)return;
  popInput(el);
  const f=typeFind(q0),ids=f.ids;
  const open=ids.filter(id=>G.set.has(id)&&!G.st[id]),done=ids.filter(id=>G.set.has(id)&&G.st[id]);
  if(f.near&&open.length)typeNear(f,q0);
  else if(open.length===1){const c=byId[open[0]],now=performance.now();G.st[c.id]='ok';G.idx++;sfx('ok');el.value='';typeMark();typeSpelled(f,c.id,q0);
    showInfo(c);pulse={c,s:now,end:now+1600,col:col.ok};
    const x=c.c[0]*view.k+view.x,y=c.c[1]*view.k+view.y;if(x>20&&x<cw-20&&y>(topIn()?$('prompt').getBoundingClientRect().bottom+40:60)&&y<ch-140-kbH)tipFor(x,y,c.n,'ok',1100);
    if(G.idx>=G.order.length)finish();else{setTarget();hud()}}
  else if(open.length>1){sfx('soft');toast(tx('type.ambig'),1600)}
  else if(done.length){sfx('soft');toast(tx('type.dup',{n:byId[done[0]].n}),1400);typeMark();if(f.near)el.select();else el.value=''}
  else{G.err++;sfx('bad');toast(ids.length?tx('type.out',{n:byId[ids[0]].n}):tx('type.none',{q:q0}),1600);
    typeMark('bad');el.select();hud()}
  dirty=true;save()}
$('tIn').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(G.gm==='sil')silGuess();else typeGuess()}});
$('tIn').addEventListener('input',()=>typeMark());
// clicks on the map keep the focus in the input (a mousedown on the canvas would take it away)
cv.addEventListener('mousedown',e=>{if(G.mode==='play'&&(G.gm==='type'||G.gm==='sil'))e.preventDefault()});
// the same for the buttons: the keyboard of a phone would close and open again
for(const b of['bSkip','bHint','bGive'])$(b).addEventListener('mousedown',e=>{if(typing()&&document.activeElement===$('tIn'))e.preventDefault()});
// giving up: first click asks, a second one within 3 s ends the round; every missing country costs SKIP seconds
function giveReset(){clearTimeout(giveT);const b=$('bGive');b.classList.remove('armed');b.firstChild.textContent=tx('btn.giveup')}
$('bGive').onclick=()=>{if(G.mode!=='play'||G.gm!=='type'||lock)return;const b=$('bGive');
  if(!b.classList.contains('armed')){b.classList.add('armed');b.firstChild.textContent=tx('btn.giveup.armed');clearTimeout(giveT);giveT=setTimeout(giveReset,3000);typeFocus();return}
  giveReset();const left=G.order.filter(id=>!G.st[id]),s=left.length*SKIP;for(const id of left)G.st[id]='miss';
  if(s)penalty(s);sfx('miss');toast(tp('toast.giveup',left.length,{m:left.length,s}),4200);finish(false,true)};
function goMenu(v=net.on?'lobby':'home'){stopCd();ref=null;$('delta').hidden=true;G.needCd=false;G.mode='menu';G.st={};G.path=[];pulse=null;disarm();pin=shot=null;lock=false;infoOff();toastEl.classList.remove('on');setBody();hideVeils();$('menu').hidden=false;showView(v);save()}
// in a running round the button opens the pause menu; in the countdown and in learn mode it goes straight to the main menu
$('bMenu').onclick=()=>G.mode==='play'?pauseGame():goMenu();

// best times are only comparable with the same countries: when the map data changes (a territory becomes a target,
// a country is added …), records of a round with another number of countries are deleted. Chains are left alone
// (there n = number of chains). Pro rounds (key ends in +pro) are compared with the pro set. Returns how many were deleted.
function pruneScores(){const db=store.get();let gone=0;
  for(const key of Object.keys(db)){const pro=key.endsWith('+pro'),k=pro?key.slice(0,-4):key,[gm,r]=k.includes(':')?k.split(':'):['name',k];
    if(!Array.isArray(db[key])){delete db[key];continue}
    if(gm==='chain'||!modeOf(gm)||!REG.some(x=>x.k===r))continue;
    const n=setFor(r,gm,pro).size,keep=db[key].filter(e=>e&&e.n===n);gone+=db[key].length-keep.length;
    if(keep.length)db[key]=keep;else delete db[key]}
  if(gone)store.set(db);return gone}
// a finished round into the best times of its mode and region (top 8); returns whether it is the new best and the best before it
// (the end screen compares with that). Multiplayer rounds are marked mp:1.
function addBest(total,miss,n){const key=scoreKey(G.gm,G.region),db=store.get(),list=db[key]||[],prev=list[0]||null;
  const rec={t:Math.round(total),e:G.err,m:miss,n,d:isoDay()};if(G.sp&&G.sp.length===n)rec.sp=G.sp; // complete splits (not after giving up)
  if(net.on)rec.mp=1;
  const isRec=!list.length||total<list[0].t;list.push(rec);list.sort((a,b)=>a.t-b.t);db[key]=list.slice(0,8);list.forEach((r,i)=>{if(i)delete r.sp}); // only the best time keeps its splits
  store.set(db);return{isRec,prev}}
let endI=null; // result of the last round (renderEnd draws it again when the language changes)
// won: multiplayer, everybody else left and this player does not play on (mpWin in net.js): no time, no best time · gave: given up (type mode) · quit: multiplayer, left the round (mpQuit): only for endFx, there is no end screen
const endLabel=()=>{$('plabel').textContent=tx(endI.won?'mp.end.win':'end.done')};
// what the pattern behind the end screen (or the room) shows of the outcome (dotFx in dots.js): rec (new best time) | win | loss | tie, or null while the opponent still plays.
// A defeat or giving up outweighs a new best time: that one is only named on the end screen
function endFx(){const v=endI.quit?'lose':endI.mp?net.last?.k:endI.gave?'lose':'win';return!v||v==='none'?null:v==='lose'?'loss':endI.isRec?'rec':v}
function finish(won=false,gave=false){$('quit').hidden=true;G.el=performance.now()-G.t0;G.mode='end';pulse=null;infoOff();setBody();split();ref=null;$('delta').hidden=true;
  const chain=G.gm==='chain',n=G.order.length,total=G.el+G.pen*1000,miss=Object.keys(G.st).filter(k=>G.st[k]==='miss');
  // multiplayer: the own time counts for the own best times like a solo round (same mode, region, normal/pro); the saved solo round stays
  if(net.on){const isRec=!won&&addBest(total,miss.length,n).isRec;endI={chain,n,total,miss,cu:false,isRec,prev:null,mp:true,won,gave};mpFinish(total,miss.length,won);if(!won)sfx('finish');
    toastEl.classList.remove('on');renderEnd();$('end').hidden=false;$('end').scrollTop=0;hud();if(!won)$('prog').style.width='100%';endLabel();$('target').textContent=won?progressText():fmt(total);return}
  const cu=G.region==='custom',{isRec,prev}=cu?{isRec:false,prev:null}:addBest(total,miss.length,n); // custom picks are not comparable: no best times
  endI={chain,n,total,miss,cu,isRec,prev,gave};
  setTimeout(()=>sfx(isRec?'record':'finish'),200); // after the last ok/miss sound
  renderEnd();$('end').hidden=false;$('end').scrollTop=0;hud();$('prog').style.width='100%';endLabel();$('target').textContent=fmt(total);save()}
function renderEnd(){const{chain,n,total,miss,cu,isRec,prev,mp,won}=endI;$('eTime').hidden=$('eStats').hidden=!!won;
  $('eReg').textContent=`${regName()} · ${modeOf(G.gm).n}${proTag()} · ${tp(chain?'chains':'countries',n,{n})}`;$('eTime').textContent=fmt(total);
  $('eRec').innerHTML=isRec?`<span class="rec">${tx('end.rec')}</span>`:'';
  const ks=Object.values(G.km||{}),errCell=G.gm==='blind'?[ks.length?nf(Math.round(ks.reduce((a,b)=>a+b,0)/ks.length))+' km':'–',tx('end.avgKm')]:[G.err,tx(chain?'end.wrong':G.gm==='type'?'end.typos':G.gm==='sil'?'end.guesses':'end.errors')]; // blind map: average distance (skipped ones not counted)
  const st=[cu?[fmt(total/n),tx(chain?'end.avgChain':'end.avgC')]:[fmt(G.el),tx('end.pure')],['+'+G.pen+' s',tx('end.pen')],errCell,[Math.round((n-miss.length)/n*100)+' %',tx(chain?'end.solved':'end.found')]];
  $('eStats').innerHTML=st.map(([a,b])=>`<div><b>${a}</b><span>${b}</span></div>`).join('');
  const missIds=chain?[]:miss;$('eMissWrap').hidden=!missIds.length;$('eMiss').innerHTML='';
  missIds.forEach(k=>{const b=document.createElement('button');b.textContent=byId[k].n;b.onclick=()=>showInfo(byId[k]);$('eMiss').appendChild(b)});
  // one line instead of the whole list: the best time before this round and the gap to it (a new record: the previous one, how much faster)
  const b=$('eBoard');b.innerHTML='';$('eNote').hidden=!cu;b.hidden=cu||!prev;
  if(prev){const li=document.createElement('li'),[s,k]=fmtDelta(total-prev.t,false);li.innerHTML='<span></span><span></span><span></span>';
    li.children[0].textContent=tx(isRec?'end.prevBest':'end.best');li.children[1].textContent=fmt(prev.t);li.children[2].textContent=s;li.children[2].className=k;b.appendChild(li)}
  // multiplayer: everyone's result instead of the best time, and the room's buttons
  $('eSolo').hidden=!!mp;$('eMp').hidden=!mp;$('eVs').hidden=!mp;$('eOut').hidden=!mp;$('eRec').hidden=!!mp&&!isRec;if(mp){b.hidden=true;renderVs()}}
$('bAgain').onclick=()=>{infoOff();startGame()};$('bBack').onclick=()=>goMenu('region');$('bHome').onclick=()=>goMenu('home');

// ---- pause / resume
function progressText(gm=G.gm,idx=G.idx,n=G.order.length){return gm==='chain'?tx('prog.chain',{i:Math.min(idx+1,n),n}):tx('prog.c',{i:idx,n})}
// auto = the tab was hidden: during the countdown the round is kept and the countdown runs again on resume
// (the Menü button in the countdown still goes straight to the main menu)
function pauseGame(auto){if(net.on){if(!auto&&G.mode==='play')mpQuitAsk();return} // multiplayer: the clock never stops
  if(cd){if(!auto){goMenu();return}stopCd();G.needCd=true;G.el=0;G.mode='pause';showPause();save();return}
  if(G.mode!=='play')return;disarm();clearTimeout(settleT);lock=false;G.el=performance.now()-G.t0;G.mode='pause';showPause();save()}
function pauseText(){$('pInfo').textContent=`${regName()} · ${modeOf(G.gm).n}${proTag()} · ${progressText()} · ${errs(G.err)}`}
function showPause(){endArm(false);pauseText();$('pTime').textContent=fmt(G.el+G.pen*1000);
  $('time').textContent=fmt(G.el+G.pen*1000);infoOff();setBody();$('pause').hidden=false}
function resumeGame(){if(G.mode!=='pause')return;
  if(G.needCd){G.needCd=false;G.mode='play';$('pause').hidden=true;setBody();$('plabel').textContent=tx('cd.soon');$('target').textContent='…';countdown(()=>{G.t0=performance.now();showTarget();save()});return}
  G.t0=performance.now()-G.el;G.mode='play';$('pause').hidden=true;setBody();
  if(G.gm==='rev'){if(G.st[cur().id])next();else{renderAns();pulse={c:cur(),s:performance.now(),end:Infinity,col:col.hi}}}
  if(G.gm==='sil'&&G.st[cur().id])next(); // paused while the answer was shown on the map
  typeFocus();save()}
// main menu: the round is kept (net.held) until it goes on there or a new one has started. left = after a reload the main menu comes, not the pause menu
function leaveRound(){try{localStorage.setItem(RUN,JSON.stringify({...snap(),left:true}));net.held=true}catch(e){}goMenu('home')}
// held off first: restore() may end the round at once (its last answer was given), then it must not stay saved
function resumeHeld(){const d=heldRun();net.held=false;anim=null;flash={};silVis=false;if(restore(d))resumeGame();else{save();renderView()}}
// ending the round for good: first click asks, a second one within 3 s drops it (no best time, nothing kept: save() in goMenu deletes it)
let endT=0;function endArm(on){clearTimeout(endT);const b=$('bEnd');b.classList.toggle('armed',on);b.dataset.i18n=on?'pause.end.armed':'pause.end';b.textContent=tx(b.dataset.i18n);if(on)endT=setTimeout(endArm,3000,false)}
$('bEnd').onclick=()=>{if($('bEnd').classList.contains('armed'))goMenu('home');else endArm(true)};
// settings from the pause menu: the settings view of the main menu, the round stays paused (G.mode)
const pauseSet=()=>G.mode==='pause'&&!$('menu').hidden;
function pauseSettings(on){endArm(false);$('pause').hidden=on;$('menu').hidden=!on;if(on)showView('settings')}
$('bResume').onclick=resumeGame;$('bPauseSet').onclick=()=>pauseSettings(true);$('bNew').onclick=leaveRound;$('bHeld').onclick=resumeHeld;$('bRestart').onclick=()=>{infoOff();startGame()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame(true)});
addEventListener('pagehide',()=>save());
