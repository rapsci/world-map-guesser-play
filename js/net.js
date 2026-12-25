// Multiplayer ("Gegeneinander"): a race in any game mode. A room code joins the browsers directly (WebRTC via PeerJS, js/vendor/peerjs.min.js,
// loaded only when a room is opened). The host is the centre: guests talk only to the host, the host forwards (a star, so more players can come
// later: MP_MAX). Everyone plays the same targets in the same order on their own map and clock; the smallest total (clock + penalties) wins,
// so the delay of the network does not count. The own time counts for the own best times (addBest in game.js);
// the running round is not saved, and a saved solo round (RUN) is left alone (save in main.js).
// Everything another player sends is checked before use and shown only as text.
const MPV=3,MP_MAX=2,MP_ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',MP_LEN=6,MP_NAME=20;
// players: id → {id, name, host, ready, in, play, prog {idx, err, pen, sp, t, at}, done {t, pen, err, miss}, won, quit, left}; this browser is in it too (net.me)
// in: number of the last round the player started in (who joins later is in the room, but not in the running round) · won: everybody else left the round, ended without a time
// play: still in a round this browser is not part of (sent by the host, for someone who joined meanwhile)
// round: number of the running round (messages of an older round are dropped) · cfg: mode, region and pro mode chosen in the room
// invite: opened with an invitation link, the start view shows only name and join · held: a saved solo round waits meanwhile, also after leaving it for the main menu (save, heldRun in main.js)
// keep: the solo choice of mode, region and pro, back after leaving · dead: the host is gone (why: closed | lost), the round can still be played to its end
// last: outcome of the last round (mpVerdict), shown in the room
const net={on:false,host:false,code:'',me:'',hostId:'',tr:null,players:new Map(),cfg:{gm:'name',region:'eu',pro:false},round:0,seed:0,dead:false,why:'lost',last:null,keep:null,name:'',join:'',err:null,fitR:null,told:false,invite:false,held:false};
net.name=String(PREFS.mpName||'').slice(0,MP_NAME);
const mpCode=()=>[...crypto.getRandomValues(new Uint32Array(MP_LEN))].map(v=>MP_ABC[v%MP_ABC.length]).join('');
// names: no control or direction characters, at most MP_NAME characters
const mpClean=s=>String(s??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,MP_NAME);
// fingerprint of the game data: both sides must build the same rounds
const mpFp=()=>[MPV,C.length,MODES.length,setFor('world','name',true).size,setFor('world','name',false).size].join('.');
const isNum=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi,isInt=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
const mpModes=()=>MODES.filter(m=>m.k!=='learn'),mpRegions=gm=>regionsFor(gm).filter(r=>r.k!=='custom');
const mpMe=()=>net.players.get(net.me),mpOthers=()=>[...net.players.values()].filter(p=>p.id!==net.me);
const mpSt=p=>p.done?'done':p.won?'won':p.quit?'quit':p.left?'left':'play'; // state of a player in the round
const mpIn=p=>!!net.round&&p.in===net.round,mpRivals=()=>mpOthers().filter(mpIn); // takes part in the current round
const mpOn=p=>mpIn(p)&&mpSt(p)==='play',mpBusy=p=>p.id!==net.me&&!p.left&&(mpIn(p)?mpOn(p):!!p.play); // still playing
const mpGoneAll=()=>{const r=mpRivals();return r.length>0&&r.every(p=>['quit','left'].includes(mpSt(p)))}; // everybody else left the round: it is won
// the opponent the clock compares with (several players: the one furthest ahead)
const mpOpp=()=>mpRivals().filter(p=>['play','done'].includes(mpSt(p))).sort((a,b)=>(b.prog?.idx||0)-(a.prog?.idx||0))[0]||null;
// a player's total time now: the last one sent, carried on by the time since (while playing)
const mpNow=p=>p.done?p.done.t:p.prog?p.prog.t+(mpSt(p)==='play'?performance.now()-p.prog.at:0):0;

// ---- transports: open(code, asHost) → own id; send(to | '*', msg); drop(id); close(). Events: onjoin(id), onleave(id), onmsg(id, msg)
function peerLoad(){if(window.Peer)return Promise.resolve();
  return new Promise((ok,no)=>{const s=document.createElement('script');s.src='js/vendor/peerjs.min.js';s.onload=ok;s.onerror=()=>no('load');document.head.appendChild(s)})}
function peerTr(){const T={conns:new Map()};let peer=null,up=false;
  const wire=(c,first)=>{c.on('open',()=>{T.conns.set(c.peer,c);first?.();T.onjoin?.(c.peer)});
    c.on('data',d=>{if(T.conns.get(c.peer)===c)T.onmsg?.(c.peer,d)});
    c.on('close',()=>{if(T.conns.get(c.peer)===c){T.conns.delete(c.peer);T.onleave?.(c.peer)}});c.on('error',()=>{})};
  T.open=(code,host)=>peerLoad().then(()=>new Promise((ok,no)=>{
    const fail=k=>{if(up)return;clearTimeout(to);T.close();no(k)},to=setTimeout(()=>fail('timeout'),20000);
    peer=new Peer(host?'wmg-'+code:undefined,{debug:0});
    peer.on('error',e=>fail(e.type==='unavailable-id'?'taken':e.type==='peer-unavailable'?'nf':['browser-incompatible','webrtc'].includes(e.type)?'rtc':['network','server-error','socket-error','socket-closed'].includes(e.type)?'net':'other'));
    peer.on('open',id=>{T.me=id;if(host){up=true;clearTimeout(to);ok(id);return}
      wire(peer.connect('wmg-'+code,{reliable:true,serialization:'json'}),()=>{up=true;clearTimeout(to);ok(id)})});
    if(host)peer.on('connection',c=>wire(c));
    // the host lost the broker (the game keeps running over the direct connections): reconnect, so new players can still find the room
    peer.on('disconnected',()=>{if(up&&host&&peer&&!peer.destroyed)setTimeout(()=>{try{peer.reconnect()}catch(e){}},2000)})}));
  T.send=(to,m)=>{for(const[id,c]of T.conns)if((to==='*'||to===id)&&c.open)try{c.send(m)}catch(e){}};
  T.drop=id=>{const c=T.conns.get(id);T.conns.delete(id);try{c?.close()}catch(e){}};
  T.close=()=>{T.conns.clear();try{peer?.destroy()}catch(e){}peer=null};
  return T}
// tests (#test): two tabs of one browser, BroadcastChannel instead of the network (messages go through JSON like with PeerJS)
function bcTr(){const T={conns:new Map()};let ch=null;
  const post=(k,to,m)=>ch?.postMessage({k,from:T.me,to,m:m===undefined?undefined:JSON.stringify(m)});
  T.open=(code,host)=>new Promise((ok,no)=>{T.me=host?'wmg-'+code:'g-'+mpCode();ch=new BroadcastChannel('wmg-mp-'+code);let to=0;
    ch.onmessage=({data:d})=>{if(d.to!=='*'&&d.to!==T.me)return;
      if(d.k==='join'&&host){T.conns.set(d.from,1);post('welcome',d.from);T.onjoin?.(d.from)}
      else if(d.k==='welcome'&&!host&&!T.conns.size){T.conns.set(d.from,1);clearTimeout(to);ok(T.me);T.onjoin?.(d.from)}
      else if(d.k==='msg'&&T.conns.has(d.from))T.onmsg?.(d.from,JSON.parse(d.m));
      else if(d.k==='leave'&&T.conns.delete(d.from))T.onleave?.(d.from)};
    if(host)ok(T.me);else{post('join','wmg-'+code);to=setTimeout(()=>{T.close();no('nf')},1500)}});
  T.send=(to,m)=>{if(to==='*'||T.conns.has(to))post('msg',to,m)};
  T.drop=id=>{if(T.conns.delete(id))post('leave',id)};
  T.close=()=>{if(ch){post('leave','*');ch.close();ch=null}T.conns.clear()};
  return T}
const mpTr=()=>location.hash==='#test'?bcTr():peerTr();

// ---- open, join, leave a room
function mpStat(k,v,bad){net.err=k?{k,v,bad}:null;const el=$('mpStat');if(!el)return;el.textContent=k?tx(k,v):'';el.classList.toggle('bad',!!bad)}
async function mpOpen(host){if(net.tr)return;
  const name=mpClean($('mpName').value);if(!name){mpStat('mp.err.name',null,true);$('mpName').focus();return}
  net.name=name;$('mpName').value=name;savePref();
  let code=host?mpCode():$('mpCode').value.toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!host&&code.length!==MP_LEN){net.invite=false;mpStat('mp.err.code',{n:MP_LEN},true);renderMp();$('mpCode').focus();return}
  net.keep=net.keep||{gm:G.gm,region:G.region,pro:G.pro};
  for(let i=0;;i++){const T=mpTr();Object.assign(net,{tr:T,host,code,me:'',hostId:host?'wmg-'+code:'',players:new Map(),round:0,dead:false,on:false});mpWire(T);
    mpStat(host?'mp.st.creating':'mp.st.joining');renderMp();
    try{const me=await T.open(code,host);if(net.tr!==T)return; // given up meanwhile
      net.me=me;net.on=true;net.invite=false;
      if(host){const gm=mpModes().some(m=>m.k===G.gm)?G.gm:'name';net.cfg={gm,region:mpRegions(gm).some(r=>r.k===G.region)?G.region:'eu',pro:G.pro};
        net.players.set(me,{id:me,name,host:true,ready:true});mpStat(null);showView('lobby')}
      return}
    catch(k){if(net.tr!==T)return;net.tr=null;net.invite=false;if(k!=='taken')net.keep=null;if(k==='taken'&&host&&i<3){code=mpCode();continue}
      mpStat('mp.err.'+(['nf','net','timeout','load','rtc'].includes(k)?k:'other'),null,true);renderMp();return}}}
// invitation link: with a known name straight into the room, else the view asks only for the name
function mpInvite(code){net.join=code;net.invite=true;showView('mp',false);if(net.name)mpOpen(false);else $('mpName').focus()}
function mpWire(T){
  T.onjoin=id=>{if(net.tr!==T||net.host)return;net.hostId=id;T.send(id,{t:'hello',v:MPV,fp:mpFp(),name:net.name})}; // the host waits for hello
  T.onleave=id=>{if(net.tr===T)mpGone(id)};
  T.onmsg=(id,m)=>{if(net.tr!==T||!m||typeof m!=='object'||typeof m.t!=='string')return;try{(net.host?mpHostMsg:mpGuestMsg)(id,m)}catch(e){}}}
// back to being alone: the solo choice of mode and region comes back
function mpReset(){if(net.tr)net.tr.close();Object.assign(net,{on:false,tr:null,host:false,code:'',me:'',hostId:'',players:new Map(),round:0,seed:0,dead:false,last:null,fitR:null,invite:false});
  if(net.keep){Object.assign(G,net.keep);net.keep=null}if(ref?.mp)ref=null}
function mpLeave(){if(net.tr){if(net.host)net.tr.send('*',{t:'bye',why:'closed'});else net.tr.send(net.hostId,{t:'bye'})}
  const play=G.mode==='play'||G.mode==='end';mpReset();if(play)goMenu('mp');else showView('mp');mpStat(null)}
// the host takes the room along: asks first while somebody else is in it
function mpLeaveAsk(){const o=mpOthers().filter(p=>!p.left);if(net.host&&net.tr&&o.length)ask('mp.close',mpLeave,document.activeElement,{n:o.map(p=>p.name).join(', ')});else mpLeave()}
addEventListener('pagehide',()=>{if(!net.tr)return;if(net.host)net.tr.send('*',{t:'bye',why:'closed'});else net.tr.send(net.hostId,{t:'bye'});net.tr.close()});
// the host refuses a player: says why, then closes
function mpRefuse(id,why){net.tr.send(id,{t:'bye',why});setTimeout(()=>net.tr?.drop(id),400)}
// a connection closed
function mpGone(id){
  if(!net.host){if(id===net.hostId)mpDead('lost');return}
  const p=net.players.get(id);if(!p)return;
  const lost=G.mode==='play'&&mpOn(p),said=G.mode==='end'&&!net.last, // said: the banner of the end screen tells it (renderOut)
    stay=mpIn(p)&&(G.mode==='play'||G.mode==='end'); // stays in the result
  p.left=true;mpSettle();if(!said)mpSay(tx(lost?'mp.lost':'mp.left',{n:p.name}),3600);if(!stay)net.players.delete(id);
  mpLobbySend();mpChanged()}
// the host is gone or closed the room: in the menu back to the start; in a round it can still be played to its end
function mpDead(why){const h=net.players.get(net.hostId);net.tr?.close();net.tr=null;net.dead=true;net.why=why==='closed'?why:'lost';
  if(G.mode==='play'||G.mode==='end'){if(h&&mpSt(h)==='play')h.left=true;toast(tx('mp.err.'+net.why)+(G.mode==='play'?' '+tx('mp.play.on'):''),4200);mpChanged()}
  else{mpReset();showView('mp');mpStat('mp.err.'+why,null,true)}}

// ---- messages. Host: hello, ready, prog, done, win, quit, bye. Guests: lobby, start, prog, done, win, quit (of others, id = whose), bye
function mpHostMsg(id,m){const p=net.players.get(id);
  if(m.t==='hello'){if(p)return;
    if(m.v!==MPV||m.fp!==mpFp())return mpRefuse(id,'ver');
    if([...net.players.values()].filter(q=>!q.left).length>=MP_MAX)return mpRefuse(id,'full');
    const name=mpClean(m.name)||'?';net.players.set(id,{id,name,ready:false});sfx('ok');toast(tx('mp.joined',{n:name}),2600);mpLobbySend();mpChanged();return}
  if(!p)return;
  if(m.t==='ready'){p.ready=m.on===true;if(p.ready){sfx('soft');toast(tx('mp.readyT',{n:p.name}),2200)}mpLobbySend();mpChanged()}
  else if(m.t==='bye'){net.tr.drop(id);mpGone(id)}
  else{const c=mpPlayerMsg(id,m);if(c)for(const q of mpOthers())if(q.id!==id&&!q.left)net.tr.send(q.id,{...c,id})}} // forward to the others
function mpGuestMsg(id,m){if(id!==net.hostId)return;
  if(m.t==='lobby')mpLobbyIn(m);
  else if(m.t==='start')mpBegin(m);
  else if(m.t==='bye')mpDead(['full','ver','closed'].includes(m.why)?m.why:'lost');
  else if(typeof m.id==='string'&&m.id!==net.me)mpPlayerMsg(m.id,m)}
// progress, result or leaving of another player in the running round; returns the checked message (for forwarding) or null
function mpPlayerMsg(id,m){const p=net.players.get(id),n=G.order.length;if(!p||id===net.me||!mpIn(p)||m.r!==net.round||p.done||p.won||p.quit)return null;
  const sp=Array.isArray(m.sp)&&m.sp.length<=n&&m.sp.every(v=>isNum(v,0,1e9))?m.sp.slice():null,now=performance.now();let c=null;
  if(m.t==='prog'&&sp&&isInt(m.idx,0,n)&&isInt(m.err,0,1e5)&&isNum(m.pen,0,1e7)&&isNum(m.time,0,1e9)){
    c={t:'prog',r:m.r,idx:m.idx,err:m.err,pen:m.pen,sp,time:m.time};p.prog={idx:c.idx,err:c.err,pen:c.pen,sp,t:c.time,at:now}}
  else if(m.t==='done'&&sp&&isNum(m.time,0,1e9)&&isNum(m.pen,0,1e7)&&isInt(m.err,0,1e5)&&isInt(m.miss,0,n)){
    c={t:'done',r:m.r,time:m.time,pen:m.pen,err:m.err,miss:m.miss,sp};
    p.done={t:c.time,pen:c.pen,err:c.err,miss:c.miss};p.prog={idx:n,err:c.err,pen:c.pen,sp,t:c.time,at:now};
    mpSettle();if(G.mode!=='end')mpSay(tx('mp.done',{n:p.name,t:fmt(c.time)}),2600)}
  // won without a time: only when everybody else in the round (this browser too) has left it
  else if(m.t==='win'&&[...net.players.values()].every(q=>q===p||!mpIn(q)||['quit','left'].includes(mpSt(q)))){c={t:'win',r:m.r};p.won=true;mpSettle();if(G.mode==='menu')mpSay('',3000)}
  else if(m.t==='quit'){c={t:'quit',r:m.r};p.quit=true;mpSettle();if(G.mode!=='end')mpSay(tx(G.mode==='play'&&mpGoneAll()?'mp.quitW':'mp.quitT',{n:p.name}),3600)}
  if(c)mpChanged(c.t==='prog');return c}
// to the host (guest) or to everyone (host); the host marks its own messages with its id
function mpUp(m){if(!net.tr)return;if(net.host)net.tr.send('*',{...m,id:net.me});else net.tr.send(net.hostId,m)}
function mpLobbySend(){if(!net.host||!net.tr)return;const{gm,region,pro}=net.cfg;
  net.tr.send('*',{t:'lobby',gm,region,pro,players:[...net.players.values()].filter(p=>!p.left).map(p=>({id:p.id,name:p.name,ready:!!p.ready,host:!!p.host,play:mpOn(p)}))})}
function mpLobbyIn(m){const gm=m.gm;if(!mpModes().some(x=>x.k===gm)||!mpRegions(gm).some(r=>r.k===m.region)||!Array.isArray(m.players)||m.players.length>MP_MAX)return;
  const L=m.players.filter(q=>q&&typeof q.id==='string'&&q.id.length<=64);if(!L.some(q=>q.id===net.me))return;
  net.cfg={gm,region:m.region,pro:m.pro===true};const old=net.players;net.players=new Map();
  for(const q of L)net.players.set(q.id,{...(old.get(q.id)||{}),id:q.id,name:mpClean(q.name)||'?',ready:q.ready===true,host:q.id===net.hostId,play:q.play===true,left:false});
  for(const[id,p]of old)if(!net.players.has(id)&&mpOn(p)&&G.mode!=='menu')net.players.set(id,{...p,left:true}); // left during the round: stays in the result
  if(G.mode==='menu'&&mv!=='lobby'){mpStat(null);showView('lobby')}else mpChanged()}
// something about the players changed: draw what is on screen again. prog = only somebody's progress (every 2 s and more often):
// then only the lines of the players, a rebuilt button would swallow a click
function mpChanged(prog){mpSettle();const o=mpOpp();if(ref?.mp)ref.sp=o?.prog?.sp||[];if(!$('quit').hidden)mpQuitText();
  if(G.mode==='menu'&&mv==='lobby'){if(prog)lbPlayers();else renderLobby()}else if(G.mode==='end'&&endI?.mp){if(prog)renderVs();else renderEnd()}}
// outcome of the round once nobody is playing any more, else null: k = win | lose (n = who won) | tie | none
function mpVerdict(L=mpRank()){if(!L.length||L.some(x=>x.st==='play'))return null;const[a,b]=L,t=x=>Math.round(mpNow(x.p)/100);
  if(a.st!=='done'&&a.st!=='won')return{k:'none'};
  if(b&&a.st==='done'&&b.st==='done'&&t(a)===t(b))return{k:'tie'};
  return a.p.id===net.me?{k:'win'}:{k:'lose',n:a.p.name}}
// keeps the outcome for the room (net.last): the players of the round may be gone by the time it is read
function mpSettle(){const me=mpMe();if(!net.last&&me&&mpIn(me))net.last=mpVerdict()}
// toast about another player; in the room with the outcome, there is no result screen there
function mpSay(s,ms){toast([s,G.mode==='menu'&&net.last?tx('mp.end.'+net.last.k,net.last):''].filter(Boolean).join('\n'),ms)}

// ---- the round
// a new round (also the rematch) only when every other player said ready: nobody is thrown out of their end screen
function mpCanStart(){if(!net.host||!net.tr||!net.on)return false;const o=mpOthers().filter(p=>!p.left);
  return o.length>=1&&!o.some(mpBusy)&&o.every(p=>p.ready)}
function mpStart(){if(!mpCanStart())return;const{gm,region,pro}=net.cfg,set=setFor(region,gm,pro);
  const order=gm==='chain'?makeChains(set):shuffle([...set]);if(!order.length){toast(tx('mp.err.empty'));return}
  const m={t:'start',r:net.round+1,gm,region,pro,order,seed:crypto.getRandomValues(new Uint32Array(1))[0]>>>1};
  net.tr.send('*',m);mpBegin(m)}
// a round starts (host: its own start message): same targets in the same order for everyone; checked against the own data
function mpBegin(m){const gm=m.gm,region=m.region,pro=m.pro===true;
  if(!mpModes().some(x=>x.k===gm)||!mpRegions(gm).some(r=>r.k===region)||!isInt(m.r,1,1e6)||!isInt(m.seed,0,2**31)||!Array.isArray(m.order)||m.order.length>500)return;
  const set=setFor(region,gm,pro);let order=m.order;
  if(gm==='chain'){if(!order.length||!order.every(k=>k&&set.has(k.s)&&set.has(k.t)&&isInt(k.o,1,60)))return;order=order.map(k=>({s:k.s,t:k.t,o:k.o}))}
  else if(order.length!==set.size||new Set(order).size!==set.size||!order.every(id=>set.has(id)))return;
  for(const[id,p]of net.players)if(p.left)net.players.delete(id);
  for(const p of net.players.values())Object.assign(p,{in:m.r,play:false,prog:null,done:null,won:false,quit:false,ready:!!p.host});
  Object.assign(net,{round:m.r,seed:m.seed,cfg:{gm,region,pro},told:false,last:null});
  Object.assign(G,{gm,region,pro,set});$('quit').hidden=true;beginRound(order)}
// the own progress goes out when it changes, else every 2 s (the others carry the time on in between)
let mpT=0,mpLast='';
setInterval(()=>{if(!net.on||!net.round||G.mode!=='play'||cd)return;const now=performance.now(),k=[G.idx,G.err,G.pen].join();
  if(k!==mpLast||now-mpT>2000){mpLast=k;mpT=now;mpUp({t:'prog',r:net.round,idx:G.idx,err:G.err,pen:G.pen,sp:G.sp||[],time:Math.round(elapsed()+G.pen*1000)})}},150);
// the own round is over (finish in game.js); won = ended early because everybody else is gone: no time
function mpFinish(total,miss,won){const me=mpMe();if(me){if(won)me.won=true;else me.done={t:Math.round(total),pen:G.pen,err:G.err,miss}}
  mpUp(won?{t:'win',r:net.round}:{t:'done',r:net.round,time:Math.round(total),pen:G.pen,err:G.err,miss,sp:G.sp||[]});mpLobbySend();mpSettle()}
// everybody else left the round: straight to the result instead of playing on (for the own best time)
function mpWin(){if(G.mode!=='play'||!mpGoneAll())return;if(cd)G.t0=performance.now();stopCd();clearTimeout(settleT);lock=false;disarm();pin=shot=null;toastEl.classList.remove('on');finish(true)}
// Menü / Esc in a round: no pause, the clock runs on; leaving gives the round to the others
function mpQuitAsk(){const q=$('quit');if(!q.hidden){q.hidden=true;return}mpQuitText();q.hidden=false;$('bStay').focus()}
// also while the question is open (mpChanged): the opponent may leave first, then there is nothing to give away
function mpQuitText(){const win=mpGoneAll(),b=$('bQuit');$('qHead').textContent=tx(win?'mp.quit.hw':'mp.quit.h');
  $('qText').textContent=win?tx('mp.quit.w',{n:mpRivals().map(p=>p.name).join(', ')}):tx('mp.quit.p',{n:mpOpp()?.name||''})+(net.tr?' '+tx('mp.quit.room'):'');
  b.textContent=tx(win?'mp.win.go':'mp.quit.go');b.classList.toggle('danger',!win);if(win)toastEl.classList.remove('on')} // the toast says the same and would lie over it
function mpQuit(){$('quit').hidden=true;if(G.mode!=='play')return;const me=mpMe();if(me)me.quit=true;endI={mp:true,quit:true};mpUp({t:'quit',r:net.round});mpLobbySend();mpSettle();stopCd();if(net.dead){mpReset();goMenu('mp')}else goMenu('lobby')}
$('bStay').onclick=()=>{$('quit').hidden=true;typeFocus()};$('bQuit').onclick=()=>mpGoneAll()?mpWin():mpQuit();$('bWin').onclick=mpWin;
// order of the result: finished by time, then the ones still playing (furthest first), then the ones who left
function mpRank(){const w={done:0,won:0,play:1,quit:2,left:3};
  return[...net.players.values()].filter(mpIn).map(p=>({p,st:mpSt(p)})).sort((a,b)=>w[a.st]-w[b.st]||(a.st==='done'?mpNow(a.p)-mpNow(b.p):(b.p.prog?.idx||0)-(a.p.prog?.idx||0)))}

// ---- screens: start view (name, create, join), room (players, mode, region), opponent in the HUD, result
function renderMp(){const busy=!!net.tr&&!net.on;$('mpName').value=document.activeElement===$('mpName')?$('mpName').value:net.name;
  if(net.join&&!$('mpCode').value){$('mpCode').value=net.join;net.join=''}
  document.querySelector('[data-v=mp]').classList.toggle('invite',net.invite);$('mpInv').hidden=!net.invite;$('mpInv').textContent=tx('mp.invited',{c:$('mpCode').value});
  $('bHost').disabled=$('bJoin').disabled=busy;$('bMpCancel').hidden=!busy;
  if(net.err)mpStat(net.err.k,net.err.v,net.err.bad);else mpStat(null);
  $('plabel').textContent=tx('mp.h');$('target').textContent='World Map Guesser'}
$('bHost').onclick=()=>mpOpen(true);$('bJoin').onclick=()=>mpOpen(false);
$('bMpCancel').onclick=()=>{mpReset();mpStat(null);renderMp()};
$('mpCode').addEventListener('input',e=>{const v=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,MP_LEN);if(v!==e.target.value)e.target.value=v});
for(const[el,go]of[['mpName',()=>$('mpCode').value?mpOpen(false):$('bHost').focus()],['mpCode',()=>mpOpen(false)]])
  $(el).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();go()}});
$('mpName').addEventListener('change',()=>{net.name=mpClean($('mpName').value);savePref()});
$('bLobbyX').onclick=mpLeaveAsk;
// the link to the room. Opened as a file or from localhost, the own address is no use to others: the public copy of the game is
const PLAY_URL='https://rapsci.github.io/world-map-guesser-play/';
const mpLink=()=>(/^https?:$/.test(location.protocol)&&!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)?location.origin+location.pathname:PLAY_URL)+'?join='+net.code;
const mpShares=()=>TOUCH&&!!navigator.share; // phones: the share menu (messengers) instead of the clipboard
async function mpCopy(s,k){try{await navigator.clipboard.writeText(s)}catch(e){const i=document.createElement('textarea');i.value=s;document.body.appendChild(i);i.select();document.execCommand('copy');i.remove()}
  toast(tx(k),2200)}
$('bCopyLink').onclick=async()=>{const s=mpLink();
  if(mpShares())try{await navigator.share({title:'World Map Guesser',url:s});return}catch(e){if(e.name==='AbortError')return}
  mpCopy(s,'mp.copied.link')};
$('bCopyCode').onclick=()=>mpCopy(net.code,'mp.copied.code'); // for someone who already has the game open
// mode, region and pro mode the host has chosen: "Flaggen · Afrika · Profi"
const mpCfgTx=()=>{const{gm,region,pro}=net.cfg;return modeOf(gm).n+' · '+REG.find(r=>r.k===region).n+proTag(gm,pro)};
function lbPlayers(){const ul=$('lbPlayers');ul.innerHTML='';
  for(const p of net.players.values()){if(p.left)continue;const li=document.createElement('li'),busy=mpBusy(p);
    li.className=p.host||p.ready?'ready':'';li.innerHTML='<i></i><b></b><small></small>';li.children[1].textContent=p.name+(p.id===net.me?' ('+tx('mp.you')+')':'');
    li.children[2].textContent=busy?tx('mp.tag.playing')+(mpIn(p)?` · ${p.prog?.idx||0} / ${G.order.length}`:''):p.host?tx('mp.tag.host'):tx(p.ready?'mp.tag.ready':'mp.tag.wait');ul.appendChild(li)}
  for(let i=[...net.players.values()].filter(p=>!p.left).length;i<MP_MAX;i++){const li=document.createElement('li');li.className='empty';li.textContent=tx('mp.empty');ul.appendChild(li)}}
function renderLobby(){if(!net.on){showView('mp');return}const{gm,region,pro}=net.cfg,h=net.host,me=mpMe();
  $('lbCode').textContent=net.code;$('bCopyLink').textContent=tx(mpShares()?'mp.share.link':'mp.copy.link');
  lbPlayers();$('lbLast').hidden=!net.last;$('lbLast').textContent=net.last?tx('mp.last.'+net.last.k,net.last):'';
  const mb=$('lbModes');mb.innerHTML='';mb.classList.toggle('ro',!h);
  for(const m of mpModes()){const b=document.createElement('button');b.setAttribute('aria-pressed',m.k===gm);b.disabled=!h;b.style.setProperty('--c',m.c);
    b.innerHTML=`<span class="ic">${icon(m)}</span><span></span>`;b.lastChild.textContent=m.n;b.title=m.s;
    b.onclick=()=>{net.cfg.gm=m.k;if(!mpRegions(m.k).some(r=>r.k===net.cfg.region))net.cfg.region='eu';mpCfgChanged()};mb.appendChild(b)}
  // the room keeps its size whatever the mode: every region stays (the ones a mode lacks are greyed out), the pro switch only turns invisible
  const rb=$('lbRegions'),av=new Set(mpRegions(gm).map(r=>r.k));rb.innerHTML='';rb.classList.toggle('ro',!h);
  for(const r of mpRegions('name')){const b=document.createElement('button'),ok=av.has(r.k),n=ok?setFor(r.k,gm,pro).size:0;b.dataset.k=r.k;b.setAttribute('aria-pressed',r.k===region);b.disabled=!h||!ok;b.classList.toggle('na',!ok);
    b.innerHTML='<b></b><span class="num"></span>';b.firstChild.textContent=r.n;b.lastChild.textContent=!ok?tx('mp.reg.na'):gm==='chain'?tp('chains',CHAINS,{n:CHAINS}):tp('countries',n,{n});
    b.onclick=()=>{net.cfg.region=r.k;mpCfgChanged()};rb.appendChild(b)}
  $('lbProBox').style.visibility=gm==='chain'?'hidden':'';$('lbPro').classList.toggle('ro',!h);
  segBtns($('lbPro'),proItems(),pro,v=>{net.cfg.pro=v;mpCfgChanged()},!h);
  // all descriptions lie on top of each other, only the chosen one is visible: the box is as tall as the longest one
  const db=$('lbDesc');db.innerHTML='';for(const m of mpModes()){const s=document.createElement('span');s.textContent=m.d;s.hidden=m.k!==gm;db.appendChild(s)}
  const go=$('bMpGo'),o=mpOthers().filter(p=>!p.left),late=o.find(mpBusy),slow=o.find(p=>!p.ready);
  if(h){go.disabled=!mpCanStart();go.textContent=!o.length?tx('mp.go.wait'):late?tx('mp.go.busy',{n:late.name}):slow?tx('mp.go.ready',{n:slow.name}):tx('mp.go')}
  else{go.disabled=!net.tr;go.textContent=tx(me?.ready?'mp.unready':'mp.ready')}
  const hp=net.players.get(net.hostId),hb=!!hp&&mpBusy(hp);
  $('lbNote').textContent=h?'':tx(hb?(me?.ready?'mp.guest.busyR':'mp.guest.busy'):me?.ready?'mp.guest.ready':'mp.guest',{n:hp?.name||''});
  G.set=setFor(region,gm,pro);dirty=true;if(net.fitR!==region){net.fitR=region;fitRegion(region)}
  $('plabel').textContent=tx('mp.room',{c:net.code});$('target').textContent=mpCfgTx()}
// the host changed mode, region or pro mode: ready stays, only the guest's own button (or a new round) changes it
function mpCfgChanged(){mpLobbySend();renderLobby()}
// guest: ready or not (in the room and on the end screen)
function mpReady(){const me=mpMe();if(net.host||!me||!net.tr)return;me.ready=!me.ready;net.tr.send(net.hostId,{t:'ready',on:me.ready});mpChanged()}
$('bMpGo').onclick=()=>net.host?mpStart():mpReady();
// the others in the HUD, beside the clock: name, time, progress; once all of them left the round, the way to the result instead of the progress
function renderOpp(){const on=net.on&&!!net.round&&G.mode==='play',box=$('oppRows');$('opp').hidden=!on;if(!on)return;const L=mpRivals(),n=G.order.length,win=mpGoneAll();
  $('opp').classList.toggle('alone',win);$('oppWin').hidden=!win;
  while(box.children.length>L.length)box.lastChild.remove();
  while(box.children.length<L.length){const d=document.createElement('div');d.className='orow';d.innerHTML='<b></b><span class="num"></span><small class="num"></small><div class="bar"><i></i></div>';box.appendChild(d)}
  L.forEach((p,i)=>{const d=box.children[i],st=mpSt(p),idx=p.prog?.idx||0,cl='orow '+st,w=(n?Math.min(1,idx/n)*100:0)+'%',bar=d.children[3].firstChild;if(d.className!==cl)d.className=cl;
    setTx(d.children[0],p.name);
    setTx(d.children[1],st==='quit'?tx('mp.st.quit'):st==='left'?tx('mp.st.left'):fmt(mpNow(p)));
    setTx(d.children[2],G.gm==='chain'?tx('prog.chain',{i:Math.min(idx+1,n),n}):tx('mp.opp.sub',{i:idx,n,e:errs(p.prog?.err||0)}));
    if(bar.w!==w)bar.style.width=bar.w=w})}
// banner on top of the end screen: won, lost or a tie in its colour, below it the gap to the opponent (from the times as they are shown: tenths),
// or who is still playing. Touched only when it changes: renderVs runs four times a second while the opponent plays
function renderOut(L,v){const el=$('eOut'),k=v?v.k:'wait',o=L.find(x=>x.p.id!==net.me&&(k!=='wait'||x.st==='play')),n=o?.p.name||'',t=x=>Math.round(mpNow(x.p)/100)*100;
  let gap='',by='';if(o&&v){if(o.st==='done'){const d=t(L.find(x=>x.p.id===net.me))-t(o);gap=fmtDelta(d,false)[0];by=tx(d<0?'mp.out.fast':d>0?'mp.out.slow':'mp.out.same',{n})}else by=tx('mp.quitT',{n})}
  const s=[v?tx('mp.out.'+k):tx('mp.end.wait',{n}),gap,by],key=[k,...s].join('|');if(el.dataset.key===key)return;el.dataset.key=key;el.className=k;
  el.children[0].textContent=s[0];const p=el.children[1];p.hidden=!by;p.children[0].textContent=gap;p.children[1].textContent=by}
// end screen: the outcome, everyone with time and penalties
function renderVs(){const L=mpRank(),ol=$('eVs'),head=$('eRec');ol.innerHTML='';head.innerHTML='';
  L.forEach((x,i)=>{const p=x.p,li=document.createElement('li'),me=p.id===net.me;li.className=(me?'me '+(mpVerdict(L)?.k||'')+' ':'')+x.st;li.innerHTML='<span></span><span></span><small></small><span></span>';
    li.children[0].textContent=x.st==='done'||x.st==='won'?i+1+'.':'·';li.children[1].textContent=p.name+(me?' ('+tx('mp.you')+')':'');
    const d=me&&x.st==='done'?{t:endI.total,pen:G.pen,err:G.err}:p.done,n=G.order.length;
    li.children[2].textContent=x.st==='done'?tx('mp.end.pen',{s:d.pen,e:errs(d.err)}):x.st==='play'||x.st==='won'?progressText(G.gm,me?G.idx:p.prog?.idx||0,n):tx(x.st==='quit'?'mp.st.quit':'mp.st.left');
    li.children[3].textContent=['quit','left','won'].includes(x.st)?'–':fmt(me&&x.st==='done'?endI.total:mpNow(p));ol.appendChild(li)});
  const v=mpVerdict(L);renderOut(L,v);
  if(v&&!net.told){net.told=true;if(L[0].p.id===net.me&&v.k!=='none')setTimeout(()=>sfx('record'),300)}
  if(endI.isRec){const r=document.createElement('span');r.className='rec';r.textContent=tx('end.rec');head.append(r)} // faster than the own best time so far
  // host: rematch once everyone is ready, nobody left in the room: back there for a new player; guest: says ready for the next round here
  // (with what the host has chosen meanwhile); the room is gone: why, and the way to the main menu
  const rb=$('bRematch'),me=mpMe(),hn=net.players.get(net.hostId)?.name||'',c=net.cfg,o=mpOthers().filter(p=>!p.left),empty=net.host&&!o.length,lv=$('bLeave');rb.hidden=!net.tr;
  if(empty){rb.disabled=false;rb.textContent=tx('mp.end.invite')}
  else if(net.host){const late=o.find(mpBusy),slow=o.find(p=>!p.ready);rb.disabled=!mpCanStart();
    rb.textContent=late?tx('mp.go.busy',{n:late.name}):slow?tx('mp.go.ready',{n:slow.name}):tx('mp.end.rematch')}
  else{rb.disabled=false;rb.textContent=tx(me?.ready?'mp.end.unready':'mp.end.ready')}
  lv.dataset.i18n=net.tr?'mp.end.leave':'end.home';lv.textContent=tx(lv.dataset.i18n);$('bToRoom').hidden=!net.tr||empty;
  const next=c.gm!==G.gm||c.region!==G.region||proOn(c.gm,c.pro)!==proOn()?'\n'+tx('mp.end.next',{m:mpCfgTx()}):'';
  $('eMpNote').textContent=!net.tr?tx('mp.err.'+net.why):empty?mpRivals().filter(p=>p.left).map(p=>tx('mp.left',{n:p.name})).join('\n'):net.host?'':tx(me?.ready?'mp.guest.ready':'mp.end.hostNote',{n:hn})+next}
$('bRematch').onclick=()=>!net.host?mpReady():mpOthers().some(p=>!p.left)?mpStart():goMenu('lobby');$('bToRoom').onclick=()=>goMenu('lobby');$('bLeave').onclick=mpLeaveAsk;
// while someone is still playing, the end screen counts their time on
setInterval(()=>{if(net.on&&G.mode==='end'&&endI?.mp&&mpRank().some(x=>x.st==='play'))renderVs()},250);
