// Geography: far-away part outlines, disputed areas, projections (Mercator, Winkel Tripel, Equal Earth) and re-projecting the map data.
// Far-away parts that the map simplification collapsed to points or cut down to a triangle:
// outlines from the real coastlines, projected like the map (Mercator, rotated 11°, fitted to 2000 px; see proj()).
// Only used while the part in the data has fewer points than the outline here, so a more detailed map build wins automatically.
// The data's "Juan-Fernández-Inseln" piece is in fact Salas y Gómez (next to Easter Island); here they sit where they belong.
const PART_FIX={
  // approximate outlines (the data holds a triangle and a point): Sint Eustatius ~8×4 km, Saba ~4 km across
  'Sint Eustatius':'M589.18,821.37L589.19,821.32L589.15,821.26L589.10,821.20L589.04,821.15L588.96,821.11L588.90,821.12L588.87,821.15L588.86,821.19L588.87,821.25L588.92,821.31L588.99,821.36L589.06,821.37L589.13,821.38Z',
  'Saba':'M587.70,820.40L587.69,820.35L587.65,820.32L587.61,820.31L587.57,820.30L587.52,820.31L587.49,820.35L587.49,820.40L587.50,820.44L587.52,820.49L587.57,820.51L587.61,820.50L587.65,820.48L587.68,820.45Z',
  'Mayotte':'M1189.44,990.76L1189.77,990.87L1189.94,991.10L1190.05,991.39L1190.16,991.56L1189.94,991.84L1190.10,992.19L1190.00,992.53L1189.77,992.76L1189.55,992.64L1189.49,992.30L1189.27,992.07L1189.11,991.67L1189.11,991.21L1189.27,990.93ZM1190.38,991.50L1190.55,991.56L1190.49,991.73L1190.33,991.67Z',
  'Osterinsel':'M330.86,1077.03L331.08,1076.59L331.20,1076.22L331.64,1076.34L332.08,1076.47L331.98,1076.72L331.48,1076.91L331.08,1077.09Z',
  'Juan-Fernández-Inseln':'M500.20,1118.69L500.59,1118.49L501.09,1118.42L501.31,1118.56L500.98,1118.76L500.48,1118.88ZM489.87,1119.42L490.14,1119.22L490.32,1119.49L490.09,1119.69Z',
  'Martinique':'M598.98,836.35L599.20,836.38L599.37,836.40L599.64,836.61L599.81,836.75L600.03,836.86L600.14,837.01L600.42,836.95L600.71,836.89L600.53,837.06L600.31,837.18L600.37,837.38L600.37,837.49L600.53,837.67L600.59,837.84L600.76,838.04L600.87,838.25L600.98,838.48L600.87,838.76L600.76,838.99L600.70,839.14L600.59,838.99L600.65,838.84L600.71,838.70L600.54,838.70L600.37,838.73L600.09,838.70L599.87,838.73L599.65,838.70L599.48,838.58L599.53,838.38L599.65,838.21L599.75,838.27L599.92,838.18L599.98,837.95L599.81,837.92L599.59,837.95L599.42,837.84L599.20,837.72L599.09,837.55L598.98,837.32L598.98,837.15L598.87,836.92L598.75,836.81L598.70,836.58L598.81,836.40Z',
  // Basse-Terre, Grande-Terre, Marie-Galante, La Désirade, Les Saintes
  'Guadeloupe':'M595.76,827.75L595.59,827.98L595.59,828.16L595.59,828.56L595.64,828.91L595.70,829.14L595.70,829.55L595.92,829.92L596.09,830.18L596.37,830.09L596.65,829.89L596.87,829.60L596.81,829.32L596.82,829.14L596.70,828.80L596.87,828.62L596.93,828.48L596.70,828.33L596.48,828.33L596.26,828.10L596.09,827.96ZM596.93,828.48L597.04,828.53L597.26,828.71L597.53,828.68L597.87,828.59L598.20,828.50L598.48,828.45L598.87,828.41L598.98,828.45L598.87,828.33L598.48,828.21L598.04,827.98L597.76,827.57L597.53,827.23L597.42,826.94L597.20,827.12L597.09,827.29L597.04,827.46L597.26,827.69L597.37,827.92L597.20,828.16L597.03,828.33ZM598.14,829.95L598.48,829.84L598.82,829.84L598.92,830.18L598.87,830.41L598.65,830.64L598.26,830.59L598.09,830.29ZM599.32,828.13L599.53,827.98L599.81,827.89L599.97,827.92L599.93,828.07L599.59,828.19ZM596.48,830.61L596.75,830.59L596.82,830.73L596.53,830.76Z',
  'Prince-Edward-Inseln':'M1147.78,1215.54L1148.10,1215.13L1148.72,1215.05L1149.27,1215.37L1149.32,1215.94L1148.88,1216.35L1148.21,1216.27L1147.83,1215.94ZM1149.44,1213.44L1149.82,1213.27L1150.00,1213.59L1149.72,1213.83Z'};
// ---- disputed areas: shown with a light hatching (opposite direction to the far-away parts) and a note in the info card.
// Criterion: no internationally agreed status – states recognised only in part, breakaway regions, annexed or occupied
// areas whose sovereignty the UN sees otherwise. Mere claims on an established administration (Falklands, Gibraltar …) are not marked.
// The map itself shows who controls the area on the ground (Natural Earth); the notes say how it is seen internationally.
const DISP={XK:1,TW:1,PS:1,EH:1}; // texts: disp.<id> in lang/*.js
// zone texts: z.<k>.n / z.<k>.t in lang/*.js (getters are added in initZones)
// parts of countries: rough outline in lon/lat; the hatching is cut to it and drawn only over the countries in "of"
// ("also": countries whose info card mentions the zone too, e.g. Ukraine for the Krim drawn as part of Russia)
const ZONES=[
  {k:'crimea',of:['RU'],also:['UA'],
   ll:[[32,46.5],[35.6,46.5],[36.6,45.5],[36.6,44],[32,44]]},
  {k:'donbas',of:['UA'],
   ll:[[31.9,46.2],[32.6,46.9],[33.2,47.3],[33.9,47.65],[34.6,47.9],[35.3,48.1],[36.2,48],[36.6,48.3],[37.1,49.1],[37.9,49.25],[38,49.9],[38.3,50.2],[40.5,50.2],[40.5,46.6],[37,46.5],[35,46.2],[33.5,45.9]]},
  {k:'golan',of:['IL'],also:['SY'],
   ll:[[35.64,33.33],[35.82,33.33],[35.95,33.1],[35.9,32.72],[35.62,32.68],[35.6,32.9]]},
  {k:'kashmir',of:['IN','PK','CN'],
   ll:[[73.5,32.9],[74.6,32.5],[75.4,32.25],[75.9,32.8],[76.8,32.9],[77.8,32.6],[79.3,32.5],[79.5,33.2],[80.3,35.3],[80.2,35.9],[78,36.3],[76.5,36.6],[75.4,37],[74.5,37.1],[73,36.8],[72.5,36.2],[72.5,35.3],[73.3,34.4],[73.4,33.6]]},
  {k:'ncyprus',of:['CY'],
   ll:[[32.8,35.8],[32.8,35.12],[33.2,35.16],[33.36,35.17],[33.6,35.13],[33.9,35.07],[34.1,35],[34.7,35],[34.7,35.8]]},
  {k:'somaliland',of:['SO'],
   ll:[[42.5,12],[49.1,11.6],[49.1,9.5],[48,8],[46,8],[42.5,8]]},
  {k:'abkhazia',of:['GE'],
   ll:[[39.9,43.7],[42.2,43.6],[42.15,43],[41.95,42.75],[41.75,42.6],[41.55,42.4],[40,42.9]]},
  {k:'sossetia',of:['GE'],
   ll:[[43.4,42.65],[44.6,42.75],[44.5,42.15],[43.9,42.05],[43.5,42.25]]},
  {k:'transnistria',of:['MD'],
   ll:[[28.5,48.2],[29.3,48.05],[29.9,47.45],[30.15,46.85],[29.95,46.5],[29.55,46.75],[29.4,46.85],[29.1,47.3],[28.8,47.7],[28.5,48]]}];
// ---- projections. map.js holds the shapes as Mercator pixels (rotated 11°, 2000 px wide); setProj() re-projects everything
// through lon/lat, so the player can pick the projection in the settings. Each PJ entry: (λ, φ in rad, relative to the 11° meridian) → [x, y], y up.
const E3=Math.sqrt(3)/2;
const PJ={
  merc:(l,p)=>[l,Math.log(Math.tan(Math.PI/4+p/2))],
  wt:(l,p)=>{const c=Math.cos(p),a=Math.acos(c*Math.cos(l/2)),s=a?Math.sin(a)/a:1;return[c*Math.sin(l/2)/s+l/Math.PI,.5*(p+Math.sin(p)/s)]}, // Winkel Tripel
  ee:(l,p)=>{const t=Math.asin(E3*Math.sin(p)),t2=t*t,t6=t2*t2*t2;return[l*Math.cos(t)/(E3*(1.340264+3*-.081106*t2+t6*(7*.000893+9*.003796*t2))),t*(1.340264-.081106*t2+t6*(.000893+.003796*t2))]} // Equal Earth
};
const PROJS=Object.keys(PJ),PB={S:318.31764162685533,x:999.9891998801712,y:919.9607670110694}; // PB: fit of the stored Mercator data
let pj='merc',PS=PB.S,PX=PB.x,PY=PB.y; // current projection and its fit: pixel = [PS·x+PX, −PS·y+PY]
// central meridian of the map: 11° (cut at −169°, through the Bering Strait) or 150° for Oceania (cut at −30°, in the Atlantic),
// so French Polynesia, the Cook Islands and Pitcairn are not cut off at the left edge. The data stays relative to 11°.
const LON0=11,LON_PAC=150;let lon0=LON0;
const DEG=Math.PI/180,wrapPi=l=>l>Math.PI?l-2*Math.PI:l<=-Math.PI?l+2*Math.PI:l;
// Pacific centre for Oceania and for own picks of Oceania (with Asia at most); everything else keeps the usual map
const centerFor=r=>r==='oc'||r==='custom'&&custom.includes('oc')&&custom.every(k=>k==='oc'||k==='as')?LON_PAC:LON0;
// re-projects the map when the region needs another central meridian; true = changed. The place in the middle of the screen stays there
// (same zoom), so the camera can glide from it to the new region instead of jumping
function setCenter(r){const l=centerFor(r);if(l===lon0||!C.length)return false;
  const[a,p]=unproj((cw/2-view.x)/view.k,(ch/2-view.y)/view.k),lon=Math.max(-Math.PI,Math.min(Math.PI,a))/DEG+lon0,lat=p/DEG;
  lon0=l;setProj(pj,false);anim=null;fitK=0;resize();
  const q=proj(lon,lat);view.x=cw/2-q[0]*view.k;view.y=ch/2-q[1]*view.k;clamp();dirty=true;return true}
if(PJ[PREFS.proj])pj=PREFS.proj;
// lon/lat → map pixels in the current projection
function proj(lon,lat){const q=PJ[pj](wrapPi((lon-lon0)*DEG),lat*DEG);return[PS*q[0]+PX,-PS*q[1]+PY]}
// map pixels → [λ, φ] (rad, λ relative to the current central meridian lon0, like PJ): Mercator directly, the others by Newton's method
function unproj(px,py){const x=(px-PX)/PS,y=-(py-PY)/PS,f=PJ[pj],cl=(v,m)=>Math.max(-m,Math.min(m,v));
  if(pj==='merc')return[x,2*Math.atan(Math.exp(y))-Math.PI/2];
  let l=cl(x,Math.PI),p=cl(y,1.5);const h=1e-5;
  for(let i=0;i<30;i++){const q=f(l,p),ex=q[0]-x,ey=q[1]-y;if(Math.abs(ex)+Math.abs(ey)<1e-10)break;
    const a=f(l+h,p),b=f(l,p+h),j11=(a[0]-q[0])/h,j12=(b[0]-q[0])/h,j21=(a[1]-q[1])/h,j22=(b[1]-q[1])/h,det=j11*j22-j12*j21;if(!det)break;
    l=cl(l-(j22*ex-j12*ey)/det,Math.PI);p=cl(p-(j11*ey-j21*ex)/det,1.56)}
  return[l,p]}
const havKm=(l1,p1,l2,p2)=>{const s=Math.sin((p2-p1)/2),t=Math.sin((l2-l1)/2);return 2*6371*Math.asin(Math.min(1,Math.sqrt(s*s+Math.cos(p1)*Math.cos(p2)*t*t)))};
// nearest point of the lon/lat rings g to (l0, p0): searched on the border segments in a flat projection around the point
// (simplified borders have long straight pieces, so the corners alone are not enough), measured on the sphere
function nearestGeo(g,l0,p0){const c0=Math.max(.01,Math.cos(p0)),X=l=>{let d=l-l0;if(d>Math.PI)d-=2*Math.PI;else if(d<-Math.PI)d+=2*Math.PI;return d*c0};
  let best=1e9,bx=0,by=0;
  for(const r of g){const n=r.length/2;for(let i=0;i<n;i++){const j=(i+1)%n,ax=X(r[2*i]),ay=r[2*i+1]-p0,dx=X(r[2*j])-ax,dy=r[2*j+1]-p0-ay,L=dx*dx+dy*dy;
    let s=L?-(ax*dx+ay*dy)/L:0;s=s<0?0:s>1?1:s;const x=ax+s*dx,y=ay+s*dy,d=x*x+y*y;if(d<best){best=d;bx=x;by=y}}}
  let l=l0+bx/c0;if(l>Math.PI)l-=2*Math.PI;else if(l<-Math.PI)l+=2*Math.PI;const p=p0+by;
  return{l,p,d:havKm(l0,p0,l,p)}}
// map pixels → [lon, lat] in degrees, or null off the map (unproj gives radians relative to lon0 and clamps points beyond the edge,
// so a point that does not project back onto itself lies off the map)
function llOf(mx,my){const[l,p]=unproj(mx,my),q=PJ[pj](l,p);if(Math.abs(l)>Math.PI||Math.hypot(PS*q[0]+PX-mx,-PS*q[1]+PY-my)>.5)return null;
  const lon=((l/DEG+lon0+180)%360+360)%360-180;return[lon===-180?180:lon,p/DEG]}
// ---- graticule (learn mode, see draw()): lines every `step` degrees as map pixels, built lazily per step and projection (setProj clears GRID)
// line: {pts (map pixels), ch (pieces of ≤ 10 segments with their bounds: draw() only strokes the pieces on screen), v (degrees), m (true = meridian),
//   s (special: 'eq' equator / prime meridian, 'cir' tropics and polar circles, 'edge' outline of the map)}
const GRID_STEPS=[30,15,10,5,2,1],GRID_CIR=[23.44,66.56];let GRID={};
// latitude range of the map: Mercator ends at −80° (polarRing) and at the top of the data
const gridLat=()=>pj==='merc'?[-80,(2*Math.atan(Math.exp(PY/PS))-Math.PI/2)/DEG]:[-90,90];
// relative longitude (degrees from the central meridian, −180…180, not wrapped) → pixels
const projRel=(r,lat)=>{const q=PJ[pj](r*DEG,lat*DEG);return[PS*q[0]+PX,-PS*q[1]+PY]};
function gridLine(pts,v,m,s){const ch=[];
  for(let i=0;i<pts.length-1;i+=10){const j=Math.min(i+10,pts.length-1);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    for(let n=i;n<=j;n++){const[x,y]=pts[n];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}ch.push({i,j,b:[x0,y0,x1,y1]})}
  return{pts,ch,v,m,s}}
function meridian(r,v,s){const[a,b]=gridLat(),pts=[];for(let t=a;;t=Math.min(b,t+1)){pts.push(projRel(r,t));if(t>=b)break}return gridLine(pts,v,true,s)}
function parallel(v,s){const pts=[];for(let r=-180;r<=180;r+=2)pts.push(projRel(r,v));return gridLine(pts,v,false,s)}
function gridGeom(step){if(GRID[step])return GRID[step];const[a,b]=gridLat(),lines=[];
  for(let v=-180;v<180;v+=step){const r=((v-lon0)%360+540)%360-180;lines.push(meridian(r,v,v===0?'eq':null));if(r===-180)lines.push(meridian(180,v,v===0?'eq':null))}
  for(let v=-90+step;v<90;v+=step)if(v>a&&v<b)lines.push(parallel(v,v===0?'eq':null));
  for(const c of GRID_CIR)for(const v of[c,-c])if(v>a&&v<b)lines.push(parallel(v,'cir'));
  // 0° divides into every step: equator and prime meridian are always among the lines above.
  // The outline of the map (±180° from the central meridian) is drawn like a normal line, without a label, unless a meridian lies there.
  if(!lines.some(l=>l.m&&((l.v-lon0)%360+540)%360===0))for(const r of[-180,180])lines.push(meridian(r,((lon0+r)%360+540)%360-180,'edge'));
  return GRID[step]={lines}}
function initZones(){for(const z of ZONES)Object.defineProperties(z,{n:{get:()=>tx('z.'+z.k+'.n')},t:{get:()=>tx('z.'+z.k+'.t')}});zoneGeom()}
function zoneGeom(){for(const z of ZONES){const p=z.ll.map(q=>proj(q[0],q[1]));z.P=new Path2D('M'+p.map(q=>q.join(',')).join('L')+'Z');
  z.b=[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))]}}
// stored Mercator pixels → [λ, φ] (rad)
const unMerc=(x,y)=>[(x-PB.x)/PB.S,2*Math.atan(Math.exp(-(y-PB.y)/PB.S))-Math.PI/2];
function geoRings(d){const out=[];for(const s of d.split('M')){if(!s)continue;const a=[];for(const t of s.split('L')){const q=unMerc(parseFloat(t),parseFloat(t.slice(t.indexOf(',')+1)));a.push(q[0],q[1])}out.push(a)}return out} // "Mx,yLx,y…Z"; parseFloat stops at the comma and the Z
// once after loading: shapes, centroids and start views as lon/lat
function prepGeo(){
  for(const c of C){if(c.sub)continue;c.G=geoRings(c.d);for(const o of c.o){o.G=geoRings(o.d)}}
  M.vg={};for(const k in M.views){const[x0,y0,x1,y1]=M.views[k],g=[];for(let i=0;i<=20;i++){const x=x0+(x1-x0)*i/20,y=y0+(y1-y0)*i/20;g.push(unMerc(x,y0),unMerc(x,y1),unMerc(x0,y),unMerc(x1,y))}M.vg[k]=g}
  // Oceania with the Pacific centre: 110°E … 125°W, 25°N … 50°S (as lon/lat relative to 11°, like the data)
  const g=[],box=[110,-50,235,25];for(let i=0;i<=20;i++){const lo=box[0]+(box[2]-box[0])*i/20,la=box[1]+(box[3]-box[1])*i/20;
    g.push([lo,box[1]],[lo,box[3]],[box[0],la],[box[2],la])}
  M.vgPac={oc:g.map(([lo,la])=>[wrapPi((lo-LON0)*DEG),la*DEG])}}
// one ring (λ relative to 11°) moved to the current central meridian: wrapped into (−π, π] and then unwrapped point by point,
// so a ring across the new cut is not torn into a stripe over the whole map; it sticks out a little at the edge instead
function shiftRing(a){const d=(lon0-LON0)*DEG;if(!d)return a;const o=new Float64Array(a.length);let prev=null,sum=0;
  for(let i=0;i<a.length;i+=2){let l=wrapPi(a[i]-d);if(prev!==null){if(l-prev>Math.PI)l-=2*Math.PI;else if(prev-l>Math.PI)l+=2*Math.PI}o[i]=prev=l;o[i+1]=a[i+1];sum+=l}
  const m=sum/(a.length/2),s=m>Math.PI?-2*Math.PI:m<-Math.PI?2*Math.PI:0;if(s)for(let i=0;i<o.length;i+=2)o[i]+=s; // mostly beyond the edge: the other side
  return o}
// territories scattered over the map (US Minor Outlying Islands, French Southern Territories): island groups as bounds, rings less than 25 px apart
// are one group; main = the group at the label point (the view zooms there, the name goes there; the other groups get a ring)
function spots(U,lc){const g=[];
  for(const r of U){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<r.length;i+=2){const X=PS*r[i]+PX,Y=-PS*r[i+1]+PY;if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y}
    if(x1>=x0){const b=[x0,y0,x1,y1];b.c=[(x0+x1)/2,(y0+y1)/2];b.a=(x1-x0)*(y1-y0);g.push(b)}} // .c = where a ring/name goes: centre of the biggest member (the bounds of a merged group can lie in the sea, even in another country)
  for(let m=true;m;){m=false;for(let i=0;i<g.length&&!m;i++)for(let j=i+1;j<g.length&&!m;j++){const a=g[i],b=g[j];
    if(a[0]-25<=b[2]&&b[0]-25<=a[2]&&a[1]-25<=b[3]&&b[1]-25<=a[3]){const u=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])],big=a.a>=b.a?a:b;u.c=big.c;u.a=a.a+b.a;g[i]=u;g.splice(j,1);m=true}}}
  const d=b=>Math.hypot(Math.max(b[0]-lc[0],0,lc[0]-b[2]),Math.max(b[1]-lc[1],0,lc[1]-b[3]));
  g.sort((a,b)=>d(a)-d(b));
  // only the groups of some size get a ring: against a dominant island (Kerguelen) the specks are not worth one; where all are tiny (US Minor Outlying Islands) every one counts
  const big=Math.max(...g.map(a=>a.a));return{all:g,main:g[0],ring:g.filter(a=>a.a>=.05*big)}}
// path, bounds, area and the biggest ring (as pixel coordinates) of projected rings U (unscaled x,y)
function shape(U){const P=new Path2D();let bx0=1e9,by0=1e9,bx1=-1e9,by1=-1e9,A=0,big=null,ba=-1;
  for(const r of U){const n=r.length/2;if(!n)continue;let a=0;const xs=new Float64Array(n),ys=new Float64Array(n);
    for(let i=0;i<n;i++){const X=PS*r[2*i]+PX,Y=-PS*r[2*i+1]+PY;xs[i]=X;ys[i]=Y;i?P.lineTo(X,Y):P.moveTo(X,Y);
      if(X<bx0)bx0=X;if(X>bx1)bx1=X;if(Y<by0)by0=Y;if(Y>by1)by1=Y}
    P.closePath();for(let i=0;i<n;i++){const j=(i+1)%n;a+=xs[i]*ys[j]-xs[j]*ys[i]}a/=2;A+=a;
    if(Math.abs(a)>ba){ba=Math.abs(a);big={xs,ys,a}}}
  return{P,b:[bx0,by0,bx1,by1],a:Math.abs(A),big}}
function ringCentre(g,mean){const{xs,ys,a}=g,n=xs.length;let cx=0,cy=0;
  if(!mean&&Math.abs(a)>1e-6){for(let i=0;i<n;i++){const j=(i+1)%n,w=xs[i]*ys[j]-xs[j]*ys[i];cx+=(xs[i]+xs[j])*w;cy+=(ys[i]+ys[j])*w}cx/=6*a;cy/=6*a}
  else{for(let i=0;i<n;i++){cx+=xs[i];cy+=ys[i]}cx/=n;cy/=n}return[Math.round(cx*10)/10,Math.round(cy*10)/10]}
// label point of a far-away part: the vertex mean of its biggest ring, but if that falls into the sea (fjords, e.g. Spitsbergen)
// the point of the ring's bounding grid that lies on land and is closest to it
function landCentre(g){const m=ringCentre(g,true),{xs,ys}=g,p=new Path2D();xs.forEach((x,i)=>i?p.lineTo(x,ys[i]):p.moveTo(x,ys[i]));p.closePath();
  if(hit.isPointInPath(p,m[0],m[1]))return m;
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);let best=m,bd=1e9;
  for(let i=0;i<=40;i++)for(let j=0;j<=40;j++){const x=x0+(x1-x0)*i/40,y=y0+(y1-y0)*j/40,d=Math.hypot(x-m[0],y-m[1]);
    if(d<bd&&hit.isPointInPath(p,x,y)){bd=d;best=[x,y]}}
  return[Math.round(best[0]*10)/10,Math.round(best[1]*10)/10]}
// Antarctica (map.js: c.ll = its coast as lon/lat, west to east, around the pole): the ring is cut at the date line of the current central
// meridian and closed along the pole; Mercator has no pole, there the map ends at −80°. Returns [λ, φ] rad, relative to lon0.
function polarRing(ll){let cut=lon0-180;if(cut<-180)cut+=360;let n=ll.length;if(ll[n-1][0]<=-179.99)n--;
  let k=0;for(let i=0;i<n-1;i++)if(ll[i][0]<cut&&ll[i+1][0]>=cut){k=i+1;break}
  const lat=v=>pj==='merc'?Math.max(v,-80):v,o=[];
  for(let i=0;i<n;i++){const j=k+i,q=ll[j%n];o.push((q[0]+(j>=n?360:0)-lon0)*DEG,lat(q[1])*DEG)}
  o.push(o[o.length-2],lat(-90)*DEG,o[0],lat(-90)*DEG);return Float64Array.from(o)}
function setProj(key,refit=true){
  const f=PJ[key];if(!f)return;pj=key;
  const pr0=a=>{const o=new Float64Array(a.length);for(let i=0;i<a.length;i+=2){const q=f(a[i],a[i+1]);o[i]=q[0];o[i+1]=q[1]}return o},pr=a=>pr0(shiftRing(a));
  // the fit only counts points inside (−π, π]: rings that stick out at the edge (see shiftRing) do not change the scale
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(const c of C){if(c.sub)continue;c.U=c.G.map(pr);if(c.ll)c.U.push(pr0(polarRing(c.ll)));
    if(c.ll)continue; // Antarctica is not part of the fit: the world view keeps its size, the continent lies below (M.H0 / M.H)
    for(const r of c.U)for(let i=0;i<r.length;i+=2){const x=r[i],y=r[i+1];if(y<y0)y0=y;if(y>y1)y1=y}}
  for(const l of[-Math.PI,Math.PI])for(let p=-1.5;p<=1.5;p+=.05){const x=f(l,p)[0];if(x<x0)x0=x;if(x>x1)x1=x}
  PS=2000/(x1-x0);PX=-x0*PS;PY=y1*PS;M.W=2000;M.H=M.H0=Math.ceil((y1-y0)*PS);
  const px=q=>[PS*q[0]+PX,-PS*q[1]+PY];
  for(const c of C){if(c.sub)continue;const s=shape(c.U);c.P=s.P;c.b=s.b;c.a=s.a;
    c.c=c.id==='KI'?proj(173,1.4).map(v=>Math.round(v*10)/10):c.ll?proj(90,-78).map(v=>Math.round(v*10)/10):s.big?ringCentre(s.big):c.c;
    // scattered: territories far apart, and all small-area scattered island states (Kiribati, Marshall Islands, Maldives …)
    const sw=Math.max(s.b[2]-s.b[0],s.b[3]-s.b[1]);c.sp=c.par&&sw>150||s.a<400&&sw>30?spots(c.U,c.c):null;c.U=null;
    for(const o of c.o){const t=shape(o.G.map(pr));o.P=t.P;o.b=t.b;o.a=t.a;o.c=t.big?landCentre(t.big):o.c}}
  if(byId.AQ)M.H=Math.max(M.H0,Math.ceil(byId.AQ.b[3]+2)); // room for Antarctica below the world view
  // the tiniest places (Vatican, Monaco, Réunion …): the detailed outline from silfix.js instead of the map's handful of points, so the
  // learn mode can zoom in on them (maxK in render.js). P0 = the map shape; draw() paints it over in the colour around it (fine = true)
  for(const x of C.filter(c=>!c.sub).flatMap(c=>[c,...c.o])){const f=fixRings(x.k||x.id);if(!f)continue;const s=shape(f.map(pr));Object.assign(x,{P0:x.P,P:s.P,b:s.b,a:s.a,fine:true})}
  for(const c of C)if(c.sub){const o=c.src;Object.assign(c,{P:o.P,b:o.b,c:o.c,a:o.a,P0:o.P0,fine:o.fine})}
  const d=(lon0-LON0)*DEG,vg=d?{...M.vg,...M.vgPac}:M.vg;
  for(const k in vg){const p=vg[k].map(q=>px(f(wrapPi(q[0]-d),q[1])));M.views[k]=[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))].map(v=>Math.round(v*10)/10)}
  M.ext=[Math.min(0,...C.map(c=>c.b[0])),Math.min(0,...C.map(c=>c.b[1])),Math.max(M.W,...C.map(c=>c.b[2])),Math.max(M.H,...C.map(c=>c.b[3]))]; // everything drawn lies in here
  zoneGeom();GRID={};EDGES=null;dirty=true;
  if(refit){anim=null;fitK=0;resize();fitBox(regionBox(active()||G.mode==='learn'?G.region:'world'),.06,false)}}
// ---- blind map: the outlines of all countries taken apart into edges between numbered points, so draw() can melt the countries still to find into one
// piece of land: an edge that two of them share runs once in each direction and drops out (landPaths in render.js). Built when first needed.
// {X, Y: the points (map pixels), a, b: each edge's two points, n: how many outlines use it, he, hd, ho: for each edge of each outline: which edge,
// its direction (1 = a→b), index of its owner in own (a country, or a far-away part that is its own target), small: rings only a few pixels across}
let EDGES=null;const RING_SMALL=4;
function edgeGeom(){if(EDGES)return EDGES;const f=PJ[pj],V=new Map(),E=new Map(),X=[],Y=[],a=[],b=[],n=[],he=[],hd=[],ho=[],own=[],rings=[];
  for(const c of C){if(c.sub||c.ll)continue; // c.ll: Antarctica has no neighbours and is drawn as it is
    const part=new Map(),oi=new Map(),segs=c.d.split('M').filter(Boolean);
    for(const s of C)if(s.sub&&s.par===c)for(const d of s.src.d.split('M'))if(d)part.set(d,s); // ring → far-away part (same text in c.d)
    c.G.forEach((r,ri)=>{const who=part.get(segs[ri])||c,u=shiftRing(r),v=[];if(!oi.has(who)){oi.set(who,own.length);own.push(who)}
      let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
      for(let i=0;i<u.length;i+=2){const k=Math.round(u[i]*1e9)+','+Math.round(u[i+1]*1e9);let id=V.get(k); // neighbours have exactly the same points
        if(id===undefined){id=X.length;V.set(k,id);const q=f(u[i],u[i+1]);X.push(PS*q[0]+PX);Y.push(-PS*q[1]+PY)}
        if(id!==v[v.length-1])v.push(id);if(X[id]<x0)x0=X[id];if(X[id]>x1)x1=X[id];if(Y[id]<y0)y0=Y[id];if(Y[id]>y1)y1=Y[id]}
      const es=[];for(let i=0;i<v.length;i++){const p=v[i],q=v[(i+1)%v.length];if(p===q)continue;const lo=Math.min(p,q),hi=Math.max(p,q),k=lo*1048576+hi;
        let e=E.get(k);if(e===undefined){e=a.length;E.set(k,e);a.push(lo);b.push(hi);n.push(0)}
        n[e]++;he.push(e);hd.push(p===lo?1:-1);ho.push(oi.get(who));es.push(e)}
      if(Math.max(x1-x0,y1-y0)<RING_SMALL)rings.push({c:who,v,es})})}
  return EDGES={X,Y,a,b,n,he,hd,ho,own,small:rings.filter(r=>r.es.every(e=>n[e]===1))}} // only islands
// zone of country c under map point (mx,my), or null
const zoneAt=(c,mx,my)=>ZONES.find(z=>z.of.includes(c.id)&&mx>=z.b[0]&&mx<=z.b[2]&&my>=z.b[1]&&my<=z.b[3]&&hit.isPointInPath(z.P,mx,my)&&hit.isPointInPath(c.P,mx,my))||null;
let dispP=null; // pattern: thin, faint lines in the outline/sea colour, the other way round than the far-away hatching
function dispHatch(k){if(!dispP){const t=document.createElement('canvas');t.width=t.height=Math.round(6*dpr);const g=t.getContext('2d');g.strokeStyle=col.edge;g.globalAlpha=.28;g.lineWidth=1.2*dpr;g.beginPath();const s=t.width;
    g.moveTo(-1,-1);g.lineTo(s+1,s+1);g.moveTo(-1,s-1);g.lineTo(1,s+1);g.moveTo(s-1,-1);g.lineTo(s+1,1);g.stroke();dispP=ctx.createPattern(t,'repeat')}
  dispP.setTransform(new DOMMatrix().scale(1/(dpr*k)));return dispP}
const ptsOf=d=>[...d.matchAll(/(-?\d+\.?\d*),(-?\d+\.?\d*)/g)].map(m=>[+m[1],+m[2]]);
function fixParts(M){for(const c of M.c)for(const o of c.o||[]){const d=PART_FIX[o.n];if(!d||ptsOf(o.d).length>=ptsOf(d).length)continue;
  for(const s of o.d.split(/(?=M)/))c.d=c.d.replace(s,'');c.d+=d;o.d=d;
  const p=ptsOf(d),r=ptsOf(d.split(/(?=M)/)[0]),r1=v=>Math.round(v*10)/10;
  o.b=[r1(Math.min(...p.map(q=>q[0]))),r1(Math.min(...p.map(q=>q[1]))),r1(Math.max(...p.map(q=>q[0]))),r1(Math.max(...p.map(q=>q[1])))];
  o.c=[r1(r.reduce((s,q)=>s+q[0],0)/r.length),r1(r.reduce((s,q)=>s+q[1],0)/r.length)];
  c.b=[Math.min(c.b[0],o.b[0]),Math.min(c.b[1],o.b[1]),Math.max(c.b[2],o.b[2]),Math.max(c.b[3],o.b[3])]}}
// ---- silhouette mode: the outline of a country on its own, in its true shape. Lambert azimuthal equal-area projection around the middle of the
// country, north up, on the unit sphere (× 6371 = km), so the shape does not depend on the map projection (Mercator would blow Greenland up).
// The smallest places have only a handful of points in the map data; their outlines come from silfix.js (tools/build_silfix.js).
// Left out: the far-away parts (France without Guayana and Réunion; their rings are the same text in c.d, see fixParts), for scattered
// countries (Kiribati, Maldives …) everything outside the main island group, and far-flung islands that are no far-away part in the data
// (Bouvet and Jan Mayen with Norway): a ring stays only when it hangs together with a big one (bounds at least a quarter of the biggest:
// both halves of Malaysia), ring by ring, with gaps of at most 0.3 × the diagonal of the biggest ring (at least 350 km). Cached per country: {r: rings [x, y …] (y up), b: bounds}
// rings of silfix.js for a map id (far-away parts: German name) as λ (rad, relative to 11°) and φ like c.G, or null
const fixRings=key=>window.SIL_FIX?.[key]?.map(a=>{const o=new Float64Array(a.length);for(let i=0;i<a.length;i+=2){o[i]=wrapPi((a[i]-LON0)*DEG);o[i+1]=a[i+1]*DEG}return o})||null;
const SIL_GAP=.3,SIL_GAP_KM=350,SIL_BIG=.25;
// rings (λ relative to 11°, φ; rad) → projected around (lc, pc), each with its bounds (.b)
function silProj(rings,lc,pc){const sc=Math.sin(pc),cc=Math.cos(pc);
  return rings.map(a=>{const o=new Float64Array(a.length);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    for(let i=0;i<a.length;i+=2){const d=wrapPi(a[i]-lc),sp=Math.sin(a[i+1]),cp=Math.cos(a[i+1]),cd=Math.cos(d);
      const k=Math.sqrt(2/Math.max(1e-9,1+sc*sp+cc*cp*cd)),x=k*cp*Math.sin(d),y=k*(cc*sp-sc*cp*cd);o[i]=x;o[i+1]=y;
      if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    o.b=[x0,y0,x1,y1];return o})}
// middle of the rings' bounds; longitudes taken relative to lr (Russia and Fiji reach over the date line)
function silMid(rings,lr){let l0=1e9,l1=-1e9,p0=1e9,p1=-1e9;
  for(const r of rings)for(let i=0;i<r.length;i+=2){const d=wrapPi(r[i]-lr),p=r[i+1];if(d<l0)l0=d;if(d>l1)l1=d;if(p<p0)p0=p;if(p>p1)p1=p}
  return[lr+(l0+l1)/2,(p0+p1)/2]}
function silGeom(c){if(c.sil)return c.sil;
  let rings;const fix=fixRings(c.sub?c.src.k:c.id); // the tiniest places (Vatican, Monaco, Réunion …): detailed outlines from silfix.js
  if(fix)rings=fix;
  else if(c.sub)rings=c.src.G;
  else{const part=new Set(c.o.flatMap(o=>o.d.split('M').filter(Boolean))),segs=c.d.split('M').filter(Boolean);rings=c.G.filter((r,i)=>!part.has(segs[i]))}
  if(c.sp){const m=c.sp.main,pad=2,inMain=r=>{for(let i=0;i<r.length;i+=2){const q=proj(r[i]/DEG+LON0,r[i+1]/DEG);if(q[0]<m[0]-pad||q[0]>m[2]+pad||q[1]<m[1]-pad||q[1]>m[3]+pad)return false}return true};
    const k=rings.filter(inMain);if(k.length)rings=k}
  const ll=llOf(c.c[0],c.c[1]),lr=ll?wrapPi((ll[0]-LON0)*DEG):rings[0][0];
  let P=silProj(rings,...silMid(rings,lr));
  {const ar=b=>(b[2]-b[0])*(b[3]-b[1]),big=P.reduce((a,q)=>ar(q.b)>ar(a.b)?q:a),gap=Math.max(SIL_GAP_KM/6371,SIL_GAP*Math.hypot(big.b[2]-big.b[0],big.b[3]-big.b[1]));
    const dist=(a,b)=>Math.hypot(Math.max(0,a[0]-b[2],b[0]-a[2]),Math.max(0,a[1]-b[3],b[1]-a[3])),keep=new Set(P.filter(q=>ar(q.b)>=ar(big.b)*SIL_BIG));
    for(let more=true;more;){more=false;for(const q of P)if(!keep.has(q)&&[...keep].some(k=>dist(q.b,k.b)<=gap)){keep.add(q);more=true}}
    if(keep.size<P.length){rings=rings.filter((r,i)=>keep.has(P[i]));P=silProj(rings,...silMid(rings,lr))}}
  const b=[Math.min(...P.map(q=>q.b[0])),Math.min(...P.map(q=>q.b[1])),Math.max(...P.map(q=>q.b[2])),Math.max(...P.map(q=>q.b[3]))];
  return c.sil={r:P,b}}
