// Rendering the board, toolbar, drill list and side panels.
import { G } from './g.js';
import { COLORS, GEAR, KIND, LINE_KINDS, NET_DIRS, OBJ_NAMES, ORDER, RES_STYLES, ROLES, isLeftView, isLineTool, isMover, isSkate, netDirOf } from './constants.js';
import { pushUndo } from './edit.js';
import { SVGI, TH, getView, ghostMarkup, lineIcon, lineMarkup, netIcon, netInner, objIcon, objMarkup, rinkMarkup, stationMarkup } from './markup.js';
import { renderRunBar } from './run.js';
import { board, canEdit, ctxEl, fitTilt, getSel, inMulti, linesLayer, maxStep, objLayer, objName, rinkLayer, stage, teamColor, toolsEl, uiLayer, world } from './state.js';
import { save, touch } from './storage.js';
import { $, R1, clockAt, drillClock, esc, fmtDate, sumMin } from './util.js';

/* ================= rendering ================= */
export function computeRot(){
  const b=getView(G.drill.view);
  if(G.cam==='long') return 0; if(G.cam==='short') return 90;
  if(G.settings.orient==='h') return 0; if(G.settings.orient==='v') return isLeftView(G.drill.view)?90:-90;
  const r=stage.getBoundingClientRect(); if(!r.width||!r.height) return 0;
  const a=Math.min(r.width/b.w,r.height/b.h), v=Math.min(r.width/b.h,r.height/b.w);
  return v>a*1.12?(isLeftView(G.drill.view)?90:-90):0;
}
export function baseVB(b){ return G.rot===-90?[b.y,-(b.x+b.w),b.h,b.w]:G.rot===90?[-(b.y+b.h),b.x,b.h,b.w]:[b.x,b.y,b.w,b.h]; }
export function applyView(){
  G.rot=computeRot(); const b=getView(G.drill.view); let vb=baseVB(b);
  if(G.zoom&&(G.zoom.rot!==G.rot||G.zoom.view!==G.drill.view||G.cam!=='flat')) G.zoom=null;
  if(G.zoom){ const w=vb[2]/G.zoom.s, h=vb[3]/G.zoom.s; G.zoom.x=Math.min(vb[0]+vb[2]-w,Math.max(vb[0],G.zoom.x)); G.zoom.y=Math.min(vb[1]+vb[3]-h,Math.max(vb[1],G.zoom.y)); vb=[G.zoom.x,G.zoom.y,w,h]; }
  board.setAttribute('viewBox',vb.map(R1).join(' ')); const zb=$('#zoomBtn'); if(zb){ zb.hidden=!G.zoom; if(G.zoom) zb.textContent=`⤢ Fit · ${G.zoom.s.toFixed(1)}×`; }
  if(G.rot) world.setAttribute('transform',`rotate(${G.rot})`); else world.removeAttribute('transform');
  fitTilt();
  document.querySelectorAll('#camSeg button').forEach(b=>b.classList.toggle('on',b.dataset.v===G.cam));
  const cr=$('#viewClipR'); cr.setAttribute('x',b.x); cr.setAttribute('y',b.y); cr.setAttribute('width',b.w); cr.setAttribute('height',b.h);
}
export function renderRink(){ stage.style.background=TH().bg; rinkLayer.innerHTML=rinkMarkup('m',G.drill.nets!==false,G.rot)+stationMarkup(G.drill,G.rot); if(G.cam!=='flat') fitTilt(); }
export function renderLines(){
  const show=G.settings.showSteps&&maxStep()>1, cur=G.A?G.A.si+1:0; let s='';
  for(const l of G.drill.lines){ s+=lineMarkup(l,{hit:true,rot:G.rot,showSteps:show,sel:(G.selection&&G.selection.kind==='line'&&G.selection.id===l.id)||inMulti('lines',l.id),op:G.A?(l.step===cur?1:.22):1}); }
  linesLayer.innerHTML=s;
}
export function renderObjects(){
  const pos=G.frame&&G.frame.pos; let s='';
  for(const o of [...G.drill.objects].sort((a,b)=>ORDER[a.type]-ORDER[b.type])){ const p=(pos&&pos[o.id])||o; s+=objMarkup(o,p.x,p.y,{rot:G.rot,heading:p.rot,anim:!!G.frame,sel:(G.selection&&G.selection.kind==='obj'&&G.selection.id===o.id)||inMulti('objs',o.id)}); }
  if(G.frame) for(const g of G.frame.ghosts) s+=ghostMarkup(g);
  if(G.frame&&G.frame.trails.length) s=G.frame.trails.map(a=>`<path d="M${a.map(q=>R1(q.x)+' '+R1(q.y)).join('L')}" fill="none" stroke="#bae6fd" stroke-opacity=".6" stroke-width="7.8" stroke-linejoin="round"/>`).join('')+s;
  objLayer.innerHTML=s;
}
export function renderUI(){
  let s=''; const k=G.settings.size;
  if(G.drawing){ const pts=G.drawing.points.slice(); if(G.drawing.cursor&&!(G.drag&&G.drag.moved)) pts.push(G.drawing.cursor);
    if(pts.length>=2) s+=lineMarkup({...G.drawing,points:pts},{op:.85});
    const marks=G.drawing.points.length>12?[G.drawing.points[0]]:G.drawing.points;
    for(const q of marks) s+=`<circle cx="${R1(q.x)}" cy="${R1(q.y)}" r="${R1(.8*k)}" fill="#fff" stroke="${G.drawing.color}" stroke-width=".3"/>`; }
  const sel=getSel();
  if(sel&&sel.kind==='line'&&!G.A) sel.l.points.forEach((q,i)=>{ s+=`<circle data-handle="${sel.l.id}:${i}" cx="${R1(q.x)}" cy="${R1(q.y)}" r="${R1(1.5*k)}" fill="#fff" stroke="#f59e0b" stroke-width=".45"/>`; });
  if(G.drag&&G.drag.type==='marq'&&G.drag.cur){ const a=G.drag.start,b=G.drag.cur; s+=`<rect x="${R1(Math.min(a.x,b.x))}" y="${R1(Math.min(a.y,b.y))}" width="${R1(Math.abs(a.x-b.x))}" height="${R1(Math.abs(a.y-b.y))}" fill="#3b82f6" fill-opacity=".08" stroke="#2563eb" stroke-width=".35" stroke-dasharray="1.4 .9"/>`; }
  uiLayer.innerHTML=s;
}
export const TOOLS=[{id:'select',label:'Select'},{sep:1},{id:'player',label:'Player'},{id:'coach',label:'Coach'},{id:'puck',label:'Puck'},{id:'cone',label:'Cone'},{id:'gear',label:'Gear'},{id:'net',label:'Net'},{id:'resurfacer',label:'Resurfacer'},{id:'text',label:'Text'},{id:'number',label:'Number'},{sep:1},...LINE_KINDS.map(k=>({id:k,label:KIND[k].label})),{sep:1},{id:'paint',label:'Color'},{id:'xform',label:'Transform'}];
export function renderTools(){
  let h=`<button class="tool" data-act="undo" ${G.undoStack.length?'':'disabled'}>${SVGI.undo}<span>Undo</span></button><button class="tool" data-act="redo" ${G.redoStack.length?'':'disabled'}>${SVGI.redo}<span>Redo</span></button><span class="sep"></span>`;
  for(const t of TOOLS){ if(t.sep){ h+='<span class="sep"></span>'; continue; }
    const ic=SVGI[t.id]&&t.id!=='undo'&&t.id!=='redo'&&t.id!=='trash'?SVGI[t.id]:t.id==='select'?SVGI.select:isLineTool(t.id)?lineIcon(t.id,'#334155'):objIcon(t.id);
    h+=`<button class="tool ${G.tool===t.id?'on':''}" data-act="tool" data-v="${t.id}">${ic}<span>${t.label}</span></button>`; }
  h+=`<span class="sep"></span><button class="tool" data-act="copy" ${getSel()?'':'disabled'}>${SVGI.copy}<span>Copy</span></button><button class="tool ${G.tool==='paste'?'on':''}" data-act="paste" ${G.clip?'':'disabled'}>${SVGI.paste}<span>Paste</span></button><button class="tool" data-act="del" ${getSel()?'':'disabled'}>${SVGI.trash}<span>Delete</span></button>`;
  toolsEl.innerHTML=h;
}
export const segH=(items,cur,act)=>`<div class="cseg">${items.map(([v,lab,title])=>`<button class="${v===cur?'on':''}" data-act="${act}" data-v="${v}"${title?` title="${esc(title)}" aria-label="${esc(title)}"`:''} aria-pressed="${v===cur}">${lab}</button>`).join('')}</div>`;
export const colorsH=cur=>`<div class="swatches">${COLORS.map(c=>`<button class="sw ${c===cur?'on':''}" data-act="color" data-v="${c}" style="background:${c}" aria-label="${cname(c)}"></button>`).join('')}</div>`;
export const stepH=n=>`<div class="stepper"><button data-act="stepDec" aria-label="Earlier step">−</button><span>Step ${n}</span><button data-act="stepInc" aria-label="Later step">+</button></div>`;
export const SPEEDS=[[0.6,'Slow'],[1,'Normal'],[1.5,'Fast']];
export const timingH=l=>`<div class="stepper" title="Wait this long after the step starts"><button data-act="delayDec" aria-label="Start sooner">−</button><span>Start +${(+l.delay||0).toFixed(1).replace(/\.0$/,'')}s</span><button data-act="delayInc" aria-label="Start later">+</button></div>`+segH(SPEEDS.map(([v,t])=>[String(v),t,t+' speed']),String((SPEEDS.find(x=>Math.abs(x[0]-(l.speed||1))<.01)||[1])[0]),'lspeed');
export const ENDS=[['arrow','➤','Arrow'],['stop','⊥','Stop'],['pivot','↻','Pivot / tight turn'],['screen','▮','Screen / hold position']];
export const endOf=l=>l.end||(l.stop?'stop':'arrow');
export const stopH=mode=>`<span class="clab">End</span>`+segH(ENDS.map(([v,ic,t])=>[v,ic,t]),mode,'endMode');
export const teamH=cur=>segH(['A','B'].map(t=>[t,`<i class="dot" style="background:${teamColor(t)}"></i>${esc(G.settings.teams[t].name)}`]),cur,'team');
export function actorH(l){ const sk=isSkate(l.kind); const list=G.drill.objects.filter(o=>sk?isMover(o):o.type==='puck');
  return `<select class="csel" data-act="actor" title="Who moves along this line"><option value="">Moves: auto (nearest)</option>${list.map(o=>`<option value="${o.id}"${l.actor===o.id?' selected':''}>Moves: ${esc(objName(o))}</option>`).join('')}</select>`; }
export const COLOR_NAMES={'#111827':'Black','#dc2626':'Red','#2563eb':'Blue','#16a34a':'Green','#ea580c':'Orange','#9333ea':'Purple','#ca8a04':'Yellow','#0ea5e9':'Sky blue','#7c3aed':'Violet','#db2777':'Pink','#ffffff':'White'};
export const cname=c=>COLOR_NAMES[c]||c;
export const PAINT=['#111827','#dc2626','#ea580c','#ca8a04','#16a34a','#0ea5e9','#2563eb','#7c3aed','#db2777','#ffffff'];
export const XMODES=[['move','✥ Move'],['rotate','⟳ Rotate'],['scale','⤢ Scale'],['width','━ Line width']];
export function xSlider(sel){
  if(!sel) return `<span class="hint">Tap an item, then drag on the rink${G.xMode==='width'?' (lines only)':''}</span>`;
  const it=sel.o||sel.l;
  if(G.xMode==='rotate'){ const v=sel.o?Math.round(((sel.o.rot||0)+540)%360-180):0; return sel.o?`<input type="range" class="xr" data-x="rot" min="-180" max="180" step="5" value="${v}"><span class="hint">${v}°</span><button class="btn" data-act="xReset">Reset</button>`:`<span class="hint">Drag to turn the line around its middle</span>`; }
  if(G.xMode==='scale'){ return sel.o?`<input type="range" class="xr" data-x="scale" min="30" max="300" step="5" value="${Math.round((sel.o.scale||1)*100)}"><span class="hint">${Math.round((sel.o.scale||1)*100)}%</span><button class="btn" data-act="xReset">Reset</button>`:`<span class="hint">Drag away from or toward the middle to resize the line</span>`; }
  if(G.xMode==='width'){ return sel.l?`<input type="range" class="xr" data-x="width" min="30" max="400" step="10" value="${Math.round((sel.l.width||1)*100)}"><span class="hint">${Math.round((sel.l.width||1)*100)}%</span><button class="btn" data-act="xReset">Reset</button>`:`<span class="hint">Line width works on lines</span>`; }
  return `<span class="hint">Drag to move</span>`;
}
export function renderCtx(){
  let h=''; const sel=getSel();
  if(G.tool==='paint'&&!G.drawing){ ctxEl.innerHTML=`<span class="clab">Color</span><div class="swatches">${PAINT.map(c=>`<button class="sw ${c===G.paintColor?'on':''}" data-act="paintColor" data-v="${c}" style="background:${c}" aria-label="${cname(c)}"></button>`).join('')}<label class="sw csw ${PAINT.includes(G.paintColor)||G.paintColor==='reset'?'':'on'}" style="width:28px;height:28px"><input type="color" id="paintPick" value="${G.paintColor==='reset'?'#dc2626':G.paintColor}"></label><button class="chip ${G.paintColor==='reset'?'on':''}" data-act="paintColor" data-v="reset" title="Back to the normal color">↺ Normal</button></div><span class="hint">Tap any line, player, or object to paint it</span>`; const pp=$('#paintPick'); pp.addEventListener('input',()=>{ G.paintColor=pp.value; }); pp.addEventListener('change',()=>renderCtx()); return; }
  if(G.tool==='xform'&&!G.drawing){ ctxEl.innerHTML=`<span class="clab">Transform</span>`+segH(XMODES,G.xMode,'xMode')+xSlider(sel); bindXSlider(); return; }
  if(sel&&sel.kind==='multi'){ const n=sel.objs.length+sel.lines.length; ctxEl.innerHTML=`<span class="clab">${n} selected</span><span class="hint">Drag any of them to move the group</span><button class="btn danger" data-act="del">🗑 Delete ${n}</button><button class="btn" data-act="clearSel">Clear selection</button>`; return; }
  if(G.drawing) h=`<span class="clab">${KIND[G.drawing.kind].label}</span><span class="hint">Tap to add points</span><button class="btn pri" data-act="finish" ${G.drawing.points.length<2?'disabled':''}>✓ Finish line</button><button class="btn" data-act="cancelDraw">✕ Cancel</button>`;
  else if(sel&&sel.kind==='obj'){ const o=sel.o; h=`<span class="clab">${OBJ_NAMES[o.type]}</span>`;
    if(o.type==='player'){ h+=segH(ROLES.map(r=>[r,r]),o.role,'role')+teamH(o.team)+`<div class="stepper"><button data-act="numDec" aria-label="Lower number">−</button><span>#${o.num||'–'}</span><button data-act="numInc" aria-label="Higher number">+</button></div>`;
      const ros=(G.settings.roster||{})[o.team]||[]; h+=`<select class="csel" data-act="rid" title="Name from the roster"><option value="">${ros.length?'Name: none':'Name: add a roster in Settings → Teams'}</option>${ros.map(r=>`<option value="${r.id}"${o.rid===r.id?' selected':''}>${r.num?'#'+esc(r.num)+' ':''}${esc(r.name)}</option>`).join('')}</select>`; }
    if(o.type==='resurfacer') h+=segH(RES_STYLES,o.style||'classic','resStyle');
    if(o.type==='number') h+=segH([...Array(10)].map((_,i)=>[String(i),String(i)]),String(o.n??0),'numDigit');
    if(o.type!=='text') h+=objColorsH(o);
    if(o.type==='text') h+=`<input class="csel" id="ctxText" style="max-width:220px;font-size:16px" maxlength="60" value="${esc(o.text||'')}" placeholder="Type text"><div class="stepper"><button data-act="tSize" data-v="-0.5">−</button><span>Size</span><button data-act="tSize" data-v="0.5">+</button></div><div class="swatches">${PAINT.map(c=>`<button class="sw ${c===(o.color||'#111827')?'on':''}" data-act="tColor" data-v="${c}" style="background:${c}" aria-label="${cname(c)}"></button>`).join('')}</div>`;
    if(o.type==='net') h+=segH(NET_DIRS.map(d=>[d[0],netIcon(d[2]),'Opening faces '+d[0]]),netDirOf(o),'netDir')+`<button class="chip ${o.scale&&o.scale<.8?'on':''}" data-act="netMini" title="Mini net" style="display:flex;align-items:center;gap:4px">${netIcon(0,true)}Mini</button>`;
    if(o.type==='resurfacer') h+=`<button class="btn" data-act="rotL">⟲ Rotate</button><button class="btn" data-act="rotR">⟳ Rotate</button>`;
    h+=`<button class="btn" data-act="copy">Copy</button><button class="btn" data-act="dup">Duplicate</button><button class="btn danger" data-act="del">Delete</button>`; }
  else if(sel&&sel.kind==='line'){ const l=sel.l;
    h=`<span class="clab">Line</span>`+segH(LINE_KINDS.map(k=>[k,lineIcon(k,k===l.kind?'#fff':'#334155'),KIND[k].label]),l.kind,'kind')+colorsH(l.color)+stepH(l.step)+stopH(endOf(l))+actorH(l)+timingH(l)+`<button class="btn" data-act="copy">Copy</button><button class="btn" data-act="dup">Duplicate</button><button class="btn danger" data-act="del">Delete</button>`; }
  else if(G.tool==='resurfacer') h=`<span class="clab">Resurfacer</span>`+segH(RES_STYLES,G.resStyle,'resStyle')+`<span class="hint">Tap to place · draw a Skate line from it to drive it</span>`;
  else if(G.tool==='player') h=`<span class="clab">New player</span>`+segH(ROLES.map(r=>[r,r]),G.playerRole,'role')+teamH(G.team)+`<span class="hint">Tap the rink to place</span>`;
  else if(isLineTool(G.tool)) h=`<span class="clab">${KIND[G.tool].label}</span>`+colorsH(G.lineColor)+stepH(G.curStep)+stopH(G.stopEnd)+`<span class="hint">Drag to draw, or tap points then Finish</span>`;
  else if(G.tool==='gear') h=`<span class="clab">Gear</span>`+segH(GEAR.map(([v,t])=>[v,`<svg viewBox="-3.4 -3.4 6.8 6.8" style="width:22px;height:22px">${objMarkup({type:v},0,0,{k:1,noId:1,noTheme:1})}</svg>${t}`]),G.gearKind,'gearKind')+`<span class="hint">Tap the rink to place · turn it with Transform</span>`;
  else if(sel===null&&G.tool==='puck') h=`<span class="clab">Puck</span>`+segH([['puck','● Single puck'],['pucks','⁘ Pucks']],G.puckKind,'puckKind')+`<span class="hint">Tap the rink to place</span>`;
  else if(G.tool==='net') h=`<span class="clab">Net</span>`+segH([['auto','<svg viewBox="-6 -4.2 12 8.4" style="width:38px;height:26px"><g transform="translate(-1 0)">'+netInner()+'</g><g transform="translate(1 0) rotate(180)">'+netInner()+'</g></svg>','Auto: faces center ice'],...NET_DIRS.map(d=>[d[0],netIcon(d[2]),'Opening faces '+d[0]])],G.netDir,'netDir')+`<button class="chip ${G.netMini?'on':''}" data-act="netMini" title="Mini net" style="display:flex;align-items:center;gap:4px">${netIcon(0,true)}Mini</button>`;
  else if(G.tool==='number') h=`<span class="clab">Number</span>`+segH([...Array(10)].map((_,i)=>[String(i),String(i)]),String(G.numDigit),'numDigit')+`<span class="hint">Tap the rink to place · goes up by 1 each time</span>`;
  else if(G.tool==='paste') h=`<span class="clab">Paste</span><span class="hint">Tap the rink to paste ${G.clip?esc(G.clip.label):''} · tap again for more · Select when done</span>`;
  else if(G.tool==='text') h=`<span class="clab">Text</span><span class="hint">Tap the rink to add text</span>`;
  else if(G.tool==='select') h=`<span class="hint">Tap an item to edit it · drag to move it · drag a line's dots to reshape it</span>`;
  else h=`<span class="clab">${OBJ_NAMES[G.tool]}</span><span class="hint">Tap the rink to place · drag to move</span>`;
  ctxEl.innerHTML=h;
  const op=$('#oPick'); if(op){ let pushed=false; op.addEventListener('input',()=>{ const s2=getSel(); if(s2&&s2.o){ if(!pushed){ pushUndo(); pushed=true; } s2.o.color=op.value; touch(); save(); renderObjects(); } }); }
  const ti=$('#ctxText'); if(ti){ let pushed=false; ti.addEventListener('focus',()=>{ if(!pushed){ pushUndo(); pushed=true; } }); ti.addEventListener('input',()=>{ const s2=getSel(); if(s2&&s2.o){ s2.o.text=ti.value; touch(); save(); renderObjects(); } }); }
}
export function objColorsH(o){ return `<div class="swatches">${PAINT.map(c=>`<button class="sw ${o.color===c?'on':''}" data-act="oColor" data-v="${c}" style="background:${c}" aria-label="${cname(c)}"></button>`).join('')}<label class="sw csw" title="Any color" style="width:28px;height:28px"><input type="color" id="oPick" value="${o.color||'#1d4ed8'}"></label><button class="chip" data-act="oColor" data-v="" title="Back to the normal color">↺</button></div>`; }
export function bindXSlider(){ ctxEl.querySelectorAll('.xr').forEach(r=>{ let pushed=false;
  r.addEventListener('input',()=>{ const sel=getSel(); if(!sel) return; if(!pushed){ pushUndo(); pushed=true; } const v=+r.value;
    if(r.dataset.x==='rot'&&sel.o) sel.o.rot=v; if(r.dataset.x==='scale'&&sel.o) sel.o.scale=v/100; if(r.dataset.x==='width'&&sel.l) sel.l.width=v/100;
    r.nextElementSibling.textContent=r.dataset.x==='rot'?v+'°':v+'%'; touch(); save(); renderLines(); renderObjects(); renderUI(); }); }); }
export function renderHeader(){
  $('#drillSel').innerHTML=G.plan.drills.map((d,i)=>`<option value="${d.id}"${d===G.drill?' selected':''}>${i+1}. ${esc(d.name||'Drill')}</option>`).join('');
  $('#title').textContent='🏒 '+(G.plan.name||'Hockey Plans');
  const base=G.drill.view.replace(/L$/,''); document.querySelectorAll('#viewSeg button[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===base));
  const be=$('#btnEnd'); be.hidden=base==='full'; be.textContent=isLeftView(G.drill.view)?'◀︎ L':'R ▶︎'; be.setAttribute('aria-label','Showing the '+(isLeftView(G.drill.view)?'left':'right')+' end. Switch ends.');
}
export function renderPlanList(){
  $('#planList').innerHTML=[...G.db.plans].sort((a,b)=>(b.updated||0)-(a.updated||0)).map(p=>`<div class="pitem ${p===G.plan?'on':''}" role="button" tabindex="0" aria-current="${p===G.plan}" data-act="openPlan" data-id="${p.id}"><b>${esc(p.name||'Untitled')}</b><small>${esc(fmtDate(p.date))} · ${p.drills.length} drill${p.drills.length===1?'':'s'} · ${sumMin(p)} min${p.ranAt?' · ✓ run':''}</small></div>`).join('');
}
export function renderDrillList(){
  $('#drillList').innerHTML=G.plan.drills.map((d,i)=>`<div class="ditem ${d===G.drill?'on':''}" role="button" tabindex="0" aria-current="${d===G.drill}" data-act="openDrill" data-id="${d.id}"><span class="dn">${i+1}.</span>${G.plan.startTime?`<span class="dc">${drillClock(G.plan,i)}</span>`:''}<span class="dt">${esc(d.name||'Drill')}</span><span class="dm">${+d.minutes||0} min</span><span class="edit-only darr"><button data-act="drillUp" data-id="${d.id}" aria-label="Move up">▲</button><button data-act="drillDown" data-id="${d.id}" aria-label="Move down">▼</button></span></div>`).join('');
  $('#totalMin').textContent='· '+sumMin(G.plan)+' min total'+(G.plan.startTime?' · ends '+clockAt(G.plan.startTime,sumMin(G.plan)):'');
}
export function renderCaptions(){ const box=$('#capBox'); if(!box) return; const n=G.drill.lines.length?maxStep():0;
  if(!n){ box.innerHTML=''; return; } const caps=G.drill.captions||{};
  if(box.dataset.k===G.drill.id+':'+n+':'+canEdit()&&box.contains(document.activeElement)) return; box.dataset.k=G.drill.id+':'+n+':'+canEdit();
  box.innerHTML=`<div class="fld" style="margin-bottom:2px">Step captions <span class="note">(shown while the drill plays, and on snapshots and video)</span></div>`+[...Array(n)].map((_,i)=>`<label class="capr"><span>${i+1}</span><input data-cap="${i+1}" maxlength="140" placeholder="Step ${i+1}: what to watch for" value="${esc(caps[i+1]||'')}"${canEdit()?'':' disabled'}></label>`).join(''); }
export function renderStations(){ const box=$('#stnBox'); if(!box) return; const st=G.drill.stations, dis=canEdit()?'':' disabled';
  const k=G.drill.id+':'+st.n+':'+canEdit(); if(box.dataset.k===k&&box.contains(document.activeElement)) return; box.dataset.k=k;
  box.innerHTML=`<div class="fld" style="margin-bottom:4px">Stations <span class="note">(split the ice and rotate groups)</span></div><div class="cseg" style="display:inline-flex">${[[0,'None'],[2,'2'],[3,'3'],[4,'4']].map(([v,l])=>`<button class="${st.n===v?'on':''}" data-act="stnN" data-v="${v}"${dis}>${l}</button>`).join('')}</div>`+
   (st.n?`<label class="fld">Rotate every (minutes)<input id="stnEvery" type="number" min="1" max="60" inputmode="numeric" value="${st.every}"${dis}></label>`+[...Array(st.n)].map((_,i)=>`<label class="capr"><span>${i+1}</span><input data-stn="${i}" maxlength="30" placeholder="Station ${i+1}" value="${esc(st.names[i]||'')}"${dis}></label>`).join(''):''); }
export function renderDrawer(){ renderCaptions(); renderStations();
  renderPlanList(); renderDrillList();
  const setV=(id,v)=>{ const el=$(id); if(document.activeElement!==el) el.value=v; el.disabled=!canEdit(); };
  setV('#pName',G.plan.name); setV('#pDate',G.plan.date||''); setV('#dName',G.drill.name); setV('#dMin',G.drill.minutes); setV('#dNotes',G.drill.notes);
  $('#dNets').checked=G.drill.nets!==false; $('#dNets').disabled=!canEdit(); $('#pStart').value=G.plan.startTime||''; $('#pStart').disabled=!canEdit();
}
export function renderCapView(){ const el=$('#capView'); if(!el) return; const c=G.A&&G.drill.captions&&G.drill.captions[G.A.si+1]; el.hidden=!c; if(c) el.textContent=(G.A.steps.length>1?`Step ${G.A.si+1}: `:'')+c; }
export function renderAnimBar(){ renderCapView();
  const be=$('#btnErase'); if(be) be.style.display=(G.drill.lines.length||G.drill.objects.length)?'':'none';
  const n=G.A?G.A.steps.length:maxStep();
  $('#stepLbl').textContent=G.A?`Step ${G.A.si+1} of ${n}`:(G.drill.lines.length?`${n} step${n>1?'s':''}`:'No lines yet');
  $('#btnPlay').textContent=(G.A&&G.A.playing&&!G.A.once)?'⏸ Pause':'▶︎ Play';
  $('#btnLoop').classList.toggle('on',G.loop);
}
export function boardLabel(){ const pl=G.drill.objects.filter(o=>o.type==='player').length; board.setAttribute('aria-label',`Rink: ${G.drill.name||'drill'}, ${pl} player${pl===1?'':'s'}, ${G.drill.lines.length} line${G.drill.lines.length===1?'':'s'}, ${maxStep()} step${maxStep()>1?'s':''}`); }
export function refresh(){ boardLabel(); renderCaptions(); renderLines(); renderObjects(); renderUI(); renderTools(); renderCtx(); renderAnimBar(); }
export function renderAll(){ document.body.classList.toggle('locked',!canEdit()); document.body.classList.toggle('running',!!G.run); renderRunBar(); applyView(); renderRink(); renderHeader(); renderDrawer(); refresh(); }
