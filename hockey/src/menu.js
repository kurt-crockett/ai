// Backup reminder, notices, menus, modals, lock.
import { G } from './g.js';
import { APP_VERSION } from './constants.js';
import { saveSettings } from './data.js';
import { exportPlans, logoSVG } from './files.js';
import { RINK_STYLES, centerInner, rinkMarkup } from './markup.js';
import { parseRoster, rosterText, syncRosterNames } from './people.js';
import { applyView, refresh, renderAll, renderRink } from './render.js';
import { canEdit, menu, modal, teamColor } from './state.js';
import { saveNow, store } from './storage.js';
import { renderSyncBox, syncOn } from './sync.js';
import { $, esc, toast, today } from './util.js';

/* ================= backup reminder & notices ================= */
export const DAY=864e5;
export function backupDue(){ if(!G.db) return false; const now=Date.now(), last=G.db.lastBackup||0; if(now<(G.db.snooze||0)) return false;
  const edited=G.db.plans.some(p=>(p.updated||0)>Math.max(last,(G.db.created||0)+60000));
  return edited&&now-Math.max(last,G.db.created||now)>14*DAY; }
export function agoText(t){ if(!t) return 'never'; const d=Math.floor((Date.now()-t)/DAY); return d<1?'today':d===1?'yesterday':d+' days ago'; }
G.updateReady=false;
export function renderNotice(){ const n=$('#notice'); if(!n||!G.db) return;
  if(G.updateReady){ n.className='upd'; n.innerHTML=`<span class="msg">A new version of the app is ready.</span><button class="btn pri" data-act="reloadApp">Reload</button>`; n.hidden=false; return; }
  if(G.syncMsg){ n.className=''; n.innerHTML=`<span class="msg">🔄 ${esc(G.syncMsg)}</span><button class="btn" data-act="openSync">Sync settings</button>`; n.hidden=false; return; }
  if(canEdit()&&backupDue()&&!syncOn()){ n.className=''; n.innerHTML=`<span class="msg">💾 Last backup: <b>${agoText(G.db.lastBackup)}</b>. Plans live only on this device, so export a copy now and then.</span><button class="btn pri" data-act="exportAll">Back up now</button><button class="btn" data-act="backupLater">Later</button>`; n.hidden=false; return; }
  n.hidden=true; n.innerHTML=''; }
export async function backupNow(){ const ok=await exportPlans(G.db.plans,`hockey-plans-all-${today()}.json`,true); if(ok){ G.db.lastBackup=Date.now(); G.db.snooze=0; saveNow(); renderNotice(); renderDataBox(); toast('Backup saved'); } }

/* ================= menu, modals, lock ================= */
export function openMenu(){
  const it=(a,l)=>`<button role="menuitem" data-act="${a}">${l}</button>`;
  let h=it('runStart','▶︎&nbsp; Run practice')+(G.editMode?it('library','📚&nbsp; Drill library'):'')+'<hr>'+it('img','🖼&nbsp; Download drill as PNG')+it('pdf','📄&nbsp; Download drill as PDF')+it('video','🎬&nbsp; Download animation video')+it('print','🖨&nbsp; Print / save PDF (whole plan)')+'<hr>'+it('shareDrill','🔗&nbsp; Share drill link')+it('openLink','🔗&nbsp; Open a drill link…')+'<hr>'+it('exportPlan','⬆︎&nbsp; Export this plan')+(G.editMode?it('exportAll','⬆︎&nbsp; Export all plans'):'')+it('importPlans','⬇︎&nbsp; Import plans')+'<hr>';
  if(G.editMode) h+=it('clearDrill','🧹&nbsp; Clear this drill')+it('settings','⚙︎&nbsp; Settings');
  if(G.settings.pwHash) h+=G.editMode?it('lock','🔒&nbsp; Lock editing'):it('unlock','🔓&nbsp; Unlock editing');
  h+=it('help','❓&nbsp; How to use');
  menu.innerHTML=h; const r=$('#btnMore').getBoundingClientRect();
  menu.style.top=(r.bottom+6)+'px'; menu.style.right=Math.max(8,innerWidth-r.right)+'px'; menu.classList.add('show');
}
export function closeMenu(){ menu.classList.remove('show'); }
export function openModal(html){ modal.innerHTML=`<div class="mcard" role="dialog" aria-modal="true">${html}</div>`; modal.classList.add('show'); }
export function closeModal(){ modal.classList.remove('show'); modal.innerHTML=''; if(typeof G.chooseRes==='function'){ const r=G.chooseRes; G.chooseRes=null; r(null); } }
modal.addEventListener('click',e=>{ if(e.target===modal) closeModal(); });
export async function hashPw(p){ try{ const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('hockey-planner:'+p)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''); }
  catch(e){ let h=5381; for(const c of p) h=((h<<5)+h+c.charCodeAt(0))|0; return 'd'+h; } }
export function askPassword(){
  openModal(`<h3>Unlock editing</h3><form id="pwForm"><input type="password" id="pwIn" placeholder="Password" autocomplete="current-password"><div class="row"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Unlock</button></div></form>`);
  const inp=$('#pwIn'); setTimeout(()=>inp.focus(),50);
  $('#pwForm').addEventListener('submit',async e=>{ e.preventDefault(); if(await hashPw(inp.value)===G.settings.pwHash){ G.editMode=true; closeModal(); renderAll(); toast('Editing unlocked'); } else { inp.value=''; toast('Wrong password'); } });
}
export function lockNow(){ G.editMode=false; G.selection=null; G.drawing=null; G.tool='select'; renderAll(); toast('Locked — view only'); }
G.taps=0, G.tapT=0;
export function titleTap(){ const now=Date.now(); if(now-G.tapT>1500) G.taps=0; G.tapT=now; if(++G.taps<5) return; G.taps=0;
  if(!G.editMode) askPassword(); else if(G.settings.pwHash) lockNow(); else toast('Set a password in Settings to lock editing'); }
$('#title').addEventListener('click',titleTap); $('#title2').addEventListener('click',titleTap);
G.lastTab='teams';
try{ G.lastTab=localStorage.getItem('hockeyPlanner.tab')||'teams'; }catch(e){}
export const STABS=[['teams','👥','Teams'],['rink','🏒','Rink'],['center','⭐','Center ice'],['data','💾','Data'],['sync','🔄','Sync'],['lock','🔒','Lock']];
export function setTab(id){ G.lastTab=id; try{ localStorage.setItem('hockeyPlanner.tab',id); }catch(e){}
  document.querySelectorAll('.stabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===id)); document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.dataset.tab===id)); const b=$('.sbody'); if(b) b.scrollTop=0; }
export function openSettings(tab){
  if(typeof tab==='string') G.lastTab=tab; if(!STABS.some(x=>x[0]===G.lastTab)) G.lastTab='teams';
  const t=G.settings.teams;
  openModal(`<div class="shead">${logoSVG(false,46)}<h3>Settings</h3></div><div class="stabs">${STABS.map(([id,ic,l])=>`<button data-act="stab" data-v="${id}"><span>${ic}</span>${l}</button>`).join('')}</div><div class="sbody">
  <div class="pane" data-tab="teams"><p class="note" style="margin-top:0">Team colors are used for players. Team A's color is also the default center ice color.</p><div class="mgrid">
   <span>Team A</span><input type="text" id="sAn" value="${esc(t.A.name)}" maxlength="20"><input type="color" id="sAc" value="${t.A.color}">
   <span>Team B</span><input type="text" id="sBn" value="${esc(t.B.name)}" maxlength="20"><input type="color" id="sBc" value="${t.B.color}">
  </div>
  <h4>Roster</h4><p class="note" style="margin-top:0">One player per line, jersey number first, for example <b>17 Jake Smith</b>. Then select a player on the rink and pick a name, or use <b>Assign roster names</b> in the Plans panel. Names stay on this device; drill links never include them.</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><label class="fld" style="flex:1 1 180px">${esc(t.A.name)}<textarea id="rosA" rows="7" style="min-height:120px" placeholder="17 Jake Smith&#10;4 Ava Lee">${esc(rosterText('A'))}</textarea></label><label class="fld" style="flex:1 1 180px">${esc(t.B.name)}<textarea id="rosB" rows="7" style="min-height:120px">${esc(rosterText('B'))}</textarea></label></div>
  <div class="mgrid" style="grid-template-columns:auto 1fr"><span>Player labels</span><select id="sLab"><option value="role">Position (F1, D2)</option><option value="jersey">Jersey number (17)</option><option value="name">Position + first name below</option><option value="jerseyName">Jersey number + first name below</option></select></div></div>
  <div class="pane" data-tab="rink"><div class="mlab">Rink style</div><div class="rgrid" id="rinkTiles">${rinkTilesH()}</div><div class="mgrid" style="grid-template-columns:auto 1fr">
   <span>Item size</span><select id="sSize"><option value="0.8">Small</option><option value="1">Medium</option><option value="1.3">Large</option></select>
   <span>Print style</span><select id="sPStyle"><option value="same">Same as rink style</option>${Object.entries(RINK_STYLES).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('')}</select>
   <span>Rink direction</span><select id="sOr"><option value="auto">Auto (fit the screen)</option><option value="h">Always sideways</option><option value="v">Always up and down</option></select>
  </div>
  <label class="chk"><input type="checkbox" id="sSteps"${G.settings.showSteps?' checked':''}> Show step numbers on lines</label></div>
  <div class="pane" data-tab="center"><p class="note" style="margin-top:0">Tip: double-tap center ice on the rink to jump here.</p><div class="rgrid cgrid" id="centerTiles">${centerTilesH()}</div><div id="centerBox"></div></div>
  <div class="pane" data-tab="data"><div id="dataBox"></div></div>
  <div class="pane" data-tab="sync"><div id="syncBox"></div></div>
  <div class="pane" data-tab="lock"><div id="pwBox"></div></div>
  </div><div class="row sfoot"><button class="btn pri" data-act="closeModal">Done</button></div>`);
  modal.querySelector('.mcard').classList.add('settings'); setTab(G.lastTab);
  $('#sLab').value=G.settings.labelMode||'role';
  $('#sLab').addEventListener('change',()=>{ G.settings.labelMode=$('#sLab').value; saveSettings(); refresh(); });
  for(const tm of ['A','B']){ const ta=$('#ros'+tm); ta.addEventListener('change',()=>{ G.settings.roster=G.settings.roster||{A:[],B:[]}; G.settings.roster[tm]=parseRoster(tm,ta.value); saveSettings(); syncRosterNames(); refresh(); }); }
  $('#sSize').value=String(G.settings.size); $('#sOr').value=G.settings.orient; $('#sPStyle').value=G.settings.printStyle||'same';
  const upd=()=>{ t.A.name=$('#sAn').value||'Team A'; t.A.color=$('#sAc').value; t.B.name=$('#sBn').value||'Team B'; t.B.color=$('#sBc').value;
    G.settings.size=parseFloat($('#sSize').value)||1; G.settings.orient=$('#sOr').value; G.settings.showSteps=$('#sSteps').checked; G.settings.printStyle=$('#sPStyle').value; saveSettings(); applyView(); renderRink(); refresh(); };
  ['#sAn','#sAc','#sBn','#sBc','#sSize','#sOr','#sSteps','#sPStyle'].forEach(id=>{ $(id).addEventListener('input',upd); $(id).addEventListener('change',upd); });
  renderPwBox(); renderCenterBox(); renderDataBox(); renderSyncBox();
}
export function rinkTilesH(){ const cur=G.settings.rinkStyle||'classic'; let h='';
  for(const [k,v] of Object.entries(RINK_STYLES)){ G.themeOverride=k; h+=`<button class="rtile ${k===cur?'on':''}" data-act="rinkStyle" data-v="${k}"><svg viewBox="${v.benches?'-4 -10 208 106':'-4 -4 208 93'}" style="background:${v.bg}">${rinkMarkup('t'+k,true)}</svg>${esc(v.name.replace(' (print-friendly)',''))}</button>`; }
  G.themeOverride=null; return h; }
export function centerTilesH(){ const cur=G.settings.center.type||'none';
  const items=[['none','None'],['crest','Round crest'],['shield','Shield'],['star','Star badge'],['sticks','Sticks & ribbon'],['image','My image']];
  return items.map(([k,l])=>{ let g=k==='none'?'':centerInner(k,'tile'+k); if(k==='image'&&!g) g='<text y="3" font-size="10" text-anchor="middle" fill="#94a3b8" font-family="Helvetica">＋</text>';
    return `<button class="rtile ${k===cur?'on':''}" data-act="centerType" data-v="${k}"><svg viewBox="-16 -16 32 32" style="background:#f8fbff"><circle r="15" fill="none" stroke="#0033a0" stroke-width=".4"/><line x1="0" y1="-16" x2="0" y2="16" stroke="#c8102e" stroke-width="1"/>${g}</svg>${l}</button>`; }).join(''); }
export const PALETTE=['#1d4ed8','#0ea5e9','#0f766e','#16a34a','#ca8a04','#ea580c','#dc2626','#7f1d1d','#7c3aed','#0f172a','#64748b','#ffffff'];
export function colorRowH(k,label,cur,teamOpt){
  const isPreset=v=>PALETTE.includes(v);
  let h=`<div class="mlab">${label}</div><div class="palette">`;
  if(teamOpt) h+=`<button class="sw tsw ${!cur?'on':''}" data-act="cColor" data-k="${k}" data-v="" style="background:${teamColor('A')}" title="Team A color">A</button>`;
  h+=PALETTE.map(v=>`<button class="sw ${cur===v?'on':''}" data-act="cColor" data-k="${k}" data-v="${v}" style="background:${v}" aria-label="${v}"></button>`).join('');
  const custom=cur&&!isPreset(cur);
  h+=`<label class="sw csw ${custom?'on':''}" title="Pick any color"${custom?` style="background:${cur}"`:''}><input type="color" data-k="${k}" value="${cur||teamColor('A')}"></label></div>`;
  return h; }
export function renderCenterBox(){ const box=$('#centerBox'); if(!box) return; const c=G.settings.center; let h='';
  if(c.type==='crest'||c.type==='star'||c.type==='sticks') h=`<label class="fld">Team name<input id="cText" maxlength="18" placeholder="${esc(G.settings.teams.A.name)}" value="${esc(c.text)}"></label>`;
  else if(c.type==='shield') h=`<label class="fld">Initials (up to 3)<input id="cInit" maxlength="3" placeholder="${esc((G.settings.teams.A.name||'').split(/\s+/).map(w=>w[0]).join('').toUpperCase().slice(0,3))}" value="${esc(c.initials)}"></label>`;
  else if(c.type==='image') h=`<div class="row" style="justify-content:flex-start;align-items:center">${c.image?`<img src="${c.image}" alt="" style="width:64px;height:64px;object-fit:contain;border:1px solid #e2e8f0;border-radius:10px;background:#f8fbff">`:''}<button class="btn" data-act="pickLogo">${c.image?'Change image…':'Choose image…'}</button>${c.image?'<button class="btn danger" data-act="removeLogo">Remove</button>':''}</div><p class="note">PNG with a clear background looks best. The image is resized and saved on this device only. Use a logo you have permission to use.</p>`;
  if(c.type&&c.type!=='none'&&c.type!=='image') h+=colorRowH('c1','Main color',c.c1,true)+colorRowH('c2','Accent color',c.c2||'#0f172a',false);
  box.innerHTML=h;
  const upd=()=>{ $('#centerTiles').innerHTML=centerTilesH(); saveSettings(); renderRink(); };
  const t=$('#cText'); if(t) t.addEventListener('input',()=>{ c.text=t.value; upd(); });
  const i=$('#cInit'); if(i) i.addEventListener('input',()=>{ c.initials=i.value; upd(); });
  box.querySelectorAll('input[type=color]').forEach(inp=>inp.addEventListener('input',()=>{ c[inp.dataset.k]=inp.value; upd(); inp.closest('.palette').querySelectorAll('.sw').forEach(x=>x.classList.remove('on')); inp.parentElement.classList.add('on'); inp.parentElement.style.background=inp.value; }));
  box.querySelectorAll('input[type=color]').forEach(inp=>inp.addEventListener('change',()=>renderCenterBox()));
}
export async function renderDataBox(){ const box=$('#dataBox'); if(!box) return;
  let used=''; try{ if(navigator.storage&&navigator.storage.estimate){ const e=await navigator.storage.estimate(); if(e.usage!=null) used=(e.usage/1048576).toFixed(1)+' MB used'; } }catch(e){}
  const off=navigator.serviceWorker&&navigator.serviceWorker.controller;
  box.innerHTML=`<h4 style="margin-top:0">Backup</h4><p>Last full backup: <b>${G.db.lastBackup?new Date(G.db.lastBackup).toLocaleString():'never'}</b>${G.db.lastBackup?` (${agoText(G.db.lastBackup)})`:''}</p>
  <div class="row" style="justify-content:flex-start"><button class="btn pri" data-act="exportAll">⬆︎ Export all plans</button><button class="btn" data-act="importPlans">⬇︎ Import plans</button></div>
  <p class="note">Export all saves every plan, your drill library and roster in one file. On iPhone or iPad choose <b>Save to Files</b> (iCloud Drive). The app reminds you if you go 14 days without a backup.</p>
  <h4>Storage on this device</h4><ul>
  <li>${store.idb?'Saved in the browser database (IndexedDB), one record per plan.':'Saved in browser local storage (the database is not available here).'}</li>
  <li>${store.persisted?'✅ Protected: the browser has agreed not to clear this data on its own.':'⚠︎ Not protected: the browser may clear it when space is low, or Safari may after 7 days without a visit. On iPhone and iPad, use the Home Screen app to avoid this.'}</li>
  ${used?`<li>${used}</li>`:''}
  <li>${off?'✅ Ready to work offline.':'Offline use starts after the app has loaded once from the internet.'}</li></ul>
  <p class="note">Version ${APP_VERSION}</p>`; }
export function renderPwBox(){
  const box=$('#pwBox'); if(!box) return;
  box.innerHTML=(G.settings.pwHash?`<p class="note">A password is set. The app opens view-only on this device; tap the title 5 times to unlock editing.</p>`:`<p class="note">With a password, the app opens view-only (play, print, export). Tap the title 5 times to unlock editing. It is stored only on this device and stops casual edits; it is not strong security.</p>`)+
   `<input type="password" id="pw1" placeholder="${G.settings.pwHash?'New password':'Password'}" autocomplete="new-password"><input type="password" id="pw2" placeholder="Repeat password" autocomplete="new-password"><div class="row" style="justify-content:flex-start"><button class="btn" data-act="setPw">${G.settings.pwHash?'Change password':'Set password'}</button>${G.settings.pwHash?'<button class="btn danger" data-act="removePw">Remove password</button>':''}</div>`;
}
export function openHelp(){
  openModal(`<h3>How to use</h3><ul>
  <li><b>Place:</b> pick Player, Coach, Puck, Pucks, Cone or Net, then tap the rink. Drag anything to move it.</li>
  <li><b>Players:</b> choose F, W, C, D or G and the team before placing. Numbers (F1, F2…) are added for you; change them with − / +.</li>
  <li><b>Lines:</b> pick Skate, Backward, With puck, Pass or Shot. Drag to draw a curve, or tap points and press Finish (or tap the last point again). Starting on a player links the line to that player.</li>
  <li><b>Edit a line:</b> Select, tap the line, then drag its dots, or change its type, color, step or stop.</li>
  <li><b>Animate:</b> give lines step numbers. Everything in step 1 moves together, then step 2, and so on. A pass or shot moves the puck that sits at the start of the line. Press Play, or Step ▸ for one step at a time.</li>
  <li><b>Plans:</b> ☰ opens your plans and drills, with minutes and notes. Everything saves automatically on this device.</li>
  <li><b>Move plans between devices:</b> ⋯ → Export this plan, send the file (AirDrop, iCloud Drive), then ⋯ → Import plans on the other device.</li>
  <li><b>Print:</b> ⋯ → Print / save PDF prints every drill in the plan with notes. 🎬 Video saves the animation to send to players.</li>
  <li><b>At practice:</b> ⋯ → Run practice shows one drill at a time with a countdown and keeps the screen on. Set a Start time in ☰ to see clock times.</li>
  <li><b>Reuse drills:</b> ☰ → Save to library, then 📚 Library → Add to plan. ⋯ → Share drill link sends one drill to another coach.</li>
  <li><b>Roster:</b> ⋯ → Settings → Teams. Type players as “17 Jake Smith”, then pick names for players on the rink.</li>
  <li><b>Zoom:</b> pinch with two fingers (trackpad pinch on a Mac). Tap ⤢ Fit to zoom out.</li>
  <li><b>Works offline</b> once it has opened with internet. Back up with ⋯ → Export all plans; the app reminds you.</li></ul>
  <div class="row"><button class="btn pri" data-act="closeModal">Got it</button></div>`);
}
