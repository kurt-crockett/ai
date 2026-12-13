// Saving: IndexedDB (one record per plan), localStorage fallback, other-window sync.
import { G } from './g.js';
import { STORE } from './constants.js';
import { newPlan, normLib, normPlan, normTpl, samplePlan } from './data.js';
import { clearHistory, freshIds, planBody, resetEditor } from './files.js';
import { renderAll } from './render.js';
import { scheduleSync } from './sync.js';
import { clone, toast, uid } from './util.js';

/* ---- storage: IndexedDB (one record per plan) with a localStorage fallback ---- */
export const TAB_ID=uid();
export const HIST_EVERY=10*60e3, HIST_MAX=30, forceHist=new Set();
export const store={ idb:null, cache:new Map(), revs:new Map(), histT:new Map(), metaJ:'', libJ:'', chan:null, persisted:null,
  open(){ return new Promise(res=>{ try{ if(!window.indexedDB) return res(false); const r=indexedDB.open('hockeyPlanner',1);
      r.onupgradeneeded=()=>{ if(!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
      r.onsuccess=()=>{ this.idb=r.result; this.idb.onversionchange=()=>this.idb.close(); res(true); }; r.onerror=()=>res(false); r.onblocked=()=>res(false);
      setTimeout(()=>res(!!this.idb),4000); }catch(e){ res(false); } }); },
  os(mode){ return this.idb.transaction('kv',mode).objectStore('kv'); },
  req(r){ return new Promise((res,rej)=>{ r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); },
  async getAll(){ const os=this.os('readonly'); const [keys,vals]=await Promise.all([this.req(os.getAllKeys()),this.req(os.getAll())]); const m={}; keys.forEach((k,i)=>m[k]=vals[i]); return m; },
  get(k){ return this.req(this.os('readonly').get(k)); },
  remember(p){ this.cache.set(p.id,JSON.stringify(p)); this.revs.set(p.id,p.rev||0); }
};
export function lsLoad(){ try{ const d=JSON.parse(localStorage.getItem(STORE)); if(d&&Array.isArray(d.plans)&&d.plans.length) return d; }catch(e){} return null; }
export function freshDB(){ const p=samplePlan(); return {plans:[p],cur:p.id,curDrill:p.drills[0].id,library:[],lastBackup:0,snooze:0,created:Date.now()}; }
export function normDB(d){ d.plans=d.plans.map(normPlan); d.library=(Array.isArray(d.library)?d.library:[]).map(normLib).filter(Boolean); d.templates=(Array.isArray(d.templates)?d.templates:[]).map(normTpl).filter(Boolean); d.lastBackup=+d.lastBackup||0; d.snooze=+d.snooze||0; d.created=+d.created||Date.now(); return d; }
export async function loadDB(){
  if(await store.open()){
    try{ const all=await store.getAll(), plans=Object.keys(all).filter(k=>k.startsWith('plan:')).map(k=>all[k]);
      let d;
      if(all.meta&&plans.length) d={...all.meta,plans,library:all.library||[],templates:all.templates||[]};
      else { d=lsLoad()||freshDB(); d.migratedFromLS=!!lsLoad(); }
      d=normDB(d); if(!all.meta||!plans.length){ store.metaJ=''; await persist(d,true); }
      else { d.plans.forEach(p=>store.remember(p)); store.metaJ=JSON.stringify(metaOf(d)); store.libJ=JSON.stringify({l:d.library,t:d.templates}); }
      store.chan=window.BroadcastChannel?new BroadcastChannel('hockeyPlanner'):null; if(store.chan) store.chan.onmessage=e=>onOtherTab(e.data);
      return d;
    }catch(e){ store.idb=null; }
  }
  return normDB(lsLoad()||freshDB());
}
export const metaOf=d=>({v:2,cur:d.cur,curDrill:d.curDrill,lastBackup:d.lastBackup||0,snooze:d.snooze||0,created:d.created||Date.now()});
G.saveT=0, G.writing=Promise.resolve();
export function save(){ clearTimeout(G.saveT); G.saveT=setTimeout(saveNow,250); }
export function saveNow(){ clearTimeout(G.saveT); G.saveT=0; if(!G.db) return G.writing; if(G.plan) G.db.cur=G.plan.id; if(G.drill) G.db.curDrill=G.drill.id;
  G.writing=G.writing.then(()=>persist(G.db)).catch(e=>{ console.error(e); toast('Could not save — storage may be full'); }); return G.writing; }
export function persist(d,first){
  if(!store.idb){ localStorage.setItem(STORE,JSON.stringify(d)); return Promise.resolve(); }
  const puts=[], live=new Set(d.plans.map(p=>p.id)), dels=[...store.cache.keys()].filter(id=>!live.has(id));
  for(const p of d.plans) if(store.cache.get(p.id)!==JSON.stringify(p)) puts.push(p);
  const metaJ=JSON.stringify(metaOf(d)), libJ=JSON.stringify({l:d.library||[],t:d.templates||[]}), libChanged=libJ!==store.libJ;
  if(!puts.length&&!dels.length&&metaJ===store.metaJ&&!libChanged) return Promise.resolve();
  return new Promise((res,rej)=>{
    const tx=store.idb.transaction('kv','readwrite'), os=tx.objectStore('kv'), conflicts=[], done=[];
    for(const p of puts){ const base=store.revs.has(p.id)?store.revs.get(p.id):null;
      os.get('plan:'+p.id).onsuccess=ev=>{ const cur=ev.target.result;
        if(!first&&cur&&base!==null&&(cur.rev||0)!==base){ conflicts.push({mine:p,theirs:cur}); return; }
        p.rev=(cur&&cur.rev||0)+1; const j=JSON.stringify(p); os.put(JSON.parse(j),'plan:'+p.id); done.push({id:p.id,j,rev:p.rev});
        const forced=forceHist.has(p.id); if(!first&&(forced||Date.now()-(store.histT.get(p.id)||0)>HIST_EVERY)){ forceHist.delete(p.id); store.histT.set(p.id,Date.now()); os.get('hist:'+p.id).onsuccess=e2=>{ const h=e2.target.result||[]; if(!forced&&h.length&&Date.now()-h[h.length-1].t<HIST_EVERY) return; if(h.length&&planBody(h[h.length-1].plan)===planBody(JSON.parse(j))) return; h.push({t:Math.max(Date.now(),h.length?h[h.length-1].t+1:0),plan:JSON.parse(j)}); while(h.length>HIST_MAX) h.shift(); os.put(h,'hist:'+p.id); }; } }; }
    for(const id of dels){ os.delete('plan:'+id); os.delete('hist:'+id); }
    os.put(metaOf(d),'meta'); if(libChanged||first){ os.put(clone(d.library||[]),'library'); os.put(clone(d.templates||[]),'templates'); }
    tx.oncomplete=()=>{
      for(const id of dels){ store.cache.delete(id); store.revs.delete(id); }
      for(const x of done){ store.cache.set(x.id,x.j); store.revs.set(x.id,x.rev); }
      store.metaJ=metaJ; store.libJ=libJ;
      const ids=done.map(x=>x.id);
      if(store.chan&&(ids.length||dels.length||libChanged)) store.chan.postMessage({from:TAB_ID,ids,dels,lib:libChanged});
      if(conflicts.length) resolveConflicts(conflicts);
      if(!first&&(ids.length||dels.length||libChanged)) scheduleSync();
      res(); };
    tx.onerror=()=>rej(tx.error); tx.onabort=()=>rej(tx.error);
  });
}
export function resolveConflicts(list){
  // Another window saved the same plan since this window loaded it: keep both versions.
  for(const {mine,theirs} of list){ const t=normPlan(clone(theirs)), i=G.db.plans.indexOf(mine); if(i<0) continue; G.db.plans[i]=t; store.remember(t);
    const di=mine.drills.indexOf(G.drill), copy=freshIds(clone(mine)); delete copy.rev; copy.name=(mine.name||'Practice')+' (this window)'; G.db.plans.push(copy);
    if(G.plan===mine){ G.plan=copy; G.drill=copy.drills[Math.max(0,di)]||copy.drills[0]; resetEditor(); } }
  saveNow(); renderAll(); toast('This plan was also changed in another window. Both versions were kept.');
}
export async function onOtherTab(m){
  if(!m||m.from===TAB_ID||!store.idb) return;
  let curChanged=false;
  for(const id of m.ids||[]){ const raw=await store.get('plan:'+id); if(!raw) continue; const p=normPlan(raw), i=G.db.plans.findIndex(x=>x.id===id);
    if(i>=0){ if(G.db.plans[i]===G.plan) curChanged=true; G.db.plans[i]=p; } else G.db.plans.push(p); store.remember(p); }
  for(const id of m.dels||[]){ const i=G.db.plans.findIndex(x=>x.id===id); if(i<0) continue; if(G.db.plans[i]===G.plan) curChanged=true; G.db.plans.splice(i,1); store.cache.delete(id); store.revs.delete(id); }
  if(m.lib){ G.db.library=((await store.get('library'))||[]).map(normLib).filter(Boolean); G.db.templates=((await store.get('templates'))||[]).map(normTpl).filter(Boolean); store.libJ=JSON.stringify({l:G.db.library,t:G.db.templates}); }
  if(!G.db.plans.length){ const p=newPlan(); G.db.plans.push(p); }
  if(curChanged){ const np=G.db.plans.find(x=>x.id===G.plan.id)||G.db.plans[0]; const did=G.drill.id; G.plan=np; G.drill=np.drills.find(x=>x.id===did)||np.drills[0]; clearHistory(); resetEditor(); toast('Updated with changes from another window'); }
  else G.plan=G.db.plans.find(x=>x.id===G.plan.id)||G.plan;
  renderAll();
}
export function touch(){ G.plan.updated=Date.now(); }
