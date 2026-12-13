// Editing: add, move, copy, delete, undo.
import { G } from './g.js';
import { animReset } from './anim.js';
import { KIND, NET_DIRS } from './constants.js';
import { lineGeom, rdp } from './geometry.js';
import { setRoster } from './people.js';
import { applyView, refresh, renderCtx, renderDrawer, renderHeader, renderRink, renderTools } from './render.js';
import { getSel, objName } from './state.js';
import { save, touch } from './storage.js';
import { R1, clone, dist, toast, uid } from './util.js';

/* ================= editing ================= */
export function snap(){ return JSON.stringify({objects:G.drill.objects,lines:G.drill.lines,view:G.drill.view,nets:G.drill.nets,stations:G.drill.stations}); }
export function pushUndo(s){ G.undoStack.push(s||snap()); if(G.undoStack.length>150) G.undoStack.shift(); G.redoStack=[]; }
export function restore(s){ Object.assign(G.drill,JSON.parse(s)); G.selection=null; G.drawing=null; animReset(true); touch(); save(); applyView(); renderRink(); renderHeader(); renderDrawer(); refresh(); }
export function undo(){ if(!G.undoStack.length) return; G.redoStack.push(snap()); restore(G.undoStack.pop()); }
export function redo(){ if(!G.redoStack.length) return; G.undoStack.push(snap()); restore(G.redoStack.pop()); }
export function commit(){ touch(); save(); refresh(); }
export function nextNum(tm,role,ex){ let m=0; for(const o of G.drill.objects){ if(o.id===ex) continue; if(role==='CO'){ if(o.type==='coach') m=Math.max(m,o.num||1); } else if(o.type==='player'&&o.team===tm&&o.role===role) m=Math.max(m,o.num||0); } return m+1; }
export function makeObj(type,p){ if(type==='puck') type=G.puckKind; if(type==='gear') type=G.gearKind; const o={id:uid(),type,x:R1(p.x),y:R1(p.y)};
  if(type==='text'){ o.text='Text'; o.size=3; o.color='#111827'; }
  if(type==='number'){ o.n=G.numDigit; G.numDigit=(G.numDigit+1)%10; }
  if(type==='player'){ o.role=G.playerRole; o.team=G.team; o.num=nextNum(G.team,G.playerRole); }
  if(type==='coach') o.num=nextNum(null,'CO');
  if(type==='net'){ o.rot=G.netDir==='auto'?(p.x>100?180:0):NET_DIRS.find(d=>d[0]===G.netDir)[2]; if(G.netMini) o.scale=.55; }
  if(type==='resurfacer'){ o.style=G.resStyle; o.rot=0; }
  return o; }
export function snapPt(p,excludeLine){
  const R=3.2*G.settings.size; let best=null, bd=R;
  for(const o of G.drill.objects){ if(!['player','coach','puck','resurfacer'].includes(o.type)) continue; const d=dist(p,o); if(d<bd){bd=d;best={x:o.x,y:o.y};} }
  for(const l of G.drill.lines){ if(l.id===excludeLine) continue; for(const q of [l.points[0],l.points[l.points.length-1]]){ const d=dist(p,q); if(d<bd){bd=d;best={x:q.x,y:q.y};} } }
  return best||{x:R1(p.x),y:R1(p.y)};
}
export function attachedPts(o){ const a=[]; for(const l of G.drill.lines){ const n=l.points.length; if(dist(l.points[0],o)<1) a.push({l,i:0}); if(dist(l.points[n-1],o)<1) a.push({l,i:n-1}); } return a; }
export function finishDrawing(free){
  if(!G.drawing) return;
  let pts=G.drawing.points.map(q=>({x:q.x,y:q.y}));
  if(free) pts=rdp(pts,0.6);
  pts=pts.filter((q,i,arr)=>i===0||dist(q,arr[i-1])>0.3);
  if(pts.length>=2){
    pts[pts.length-1]=snapPt(pts[pts.length-1],null);
    if(lineGeom(pts).len>1.5){ pushUndo(); G.drill.lines.push({id:uid(),kind:G.drawing.kind,color:G.drawing.color,step:G.drawing.step,stop:G.drawing.stop,end:G.drawing.end||'',actor:null,points:pts.map(q=>({x:R1(q.x),y:R1(q.y)}))}); }
  }
  G.drawing=null; commit();
}
export function delSel(){ const s=getSel(); if(!s) return; pushUndo();
  if(s.kind==='multi'){ const oi=new Set(s.objs.map(o=>o.id)), li=new Set(s.lines.map(l=>l.id)); G.drill.objects=G.drill.objects.filter(o=>!oi.has(o.id)); G.drill.lines=G.drill.lines.filter(l=>!li.has(l.id)); G.drill.lines.forEach(l=>{ if(oi.has(l.actor)) l.actor=null; }); G.selection=null; commit(); toast(`Deleted ${oi.size+li.size} items`); return; }
  if(s.kind==='obj'){ G.drill.objects=G.drill.objects.filter(o=>o!==s.o); G.drill.lines.forEach(l=>{ if(l.actor===s.o.id) l.actor=null; }); }
  else G.drill.lines=G.drill.lines.filter(l=>l!==s.l);
  G.selection=null; commit(); }
export function copySel(){ const s=getSel(); if(!s){ toast('Select something to copy'); return; } if(s.kind==='multi'){ toast('Copy works on one item at a time'); return; }
  G.clip=s.kind==='obj'?{kind:'obj',data:clone(s.o),label:objName(s.o).split(' · ')[0]}:{kind:'line',data:clone(s.l),label:KIND[s.l.kind].label+' line'};
  renderTools(); renderCtx(); toast(`Copied ${G.clip.label} — tap Paste, then tap the rink`); }
export function pasteAt(p){ if(!G.clip) return; pushUndo();
  if(G.clip.kind==='obj'){ const o={...clone(G.clip.data),id:uid()};
    if(p){ o.x=R1(p.x); o.y=R1(p.y); } else { o.x=R1(o.x+5); o.y=R1(o.y+5); }
    if(o.type==='player'){ o.num=nextNum(o.team,o.role); setRoster(o,''); } if(o.type==='coach') o.num=nextNum(null,'CO');
    G.drill.objects.push(o); if(!p) G.selection={kind:'obj',id:o.id}; }
  else { const l={...clone(G.clip.data),id:uid(),actor:null}; let cx=0,cy=0; l.points.forEach(q=>{cx+=q.x;cy+=q.y;}); cx/=l.points.length; cy/=l.points.length;
    const dx=p?p.x-cx:5, dy=p?p.y-cy:5; l.points=l.points.map(q=>({x:R1(q.x+dx),y:R1(q.y+dy)})); G.drill.lines.push(l); if(!p) G.selection={kind:'line',id:l.id}; }
  commit(); }
export function dupSel(){ const s=getSel(); if(!s||s.kind==='multi') return; pushUndo();
  if(s.kind==='obj'){ const o={...clone(s.o),id:uid(),x:s.o.x+5,y:s.o.y+5}; if(o.type==='player'){ o.num=nextNum(o.team,o.role); setRoster(o,''); } if(o.type==='coach') o.num=nextNum(null,'CO'); G.drill.objects.push(o); G.selection={kind:'obj',id:o.id}; }
  else { const l={...clone(s.l),id:uid(),actor:null}; l.points=l.points.map(q=>({x:q.x+5,y:q.y+5})); G.drill.lines.push(l); G.selection={kind:'line',id:l.id}; }
  commit(); }
