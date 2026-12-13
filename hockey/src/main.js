// Startup.
import './constants.js';
import './util.js';
import './data.js';
import './storage.js';
import './state.js';
import './geometry.js';
import './markup.js';
import './render.js';
import './edit.js';
import './input.js';
import './anim.js';
import './files.js';
import './video.js';
import './run.js';
import './people.js';
import './history.js';
import './library.js';
import './share.js';
import './menu.js';
import './sync.js';
import './actions.js';
import { G } from './g.js';
import { logoSVG } from './files.js';
import { RINK_STYLES } from './markup.js';
import { renderNotice } from './menu.js';
import { renderAll } from './render.js';
import { runResume } from './run.js';
import { checkHashDrill } from './share.js';
import { loadDB, store } from './storage.js';
import { bootSync } from './sync.js';
import { $ } from './util.js';

G.settings.center={type:'none',text:'',initials:'',image:null,...(G.settings.center||{})};
if(!RINK_STYLES[G.settings.rinkStyle]) G.settings.rinkStyle='classic';
if(G.settings.printStyle!=='same'&&!RINK_STYLES[G.settings.printStyle]) G.settings.printStyle='same';
(()=>{ const sp=$('#splash'); $('#splashLogo').innerHTML=logoSVG(false,Math.min(220,innerWidth*0.28)); const hide=()=>{ sp.classList.add('hide'); setTimeout(()=>sp.remove(),500); }; sp.addEventListener('click',hide); setTimeout(hide,2200); })();
async function boot(){
  G.db=await loadDB();
  G.plan=G.db.plans.find(p=>p.id===G.db.cur)||G.db.plans[0];
  G.drill=G.plan.drills.find(d=>d.id===G.db.curDrill)||G.plan.drills[0];
  G.histDrill=G.drill; renderAll(); renderNotice(); bootExtras(); runResume(); checkHashDrill(); bootSync();
  try{ if(navigator.storage&&navigator.storage.persisted){ store.persisted=await navigator.storage.persisted(); if(!store.persisted&&navigator.storage.persist) store.persisted=await navigator.storage.persist(); } }catch(e){}
}
function bootExtras(){
  // No offline worker for the unbuilt modules in src/ (see build.mjs): it would serve stale code while you edit.
  if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&!/\/src\/app\.html$/.test(location.pathname)){
    navigator.serviceWorker.addEventListener('message',e=>{ if(e.data&&e.data.type==='update-ready'){ G.updateReady=true; renderNotice(); } });
    navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{ const c=navigator.serviceWorker.controller; if(c) c.postMessage('hello'); }).catch(()=>{});
  }
}
boot();

// Console and test hooks: window.plan, window.drill, etc. read and write the shared state.
for (const k of Object.keys(G)) Object.defineProperty(window, k, { get: () => G[k], set: v => { G[k] = v; }, configurable: true });
