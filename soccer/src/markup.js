// SVG markup for the field, players, gear and lines.
import { G } from './g.js';
import { CY, FIELDS, FL, FONT, FW, GOAL, MU, ORDER, VIEWS, isGoal } from './constants.js';
import { at, lineGeom } from './geometry.js';
import { firstName, innerLabel, maxStep, playerLabel, rosterOf, teamColor } from './state.js';
import { R1, esc, textOn } from './util.js';

/* ================= drawing markup ================= */
export function goalInner(t){ const g=GOAL[t]||GOAL.net, h=g.h, d=g.d; let m='';
  for(let i=1;i<3;i++) m+=`M${R1(-d*i/3)} ${-h}V${h}`;
  for(let y=-h+2;y<h;y+=2) m+=`M0 ${R1(y)}H${-d}`;
  return `<path d="M0 ${-h}H${-d}V${h}H0" fill="#fff" fill-opacity=".45" stroke="#64748b" stroke-width=".3"/><path d="${m}" stroke="#94a3b8" stroke-width=".1"/><line x1="0" y1="${-h}" x2="0" y2="${h}" stroke="#334155" stroke-width="1.05"/><line x1="0" y1="${-h}" x2="0" y2="${h}" stroke="#fff" stroke-width=".65"/><circle cy="${-h}" r=".55" fill="#fff" stroke="#334155" stroke-width=".18"/><circle cy="${h}" r=".55" fill="#fff" stroke="#334155" stroke-width=".18"/>`; }
export function netInner(){ return goalInner('net'); }
// Field styles (Settings → Field). Each has a name for menus and an outside colour (bg).
export const FIELD_STYLES=Object.fromEntries(Object.entries(FIELDS).map(([k,v])=>[k,{...v,name:v.label,arena:true}]));
G.themeOverride=null;
export const TH=()=>FIELD_STYLES[G.themeOverride||G.settings.field]||FIELD_STYLES.stripes;
export const inkFix=c=>c;
export function ballMarkup(x,y,r){ let p=''; for(let i=0;i<5;i++){ const a=-Math.PI/2+i*2*Math.PI/5; p+=(i?'L':'M')+R1(x+Math.cos(a)*r*.42)+' '+R1(y+Math.sin(a)*r*.42); } return `<circle cx="${R1(x)}" cy="${R1(y)}" r="${R1(r)}" fill="#fff" stroke="#111" stroke-width="${R1(r*.16)}"/><path d="${p}Z" fill="#111"/>`; }
export function centerInner(type,sfx){
  const c=G.settings.center||{}, c1=c.c1||teamColor('A'), c2=c.c2||'#0f172a', fg=textOn(c1);
  if(type==='crest'){ const name=esc((c.text||G.settings.teams.A.name||'TEAM').toUpperCase().slice(0,18)); const fs=name.length>13?1.55:name.length>9?1.85:2.2;
    return `<circle r="11" fill="#fff" stroke="${c2}" stroke-width=".9"/><circle r="9.3" fill="${c1}"/><path id="ca${sfx}" d="M-7.1 0A7.1 7.1 0 0 1 7.1 0" fill="none"/><text font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="${fs}" fill="${fg}" letter-spacing=".2"><textPath href="#ca${sfx}" startOffset="50%" text-anchor="middle">${name}</textPath></text>${ballMarkup(0,3.4,3.1)}`; }
  if(type==='shield'){ const ini=esc((c.initials||(G.settings.teams.A.name||'T').split(/\s+/).map(w=>w[0]).join('')).toUpperCase().slice(0,3)); const fs=ini.length>2?5:ini.length>1?6.6:8;
    return `<path d="M0 -10.5L8.5 -7V1Q8.5 7.5 0 11Q-8.5 7.5 -8.5 1V-7Z" fill="${c2}" stroke="#fff" stroke-width=".7"/><path d="M0 -8.8L6.9 -6V1Q6.9 6.2 0 9.2Q-6.9 6.2 -6.9 1V-6Z" fill="${c1}"/><text y="${R1(fs*0.36)}" font-family="Helvetica,Arial,sans-serif" font-weight="900" font-size="${fs}" fill="${fg}" text-anchor="middle">${ini}</text>`; }
  if(type==='image'&&c.image) return `<image href="${c.image}" x="-11.5" y="-11.5" width="23" height="23" preserveAspectRatio="xMidYMid meet"/>`;
  return '';
}
export function centerMark(sfx,r){
  const c=G.settings.center||{}; if(!c.type||c.type==='none') return '';
  const g=centerInner(c.type,sfx); if(!g) return '';
  return `<g transform="translate(100 ${R1(CY)})${r?` rotate(${-r})`:''} scale(1.35)" opacity=".92">${g}</g>`;
}
export function rinkMarkup(sfx,nets,r=0){
  const F=TH(), LC=F.ln;
  const m=v=>R1(v*MU), w=.3, ln=`fill="none" stroke="${LC}" stroke-width="${w}"`;
  let s=`<rect x="-10" y="-10" width="${FL+20}" height="${R1(FW+20)}" fill="${F.bg}"/>`;
  if(F.st){ const n=F.st.n, c=F.st.c;
    if(F.st.dir==='v') for(let i=0;i<n;i+=2) s+=`<rect x="${R1(i*FL/n)}" y="-10" width="${R1(FL/n)}" height="${R1(FW+20)}" fill="${c}"/>`;
    else if(F.st.dir==='h') for(let i=0;i<n;i+=2) s+=`<rect x="-10" y="${R1(i*FW/n)}" width="${FL+20}" height="${R1(FW/n)}" fill="${c}"/>`;
    else { const rr=8; for(let i=0;i<n;i++) for(let j=0;j<rr;j++) if((i+j)%2) s+=`<rect x="${R1(i*FL/n)}" y="${R1(j*FW/rr)}" width="${R1(FL/n)}" height="${R1(FW/rr)}" fill="${c}"/>`; } }
  s+=`<rect x="0" y="0" width="${FL}" height="${R1(FW)}" ${ln}/><line x1="100" y1="0" x2="100" y2="${R1(FW)}" stroke="${LC}" stroke-width="${w}"/>`;
  s+=`<circle cx="100" cy="${R1(CY)}" r="${m(9.15)}" ${ln}/><circle cx="100" cy="${R1(CY)}" r=".6" fill="${LC}"/>`;
  const pd=m(16.5), ph=m(20.16), gd=m(5.5), gh=m(9.16), sp=m(11), ar=m(9.15), ay=R1(Math.sqrt(ar*ar-(pd-sp)*(pd-sp))), c=m(1);
  let half=`<rect x="0" y="${R1(CY-ph)}" width="${pd}" height="${R1(2*ph)}" ${ln}/><rect x="0" y="${R1(CY-gh)}" width="${gd}" height="${R1(2*gh)}" ${ln}/>`;
  half+=`<circle cx="${sp}" cy="${R1(CY)}" r=".6" fill="${LC}"/><path d="M${pd} ${R1(CY-ay)}A${ar} ${ar} 0 0 1 ${pd} ${R1(CY+ay)}" ${ln}/>`;
  half+=`<path d="M${c} 0A${c} ${c} 0 0 1 0 ${c}M0 ${R1(FW-c)}A${c} ${c} 0 0 1 ${c} ${R1(FW)}" ${ln}/>`;
  s+=half+`<g transform="translate(${FL} 0) scale(-1 1)">${half}</g>`;
  s+=centerMark(sfx,r);
  if(nets) s+=`<g transform="translate(0 ${R1(CY)})">${goalInner('net')}</g><g transform="translate(${FL} ${R1(CY)}) rotate(180)">${goalInner('net')}</g>`;
  return s;
}
const H2=R1(FW/2);
export const STN_REGIONS={2:[[0,0,100,FW],[100,0,100,FW]],3:[[0,0,66.67,FW],[66.67,0,66.66,FW],[133.33,0,66.67,FW]],4:[[0,0,100,H2],[100,0,100,H2],[0,H2,100,H2],[100,H2,100,H2]]};
export const stnName=(d,i)=>(d.stations&&d.stations.names[i])||'Station '+(i+1);
export function stationMarkup(d,r=0){ const st=d.stations; if(!st||!st.n) return ''; const R=STN_REGIONS[st.n]; let s='<g>';
  const lines=st.n===2?[[100,0,100,FW]]:st.n===3?[[66.67,0,66.67,FW],[133.33,0,133.33,FW]]:[[100,0,100,FW],[0,H2,200,H2]];
  for(const [x1,y1,x2,y2] of lines) s+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#7c3aed" stroke-width=".9" stroke-dasharray="3 2" opacity=".85"/>`;
  R.forEach(([x,y,w,h],i)=>{ const t=`${i+1} · ${stnName(d,i)}`, fw=Math.min(w-8,t.length*1.75+3), cx=x+w/2, cy=y+(y===0?9:h-9);
    s+=`<g transform="translate(${R1(cx)} ${R1(cy)})${r?` rotate(${-r})`:''}"><rect x="${R1(-fw/2)}" y="-2.4" width="${R1(fw)}" height="4.8" rx="2.4" fill="#7c3aed" opacity=".92"/><text font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" font-size="2.8" fill="#fff" text-anchor="middle" dy="1">${esc(t.length>34?t.slice(0,33)+'…':t)}</text></g>`; });
  return s+'</g>'; }
export function getView(v){ return {...(VIEWS[v]||VIEWS.full)}; }
export function lineMarkup(l,o={}){
  if(!l.points||l.points.length<2) return '';
  const S=lineGeom(l.points); if(S.len<0.3) return '';
  const k=G.settings.size, w=o.w||0.5*k*(l.width||1), c=o.w?(l.color||'#111827'):inkFix(l.color||'#111827');
  const ah=w*5.2, aw=w*2.4;
  const end=S.pts[S.pts.length-1], pb=at(S,Math.max(0,S.len-Math.max(1,ah)));
  let ux=end.x-pb.x, uy=end.y-pb.y; const ul=Math.hypot(ux,uy)||1; ux/=ul; uy/=ul;
  const nx=-uy, ny=ux;
  const bodyEnd=l.stop?S.len:Math.max(0,S.len-ah*0.8);
  const amp=w*1.7+0.3;
  const P=a=>'M'+a.map(q=>R1(q.x)+' '+R1(q.y)).join('L');
  const off=(fn,step)=>{ const a=[]; for(let d=0;d<bodyEnd;d+=step){ const p=at(S,d), f=fn(d); a.push({x:p.x-p.ty*f,y:p.y+p.tx*f}); } const p=at(S,bodyEnd), f=fn(bodyEnd); a.push({x:p.x-p.ty*f,y:p.y+p.tx*f}); return a; };
  const st=(sw,cap)=>`fill="none" stroke="${c}" stroke-width="${R1(sw)}" stroke-linecap="${cap||'round'}" stroke-linejoin="round"`;
  let b='';
  if(o.sel) b+=`<path d="${P(S.pts)}" fill="none" stroke="#fbbf24" stroke-opacity=".55" stroke-width="${R1(w+2.2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // Soccer diagrams: dashed for a run without the ball, solid for a pass.
  if(l.kind==='skate') b+=`<path d="${P(off(()=>0,0.5))}" ${st(w,'butt')} stroke-dasharray="${R1(w*3.2)} ${R1(w*2.6)}"/>`;
  else if(l.kind==='back'){ const half=(w*3.6+0.8)/2, a=[]; let k2=0; for(let d=0;d<bodyEnd;d+=half,k2++){ const p=at(S,d), f=k2===0?0:(k2%2?amp:-amp); a.push({x:p.x-p.ty*f,y:p.y+p.tx*f}); } const pe=at(S,bodyEnd); a.push({x:pe.x,y:pe.y}); b+=`<path d="${P(a)}" ${st(w)}/>`; }
  else if(l.kind==='carry'){ const per=w*5+1.2; b+=`<path d="${P(off(d=>amp*Math.sin(2*Math.PI*d/per)*Math.max(0,Math.min(1,d/1.2,(bodyEnd-d)/1.2)),0.2))}" ${st(w)}/>`; }
  else if(l.kind==='shot'){ const g=w*0.95; b+=`<path d="${P(off(()=>g,0.5))}" ${st(w*0.75)}/><path d="${P(off(()=>-g,0.5))}" ${st(w*0.75)}/>`; }
  else b+=`<path d="${P(off(()=>0,0.5))}" ${st(w)}/>`;
  if(l.end==='screen'){ const h=aw*2.2; b+=`<path d="M${R1(end.x+nx*h)} ${R1(end.y+ny*h)}L${R1(end.x-nx*h)} ${R1(end.y-ny*h)}" ${st(w*2.2,'butt')}/>`; }
  else if(l.stop){ for(const dd of [0,w*1.8]){ const qx=end.x-ux*dd, qy=end.y-uy*dd, h=aw*1.4; b+=`<path d="M${R1(qx+nx*h)} ${R1(qy+ny*h)}L${R1(qx-nx*h)} ${R1(qy-ny*h)}" ${st(w)}/>`; } }
  else { if(l.end==='pivot'){ const r=aw*1.5, cx=end.x-ux*(ah+r)+nx*r, cy=end.y-uy*(ah+r)+ny*r; b+=`<circle cx="${R1(cx)}" cy="${R1(cy)}" r="${R1(r)}" fill="none" stroke="${c}" stroke-width="${R1(w)}"/>`; }
    const bw=l.kind==='shot'?aw*1.35:aw, bx=end.x-ux*ah, by=end.y-uy*ah; b+=`<path d="M${R1(end.x)} ${R1(end.y)}L${R1(bx+nx*bw)} ${R1(by+ny*bw)}L${R1(bx-nx*bw)} ${R1(by-ny*bw)}Z" fill="${c}"/>`; }
  if(o.showSteps){ const p=at(S,Math.min(2.5,S.len*0.35)), bx=p.x-p.ty*2.6*k, by=p.y+p.tx*2.6*k, cr=o.rot?` transform="rotate(${-o.rot})"`:'';
    b+=`<g transform="translate(${R1(bx)} ${R1(by)})"><circle r="${R1(1.4*k)}" fill="${TH().dark?TH().ice:'#fff'}" stroke="${c}" stroke-width="${R1(w*.6)}"/><text${cr} ${FONT} font-size="${R1(1.75*k)}" fill="${c}">${l.step}</text></g>`; }
  if(o.hit) b+=`<path d="${P(S.pts)}" fill="none" stroke="#000" stroke-opacity="0" stroke-width="4.5"/>`;
  return `<g${o.hit?` data-lid="${l.id}"`:''}${o.op!==undefined&&o.op<1?` opacity="${o.op}"`:''}>${b}</g>`;
}
export function objMarkup(o,x,y,opt={}){
  const k=opt.k||G.settings.size, cr=opt.rot?` transform="rotate(${-opt.rot})"`:'';
  const ring=r=>opt.sel?`<circle r="${R1(r)}" fill="none" stroke="#f59e0b" stroke-width="${R1(.5*k)}" stroke-dasharray="${R1(1.2*k)} ${R1(.7*k)}"/>`:'';
  const id=opt.noId?'':` data-oid="${o.id}"`;
  if(isGoal(o.type)){ const g=GOAL[o.type];
    let s=goalInner(o.type)+`<rect x="${R1(-g.d-.6)}" y="${R1(-g.h-.7)}" width="${R1(g.d+1.4)}" height="${R1(2*g.h+1.4)}" fill="#000" fill-opacity="0"/>`;
    if(opt.sel) s+=`<rect x="${R1(-g.d-1.1)}" y="${R1(-g.h-1.2)}" width="${R1(g.d+2.4)}" height="${R1(2*g.h+2.4)}" rx="1" fill="none" stroke="#f59e0b" stroke-width=".45" stroke-dasharray="1.2 .7"/>`;
    return `<g${id} transform="translate(${R1(x)} ${R1(y)}) rotate(${o.rot||0})">${s}</g>`;
  }
  let s='', rr=3*k;
  if(o.type==='player'){ const c=o.color||teamColor(o.team), lab=innerLabel(o), rs=rosterOf(o), nm=rs&&rs.name&&(G.settings.labelMode==='name'||G.settings.labelMode==='jerseyName')?firstName(rs.name):'';
    s=`<circle r="${R1(rr)}" fill="${c}" stroke="#fff" stroke-width="${R1(.45*k)}"/><circle r="${R1(rr+.3*k)}" fill="none" stroke="#0f172a" stroke-opacity=".5" stroke-width="${R1(.2*k)}"/><text${cr} ${FONT} font-size="${R1((lab.length>3?1.65:lab.length>2?2.05:2.6)*k)}" fill="${textOn(c)}">${esc(lab)}</text>`+ring(rr+1.2*k)+(nm?`<g${cr}><text y="${R1(rr+2.4*k)}" font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" text-anchor="middle" font-size="${R1(2*k)}" fill="#0f172a" stroke="#fff" stroke-width="${R1(.55*k)}" paint-order="stroke" stroke-linejoin="round">${esc(nm)}</text></g>`:''); }
  else if(o.type==='coach'){ const lab=playerLabel(o);
    s=`<rect x="${R1(-rr)}" y="${R1(-rr)}" width="${R1(2*rr)}" height="${R1(2*rr)}" rx="${R1(.9*k)}" fill="${o.color||'#334155'}" stroke="#fff" stroke-width="${R1(.45*k)}"/><text${cr} ${FONT} font-size="${R1((lab.length>2?1.8:2.1)*k)}" fill="${textOn(o.color||'#334155')}">${esc(lab)}</text>`+ring(rr*1.42+.8*k); }
  else if(o.type==='puck'){ rr=1.25*k; s=ballMarkup(0,0,rr)+ring(rr+1.1*k); }
  else if(o.type==='pucks'){ rr=3*k; s=`<circle r="${R1(rr)}" fill="#000" fill-opacity="0"/>`; for(const [a,b] of [[0,0],[1.8,.5],[-1.7,.7],[.5,1.9],[-.7,-1.8],[1.4,-1.4],[-1.8,-1]]) s+=ballMarkup(a*k,b*k,.85*k); s+=ring(rr+1*k); }
  else if(o.type==='disc'){ rr=1.4*k; const c=o.color||'#facc15'; s=`<circle r="${R1(rr)}" fill="${c}" stroke="#0f172a" stroke-opacity=".45" stroke-width="${R1(.2*k)}"/><circle r="${R1(.45*k)}" fill="#fff" fill-opacity=".55" stroke="#0f172a" stroke-opacity=".35" stroke-width="${R1(.12*k)}"/>`+ring(rr+1*k); }
  else if(o.type==='pole'){ rr=1.2*k; s=`<circle r="${R1(rr)}" fill="#fff" stroke="#334155" stroke-width="${R1(.25*k)}"/><circle r="${R1(.6*k)}" fill="${o.color||'#ef4444'}"/>`+ring(rr+1*k); }
  else if(o.type==='cone'){ rr=2*k; s=`<g${cr}><path d="M0 ${R1(-2*k)}L${R1(1.7*k)} ${R1(1.6*k)}L${R1(-1.7*k)} ${R1(1.6*k)}Z" fill="${o.color||'#f97316'}" stroke="#0f172a" stroke-opacity=".45" stroke-width="${R1(.22*k)}" stroke-linejoin="round"/><path d="M${R1(-.85*k)} ${R1(-.1*k)}H${R1(.85*k)}" stroke="#fff" stroke-width="${R1(.45*k)}"/></g>`+ring(rr+1*k); }
  else if(o.type==='hurdle'){ rr=3.4*k; const c=o.color||'#f97316'; s=`<rect x="${R1(-3*k)}" y="${R1(-1.2*k)}" width="${R1(6*k)}" height="${R1(2.4*k)}" fill="#000" fill-opacity="0"/><path d="M${R1(-2.8*k)} ${R1(-1*k)}V${R1(1*k)}M${R1(2.8*k)} ${R1(-1*k)}V${R1(1*k)}" stroke="#334155" stroke-width="${R1(.45*k)}" stroke-linecap="round"/><path d="M${R1(-2.8*k)} 0H${R1(2.8*k)}" stroke="${c}" stroke-width="${R1(.7*k)}" stroke-linecap="round"/>`+ring(rr); }
  else if(o.type==='ladder'){ rr=6.6*k; const c=o.color||'#facc15'; let r=''; for(let i=-2;i<=3;i++) r+=`M${R1((i*2.4-1.2)*k)} ${R1(-1.3*k)}V${R1(1.3*k)}`; s=`<rect x="${R1(-6*k)}" y="${R1(-1.3*k)}" width="${R1(12*k)}" height="${R1(2.6*k)}" fill="#000" fill-opacity="0"/><path d="M${R1(-6*k)} ${R1(-1.3*k)}H${R1(6*k)}M${R1(-6*k)} ${R1(1.3*k)}H${R1(6*k)}" stroke="#334155" stroke-width="${R1(.25*k)}"/><path d="${r}" stroke="${c}" stroke-width="${R1(.45*k)}"/>`+ring(rr); }
  else if(o.type==='mannequin'){ rr=2.6*k; const c=o.color||'#1d4ed8'; s=`<g${cr}><circle cy="${R1(-1.4*k)}" r="${R1(.8*k)}" fill="${c}" stroke="#0f172a" stroke-opacity=".5" stroke-width="${R1(.15*k)}"/><path d="M${R1(-1.5*k)} ${R1(1.8*k)}L${R1(-1*k)} ${R1(-.5*k)}H${R1(1*k)}L${R1(1.5*k)} ${R1(1.8*k)}Z" fill="${c}" stroke="#0f172a" stroke-opacity=".5" stroke-width="${R1(.15*k)}" stroke-linejoin="round"/></g>`+ring(rr); }
  else if(o.type==='number'){ rr=2.3*k; const c=o.color||'#0f172a'; s=`<circle r="${R1(rr)}" fill="${c}" stroke="#fff" stroke-width="${R1(.4*k)}"/><text${cr} ${FONT} font-size="${R1(2.9*k)}" fill="${textOn(c)}">${o.n??1}</text>`+ring(rr+1*k); }
  else if(o.type==='text'){ const fs=o.size||3, t=o.text||'Text', tw=Math.max(2,t.length*fs*.56);
    s=`<rect x="${R1(-tw/2-.7)}" y="${R1(-fs*.75)}" width="${R1(tw+1.4)}" height="${R1(fs*1.5)}" fill="#000" fill-opacity="0"/>`+(opt.sel?`<rect x="${R1(-tw/2-1)}" y="${R1(-fs*.85)}" width="${R1(tw+2)}" height="${R1(fs*1.7)}" rx=".6" fill="none" stroke="#f59e0b" stroke-width=".4" stroke-dasharray="1.2 .7"/>`:'')+`<text${cr} font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" text-anchor="middle" dy=".35em" font-size="${R1(fs)}" fill="${inkFix(o.color||'#111827')}">${esc(t)}</text>`; }
  const xf=(o.rot?` rotate(${R1(o.rot)})`:'')+(o.scale&&o.scale!==1?` scale(${R1(o.scale)})`:'');
  return `<g${id} transform="translate(${R1(x)} ${R1(y)})${xf}">${s}</g>`;
}
export function ghostMarkup(g){ const k=G.settings.size; return g.puck?`<g opacity=".85">${ballMarkup(g.x,g.y,1.25*k)}</g>`:`<circle cx="${R1(g.x)}" cy="${R1(g.y)}" r="${R1(2.4*k)}" fill="none" stroke="#475569" stroke-width=".4" stroke-dasharray="1 .7"/>`; }
export function drillSVG(d,sfx,px,styleKey,fr){
  const saveD=G.drill, saveT=G.themeOverride; G.drill=d; if(styleKey) G.themeOverride=styleKey; const b=getView(d.view);
  const show=G.settings.showSteps&&maxStep()>1;
  const objs=[...d.objects].sort((a,c)=>ORDER[a.type]-ORDER[c.type]);
  const s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x} ${b.y} ${b.w} ${b.h}"${px?` width="${Math.round(b.w*px)}" height="${Math.round(b.h*px)}"`:''}><defs><clipPath id="vc${sfx}"><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"/></clipPath></defs><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${TH().dark||TH().arena?TH().bg:'#fff'}"/><g clip-path="url(#vc${sfx})">${rinkMarkup(sfx,d.nets!==false)}${stationMarkup(d)}${d.lines.map(l=>lineMarkup(l,{showSteps:show})).join('')}${objs.map(o=>{ const q=(fr&&fr.pos[o.id])||o; return objMarkup(o,q.x,q.y,{noId:1,heading:q.rot}); }).join('')}${fr?fr.ghosts.map(ghostMarkup).join(''):''}</g></svg>`;
  G.drill=saveD; G.themeOverride=saveT; return s;
}
export const ICONPTS=[{x:1.5,y:5},{x:22,y:5}];
export const lineIcon=(kind,color)=>`<svg viewBox="0 0 24 10">${lineMarkup({kind,color,points:ICONPTS,stop:false},{w:.9})}</svg>`;
export const SVGI={
  copy:'<svg viewBox="0 0 24 24" fill="none" stroke="#334155" stroke-width="2" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/></svg>',
  paste:'<svg viewBox="0 0 24 24" fill="none" stroke="#334155" stroke-width="2" stroke-linejoin="round"><rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1" fill="#fff"/><path d="M9 12h6M9 16h4"/></svg>',
  text:'<svg viewBox="0 0 24 24"><path d="M5 5h14v3M12 5v14M9 19h6" fill="none" stroke="#334155" stroke-width="2.2" stroke-linecap="round"/></svg>',
  paint:'<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 100 18c1.4 0 2-1 2-2 0-1.4-1.3-1.6-1.3-2.8 0-1 .8-1.7 1.8-1.7H17a4 4 0 004-4C21 6.5 17 3 12 3z" fill="#fde68a" stroke="#334155" stroke-width="1.4"/><circle cx="7.5" cy="11" r="1.6" fill="#dc2626"/><circle cx="10" cy="7" r="1.6" fill="#2563eb"/><circle cx="15" cy="7.5" r="1.6" fill="#16a34a"/></svg>',
  xform:'<svg viewBox="0 0 24 24" fill="none" stroke="#334155" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 11-2.3-5.7"/><path d="M20 4v5h-5"/><rect x="9" y="9" width="6" height="6" rx="1"/></svg>',
  select:'<svg viewBox="0 0 24 24"><path d="M6 3l13 8.5-6 1.2-3.2 5.6z" fill="#334155"/></svg>',
  undo:'<svg viewBox="0 0 24 24" fill="none" stroke="#334155" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/></svg>',
  redo:'<svg viewBox="0 0 24 24" fill="none" stroke="#334155" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 000 11H13"/></svg>',
  trash:'<svg viewBox="0 0 24 24" fill="none" stroke="#b91c1c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'
};
export function objIcon(type){
  const o={type,role:G.playerRole,team:G.team,num:0,rot:0};
  if(type==='gear') return `<svg viewBox="-6.8 -6.8 13.6 13.6">${objMarkup({type:G.gearKind},0,0,{k:1,noId:1,noTheme:1})}</svg>`;
  const vb={player:'-3.6 -3.6 7.2 7.2',coach:'-3.6 -3.6 7.2 7.2',puck:'-2.4 -2.4 4.8 4.8',pucks:'-3.4 -3.4 6.8 6.8',cone:'-2.6 -2.6 5.2 5.2',disc:'-2.4 -2.4 4.8 4.8',pole:'-2.2 -2.2 4.4 4.4',net:'-6 -8 8 16',minigoal:'-3.4 -4 4.6 8',number:'-3.2 -3.2 6.4 6.4',text:'0 0 1 1'}[type];
  if(type==='number') o.n=G.numDigit;
  if(type==='puck') return '<svg viewBox="-3.6 -3.6 7.2 7.2">'+objMarkup({type:'pucks'},0,0,{k:1,noId:1,noTheme:1})+'</svg>';
  if(type==='net') return netIcon(180,G.netMini).replace(' style="width:26px;height:26px"','');
  return `<svg viewBox="${vb}">${objMarkup(o,0,0,{k:1,noId:1,noTheme:1})}</svg>`;
}
export function netIcon(rotDeg,mini){ const g=GOAL[mini?'minigoal':'net']; return `<svg viewBox="-8 -8 16 16" style="width:26px;height:26px"><g transform="rotate(${rotDeg}) translate(${R1(g.d/2)} 0)">${goalInner(mini?'minigoal':'net')}</g></svg>`; }
