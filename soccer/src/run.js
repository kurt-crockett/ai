// Run practice mode.
import { G } from './g.js';
import { closeDrawer, openDrill, resetEditor } from './files.js';
import { stnName } from './markup.js';
import { closeMenu } from './menu.js';
import { groupsText } from './people.js';
import { renderAll } from './render.js';
import { saveNow, touch } from './storage.js';
import { $, clockAt, drillClock, esc, offsetMin, toast } from './util.js';

/* ================= run practice mode ================= */
export const RUNKEY='soccerPlanner.run';
G.runTick=0, G.wakeLock=null, G.audioCtx=null, G.notesOpen=false;
export const runIdx=()=>G.plan.drills.indexOf(G.drill);
export function runSave(){ try{ if(G.run) localStorage.setItem(RUNKEY,JSON.stringify(G.run)); else localStorage.removeItem(RUNKEY); }catch(e){} }
export function runElapsed(){ return G.run?Math.max(0,((G.run.paused||Date.now())-G.run.start)/1000):0; }
export function fmtSec(t){ t=Math.round(Math.abs(t)); return Math.floor(t/60)+':'+String(t%60).padStart(2,'0'); }
export async function keepAwake(on){
  try{ if(on){ if('wakeLock' in navigator&&!G.wakeLock&&document.visibilityState==='visible'){ G.wakeLock=await navigator.wakeLock.request('screen'); G.wakeLock.addEventListener('release',()=>{ G.wakeLock=null; }); } }
    else if(G.wakeLock){ const w=G.wakeLock; G.wakeLock=null; await w.release(); } }catch(e){ G.wakeLock=null; } }
export function beep(){ try{ G.audioCtx=G.audioCtx||new (window.AudioContext||window.webkitAudioContext)(); const t=G.audioCtx.currentTime;
  for(let i=0;i<3;i++){ const o=G.audioCtx.createOscillator(), g=G.audioCtx.createGain(); o.frequency.value=880; g.gain.setValueAtTime(.0001,t+i*.35); g.gain.exponentialRampToValueAtTime(.4,t+i*.35+.02); g.gain.exponentialRampToValueAtTime(.0001,t+i*.35+.25); o.connect(g).connect(G.audioCtx.destination); o.start(t+i*.35); o.stop(t+i*.35+.3); } }catch(e){} }
export function runStart(resume){
  if(!resume){ G.run={planId:G.plan.id,drillId:G.drill.id,start:Date.now(),paused:Date.now(),beeped:false}; }
  if(G.cam!=='flat'){ G.cam='flat'; }
  G.selection=null; G.drawing=null; G.tool='select'; closeDrawer(); closeMenu(); G.notesOpen=false;
  runSave(); renderAll(); clearInterval(G.runTick); G.runTick=setInterval(renderRunClock,250); keepAwake(true);
  if(!('wakeLock' in navigator)&&!resume) toast('Tip: turn off Auto-Lock so the screen stays on');
}
export function runStop(){ G.run=null; runSave(); clearInterval(G.runTick); keepAwake(false); G.notesOpen=false; $('#runNotes').hidden=true; renderAll(); }
export function markUsed(d){ const e=d&&d.libId&&G.db.library.find(x=>x.id===d.libId); if(e){ e.lastUsed=Date.now(); e.uses=(e.uses||0)+1; } }
export function runGo(dir){ if(!G.run) return; const i=runIdx()+dir; if(dir>0&&runElapsed()>30) markUsed(G.drill);
  if(i>=G.plan.drills.length){ G.plan.ranAt=Date.now(); touch(); saveNow(); runStop(); toast('Practice finished 🏁'); return; }
  if(i<0) return;
  openDrill(G.plan.drills[i].id); }
export function runToggle(){ if(!G.run) return; try{ G.audioCtx=G.audioCtx||new (window.AudioContext||window.webkitAudioContext)(); if(G.audioCtx.state==='suspended') G.audioCtx.resume(); }catch(e){}
  if(G.run.paused){ G.run.start+=Date.now()-G.run.paused; G.run.paused=null; } else G.run.paused=Date.now(); runSave(); renderRunBar(); }
export function rotInfo(){ const st=G.drill.stations; if(!st||!st.n) return null; const per=st.every*60, el=runElapsed(), r=Math.floor(el/per); return {r,left:per-(el-r*per),n:st.n}; }
export function rotationText(){ const ri=rotInfo(); if(!ri) return ''; const gs=G.plan.groups.length?G.plan.groups.length:ri.n;
  return `Rotation ${Math.min(ri.r,ri.n-1)+1} of ${ri.n}\n`+[...Array(gs)].map((_,g)=>`Group ${g+1} → ${(g+ri.r)%ri.n+1}. ${stnName(G.drill,(g+ri.r)%ri.n)}`).join('\n'); }
export function renderRunClock(){ const el=$('#runClock'); if(!G.run||!el) return; const left=(+G.drill.minutes||0)*60-runElapsed();
  const ri=rotInfo(), rl=$('#runRot'); if(rl) rl.textContent=ri?(ri.r<ri.n-1?`Rotate in ${fmtSec(ri.left)}`:'Last rotation'):'';
  if(ri&&ri.r>0&&ri.r<ri.n&&(G.run.rot||0)<ri.r&&!G.run.paused){ G.run.rot=ri.r; runSave(); beep(); toast('Rotate stations'); if(G.notesOpen) renderRunBar(); }
  el.textContent=(left<0?'+':'')+fmtSec(left); el.classList.toggle('over',left<0&&!!(+G.drill.minutes)); el.classList.toggle('paused',!!G.run.paused);
  if(left<=0&&+G.drill.minutes&&!G.run.beeped&&!G.run.paused){ G.run.beeped=true; runSave(); beep(); } }
export function renderRunBar(){ const bar=$('#runBar'); if(!bar) return; if(!G.run||!G.plan){ bar.hidden=true; bar.innerHTML=''; return; }
  const i=runIdx(), n=G.plan.drills.length, nx=G.plan.drills[i+1];
  const when=G.plan.startTime?` · ${drillClock(G.plan,i)}–${clockAt(G.plan.startTime,offsetMin(G.plan,i)+(+G.drill.minutes||0))}`:'';
  bar.hidden=false;
  bar.innerHTML=`<button class="rb" data-act="runStop" aria-label="Exit run mode">✕</button><button class="rb" data-act="runPrev" aria-label="Previous drill" ${i<=0?'disabled':''}>◀︎</button>
  <div class="rinfo"><b>${i+1}/${n} · ${esc(G.drill.name||'Drill')}</b><small>${+G.drill.minutes||0} min${when}${nx?' · Next: '+esc(nx.name||'Drill'):' · Last drill'}</small></div>
  <span id="runClock" role="timer" aria-live="off"></span>${G.drill.stations&&G.drill.stations.n?'<span id="runRot" class="rrot"></span>':''}
  <button class="rb go" data-act="runToggle">${G.run.paused?(runElapsed()>0?'▶︎ Resume':'▶︎ Start'):'⏸ Pause'}</button>
  <button class="rb" data-act="runNotes" aria-pressed="${G.notesOpen}">📝 Notes</button><button class="rb" data-act="attend" aria-label="Attendance and groups">👥</button>
  <button class="rb" data-act="runNext">${nx?'Next ▶︎':'Finish 🏁'}</button>`;
  const rn=$('#runNotes'); rn.hidden=!G.notesOpen; const caps=Object.keys(G.drill.captions||{}).sort((a,b)=>a-b).map(k=>`Step ${k}: ${G.drill.captions[k]}`).join('\n'), gt=groupsText(G.plan); rn.textContent=[rotationText(),G.drill.notes||'No notes for this drill.',caps,gt].filter(Boolean).join('\n\n');
  renderRunClock(); }
document.addEventListener('visibilitychange',()=>{ if(G.run&&document.visibilityState==='visible') keepAwake(true); });
export function runResume(){ try{ const r=JSON.parse(localStorage.getItem(RUNKEY)); if(!r) return; const p=G.db.plans.find(x=>x.id===r.planId);
  if(!p||Date.now()-r.start>6*3600e3){ localStorage.removeItem(RUNKEY); return; }
  G.plan=p; G.drill=p.drills.find(d=>d.id===r.drillId)||p.drills[0]; resetEditor(); G.run=r; runStart(true); }catch(e){} }
