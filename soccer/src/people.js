// Roster, attendance and groups.
import { G } from './g.js';
import { commit, pushUndo } from './edit.js';
import { openModal } from './menu.js';
import { save, touch } from './storage.js';
import { esc, toast, uid } from './util.js';

/* ================= roster ================= */
export function setRoster(o,rid){ const r=rid&&((G.settings.roster||{})[o.team]||[]).find(x=>x.id===rid); if(r){ o.rid=r.id; o.pname=r.name; o.jersey=r.num; } else { delete o.rid; delete o.pname; delete o.jersey; } }
export function rosterText(t){ return ((G.settings.roster||{})[t]||[]).map(r=>(r.num?r.num+' ':'')+r.name).join('\n'); }
export function parseRoster(t,text){ const old=(G.settings.roster||{})[t]||[], used=new Set(), out=[];
  for(const line of String(text||'').split('\n')){ const m=/^\s*#?(\d{1,3})?\s*[-–.:]?\s*(.*?)\s*$/.exec(line); if(!m) continue; const num=m[1]||'', name=(m[2]||'').slice(0,40); if(!name&&!num) continue;
    let r=old.find(x=>!used.has(x.id)&&name&&x.name.toLowerCase()===name.toLowerCase())||old.find(x=>!used.has(x.id)&&num&&x.num===num&&!name);
    r=r?{...r,num,name}:{id:uid(),num,name}; used.add(r.id); out.push(r); }
  return out; }
export function syncRosterNames(){ // keep the copy of each name on players in sync with the roster
  for(const p of G.db.plans){ let ch=false; for(const d of p.drills) for(const o of d.objects){ if(o.type!=='player'||!o.rid) continue; const r=((G.settings.roster||{})[o.team]||[]).find(x=>x.id===o.rid);
    if(r){ if(o.pname!==r.name||o.jersey!==r.num){ o.pname=r.name; o.jersey=r.num; ch=true; } } else { delete o.rid; ch=true; } } if(ch) save(); } }
export function assignRoster(){ let n=0; pushUndo();
  for(const t of ['A','B']){ const ros=(G.settings.roster||{})[t]||[]; const taken=new Set(G.drill.objects.filter(o=>o.type==='player'&&o.team===t&&o.rid).map(o=>o.rid));
    const free=ros.filter(r=>!taken.has(r.id)&&isPresent(r.id));
    for(const o of G.drill.objects){ if(o.type!=='player'||o.team!==t||o.rid||!free.length) continue; setRoster(o,free.shift().id); n++; } }
  if(!n){ G.undoStack.pop(); toast(((G.settings.roster||{}).A||[]).length||((G.settings.roster||{}).B||[]).length?'Every player already has a name':'Add your roster in ⋯ → Settings → Teams first'); return; }
  commit(); toast(`Named ${n} player${n>1?'s':''} from the roster`); }

/* ================= attendance & groups ================= */
export const rosterAll=()=>['A','B'].flatMap(t=>((G.settings.roster||{})[t]||[]).map(r=>({...r,team:t})));
export const rosterName=id=>{ const r=rosterAll().find(x=>x.id===id); return r?(r.num?'#'+r.num+' ':'')+r.name:''; };
export const isPresent=id=>!G.plan.absent.includes(id);
export function groupsText(p){ return (p.groups||[]).map((g,i)=>`Group ${i+1}: `+g.map(rosterName).filter(Boolean).join(', ')).join('\n'); }
export function openAttend(){ const all=rosterAll();
  if(!all.length){ openModal(`<h3>👥 Attendance &amp; groups</h3><p>Add your roster first in <b>⋯ → Settings → 👥 Teams</b>.</p><div class="row"><button class="btn pri" data-act="closeModal">OK</button></div>`); return; }
  const here=all.filter(r=>isPresent(r.id)).length;
  openModal(`<div class="shead" style="margin-bottom:6px"><h3>👥 Attendance &amp; groups</h3><button class="btn" data-act="closeModal">Done</button></div>
   <p class="note" style="margin-top:0">Tap a name to mark them absent. <b>${here}</b> of ${all.length} here. Assign roster names and groups use only the players here.</p>
   ${['A','B'].map(t=>{ const rs=all.filter(r=>r.team===t); return rs.length?`<div class="mlab">${esc(G.settings.teams[t].name)}</div><div class="tagrow">${rs.map(r=>`<button class="tag ${isPresent(r.id)?'on':''}" data-act="attToggle" data-id="${r.id}">${r.num?'#'+esc(r.num)+' ':''}${esc(r.name)}</button>`).join('')}</div>`:''; }).join('')}
   <div class="row" style="justify-content:flex-start"><button class="btn" data-act="attAll">Everyone here</button></div>
   <h4>Groups</h4><div class="row" style="justify-content:flex-start;align-items:center;margin-top:0"><span>Split players who are here into</span>${[2,3,4].map(n=>`<button class="btn" data-act="mkGroups" data-v="${n}">${n}</button>`).join('')}<button class="btn" data-act="mkGroups" data-v="${Math.max(2,G.plan.groups.length||2)}" data-shuffle="1">🔀 Shuffle</button>${G.plan.groups.length?'<button class="btn danger" data-act="clrGroups">Clear</button>':''}</div>
   ${G.plan.groups.length?`<ol class="glist">${G.plan.groups.map(g=>`<li>${g.map(id=>esc(rosterName(id))).filter(Boolean).join(', ')||'—'}</li>`).join('')}</ol><p class="note">Groups show in Run practice (📝 Notes) and on the bench card.</p>`:''}`); }
export function makeGroups(n,shuffle){ const here=rosterAll().filter(r=>r.team==='A'&&isPresent(r.id)).map(r=>r.id); const list=here.length?here:rosterAll().filter(r=>isPresent(r.id)).map(r=>r.id);
  if(shuffle) for(let i=list.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [list[i],list[j]]=[list[j],list[i]]; }
  const g=[...Array(n)].map(()=>[]); list.forEach((id,i)=>g[i%n].push(id)); G.plan.groups=g; touch(); save(); openAttend(); }
