// SVG markup for the rink, players, gear and lines.
import { G } from './g.js';
import { FONT, ORDER, RED, VIEWS } from './constants.js';
import { at, lineGeom } from './geometry.js';
import { firstName, innerLabel, maxStep, playerLabel, rosterOf, teamColor } from './state.js';
import { R1, esc, textOn } from './util.js';

/* ================= drawing markup ================= */
export function netInner(col){ const C=col||RED; return `<path d="M0 -3H-2.4Q-3.4 -3 -3.4 -2V2Q-3.4 3 -2.4 3H0" fill="#e2e8f0" stroke="${C}" stroke-width=".35"/><path d="M-.85 -2.9V2.9M-1.7 -2.9V2.9M-2.55 -2.9V2.9M-.1 -1.5H-3.3M-.1 0H-3.3M-.1 1.5H-3.3" stroke="#94a3b8" stroke-width=".08"/><circle cy="-3" r=".3" fill="${C}"/><circle cy="3" r=".3" fill="${C}"/>`; }
export const RINK_STYLES={
 classic:{name:'Classic',bg:'#dfe6ee',ice:'#fbfdff',board:'#334155',bw:.7,red:'#c8102e',blue:'#0033a0',th:.17,crease:'#a9d8f5'},
 arena:{name:'Arena ice',bg:'#ffffff',ice:'grad',board:'#cbd5e1',bw:1.6,kick:'#f2c94c',red:'#d1112b',blue:'#0a3fb0',th:.22,crease:'#8fcdf3',arena:true},
 arenaB:{name:'Arena + benches',bg:'#ffffff',ice:'grad',board:'#cbd5e1',bw:1.6,kick:'#f2c94c',red:'#d1112b',blue:'#0a3fb0',th:.22,crease:'#8fcdf3',arena:true,benches:'simple'},
 arenaD:{name:'Arena + detailed benches',bg:'#ffffff',ice:'grad',board:'#cbd5e1',bw:1.6,kick:'#f2c94c',red:'#d1112b',blue:'#0a3fb0',th:.22,crease:'#8fcdf3',arena:true,benches:'detailed'},
 whiteboard:{name:'Whiteboard',bg:'#cbd5e1',ice:'#ffffff',board:'#94a3b8',bw:.9,red:'#e06b7a',blue:'#6f8fd6',th:.28,crease:'#dbeafe',frame:true},
 print:{name:'Light gray (print-friendly)',bg:'#e5e7eb',ice:'#ffffff',board:'#9ca3af',bw:.6,red:'#d1d5db',blue:'#cbd5e1',th:.17,crease:'#f3f4f6',thick:'#d1d5db'}
};
G.themeOverride=null;
export const TH=()=>RINK_STYLES[G.themeOverride||G.settings.rinkStyle]||RINK_STYLES.classic;
export const inkFix=c=>{ const T=TH(); return (T.ink&&(c==='#111827'||c==='#111'))?T.ink:c; };
export function centerInner(type,sfx){
  const c=G.settings.center||{}, c1=c.c1||teamColor('A'), c2=c.c2||'#0f172a', fg=textOn(c1), fg2=textOn(c2);
  const name=esc((c.text||G.settings.teams.A.name||'TEAM').toUpperCase().slice(0,18));
  if(type==='star'){ const fs=name.length>12?1.5:name.length>9?1.8:2.2; let pts=''; for(let i=0;i<10;i++){ const r=i%2?2.2:5.2, a=i*Math.PI/5; pts+=`${R1(r*Math.sin(a))},${R1(-r*Math.cos(a)-1.4)} `; }
    return `<circle r="11" fill="${c2}"/><circle r="9.6" fill="${c1}" stroke="#fff" stroke-width=".5"/><polygon points="${pts}" fill="${fg}"/><path d="M-11 4H11L9.5 6.2L11 8.4H-11L-9.5 6.2Z" fill="${c2}" stroke="#fff" stroke-width=".4"/><text y="7" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="${fs}" fill="${fg2}" text-anchor="middle" letter-spacing=".2">${name}</text>`; }
  if(type==='sticks'){ const fs=name.length>13?1.6:name.length>10?1.95:2.3;
    return `<g stroke="${c2}" stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M-8 -8L5 6l2.6 .4"/><path d="M8 -8L-5 6l-2.6 .4"/></g><g stroke="#fff" stroke-width=".7" stroke-linecap="round" fill="none"><path d="M-8 -8L5 6"/><path d="M8 -8L-5 6"/></g><ellipse cy="7.6" rx="2.4" ry=".9" fill="#111"/><path d="M-12 -2H12L10.3 .8L12 3.6H-12L-10.3 .8Z" fill="${c1}" stroke="${c2}" stroke-width=".5"/><text y="1.6" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="${fs}" fill="${fg}" text-anchor="middle" letter-spacing=".2">${name}</text>`; }
  if(type==='crest'){ const fs=name.length>13?1.55:name.length>9?1.85:2.2;
    return `<circle r="11" fill="#fff" stroke="${c2}" stroke-width=".9"/><circle r="9.3" fill="${c1}"/><path id="ca${sfx}" d="M-7.1 0A7.1 7.1 0 0 1 7.1 0" fill="none"/><text font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="${fs}" fill="${fg}" letter-spacing=".2"><textPath href="#ca${sfx}" startOffset="50%" text-anchor="middle">${name}</textPath></text><g stroke="${fg}" stroke-width=".9" stroke-linecap="round" fill="none"><path d="M-4.5 5.6L3 -2.4l1.6 -.4"/><path d="M4.5 5.6L-3 -2.4l-1.6 -.4"/></g><ellipse cy="5.7" rx="1.6" ry=".6" fill="#111"/>`; }
  if(type==='shield'){ const ini=esc((c.initials||(G.settings.teams.A.name||'T').split(/\s+/).map(w=>w[0]).join('')).toUpperCase().slice(0,3)); const fs=ini.length>2?5:ini.length>1?6.6:8;
    return `<path d="M0 -10.5L8.5 -7V1Q8.5 7.5 0 11Q-8.5 7.5 -8.5 1V-7Z" fill="${c2}" stroke="#fff" stroke-width=".7"/><path d="M0 -8.8L6.9 -6V1Q6.9 6.2 0 9.2Q-6.9 6.2 -6.9 1V-6Z" fill="${c1}"/><text y="${R1(fs*0.36)}" font-family="Helvetica,Arial,sans-serif" font-weight="900" font-size="${fs}" fill="${fg}" text-anchor="middle">${ini}</text>`; }
  if(type==='image'&&c.image) return `<image href="${c.image}" x="-11.5" y="-11.5" width="23" height="23" preserveAspectRatio="xMidYMid meet"/>`;
  return '';
}
export function centerMark(sfx,r){
  const c=G.settings.center||{}; if(!c.type||c.type==='none') return '';
  const g=centerInner(c.type,sfx); if(!g) return '';
  return `<g transform="translate(100 42.5)${r?` rotate(${-r})`:''}" opacity="${TH().thick?.35:.92}">${g}</g>`;
}
export function rinkMarkup(sfx,nets,r=0){
  const T=TH(), th=T.th, R=T.red, B=T.blue, L=(x1,y1,x2,y2,c=R)=>`<line x1="${R1(x1)}" y1="${R1(y1)}" x2="${R1(x2)}" y2="${R1(y2)}" stroke="${c}" stroke-width="${th}"/>`;
  let s=`<defs><clipPath id="rc${sfx}"><rect x="0" y="0" width="200" height="85" rx="28" ry="28"/></clipPath><radialGradient id="ig${sfx}" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#eef6fb"/><stop offset="1" stop-color="#dbe9f3"/></radialGradient><filter id="cf${sfx}"><feTurbulence baseFrequency="2" numOctaves="1" seed="3"/><feDisplacementMap in="SourceGraphic" scale=".35"/></filter></defs>`;
  if(T.frame) s+=`<rect x="-3" y="-3" width="206" height="91" rx="2" fill="#f8fafc" stroke="#a1a1aa" stroke-width="1.4"/>`;
  if(T.arena&&T.benches){ s+=`<rect x="-4" y="-4" width="208" height="93" rx="31" fill="#ffffff"/>`; }
  else if(T.arena){ s+=`<rect x="-4" y="-4" width="208" height="93" rx="31" fill="#ffffff"/><rect x="66" y="-2.6" width="22" height="2.2" rx=".4" fill="#1e3a8a"/><rect x="112" y="-2.6" width="22" height="2.2" rx=".4" fill="#1e3a8a"/><rect x="90" y="85.4" width="8" height="2.2" rx=".4" fill="#7f1d1d"/><rect x="102" y="85.4" width="8" height="2.2" rx=".4" fill="#7f1d1d"/>`; }
  s+=`<rect x="0" y="0" width="200" height="85" rx="28" ry="28" fill="${T.ice==='grad'?`url(#ig${sfx})`:T.ice}"/><g clip-path="url(#rc${sfx})"${T.chalk?` filter="url(#cf${sfx})"`:''}>`;
  s+=L(11,31.5,0,28.5)+L(11,53.5,0,56.5)+L(189,31.5,200,28.5)+L(189,53.5,200,56.5);
  s+=L(11,0,11,85)+L(189,0,189,85);
  s+=`<rect x="74.5" y="0" width="1" height="85" fill="${T.thick||B}"/><rect x="124.5" y="0" width="1" height="85" fill="${T.thick||B}"/><rect x="99.5" y="0" width="1" height="85" fill="${T.thick||R}"/>`;
  if(T.arena) for(let y=1;y<85;y+=3) s+=`<rect x="99.75" y="${y}" width=".5" height="1.4" fill="#fff" opacity=".85"/>`;
  s+=`<circle cx="100" cy="42.5" r="15" fill="none" stroke="${B}" stroke-width="${th}"/><circle cx="100" cy="42.5" r=".6" fill="${B}"/>`;
  s+=centerMark(sfx,r);
  const e=Math.sqrt(225-2.875*2.875);
  for(const cx of [31,169]) for(const cy of [20.5,64.5]){
    s+=`<circle cx="${cx}" cy="${cy}" r="15" fill="none" stroke="${R}" stroke-width="${th}"/><circle cx="${cx}" cy="${cy}" r="1" fill="${R}"/>`;
    for(const sx of [-1,1]){ const x=cx+sx*2.875; s+=L(x,cy-e,x,cy-e-2)+L(x,cy+e,x,cy+e+2); }
    for(const sx of [-1,1]) for(const sy of [-1,1]){ const x=cx+sx*2, y=cy+sy*0.75; s+=L(x,y,cx+sx*6,y)+L(x,y,x,cy+sy*3.75); }
  }
  for(const cx of [70,130]) for(const cy of [20.5,64.5]) s+=`<circle cx="${cx}" cy="${cy}" r="1" fill="${R}"/>`;
  s+=`<path d="M11 38.5L15.5 38.5A6 6 0 0 1 15.5 46.5L11 46.5Z" fill="${T.crease}" stroke="${R}" stroke-width="${th}"/>`;
  s+=`<path d="M189 38.5L184.5 38.5A6 6 0 0 0 184.5 46.5L189 46.5Z" fill="${T.crease}" stroke="${R}" stroke-width="${th}"/>`;
  s+=`<path d="M90 85A10 10 0 0 1 110 85" fill="none" stroke="${R}" stroke-width="${th}"/></g>`;
  if(nets) s+=`<g transform="translate(11 42.5)">${netInner()}</g><g transform="translate(189 42.5) rotate(180)">${netInner()}</g>`;
  if(T.kick) s+=`<rect x=".8" y=".8" width="198.4" height="83.4" rx="27.2" fill="none" stroke="${T.kick}" stroke-width=".9"/>`;
  s+=`<rect x="0" y="0" width="200" height="85" rx="28" ry="28" fill="none" stroke="${T.board}" stroke-width="${T.bw}"/>`;
  if(T.benches) s+=benchMarkup(T.benches,r);
  return s;
}
export function benchMarkup(kind,r){
  const F='font-family="Helvetica,Arial,sans-serif" font-weight="700" text-anchor="middle"';
  const txt=(x,y,t,fs,fill)=>`<text x="${x}" y="${y}" font-size="${fs}" fill="${fill}" ${F}>${esc(t)}</text>`;
  const fit=(t,w,max)=>Math.min(max,R1(w/(Math.max(1,t.length)*.62)));
  const teams=[['A',62],['B',114]]; let s='';
  for(const [k,x] of teams){ const c=teamColor(k), nm=(G.settings.teams[k].name||('Team '+k)).toUpperCase();
    if(kind==='simple'){ const t=nm+' BENCH'; s+=`<rect x="${x}" y="-7.5" width="24" height="6.3" rx="1" fill="${c}"/>`+txt(x+12,-3.6,t,fit(t,22,2.2),textOn(c)); }
    else { s+=`<rect x="${x}" y="-8" width="24" height="6.8" rx=".8" fill="#e5e7eb" stroke="#475569" stroke-width=".35"/><rect x="${x+.6}" y="-7.4" width="22.8" height="2.2" rx=".5" fill="${c}"/>`;
      for(let i=0;i<9;i++) s+=`<circle cx="${R1(x+2+i*2.5)}" cy="-6.3" r=".8" fill="#fff" stroke="${c}" stroke-width=".3"/>`;
      s+=txt(x+12,-2.7,nm,fit(nm,22,1.8),'#334155');
      for(const dx of [1.5,20.5]) s+=`<rect x="${x+dx}" y="-1.3" width="2" height="1.4" fill="#fbfdff"/><path d="M${x+dx} -1.2l-1.2 -1.4" stroke="#475569" stroke-width=".3"/>`; } }
  for(const x of [83,107]){
    if(kind==='simple') s+=`<rect x="${x}" y="86.2" width="10" height="6.3" rx="1" fill="#991b1b"/>`+txt(x+5,90.2,'PENALTY',1.8,'#fff');
    else s+=`<rect x="${x}" y="86" width="10" height="6.8" rx=".8" fill="#e5e7eb" stroke="#475569" stroke-width=".35"/><rect x="${x+.6}" y="90.2" width="8.8" height="1.9" rx=".4" fill="#991b1b"/>`+txt(x+5,89,'PENALTY',1.4,'#991b1b')+`<rect x="${x+4}" y="84.9" width="2" height="1.4" fill="#fbfdff"/>`; }
  if(kind==='simple') s+=`<rect x="94.5" y="86.2" width="11" height="6.3" rx="1" fill="#334155"/>`+txt(100,89.9,'OFFICIALS',1.5,'#fff');
  else s+=`<rect x="94.5" y="86" width="11" height="6.8" rx=".8" fill="#cbd5e1" stroke="#475569" stroke-width=".35"/><rect x="95.3" y="86.8" width="9.4" height="1.4" fill="#334155"/>`+txt(100,90.8,'SCORER · TIMER',1.2,'#334155');
  return s;
}
export const STN_REGIONS={2:[[0,0,100,85],[100,0,100,85]],3:[[0,0,75,85],[75,0,50,85],[125,0,75,85]],4:[[0,0,100,42.5],[100,0,100,42.5],[0,42.5,100,42.5],[100,42.5,100,42.5]]};
export const stnName=(d,i)=>(d.stations&&d.stations.names[i])||'Station '+(i+1);
export function stationMarkup(d,r=0){ const st=d.stations; if(!st||!st.n) return ''; const R=STN_REGIONS[st.n]; let s='<g>';
  const lines=st.n===2?[[100,0,100,85]]:st.n===3?[[75,0,75,85],[125,0,125,85]]:[[100,0,100,85],[0,42.5,200,42.5]];
  for(const [x1,y1,x2,y2] of lines) s+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#7c3aed" stroke-width=".7" stroke-dasharray="2.4 1.6" opacity=".8"/>`;
  R.forEach(([x,y,w,h],i)=>{ const t=`${i+1} · ${stnName(d,i)}`, fw=Math.min(w-8,t.length*1.45+3), cx=x+w/2, cy=y+(y===0?8:h-8);
    s+=`<g transform="translate(${R1(cx)} ${R1(cy)})${r?` rotate(${-r})`:''}"><rect x="${R1(-fw/2)}" y="-2" width="${R1(fw)}" height="4" rx="2" fill="#7c3aed" opacity=".9"/><text font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" font-size="2.3" fill="#fff" text-anchor="middle" dy=".8">${esc(t.length>34?t.slice(0,33)+'…':t)}</text></g>`; });
  return s+'</g>'; }
export function getView(v){ const b={...(VIEWS[v]||VIEWS.full)}; if(TH().benches){ b.y=-9.5; b.h=104; } return b; }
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
  if(l.kind==='pass') b+=`<path d="${P(off(()=>0,0.5))}" ${st(w,'butt')} stroke-dasharray="${R1(w*3.2)} ${R1(w*2.6)}"/>`;
  else if(l.kind==='bank') b+=`<path d="${P(off(()=>0,0.5))}" ${st(w,'butt')} stroke-dasharray="${R1(w*5)} ${R1(w*1.6)} ${R1(w*1.1)} ${R1(w*1.6)}"/>`+l.points.slice(1,-1).map(q=>`<circle cx="${R1(q.x)}" cy="${R1(q.y)}" r="${R1(w*1.3)}" fill="none" stroke="${c}" stroke-width="${R1(w*.6)}"/>`).join('');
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
  if(o.type==='resurfacer'){
    let s=resInner(o.style||'classic',!opt.anim,o.color)+`<rect x="-7.8" y="-4.3" width="15" height="8.6" fill="#000" fill-opacity="0"/>`;
    if(opt.sel) s+=`<rect x="-8.4" y="-4.9" width="16.2" height="9.8" rx="1.4" fill="none" stroke="#f59e0b" stroke-width=".45" stroke-dasharray="1.2 .7"/>`;
    return `<g${id} transform="translate(${R1(x)} ${R1(y)}) rotate(${R1(opt.heading??o.rot??0)})${o.scale&&o.scale!==1?` scale(${R1(o.scale)})`:''}">${s}</g>`;
  }
  if(o.type==='net'){
    let s=netInner(o.color)+`<rect x="-3.9" y="-3.7" width="4.8" height="7.4" fill="#000" fill-opacity="0"/>`;
    if(opt.sel) s+=`<rect x="-4.4" y="-4.2" width="5.8" height="8.4" rx="1" fill="none" stroke="#f59e0b" stroke-width=".45" stroke-dasharray="1.2 .7"/>`;
    return `<g${id} transform="translate(${R1(x)} ${R1(y)}) rotate(${o.rot||0})${o.scale&&o.scale!==1?` scale(${R1(o.scale)})`:''}">${s}</g>`;
  }
  let s='', rr=3*k;
  if(o.type==='player'){ const c=o.color||teamColor(o.team), lab=innerLabel(o), rs=rosterOf(o), nm=rs&&rs.name&&(G.settings.labelMode==='name'||G.settings.labelMode==='jerseyName')?firstName(rs.name):'';
    s=`<circle r="${R1(rr)}" fill="${c}" stroke="#fff" stroke-width="${R1(.45*k)}"/><circle r="${R1(rr+.3*k)}" fill="none" stroke="#0f172a" stroke-opacity=".5" stroke-width="${R1(.2*k)}"/><text${cr} ${FONT} font-size="${R1((lab.length>3?1.65:lab.length>2?2.05:2.6)*k)}" fill="${textOn(c)}">${esc(lab)}</text>`+ring(rr+1.2*k)+(nm?`<g${cr}><text y="${R1(rr+2.4*k)}" font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" text-anchor="middle" font-size="${R1(2*k)}" fill="#0f172a" stroke="#fff" stroke-width="${R1(.55*k)}" paint-order="stroke" stroke-linejoin="round">${esc(nm)}</text></g>`:''); }
  else if(o.type==='coach'){ const lab=playerLabel(o);
    s=`<rect x="${R1(-rr)}" y="${R1(-rr)}" width="${R1(2*rr)}" height="${R1(2*rr)}" rx="${R1(.9*k)}" fill="${o.color||'#334155'}" stroke="#fff" stroke-width="${R1(.45*k)}"/><text${cr} ${FONT} font-size="${R1((lab.length>2?1.8:2.1)*k)}" fill="${textOn(o.color||'#334155')}">${esc(lab)}</text>`+ring(rr*1.42+.8*k); }
  else if(o.type==='puck'){ rr=1.1*k; s=`<circle r="${R1(rr)}" fill="${o.color||(opt.noTheme?'#111':inkFix('#111'))}" stroke="#64748b" stroke-width="${R1(.2*k)}"/>`+ring(rr+1.1*k); }
  else if(o.type==='pucks'){ rr=2.7*k; s=`<circle r="${R1(rr)}" fill="#000" fill-opacity="0"/>`; for(const [a,b] of [[0,0],[1.6,.4],[-1.5,.6],[.5,1.7],[-.6,-1.6],[1.2,-1.3],[-1.6,-.9]]) s+=`<circle cx="${R1(a*k)}" cy="${R1(b*k)}" r="${R1(.75*k)}" fill="${o.color||(opt.noTheme?'#111':inkFix('#111'))}" stroke="#64748b" stroke-width="${R1(.15*k)}"/>`; s+=ring(rr+1*k); }
  else if(o.type==='cone'){ rr=2*k; s=`<g${cr}><path d="M0 ${R1(-2*k)}L${R1(1.7*k)} ${R1(1.6*k)}L${R1(-1.7*k)} ${R1(1.6*k)}Z" fill="${o.color||'#f97316'}" stroke="#0f172a" stroke-opacity=".45" stroke-width="${R1(.22*k)}" stroke-linejoin="round"/><path d="M${R1(-.85*k)} ${R1(-.1*k)}H${R1(.85*k)}" stroke="#fff" stroke-width="${R1(.45*k)}"/></g>`+ring(rr+1*k); }
  else if(o.type==='tire'){ rr=2.6*k; s=`<circle r="${R1(2*k)}" fill="none" stroke="${o.color||'#1f2937'}" stroke-width="${R1(1.2*k)}"/><circle r="${R1(2*k)}" fill="none" stroke="#6b7280" stroke-width="${R1(.15*k)}" stroke-dasharray="${R1(.5*k)} ${R1(.4*k)}"/>`+ring(rr+.6*k); }
  else if(o.type==='stick'){ rr=4.2*k; s=`<rect x="${R1(-4.2*k)}" y="${R1(-1.4*k)}" width="${R1(8.4*k)}" height="${R1(2.8*k)}" fill="#000" fill-opacity="0"/><path d="M${R1(-4*k)} 0H${R1(2.6*k)}l${R1(1.4*k)} ${R1(.9*k)}" fill="none" stroke="${o.color||'#92400e'}" stroke-width="${R1(.55*k)}" stroke-linecap="round" stroke-linejoin="round"/><path d="M${R1(-4*k)} 0H${R1(-2.8*k)}" stroke="#111" stroke-width="${R1(.6*k)}" stroke-linecap="round"/>`+ring(rr); }
  else if(o.type==='bumper'){ rr=3.4*k; s=`<rect x="${R1(-3*k)}" y="${R1(-1*k)}" width="${R1(6*k)}" height="${R1(2*k)}" rx="${R1(1*k)}" fill="${o.color||'#facc15'}" stroke="#0f172a" stroke-opacity=".5" stroke-width="${R1(.2*k)}"/>`+ring(rr); }
  else if(o.type==='number'){ rr=2.3*k; const c=o.color||'#0f172a'; s=`<circle r="${R1(rr)}" fill="${c}" stroke="#fff" stroke-width="${R1(.4*k)}"/><text${cr} ${FONT} font-size="${R1(2.9*k)}" fill="${textOn(c)}">${o.n??1}</text>`+ring(rr+1*k); }
  else if(o.type==='text'){ const fs=o.size||3, t=o.text||'Text', tw=Math.max(2,t.length*fs*.56);
    s=`<rect x="${R1(-tw/2-.7)}" y="${R1(-fs*.75)}" width="${R1(tw+1.4)}" height="${R1(fs*1.5)}" fill="#000" fill-opacity="0"/>`+(opt.sel?`<rect x="${R1(-tw/2-1)}" y="${R1(-fs*.85)}" width="${R1(tw+2)}" height="${R1(fs*1.7)}" rx=".6" fill="none" stroke="#f59e0b" stroke-width=".4" stroke-dasharray="1.2 .7"/>`:'')+`<text${cr} font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" text-anchor="middle" dy=".35em" font-size="${R1(fs)}" fill="${inkFix(o.color||'#111827')}">${esc(t)}</text>`; }
  const xf=(o.rot?` rotate(${R1(o.rot)})`:'')+(o.scale&&o.scale!==1?` scale(${R1(o.scale)})`:'');
  return `<g${id} transform="translate(${R1(x)} ${R1(y)})${xf}">${s}</g>`;
}
export function ghostMarkup(g){ const k=G.settings.size; return g.puck?`<circle cx="${R1(g.x)}" cy="${R1(g.y)}" r="${R1(1.1*k)}" fill="${inkFix('#111')}" opacity=".85"/>`:`<circle cx="${R1(g.x)}" cy="${R1(g.y)}" r="${R1(2.4*k)}" fill="none" stroke="${TH().dark?'#cbd5e1':'#475569'}" stroke-width=".4" stroke-dasharray="1 .7"/>`; }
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
export function resInner(st,withTrail,col){
  const tyres='<g fill="#111"><rect x="3.8" y="-4.2" width="2.2" height=".7" rx=".3"/><rect x="3.8" y="3.5" width="2.2" height=".7" rx=".3"/><rect x="-4.8" y="-4.2" width="2.2" height=".7" rx=".3"/><rect x="-4.8" y="3.5" width="2.2" height=".7" rx=".3"/></g>';
  const blade='<rect x="-7.6" y="-3.9" width="1.6" height="7.8" rx=".5" fill="#475569"/>';
  if(st==='stripe'){ const a=col||teamColor('A'), b=teamColor('B');
    return blade+`<rect x="-6.6" y="-3.6" width="13.6" height="7.2" rx="2.2" fill="#fff" stroke="#0f172a" stroke-width=".4"/><rect x="-6.6" y="-.8" width="13.6" height="1.6" fill="${a}"/><rect x="-6.6" y="-1.4" width="13.6" height=".45" fill="${b}"/><rect x="-6.6" y=".95" width="13.6" height=".45" fill="${b}"/><rect x="2.4" y="-2.6" width="3.8" height="5.2" rx="1" fill="#0f172a" opacity=".85"/><circle cx="5" r="1" fill="none" stroke="#fff" stroke-width=".35"/><path d="M4 0H6M5 -1V1" stroke="#fff" stroke-width=".2"/>`+tyres; }
  let s='';
  if(st==='trail'&&withTrail) s+='<rect x="-26" y="-3.9" width="18.4" height="7.8" fill="#bae6fd" opacity=".55"/><path d="M-26 -2.4H-8M-26 0H-8M-26 2.4H-8" stroke="#7dd3fc" stroke-width=".25"/>';
  const cab=col||(st==='trail'?'#16a34a':'#1d4ed8');
  s+=blade+`<rect x="-6.6" y="-3.6" width="13.6" height="7.2" rx="1.6" fill="#f8fafc" stroke="#334155" stroke-width=".35"/><rect x="-5.6" y="-2.8" width="7.2" height="5.6" rx=".8" fill="#e0f2fe" stroke="#94a3b8" stroke-width=".25"/>`;
  if(st!=='trail') s+='<g fill="#fff" opacity=".9"><circle cx="-4" cy="-1.2" r=".7"/><circle cx="-2.4" cy=".6" r=".9"/><circle cx="-.4" cy="-1" r=".8"/><circle cx=".6" cy="1.3" r=".6"/><circle cx="-4.2" cy="1.5" r=".6"/></g>';
  s+=`<rect x="2.6" y="-2.2" width="3.4" height="4.4" rx=".7" fill="${cab}"/><circle cx="4.9" r=".9" fill="none" stroke="#fff" stroke-width=".3"/>`;
  if(st!=='trail') s+='<rect x="2.9" y="-1.2" width="1.4" height="2.4" rx=".4" fill="#0f172a"/>';
  return s+tyres;
}
export function objIcon(type){
  const o={type,role:G.playerRole,team:G.team,num:0,rot:0};
  if(type==='gear') return `<svg viewBox="-3.4 -3.4 6.8 6.8">${objMarkup({type:G.gearKind},0,0,{k:1,noId:1,noTheme:1})}</svg>`;
  const vb={player:'-3.6 -3.6 7.2 7.2',coach:'-3.6 -3.6 7.2 7.2',puck:'-2.4 -2.4 4.8 4.8',pucks:'-3 -3 6 6',cone:'-2.6 -2.6 5.2 5.2',net:'-4.6 -3.8 5.8 7.6',resurfacer:'-8.4 -5.5 16.6 11',number:'-3.2 -3.2 6.4 6.4',text:'0 0 1 1'}[type];
  if(type==='number') o.n=G.numDigit;
  if(type==='puck') return '<svg viewBox="-3.4 -3.4 6.8 6.8">'+objMarkup({type:'pucks'},0,0,{k:1,noId:1,noTheme:1})+'</svg>';
  if(type==='resurfacer') o.style=G.resStyle;
  return `<svg viewBox="${vb}">${objMarkup(o,0,0,{k:1,noId:1,noTheme:1})}</svg>`;
}
export function netIcon(rotDeg,mini){ const k=mini?.6:1; return `<svg viewBox="-4.2 -4.2 8.4 8.4" style="width:26px;height:26px"><g transform="rotate(${rotDeg}) translate(1.7 0) scale(${k})">${netInner()}</g></svg>`; }
