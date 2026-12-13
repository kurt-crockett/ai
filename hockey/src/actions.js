// Button actions, form inputs and keyboard shortcuts.
import { G } from './g.js';
import { animBack, animNext, animPlay, animReset } from './anim.js';
import { NET_DIRS, SYNC, isLeftView, isSkate } from './constants.js';
import { newDrill, newPlan, saveSettings } from './data.js';
import { commit, copySel, delSel, dupSel, finishDrawing, nextNum, pasteAt, pushUndo, redo, undo } from './edit.js';
import { closeDrawer, exportPlans, freshIds, openDrawer, openDrill, openPlan, resetEditor, saveImage, savePDF, slug } from './files.js';
import { histPick, newFromTpl, openHistory, openNewPlan, saveTemplate } from './history.js';
import { boardPt, zoomAround } from './input.js';
import { libAdd, libSaveGo, openLibSave, openLibrary, renderLibList } from './library.js';
import { askPassword, backupNow, centerTilesH, closeMenu, closeModal, hashPw, lockNow, openHelp, openMenu, openSettings, renderCenterBox, renderNotice, renderPwBox, rinkTilesH, setTab } from './menu.js';
import { assignRoster, makeGroups, openAttend, setRoster } from './people.js';
import { applyView, refresh, renderAll, renderAnimBar, renderCtx, renderDrawer, renderDrillList, renderHeader, renderLines, renderObjects, renderPlanList, renderRink, renderTools, renderUI } from './render.js';
import { renderRunBar, runGo, runStart, runStop, runToggle } from './run.js';
import { openPasteLink, readDrillCode, shareDrill, sharedInto, showSharedDrill } from './share.js';
import { board, canEdit, ctxEl, getSel, menu, modal, stage } from './state.js';
import { save, saveNow, touch } from './storage.js';
import { setupLink, syncNow, syncOff, syncSetup, syncState } from './sync.js';
import { $, clone, esc, toast, uid } from './util.js';
import { choosePrint, doPrint, recordVideo } from './video.js';

/* ================= actions ================= */
export const selPlayer=()=>{ const s=getSel(); return s&&s.kind==='obj'&&s.o.type==='player'?s.o:null; };
export const selLine=()=>{ const s=getSel(); return s&&s.kind==='line'?s.l:null; };
export const ACT={
  tool:b=>{ G.tool=b.dataset.v; G.drawing=null; if(G.tool!=='select'&&G.tool!=='xform') G.selection=null; refresh(); },
  role:b=>{ const o=selPlayer(); if(o){ pushUndo(); o.role=b.dataset.v; o.num=nextNum(o.team,o.role,o.id); commit(); } else { G.playerRole=b.dataset.v; renderTools(); renderCtx(); } },
  team:b=>{ const o=selPlayer(); if(o){ pushUndo(); if(o.team!==b.dataset.v) setRoster(o,''); o.team=b.dataset.v; o.num=nextNum(o.team,o.role,o.id); commit(); } else { G.team=b.dataset.v; renderTools(); renderCtx(); } },
  numInc:()=>{ const o=selPlayer(); if(o){ pushUndo(); o.num=Math.min(99,(o.num||0)+1); commit(); } },
  numDec:()=>{ const o=selPlayer(); if(o){ pushUndo(); o.num=Math.max(0,(o.num||0)-1); commit(); } },
  color:b=>{ const l=selLine(); if(l){ pushUndo(); l.color=b.dataset.v; commit(); } else { G.lineColor=b.dataset.v; if(G.drawing) G.drawing.color=G.lineColor; renderCtx(); renderUI(); } },
  stepInc:()=>{ const l=selLine(); if(l){ pushUndo(); l.step=Math.min(30,l.step+1); commit(); } else { G.curStep=Math.min(30,G.curStep+1); if(G.drawing) G.drawing.step=G.curStep; renderCtx(); } },
  stepDec:()=>{ const l=selLine(); if(l){ pushUndo(); l.step=Math.max(1,l.step-1); commit(); } else { G.curStep=Math.max(1,G.curStep-1); if(G.drawing) G.drawing.step=G.curStep; renderCtx(); } },
  endMode:b=>{ const v=b.dataset.v, apply=o=>{ o.stop=v==='stop'||v==='screen'; o.end=v==='pivot'||v==='screen'?v:''; }; const l=selLine(); if(l){ pushUndo(); apply(l); commit(); } else { G.stopEnd=v; if(G.drawing) apply(G.drawing); renderCtx(); renderUI(); } },
  stopToggle:()=>{ const l=selLine(); if(l){ pushUndo(); l.stop=!l.stop; commit(); } else { G.stopEnd=!G.stopEnd; if(G.drawing) G.drawing.stop=G.stopEnd; renderCtx(); renderUI(); } },
  kind:b=>{ const l=selLine(); if(!l) return; pushUndo(); if(isSkate(b.dataset.v)!==isSkate(l.kind)) l.actor=null; l.kind=b.dataset.v; commit(); },
  dup:dupSel, del:delSel,
  gearKind:b=>{ G.gearKind=b.dataset.v; renderTools(); renderCtx(); },
  puckKind:b=>{ G.puckKind=b.dataset.v; renderCtx(); },
  paintColor:b=>{ G.paintColor=b.dataset.v; renderCtx(); },
  xMode:b=>{ G.xMode=b.dataset.v; renderCtx(); },
  xReset:()=>{ const sel=getSel(); if(!sel) return; pushUndo(); if(G.xMode==='rotate'&&sel.o) sel.o.rot=0; if(G.xMode==='scale'&&sel.o) sel.o.scale=1; if(G.xMode==='width'&&sel.l) sel.l.width=1; commit(); },
  tSize:b=>{ const sel=getSel(); if(sel&&sel.o&&sel.o.type==='text'){ pushUndo(); sel.o.size=Math.min(20,Math.max(1,(sel.o.size||3)+(+b.dataset.v))); commit(); } },
  tColor:b=>{ const sel=getSel(); if(sel&&sel.o&&sel.o.type==='text'){ pushUndo(); sel.o.color=b.dataset.v; commit(); } },
  cam:b=>{ if(G.cam===b.dataset.v) return; G.cam=b.dataset.v; G.zoom=null; G.selection=null; G.drawing=null; applyView(); renderRink(); refresh(); if(G.cam!=='flat') toast('Press Play to watch the drill from here'); },
  copy:copySel,
  numDigit:b=>{ const s=getSel(); if(s&&s.o&&s.o.type==='number'){ pushUndo(); s.o.n=+b.dataset.v; commit(); } else { G.numDigit=+b.dataset.v; renderCtx(); renderTools(); } },
  oColor:b=>{ const s=getSel(); if(s&&s.o){ pushUndo(); if(b.dataset.v) s.o.color=b.dataset.v; else delete s.o.color; commit(); } },
  paste:()=>{ if(!G.clip) return; G.tool='paste'; G.selection=null; G.drawing=null; refresh(); },
  netDir:b=>{ const s=getSel(); if(s&&s.o&&s.o.type==='net'){ pushUndo(); s.o.rot=NET_DIRS.find(d=>d[0]===b.dataset.v)[2]; commit(); } else { G.netDir=b.dataset.v; renderCtx(); } },
  netMini:()=>{ const s=getSel(); if(s&&s.o&&s.o.type==='net'){ pushUndo(); s.o.scale=(s.o.scale&&s.o.scale<.8)?1:.55; commit(); } else { G.netMini=!G.netMini; renderCtx(); renderTools(); } },
  resStyle:b=>{ const s=getSel(); if(s&&s.o&&s.o.type==='resurfacer'){ pushUndo(); s.o.style=b.dataset.v; commit(); } else { G.resStyle=b.dataset.v; renderTools(); renderCtx(); } },
  rotL:()=>{ const s=getSel(); if(s&&s.o&&(s.o.type==='net'||s.o.type==='resurfacer')){ pushUndo(); s.o.rot=((s.o.rot||0)-45+360)%360; commit(); } },
  rotR:()=>{ const s=getSel(); if(s&&s.o&&(s.o.type==='net'||s.o.type==='resurfacer')){ pushUndo(); s.o.rot=((s.o.rot||0)+45)%360; commit(); } },
  finish:()=>finishDrawing(false), cancelDraw:()=>{ G.drawing=null; refresh(); },
  undo, redo,
  flipEnd:()=>{ const v=G.drill.view; if(v==='full') return; ACT.view({dataset:{v:isLeftView(v)?v.slice(0,-1):v+'L'}}); },
  view:b=>{ if(b.dataset.v!=='full'&&isLeftView(G.drill.view)&&!b.dataset.v.endsWith('L')) b={dataset:{v:b.dataset.v+'L'}}; if(G.drill.view===b.dataset.v) return; G.zoom=null; if(G.editMode) pushUndo(); G.drill.view=b.dataset.v; animReset(true); touch(); save(); applyView(); renderHeader(); refresh(); },
  menu:()=>{ menu.classList.contains('show')?closeMenu():openMenu(); },
  drawerOpen:openDrawer, drawerClose:closeDrawer,
  openPlan:b=>openPlan(b.dataset.id),
  newPlan:()=>{ const p=newPlan(); G.db.plans.push(p); G.plan=p; G.drill=p.drills[0]; resetEditor(); saveNow(); renderAll(); setTimeout(()=>{ $('#pName').focus(); $('#pName').select(); },60); },
  dupPlan:()=>{ const p=freshIds(clone(G.plan)); p.name+=' (copy)'; p.absent=[]; p.updated=Date.now(); G.db.plans.push(p); G.plan=p; G.drill=p.drills[0]; resetEditor(); saveNow(); renderAll(); toast('Plan duplicated'); },
  delPlan:()=>{ if(!confirm(`Delete the plan "${G.plan.name}" and all its drills? This can't be undone.`)) return; G.db.plans=G.db.plans.filter(p=>p!==G.plan); if(!G.db.plans.length) G.db.plans.push(newPlan()); G.plan=G.db.plans[0]; G.drill=G.plan.drills[0]; resetEditor(); saveNow(); renderAll(); },
  openDrill:b=>openDrill(b.dataset.id),
  addDrill:()=>{ const d=newDrill('Drill '+(G.plan.drills.length+1)); d.view=G.drill.view; G.plan.drills.push(d); G.drill=d; resetEditor(); touch(); saveNow(); renderAll(); },
  dupDrill:()=>{ const d=clone(G.drill); d.id=uid(); d.name+=' (copy)'; G.plan.drills.splice(G.plan.drills.indexOf(G.drill)+1,0,d); G.drill=d; resetEditor(); touch(); saveNow(); renderAll(); },
  delDrill:()=>{ if(G.plan.drills.length<2){ toast('A plan needs at least one drill'); return; } if(!confirm(`Delete the drill "${G.drill.name}"? This can't be undone.`)) return; const i=G.plan.drills.indexOf(G.drill); G.plan.drills.splice(i,1); G.drill=G.plan.drills[Math.max(0,i-1)]; resetEditor(); touch(); saveNow(); renderAll(); },
  drillUp:b=>{ const i=G.plan.drills.findIndex(d=>d.id===b.dataset.id); if(i>0){ [G.plan.drills[i-1],G.plan.drills[i]]=[G.plan.drills[i],G.plan.drills[i-1]]; touch(); save(); renderDrillList(); renderHeader(); } },
  drillDown:b=>{ const i=G.plan.drills.findIndex(d=>d.id===b.dataset.id); if(i>=0&&i<G.plan.drills.length-1){ [G.plan.drills[i+1],G.plan.drills[i]]=[G.plan.drills[i],G.plan.drills[i+1]]; touch(); save(); renderDrillList(); renderHeader(); } },
  animReset:()=>animReset(), animBack, animPlay, animNext,
  loop:()=>{ G.loop=!G.loop; renderAnimBar(); },
  img:saveImage, pdf:savePDF, print:choosePrint, printGo:b=>{ closeModal(); doPrint(b.dataset.v); },
  eraseLines:()=>{ if(!G.drill.lines.length&&!G.drill.objects.length) return; pushUndo(); G.drill.lines=[]; G.drill.objects=[]; G.selection=null; G.drawing=null; animReset(true); commit(); toast('Drawing erased — tap Undo to bring it back'); },
  clearSel:()=>{ G.selection=null; refresh(); },
  exportPlan:()=>exportPlans([G.plan],slug(G.plan.name)+'.json'),
  exportAll:()=>backupNow(),
  runStart:()=>runStart(false), runStop, runToggle, runPrev:()=>runGo(-1), runNext:()=>runGo(1),
  runNotes:()=>{ G.notesOpen=!G.notesOpen; renderRunBar(); },
  library:openLibrary, libSave:openLibSave, libSaveGo:b=>libSaveGo(b.dataset.v==='update'), libSaveNew:()=>libSaveGo(false),
  tagToggle:b=>b.classList.toggle('on'),
  tagAdd:()=>{ const inp=$('#lsNew'); const t=(inp.value||'').trim().replace(/,/g,''); if(!t) return; let b=[...document.querySelectorAll('#lsTags .tag')].find(x=>x.dataset.v.toLowerCase()===t.toLowerCase());
    if(!b){ $('#lsTags').insertAdjacentHTML('beforeend',`<button class="tag" data-act="tagToggle" data-v="${esc(t)}">${esc(t)}</button>`); b=$('#lsTags').lastElementChild; } b.classList.add('on'); inp.value=''; },
  libFilter:b=>{ const t=b.dataset.v; G.libTags=G.libTags.includes(t)?G.libTags.filter(x=>x!==t):[...G.libTags,t]; renderLibList(); },
  libAdd:b=>libAdd(b.dataset.id),
  libDel:b=>{ const x=G.db.library.find(e=>e.id===b.dataset.id); if(!x||!confirm(`Delete “${x.drill.name}” from the library? Drills already in plans are not affected.`)) return; G.db.library=G.db.library.filter(e=>e!==x); saveNow(); renderLibList(); },
  shareDrill, openLink:openPasteLink,
  copyShare:async()=>{ const t=$('#shareUrl'); try{ await navigator.clipboard.writeText(t.value); toast('Link copied'); }catch(e){ t.select(); document.execCommand&&document.execCommand('copy'); toast('Link copied'); } },
  pasteGo:async()=>{ try{ const d=await readDrillCode($('#pasteUrl').value); if(!d){ toast('That is not a drill link'); return; } showSharedDrill(d); }catch(e){ toast('That drill link is damaged or incomplete'); } },
  sharedAdd:()=>sharedInto('cur'), sharedPlan:()=>sharedInto('plan'), sharedLib:()=>sharedInto('lib'),
  assignRoster,
  zoomReset:()=>{ G.zoom=null; applyView(); },
  video:recordVideo, recCancel:()=>{ G.recCancel=true; closeModal(); },
  delayInc:()=>{ const l=selLine(); if(l){ pushUndo(); l.delay=Math.min(10,Math.round(((+l.delay||0)+.5)*10)/10); commit(); } },
  delayDec:()=>{ const l=selLine(); if(l){ pushUndo(); l.delay=Math.max(0,Math.round(((+l.delay||0)-.5)*10)/10); commit(); } },
  lspeed:b=>{ const l=selLine(); if(l){ pushUndo(); l.speed=+b.dataset.v; commit(); } },
  attend:openAttend,
  attToggle:b=>{ const id=b.dataset.id; G.plan.absent=G.plan.absent.includes(id)?G.plan.absent.filter(x=>x!==id):[...G.plan.absent,id]; touch(); save(); openAttend(); },
  attAll:()=>{ G.plan.absent=[]; touch(); save(); openAttend(); },
  mkGroups:b=>makeGroups(+b.dataset.v,!!b.dataset.shuffle), clrGroups:()=>{ G.plan.groups=[]; touch(); save(); openAttend(); },
  newPlanMenu:openNewPlan, newFromTpl:b=>newFromTpl(b.dataset.id), saveTpl:saveTemplate,
  delTpl:b=>{ const t=G.db.templates.find(x=>x.id===b.dataset.id); if(!t||!confirm(`Delete the template “${t.name}”? Plans made from it are not affected.`)) return; G.db.templates=G.db.templates.filter(x=>x!==t); saveNow(); openNewPlan(); },
  history:openHistory, histRestore:b=>histPick(b.dataset.t,false), histCopy:b=>histPick(b.dataset.t,true),
  stnN:b=>{ pushUndo(); G.drill.stations.n=+b.dataset.v; if(G.drill.stations.n&&G.drill.stations.every*G.drill.stations.n>(+G.drill.minutes||0)) G.drill.minutes=G.drill.stations.every*G.drill.stations.n; touch(); save(); renderRink(); renderDrawer(); renderRunBar(); },
  openSync:()=>openSettings('sync'),
  syncOn:async b=>{ const msg=$('#syMsg'), tok=$('#syTok').value, key=$('#syKey')?$('#syKey').value:''; b.disabled=true; msg.textContent='Connecting to GitHub…';
    try{ await syncSetup(tok,key); toast('Sync is on'); }
    catch(e){ b.disabled=false; if(e.code==='needkey'){ $('#syKeyRow').hidden=false; msg.textContent='This GitHub account already has synced plans. Enter the sync key from your other device (Settings → Sync → Show sync key), or open a setup link instead.'; }
      else msg.textContent=e.code==='auth'?'GitHub turned down that token. Check that it has Gists: Read and write.':e.code==='key'?'That sync key does not match your synced plans.':'Could not turn on sync: '+(e.message||e); } },
  syncNow:()=>syncNow(false),
  syncOff:()=>{ if(confirm('Turn off sync on this device? Plans here stay as they are, and your other devices keep syncing.')) syncOff(); },
  syncLink:async()=>{ const l=setupLink(); try{ await navigator.clipboard.writeText(l); toast('Setup link copied. Paste it into Notes or AirDrop it to your other device.'); }catch(e){ $('#syExtra').innerHTML=`<label class="fld">Setup link (copy it)<textarea rows="3" readonly>${esc(l)}</textarea></label>`; } },
  syncKey:()=>{ const s=syncState(); $('#syExtra').innerHTML=`<label class="fld">Sync key<input readonly value="${esc(s.k)}" onfocus="this.select()"></label><p class="note">Anyone with this key and access to your GitHub account can read your synced plans.</p>`; },
  syncToken:()=>{ $('#syExtra').innerHTML=`<label class="fld">New GitHub token<input id="syNewTok" type="password" autocomplete="off" placeholder="github_pat_…"></label><button class="btn pri" data-act="syncTokenSave">Save token</button>`; },
  syncTokenSave:async()=>{ const s=syncState(), t=$('#syNewTok').value.trim(); if(!t) return; localStorage.setItem(SYNC.key,JSON.stringify({...s,token:t})); G.syncMsg=''; renderNotice(); await syncNow(false); },
  backupLater:()=>{ G.db.snooze=Date.now()+3*864e5; saveNow(); renderNotice(); },
  reloadApp:()=>{ saveNow().then(()=>location.reload()); },
  importPlans:()=>$('#fileIn').click(),
  clearDrill:()=>{ if(!G.drill.objects.length&&!G.drill.lines.length) return; if(!confirm('Remove everything from this drill? (You can undo.)')) return; pushUndo(); G.drill.objects=[]; G.drill.lines=[]; G.selection=null; animReset(true); commit(); },
  stab:b=>setTab(b.dataset.v),
  rinkStyle:b=>{ G.settings.rinkStyle=b.dataset.v; saveSettings(); applyView(); renderRink(); refresh(); const t=$('#rinkTiles'); if(t) t.innerHTML=rinkTilesH(); },
  centerType:b=>{ G.settings.center.type=b.dataset.v; saveSettings(); renderRink(); $('#centerTiles').innerHTML=centerTilesH(); renderCenterBox(); if(b.dataset.v==='image'&&!G.settings.center.image) $('#logoIn').click(); },
  pickLogo:()=>$('#logoIn').click(),
  cColor:b=>{ G.settings.center[b.dataset.k]=b.dataset.v||null; saveSettings(); renderRink(); $('#centerTiles').innerHTML=centerTilesH(); renderCenterBox(); },
  removeLogo:()=>{ G.settings.center.image=null; saveSettings(); renderRink(); $('#centerTiles').innerHTML=centerTilesH(); renderCenterBox(); },
  settings:openSettings, help:openHelp, closeModal,
  lock:lockNow, unlock:askPassword,
  setPw:async()=>{ const a=$('#pw1').value, b=$('#pw2').value; if(a.length<3){ toast('Use at least 3 characters'); return; } if(a!==b){ toast('Passwords do not match'); return; } G.settings.pwHash=await hashPw(a); saveSettings(); renderPwBox(); toast('Password saved'); },
  removePw:()=>{ if(!confirm('Remove the password? The app will always open in edit mode.')) return; G.settings.pwHash=null; saveSettings(); renderPwBox(); toast('Password removed'); }
};
document.addEventListener('click',e=>{
  if(menu.classList.contains('show')&&!e.target.closest('#btnMore')) closeMenu();
  const b=e.target.closest('[data-act]'); if(!b||b.tagName==='SELECT'||b.disabled) return;
  const f=ACT[b.dataset.act]; if(f){ e.preventDefault(); f(b,e); }
});
ctxEl.addEventListener('change',e=>{ if(e.target.dataset.act==='rid'){ const o=selPlayer(); if(o){ pushUndo(); setRoster(o,e.target.value); commit(); } return; }
  if(e.target.dataset.act==='actor'){ const l=selLine(); if(l){ pushUndo(); l.actor=e.target.value||null; commit(); } } });
$('#drillSel').addEventListener('change',e=>openDrill(e.target.value));
$('#speedSel').addEventListener('change',e=>{ G.speedMul=parseFloat(e.target.value)||1; });
$('#pName').addEventListener('input',e=>{ G.plan.name=e.target.value; touch(); save(); renderPlanList(); renderHeader(); });
$('#pDate').addEventListener('change',e=>{ G.plan.date=e.target.value; touch(); save(); renderPlanList(); });
$('#pStart').addEventListener('change',e=>{ G.plan.startTime=e.target.value||''; touch(); save(); renderDrillList(); });
$('#dName').addEventListener('input',e=>{ G.drill.name=e.target.value; touch(); save(); renderDrillList(); renderHeader(); });
$('#dMin').addEventListener('input',e=>{ G.drill.minutes=Math.max(0,parseInt(e.target.value)||0); touch(); save(); renderDrillList(); renderPlanList(); });
$('#dNets').addEventListener('change',e=>{ pushUndo(); G.drill.nets=e.target.checked; renderRink(); commit(); });
$('#dNotes').addEventListener('input',e=>{ G.drill.notes=e.target.value; touch(); save(); });
$('#stnBox').addEventListener('input',e=>{ const st=G.drill.stations; if(e.target.id==='stnEvery'){ st.every=Math.min(60,Math.max(1,parseInt(e.target.value)||5)); } else if(e.target.dataset.stn!=null){ st.names[+e.target.dataset.stn]=e.target.value; renderRink(); } else return; touch(); save(); });
$('#capBox').addEventListener('input',e=>{ const k=e.target.dataset.cap; if(!k) return; G.drill.captions=G.drill.captions||{}; const v=e.target.value; if(v.trim()) G.drill.captions[k]=v; else delete G.drill.captions[k]; touch(); save(); });
document.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.getAttribute&&e.target.getAttribute('role')==='button'&&e.target.dataset.act){ e.preventDefault(); e.target.click(); return; }
  if(e.key==='Escape'&&modal.classList.contains('show')){ closeModal(); return; }
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName||'')||modal.classList.contains('show')) return;
  if(e.key===' '){ e.preventDefault(); animPlay(); return; }
  if((e.key==='='||e.key==='+'||e.key==='-')&&!e.metaKey&&!e.ctrlKey&&G.cam==='flat'){ const r=board.getBoundingClientRect(), c={x:r.left+r.width/2,y:r.top+r.height/2}; zoomAround((G.zoom?G.zoom.s:1)*(e.key==='-'?1/1.25:1.25),boardPt(c.x,c.y),c); return; }
  if(e.key==='0'&&G.zoom&&!e.metaKey){ G.zoom=null; applyView(); return; }
  if(G.run&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){ e.preventDefault(); runGo(e.key==='ArrowRight'?1:-1); return; }
  if(!canEdit()) return;
  const mod=e.metaKey||e.ctrlKey;
  if(mod&&e.key.toLowerCase()==='z'){ e.preventDefault(); e.shiftKey?redo():undo(); return; }
  if(mod&&e.key.toLowerCase()==='y'){ e.preventDefault(); redo(); return; }
  if(mod&&e.key.toLowerCase()==='c'&&getSel()){ e.preventDefault(); copySel(); return; }
  if(mod&&e.key.toLowerCase()==='v'&&G.clip){ e.preventDefault(); pasteAt(null); return; }
  if(e.key==='Escape'){ if(G.drawing) G.drawing=null; else G.selection=null; refresh(); return; }
  if(e.key==='Enter'&&G.drawing&&G.drawing.points.length>=2){ e.preventDefault(); finishDrawing(false); return; }
  if((e.key==='Delete'||e.key==='Backspace')&&getSel()){ e.preventDefault(); delSel(); }
});
addEventListener('pagehide',saveNow);
document.addEventListener('visibilitychange',()=>{ if(document.hidden) saveNow(); });
new ResizeObserver(()=>{ if(!G.drill) return; const old=G.rot; applyView(); if(G.rot!==old){ renderRink(); renderLines(); renderObjects(); renderUI(); } }).observe(stage);
