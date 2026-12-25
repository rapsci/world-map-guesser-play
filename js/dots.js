// The pattern between the map and the main menu or the end screen: a grid of dots that drifts to the lower left all the time. Every place in the menu
// has its sprite (dotSprite), the end screen that of the mode played; when it changes, a wave from the top right to the bottom left swaps them, and it
// takes the grid away when a round starts. The outcome of a round sends coloured waves over the end screen (dotFx), then the grid calms down again.
// Drawn on a canvas of its own (#dots), so the map below is not drawn again. All its state follows from what is on screen, nobody has to call it.
const DOT_GAP=46,DOT_R=3,DOT_ICON=24,DOT_V=.006; // distance, radius of a dot, size of an icon (px), drift per axis (px per ms)
// Thin lines are sharp on whole pixels and soft between them. So that the drifting icons do not flicker, their edges are softened a little (DOT_SOFT) and
// the distance gets a quarter of a device pixel on top (dotGap): neighbours are never sharp at the same moment, else the whole grid would pulse
const DOT_SOFT=.7,DOT_PAD=3; // blur and the margin it needs around an icon, device pixels
const DOT_A={dot:[.36,.36],view:[.55,.28],mode:[.8,.28]},DOT_CALM=220; // opacity of dots, white icons, icons in the colour of their mode: when the wave brings them, and DOT_CALM ms later (short: only the front of the wave is strong)
const DOT_WAVE=420,DOT_FLIP=180; // ms until the wave has reached the last cell, ms one cell takes to change: 0.6 s together
// waves of the outcome (endFx in game.js), one colour each: slower and close together, so that several colours are on the screen at once. DOT_FX_GAP from
// one to the next (at least DOT_FLIP), DOT_FX_HOLD a colour stays strong, DOT_FX_CALM until the last one has faded into the calm icon of the mode; DOT_SWELL: how much an icon grows as they pass
const DOT_FX={rec:['#ff525b','#ff9100','#ffe01a','#1fe27a','#25d0ff','#8c99ff','#d05bff'],win:['#1fe27a'],loss:['#ff525b'],tie:['#ffe01a']};
const DOT_FX_WAVE=900,DOT_FX_GAP=240,DOT_FX_HOLD=250,DOT_FX_CALM=900,DOT_FX_A=.95,DOT_SWELL=.45;
const dotCv=$('dots'),dotCtx=dotCv.getContext('2d'),dotStill=matchMedia('(prefers-reduced-motion:reduce)');
// sprites besides the modes' own: the icons of the buttons in the menu head, an i for sources and privacy
const DOT_VIEW={scores:$('bScores').innerHTML,settings:$('bSettings').innerHTML,about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>'};
let dotGap=DOT_GAP,dotIm={},dotD=0; // sprite → picture (modes in their colour, the others white), made for this pixel ratio. Canvases, not the SVG images: those are drawn anew every time, which makes hundreds of half-transparent ones stutter
// waves running over the grid, oldest first: {k: new sprite, t: start, w: ms until it reaches the last cell, c: colour of an outcome or undefined}
let dotNow=null,dotT=-Infinity,dotLen=DOT_WAVE,dotC,dotW=[]; // sprite of the whole grid (null = none) and t, w, c of the wave that brought it
const dotEnd=()=>dotW.length?dotW.at(-1).k:dotNow; // the sprite once all waves are through
// the sprite for what is on screen: dot, a mode, a view of the menu, or null (a round, the free map, the settings opened from the pause menu)
function dotSprite(){if(G.mode==='end')return G.gm;if(G.mode!=='menu'||$('menu').hidden)return null;
  return mv==='region'?G.gm:mv==='lobby'?net.cfg.gm:DOT_VIEW[mv]?mv:'dot'}
function dotMake(d){dotD=d;dotGap=(Math.round(DOT_GAP*d)+.25)/d;const to=dotIm={},s=Math.round(DOT_ICON*d)+2*DOT_PAD,u=24/(s-2*DOT_PAD),b=-DOT_PAD*u,add=(k,svg,c)=>{const im=new Image();
    im.onload=()=>{const p=document.createElement('canvas');p.width=p.height=s;p.getContext('2d').drawImage(im,0,0,s,s);to[k]=p};
    im.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b} ${b} ${s*u} ${s*u}" width="${s}" height="${s}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${DOT_SOFT*u}"/></filter><g filter="url(#f)">${svg}</g></svg>`)};
  for(const m of MODES)add(m.k,m.i,m.c);for(const k in DOT_VIEW)add(k,DOT_VIEW[k].replace(/<\/?svg[^>]*>/g,''),'#fff')}
// sprite k in an outcome's colour, made once from its picture
function dotTint(k,c){const im=dotIm[k];if(!im)return null;return dotIm[k+c]||=(()=>{const p=document.createElement('canvas'),g=p.getContext('2d');p.width=p.height=im.width;
  g.drawImage(im,0,0);g.globalCompositeOperation='source-in';g.fillStyle=c;g.fillRect(0,0,p.width,p.height);return p})()}
// on to sprite k. A wave follows the one before by at least one flip and is never faster, so no cell changes twice at once and none overtakes another;
// waves that have not started yet are dropped
function dotGo(k,now){if(dotStill.matches){dotW=[];dotNow=k;dotT=-Infinity;dotC=undefined;return}
  while(dotW.length&&dotW.at(-1).t>now)dotW.pop();
  const l=dotW.at(-1);if(dotEnd()!==k)dotW.push({k,t:l?Math.max(now,l.t+DOT_FLIP):now,w:l?l.w:DOT_WAVE})}
// the outcome of the round, once per round (endI.fxd): its coloured waves; the first one brings the sprite along if it is not there yet.
// On the end screen; multiplayer also in the menu: who leaves the round, or the end screen before the outcome is known, is in the room by then
const dotPlace=()=>G.mode==='menu'?mv:G.mode;let dotFxAt=''; // where the player is, where the effect began
const dotKind=()=>endI&&!endI.fxd&&(G.mode==='end'||G.mode==='menu'&&endI.mp)?endFx():null;
function dotFx(k,kind,now){endI.fxd=true;dotFxAt=dotPlace();if(dotStill.matches){dotGo(k,now);return}
  while(dotW.length&&dotW.at(-1).t>now)dotW.pop();
  const l=dotW.at(-1),t=l?Math.max(now,l.t+DOT_FLIP):now;DOT_FX[kind].forEach((c,i)=>dotW.push({k,t:t+i*DOT_FX_GAP,w:DOT_FX_WAVE,c}))}
// s = size (1 = full), calm = 0 (just arrived) … 1 (faded back, so the icons do not compete with the menu), c = colour of an outcome: fades into the calm icon
function dotDraw(k,x,y,s,calm,c){if(c&&k==='dot'){dotCtx.globalAlpha=DOT_FX_A+(DOT_A.dot[1]-DOT_FX_A)*calm;dotCtx.fillStyle=calm<1?mixHex(c,'#ffffff',calm):'#fff';dotCtx.beginPath();dotCtx.arc(x,y,DOT_R*s,0,7);dotCtx.fill();dotCtx.fillStyle='#fff';return}
  if(c&&calm<1){const im=dotTint(k,c);if(im){const w=im.width/dotD*s;dotCtx.globalAlpha=DOT_FX_A*(1-calm);dotCtx.drawImage(im,x-w/2,y-w/2,w,w);
      if(!calm)return;dotCtx.globalAlpha=DOT_A.mode[1]*calm;dotCtx.drawImage(dotIm[k],x-w/2,y-w/2,w,w)}return}
  const a=DOT_A[k==='dot'?k:DOT_VIEW[k]?'view':'mode'];dotCtx.globalAlpha=a[0]+(a[1]-a[0])*calm;if(k==='dot'){dotCtx.beginPath();dotCtx.arc(x,y,DOT_R*s,0,7);dotCtx.fill();return}
  const im=dotIm[k];if(im){const w=im.width/dotD*s;dotCtx.drawImage(im,x-w/2,y-w/2,w,w)}}
// whether the loop has to draw the grid in this frame: always while something changes, else every DOT_MS (it drifts only 0.2 px in that time)
// under the question of the bin (#drop) it stands still: what lies behind is blurred, and every new frame of the grid would be blurred anew.
// dotHold = time spent standing still, so it drifts on from the same place
const DOT_MS=30;let dotL=-Infinity,dotP=0,dotHold=0;
function dotsDue(now){const past=now-dotP;dotP=now;if(!dotW.length&&dotSprite()===dotEnd()&&!dotKind()&&now-dotT>dotLen+DOT_FLIP+(dotC?DOT_FX_HOLD+DOT_FX_CALM:DOT_CALM)&&(now-dotL<DOT_MS||!$('drop').hidden)&&dotCv.width===Math.round(innerWidth*dotD)&&dotCv.height===Math.round(innerHeight*dotD)){if(!$('drop').hidden)dotHold+=past;return false}
  dotL=now;return true}
function dotsFrame(now){const want=dotSprite(),fx=dotKind();
  if(dotPlace()!==dotFxAt)while(dotW.length&&dotW.at(-1).c&&dotW.at(-1).t>now)dotW.pop(); // screen left: the colours still to come are off, also where the same sprite stays
  if(fx)dotFx(want,fx,now);else if(want!==dotEnd())dotGo(want,now);
  while(dotW.length&&now-dotW[0].t>=dotW[0].w+DOT_FLIP){const v=dotW.shift();dotNow=v.k;dotT=v.t;dotLen=v.w;dotC=v.c}
  if(dotNow===null&&!dotW.length){dotCv.hidden=true;return}
  const d=Math.min(devicePixelRatio||1,2),W=innerWidth,H=innerHeight,w=Math.round(W*d),h=Math.round(H*d);dotCv.hidden=false;
  if(d!==dotD)dotMake(d);
  if(dotCv.width!==w||dotCv.height!==h){dotCv.width=w;dotCv.height=h}
  dotCtx.setTransform(d,0,0,d,0,0);dotCtx.clearRect(0,0,W,H);dotCtx.fillStyle='#fff';
  const off=dotStill.matches?dotGap/2:(now-dotHold)*DOT_V%dotGap,m=DOT_ICON,e=m+12; // e: under the round corners of the sheet
  const sh=[$('menu'),$('end')].find(v=>!v.hidden),r=sh?sh.firstElementChild.getBoundingClientRect():null; // cells under the sheet are left out
  for(let y=off-dotGap;y<H+m;y+=dotGap)for(let x=-off;x<W+m;x+=dotGap){
    if(r&&x>r.left+e&&x<r.right-e&&y>r.top+e&&y<r.bottom-e)continue;
    const f=(W-x+y)/(W+H); // when a wave gets here, as part of its w (top right to bottom left; the drift goes the same way, but far too slowly to matter)
    let k=dotNow,t=dotT+f*dotLen,c=dotC,s=1;
    for(const v of dotW){const at=v.t+f*v.w,p=(now-at)/DOT_FLIP,q=2*p-1,same=k===v.k;if(p<=0)break;
      if(q>=0){k=v.k;t=at;c=v.c}
      s=same?1+DOT_SWELL*Math.sin(Math.PI*Math.min(p,1)):q>=1?1:q<0?1-(1+q)**2:1-(1-q)**2*(1-2.6*q)} // the old one shrinks away, the new one grows a little too far and back; the same one in another colour only swells
    if(k!==null&&s>0){const a=Math.max(0,Math.min(1,(now-t-DOT_FLIP/2-(c?DOT_FX_HOLD:0))/(c?DOT_FX_CALM:DOT_CALM)));dotDraw(k,x,y,s,a*a*(3-2*a),c)}}}
