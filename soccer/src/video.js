// Animation video export.
import { G } from './g.js';
import { animReset, buildTimeline, computeFrame } from './anim.js';
import { KIND, LINE_KINDS, ORDER } from './constants.js';
import { shareOrDownload, slug, svgImg, wrapText } from './files.js';
import { ICONPTS, TH, drillSVG, getView, ghostMarkup, lineMarkup, objMarkup, rinkMarkup, stationMarkup, stnName } from './markup.js';
import { closeModal, openModal } from './menu.js';
import { groupsText, rosterName } from './people.js';
import { $, R1, clockAt, drillClock, esc, fmtDate, sumMin, toast } from './util.js';

/* ---- video of the animation (MP4 where the browser can record it, otherwise WebM) ---- */
G.recCancel=false;
export function videoMime(){ if(!window.MediaRecorder||!MediaRecorder.isTypeSupported) return null; return ['video/mp4;codecs=avc1.42E01E','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>{ try{ return MediaRecorder.isTypeSupported(m); }catch(e){ return false; } })||null; }
export async function recordVideo(){
  const mime=videoMime(), probe=document.createElement('canvas');
  if(!mime||!probe.captureStream){ toast('This browser can’t record video. Try Safari or Chrome.'); return; }
  if(!G.drill.lines.length){ toast('Draw some lines first'); return; }
  animReset(); const d=G.drill, b=getView(d.view), W=1280, RH=Math.round(W*b.h/b.w/2)*2, TOP=84, CAPH=Object.keys(d.captions||{}).length?96:0, H=TOP+RH+CAPH, FONTV='-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif';
  const steps=buildTimeline(), n=steps.length, show=G.settings.showSteps&&n>1, HOLD0=1, GAP=.4, HOLD1=1.6, speed=G.speedMul||1;
  const bounds=[]; let T=HOLD0; steps.forEach((st,i)=>{ bounds.push({i,start:T,end:T+st.dur}); T+=st.dur+(i<n-1?GAP:0); }); const total=T+HOLD1;
  const at=t=>{ if(t<HOLD0) return {si:0,t:0}; for(const x of bounds){ if(t<x.start) return {si:x.i,t:0}; if(t<=x.end) return {si:x.i,t:t-x.start}; } return {si:n-1,t:steps[n-1].dur}; };
  const svgWrap=(inner,sfx)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x} ${b.y} ${b.w} ${b.h}" width="${W}" height="${RH}"><defs><clipPath id="vc${sfx}"><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"/></clipPath></defs><g clip-path="url(#vc${sfx})">${inner}</g></svg>`;
  const bgs=[]; for(let i=0;i<n;i++) bgs.push(await svgImg(svgWrap(`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${TH().dark||TH().arena?TH().bg:'#fff'}"/>`+rinkMarkup('vb'+i,d.nets!==false)+stationMarkup(d)+d.lines.map(l=>lineMarkup(l,{showSteps:show,op:n>1&&l.step!==i+1?.22:1})).join(''),'b'+i)));
  const objs=[...d.objects].sort((a,c)=>ORDER[a.type]-ORDER[c.type]);
  const frameAt=(si,t)=>{ const sA=G.A, sF=G.frame; G.A={steps,si,t}; computeFrame(); const f=G.frame; G.A=sA; G.frame=sF; return f; };
  const overlay=f=>svgWrap(f.trails.map(a=>`<path d="M${a.map(q=>R1(q.x)+' '+R1(q.y)).join('L')}" fill="none" stroke="#bae6fd" stroke-opacity=".6" stroke-width="7.8" stroke-linejoin="round"/>`).join('')+objs.map(o=>{ const q=f.pos[o.id]||o; return objMarkup(o,q.x,q.y,{noId:1,heading:q.rot,anim:1}); }).join('')+f.ghosts.map(ghostMarkup).join(''),'o');
  const cv=document.createElement('canvas'); cv.width=W; cv.height=H; const g=cv.getContext('2d');
  const header=si=>{ g.fillStyle='#0b1f3a'; g.fillRect(0,0,W,TOP); g.fillStyle='#fff'; g.font=`700 38px ${FONTV}`; g.textBaseline='middle';
    const nm=(d.name||'Drill'); g.fillText(nm.length>48?nm.slice(0,47)+'…':nm,28,TOP/2); if(n>1){ const st=`Step ${si+1} of ${n}`; g.font=`600 30px ${FONTV}`; g.fillStyle='#bcd0ea'; g.fillText(st,W-28-g.measureText(st).width,TOP/2); } };
  const draw=async t=>{ const p=at(t), img=await svgImg(overlay(frameAt(p.si,p.t))); g.fillStyle='#fff'; g.fillRect(0,0,W,H); header(p.si); g.drawImage(bgs[p.si],0,TOP,W,RH); g.drawImage(img,0,TOP,W,RH);
    if(CAPH){ g.fillStyle='#0b1f3a'; g.fillRect(0,TOP+RH,W,CAPH); const c=d.captions[p.si+1]; if(c){ g.fillStyle='#fff'; g.font=`600 32px ${FONTV}`; g.textBaseline='middle'; const ls=wrapText(g,c,W-56).slice(0,2); ls.forEach((l,i)=>g.fillText(l,28,TOP+RH+CAPH/2+(i-(ls.length-1)/2)*38)); } } };
  await draw(0);
  G.recCancel=false;
  openModal(`<h3>🎬 Making a video</h3><p>Recording “${esc(d.name)}” at ${speed}× speed. Keep this screen open.</p><div style="height:10px;background:#e2e8f0;border-radius:6px;overflow:hidden"><div id="recBar" style="height:100%;width:0;background:#16a34a"></div></div><div class="row"><button class="btn" data-act="recCancel">Cancel</button></div>`);
  const stream=cv.captureStream(30), rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:6e6}), chunks=[];
  rec.ondataavailable=e=>{ if(e.data&&e.data.size) chunks.push(e.data); };
  const stopped=new Promise(r=>rec.onstop=r);
  rec.start(250); const t0=performance.now();
  await new Promise(res=>{ const loop=async()=>{ if(G.recCancel) return res(); const t=(performance.now()-t0)/1000*speed; await draw(Math.min(t,total)); const bar=$('#recBar'); if(bar) bar.style.width=Math.min(100,t/total*100).toFixed(1)+'%'; if(t>=total) return res(); requestAnimationFrame(loop); }; loop(); });
  rec.stop(); await stopped; stream.getTracks().forEach(t=>t.stop());
  if(G.recCancel){ toast('Video cancelled'); return; }
  closeModal(); const ext=mime.startsWith('video/mp4')?'mp4':'webm';
  await shareOrDownload(new Blob(chunks,{type:mime.split(';')[0]}),`${slug(G.plan.name)}-${slug(d.name)}.${ext}`,mime.split(';')[0]);
  if(ext!=='mp4') toast('Saved as WebM: this browser can’t record MP4');
}
export function legendH(){ return LINE_KINDS.map(k=>`<span><svg viewBox="0 0 24 10" width="54" height="22">${lineMarkup({kind:k,color:'#111',points:ICONPTS},{w:.9})}</svg>${KIND[k].label}</span>`).join('')+`<span><svg viewBox="0 0 24 10" width="54" height="22">${lineMarkup({kind:'skate',color:'#111',points:ICONPTS,stop:true},{w:.9})}</svg>Stop</span>`+`<span><svg viewBox="0 0 24 10" width="54" height="22">${lineMarkup({kind:'skate',color:'#111',points:ICONPTS,end:'pivot'},{w:.9})}</svg>Pivot</span>`+`<span><svg viewBox="0 0 24 10" width="54" height="22">${lineMarkup({kind:'skate',color:'#111',points:ICONPTS,stop:true,end:'screen'},{w:.9})}</svg>Screen</span>`; }
export function printSheet(){
  const ps=G.settings.printStyle==='same'?null:G.settings.printStyle;
  let h=`<div class="shtop"><div><h1>${esc(G.plan.name)}</h1><div class="meta">${esc(fmtDate(G.plan.date))}${G.plan.startTime?` · ${clockAt(G.plan.startTime,0)}–${clockAt(G.plan.startTime,sumMin(G.plan))}`:''} · ${G.plan.drills.length} drills · ${sumMin(G.plan)} min</div></div><div class="legend">${legendH()}</div></div><div class="sheet">`;
  G.plan.drills.forEach((d,i)=>{ const caps=Object.keys(d.captions||{}).sort((a,b)=>a-b).map(k=>`${k}. ${d.captions[k]}`).join(' · ');
    h+=`<section class="sd"><h3><span>${i+1}. ${esc(d.name)}</span><span>${G.plan.startTime?drillClock(G.plan,i)+' · ':''}${+d.minutes||0}′</span></h3>${drillSVG(d,'s'+i,0,ps)}${d.notes||caps?`<div class="sn">${esc(d.notes||'')}${caps?`<div class="sc">${esc(caps)}</div>`:''}</div>`:''}</section>`; });
  return h+'</div>'; }
export function printBench(){
  let h=`<div class="bench"><h1>${esc(G.plan.name)}</h1><div class="meta">${esc(fmtDate(G.plan.date))}${G.plan.startTime?` · ${clockAt(G.plan.startTime,0)}–${clockAt(G.plan.startTime,sumMin(G.plan))}`:''} · ${sumMin(G.plan)} min</div><table>`;
  G.plan.drills.forEach((d,i)=>{ const caps=Object.keys(d.captions||{}).sort((a,b)=>a-b).map(k=>esc(d.captions[k])); const pts=caps.length?caps:(d.notes||'').split('\n').filter(x=>x.trim()).slice(0,3).map(esc);
    h+=`<tr><td class="bt">${G.plan.startTime?drillClock(G.plan,i):i+1+'.'}</td><td><b>${esc(d.name)}</b> <span class="bm">${+d.minutes||0} min</span>${pts.length?`<ul>${pts.map(p=>`<li>${p}</li>`).join('')}</ul>`:''}</td></tr>`; });
  const gt=groupsText(G.plan); const absent=G.plan.absent.map(rosterName).filter(Boolean);
  if(gt||absent.length) h+=`</table><table><tr><td>${gt?`<b>Groups</b><ul>${gt.split('\n').map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${absent.length?`<div class="bm">Absent: ${esc(absent.join(', '))}</div>`:''}</td></tr>`;
  return h+'</table></div>'; }
export function choosePrint(){
  openModal(`<h3>🖨 Print or save PDF</h3><div class="plist">
   <button class="btn" data-act="printGo" data-v="full"><b>Full plan</b><span>Each drill with a large field and all notes</span></button>
   <button class="btn" data-act="printGo" data-v="sheet"><b>One-page sheet</b><span>All drills on one page (about 6 per page), small rinks</span></button>
   <button class="btn" data-act="printGo" data-v="bench"><b>Bench card</b><span>Large type: times, drill names and key points, no rinks</span></button></div>
   <div class="row"><button class="btn" data-act="closeModal">Cancel</button></div>`); }
export function doPrint(mode){
  if(mode==='sheet'||mode==='bench'){ $('#printArea').className=mode; $('#printArea').innerHTML=mode==='sheet'?printSheet():printBench(); setTimeout(()=>window.print(),60); return; }
  $('#printArea').className='';
  let h=`<h1>${esc(G.plan.name)}</h1><div class="meta">${esc(fmtDate(G.plan.date))}${G.plan.startTime?` · ${clockAt(G.plan.startTime,0)}–${clockAt(G.plan.startTime,sumMin(G.plan))}`:''} · ${G.plan.drills.length} drills · ${sumMin(G.plan)} min</div><div class="legend">${legendH()}</div>`;
  G.plan.drills.forEach((d,i)=>{ h+=`<section class="pd"><h2><span>${i+1}. ${esc(d.name)}</span><span>${G.plan.startTime?drillClock(G.plan,i)+' · ':''}${+d.minutes||0} min</span></h2>${drillSVG(d,'p'+i,0,G.settings.printStyle==='same'?null:G.settings.printStyle)}${d.stations&&d.stations.n?`<div class="pn"><b>Stations</b> (rotate every ${d.stations.every} min): ${[...Array(d.stations.n)].map((_,j)=>`${j+1}. ${esc(stnName(d,j))}`).join(' · ')}</div>`:''}${d.notes?`<div class="pn">${esc(d.notes)}</div>`:''}${Object.keys(d.captions||{}).length?`<ol class="pcap">${Object.keys(d.captions).sort((a,b)=>a-b).map(k=>`<li value="${k}">${esc(d.captions[k])}</li>`).join('')}</ol>`:''}</section>`; });
  $('#printArea').innerHTML=h; setTimeout(()=>window.print(),60);
}
