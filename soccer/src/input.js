// Pointer, pinch zoom and drawing input.
import { G } from './g.js';
import { animReset } from './anim.js';
import { CY, isLineTool } from './constants.js';
import { attachedPts, commit, finishDrawing, makeObj, pasteAt, pushUndo, snap, snapPt } from './edit.js';
import { getView } from './markup.js';
import { closeMenu, openSettings } from './menu.js';
import { applyView, baseVB, refresh, renderCtx, renderLines, renderObjects, renderTools, renderUI } from './render.js';
import { board, canEdit, ctxEl, getSel, inMulti, lineById, objById, world } from './state.js';
import { save, touch } from './storage.js';
import { $, R1, clone, dist, toast } from './util.js';

/* ================= pointer input ================= */
export function toWorld(e){ const pt=board.createSVGPoint(); pt.x=e.clientX; pt.y=e.clientY; const m=world.getScreenCTM(); return m?pt.matrixTransform(m.inverse()):{x:0,y:0}; }
/* ---- pinch to zoom (two fingers), trackpad pinch / ctrl+wheel, two-finger pan ---- */
export const touchPts=new Map(); G.pinch=null, G.preTouch=null;
export function zoomAround(s,user,screen){ // keep the field point `user` under the screen point `screen`
  const b=getView(G.drill.view), vb=baseVB(b); s=Math.min(6,Math.max(1,s)); if(s<1.03){ G.zoom=null; applyView(); return; }
  const r=board.getBoundingClientRect(), w=vb[2]/s, h=vb[3]/s, sc=Math.min(r.width/w,r.height/h), ox=r.left+(r.width-w*sc)/2, oy=r.top+(r.height-h*sc)/2;
  G.zoom={s,rot:G.rot,view:G.drill.view,x:user.x-(screen.x-ox)/sc,y:user.y-(screen.y-oy)/sc}; applyView(); }
export function boardPt(cx,cy){ const pt=board.createSVGPoint(); pt.x=cx; pt.y=cy; const m=board.getScreenCTM(); return m?pt.matrixTransform(m.inverse()):{x:0,y:0}; }
export const mid=()=>{ const a=[...touchPts.values()]; return {x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1}; };
board.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse') return;
  touchPts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(touchPts.size===1){ G.preTouch={snap:G.drill?snap():null,u:G.undoStack.length,sel:G.selection,drawing:G.drawing?clone(G.drawing):null}; return; }
  if(touchPts.size===2&&G.cam==='flat'&&G.drill){ e.stopImmediatePropagation(); e.preventDefault();
    // undo whatever the first finger started (placing, drawing, moving)
    G.drag=null; if(G.preTouch){ if(G.preTouch.snap&&snap()!==G.preTouch.snap){ Object.assign(G.drill,JSON.parse(G.preTouch.snap)); G.undoStack.length=G.preTouch.u; touch(); save(); } G.selection=G.preTouch.sel; G.drawing=G.preTouch.drawing; refresh(); }
    const m=mid(); G.pinch={d0:m.d,s0:G.zoom?G.zoom.s:1,user:boardPt(m.x,m.y)}; }
},true);
board.addEventListener('pointermove',e=>{
  if(!touchPts.has(e.pointerId)) return; touchPts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(G.pinch&&touchPts.size>=2){ e.stopImmediatePropagation(); const m=mid(); zoomAround(G.pinch.s0*m.d/G.pinch.d0,G.pinch.user,m); }
},true);
export const touchEnd=e=>{ touchPts.delete(e.pointerId); if(G.pinch){ e.stopImmediatePropagation(); if(touchPts.size<2) G.pinch=null; } };
board.addEventListener('pointerup',touchEnd,true); board.addEventListener('pointercancel',touchEnd,true);
board.addEventListener('wheel',e=>{ if(!G.drill||G.cam!=='flat') return;
  if(e.ctrlKey){ e.preventDefault(); zoomAround((G.zoom?G.zoom.s:1)*Math.exp(-e.deltaY*0.01),boardPt(e.clientX,e.clientY),{x:e.clientX,y:e.clientY}); return; }
  if(G.zoom){ e.preventDefault(); const r=board.getBoundingClientRect(), vb=board.viewBox.baseVal, sc=Math.min(r.width/vb.width,r.height/vb.height); G.zoom.x+=e.deltaX/sc; G.zoom.y+=e.deltaY/sc; applyView(); }
},{passive:false});
['gesturestart','gesturechange'].forEach(t=>document.addEventListener(t,e=>e.preventDefault()));
board.addEventListener('pointerdown',e=>{
  if(!canEdit()||!e.isPrimary||(e.button&&e.button!==0)) return;
  if(G.cam!=='flat'){ toast('Switch the view to Flat to edit'); return; }
  e.preventDefault(); closeMenu();
  if(G.A) animReset();
  const p=toWorld(e); try{ board.setPointerCapture(e.pointerId); }catch(_){}
  const tgt=e.target.closest?e.target.closest('[data-handle],[data-oid],[data-lid]'):null;
  if(isLineTool(G.tool)){
    if(!G.drawing){ G.drawing={kind:G.tool,color:G.lineColor,step:G.curStep,stop:G.stopEnd==='stop'||G.stopEnd==='screen',end:G.stopEnd==='pivot'||G.stopEnd==='screen'?G.stopEnd:'',points:[snapPt(p,null)],cursor:null}; G.drag={type:'draw',start:p,last:p,moved:false,fresh:true}; renderCtx(); }
    else G.drag={type:'draw',start:p,last:p,moved:false,fresh:false};
    renderUI(); return;
  }
  if(G.tool==='paint'){
    if(tgt&&tgt.dataset.lid){ const l=lineById(tgt.dataset.lid); if(l){ pushUndo(); l.color=G.paintColor==='reset'?'#111827':G.paintColor; if(G.paintColor!=='reset') G.lineColor=G.paintColor; commit(); } }
    else if(tgt&&tgt.dataset.oid){ const o=objById(tgt.dataset.oid); if(o){ pushUndo(); if(G.paintColor==='reset') delete o.color; else o.color=G.paintColor; commit(); } }
    return; }
  if(G.tool==='paste'){ if(G.clip) pasteAt(p); return; }
  if(G.tool==='xform'){
    let it=null; if(tgt&&tgt.dataset.oid){ it=objById(tgt.dataset.oid); G.selection=it?{kind:'obj',id:it.id}:null; } else if(tgt&&(tgt.dataset.lid||tgt.dataset.handle)){ const lid=tgt.dataset.lid||tgt.dataset.handle.split(':')[0]; it=lineById(lid); G.selection=it?{kind:'line',id:it.id}:null; } else G.selection=null;
    if(it){ const isL=!!it.points; const c=isL?(()=>{ let x=0,y=0; it.points.forEach(q=>{x+=q.x;y+=q.y;}); return {x:x/it.points.length,y:y/it.points.length}; })():{x:it.x,y:it.y};
      if(G.xMode==='width'&&!isL) toast('Line width works on lines');
      G.drag={type:'xf',isL,id:it.id,start:p,cy:e.clientY,c,a0:Math.atan2(p.y-c.y,p.x-c.x),r0:Math.max(1,dist(p,c)),orig:isL?{pts:it.points.map(q=>({...q})),width:it.width||1}:{x:it.x,y:it.y,rot:it.rot||0,scale:it.scale||1},attached:isL?[]:attachedPts(it),snap:snap(),moved:false}; }
    refresh(); return; }
  if(tgt&&tgt.dataset.handle&&G.tool==='select'){ const [lid,i]=tgt.dataset.handle.split(':'); G.drag={type:'pt',lid,i:+i,snap:snap(),moved:false,start:p}; return; }
  if(G.tool==='select'&&tgt&&((tgt.dataset.oid&&inMulti('objs',tgt.dataset.oid))||(tgt.dataset.lid&&inMulti('lines',tgt.dataset.lid)))){
    const sm=getSel(); G.drag={type:'group',start:p,objs:sm.objs.map(o=>({o,x:o.x,y:o.y})),lines:sm.lines.map(l=>({l,pts:l.points.map(q=>({...q}))})),snap:snap(),moved:false}; return; }
  if(tgt&&tgt.dataset.oid){ const o=objById(tgt.dataset.oid); if(o){
    G.selection=G.tool==='select'?{kind:'obj',id:o.id}:null;
    G.drag={type:'obj',id:o.id,start:p,orig:{x:o.x,y:o.y},attached:attachedPts(o),snap:snap(),moved:false};
    renderLines(); renderObjects(); renderUI(); renderTools(); renderCtx(); return; } }
  if(G.tool==='select'&&!(tgt&&tgt.dataset.lid)){
    const now=Date.now(), onCenter=Math.hypot(p.x-100,p.y-CY)<=17.5;
    if(onCenter&&G.lastCenterTap&&now-G.lastCenterTap.t<400&&dist(p,G.lastCenterTap)<4){ G.lastCenterTap=null; G.selection=null; refresh(); openSettings('center'); return; }
    G.lastCenterTap=onCenter?{t:now,x:p.x,y:p.y}:null;
  }
  if(G.tool==='select'){
    if(tgt&&tgt.dataset.lid){ const l=lineById(tgt.dataset.lid); G.selection={kind:'line',id:l.id}; G.drag={type:'line',id:l.id,start:p,orig:l.points.map(q=>({...q})),snap:snap(),moved:false}; }
    else { G.selection=null; G.drag={type:'marq',start:p,cur:null,moved:false}; }
    renderLines(); renderObjects(); renderUI(); renderTools(); renderCtx(); return;
  }
  const o=makeObj(G.tool,p); pushUndo(); G.drill.objects.push(o);
  if(o.type==='text'){ G.tool='select'; G.selection={kind:'obj',id:o.id}; touch(); save(); refresh(); const ti=$('#ctxText'); if(ti){ ti.focus(); ti.select(); } return; }
  G.drag={type:'obj',id:o.id,start:p,orig:{x:o.x,y:o.y},attached:[],snap:null,moved:true};
  touch(); save(); renderObjects(); renderTools(); if(o.type==='number') renderCtx();
});
board.addEventListener('pointermove',e=>{
  if(!e.isPrimary) return;
  const p=toWorld(e);
  if(!G.drag){ if(G.drawing&&e.pointerType==='mouse'){ G.drawing.cursor=p; renderUI(); } return; }
  if(G.drag.type==='draw'){
    if(!G.drag.moved&&dist(p,G.drag.start)>1.5) G.drag.moved=true;
    if(G.drag.moved){ if(dist(p,G.drag.last)>=1.2){ G.drawing.points.push({x:p.x,y:p.y}); G.drag.last=p; } G.drawing.cursor=p; }
    renderUI(); return;
  }
  if(G.drag.type==='marq'){ if(dist(p,G.drag.start)>1){ G.drag.moved=true; G.drag.cur=p; renderUI(); } return; }
  const dx=p.x-G.drag.start.x, dy=p.y-G.drag.start.y;
  if(!G.drag.moved&&Math.hypot(dx,dy)<0.4) return;
  if(!G.drag.moved){ G.drag.moved=true; if(G.drag.snap) pushUndo(G.drag.snap); }
  if(G.drag.type==='obj'){ const o=objById(G.drag.id); if(!o) return; o.x=R1(G.drag.orig.x+dx); o.y=R1(G.drag.orig.y+dy); for(const a of G.drag.attached) a.l.points[a.i]={x:o.x,y:o.y}; if(G.drag.attached.length) renderLines(); renderObjects(); renderUI(); }
  else if(G.drag.type==='pt'){ const l=lineById(G.drag.lid); if(!l) return; l.points[G.drag.i]={x:R1(p.x),y:R1(p.y)}; renderLines(); renderUI(); }
  else if(G.drag.type==='line'){ const l=lineById(G.drag.id); if(!l) return; l.points=G.drag.orig.map(q=>({x:R1(q.x+dx),y:R1(q.y+dy)})); renderLines(); renderUI(); }
  else if(G.drag.type==='group'){ for(const g of G.drag.objs){ g.o.x=R1(g.x+dx); g.o.y=R1(g.y+dy); } for(const g of G.drag.lines) g.l.points=g.pts.map(q=>({x:R1(q.x+dx),y:R1(q.y+dy)})); renderLines(); renderObjects(); renderUI(); }
  else if(G.drag.type==='xf'){ const it=G.drag.isL?lineById(G.drag.id):objById(G.drag.id); if(!it) return; const c=G.drag.c, O=G.drag.orig;
    if(G.xMode==='move'){ if(G.drag.isL) it.points=O.pts.map(q=>({x:R1(q.x+dx),y:R1(q.y+dy)})); else { it.x=R1(O.x+dx); it.y=R1(O.y+dy); for(const a of G.drag.attached) a.l.points[a.i]={x:it.x,y:it.y}; } }
    else if(G.xMode==='rotate'){ const da=Math.atan2(p.y-c.y,p.x-c.x)-G.drag.a0; if(G.drag.isL){ const co=Math.cos(da), si=Math.sin(da); it.points=O.pts.map(q=>({x:R1(c.x+(q.x-c.x)*co-(q.y-c.y)*si),y:R1(c.y+(q.x-c.x)*si+(q.y-c.y)*co)})); } else { let r=O.rot+da*180/Math.PI; r=Math.round(r); if(Math.abs(r%45)<4) r=Math.round(r/45)*45; it.rot=((r%360)+360)%360; } }
    else if(G.xMode==='scale'){ const f=Math.max(.2,dist(p,c)/G.drag.r0); if(G.drag.isL) it.points=O.pts.map(q=>({x:R1(c.x+(q.x-c.x)*f),y:R1(c.y+(q.y-c.y)*f)})); else it.scale=Math.min(4,Math.max(.3,Math.round(O.scale*f*20)/20)); }
    else if(G.xMode==='width'&&G.drag.isL){ it.width=Math.min(4,Math.max(.3,Math.round(O.width*(1+(G.drag.cy-e.clientY)/120)*10)/10)); }
    renderLines(); renderObjects(); renderUI(); const sl=ctxEl.querySelector('.xr'); if(sl){ const sel=getSel(); if(sel){ const v=G.xMode==='rotate'&&sel.o?Math.round(((sel.o.rot||0)+540)%360-180):G.xMode==='scale'&&sel.o?Math.round((sel.o.scale||1)*100):G.xMode==='width'&&sel.l?Math.round((sel.l.width||1)*100):null; if(v!==null){ sl.value=v; sl.nextElementSibling.textContent=v+(G.xMode==='rotate'?'°':'%'); } } } }
});
export function endDrag(e){
  if(!G.drag) return; const d=G.drag; G.drag=null;
  const p=e.type==='pointercancel'?(d.last||d.start):toWorld(e);
  if(d.type==='draw'){
    if(!G.drawing) return;
    if(d.moved){ G.drawing.points.push({x:p.x,y:p.y}); finishDrawing(true); return; }
    if(!d.fresh){ const last=G.drawing.points[G.drawing.points.length-1];
      if(dist(p,last)<1.5){ if(G.drawing.points.length>=2) finishDrawing(false); }
      else { G.drawing.points.push({x:R1(p.x),y:R1(p.y)}); renderUI(); renderCtx(); } }
    return;
  }
  if(d.type==='marq'){
    if(d.moved&&d.cur){ const x0=Math.min(d.start.x,d.cur.x), x1=Math.max(d.start.x,d.cur.x), y0=Math.min(d.start.y,d.cur.y), y1=Math.max(d.start.y,d.cur.y), inR=q=>q.x>=x0&&q.x<=x1&&q.y>=y0&&q.y<=y1;
      const objs=G.drill.objects.filter(inR).map(o=>o.id), lines=G.drill.lines.filter(l=>l.points.every(inR)).map(l=>l.id);
      G.selection=objs.length+lines.length===0?null:(objs.length+lines.length===1?(objs.length?{kind:'obj',id:objs[0]}:{kind:'line',id:lines[0]}):{kind:'multi',objs,lines}); }
    refresh(); return; }
  if(d.moved){ if(d.type==='pt'){ const l=lineById(d.lid); if(l&&(d.i===0||d.i===l.points.length-1)) l.points[d.i]=snapPt(l.points[d.i],l.id); } commit(); }
}
board.addEventListener('pointerup',endDrag);
board.addEventListener('pointercancel',endDrag);
