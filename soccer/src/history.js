// Plan version history and templates.
import { G } from './g.js';
import { newDrill, newPlan, normDrill, normPlan } from './data.js';
import { clearHistory, freshIds, openDrawer, resetEditor, whenTxt } from './files.js';
import { closeModal, openModal } from './menu.js';
import { renderAll } from './render.js';
import { modal } from './state.js';
import { HIST_MAX, forceHist, saveNow, store, touch } from './storage.js';
import { $, clone, esc, toast, uid } from './util.js';

/* ================= plan version history ================= */
export async function openHistory(){
  if(!store.idb){ toast('Version history needs the browser database, which is not available here'); return; }
  forceHist.add(G.plan.id); touch(); await saveNow();
  const h=((await store.get('hist:'+G.plan.id))||[]).slice().reverse();
  openModal(`<div class="shead" style="margin-bottom:6px"><h3>🕘 Versions of “${esc(G.plan.name)}”</h3><button class="btn" data-act="closeModal">Close</button></div>
   <p class="note" style="margin-top:0">A version is kept at most every 10 minutes while you edit (the last ${HIST_MAX}). Restoring keeps the current version in this list, so you can switch back.</p>
   ${h.length?h.map((v,i)=>`<div class="libitem"><div class="li"><b>${esc(whenTxt(v.t))}${i===0?' · current':''}</b><small>${esc(v.plan.name)} · ${v.plan.drills.length} drills · ${v.plan.drills.reduce((a,d)=>a+(+d.minutes||0),0)} min · ${v.plan.drills.reduce((a,d)=>a+d.lines.length+d.objects.length,0)} items</small></div>${i?`<div class="la"><button class="btn pri" data-act="histRestore" data-t="${v.t}">Restore</button><button class="btn" data-act="histCopy" data-t="${v.t}">Open as copy</button></div>`:''}</div>`).join(''):'<p>No versions yet.</p>'}`);
  modal.querySelector('.mcard').classList.add('wide'); }
export async function histPick(t,asCopy){ const h=(await store.get('hist:'+G.plan.id))||[]; const v=h.find(x=>x.t===+t); if(!v) return;
  if(asCopy){ const p=freshIds(normPlan(clone(v.plan))); delete p.rev; p.name+=` (${whenTxt(v.t)})`; p.updated=Date.now(); G.db.plans.push(p); G.plan=p; G.drill=p.drills[0]; }
  else { const keep={id:G.plan.id,rev:G.plan.rev}; const p=normPlan(clone(v.plan)); Object.assign(p,keep); p.updated=Date.now(); G.db.plans[G.db.plans.indexOf(G.plan)]=p; G.plan=p; G.drill=p.drills.find(d=>d.id===G.drill.id)||p.drills[0]; forceHist.add(p.id); }
  clearHistory(); resetEditor(); closeModal(); await saveNow(); renderAll(); toast(asCopy?'Opened the old version as a copy':'Version restored'); }

/* ================= plan templates ================= */
export const BUILTIN_TPL=[
  {id:'b60',name:'60 min team practice',drills:[['Warm-up with the ball',10,'Dribbling, dynamic stretches.'],['Passing and receiving',10,'Two-touch, first touch away from pressure.'],['Rondo',10,'4v1 or 5v2, quick passing.'],['Finishing',12,'Shots after a pass or a dribble.'],['Small-sided game',13,'4v4 with goals, quick decisions.'],['Cool-down',5,'']]},
  {id:'b45',name:'45 min U8 stations',drills:[['Warm-up and fun',7,'Tag with a ball, red light green light.'],['Stations (rotate every 8 min)',24,'Three stations: dribbling, passing, shooting.'],['Small-sided game',10,'3v3, no goalkeepers.'],['Wrap-up',4,'Water, high fives.']]},
  {id:'b75',name:'75 min with goalkeepers',drills:[['Warm-up and keeper handling',10,''],['Possession',15,'Rondos into positional play.'],['Build-up from the back',15,'Keeper and back line, play through the thirds.'],['Attacking patterns',15,'Overlaps, crosses and finishing.'],['Set pieces',8,'Corners and free kicks.'],['Scrimmage',12,'']]}];
export function tplToPlan(t){ const p=newPlan(t.name); p.drills=t.drills.map(d=>{ if(Array.isArray(d)){ const n=newDrill(d[0]); n.minutes=d[1]; n.notes=d[2]; return n; } const c=clone(d); c.id=uid(); delete c.libId; return normDrill(c); }); return p; }
export function openNewPlan(){ const mine=G.db.templates||[];
  openModal(`<h3>＋ New plan</h3><div class="plist"><button class="btn" data-act="newFromTpl" data-id=""><b>Blank plan</b><span>One empty drill</span></button>
   ${mine.map(t=>`<div style="display:flex;gap:6px"><button class="btn" style="flex:1" data-act="newFromTpl" data-id="${t.id}"><b>${esc(t.name)}</b><span>Your template · ${t.drills.length} drills · ${t.drills.reduce((a,d)=>a+(+d.minutes||0),0)} min</span></button><button class="btn danger" data-act="delTpl" data-id="${t.id}" aria-label="Delete template">🗑</button></div>`).join('')}
   ${BUILTIN_TPL.map(t=>`<button class="btn" data-act="newFromTpl" data-id="${t.id}"><b>${esc(t.name)}</b><span>Outline · ${t.drills.length} drills · ${t.drills.reduce((a,d)=>a+d[1],0)} min</span></button>`).join('')}</div>
   <p class="note">Save any plan as your own template with <b>Save as template</b> in the Plans panel.</p><div class="row"><button class="btn" data-act="closeModal">Cancel</button></div>`); }
export function newFromTpl(id){ const t=(G.db.templates||[]).find(x=>x.id===id)||BUILTIN_TPL.find(x=>x.id===id); const p=t?tplToPlan(t):newPlan(); G.db.plans.push(p); G.plan=p; G.drill=p.drills[0]; resetEditor(); saveNow(); closeModal(); renderAll(); openDrawer(); setTimeout(()=>{ $('#pName').focus(); $('#pName').select(); },60); }
export function saveTemplate(){ const name=prompt('Template name',G.plan.name); if(name===null) return; const t={id:uid(),name:name.trim()||G.plan.name,saved:Date.now(),drills:G.plan.drills.map(d=>{ const c=clone(d); delete c.libId; return c; })}; G.db.templates=[...(G.db.templates||[]),t]; saveNow(); toast('Saved as a template. Use ＋ New plan to start from it.'); }
