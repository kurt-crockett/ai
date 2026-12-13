// Animation timeline and playback.
import { G } from './g.js';
import { KIND, isMover, isSkate } from './constants.js';
import { at, lineGeom } from './geometry.js';
import { renderAnimBar, renderLines, renderObjects, renderUI } from './render.js';
import { maxStep, objById } from './state.js';
import { clone, toast } from './util.js';

/* ================= animation ================= */
export function nearestId(pos,filter,p,R,claimed){ let best=null, bd=R; for(const o of G.drill.objects){ if(!filter(o)||claimed.has(o.id)) continue; const q=pos[o.id]; const d=Math.hypot(q.x-p.x,q.y-p.y); if(d<=bd){bd=d;best=o.id;} } return best; }
export function carryPos(S,d){ const p=at(S,d); return {x:p.x+p.tx*2,y:p.y+p.ty*2}; }
export function buildTimeline(){
  const pos={}; G.drill.objects.forEach(o=>pos[o.id]={x:o.x,y:o.y,rot:o.type==='resurfacer'?(o.rot||0):undefined});
  const steps=[], n=maxStep(), R=5*Math.max(1,G.settings.size);
  const mover=isMover, puckF=o=>o.type==='puck';
  for(let s=1;s<=n;s++){
    const startPos=clone(pos), tracks=[], claimed=new Set();
    for(const l of G.drill.lines.filter(l=>l.step===s)){
      const S=lineGeom(l.points); if(S.len<0.3) continue;
      const p0=l.points[0]; let actor=null, puck=null;
      if(l.actor&&objById(l.actor)) actor=l.actor; else actor=nearestId(startPos,isSkate(l.kind)?mover:puckF,p0,R,claimed);
      if(actor) claimed.add(actor);
      if(l.kind==='carry'){ puck=nearestId(startPos,puckF,p0,R,claimed); if(puck) claimed.add(puck); }
      const ao=actor&&objById(actor), res=ao&&ao.type==='resurfacer';
      const move=Math.max(0.3,S.len/((res?7:KIND[l.kind].speed)*(l.speed||1))), delay=Math.max(0,+l.delay||0), dur=delay+move;
      tracks.push({l,S,actor,puck,dur,move,delay,res,trail:res&&ao.style==='trail'});
      const e=S.pts[S.pts.length-1];
      if(actor){ pos[actor]={x:e.x,y:e.y}; if(res){ const q=at(S,Math.max(0,S.len-1)); pos[actor].rot=Math.atan2(e.y-q.y,e.x-q.x)*180/Math.PI; } }
      if(puck) pos[puck]=carryPos(S,S.len);
    }
    steps.push({tracks,startPos,dur:Math.max(0.6,...tracks.map(t=>t.dur))});
  }
  return steps;
}
export function computeFrame(){
  const st=G.A.steps[G.A.si], pos=clone(st.startPos), ghosts=[], trails=[], t=Math.max(0,G.A.t);
  for(let j=0;j<G.A.si;j++) for(const tr of G.A.steps[j].tracks) if(tr.trail) trails.push(tr.S.pts);
  for(const tr of st.tracks){ const d=Math.min(1,Math.max(0,(t-(tr.delay||0))/(tr.move||tr.dur)))*tr.S.len, p=at(tr.S,d);
    if(tr.trail&&d>0.2){ const a=tr.S.pts.filter((q,i)=>tr.S.cum[i]<d); a.push({x:p.x,y:p.y}); trails.push(a); }
    if(tr.actor) pos[tr.actor]=tr.res?{x:p.x,y:p.y,rot:Math.atan2(p.ty,p.tx)*180/Math.PI}:{x:p.x,y:p.y}; else ghosts.push({x:p.x,y:p.y,puck:!isSkate(tr.l.kind)});
    if(tr.l.kind==='carry'){ const c=carryPos(tr.S,d); if(tr.puck) pos[tr.puck]=c; else ghosts.push({...c,puck:true}); } }
  G.frame={pos,ghosts,trails};
}
export function animInit(){ if(G.A) return true; if(!G.drill.lines.length){ toast('Draw some lines first'); return false; } G.A={steps:buildTimeline(),si:0,t:0,playing:false,once:false,done:false,shownSi:-1}; return true; }
export function animReset(quiet){ cancelAnimationFrame(G.raf); G.A=null; G.frame=null; if(!quiet){ renderLines(); renderObjects(); renderUI(); renderAnimBar(); } }
export function animDraw(){ computeFrame(); if(G.A.shownSi!==G.A.si){ G.A.shownSi=G.A.si; renderLines(); renderUI(); } renderObjects(); renderAnimBar(); }
export function startLoop(){ cancelAnimationFrame(G.raf); G.lastTs=performance.now(); animDraw(); G.raf=requestAnimationFrame(tick); }
export function tick(now){
  if(!G.A||!G.A.playing) return;
  const dt=Math.min(0.05,(now-G.lastTs)/1000); G.lastTs=now; G.A.t+=dt*G.speedMul;
  const st=G.A.steps[G.A.si], last=G.A.si===G.A.steps.length-1;
  if(G.A.t>=st.dur){
    if(G.A.once){ G.A.t=st.dur; G.A.playing=false; if(last) G.A.done=true; }
    else if(!last){ G.A.si++; G.A.t=-0.4; }
    else if(G.loop){ if(G.A.t>=st.dur+1.2){ G.A.si=0; G.A.t=-0.4; } }
    else { G.A.t=st.dur; G.A.playing=false; G.A.done=true; }
  }
  animDraw(); if(G.A&&G.A.playing) G.raf=requestAnimationFrame(tick);
}
export function animPlay(){ if(!animInit()) return; if(G.A.playing&&!G.A.once){ G.A.playing=false; renderAnimBar(); return; }
  if(G.A.done){ G.A.si=0; G.A.t=0; G.A.done=false; } G.A.once=false; G.A.playing=true; startLoop(); }
export function animNext(){ if(!animInit()) return; const st=G.A.steps[G.A.si];
  if(G.A.done){ G.A.si=0; G.A.t=0; G.A.done=false; } else if(G.A.t>=st.dur-1e-6){ if(G.A.si<G.A.steps.length-1){ G.A.si++; G.A.t=0; } else { G.A.si=0; G.A.t=0; } }
  G.A.once=true; G.A.playing=true; startLoop(); }
export function animBack(){ if(!animInit()) return; G.A.playing=false; G.A.done=false; cancelAnimationFrame(G.raf);
  if(G.A.t>0.05) G.A.t=0; else if(G.A.si>0){ G.A.si--; G.A.t=0; } animDraw(); }
