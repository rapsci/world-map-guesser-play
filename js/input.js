// Input on the map (mouse, touch, wheel, keys), tooltip, toast and the country info card.
// ---- input
const P=new Map();let gest=null;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);if(llOn)llAt(e.clientX,e.clientY);P.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:e.pointerType});anim=null;
  if(P.size===1)gest={multi:false,drag:false};else if(P.size===2){gest.multi=true;const[a,b]=[...P.values()];gest.d0=Math.hypot(a.x-b.x,a.y-b.y);gest.k0=view.k;gest.m=[(a.x+b.x)/2,(a.y+b.y)/2]}});
cv.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(llOn)llAt(e.clientX,e.clientY);
  if(!p){if(e.pointerType==='mouse')hoverAt(e.clientX,e.clientY);return}
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(P.size===1&&!gest.multi){if(!gest.drag&&Math.hypot(p.x-p.sx,p.y-p.sy)>(p.t==='mouse'?4:9)){gest.drag=true;cv.classList.add('drag');tipOff()}
    if(gest.drag){view.x+=dx;view.y+=dy;clamp();moved=true}}
  else if(P.size===2){const[a,b]=[...P.values()];const d=Math.hypot(a.x-b.x,a.y-b.y),m=[(a.x+b.x)/2,(a.y+b.y)/2];
    const mx=(gest.m[0]-view.x)/view.k,my=(gest.m[1]-view.y)/view.k;view.k=zoomK(gest.k0*d/gest.d0);
    view.x=m[0]-mx*view.k;view.y=m[1]-my*view.k;gest.m=m;clamp();moved=true}});
const up=e=>{const p=P.get(e.pointerId);if(!p)return;P.delete(e.pointerId);
  if(P.size===0){cv.classList.remove('drag');if(gest&&!gest.drag&&!gest.multi&&e.type==='pointerup'){click(p.x,p.y);dblCheck(p.x,p.y)}gest=null}
  else{for(const q of P.values()){q.sx=q.x;q.sy=q.y}}};
// learn mode: double click / double tap on a country, island or far-away part zooms to its bounds
let lastTap=null;
// double-click hint (learn mode): text fits mouse or touch, sits right above the prompt
// in the map game modes the same pill explains the confirm click instead
const setHint=()=>{const t=matchMedia('(pointer:coarse)').matches,l=G.mode==='learn';$('dblHint').lastChild.textContent=tx(l?(t?'hint.tap':'hint.click'):G.gm==='blind'?(t?'hint.pinTap':'hint.pin'):(t?'hint.confirmTap':'hint.confirm'))};setHint();
new ResizeObserver(()=>document.body.style.setProperty('--ph',$('prompt').offsetHeight+'px')).observe($('prompt'));
new ResizeObserver(()=>document.body.style.setProperty('--aw',$('act').offsetWidth+'px')).observe($('act')); // width of the button row, see --mid in game.css
// on-screen keyboard: Android shrinks the page (interactive-widget in index.html), then kbH stays 0. iPhones only cover it: kbH (--kb) = covered
// height, --vt = how far the browser moved the visible part down. Not while pinch-zoomed. Class tight = hardly any height left (phone sideways)
function kbFit(){const v=visualViewport,h=document.documentElement.clientHeight,z=Math.abs(v.scale-1)>.02,d=z?0:h-v.height-v.offsetTop,b=document.body;
  kbH=d>60?Math.round(d):0;b.style.setProperty('--kb',kbH+'px');b.style.setProperty('--vt',(kbH?Math.round(v.offsetTop):0)+'px');b.classList.toggle('tight',h-kbH<200)}
if(TOUCH&&window.visualViewport){for(const t of['resize','scroll'])visualViewport.addEventListener(t,kbFit);kbFit()}
function dblCheck(x,y){if(G.mode!=='learn'){lastTap=null;return}const now=performance.now();
  if(lastTap&&now-lastTap.t<400&&Math.hypot(x-lastTap.x,y-lastTap.y)<24){lastTap=null;const c=pick(x,y);if(c&&G.set.has(c.id))zoomTo(c,ovAt(c,x,y))}
  else lastTap={t:now,x,y}}
// bounds of country c (or of its far-away part o); c.b also spans the far-away parts (France reaches to Guayana),
// so for such countries keep to the mainland around the label point
function zoomTo(c,o,min=[12,7]){let b=o?o.b:c.sp?c.sp.main:c.b; // scattered (Kiribati, US Minor Outlying Islands …): its main island group
  if(!o&&c.o.length){const s=Math.sqrt(c.a)*1.6;b=[Math.max(b[0],c.c[0]-s),Math.max(b[1],c.c[1]-s),Math.min(b[2],c.c[0]+s),Math.min(b[3],c.c[1]+s)]}
  if(c.fine&&!o)min=[(b[2]-b[0])*2,(b[3]-b[1])*2]; // the tiniest places: close enough to read the outline
  const w=Math.max(b[2]-b[0],o?26:min[0]),h=Math.max(b[3]-b[1],o?14:min[1]),cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;
  fitBox([cx-w/2,cy-h/2,cx+w/2,cy+h/2],o?.5:.25)}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){setHover(null);tipOff();llAt(null)}});
cv.addEventListener('wheel',e=>{e.preventDefault();anim=null;const d=e.deltaMode===1?e.deltaY*30:e.deltaY;zoomAt(Math.exp(-d*(e.ctrlKey?.012:.0022)),e.clientX,e.clientY)},{passive:false});
addEventListener('keydown',e=>{if(e.target.tagName==='BUTTON'&&e.key==='Enter')return;
  if(e.target.tagName==='INPUT'&&e.key!=='Escape')return; // volume slider uses its own keys
  if(e.key==='Escape'){if(!$('drop').hidden){askOff();return}if(!$('info').hidden){infoOff();return}
    if(G.mode==='play'){if(!cd)pauseGame()}else if(pauseSet())pauseSettings(false);else if(G.mode==='pause')resumeGame();else if(G.mode==='learn')goMenu();
    else if(G.mode==='menu'){if(mv==='lobby')return;if(mv!=='home')showView('home');else freeRoam()}return} // the room is left only by its button
  if(!$('drop').hidden)return; // Enter must not start a round behind an open question
  if((e.key==='m'||e.key==='M')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){sound=!sound;savePref();sfx('tap');toast(tx(sound?'snd.on':'snd.off'),1200);if(mv==='settings'&&!$('menu').hidden)renderSettings();return}
  if(G.mode==='pause'){if(e.key==='Enter'&&!pauseSet())resumeGame();return}
  if(G.gm==='rev'&&G.mode==='play'&&e.key>='1'&&e.key<='4'){answer(+e.key-1);return}
  if(G.gm==='chain'&&G.mode==='play'&&e.key==='Backspace'){undo();return}
  if(G.gm==='blind'&&G.mode==='play'&&e.key==='Enter'){blindGuess();return}
  if(G.mode==='learn'&&(e.key==='/'||(e.key==='f'||e.key==='F')&&(e.ctrlKey||e.metaKey))){e.preventDefault();sIn.focus();sIn.select();return}
  if(G.mode==='learn'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.key==='g'||e.key==='G'||e.key==='k'||e.key==='K')){const g=e.key.toLowerCase()==='g';sfx('tap');
    if(g)setGrid(!gridOn);else setLl(!llOn);toast(tx(g?(gridOn?'co.grid.on':'co.grid.off'):(llOn?'co.cursor.on':'co.cursor.off')),1200);return}
  if(e.ctrlKey||e.metaKey||e.altKey)return; // Ctrl and + zooms the browser, not the map
  if(e.key==='+'||e.key==='=')zBtn(1.6);else if(e.key==='-')zBtn(1/1.6);else if(e.key==='0')fitBox(regionBox(G.region));
  else if(e.key.startsWith('Arrow')){const s=90;view.x+=e.key==='ArrowLeft'?s:e.key==='ArrowRight'?-s:0;view.y+=e.key==='ArrowUp'?s:e.key==='ArrowDown'?-s:0;clamp();moved=true}
  else if(e.key==='Enter'&&(G.mode==='menu'&&mv==='region'||G.mode==='end'))startGame()});
const zBtn=f=>{const k=zoomK(view.k*f);const mx=(cw/2-view.x)/view.k,my=(ch/2-view.y)/view.k;tween({k,x:cw/2-mx*k,y:ch/2-my*k},220)};
$('zIn').onclick=()=>zBtn(1.8);$('zOut').onclick=()=>zBtn(1/1.8);$('zFit').onclick=()=>fitBox(regionBox(G.region));

const tip=$('tip');let tipT=0;
function tipAt(x,y,txt,cls='',sub=''){tip.textContent=txt;if(sub){const e=document.createElement('small');e.className='sub';e.textContent=sub;tip.append(e)}tip.className='on '+cls;tip.style.left=x+'px';tip.style.top=y+'px';clearTimeout(tipT)}
function tipOff(){tip.className=''}
function tipFor(x,y,txt,cls,ms,sub=''){tipAt(x,y,txt,cls,sub);tipT=setTimeout(tipOff,ms)}
// far-away part of country c under screen point (x,y), or null
// directly on a part → that part; directly on the mainland → none; beside it (pick() also finds the country up to 14 px
// away) → the nearest part within that reach, so the name does not switch between mainland and part along the coast
function ovAt(c,x,y){if(!c||!c.o.length)return null;const mx=(x-view.x)/view.k,my=(y-view.y)/view.k,pad=15/view.k;
  for(const o of c.o)if(mx>=o.b[0]&&mx<=o.b[2]&&my>=o.b[1]&&my<=o.b[3]&&hit.isPointInPath(o.P,mx,my))return o;
  if(hit.isPointInPath(c.P,mx,my))return null;let best=null,bd=pad;
  for(const o of c.o){const d=Math.min(Math.hypot(Math.max(o.b[0]-mx,0,mx-o.b[2]),Math.max(o.b[1]-my,0,my-o.b[3])),Math.hypot(o.c[0]-mx,o.c[1]-my));if(d<bd){bd=d;best=o}}
  return best}
// [name, status] of the thing under (x,y); status = what a territory / far-away part / disputed area is ('' for plain countries)
const nameParts=(c,x,y)=>{if(c.par||c.id==='AQ')return[c.n,c.st];const o=ovAt(c,x,y);if(o)return[o.n,pieceSt(o,c)];
  if(DISP[c.id])return[c.n,tx('disp.tag')];const z=zoneAt(c,(x-view.x)/view.k,(y-view.y)/view.k);return z?[c.n,z.n+' ('+tx('disp.zone')+')']:[c.n,'']};
// tooltip for c: line 1 = name (optionally wrapped by text key tk), line 2 = status
function tipC(x,y,tk,c,cls,ms){const[n,s]=nameParts(c,x,y);tipFor(x,y,tk?tx(tk,{n}):n,cls,ms,s)}
function tipHover(x,y,c){const[n,s]=nameParts(c,x,y);tipAt(x,y,n,'',s)}
function hoverAt(x,y){const c=pick(x,y),learn=G.mode==='learn',bl=blindOn();const h=c&&G.set.has(c.id)&&!bl?c:null;setHover(h);
  cv.classList.toggle('pt',!!h&&(learn||G.mode==='play'&&G.gm!=='rev'&&G.gm!=='type'&&G.gm!=='sil'));
  // blind map: names only over countries already answered, nothing that hints at the others
  if(bl){if(c&&G.st[c.id])tipHover(x,y,c);else if(!tip.classList.contains('bad')&&!tip.classList.contains('ok'))tipOff();return}
  const named=c&&(learn||(G.gm==='chain'?G.path.includes(c.id):h&&G.st[h.id]));
  if(named)tipHover(x,y,c);else if(!tip.classList.contains('bad'))tipOff()}
// ---- learn mode, legend "Coordinates": graticule (drawn in render.js) and the coordinates under the cursor
function renderCoord(){$('cGrid').setAttribute('aria-pressed',gridOn);$('cCur').setAttribute('aria-pressed',llOn);$('cRead').hidden=!llOn}
// the coordinates line shows the point under (x,y), or '–' off the map (null = pointer left the map)
function llAt(x,y){if(G.mode!=='learn'||!M)return;const q=x==null?null:llOf((x-view.x)/view.k,(y-view.y)/view.k);$('cRead').textContent=q?fmtLL(q[1],q[0]):'–'}
// a change of either switch also rebuilds an open info card (its coordinates row shows only while one of them is on)
function coordChanged(){savePref();renderCoord();dirty=true;if(!$('info').hidden&&infoC)showInfo(infoC)}
function setGrid(v){gridOn=v;coordChanged()}
function setLl(v){llOn=v;if(!v)$('cRead').textContent='–';coordChanged()}
$('cGrid').onclick=()=>setGrid(!gridOn);$('cCur').onclick=()=>setLl(!llOn);renderCoord();
const toastEl=$('toast');let toastT=0;function toast(t,ms=2200){toastEl.textContent=t;toastEl.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('on'),ms)}

// ---- info card
let infoC=null; // country of the open info card (drawn again when the language changes)
function showInfo(c){if(c.sub)c=c.par; // far-away part: card of the mother country, which also lists its far-away parts
  const i=INFO[c.id];if(!i){infoOff();return}const same=c===infoC&&!$('info').hidden;infoC=c;
  infoOpen(same&&$('info').classList.contains('open')); // phones: another country starts as the compact bar again
  $('iSt').hidden=!c.st;$('iSt').textContent=c.st||''; // territory: what it is and to whom it belongs
  $('iFlag').src=flagSrc(c.id);$('iName').textContent=c.n;$('iSum').textContent=[capOf(c.id),fmtPop(i.pop)].filter(Boolean).join(' · ');
  const ls=langsOf(i),ltxt=ls.length>3?ls.slice(0,3).join(', ')+' '+tx('info.etc'):ls.join(', ');
  // coordinates (only while the graticule or the cursor coordinates are on): of the capital, else of the label point (uninhabited areas)
  const ll=!(gridOn||llOn)?null:i.cll?[i.cll,tx('info.coord.cap')]:(q=>q&&[[q[1],q[0]],tx('info.coord.mid')])(llOf(c.c[0],c.c[1]));
  const mo=MAIN_ONLY.has(c.id)?tx('info.mainOnly'):'';
  const rows=[[tx('info.cap'),capOf(c.id)],...(ll?[[tx('info.coord'),fmtLL(ll[0][0],ll[0][1]),ll[1]]]:[]),[tx('info.pop'),fmtPop(i.pop),mo],[tx('info.area'),fmtArea(i.area),mo],[tx(ls.length>1?'info.langN':'info.lang1'),ltxt],[tx('info.cur'),cursOf(i).join(', ')]];
  const dl=$('iList');dl.innerHTML='';for(const[a,b,nt]of rows){if(!b)continue;const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=a;dd.textContent=b;
    if(nt)dd.append(' ',Object.assign(document.createElement('small'),{textContent:nt}));dl.append(dt,dd)}
  // territory: link to its mother country (whose card lists all its territories)
  const pb=$('iPar');pb.hidden=!c.par;if(c.par){pb.textContent=tx(ASSOC.has(c.id)?'info.with':'info.of',{n:c.par.n})+' ›';
    pb.onclick=()=>{const m=c.par;learnSelect(m);const x=m.c[0]*view.k+view.x,y=m.c[1]*view.k+view.y;if(x<0||x>cw||y<0||y>ch)zoomTo(m)}}
  $('iTag').hidden=!i.ll;
  // disputed: the country itself, or zones in it
  const dp=$('iDisp'),zs=ZONES.filter(z=>z.of.includes(c.id)||z.also?.includes(c.id));dp.textContent='';dp.hidden=!DISP[c.id]&&!zs.length&&c.id!=='AQ';
  if(DISP[c.id])dp.append(document.createElement('i'),Object.assign(document.createElement('b'),{textContent:tx('disp.b')}),tx('disp.'+c.id));
  if(c.id==='AQ')dp.append(Object.assign(document.createElement('b'),{textContent:tx('aq.b')}),tx('aq.t')); // claims: no hatching, they overlap and are on hold
  for(const z of zs){if(dp.childNodes.length)dp.append(document.createElement('br'));dp.append(document.createElement('i'),Object.assign(document.createElement('b'),{textContent:z.n+': '}),z.t)}
  // far-away parts (hatched on the map + list) only in learn mode; in the game modes they would give away other targets
  const os=G.mode==='learn'?c.o:[];
  const ov=$('iOv');ov.hidden=!os.length;if(os.length){ov.textContent='';ov.append(Object.assign(document.createElement('i')),tx('info.far'));
    os.forEach((o,i)=>{const b=document.createElement('button');b.className='ovb';b.textContent=o.n;b.onclick=()=>zoomOv(o);ov.append(b,i<os.length-1?' ':'')})}
  // territories with an own shape (Greenland, St. Helena …): listed with their status; hatched unless in NO_HATCH
  ovTerr=G.mode==='learn'?C.filter(t=>!t.sub&&t.par===c):[];
  const tv=$('iTer');tv.hidden=!ovTerr.length;tv.textContent='';
  if(ovTerr.length){tv.append(tx('info.terr'));
    tv.append(document.createElement('br')); // status: as tooltip here, and under the name on the map
    for(const t of ovTerr){const b=document.createElement('button');b.className='ovb';b.textContent=t.n;b.title=t.st;b.onclick=()=>zoomOv(t);tv.append(b,' ')}}
  ovShow=os.length||ovTerr.length?c:null;dirty=true;$('info').hidden=false}
// phones show the card as a bar (flag, name, capital, population); a tap on it opens the rest. No effect on larger screens (game.css)
function infoOpen(v){$('info').classList.toggle('open',v);const b=$('iMore');b.setAttribute('aria-expanded',v);b.setAttribute('aria-label',tx(v?'info.less':'info.more'));if(!v)$('iBody').scrollTop=0}
$('info').querySelector('.ih').onclick=()=>infoOpen(!$('info').classList.contains('open')); // the arrow button lies in it, its click bubbles up
function zoomOv(o){infoOpen(false);const b=o.sp?o.sp.main:o.b,w=Math.max(b[2]-b[0],26),h=Math.max(b[3]-b[1],14),cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;
  fitBox([cx-w/2,cy-h/2,cx+w/2,cy+h/2],.5)}
function infoOff(){$('info').hidden=true;infoC=null;if(ovShow){ovShow=null;ovTerr=[];dirty=true}if(sel){sel=null;if(pulse&&pulse.sel)pulse=null;dirty=true}}
$('iX').onclick=infoOff;
