// Drill library.
import { G } from './g.js';
import { ACT } from './actions.js';
import { resetEditor } from './files.js';
import { drillSVG } from './markup.js';
import { closeModal, openModal } from './menu.js';
import { renderAll } from './render.js';
import { runIdx } from './run.js';
import { modal } from './state.js';
import { saveNow, touch } from './storage.js';
import { $, clone, esc, fmtDate, toast, uid } from './util.js';

/* ================= drill library ================= */
export const TAG_PRESETS=['Warm-up','Dribbling','Passing','Shooting','Finishing','Possession','Rondos','Pressing','Defending','Transitions','Small-sided games','Goalkeepers','Set pieces','Conditioning','Cool-down','Fun','Full field','Half field','Stations','U8','U10','U12','U14','U16+'];
G.libQuery='', G.libTags=[], G.libSort='name';
export const libAllTags=()=>[...new Set([...(G.db.library||[]).flatMap(x=>x.tags)])].sort((a,b)=>a.localeCompare(b));
export function libDrillCopy(d){ const c=clone(d); delete c.libId; c.objects.forEach(o=>o.id=o.id||uid()); return c; }
export function openLibSave(){
  const ex=G.drill.libId&&G.db.library.find(x=>x.id===G.drill.libId), cur=new Set(ex?ex.tags:[]);
  const tags=[...new Set([...TAG_PRESETS,...libAllTags(),...cur])];
  openModal(`<h3>📚 Save to drill library</h3><p class="note" style="margin-top:0">The library keeps drills you reuse. Add a saved drill to any plan later.</p>
   <label class="fld">Name<input id="lsName" maxlength="80" value="${esc(G.drill.name)}"></label>
   <div class="mlab">Tags <span class="note">(tap to choose)</span></div><div class="tagrow" id="lsTags">${tags.map(t=>`<button class="tag ${cur.has(t)?'on':''}" data-act="tagToggle" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
   <div class="libtop"><input id="lsNew" placeholder="New tag, then Add" maxlength="24"><button class="btn" data-act="tagAdd">Add</button></div>
   <div class="row">${ex?`<button class="btn" data-act="libSaveNew">Save as new</button><button class="btn pri" data-act="libSaveGo" data-v="update">Update library copy</button>`:`<button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" data-act="libSaveGo">Save</button>`}</div>`);
  $('#lsNew').addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); ACT.tagAdd(); } });
}
export function libSaveGo(update){
  const name=($('#lsName').value||'').trim()||G.drill.name||'Drill', tags=[...document.querySelectorAll('#lsTags .tag.on')].map(b=>b.dataset.v);
  const copy=libDrillCopy(G.drill); copy.name=name;
  let e=update&&G.db.library.find(x=>x.id===G.drill.libId);
  if(e){ e.drill=copy; e.tags=tags; e.saved=Date.now(); }
  else { e={id:uid(),tags,saved:Date.now(),drill:copy}; G.db.library.push(e); }
  G.drill.libId=e.id; touch(); saveNow(); closeModal(); toast(update?'Library copy updated':'Saved to the library'); }
export function openLibrary(){
  openModal(`<div class="shead" style="margin-bottom:8px"><h3>📚 Drill library</h3><button class="btn" data-act="closeModal">Close</button></div>
   <div class="libtop"><input id="libQ" type="search" placeholder="Search drills and notes" value="${esc(G.libQuery)}"><select id="libSort" class="csel" aria-label="Sort"><option value="name">A–Z</option><option value="old">Least recently run</option></select></div>
   <div class="tagrow" id="libTagRow"></div><div id="libList"></div>`);
  modal.querySelector('.mcard').classList.add('wide');
  $('#libQ').addEventListener('input',e=>{ G.libQuery=e.target.value; renderLibList(); });
  $('#libSort').value=G.libSort; $('#libSort').addEventListener('change',e=>{ G.libSort=e.target.value; renderLibList(); });
  renderLibList(); }
export function renderLibList(){ const box=$('#libList'); if(!box) return;
  const all=libAllTags(); G.libTags=G.libTags.filter(t=>all.includes(t));
  $('#libTagRow').innerHTML=all.map(t=>`<button class="tag ${G.libTags.includes(t)?'on':''}" data-act="libFilter" data-v="${esc(t)}">${esc(t)}</button>`).join('');
  const q=G.libQuery.trim().toLowerCase();
  const items=(G.db.library||[]).filter(x=>G.libTags.every(t=>x.tags.includes(t))&&(!q||(x.drill.name+' '+x.drill.notes+' '+x.tags.join(' ')).toLowerCase().includes(q))).sort(G.libSort==='old'?(a,b)=>(a.lastUsed||0)-(b.lastUsed||0)||a.drill.name.localeCompare(b.drill.name):(a,b)=>a.drill.name.localeCompare(b.drill.name));
  if(!(G.db.library||[]).length){ box.innerHTML=`<p class="note">Your library is empty. Open a drill, then tap <b>📚 Save to library</b> in the Plans panel (☰ → This drill).</p>`; return; }
  box.innerHTML=items.length?items.map((x,i)=>`<div class="libitem">${drillSVG(x.drill,'lib'+i,0)}<div class="li"><b>${esc(x.drill.name)}</b><small>${x.lastUsed?`Last run ${fmtDate(new Date(x.lastUsed).toISOString().slice(0,10))} · ${x.uses}× · `:'Never run · '}${+x.drill.minutes||0} min · ${({full:'Full ice',half:'Half ice',zone:'Zone',halfL:'Half ice',zoneL:'Zone'})[x.drill.view]||''}</small><div class="tagrow" style="margin:4px 0 0">${x.tags.map(t=>`<span class="tag s">${esc(t)}</span>`).join('')}</div></div><div class="la"><button class="btn pri" data-act="libAdd" data-id="${x.id}">＋ Add to plan</button><button class="btn danger" data-act="libDel" data-id="${x.id}">Delete</button></div></div>`).join(''):`<p class="note">No drills match.</p>`; }
export function libAdd(id){ const x=G.db.library.find(e=>e.id===id); if(!x) return; const d=clone(x.drill); d.id=uid(); d.libId=x.id; d.objects.forEach(o=>o.id=uid());
  // keep line actors pointing at the copied objects
  const map={}; x.drill.objects.forEach((o,i)=>map[o.id]=d.objects[i].id); d.lines.forEach(l=>{ l.id=uid(); if(l.actor) l.actor=map[l.actor]||null; });
  G.plan.drills.splice(runIdx()+1,0,d); G.drill=d; resetEditor(); touch(); saveNow(); closeModal(); renderAll(); toast(`Added “${d.name}” to ${G.plan.name}`); }
