// Share a drill by link.
import { G } from './g.js';
import { newDrill, newPlan, normDrill } from './data.js';
import { resetEditor } from './files.js';
import { drillSVG } from './markup.js';
import { closeModal, openModal } from './menu.js';
import { renderAll } from './render.js';
import { runIdx } from './run.js';
import { saveNow, touch } from './storage.js';
import { $, R1, clone, esc, toast, uid } from './util.js';

/* ================= share a drill by link ================= */
export const LIVE_URL='https://kurt-crockett.github.io/ai/hockey/hockey.html';
export const b64u={ enc:u8=>{ let s=''; for(let i=0;i<u8.length;i+=0x8000) s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000)); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); },
  dec:t=>{ const s=atob(t.replace(/-/g,'+').replace(/_/g,'/')); const u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i); return u; } };
export async function pipeBytes(u8,stream){ return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer()); }
export function packDrill(d){ // short keys keep the link small; ids are rebuilt on open
  const ix={}; d.objects.forEach((o,i)=>ix[o.id]=i);
  return {n:d.name,m:+d.minutes||0,t:d.notes||'',v:d.view,k:d.nets!==false?1:0,cp:d.captions&&Object.keys(d.captions).length?d.captions:undefined,st:d.stations&&d.stations.n?d.stations:undefined,
    o:d.objects.map(o=>{ const q={...o}; delete q.id; delete q.rid; delete q.pname; delete q.jersey; return q; }),
    l:d.lines.map(l=>{ const q={k:l.kind,c:l.color,s:l.step,p:l.points.map(p=>[R1(p.x),R1(p.y)])}; if(l.stop) q.x=1; if(l.end) q.e=l.end; if(+l.delay) q.dl=+l.delay; if(l.speed&&l.speed!==1) q.sp=l.speed; if(l.width&&l.width!==1) q.w=l.width; if(l.actor&&ix[l.actor]!=null) q.a=ix[l.actor]; return q; })}; }
export function unpackDrill(p){ const d=newDrill(p.n||'Shared drill'); d.minutes=+p.m||0; d.notes=p.t||''; d.view=p.v||'full'; d.nets=p.k!==0; d.captions=p.cp||{}; d.stations=p.st||{n:0};
  d.objects=(p.o||[]).map(o=>({...o,id:uid()}));
  d.lines=(p.l||[]).map(q=>({id:uid(),kind:q.k,color:q.c,step:q.s||1,stop:!!q.x,end:q.e||'',width:q.w||1,delay:q.dl||0,speed:q.sp||1,actor:q.a!=null&&d.objects[q.a]?d.objects[q.a].id:null,points:(q.p||[]).map(([x,y])=>({x,y}))}));
  return normDrill(d); }
export async function drillLink(d){
  const json=new TextEncoder().encode(JSON.stringify(packDrill(d))); let code;
  try{ if(!window.CompressionStream) throw 0; code='z'+b64u.enc(await pipeBytes(json,new CompressionStream('deflate-raw'))); }catch(e){ code='j'+b64u.enc(json); }
  const base=/^https?:$/.test(location.protocol)?location.origin+location.pathname:LIVE_URL;
  return base+'#drill='+code; }
export async function readDrillCode(text){
  const m=/drill=([zj][A-Za-z0-9_-]+)/.exec(text||''); if(!m) return null; const code=m[1];
  let bytes=b64u.dec(code.slice(1)); if(code[0]==='z') bytes=await pipeBytes(bytes,new DecompressionStream('deflate-raw'));
  return unpackDrill(JSON.parse(new TextDecoder().decode(bytes))); }
export async function shareDrill(){
  let url; try{ url=await drillLink(G.drill); }catch(e){ toast('Could not make a link'); return; }
  const title=`Hockey drill: ${G.drill.name}`;
  if(matchMedia('(pointer:coarse)').matches&&navigator.share){ try{ await navigator.share({title,text:title,url}); return; }catch(e){ if(e&&e.name==='AbortError') return; } }
  openModal(`<h3>🔗 Share this drill</h3><p class="note" style="margin-top:0">Anyone who opens this link sees the drill and can save it to their own plans. It holds the drill only, not your logo or other plans.</p>
   <textarea id="shareUrl" readonly rows="4" style="width:100%;font-size:13px;border:1px solid #cbd5e1;border-radius:8px;padding:8px">${esc(url)}</textarea>
   <p class="note">${url.length.toLocaleString()} characters</p><div class="row"><button class="btn" data-act="closeModal">Close</button><button class="btn pri" data-act="copyShare">Copy link</button></div>`);
  $('#shareUrl').select(); }
export async function showSharedDrill(d){
  G.pendingShared=d;
  openModal(`<h3>Shared drill</h3><div style="border:1px solid var(--line);border-radius:10px;overflow:hidden;margin-bottom:8px">${drillSVG(d,'share',0)}</div>
   <b style="font-size:16px">${esc(d.name)}</b> <span class="note">${+d.minutes||0} min</span>${d.notes?`<p style="white-space:pre-wrap;margin:6px 0">${esc(d.notes)}</p>`:''}
   <div class="row">${G.editMode?`<button class="btn" data-act="sharedLib">📚 Add to library</button><button class="btn" data-act="sharedPlan">New plan</button><button class="btn pri" data-act="sharedAdd">＋ Add to “${esc(G.plan.name)}”</button>`:`<button class="btn pri" data-act="closeModal">Close</button>`}</div>`); }
G.pendingShared=null;
export function sharedInto(where){ const d=G.pendingShared; if(!d) return; G.pendingShared=null;
  if(where==='lib'){ G.db.library.push({id:uid(),tags:['Shared'],saved:Date.now(),drill:clone(d)}); saveNow(); closeModal(); toast('Added to your drill library'); return; }
  if(where==='plan'){ const p=newPlan(d.name); p.drills=[d]; G.db.plans.push(p); G.plan=p; }
  else G.plan.drills.splice(runIdx()+1,0,d);
  G.drill=d; resetEditor(); touch(); saveNow(); closeModal(); renderAll(); toast(`Added “${d.name}”`); }
export async function checkHashDrill(){
  if(!/drill=/.test(location.hash)) return; const h=location.hash; history.replaceState(null,'',location.pathname+location.search);
  try{ const d=await readDrillCode(h); if(d) showSharedDrill(d); }catch(e){ toast('That drill link is damaged or incomplete'); } }
export function openPasteLink(){
  openModal(`<h3>🔗 Open a drill link</h3><p class="note" style="margin-top:0">Paste a drill link someone sent you. Handy on iPhone and iPad, where links open in Safari instead of the Home Screen app.</p>
   <textarea id="pasteUrl" rows="4" style="width:100%;font-size:13px;border:1px solid #cbd5e1;border-radius:8px;padding:8px" placeholder="https://…#drill=…"></textarea>
   <div class="row"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" data-act="pasteGo">Open</button></div>`);
  setTimeout(()=>$('#pasteUrl').focus(),50); }
addEventListener('hashchange',()=>{ if(G.db) checkHashDrill(); });
