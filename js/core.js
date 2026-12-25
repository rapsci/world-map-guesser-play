// Basics: game modes and regions, territories, shared state (G, view, map data), storage keys, design and map palettes, sound, number and time formats.
// ctx = where the map is drawn right now: the screen, or for a moment the base map's own canvas (drawBase in render.js)
const cv=$('map'),scr=cv.getContext('2d'),hit=document.createElement('canvas').getContext('2d');
let ctx=scr;
const REG=['world','eu','as','af','na','sa','oc'].map(k=>({k})); // name: reg.<k>
// k key · g group in the main menu (map: find on the map, id: recognize and name, puzzle, learn) · c icon colour · i icon (SVG paths, 24×24);
// name n, short text s (menu card) and description d come from the language files (mode.<k>.n / .s / .d)
const MODES=[
  {k:'name',g:'map',c:'#7ee8c0',i:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'},
  {k:'cap',g:'map',c:'#ffc23d',i:'<path d="M3 21h18"/><path d="M5 21V10l7-5 7 5v11"/><path d="M9 21v-6h6v6"/>'},
  {k:'flag',g:'map',c:'#ff9a8b',i:'<path d="M5 21V4"/><path d="M5 4h13l-2.5 4.5L18 13H5"/>'},
  {k:'blind',g:'map',c:'#ffd6a5',i:'<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.5"/>'},
  {k:'rev',g:'id',c:'#a8b4ff',i:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7"/><path d="M12 17h.01"/>'},
  {k:'chain',g:'puzzle',c:'#d3a6ff',i:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'},
  {k:'type',g:'id',c:'#b6f36b',i:'<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>'},
  {k:'sil',g:'id',c:'#f7a8d8',i:'<path d="M8 3.5l3.5 2.2 3-.9 2.6 2.8-.8 3 3.2 2.6-1.8 3.9-3.6-.6-1.7 3-3.9-1.8-.8-3.9-3.2-2.1 1.9-3.1z"/>'},
  {k:'learn',g:'learn',c:'#9be7ff',i:'<path d="M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3z"/><path d="M21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z"/>'}];
const icon=m=>`<svg viewBox="0 0 24 24" aria-hidden="true">${m.i}</svg>`;
for(const r of REG)Object.defineProperty(r,'n',{get:()=>tx('reg.'+r.k)}); 
for(const m of MODES)for(const f of['n','s','d'])Object.defineProperty(m,f,{get:()=>tx(`mode.${m.k}.${f}`)});
const PEN=5,SKIP=10,MAXTRY=3,REVTRY=2,CHAINS=5,DETOUR=10;
// blind map: a pin up to BTOL km beside the country still counts as a hit; otherwise +1 s per started BKM km, at most BMAX s
const BTOL=50,BKM=100,BMAX=20;
const INFO=window.INFO_DATA||{};
// territories that are own targets (which modes: inRound in game.js): id → [mother country, continent it lies on, status key (st.* in lang/*.js), shorter name in German (the other languages: data.n in lang/*.js)]
// Status: most of them are NOT simply "part of" the mother country, so say what they are.
const TERR={
  FK:['GB','sa','botAr'],GS:['GB','sa','bot','Südgeorgien'],
  AW:['NL','na','nl'],CW:['NL','na','nl'], // ABC islands: in the Caribbean, where players look for them (Bonaire too: add_overseas.py)
  GL:['DK','na','fo'],PR:['US','na','usg'],
  BM:['GB','na','bot'],KY:['GB','na','bot'],TC:['GB','na','bot','Turks- und Caicosinseln'],VG:['GB','na','bot'],VI:['US','na','usg'],PM:['FR','na','frg'],
  MS:['GB','na','bot'],AI:['GB','na','bot'],SX:['NL','na','nl'],MF:['FR','na','frg'],BL:['FR','na','frg'],
  FO:['DK','eu','fo','Färöer'],AX:['FI','eu','ax'],IM:['GB','eu','kro'],JE:['GB','eu','kro'],GG:['GB','eu','kro'],GI:['GB','eu','bot'],
  SH:['GB','af','bot','St. Helena'],IO:['GB','af','botMu','Chagos-Inseln'],
  HK:['CN','as','sar'],MO:['CN','as','sar'],
  PF:['FR','oc','frg'],NC:['FR','oc','frg'],WF:['FR','oc','frg'],GU:['US','oc','usg'],MP:['US','oc','usg'],AS:['US','oc','usg'],
  CK:['NZ','oc','nz'],NU:['NZ','oc','nz'],PN:['GB','oc','bot'],NF:['AU','oc','auo']};
// macro in normal rounds, micro in pro: big or very well-known territories (ids) and far-away parts (German names) are targets in normal rounds too; all other territories and parts (Faroes, Gibraltar, Azores, Svalbard …) only in the pro mode
const KNOWN=new Set(['GL','PR','FK','NC','PF',
  'Französisch-Guayana','Hawaii','Galápagos','Osterinsel']);
// territories that are not simply "part of" their mother country: the link in their card says "associated with" instead of "belongs to"
const ASSOC=new Set(['CK','NU','IM','JE','GG','GL','FO','AW','CW','SX']);
// territories that are listed under their mother country in the learn mode's info card but NOT hatched on the map: the hatching
// reads as "part of this country", which is wrong for them (free association, Crown dependencies, autonomous or constituent countries, SARs)
const NO_HATCH=new Set(['CK','NU','IM','JE','GG','GL','FO','AX','AW','CW','SX','HK','MO']);
// territories without an own official flag (they fly the French one): not in the flag mode
// (Saint-Barthélemy: flagcdn shows only its coat of arms on white; Wallis and Futuna, St. Pierre and Miquelon have distinct flags there)
const FLAG_SAME=['MF','BL'];
// further territories: only in the learn mode (uninhabited, no continent): id → [mother country, status key]
const TOTHER={TF:['FR','frg'],HM:['AU','auo'],UM:['US','usg'],CX:['AU','auo'],CC:['AU','auo'],XA:['AU','auo'],XC:['AU','auo'],CP:['FR','frg']};
// far-away parts inside a country's shape (from map data, o.k = German name): status key (pst.* in lang/*.js); all of them really are part of their country
const PIECE_ST={'Französisch-Guayana':'fr',Guadeloupe:'fr',Martinique:'fr','Réunion':'fr',Mayotte:'fr',Bonaire:'nl1','Sint Eustatius':'nl1',Saba:'nl1',
  Spitzbergen:'no',Madeira:'pt',Azoren:'pt','Kanarische Inseln':'es','Galápagos':'ec',Osterinsel:'cl',Hawaii:'us','Juan-Fernández-Inseln':'cl','Prince-Edward-Inseln':'za'};
const pieceSt=(o,c)=>PIECE_ST[o.k]?tx('pst.'+PIECE_ST[o.k]):tx('pst.of',{n:c.n});
// far-away parts on the same continent as their country that still are own targets (German names)
const OV_OWN=['Azoren','Spitzbergen','Galápagos'];
// names and statuses in the current language; the German originals stay in c.n0 / o.k
function applyNames(){
  for(const c of C)for(const o of c.o)o.n=dat('part',o.k,o.k);
  for(const c of C)if(!c.sub){c.n=dat('n',c.id,c.n0);c.st=c.stk?tx('st.'+c.stk):''}
  for(const c of C)if(c.sub){c.n=c.src.n;c.st=pieceSt(c.src,c.par)}}
// dirty = something on the map changed, draw all of it again (when in doubt, this one); moved = only the view or something lying over the
// base map (pin, pulse, markers) changed, the stored base map is good enough
let moved=false;
let M=null,C=[],PK=[],byId={},dpr=1,cw=0,ch=0,view={k:1,x:0,y:0},fitK=1,dirty=true,col={},sel=null;
// G.mode = screen state (menu | play | pause | end | learn), G.gm = game mode (see MODES)
// G.pro = pro mode: also the small territories and islands (see KNOWN, inRound)
let G={mode:'menu',gm:'name',region:'eu',pro:false,set:new Set(),order:[],idx:0,st:{},tries:0,err:0,pen:0,t0:0,el:0,path:[],opts:[],wrong:[],km:{}};
let mv='home'; // visible view of the main menu: home | region | scores | settings
const TOUCH=matchMedia('(pointer:coarse)').matches; // phone or tablet
let cd=false,cdT=0,ovShow=null,ovTerr=[],hover=null,flash={},pulse=null,anim=null,lock=false,lastFirst=null;
// confirm clicks (map game modes): the 1st click selects a country (arm), a 2nd click on the same one answers
let arm=null,cfmOn=PREFS.confirm!==false;
const disarm=()=>{if(arm){arm=null;dirty=true}};
// true = this click only selected c (stop here); false = answer now (confirmed, or confirm clicks are off)
const armed=c=>{if(!cfmOn)return false;if(arm!==c){arm=c;sfx('soft');dirty=true;return true}disarm();return false};
// blind map: pin = dropped but not yet confirmed pin (map pixels); shot = last answer, shown for a moment
// {p: pin, q: nearest point of the country (null when inside), d: km, ok, t: time}
let pin=null,shot=null;const SHOT_MS=3000;
const store={get(){try{return JSON.parse(localStorage.getItem('wmg.v1')||'{}')}catch(e){return{}}},set(v){try{localStorage.setItem('wmg.v1',JSON.stringify(v))}catch(e){}}};
const RUN='wmg.run.v1';
// design: 'system' follows the OS, 'light'/'dark' force it via data-theme (readColors listens for that)
let theme=['light','dark'].includes(PREFS.theme)?PREFS.theme:'system';
function applyTheme(){if(theme==='system')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=theme}
applyTheme();
// map palette: null = colours of the design (light/dark); else own colours for water, land and borders (same in light and dark)
const PALS=[{k:'std'},
// hi = hand-picked highlight that fits the preset's mood (own palettes get one computed in applyPal)
  {k:'atlas',c:{sea:'#9fcbe6',land:'#f4ecd2',edge:'#6f7f8f'},hi:'#e8833a'},
  {k:'forest',c:{sea:'#1d4e5f',land:'#a7c98b',edge:'#24402f'},hi:'#f2a541'},
  {k:'night',c:{sea:'#070b18',land:'#2f3a55',edge:'#8fa3d9'},hi:'#ffc857'},
  {k:'sunset',c:{sea:'#3b1f4a',land:'#ffcf9e',edge:'#b4486a'},hi:'#b86bff'},
  {k:'mono',c:{sea:'#dcdde2',land:'#ffffff',edge:'#3a3a40'},hi:'#ffb000'}];
for(const p of PALS)Object.defineProperty(p,'n',{get:()=>tx('pal.'+p.k)}); // name: pal.<k>
const PKEYS=['sea','land','edge'],isHex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
let pal=null;{const p=PREFS.pal;if(p&&PKEYS.every(k=>isHex(p[k])))pal={sea:p.sea,land:p.land,edge:p.edge}}
function mixHex(a,b,t){const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
  return '#'+[16,8,0].map(s=>Math.round(((x>>s)&255)*(1-t)+((y>>s)&255)*t).toString(16).padStart(2,'0')).join('')}
// borders must stay visible on the land: if the chosen border colour is too close to the land colour,
// it is shifted darker (light land) or lighter (dark land) just enough. The picker keeps the colour the user chose.
const rgbOf=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255]};
const lum=h=>{const[r,g,b]=rgbOf(h).map(c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
function seen(a,b){const la=lum(a),lb=lum(b),ratio=(Math.max(la,lb)+.05)/(Math.min(la,lb)+.05),x=rgbOf(a),y=rgbOf(b);
  return ratio>=2||Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])>=130} // enough brightness contrast, or clearly another colour
function apart(c,bg){if(seen(c,bg))return c;const to=lum(bg)>.18?'#000000':'#ffffff';
  for(let t=.1;t<=1;t+=.1){const m=mixHex(c,to,t);if(seen(m,bg))return m}return to}
const cdist=(a,b)=>{const x=rgbOf(a),y=rgbOf(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])};
// the accent that stands out most from all colours it is drawn on / next to
const accent=(cands,avoid)=>cands.reduce((b,c)=>{const d=Math.min(...avoid.map(a=>cdist(c,a)));return d>b.d?{c,d}:b},{c:cands[0],d:-1}).c;
const toLum=(c,to,ok)=>{for(let t=0;t<=1;t+=.05){const m=mixHex(c,to,t);if(ok(lum(m)))return m}return to};
const HI=['#ffc23d','#ff8a3d','#ff5fa2','#ffe14d','#5ad1ff','#c08bff','#8dff7a'],OK=['#7ee8c0','#3ddc84','#9be15d','#2ec4b6','#b6f36b','#e0ff8a'];
// own palettes: highlight = complementary hue of the palette's most colourful colour (e.g. blue night → warm gold),
// vivid but not neon; only its lightness is moved until it stands out from the land
function hslHex(h,s,l){const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))};
  return '#'+[f(0),f(8),f(4)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function harmonicHi(p,off){const base=[p.land,p.edge,p.sea].map(toHsv).reduce((a,b)=>b.s*b.v>a.s*a.v?b:a);
  if(base.s*base.v<.12)return null; // all grey: no hue to work from
  const h=(base.h+180)%360,dark=lum(p.land)<.3;
  for(const l of dark?[.62,.68,.74,.56]:[.55,.48,.42,.62])for(const sat of[.85,.7]){const c=hslHex(h,sat,l);
    if(seen(c,p.land)&&seen(c,off)&&cdist(c,'#ff5a5f')>90&&cdist(c,p.land)>120)return c}
  return null}
const UIK=['card','ink','mute','line','chip','ok','hi','sel','veil'];
function applyPal(){const st=document.documentElement.style;for(const k of[...PKEYS,'off','hov',...UIK])st.removeProperty('--'+k);st.removeProperty('color-scheme');if(!pal)return;
  const edge=apart(pal.edge,pal.land);let off=mixHex(pal.land,pal.sea,.65); // off = land outside the chosen region
  for(let t=.55;t>.1&&!seen(edge,off);t-=.1)off=mixHex(pal.land,pal.sea,t); // keep borders visible there too
  st.setProperty('--sea',pal.sea);st.setProperty('--land',pal.land);st.setProperty('--edge',edge);st.setProperty('--off',off);
  st.setProperty('--hov',mixHex(pal.land,edge,.22));
  // UI follows the palette: dark water → dark panels tinted with the water colour, light water → light panels
  const dark=lum(pal.sea)<.25,ui={};
  if(dark){ui.card=mixHex(toLum(pal.sea,'#000000',l=>l<=.03),'#ffffff',.06);ui.ink=mixHex('#ffffff',pal.sea,.06)}
  else{ui.card=mixHex('#ffffff',pal.sea,.05);ui.ink=toLum(pal.sea,'#000000',l=>l<=.012)}
  ui.mute=mixHex(ui.ink,ui.card,.42);ui.line=mixHex(ui.card,ui.ink,.13);ui.chip=mixHex(ui.card,ui.ink,.07);
  // highlight (selected country, dots, pulse) and "correct" colour: whichever stands out most on this map
  const pre=PALS.find(p=>p.c&&PKEYS.every(k=>pal[k].toLowerCase()===p.c[k]));
  ui.hi=pre?.hi||harmonicHi(pal,off)||accent(HI,[pal.land,pal.sea,off,edge,'#ff5a5f']);ui.ok=accent(OK,[pal.land,pal.sea,off,ui.hi]);
  ui.sel=lum(ui.hi)>.3?toLum(pal.sea,'#000000',l=>l<=.012):'#ffffff'; // outline around the highlight
  ui.veil=toLum(pal.sea,'#000000',l=>l<=.02)+(dark?'99':'59');
  for(const k of UIK)st.setProperty('--'+k,ui[k]);st.setProperty('color-scheme',dark?'dark':'light')}
applyPal();
// ---- sound: tiny synthesized blips via Web Audio (no files); off-switch in settings / key M
let sound=PREFS.sound!==false,vol=PREFS.vol>=0&&PREFS.vol<=100?Math.round(PREFS.vol):70;
let ac=null,master=null,clickBuf=null;
const masterGain=()=>(vol/100)**2*1.2; // squared = feels more even across the slider
function audio(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ac=new A();master=ac.createGain();master.gain.value=masterGain();master.connect(ac.destination)}
  if(ac.state==='suspended')ac.resume();return ac}
function setVol(v){vol=v;if(master)master.gain.setTargetAtTime(masterGain(),ac.currentTime,.01)}
// button click: a small dull knock – a very short sine at a fixed pitch (no sweep, no tail)
// plus a tiny low-passed noise transient, all through a low-pass so nothing is sharp
function crack(){const t=ac.currentTime,p=.95+Math.random()*.1,lp=ac.createBiquadFilter();
  lp.type='lowpass';lp.frequency.value=1100;lp.Q.value=.7;lp.connect(master);
  const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=380*p;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.24,t+.0015);g.gain.exponentialRampToValueAtTime(.0001,t+.018);
  o.connect(g);g.connect(lp);o.start(t);o.stop(t+.025);
  if(!clickBuf){const n=Math.round(ac.sampleRate*.008);clickBuf=ac.createBuffer(1,n,ac.sampleRate);const d=clickBuf.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(ac.sampleRate*.001))}
  const s=ac.createBufferSource(),ng=ac.createGain();s.buffer=clickBuf;ng.gain.value=.12;s.connect(ng);ng.connect(lp);s.start(t)}
function tone(f,at,dur,type='sine',vol=.08,to){const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;
  o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.02)}
const SFX={
  tap:()=>crack(),
  soft:()=>tone(660,0,.06,'sine',.04),
  ok:()=>{tone(659,0,.12,'sine',.08);tone(880,.07,.18,'sine',.08)},
  bad:()=>tone(220,0,.16,'triangle',.11,170),
  miss:()=>{tone(392,0,.14,'triangle',.07);tone(294,.11,.22,'triangle',.07)},
  step:n=>tone(440*Math.pow(2,Math.min(n,12)/12),0,.09,'triangle',.06),
  count:()=>tone(523,0,.09,'sine',.07),
  go:()=>tone(1046,0,.18,'sine',.08),
  chain:perfect=>{tone(659,0,.12,'sine',.08);tone(880,.07,.12,'sine',.08);if(perfect)tone(1319,.14,.22,'sine',.07)},
  finish:()=>[523,659,784].forEach((f,i)=>tone(f,i*.09,.22,'sine',.07)),
  record:()=>[523,659,784,1046].forEach((f,i)=>tone(f,i*.08,i===3?.4:.2,'sine',.08))};
function sfx(n,a){if(!sound||document.hidden)return;try{if(audio())SFX[n](a)}catch(e){}}
// every UI button ticks; answer, skip, undo and sound-switch buttons make their own sound
document.addEventListener('click',e=>{const lb=e.target.closest&&e.target.closest('[data-lang]');if(lb)setLang(lb.dataset.lang);
  const b=e.target.closest&&e.target.closest('button');if(b&&!b.closest('#ans,#snd,#bSkip,#bUndo'))sfx('tap')},true);
// text that is set in every frame: touches the page only when it changes (each change costs a layout)
const setTx=(el,s)=>{if(el.textContent!==s)el.textContent=s};
const fmt=ms=>{const s=ms/1000,m=Math.floor(s/60);return m+':'+(s-m*60).toFixed(1).padStart(4,'0')};
const nf=(v,d=0)=>v.toLocaleString(locale(),{minimumFractionDigits:d,maximumFractionDigits:d});
const isoDay=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fmtDay=d=>/^\d{4}-\d\d-\d\d$/.test(d)?new Date(d+'T12:00:00').toLocaleDateString(locale()):d; // older records hold the German text
const fmtPop=p=>!p?'':p>=1e9?nf(p/1e9,2)+tx('u.bn'):p>=1e8?nf(p/1e6)+tx('u.m'):p>=1e6?nf(p/1e6,1)+tx('u.m'):p>=1e4?nf(Math.round(p/1e3))+tx('u.k'):nf(p);
// capital, languages and currencies of an INFO entry in the current language (INFO itself is German)
const capOf=id=>dat('cap',id,INFO[id]?.cap);
const langsOf=i=>i.lang.map(x=>dat('lang',x,x)),cursOf=i=>i.cur.map(x=>dat('cur',x,x));
// countries whose population and area cover the mother country only, without the overseas territories (info.mainOnly, shown at both figures)
const MAIN_ONLY=new Set(['FR','NL','GB','DK','US','AU','NZ','CN']);
const fmtArea=a=>!a?'':(a<10?nf(a,2):nf(Math.round(a)))+'\u00a0km²'; // no-break space: number and unit stay on one line
// coordinates "52,52° N · 13,38° O" (d decimals); direction letters from the language file
const fmtLL=(lat,lon,d=2)=>nf(Math.abs(lat),d)+'° '+tx(lat<0?'co.s':'co.n')+' · '+nf(Math.abs(lon),d)+'° '+tx(lon<0?'co.w':'co.e');
// learn mode, legend "Coordinates": gridOn = graticule on the map, llOn = coordinates under the cursor (both saved in the preferences)
let gridOn=PREFS.grid===true,llOn=PREFS.ll===true;
const flagSrc=id=>'flags/'+id.toLowerCase()+'.svg';
let custom=[];const CONT=REG.filter(r=>r.k!=='world'),contN=k=>CONT.find(r=>r.k===k).n;
const regName=(k=G.region,cs=custom)=>k==='custom'?tx('reg.customSel')+': '+CONT.filter(r=>cs.includes(r.k)).map(r=>r.n).join(' + '):REG.find(r=>r.k===k).n,modeOf=k=>MODES.find(m=>m.k===k),timed=()=>G.gm!=='learn';
const learnLabel=()=>modeOf('learn').n+' · '+regName();
// the chain has no territories: the pro mode changes nothing there
const proOn=(gm=G.gm,pro=G.pro)=>pro&&gm!=='chain'&&gm!=='learn',proTag=(gm=G.gm,pro=G.pro)=>proOn(gm,pro)?' · '+tx('pro.on'):'';
// 'name' keeps the old keys, so earlier best times stay; pro rounds get their own list (eu+pro, cap:eu+pro)
const scoreKey=(gm,r,pro=G.pro)=>(gm==='name'?r:gm+':'+r)+(proOn(gm,pro)?'+pro':'');
function shuffle(a,rnd=Math.random){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a} // Fisher–Yates
// small seeded random numbers (0…1): the same seed gives the same numbers in every browser (multiplayer: same answers in the reverse mode)
function mulberry32(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// hex ⇄ hsv (used by the palettes here and by the colour picker in menu.js)
function toHsv(h){const n=parseInt(h.slice(1),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),d=mx-Math.min(r,g,b);
  let hu=0;if(d)hu=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;return{h:hu*60,s:mx?d/mx:0,v:mx}}
function toHex({h,s,v}){const f=n=>{const k=(n+h/60)%6;return Math.round(255*(v-v*s*Math.max(0,Math.min(k,4-k,1))))};
  return '#'+[f(5),f(3),f(1)].map(x=>x.toString(16).padStart(2,'0')).join('')}
