// Start: render loop, saving and restoring the running round, boot() (map data → countries), test hook.
function loop(now){requestAnimationFrame(loop);if(anim)anim(now);
  if(G.mode==='play'){setTx($('time'),cd?'0:00.0':fmt(elapsed()+G.pen*1000));showDelta()}
  if(net.on||!$('opp').hidden)renderOpp();
  if(pulse){moved=true;if(pulse.end<=now)pulse=null}
  if(shot){if(now-shot.t>SHOT_MS)shot=null;moved=true}
  for(const k in flash)if(flash[k].t&&flash[k].t<now){delete flash[k];dirty=true}
  if(dotsDue(now))dotsFrame(now);
  if(bgStale(now))moved=true;
  if(dirty||moved||hovD.length){const all=dirty;dirty=moved=false;draw(now,all)}}

// ---- persistence: the running round survives reloads and closing the tab (localStorage)
function snap(){return{mode:active()?'play':'menu',gm:G.gm,region:G.region,pro:G.pro,custom,order:G.order,idx:G.idx,st:G.st,tries:G.tries,err:G.err,pen:G.pen,el:active()?elapsed():0,path:G.path,opts:G.opts,wrong:G.wrong,km:G.km,sp:G.sp}}
// in a room G holds the room's mode and region: the own choice (net.keep) is what stays
function savePref(){const k=net.on&&net.keep||G;try{localStorage.setItem(PREF,JSON.stringify({gm:k.gm,region:k.region,pro:k.pro,custom,mpName:net.name,theme,pal,sound,vol,lang,proj:pj,confirm:cfmOn,grid:gridOn,ll:llOn}))}catch(e){}}
// a multiplayer round is not saved (it cannot go on after a reload) and leaves a saved solo round alone
function save(){try{if(net.on||net.keep);else if(active()){net.held=false;localStorage.setItem(RUN,JSON.stringify(snap()))}else if(!net.held)localStorage.removeItem(RUN)}catch(e){}savePref()}
window.claude?.hot?.snapshot?.(snap);
function useCustom(a){if(Array.isArray(a)){const v=CONT.filter(r=>a.includes(r.k)).map(r=>r.k);custom=v}}
const runGm=d=>modeOf(d.gm)&&d.gm!=='learn'?d.gm:'name';
// whether d is a saved round that can go on (its countries are still on the map)
function runOk(d){if(!d||d.mode!=='play'||!Array.isArray(d.order)||!d.order.length||!REG.some(r=>r.k===d.region)&&d.region!=='custom')return false;
  const idx=d.idx|0;return idx>=0&&idx<d.order.length&&d.order.every(runGm(d)==='chain'?k=>k&&byId[k.s]&&byId[k.t]:id=>byId[id])}
// the round that waits while the player is in the main menu, the learn mode or a room (net.held), or null
function heldRun(){if(!net.held)return null;try{const d=JSON.parse(localStorage.getItem(RUN));return runOk(d)?d:null}catch(e){return null}}
function restore(d){if(!runOk(d))return false;
  const gm=runGm(d),idx=d.idx|0;useCustom(d.custom);
  Object.assign(G,{gm,region:d.region,pro:d.pro===true,order:d.order,idx,st:d.st||{},tries:d.tries|0,err:d.err|0,pen:d.pen|0,el:+d.el||0,opts:d.opts||[],wrong:d.wrong||[],km:d.km&&typeof d.km==='object'?d.km:{},sp:Array.isArray(d.sp)&&d.sp.length<=idx&&d.sp.every(Number.isFinite)?d.sp:null,mode:'pause'});pin=shot=null; // sp null = a round saved before the splits: none
  G.set=setFor(G.region);typeReset();loadRef();
  if(gm==='chain'){G.path=(d.path||[]).filter(id=>byId[id]);if(G.path[0]!==G.order[idx].s)G.path=[G.order[idx].s]}else G.path=[];
  // left while an answer was still shown: on to the next target; it was the last one: the round is done and counts
  if((gm==='rev'||gm==='sil')&&G.st[cur().id]){G.idx++;G.tries=0;G.opts=[];G.wrong=[];
    if(G.idx>=G.order.length){fitRegion(G.region,false);hideVeils();G.mode='play';G.t0=performance.now()-G.el;finish();return true}}
  hideVeils();fitRegion(G.region,false);showTarget();showPause();return true}

async function boot(data){
  readColors();resize();requestAnimationFrame(loop);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',readColors);
  new MutationObserver(readColors).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  addEventListener('resize',resize);
  // map.js provides the data as a script, so index.html also works via double-click (file://)
  if(!window.MAP_DATA){$('plabel').textContent=tx('mapErr');$('target').textContent=tx('mapErrMsg');return}
  M=window.MAP_DATA;
  fixParts(M);initZones();
  C=M.c.map(c=>({...c,o:(c.o||[]).map(o=>({...o,k:o.n}))})); // their paths (P): setProj
  C.forEach(c=>byId[c.id]=c);
  // Islands and territories become own targets in the round of the continent they lie on; par = mother country (info card, tooltip).
  // Which modes, and normal or only pro: inRound (game.js) with known = in KNOWN.
  // 1) far-away parts drawn inside the mother country's shape (c.o, e.g. French Guiana): id "FR-1" etc., sub = true, no INFO entry
  for(const c of[...C])if(c.p)c.o.forEach((o,i)=>{if(o.r!==c.r||OV_OWN.includes(o.k))C.push({id:c.id+'-'+(i+1),n:o.n,src:o,r:o.r,p:true,b:o.b,c:o.c,a:(o.b[2]-o.b[0])*(o.b[3]-o.b[1])*.5,o:[],par:c,sub:true})});
  // 2) territories that are own shapes on the map (not playable in map.js)
  for(const id in TERR){const c=byId[id],[pid,r,stk,n]=TERR[id];if(c&&byId[pid])Object.assign(c,{p:true,r,stk,par:byId[pid]},n?{n}:{})}
  for(const id in TOTHER){const c=byId[id],[pid,stk]=TOTHER[id];if(c&&byId[pid])Object.assign(c,{stk,par:byId[pid]})}
  if(byId.AQ)byId.AQ.stk='aq'; // no state, no mother country: Antarctic Treaty
  for(const c of C)if(c.par)c.known=KNOWN.has(c.sub?c.src.k:c.id);
  for(const c of C)c.mid=unMerc(...c.c); // label point as [λ, φ] (rad) from the stored data: the same in every projection
  prepGeo();setProj(pj,false);
  C.forEach(c=>{byId[c.id]=c;c.n0=c.n});applyNames();PK=[...C.filter(c=>c.sub),...C.filter(c=>!c.sub)];fitK=0;resize();
  {const n=pruneScores();if(n)setTimeout(()=>toast(tp('scores.pruned',n,{n}),5000),600)}
  {const p=PREFS;if(modeOf(p.gm))G.gm=p.gm;G.pro=p.pro===true;useCustom(p.custom);if(REG.some(r=>r.k===p.region)||p.region==='custom')G.region=p.region}
  let d=data&&data.mode?data:null;if(!d)try{d=JSON.parse(localStorage.getItem(RUN)||'null')}catch(e){}
  // invitation link ?join=CODE: goes first, straight into the room (mpInvite in net.js); a saved round stays saved for the next visit
  const q=new URLSearchParams(location.search),j=(q.get('join')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,MP_LEN);
  if(j){q.delete('join');try{history.replaceState(null,'',location.pathname+(q.size?'?'+q:'')+location.hash)}catch(e){}
    net.held=!!d;G.mode='menu';mpInvite(j)}
  else if(d?.left&&runOk(d)){net.held=true;G.mode='menu';showView('home',false)} // left through the main menu: it waits there
  else if(!restore(d)){G.mode='menu';showView('home',false)}
  dirty=true}
// read-only access to the game state for automated tests (only with #test in the URL)
// screenOf(id) = screen point of a country's label point, pick(x,y) = id of the country a click there would hit, ready = map data loaded and menu or round shown
// baseN = how often the base map was drawn, borders() = edges between two countries: ids, end points (numbers), middle p in map pixels
// silOf(id) = the silhouette of a country: number of rings, width and height in km
// proj / llOf = degrees ⇄ map pixels, setProj(k) = switch the projection without the settings (the only call that changes something)
if(location.hash==='#test')window.__wmg={G,byId,cur,get view(){return view},get cd(){return cd},get lon0(){return lon0},get ready(){return !!M&&C.length>0},
  screenOf:id=>{const c=byId[id];return[c.c[0]*view.k+view.x,c.c[1]*view.k+view.y]},pick:(x,y)=>pick(x,y)?.id??null,store:()=>store.get(),proj,llOf,get gridOn(){return gridOn},get llOn(){return llOn},setProj:k=>setProj(k),
  silOf:id=>{const g=silGeom(byId[id]);return{rings:g.r.length,w:(g.b[2]-g.b[0])*6371,h:(g.b[3]-g.b[1])*6371}},
  get baseN(){return baseN},
  borders:()=>{const g=edgeGeom(),o=g.a.map(()=>[]);g.he.forEach((e,h)=>o[e].push(g.own[g.ho[h]].id));
    return o.flatMap((id,e)=>id.length===2&&id[0]!==id[1]?[{id,ends:[g.a[e],g.b[e]],p:[(g.X[g.a[e]]+g.X[g.b[e]])/2,(g.Y[g.a[e]]+g.Y[g.b[e]])/2]}]:[])},
  get dots(){return{k:dotEnd(),wave:dotW.length>0}},
  net,get endI(){return endI},get ref(){return ref},mpRank:()=>mpRank().map(x=>({id:x.p.id,name:x.p.name,st:x.st}))};
const h=window.claude?.hot;h?.ready?h.ready(boot):boot(h?.data??{});
