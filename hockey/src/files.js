// Plans and drills, import/export, images, PDF, print.
import { G } from './g.js';
import { animReset } from './anim.js';
import { normLib, normPlan, normTpl, saveSettings } from './data.js';
import { drillSVG } from './markup.js';
import { centerTilesH, closeModal, openModal, renderCenterBox } from './menu.js';
import { renderAll, renderRink } from './render.js';
import { runSave, runStop } from './run.js';
import { modal } from './state.js';
import { saveNow } from './storage.js';
import { $, clone, drillClock, esc, fmtDate, toast, uid } from './util.js';

/* ================= plans & drills ================= */
export const histories=new Map(); G.histDrill=null;
export function clearHistory(){ histories.clear(); G.histDrill=null; G.undoStack=[]; G.redoStack=[]; }
export function resetEditor(){ G.selection=null; G.drawing=null; G.drag=null; G.zoom=null;
  if(G.histDrill&&G.histDrill!==G.drill) histories.set(G.histDrill.id,{u:G.undoStack,r:G.redoStack});
  if(G.histDrill!==G.drill){ const h=G.drill&&histories.get(G.drill.id); G.undoStack=h?h.u:[]; G.redoStack=h?h.r:[]; G.histDrill=G.drill; }
  animReset(true); }
export function openPlan(id){ const p=G.db.plans.find(x=>x.id===id); if(!p) return; if(G.run&&p!==G.plan) runStop(); G.plan=p; G.drill=p.drills[0]; resetEditor(); saveNow(); renderAll(); }
export function openDrill(id){ const d=G.plan.drills.find(x=>x.id===id); if(!d) return; G.drill=d; resetEditor(); if(G.run&&G.run.drillId!==d.id){ G.run.drillId=d.id; G.run.start=Date.now(); if(G.run.paused) G.run.paused=G.run.start; G.run.beeped=false; G.run.rot=0; runSave(); } saveNow(); renderAll(); closeDrawer(); }
export function isNarrow(){ return innerWidth<1100; }
export function openDrawer(){ $('#drawer').classList.add('open'); $('#scrim').classList.add('show'); }
export function closeDrawer(){ $('#drawer').classList.remove('open'); $('#scrim').classList.remove('show'); }
export function freshIds(p){ p.id=uid(); p.drills.forEach(d=>d.id=uid()); return p; }

/* ================= files ================= */
export const slug=s=>(s||'practice').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').slice(0,60)||'practice';
export async function shareOrDownload(blob,name,mime){
  try{ const file=new File([blob],name,{type:mime});
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[file]})){ await navigator.share({files:[file],title:name}); return true; } }
  catch(e){ if(e&&e.name==='AbortError') return false; }
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1500);
  return true;
}
export const FILE_VERSION=2;
export function exportPlans(plans,name,all){ const data={app:'HockeyPracticePlanner',version:FILE_VERSION,exported:new Date().toISOString(),plans:plans.map(p=>{ const q=clone(p); delete q.rev; return q; })};
  if(all){ data.templates=clone(G.db.templates||[]); data.library=clone(G.db.library||[]); data.roster=clone(G.settings.roster||{A:[],B:[]}); }
  return shareOrDownload(new Blob([JSON.stringify(data,null,1)],{type:'application/json'}),name,'application/json'); }
export function readFileData(data){ // accepts every file format this app has written
  if(Array.isArray(data)) return {version:1,plans:data,library:[],roster:null};
  const plans=data.plans||(data.plan?[data.plan]:(data.drills?[data]:[]));
  return {version:+data.version||1,plans,library:Array.isArray(data.library)?data.library:[],templates:Array.isArray(data.templates)?data.templates:[],roster:data.roster||null}; }
G.chooseRes=null;
export function choose(title,body,buttons,extra=''){ return new Promise(res=>{ G.chooseRes=res;
  openModal(`<h3>${title}</h3>${body}${extra}<div class="row">${buttons.map(([v,l,pri])=>`<button class="btn ${pri?'pri':''}" data-choose="${v}">${l}</button>`).join('')}</div>`); }); }
modal.addEventListener('click',e=>{ const b=e.target.closest('[data-choose]'); if(!b||!G.chooseRes) return; const r=G.chooseRes; G.chooseRes=null; const all=$('#chooseAll'); const v={v:b.dataset.choose,all:!!(all&&all.checked)}; closeModal(); r(v); });
export const planBody=p=>JSON.stringify({n:p.name,d:p.date,s:p.startTime,dr:p.drills});
export const whenTxt=t=>t?new Date(t).toLocaleString([],{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}):'unknown';
$('#fileIn').addEventListener('change',async e=>{
  const f=e.target.files[0]; e.target.value=''; if(!f) return;
  let file; try{ file=readFileData(JSON.parse(await f.text())); if(!file.plans.length&&!file.library.length&&!(file.templates||[]).length) throw new Error('none'); }catch(err){ toast('That file is not a practice plan'); return; }
  if(file.version>FILE_VERSION){ const c=await choose('Newer file',`<p>This file was made by a newer version of the app (file format ${file.version}; this app reads up to ${FILE_VERSION}). Close and reopen the app to update it, then import again.</p><p class="note">You can import now, but newer details may be left out.</p>`,[['cancel','Cancel'],['go','Import anyway',1]]); if(!c||c.v!=='go') return; }
  let added=0, replaced=0, kept=0, skipped=0, same=0, first=null, sticky=null;
  const incoming=file.plans.map(raw=>normPlan(clone(raw)));
  const clashes=incoming.filter(p=>{ const ex=G.db.plans.find(x=>x.id===p.id); return ex&&planBody(ex)!==planBody(p); }).length; let seen=0;
  for(const p of incoming){ delete p.rev; const i=G.db.plans.findIndex(x=>x.id===p.id);
    if(i<0){ G.db.plans.push(p); added++; first=first||p; continue; }
    const ex=G.db.plans[i]; if(planBody(ex)===planBody(p)){ same++; continue; }
    seen++; let c=sticky;
    if(!c){ const fileNewer=(p.updated||0)>(ex.updated||0);
      const r=await choose('Plan already here',`<p><b>“${esc(ex.name)}”</b> is already on this device.</p><ul><li>On this device: edited ${whenTxt(ex.updated)}${fileNewer?'':' <b>(newer)</b>'}</li><li>In the file: edited ${whenTxt(p.updated)}${fileNewer?' <b>(newer)</b>':''}</li></ul>`,
        [['skip','Skip'],['both','Keep both',!fileNewer],['replace','Replace with file',fileNewer]],clashes-seen>0?`<label class="chk"><input type="checkbox" id="chooseAll"> Do the same for the other ${clashes-seen} plan${clashes-seen>1?'s':''}</label>`:'');
      c=r?r.v:'skip'; if(r&&r.all) sticky=c; }
    if(c==='replace'){ G.db.plans[i]=p; if(G.plan===ex){ G.plan=p; } replaced++; first=first||p; }
    else if(c==='both'){ freshIds(p); p.name+=' (imported)'; G.db.plans.push(p); kept++; first=first||p; }
    else skipped++; }
  let libN=0; for(const raw of file.library){ const x=normLib(clone(raw)); if(!x) continue; const j=G.db.library.findIndex(y=>y.id===x.id);
    if(j<0){ G.db.library.push(x); libN++; } else if(x.saved>G.db.library[j].saved){ G.db.library[j]=x; libN++; } }
  for(const raw of file.templates||[]){ const t=normTpl(clone(raw)); if(t&&!G.db.templates.some(x=>x.id===t.id)){ G.db.templates.push(t); libN++; } }
  let rosterMsg=''; const r=file.roster; if(r&&((r.A||[]).length||(r.B||[]).length)){ const mine=G.settings.roster||{A:[],B:[]};
    if(!(mine.A||[]).length&&!(mine.B||[]).length){ G.settings.roster={A:r.A||[],B:r.B||[]}; saveSettings(); rosterMsg=', roster added'; } }
  if(first){ G.plan=first; G.drill=first.drills[0]; } else if(!G.db.plans.includes(G.plan)){ G.plan=G.db.plans[0]; G.drill=G.plan.drills[0]; }
  else G.drill=G.plan.drills.find(d=>d.id===G.drill.id)||G.plan.drills[0];
  clearHistory(); resetEditor(); saveNow(); renderAll();
  const parts=[]; if(added) parts.push(`${added} new`); if(replaced) parts.push(`${replaced} replaced`); if(kept) parts.push(`${kept} kept as copies`); if(skipped) parts.push(`${skipped} skipped`); if(same) parts.push(`${same} already up to date`); if(libN) parts.push(`${libN} library drill${libN>1?'s':''}`);
  toast('Imported: '+(parts.join(', ')||'nothing new')+rosterMsg);
});
$('#logoIn').addEventListener('change',async e=>{
  const f=e.target.files[0]; e.target.value=''; if(!f) return;
  const url=URL.createObjectURL(f), img=new Image(); img.src=url;
  try{ await img.decode(); }catch(err){ URL.revokeObjectURL(url); toast("Couldn't read that image"); return; }
  const M=400, sc=Math.min(1,M/Math.max(img.naturalWidth,img.naturalHeight));
  const cv=document.createElement('canvas'); cv.width=Math.max(1,Math.round(img.naturalWidth*sc)); cv.height=Math.max(1,Math.round(img.naturalHeight*sc));
  cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height); URL.revokeObjectURL(url);
  let data=cv.toDataURL('image/png'); if(data.length>500000) data=cv.toDataURL('image/jpeg',.85);
  const old=G.settings.center.image; G.settings.center.image=data; G.settings.center.type='image';
  if(!saveSettings()){ G.settings.center.image=old; return; }
  renderRink(); if($('#centerTiles')){ $('#centerTiles').innerHTML=centerTilesH(); renderCenterBox(); } toast('Center ice image saved');
});
export function logoSVG(dark,h){
  const n=dark?'#FFFFFF':'#0B1F3A', ice=dark?'#9FD3F0':'#4FA8D8', F='font-family="Barlow Condensed,\'Arial Narrow\',\'Helvetica Neue\',Arial,sans-serif"', T=w=>`textLength="${w}" lengthAdjust="spacingAndGlyphs"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 140" height="${h}" width="${Math.round(h*380/140)}" role="img" aria-label="Center Line Ice"><text x="176" y="78" text-anchor="end" ${T(168)} ${F} font-weight="800" font-size="74" fill="${n}">CENTER</text><rect x="186" y="8" width="9" height="78" fill="#C8102E"/><text x="205" y="78" ${T(150)} ${F} font-weight="800" font-size="74" fill="${n}">LINE</text><line x1="40" y1="104" x2="160" y2="104" stroke="${ice}" stroke-width="2"/><line x1="222" y1="104" x2="342" y2="104" stroke="${ice}" stroke-width="2"/><text x="190.5" y="114" text-anchor="middle" ${T(56)} ${F} font-size="30" font-weight="600" fill="${ice}" letter-spacing="10">ICE</text></svg>`;
}
export async function svgImg(svg){ const img=new Image(); img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg); try{ await img.decode(); }catch(e){ await new Promise(r=>{ img.onload=r; setTimeout(r,800); }); } return img; }
export function wrapText(g,text,maxW){ const out=[]; for(const para of String(text||'').split('\n')){ if(!para.trim()){ out.push(''); continue; } let line=''; for(const w of para.split(/\s+/)){ const t=line?line+' '+w:w; if(g.measureText(t).width>maxW&&line){ out.push(line); line=w; } else line=t; } out.push(line); } return out; }
export async function snapshotCanvas(){
  const d=G.drill, W=1700, H=2200, M=150, CW=W-2*M, NAVY='#1e3350', ps=G.settings.printStyle==='same'?null:G.settings.printStyle;
  const c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d');
  g.fillStyle='#fff'; g.fillRect(0,0,W,H);
  const FONT='-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif';
  const logo=await svgImg(logoSVG(false,150)); g.drawImage(logo,W-M-logo.width,90,logo.width,150);
  let y=470; g.fillStyle='#000'; g.font=`500 104px ${FONT}`; g.textBaseline='alphabetic';
  const tl=wrapText(g,d.name||'Untitled drill',CW); for(const l of tl.slice(0,2)){ g.fillText(l,M,y); y+=118; } y-=118;
  if(G.A){ g.font=`500 40px ${FONT}`; g.fillStyle='#475569'; const st=`Step ${G.A.si+1} of ${G.A.steps.length}`; g.fillText(st,W-M-g.measureText(st).width,y);
    const cap=d.captions&&d.captions[G.A.si+1]; if(cap){ y+=58; g.font=`italic 500 40px ${FONT}`; g.fillStyle='#1e3a8a'; for(const l of wrapText(g,cap,CW).slice(0,2)){ g.fillText(l,M,y); y+=50; } y-=50; } }
  y+=38; g.fillStyle=NAVY; g.fillRect(M,y,CW,8); y+=60;
  const svg=drillSVG(d,'snap',8,ps,G.A?G.frame:null); const rk=await svgImg(svg); let rw=CW, rh=Math.round(CW*rk.height/rk.width); if(rh>900){ rh=900; rw=Math.round(900*rk.width/rk.height); }
  g.drawImage(rk,M+(CW-rw)/2,y,rw,rh); y+=rh+110;
  g.fillStyle='#000'; g.font=`500 80px ${FONT}`; g.fillText('Description',M,y); y+=34; g.fillStyle=NAVY; g.fillRect(M,y,CW,8); y+=96;
  g.fillStyle='#111'; const capTxt=Object.keys(d.captions||{}).sort((a,b)=>a-b).map(k=>`Step ${k}: ${d.captions[k]}`).join('\n'), body=[d.notes||'',capTxt].filter(Boolean).join('\n\n');
  let fs=46, dl, maxLines; for(fs of [46,40,35,31]){ g.font=`400 ${fs}px ${FONT}`; dl=wrapText(g,body,CW); maxLines=Math.max(1,Math.floor((H-200-y)/(fs*1.4))+1); if(dl.length<=maxLines) break; }
  dl.slice(0,maxLines).forEach((l,i)=>{ g.fillText(i===maxLines-1&&dl.length>maxLines?l+' …':l,M,y); y+=Math.round(fs*1.4); });
  g.font=`400 30px ${FONT}`; g.fillStyle='#64748b'; const di=G.plan.drills.indexOf(d), foot=`${G.plan.name||''}${G.plan.date?' · '+fmtDate(G.plan.date):''}${G.plan.startTime&&di>=0?' · '+drillClock(G.plan,di):''}${+d.minutes?' · '+d.minutes+' min':''}`; g.fillText(foot,M,H-90);
  return c;
}
export function snapName(ext){ return `${slug(G.plan.name)}-${slug(G.drill.name)}${G.A?'-step'+(G.A.si+1):''}.${ext}`; }
export async function saveImage(){ try{ const c=await snapshotCanvas(); c.toBlob(bl=>shareOrDownload(bl,snapName('png'),'image/png'),'image/png'); }catch(e){ toast('Could not make the image'); } }
export async function savePDF(){
  try{ const c=await snapshotCanvas(); const jpg=atob(c.toDataURL('image/jpeg',.92).split(',')[1]); const img=new Uint8Array(jpg.length); for(let i=0;i<jpg.length;i++) img[i]=jpg.charCodeAt(i);
    const enc=new TextEncoder(), parts=[], offs=[]; let len=0; const add=x=>{ const u=typeof x==='string'?enc.encode(x):x; parts.push(u); len+=u.length; };
    const obj=(n,body)=>{ offs[n]=len; add(`${n} 0 obj\n${body}\nendobj\n`); };
    add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1,'<</Type/Catalog/Pages 2 0 R>>'); obj(2,'<</Type/Pages/Kids[3 0 R]/Count 1>>');
    obj(3,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<</XObject<</Im0 4 0 R>>>>/Contents 5 0 R>>');
    offs[4]=len; add(`4 0 obj\n<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.length}>>\nstream\n`); add(img); add('\nendstream\nendobj\n');
    const cs='q 612 0 0 792 0 0 cm /Im0 Do Q'; obj(5,`<</Length ${cs.length}>>\nstream\n${cs}\nendstream`);
    const xref=len; let x='xref\n0 6\n0000000000 65535 f \n'; for(let i=1;i<=5;i++) x+=String(offs[i]).padStart(10,'0')+' 00000 n \n';
    add(x+`trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
    shareOrDownload(new Blob(parts,{type:'application/pdf'}),snapName('pdf'),'application/pdf');
  }catch(e){ toast('Could not make the PDF'); }
}
