// Drawing the map: colours, view (resize, fit, zoom, tween), fill colour per country, draw(), hit testing (pick).
function readColors(){const cs=getComputedStyle(document.documentElement);for(const k of['sea','land','off','hov','ok','bad','hi','edge','ink','sel','veil'])col[k]=cs.getPropertyValue('--'+k).trim();
  // resolve light-dark() via a probe element
  const p=document.createElement('i');document.body.appendChild(p);for(const k in col){p.style.color='var(--'+k+')';col[k]=getComputedStyle(p).color}p.remove();document.querySelector('meta[name=theme-color]').content=col.sea;dirty=true;hatchP=null;dispP=null;landP=null;if(silVis)silDraw()} // silVis, silDraw: game.js (readColors runs only after all scripts)
// diagonal hatching = far-away part of a country (overseas territory); tile has constant screen size
let hatchP=null;
function hatch(k){if(!hatchP){const t=document.createElement('canvas');t.width=t.height=Math.round(8*dpr);const g=t.getContext('2d');g.strokeStyle=col.edge;g.globalAlpha=.8;g.lineWidth=1.3*dpr;g.beginPath();const s=t.width;g.moveTo(-1,s+1);g.lineTo(s+1,-1);g.moveTo(-1,2*s+1);g.lineTo(2*s+1,-1);g.moveTo(-s-1,s+1);g.lineTo(s+1,-s-1);g.stroke();hatchP=ctx.createPattern(t,'repeat')}
  hatchP.setTransform(new DOMMatrix().scale(1/(dpr*k)));return hatchP}

// typing on phones (type mode, silhouette): the input stands at the top, see the end of game.css; wide = phone sideways, input in the left half
let kbH=0; // height covered by the keyboard, kbFit (input.js)
const typing=()=>active()&&(G.gm==='type'||G.gm==='sil'),topIn=()=>typing()&&matchMedia('(max-width:640px),(max-height:500px)').matches,
  topWide=()=>topIn()&&matchMedia('(min-width:560px) and (max-height:500px)').matches;
function resize(){const ow=cw,oh=ch;dpr=Math.min(devicePixelRatio||1,2.5);cw=innerWidth;ch=innerHeight;cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr);
  if(M){const nf_=Math.min(cw/M.W,ch/M.H0)*.98;
    // keep the map point that was in the middle of the screen in the middle; the keyboard coming or going does not change the zoom
    if(fitK){const mx=(ow/2-view.x)/view.k,my=(oh/2-view.y)/view.k;view.k=ow===cw&&TOUCH&&typing()?Math.max(view.k,nf_*.9):view.k*nf_/fitK;view.x=cw/2-mx*view.k;view.y=ch/2-my*view.k}
    fitK=nf_;clamp()}dirty=true}

function fitBox(b,pad=.06,anim_=true){const w=b[2]-b[0],h=b[3]-b[1];const ti=topIn(),tw=topWide(),topPad=ti?tw?12:$('prompt').getBoundingClientRect().bottom+8:64,x0=tw?cw/2:0,aw=cw-x0;
  const rv=G.gm==='rev'&&G.mode==='play';const botPad=ti?(tw?78:134)+kbH:rv?(cw<1180?270:215):(cw<=1048?170:120);const avH=Math.max(40,ch-topPad-botPad);
  let k=Math.min(aw/(w*(1+pad*2)),avH/(h*(1+pad*2)));k=Math.max(fitK*.9,Math.min(k,maxK()));
  const t={k,x:x0+aw/2-(b[0]+w/2)*k,y:topPad+avH/2-(b[1]+h/2)*k};
  if(typeof tipOff==='function'&&!tip.classList.contains('ok')&&!tip.classList.contains('bad'))tipOff(); // a name label would stay behind while the map moves away under it
  anim_?tween(t):(view=t,clamp(),dirty=true)}
// fits the view to region r; switches the central meridian first if r needs another one (setCenter keeps the place in the middle, so it still glides)
function fitRegion(r,anim_=true){setCenter(r);fitBox(regionBox(r),.06,anim_)}
function regionBox(r){if(r==='world'||r==='custom'&&!custom.length)return[0,0,M.W,M.H0];if(r!=='custom')return M.views[r];
  const v=custom.map(k=>M.views[k]);return[Math.min(...v.map(b=>b[0])),Math.min(...v.map(b=>b[1])),Math.max(...v.map(b=>b[2])),Math.max(...v.map(b=>b[3]))]}
function clamp(){const k=view.k;view.x=Math.min(cw/2,Math.max(cw/2-M.W*k,view.x));view.y=Math.min(ch/2,Math.max(ch/2-M.H*k,view.y))}
// deepest zoom: 32 × the fitted world, in the learn mode much deeper while one of the tiniest places is selected (Vatican: ~1 km);
// zoomK never zooms out by itself when the limit drops below the current zoom (the place was deselected), it only stops zooming in
const maxK=()=>fitK*(G.mode==='learn'&&sel?.fine?16000:32),zoomK=k=>Math.max(fitK*.9,Math.min(k,Math.max(maxK(),view.k)));
function zoomAt(f,sx,sy){const k=zoomK(view.k*f);const r=k/view.k;view.x=sx-(sx-view.x)*r;view.y=sy-(sy-view.y)*r;view.k=k;clamp();moved=true}
function tween(t,ms=380){const s={...view},t0=performance.now();anim=now=>{let p=Math.min(1,(now-t0)/ms);if(matchMedia('(prefers-reduced-motion:reduce)').matches)p=1;const e=1-(1-p)**3;
  const lk=Math.log(s.k)+(Math.log(t.k)-Math.log(s.k))*e;view.k=Math.exp(lk);
  const cx0=(cw/2-s.x)/s.k,cy0=(ch/2-s.y)/s.k,cx1=(cw/2-t.x)/t.k,cy1=(ch/2-t.y)/t.k;const cx=cx0+(cx1-cx0)*e,cy=cy0+(cy1-cy0)*e;
  view.x=cw/2-cx*view.k;view.y=ch/2-cy*view.k;clamp();moved=true;if(p>=1)anim=null}}

const active=()=>G.mode==='play'||G.mode==='pause';
function fillOf(c){if(c.sub&&!G.set.has(c.id))return fillOf(c.par); // territory outside its round: looks like its mother country
  if(!G.set.has(c.id))return col.off;
  if(flash[c.id]&&flash[c.id].t>performance.now())return flash[c.id].c;
  if(G.gm==='chain'&&active()){const i=G.path.indexOf(c.id);if(i>=0)return i===G.path.length-1?col.hi:col.ok}
  else{const s=G.st[c.id];if(s==='ok')return col.ok;if(s==='miss')return col.bad}
  if(G.gm==='rev'&&active()&&cur()===c)return col.hi;
  if(arm===c&&G.mode==='play')return col.hi;
  if(sel===c&&G.mode==='learn')return col.hi;
  if(hover===c&&(G.mode==='learn'||G.mode==='play'&&G.gm!=='rev'&&G.gm!=='blind'&&G.gm!=='type'&&G.gm!=='sil'))return col.hov;
  return G.mode==='learn'&&G.region!=='world'&&c.r!==G.region?col.off:col.land}
const blindOn=()=>G.gm==='blind'&&active(); // blind map round running: no borders, no markers for countries still to find
const markerOn=c=>G.set.has(c.id)&&Math.sqrt(c.a)*view.k<13&&!(blindOn()&&!G.st[c.id]);
// dot for a far-away part (learn mode) when it is small on screen: the smaller of its frame and its land (√2a ≈ the frame of a compact shape),
// so a scattered group of specks like the Azores gets one although its frame is large
const partDot=o=>Math.min(Math.max(o.b[2]-o.b[0],o.b[3]-o.b[1]),Math.sqrt(2*o.a))*view.k<9;

// ---- the base map (sea, countries, hatching, graticule, borders, selection) is drawn into a canvas of its own and only copied to the screen while the
// map moves: drawing 50 000 edges takes too long for every frame (without a graphics card 30–50 ms). It is drawn again when its content
// changed (dirty), when the screen reaches a part it does not hold, when the zoom is too far from its own, and sharp after zooming.
// base = {k, x, y: the view it was drawn for, mx, my: its margin around the screen, w, h: size (device pixels), r: the part of the map it holds}
const BASE_MARGIN=.25,BASE_MAX=16e6,BASE_ZOOM=1.6,BASE_WAIT=120; // margin per side (part of the screen), most pixels, furthest scaling, ms of rest before it gets sharp
const bcv=document.createElement('canvas'),bctx=bcv.getContext('2d',{alpha:false});
let base=null,baseN=0,lastV=null,moveT=0;
const visIn=r=>C.filter(c=>c.b[2]>=r[0]&&c.b[0]<=r[2]&&c.b[3]>=r[1]&&c.b[1]<=r[3]);
const gridNow=()=>gridOn&&G.mode==='learn'?gridGeom(gridStep()):null;
// can the stored base map fill the screen? Only the part of the screen with map on it counts (M.ext, plus the width of a line), the rest is sea
function baseOk(){if(!base)return false;const k=view.k,q=k/base.k,p=3/k,e=M.ext,r=base.r;
  if(q===1&&view.x===base.x&&view.y===base.y)return true;if(q>BASE_ZOOM||q<1/BASE_ZOOM)return false;
  return Math.max(-view.x/k,e[0]-p)>=r[0]&&Math.max(-view.y/k,e[1]-p)>=r[1]&&Math.min((cw-view.x)/k,e[2]+p)<=r[2]&&Math.min((ch-view.y)/k,e[3]+p)<=r[3]}
// margin = false: only the screen itself (nothing moves, e.g. hovering), so that costs no more than it has to
function drawBase(margin){const W=cv.width,H=cv.height,m=Math.max(0,Math.min(BASE_MARGIN,(Math.sqrt(BASE_MAX/(W*H))-1)/2)),fx=Math.floor(W*m),fy=Math.floor(H*m);
  if(bcv.width!==W+2*fx||bcv.height!==H+2*fy){bcv.width=W+2*fx;bcv.height=H+2*fy}
  const mx=margin?fx:0,my=margin?fy:0,w=W+2*mx,h=H+2*my,{k,x,y}=view;
  base={k,x,y,mx,my,w,h,r:[(-mx/dpr-x)/k,(-my/dpr-y)/k,((W+mx)/dpr-x)/k,((H+my)/dpr-y)/k]};baseN++;
  ctx=bctx;ctx.save();try{ctx.setTransform(1,0,0,1,0,0);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();ctx.fillStyle=col.sea;ctx.fillRect(0,0,w,h);
    ctx.setTransform(dpr*k,0,0,dpr*k,dpr*x+mx,dpr*y+my);baseMap(k,base.r)}finally{ctx.restore();ctx=scr}}
// the mouse went to another country: only the two whose colour changes are drawn again (drawHover), not the whole map
const hovD=[],HOV_PAD=4; // countries to draw again; px around their bounds (lines)
function setHover(c){if(c===hover)return;for(const x of[hover,c])if(x)hovD.push(x);hover=c}
function drawHover(){const{k,x,y,mx,my,w,h}=base,p=HOV_PAD*dpr,q=HOV_PAD/k;
  for(const c of new Set(hovD)){const b=c.b,x0=Math.max(0,Math.floor((b[0]*k+x)*dpr+mx-p)),y0=Math.max(0,Math.floor((b[1]*k+y)*dpr+my-p)),x1=Math.min(w,Math.ceil((b[2]*k+x)*dpr+mx+p)),y1=Math.min(h,Math.ceil((b[3]*k+y)*dpr+my+p));
    if(x0>=x1||y0>=y1)continue; // whole pixels: no seam at the edge of the clip
    ctx=bctx;ctx.save();try{ctx.setTransform(1,0,0,1,0,0);ctx.beginPath();ctx.rect(x0,y0,x1-x0,y1-y0);ctx.clip();ctx.fillStyle=col.sea;ctx.fillRect(x0,y0,x1-x0,y1-y0);
      ctx.setTransform(dpr*k,0,0,dpr*k,dpr*x+mx,dpr*y+my);const X=v=>((v-mx)/dpr-x)/k,Y=v=>((v-my)/dpr-y)/k;baseMap(k,[X(x0)-q,Y(y0)-q,X(x1)+q,Y(y1)+q])}finally{ctx.restore();ctx=scr}}}
// behind the main menu and the end screen: a small, dimmed and blurred copy of the map (#mbg), stretched over the screen; it covers the HUD, too. A CSS blur would be worked out
// again in every frame, as the pattern moves on top of it. Follows the map while one of them is open and until it has faded out (transition in game.css)
const BG_DIV=3,BG_FADE=450,bgCv=$('mbg'),bgCtx=bgCv.getContext('2d',{alpha:false}),bgS=document.createElement('canvas'),bgSx=bgS.getContext('2d',{alpha:false});let bgT=-Infinity,bgOld=true; // scale 1:3, last moment one of them was open, the copy is out of date
const bgUp=()=>!$('menu').hidden||!$('end').hidden;
function bgStale(now){if(!bgUp())return false;bgT=now;return bgOld}
function drawBg(now){if(!bgUp()&&now-bgT>BG_FADE){bgOld=true;return}
  const w=Math.ceil(cw/BG_DIV),h=Math.ceil(ch/BG_DIV);if(bgCv.width!==w||bgCv.height!==h){bgCv.width=bgS.width=w;bgCv.height=bgS.height=h}
  bgSx.imageSmoothingQuality='high';bgSx.drawImage(cv,0,0,w,h);
  // blur: the mean of the copy and its 8 shifts by one pixel, about 3 px on the screen (Safari has no filter for canvases)
  [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].forEach(([x,y],i)=>{bgCtx.globalAlpha=1/(i+1);bgCtx.drawImage(bgS,x,y)});bgCtx.globalAlpha=1;bgCtx.fillStyle=col.veil;bgCtx.fillRect(0,0,w,h);bgOld=false}
// copies the base map to the screen: shifted by whole pixels (stays sharp), scaled while zooming
function putBase(){const q=view.k/base.k;ctx.setTransform(1,0,0,1,0,0);
  let x=(view.x-base.x*q)*dpr-base.mx*q,y=(view.y-base.y*q)*dpr-base.my*q;if(q===1){x=Math.round(x);y=Math.round(y)}
  if(x>0||y>0||x+base.w*q<cv.width||y+base.h*q<cv.height){ctx.fillStyle=col.sea;ctx.fillRect(0,0,cv.width,cv.height)}
  ctx.drawImage(bcv,0,0,base.w,base.h,x,y,base.w*q,base.h*q)}
// blind map: the land of the countries still to find as one path per colour, without the edges they share, so nothing of a border is drawn at all
// (filling them one by one leaves a hairline between neighbours, and a line drawn over it shows as a bump where it reaches the coast).
// {fill: colour → path, line: colour → path: islands too small for a fill alone, and the edge between two colours (in / outside the round)}
// Kept until another country is answered, or the round, the projection or the colours change
let landP=null;
function landPaths(){const g=edgeGeom(),cnt=Object.keys(G.st).length;if(landP&&landP.g===g&&landP.st===G.st&&landP.cnt===cnt&&landP.set===G.set)return landP;
  const{X,Y,a,b,he,hd,ho}=g,col_=g.own.map(c=>G.st[c.id]?null:fillOf(c)),fill=new Map(),line=new Map(),seen=new Uint8Array(a.length);
  const lineOf=f=>{let P=line.get(f);if(!P)line.set(f,P=new Path2D());return P};
  for(const f of new Set(col_)){if(!f)continue;
    // what is left of each edge once both directions cancel out; the rest always closes to rings: walk along them
    const sum=new Int8Array(a.length),head=new Int32Array(X.length).fill(-1),to=[],nx=[],P=new Path2D();
    for(let h=0;h<he.length;h++)if(col_[ho[h]]===f)sum[he[h]]+=hd[h];
    for(let e=0;e<sum.length;e++){const s=sum[e];if(!s)continue;const p=s>0?a[e]:b[e],q=s>0?b[e]:a[e];
      for(let i=Math.abs(s);i--;){to.push(q);nx.push(head[p]);head[p]=to.length-1}
      if(seen[e]){const L=lineOf(f);L.moveTo(X[p],Y[p]);L.lineTo(X[q],Y[q])}seen[e]=1}
    for(let v=0;v<X.length;v++)while(head[v]>=0){P.moveTo(X[v],Y[v]);for(let p=v;head[p]>=0;){const i=head[p];head[p]=nx[i];p=to[i];P.lineTo(X[p],Y[p])}P.closePath()}
    fill.set(f,P)}
  for(const{c,v}of g.small){if(G.st[c.id])continue;const L=lineOf(fillOf(c));v.forEach((p,i)=>i?L.lineTo(X[p],Y[p]):L.moveTo(X[p],Y[p]));L.closePath()}
  return landP={g,st:G.st,cnt,set:G.set,fill,line}}
// all = the content changed, not only the view (dirty)
function draw(now,all=true){
  if(!M){ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=col.sea;ctx.fillRect(0,0,cw,ch);hovD.length=0;drawBg(now);return}
  const mv_=!lastV||lastV.k!==view.k||lastV.x!==view.x||lastV.y!==view.y;if(mv_){lastV={...view};moveT=now}
  if(all||!baseOk()||hovD.length&&base.k!==view.k)drawBase(mv_);else if(hovD.length)drawHover();else if(base.k!==view.k&&!anim&&now-moveT>BASE_WAIT)drawBase(true);
  hovD.length=0;putBase();if(base.k!==view.k)moved=true; // still scaled: come back until it is sharp
  overlay(now);drawBg(now)}
function baseMap(k,gvb){const[vx0,vy0,vx1,vy1]=gvb,vis=visIn(gvb),bl=blindOn();
  const grid=gridNow();if(grid)drawGrid(grid,k,gvb,true); // graticule over the sea: the countries cover it
  // blind map: first the countries already answered (a mother country's shape holds its far-away parts, which may still be open), then the rest as one piece
  for(const c of vis)if(!bl||G.st[c.id]||c.ll){ctx.fillStyle=fillOf(c);ctx.fill(c.P)}
  if(bl){const l=landPaths();for(const[f,P]of l.fill){ctx.fillStyle=f;ctx.fill(P)}
    ctx.lineJoin='round';ctx.lineWidth=1.2/k;for(const[f,P]of l.line){ctx.strokeStyle=f;ctx.stroke(P)}}
  // learn mode: far-away parts belong to the continent they lie on, not to their country's
  if(G.mode==='learn'&&G.region!=='world')for(const c of vis)if(c.o.length&&sel!==c&&hover!==c)for(const o of c.o){ctx.fillStyle=o.r===G.region?col.land:col.off;ctx.fill(o.P)}
  if(ovShow){ctx.fillStyle=hatch(k);for(const o of ovShow.o)ctx.fill(o.P);for(const t of ovTerr)if(!NO_HATCH.has(t.id))ctx.fill(t.P)}
  // disputed areas: whole entries, then the zones cut out of the countries they lie in
  // (not on the blind map: the hatching would outline Kosovo, the Krim …)
  if(!bl){ctx.fillStyle=dispHatch(k);for(const c of vis)if(DISP[c.id])ctx.fill(c.P);
  for(const z of ZONES){if(z.b[2]<vx0||z.b[0]>vx1||z.b[3]<vy0||z.b[1]>vy1)continue;ctx.save();ctx.clip(z.P);for(const id of z.of)if(byId[id])ctx.fill(byId[id].P);ctx.restore()}}
  if(grid)drawGrid(grid,k,gvb,false); // graticule on land, under the borders
  ctx.lineJoin='round';ctx.strokeStyle=col.edge;ctx.lineWidth=Math.min(1.1,.55+k/fitK*.05)/k;
  for(const c of vis)if(!bl||G.st[c.id])ctx.stroke(c.P); // blind map: borders only of the countries already answered
  for(const c of vis)if(!c.sub)for(const x of[c,...c.o])if(x.fine)fineDraw(c,x,k,bl);
  if(sel&&G.mode==='learn'){ctx.lineWidth=2.5/k;ctx.strokeStyle=col.sel;ctx.stroke(sel.P)}
  if(arm&&G.mode==='play'){ctx.lineWidth=2.5/k;ctx.strokeStyle=col.sel;ctx.stroke(arm.P)}}
// dark text with a white rim, readable on every map colour (font and alignment are set before) · ring around a small place
function haloText(t,x,y){ctx.lineWidth=4;ctx.strokeStyle='rgba(255,255,255,.92)';ctx.strokeText(t,x,y);ctx.fillStyle='#0c1033';ctx.fillText(t,x,y)}
function ring(x,y){ctx.beginPath();ctx.arc(x,y,6,0,7);ctx.lineWidth=2.5;ctx.strokeStyle=col.hi;ctx.stroke();ctx.lineWidth=1;ctx.strokeStyle=col.edge;ctx.stroke()}
// everything of constant screen size on top of the base map, drawn in every frame: circles, pulse, names, pins, degree labels
function overlay(now){const k=view.k,gvb=[-view.x/k,-view.y/k,(cw-view.x)/k,(ch-view.y)/k],vis=visIn(gvb),grid=gridNow();
  ctx.setTransform(dpr,0,0,dpr,0,0);
  for(const c of vis){if(!markerOn(c))continue;const x=c.c[0]*k+view.x,y=c.c[1]*k+view.y;
    const isSel=sel===c&&G.mode==='learn'||arm===c&&G.mode==='play';ctx.beginPath();ctx.arc(x,y,isSel?9:hover===c?7:5.5,0,7);ctx.fillStyle=fillOf(c);ctx.fill();ctx.lineWidth=isSel?3:1.5;ctx.strokeStyle=isSel?col.sel:col.edge;ctx.stroke()}
  // learn mode: far-away parts too small to see (Mayotte, Osterinsel …) get a dot like the small countries
  if(G.mode==='learn')for(const c of vis)if(c.o.length&&G.set.has(c.id))for(const o of c.o){if(!partDot(o))continue;const x=o.c[0]*k+view.x,y=o.c[1]*k+view.y,isSel=sel===c;
    ctx.beginPath();ctx.arc(x,y,isSel?7:hover===c?6:4.5,0,7);ctx.fillStyle=isSel?col.hi:hover===c?col.hov:G.region!=='world'&&o.r!==G.region?col.off:col.land;ctx.fill();
    ctx.lineWidth=isSel?2.5:1.5;ctx.strokeStyle=isSel?col.sel:col.edge;ctx.stroke()}
  if(pulse&&pulse.end>now){const c=pulse.c,x=c.c[0]*k+view.x,y=c.c[1]*k+view.y,p=((now-pulse.s)%900)/900;
    ctx.beginPath();ctx.arc(x,y,8+p*34,0,7);ctx.lineWidth=3;ctx.strokeStyle=pulse.col||col.bad;ctx.globalAlpha=1-p;ctx.stroke();ctx.globalAlpha=1}
  // names of the far-away parts of the country whose info card is open
  ctx.font='600 12px Geist,system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  if(ovShow){const c=ovShow,used=[];ctx.setTransform(dpr,0,0,dpr,0,0);
    for(const o of[...c.o,...ovTerr]){const ob=o.sp?o.sp.main:o.b,oc=ob.c||[(ob[0]+ob[2])/2,(ob[1]+ob[3])/2],sx0=oc[0]*k+view.x,sy=oc[1]*k+view.y,hh=o.sp?0:(ob[3]-ob[1])*k/2; // scattered: name and ring at the main island, not below the bounds of the whole group
      const sx=o.sp&&!TOUCH?Math.min(cw-70,Math.max(70,sx0)):sx0; // scattered: the group may lie at the very edge of the map, keep its name on screen (not on phones: there it would stick to the edge while the map moves)
      // scattered territory: a ring on every island group, the name only at the main one
      if(o.sp)for(const g of o.sp.ring){const gx=g.c[0]*k+view.x,gy=g.c[1]*k+view.y;if(g===ob||gx<-20||gx>cw+20||gy<-20||gy>ch+20)continue;
        ring(gx,gy)}
      if(TOUCH?sx<0||sx>cw||sy<0||sy>ch:sx<-120||sx>cw+120||sy<-40||sy>ch+40)continue; // phones: ring and name only while the place itself is on screen
      if(o.sp||Math.max(ob[2]-ob[0],ob[3]-ob[1])*k<9){ring(sx,sy)}
      const y=sy+Math.max(hh,6)+14;ctx.font='600 12px Geist,system-ui,sans-serif';const w=Math.max(ctx.measureText(o.n).width,50)/2+4;
      if(used.some(u=>Math.abs(u[0]-sx)<w+u[2]&&Math.abs(u[1]-y)<28))continue;used.push([sx,y,w]);
      haloText(o.n,sx,y);ctx.font='500 11px Geist,system-ui,sans-serif';haloText(o.id?o.st:pieceSt(o,c),sx,y+13)}}
  // learn mode, a scattered territory / island state is selected (click on its dot): a ring on each of its island groups, like the list in the mother country's card
  if(G.mode==='learn'&&sel&&sel.sp&&!ovTerr.includes(sel)){ctx.setTransform(dpr,0,0,dpr,0,0);
    for(const g of sel.sp.ring){if(g===sel.sp.main||Math.max(g[2]-g[0],g[3]-g[1])*k>40)continue;const gx=g.c[0]*k+view.x,gy=g.c[1]*k+view.y;if(gx<-20||gx>cw+20||gy<-20||gy>ch+20)continue;
      ring(gx,gy)}}
  // chain: names of the countries on the path
  if(G.gm==='chain'&&active()){ctx.font='700 13px Geist,system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
    for(const id of G.path){const c=byId[id],x=c.c[0]*k+view.x,y=c.c[1]*k+view.y-(markerOn(c)?14:0);
      haloText(c.n,x,y)}}
  // blind map: last answer (dashed line from the pin to the nearest point of the country + distance), then the pin being placed
  if(G.gm==='blind'&&active()){const S=p=>[p[0]*k+view.x,p[1]*k+view.y];
    if(shot&&now-shot.t<SHOT_MS){const a=Math.min(1,(SHOT_MS-(now-shot.t))/600),p=S(shot.p);ctx.globalAlpha=a;
      if(shot.q){const q=S(shot.q);ctx.setLineDash([6,5]);ctx.lineWidth=2.5;ctx.strokeStyle=col.sel;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();ctx.setLineDash([]);
        ctx.beginPath();ctx.arc(q[0],q[1],4,0,7);ctx.fillStyle=col.bad;ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle=col.sel;ctx.stroke();
        const lx=(p[0]+q[0])/2,ly=(p[1]+q[1])/2-12,t=nf(Math.round(shot.d))+' km';ctx.font='700 13px Geist,system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
        haloText(t,lx,ly)}
      drawPin(p,shot.ok?col.ok:col.bad);ctx.globalAlpha=1}
    if(pin)drawPin(S(pin),col.hi)}
  if(grid)gridLabels(grid,k,gvb);
}
// the tiniest places (fine, see setProj): the map shape (P0, a few points) is painted over in the colour around it, then the detailed outline
// goes on top. Around = FINE_HOST, the neighbour whose land the map shape mostly lies on (Monaco's blob lies on French land), else the sea
// (Gibraltar's triangle reaches into the sea; the islands). The wide stroke also covers the map shape's line in the neighbour's border. x = the country c itself or one of its far-away parts (Réunion)
const FINE_HOST={VA:'IT',SM:'IT',MC:'FR'};
function fineDraw(c,x,k,bl){const w=ctx.lineWidth,host=x===c&&byId[FINE_HOST[c.id]],around=host?fillOf(host):col.sea;
  if(bl&&host&&!G.st[c.id]&&!G.st[host.id])return; // blind map: part of the land around it (landPaths), its line would show at the coast
  ctx.fillStyle=ctx.strokeStyle=around;ctx.lineWidth=w*2.5;ctx.fill(x.P0);ctx.stroke(x.P0);
  if(!('own' in x))x.own=x===c?c:C.find(s=>s.sub&&s.src===x)||null; // far-away part: its own target in the rounds (Réunion = FR-4)
  let f=x.own?fillOf(x.own):fillOf(c);if(x!==c&&G.mode==='learn'&&G.region!=='world'&&sel!==c&&hover!==c)f=x.r===G.region?col.land:col.off;
  ctx.fillStyle=f;ctx.fill(x.P);
  if(ovShow===c&&x!==c||ovTerr.includes(x)&&!NO_HATCH.has(x.id)){ctx.fillStyle=hatch(k);ctx.fill(x.P)}
  ctx.lineWidth=w;const st=x.own||c;ctx.strokeStyle=bl&&!G.st[st.id]?f:col.edge;ctx.stroke(x.P)}

// ---- graticule (learn mode, legend "Coordinates"): the finest step whose lines lie at least 70 px apart on the equator
function gridStep(){const a=proj(lon0,0),b=proj(lon0+1,0),px=(b[0]-a[0])*view.k;return GRID_STEPS.findLast(s=>s*px>=70)||GRID_STEPS[0]}
// colour of the lines over the sea: land or border colour, whichever stands out more from the sea (the default palette has borders in the sea colour); rgbHex: menu.js
function gridSea(){const s=lum(rgbHex(col.sea)),d=c=>Math.abs(lum(rgbHex(c))-s);return d(col.land)>=d(col.edge)?col.land:col.edge}
const onView=(b,vb)=>b[2]>=vb[0]&&b[0]<=vb[2]&&b[3]>=vb[1]&&b[1]<=vb[3];
// one path of the pieces on screen (vb = visible map rectangle) of the lines that pass `ok`: at 1° the whole grid has ~90 000 points
function gridPath(g,vb,ok){ctx.beginPath();for(const l of g.lines){if(!ok(l))continue;const p=l.pts;
  for(const c of l.ch){if(!onView(c.b,vb))continue;ctx.moveTo(p[c.i][0],p[c.i][1]);for(let n=c.i+1;n<=c.j;n++)ctx.lineTo(p[n][0],p[n][1])}}}
// lines: faint grid, equator and prime meridian stronger, tropics and polar circles dashed. Two passes, no clip (a clip to all the land costs
// as much as filling it, every frame): sea = before the countries are filled, in a colour that stands out from the sea (only the sea keeps it);
// then the border colour over everything, which on land shows as it is and over the sea only dims the first pass a little.
// The sea pass is left out when its colour is the border colour anyway.
const GRID_A={land:[.32,.55,.5],sea:[.5,.9,.8]}; // alpha of normal lines, equator / prime meridian, circles
function drawGrid(g,k,vb,sea){const c=sea?gridSea():col.edge;if(sea&&c===col.edge)return;const a=GRID_A[sea?'sea':'land'];
  ctx.save();ctx.lineJoin='round';ctx.strokeStyle=c;
  ctx.globalAlpha=a[0];ctx.lineWidth=1/k;gridPath(g,vb,l=>!l.s||l.s==='edge');ctx.stroke();
  ctx.globalAlpha=a[1];ctx.lineWidth=1.6/k;gridPath(g,vb,l=>l.s==='eq');ctx.stroke();
  ctx.globalAlpha=a[2];ctx.lineWidth=1.2/k;ctx.setLineDash([6/k,4/k]);gridPath(g,vb,l=>l.s==='cir');ctx.stroke();
  ctx.restore()}
// degree labels in screen pixels: parallels at the left edge, meridians at the top edge, each where the line crosses
// that edge (or at its own end, when the map ends before the edge). No label under a panel of the HUD.
const GRID_HUD=['brand','lg','act','zoom','info','prompt','coord','dblHint'];
// their rectangles, read again only when one of them changes size, shows or hides (reading them every frame forces a layout)
let hudR=null;{const ro=new ResizeObserver(()=>{hudR=null;moved=true});for(const id of GRID_HUD)if($(id))ro.observe($(id));addEventListener('resize',()=>hudR=null)}
const hudRects=()=>hudR||(hudR=GRID_HUD.map(id=>$(id)?.getBoundingClientRect()).filter(r=>r&&r.width>0)); // hidden panels have an empty rect
function gridLabels(g,k,vb){ctx.setTransform(dpr,0,0,dpr,0,0);const hud=hudRects(),used=[];
  const free=(x0,y0,x1,y1)=>!hud.some(r=>x1>r.left-4&&x0<r.right+4&&y1>r.top-4&&y0<r.bottom+4)&&!used.some(u=>x1>u[0]&&x0<u[2]&&y1>u[1]&&y0<u[3]);
  ctx.font='600 11px Geist,system-ui,sans-serif';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=3.5;ctx.strokeStyle='rgba(255,255,255,.92)';ctx.fillStyle='#0c1033';ctx.textAlign='left';
  const E=6,X=q=>q[0]*k+view.x,Y=q=>q[1]*k+view.y; // E = distance of the label line from the screen edge
  for(const l of g.lines){if(l.s==='edge'||l.s==='cir')continue;
    const p=l.pts,ax=l.m?Y:X,last=p.length-1;let at=null;
    // first crossing of the edge line (x = E for parallels, y = E for meridians), only in the pieces on screen;
    // meridians run south → north, so walk them backwards
    for(let ci=0;ci<l.ch.length&&!at;ci++){const c=l.ch[l.m?l.ch.length-1-ci:ci];if(!onView(c.b,vb))continue;
      for(let n=0;n<c.j-c.i&&!at;n++){const A=p[l.m?c.j-n:c.i+n],B=p[l.m?c.j-n-1:c.i+n+1],a0=ax(A)-E,b0=ax(B)-E;
        if(a0*b0<=0&&a0!==b0){const t=a0/(a0-b0);at=[X(A)+(X(B)-X(A))*t,Y(A)+(Y(B)-Y(A))*t]}}}
    if(!at){const e=p[l.m?last:0];if(ax(e)>E)at=[X(e),Y(e)]} // the map ends inside the screen: label at the end of the line
    if(!at||at[0]<-1||at[0]>cw+1||at[1]<-1||at[1]>ch+1)continue;
    const t=l.v===0||Math.abs(l.v)===180?Math.abs(l.v)+'°':nf(Math.abs(l.v))+'° '+tx(l.m?(l.v<0?'co.w':'co.e'):(l.v<0?'co.s':'co.n')),w=ctx.measureText(t).width;
    // parallels: text right of the edge, just above the line; meridians: text below the edge, just right of the line
    const x=l.m?at[0]+4:Math.max(at[0],E)+2,y=l.m?Math.max(at[1],E)+8:at[1]-8;
    if(x+w>cw-4||y>ch-8||!free(x-2,y-8,x+w+2,y+8))continue;used.push([x-2,y-8,x+w+2,y+8]);
    ctx.strokeText(t,x,y);ctx.fillText(t,x,y)}}
// map pin: needle tip at p (screen pixels)
function drawPin(p,fill){const[x,y]=p;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x-2,y-8,x-9,y-12,x-9,y-19);ctx.arc(x,y-19,9,Math.PI,0);ctx.bezierCurveTo(x+9,y-12,x+2,y-8,x,y);ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=col.sel;ctx.stroke();ctx.beginPath();ctx.arc(x,y-19,3.2,0,7);ctx.fillStyle=col.sel;ctx.fill()}

function pick(sx,sy){if(!M)return null;let best=null,bd=14;
  for(const c of C){if(!markerOn(c))continue;const d=Math.hypot(c.c[0]*view.k+view.x-sx,c.c[1]*view.k+view.y-sy);if(d<bd){bd=d;best=c}}
  if(G.mode==='learn')for(const c of C)if(c.o.length&&G.set.has(c.id))for(const o of c.o){if(!partDot(o))continue;const d=Math.hypot(o.c[0]*view.k+view.x-sx,o.c[1]*view.k+view.y-sy);if(d<bd){bd=d;best=c}}
  if(best)return best;
  const at=(px,py)=>{const mx=(px-view.x)/view.k,my=(py-view.y)/view.k,pad=1/view.k;let other=null;
    // PK = territories first (they lie inside their mother country's shape); outside their round they count as the mother country
    for(const c of PK){if(c.sub&&!G.set.has(c.id))continue;if(mx<c.b[0]-pad||mx>c.b[2]+pad||my<c.b[1]-pad||my>c.b[3]+pad)continue;if(hit.isPointInPath(c.P,mx,my)){if(G.set.has(c.id))return c;other=other||c}}return other};
  let c=at(sx,sy);if(c)return c;
  for(const r of[6,12])for(let i=0;i<8;i++){c=at(sx+r*Math.cos(i*Math.PI/4),sy+r*Math.sin(i*Math.PI/4));if(c&&G.set.has(c.id))return c}
  return null}
