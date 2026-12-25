// Phones: the back gesture (swipe from the edge) must not throw the player out of the game; full screen button.
// A page cannot switch the gesture off. Instead one extra history entry (state {wmg:1}) lies on top of the page: "back" only
// uses that one up, the page stays, and the entry is laid again. Chrome honours it only after a touch of the page
// (history manipulation intervention): two gestures in a row without a touch in between can still leave.
const LEAVE_MS=2500;
let leaveT=0; // running = main menu, after the first "back": a second one leaves the page
function backArm(){if(!leaveT&&!history.state?.wmg)history.pushState({wmg:1},'')}
function goBack(){
  if(!$('drop').hidden){askOff();backArm();return}
  if(G.mode==='menu'&&mv==='home'){toast(tx('back.again'),LEAVE_MS);leaveT=setTimeout(()=>{leaveT=0;backArm()},LEAVE_MS);return}
  if(net.on)toast(tx(G.mode==='play'?'back.off':'back.room'),2500); // room, round and result: the connection stays
  else if(G.mode==='menu'||pauseSet())menuBack();
  else if(G.mode==='end')goMenu('home');
  else toast(tx('back.off'),2500); // round, countdown, pause, learn mode: goes on unchanged
  backArm()}
if(TOUCH){
  for(const t of['pointerup','click'])addEventListener(t,backArm,true);
  addEventListener('popstate',e=>{if(!e.state?.wmg&&!leaveT&&M)goBack()})}

// ---- full screen (Android; iPhones cannot): more room, and a swipe from the edge first brings back the system bars
{const b=$('bFull'),on=()=>!!document.fullscreenElement;
  b.hidden=!TOUCH||!document.fullscreenEnabled||matchMedia('(display-mode:standalone)').matches;
  const show=()=>{const k=on()?'full.off':'full.on';b.dataset.i18nAria=b.dataset.i18nTitle=k;b.title=tx(k);b.setAttribute('aria-label',tx(k));b.classList.toggle('on',on())};
  b.onclick=()=>{(on()?document.exitFullscreen():document.documentElement.requestFullscreen({navigationUI:'hide'})).catch(()=>{})};
  document.addEventListener('fullscreenchange',show);show()}
