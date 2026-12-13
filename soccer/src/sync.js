// Sync between devices through a secret GitHub Gist, encrypted on the device.
import { G } from './g.js';
import { SYNC } from './constants.js';
import { normLib, normPlan, normTpl } from './data.js';
import { clearHistory, freshIds, resetEditor } from './files.js';
import { renderNotice } from './menu.js';
import { renderAll } from './render.js';
import { b64u, pipeBytes } from './share.js';
import { saveNow } from './storage.js';
import { $, clone, esc, toast } from './util.js';

//
// Each device keeps its own IndexedDB copy, as before. Syncing pulls the gist,
// merges it with the local plans, library and templates item by item, and
// pushes the result back if anything changed. The gist only ever holds
// ciphertext (AES-GCM, 256-bit random "sync key" that never leaves the
// devices), so the gist being unlisted rather than truly private doesn't
// expose anything. The GitHub token and sync key live in this device's
// localStorage.

const API = 'https://api.github.com';
const TOMB_DAYS = 180;

/* ---- state kept on this device ---- */
export function syncState(){ try{ return JSON.parse(localStorage.getItem(SYNC.key))||null; }catch(e){ return null; } }
function setSyncState(s){ if(s) localStorage.setItem(SYNC.key,JSON.stringify(s)); else localStorage.removeItem(SYNC.key); }
export const syncOn=()=>{ const s=syncState(); return !!(s&&s.token&&s.gist&&s.k); };

/* ---- small helpers ---- */
// Canonical JSON (sorted keys) so the same content always hashes the same, whatever order keys were added in.
function canon(v){ if(Array.isArray(v)) return '['+v.map(canon).join(',')+']'; if(v&&typeof v==='object') return '{'+Object.keys(v).filter(k=>k!=='rev'&&v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}'; return JSON.stringify(v===undefined?null:v); }
export function hashOf(v){ const s=canon(v); let h=0x811c9dc5; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,0x01000193); } return (h>>>0).toString(36)+'.'+s.length.toString(36); }
async function aesKey(k){ return crypto.subtle.importKey('raw',b64u.dec(k),'AES-GCM',false,['encrypt','decrypt']); }
export function newSyncKey(){ return b64u.enc(crypto.getRandomValues(new Uint8Array(32))); }
export async function seal(obj,k){
  let bytes=new TextEncoder().encode(JSON.stringify(obj)), z=0;
  if(window.CompressionStream){ bytes=await pipeBytes(bytes,new CompressionStream('deflate-raw')); z=1; }
  const iv=crypto.getRandomValues(new Uint8Array(12)), ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await aesKey(k),bytes);
  return JSON.stringify({app:SYNC.app,format:1,z,iv:b64u.enc(iv),data:b64u.enc(new Uint8Array(ct))});
}
export async function unseal(text,k){
  const f=JSON.parse(text); if(!f||f.format!==1||!f.data) throw new Error('format');
  let bytes;
  try{ bytes=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64u.dec(f.iv)},await aesKey(k),b64u.dec(f.data))); }
  catch(e){ const err=new Error('key'); err.code='key'; throw err; }
  if(f.z){ if(!window.DecompressionStream) throw new Error('This browser is too old to read synced plans'); bytes=await pipeBytes(bytes,new DecompressionStream('deflate-raw')); }
  return JSON.parse(new TextDecoder().decode(bytes));
}

/* ---- GitHub ---- */
async function gh(token,path,opt={}){
  const r=await fetch(API+path,{...opt,cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28',...(opt.body?{'Content-Type':'application/json'}:{}),...(opt.headers||{})}});
  if(r.status===401||r.status===403&&!(r.headers.get('x-ratelimit-remaining')==='0')){ const e=new Error('auth'); e.code='auth'; throw e; }
  if(r.status===404){ const e=new Error('missing'); e.code='missing'; throw e; }
  if(r.status!==304&&!r.ok){ const e=new Error('GitHub error '+r.status); e.code='http'; throw e; }
  return r;
}
export async function findGist(token){
  for(let page=1;page<=10;page++){
    const list=await (await gh(token,`/gists?per_page=100&page=${page}`)).json();
    const g=list.find(x=>x.files&&x.files[SYNC.file]); if(g) return g.id;
    if(list.length<100) return null;
  }
  return null;
}
async function readGist(s){
  const r=await gh(s.token,'/gists/'+s.gist,{headers:s.etag?{'If-None-Match':s.etag}:{}});
  if(r.status===304) return null;
  const g=await r.json(), f=g.files&&g.files[SYNC.file]; if(!f) { const e=new Error('missing'); e.code='missing'; throw e; }
  let text=f.content; if(f.truncated&&f.raw_url) text=await (await fetch(f.raw_url,{cache:'no-store'})).text();
  return {etag:r.headers.get('etag')||'',text};
}
async function writeGist(s,text){ const r=await gh(s.token,'/gists/'+s.gist,{method:'PATCH',body:JSON.stringify({files:{[SYNC.file]:{content:text}}})}); return r.headers.get('etag')||''; }
export async function createGist(token,text){ const r=await gh(token,'/gists',{method:'POST',body:JSON.stringify({description:SYNC.desc,public:false,files:{[SYNC.file]:{content:text}}})}); return (await r.json()).id; }

/* ---- merging ---- */
const planTime=p=>+p.updated||0, libTime=x=>Math.max(+x.saved||0,+x.lastUsed||0), tplTime=x=>+x.saved||0;
const strip=p=>{ const q=clone(p); delete q.rev; return q; };
// Merge one collection item by item. base[id] = {h,t}: the hash and time of the item at the last sync.
// tomb['kind:id'] = time it was deleted on some device.
export function mergeList(kind,local,remote,base,tomb,timeOf,onConflict){
  const L=new Map(local.map(x=>[x.id,x])), R=new Map(remote.map(x=>[x.id,x])), out=[], now=Date.now();
  const ids=[...new Set([...L.keys(),...R.keys(),...Object.keys(base)])];
  for(const id of ids){ const l=L.get(id), r=R.get(id), b=base[id], t=tomb[kind+':'+id];
    if(l&&r){ const hl=hashOf(l), hr=hashOf(r);
      if(hl===hr) out.push(l);
      else if(b&&hl===b.h) out.push(timeOf(r)>=b.t?r:l);          // only the other side changed (or it went back in time: keep ours)
      else if(b&&hr===b.h) out.push(l);                            // only this device changed
      else { const mineNewer=timeOf(l)>=timeOf(r); out.push(mineNewer?l:r); if(onConflict) onConflict(mineNewer?r:l,out); } }
    else if(l){ if(t&&t>=timeOf(l)) continue; out.push(l); }       // deleted elsewhere, unless edited here since
    else if(r){ if(b&&!(timeOf(r)>b.t)){ tomb[kind+':'+id]=tomb[kind+':'+id]||now; continue; } // deleted here
      if(t&&t>=timeOf(r)) continue; out.push(r); } }
  return out;
}
export function mergeAll(local,remote,st){
  const tomb={...(remote.deleted||{})}, base=st.base||{p:{},l:{},t:{}}, conflicts=[];
  const plans=mergeList('p',local.plans.map(strip),(remote.plans||[]).map(normPlan).map(strip),base.p,tomb,planTime,(loser,out)=>{ const c=freshIds(clone(loser)); c.name=(c.name||'Practice')+' (other device)'; out.push(c); conflicts.push(c); });
  const library=mergeList('l',local.library,(remote.library||[]).map(normLib).filter(Boolean),base.l,tomb,libTime);
  const templates=mergeList('t',local.templates,(remote.templates||[]).map(normTpl).filter(Boolean),base.t,tomb,tplTime);
  const cut=Date.now()-TOMB_DAYS*864e5; for(const k of Object.keys(tomb)) if(tomb[k]<cut) delete tomb[k];
  const nb={p:{},l:{},t:{}}; for(const p of plans) nb.p[p.id]={h:hashOf(p),t:planTime(p)}; for(const x of library) nb.l[x.id]={h:hashOf(x),t:libTime(x)}; for(const x of templates) nb.t[x.id]={h:hashOf(x),t:tplTime(x)};
  return {data:{plans,library,templates,deleted:tomb},base:nb,conflicts};
}

/* ---- running a sync ---- */
let running=null, queued=null, timer=0, poll=0;
G.syncMsg='';
export function scheduleSync(ms=6000){ if(!syncOn()||G.syncApplying) return; clearTimeout(timer); timer=setTimeout(()=>syncNow(),ms); }
export function syncNow(quiet=true){
  if(!syncOn()) return Promise.resolve(false);
  // A sync asked for while one runs waits for it, then runs once more, so it sees the latest edits.
  if(running){ if(!queued) queued=running.then(()=>{ queued=null; return syncNow(quiet); }); return queued; }
  running=doSync(quiet).finally(()=>{ running=null; });
  return running;
}
async function doSync(quiet){
  const s=syncState();
  if(G.drag||G.drawing){ scheduleSync(3000); return false; }
  try{
    await saveNow();
    let got=await readGist(s);                                   // null: unchanged since our last sync (304)
    const localJ=hashOf({p:G.db.plans.map(strip),l:G.db.library,t:G.db.templates});
    if(!got){
      if(s.lastLocal===localJ){ s.last=Date.now(); setSyncState(s); setMsg(''); return true; } // nothing new on either side
      const copy=localStorage.getItem(SYNC.key+'.copy');
      got=copy?{etag:s.etag,text:copy}:await readGist({...s,etag:''});
    }
    const remote=await unseal(got.text,s.k); let joined=false;
    if(s.join){ delete s.join; if((remote.plans||[]).length){ const keep=G.db.plans.filter(p=>!(p.sample&&p.sample===p.updated)); if(keep.length<G.db.plans.length){ G.db.plans=keep; joined=true; } } } // a new device: drop its untouched sample plan
    const before=hashOf({p:remote.plans,l:remote.library,t:remote.templates,d:remote.deleted});
    const m=mergeAll({plans:G.db.plans,library:G.db.library,templates:G.db.templates},remote,s);
    const changedLocal=hashOf({p:m.data.plans,l:m.data.library,t:m.data.templates})!==localJ;
    if(changedLocal) applyLocal(m.data,joined);
    const after=hashOf({p:m.data.plans,l:m.data.library,t:m.data.templates,d:m.data.deleted});
    let etag=got.etag, copy=got.text;
    if(after!==before){ copy=await seal({...m.data,saved:Date.now()},s.k); etag=await writeGist(s,copy); }
    try{ localStorage.setItem(SYNC.key+'.copy',copy); }catch(e){}
    Object.assign(s,{etag,base:m.base,last:Date.now(),lastLocal:hashOf({p:m.data.plans,l:m.data.library,t:m.data.templates})}); setSyncState(s); // lastLocal: what this sync saw, so an edit made while it ran still counts as new
    if(m.conflicts.length) toast(`${m.conflicts.length===1?'A plan was':m.conflicts.length+' plans were'} changed on two devices. Both versions were kept.`);
    else if(changedLocal&&!quiet) toast('Synced: updated from your other devices');
    else if(!quiet) toast('Synced');
    setMsg(''); return true;
  }catch(e){
    console.warn('sync',e);
    const msg=e.code==='auth'?'Sync stopped: GitHub turned down the token (it may have expired). Add a new one in Settings → Sync.':e.code==='key'?'Sync stopped: the sync key on this device does not match. Check it in Settings → Sync.':e.code==='missing'?'Sync stopped: the sync gist is gone. Turn sync off and on again in Settings → Sync.':navigator.onLine===false?'':'Sync failed this time; it will try again.';
    setMsg(msg); if(!quiet&&msg) toast(msg); return false;
  }finally{ renderSyncBox(); }
}
function setMsg(m){ if(G.syncMsg!==m){ G.syncMsg=m; renderNotice(); } }
function applyLocal(d,quietCur){
  G.syncApplying=true;
  try{
    const curId=G.plan&&G.plan.id, did=G.drill&&G.drill.id, curBefore=G.plan&&hashOf(strip(G.plan));
    const old=new Map(G.db.plans.map(p=>[p.id,p]));
    G.db.plans=d.plans.map(p=>{ const o=old.get(p.id); if(o&&hashOf(strip(o))===hashOf(p)) return o; const n=normPlan(clone(p)); if(o&&o.rev) n.rev=o.rev; return n; });
    G.db.library=d.library.map(x=>normLib(clone(x))).filter(Boolean); G.db.templates=d.templates.map(x=>normTpl(clone(x))).filter(Boolean);
    if(!G.db.plans.length){ G.syncApplying=false; return; }
    const np=G.db.plans.find(p=>p.id===curId);
    if(!np){ G.plan=G.db.plans[0]; G.drill=G.plan.drills[0]; clearHistory(); resetEditor(); if(!quietCur) toast('The plan you had open was deleted on another device'); }
    else if(np!==G.plan||hashOf(strip(np))!==curBefore){ G.plan=np; G.drill=np.drills.find(x=>x.id===did)||np.drills[0]; clearHistory(); resetEditor(); }
    saveNow(); renderAll();
  }finally{ setTimeout(()=>{ G.syncApplying=false; },0); }
}

/* ---- turning it on and off ---- */
export async function syncSetup(token,key){
  token=(token||'').trim(); key=(key||'').trim();
  if(!token) throw new Error('Paste a GitHub token first');
  let gist=await findGist(token);
  if(gist){
    if(!key){ const e=new Error('needkey'); e.code='needkey'; throw e; }
    const s={token,gist,k:key,base:{p:{},l:{},t:{}},join:1}; const got=await readGist(s); await unseal(got.text,key); // checks the key
    setSyncState(s);
  } else {
    const k=key||newSyncKey(), text=await seal({plans:[],library:[],templates:[],deleted:{},saved:Date.now()},k);
    gist=await createGist(token,text); setSyncState({token,gist,k,base:{p:{},l:{},t:{}}});
  }
  startSyncLoop(); await syncNow(false); return true;
}
export function syncOff(){ setSyncState(null); try{ localStorage.removeItem(SYNC.key+'.copy'); }catch(e){} clearInterval(poll); G.syncMsg=''; renderNotice(); renderSyncBox(); }
export function setupLink(){ const s=syncState(); if(!s) return ''; return location.href.split('#')[0]+'#sync='+b64u.enc(new TextEncoder().encode(JSON.stringify({t:s.token,k:s.k}))); }
export async function checkSyncLink(){
  const h=location.hash; if(!h.startsWith('#sync=')) return false;
  history.replaceState(null,'',location.pathname+location.search);
  let v; try{ v=JSON.parse(new TextDecoder().decode(b64u.dec(h.slice(6)))); }catch(e){ toast('That sync link is damaged'); return true; }
  if(!confirm('Turn on sync on this device? Plans from your other devices will be added here, and plans on this device will be shared with them.')) return true;
  try{ await syncSetup(v.t,v.k); toast('Sync is on'); }catch(e){ toast(e.code==='auth'?'GitHub turned down the token in that link':'Could not turn on sync: '+(e.message||e)); }
  return true;
}
export function startSyncLoop(){
  clearInterval(poll); if(!syncOn()) return;
  poll=setInterval(()=>{ if(document.visibilityState==='visible') syncNow(); },120e3);
}
export function bootSync(){
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') scheduleSync(800); });
  addEventListener('online',()=>scheduleSync(800));
  checkSyncLink().then(done=>{ if(!done&&syncOn()){ startSyncLoop(); scheduleSync(1200); } });
}

/* ---- Settings → Sync ---- */
const ago=t=>{ if(!t) return 'never'; const s=Math.round((Date.now()-t)/1000); return s<60?'just now':s<3600?Math.round(s/60)+' min ago':s<86400?Math.round(s/3600)+' h ago':new Date(t).toLocaleDateString(); };
export function renderSyncBox(){
  const box=$('#syncBox'); if(!box) return; const s=syncState();
  if(!syncOn()){ box.innerHTML=`<p class="note" style="margin-top:0">Keep plans, the drill library and templates the same on your iPhone, iPad and Mac. They are stored, encrypted, in a secret gist on your own GitHub account. Settings and the roster stay on each device.</p>
    <ol class="note"><li>On GitHub, create a token: Settings → Developer settings → Fine-grained tokens → <b>Generate new token</b>, with <b>Account permissions → Gists: Read and write</b> (nothing else).</li><li>Paste it below and tap <b>Turn on sync</b>.</li><li>On your other devices, use <b>Copy setup link</b> from here once sync is on, or paste the same token and the sync key.</li></ol>
    <label class="fld">GitHub token<input id="syTok" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></label>
    <label class="fld" id="syKeyRow" hidden>Sync key (from your other device)<input id="syKey" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
    <div class="row" style="justify-content:flex-start"><button class="btn pri" data-act="syncOn">Turn on sync</button></div><p class="note" id="syMsg"></p>`; return; }
  box.innerHTML=`<p class="note" style="margin-top:0">✅ Sync is on. Last synced <b>${ago(s.last)}</b>.${G.syncMsg?`<br><b style="color:#b91c1c">${esc(G.syncMsg)}</b>`:''}</p>
   <div class="row" style="justify-content:flex-start;flex-wrap:wrap"><button class="btn pri" data-act="syncNow">Sync now</button><button class="btn" data-act="syncLink">Copy setup link</button><button class="btn" data-act="syncKey">Show sync key</button><button class="btn" data-act="syncToken">Change token</button><button class="btn danger" data-act="syncOff">Turn off on this device</button></div>
   <p class="note">The setup link holds your token and sync key. Send it only to yourself (AirDrop, Notes), open it on the other device, and it turns sync on there. Plans sync when the app opens, a few seconds after a change, and every 2 minutes while it's open.</p><div id="syExtra"></div>`;
}
