// Installable and offline: manifest and service worker (sw.js). Only in the online version: tools/deploy.py marks it with data-build
// on <html>. Opened by double click (file://) browsers allow neither, and with `npm run dev` stored files would hide changes.
if(document.documentElement.dataset.build){
  const l=document.createElement('link');l.rel='manifest';l.href='manifest.webmanifest';document.head.appendChild(l);
  // after the load event, so storing the files does not slow down the start
  if(navigator.serviceWorker)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))}

// settings: button to install, shown only while the browser offers it (Chrome; on the iPhone it is in the share menu)
let appEv=null;
function setApp(e){appEv=e;$('appBox').hidden=!e}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();setApp(e)});
addEventListener('appinstalled',()=>setApp(null));
$('bApp').onclick=()=>{const e=appEv;setApp(null);e?.prompt()}; // the offer works only once, Chrome sends a new one if it is declined
