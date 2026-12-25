// Languages: lang/<key>.js files, texts (tx/tp), data in the chosen language (dat), static labels, switching the language.
const $=id=>document.getElementById(id);
// ---- languages. One file per language, lang/<key>.js, registers itself in window.WMG_LANGS (README, section "Sprachen"):
//   meta {name, short, locale, dir?} · ui {key: text} · data {n, cap, lang, cur, part} = translations of the German data in map.js / info.js (the base language has none)
// The chosen language is saved in the preferences; without one the first browser language that exists here is used, else FALL.
// saved preferences, read once at the start; every file takes its own from here (written by savePref in main.js)
const PREF='wmg.pref.v1',PREFS=(()=>{try{return JSON.parse(localStorage.getItem(PREF))||{}}catch(e){return{}}})();
const LANGS=window.WMG_LANGS||{},LANG_KEYS=Object.keys(LANGS);
const BASE='de',FALL='en'; // BASE = language of map.js / info.js · FALL = shown where a text is missing in the chosen language
let lang=(()=>{if(LANGS[PREFS.lang])return PREFS.lang;
  for(const l of navigator.languages||[navigator.language]){const k=String(l).slice(0,2).toLowerCase();if(LANGS[k])return k}
  return LANGS[FALL]?FALL:LANG_KEYS[0]})();
const locale=()=>LANGS[lang].meta.locale;
const raw=k=>{for(const l of[lang,FALL,BASE]){const v=LANGS[l]?.ui[k];if(v!=null)return v}return k};
const fill=(s,v)=>v?s.replace(/\{(\w+)\}/g,(m,x)=>x in v?v[x]:m):s;
const tx=(k,v)=>fill(raw(k),v); // text with {placeholders}
const tp=(k,n,v)=>{const c=new Intl.PluralRules(locale()).select(n),r=raw(k+'.'+c);return fill(r!==k+'.'+c?r:raw(k+'.other'),v)}; // plural: k.one / k.few / k.other … by the language's rules
// texts for data from map.js / info.js: chosen language → FALL → German original; allNames = the same word in every language (the search finds all of them)
const dat=(kind,key,orig)=>{if(lang===BASE)return orig;for(const l of[lang,FALL]){const v=LANGS[l]?.data?.[kind]?.[key];if(v!=null)return v}return orig};
const allNames=(kind,key,orig)=>LANG_KEYS.map(l=>l===BASE?orig:LANGS[l].data?.[kind]?.[key]).filter(Boolean);
const errs=e=>tp('err',e,{e}),stepsTx=s=>tp('step',s,{s});
// language buttons: every [data-langs] box gets one button per language, labelled with meta.short or meta.name
for(const box of document.querySelectorAll('[data-langs]'))for(const l of LANG_KEYS){const b=document.createElement('button');b.dataset.lang=l;b.textContent=LANGS[l].meta[box.dataset.langs];box.appendChild(b)}
// static texts: data-i18n (text), data-i18n-ph (placeholder), data-i18n-aria (aria-label), data-i18n-title (tooltip); data-lang buttons show the current language
function applyStatic(){document.documentElement.lang=lang;document.documentElement.dir=LANGS[lang].meta.dir||'ltr';
  for(const e of document.querySelectorAll('[data-i18n]'))e.textContent=tx(e.dataset.i18n);
  for(const e of document.querySelectorAll('[data-i18n-ph]'))e.placeholder=tx(e.dataset.i18nPh);
  for(const e of document.querySelectorAll('[data-i18n-aria]'))e.setAttribute('aria-label',tx(e.dataset.i18nAria));
  for(const e of document.querySelectorAll('[data-i18n-title]'))e.title=tx(e.dataset.i18nTitle);
  for(const b of document.querySelectorAll('[data-lang]'))b.setAttribute('aria-pressed',b.dataset.lang===lang)}
applyStatic();$('plabel').textContent=tx('loading');

// ---- language switch: names, static texts and whatever is on screen are drawn again, the game goes on
function setLang(l){if(l===lang||!LANGS[l])return;lang=l;savePref();relabel()}
function relabel(){applyStatic();setHint();if(!M)return;
  applyNames();sIdx=null;if(sIn.value)srchRender();
  if(G.mode==='menu')renderView();
  else if(G.mode==='play'||G.mode==='pause'){if(cd||G.needCd)$('plabel').textContent=tx('cd.soon');else{setTarget();hud();if(G.gm==='rev')renderAns()}if(G.mode==='pause'){pauseText();if(pauseSet())renderView()}}
  else if(G.mode==='end'){renderEnd();endLabel()}
  else if(G.mode==='learn'){renderLg();$('plabel').textContent=learnLabel();$('target').textContent=tx('learn.click')}
  if(!$('info').hidden&&infoC)showInfo(infoC);
  dirty=true}
