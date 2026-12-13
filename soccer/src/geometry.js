// Field coordinates, views, rotation, curves.
import { dist } from './util.js';

/* ================= geometry ================= */
export function densePts(pts){
  if(pts.length<2) return pts.map(q=>({x:q.x,y:q.y}));
  const out=[{x:pts[0].x,y:pts[0].y}];
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i-1]||pts[i], p1=pts[i], p2=pts[i+1], p3=pts[i+2]||pts[i+1];
    const c1={x:p1.x+(p2.x-p0.x)/6,y:p1.y+(p2.y-p0.y)/6}, c2={x:p2.x-(p3.x-p1.x)/6,y:p2.y-(p3.y-p1.y)/6};
    for(let k=1;k<=20;k++){ const t=k/20, mt=1-t, a=mt*mt*mt, b=3*mt*mt*t, c=3*mt*t*t, d=t*t*t;
      out.push({x:a*p1.x+b*c1.x+c*c2.x+d*p2.x,y:a*p1.y+b*c1.y+c*c2.y+d*p2.y}); }
  }
  return out;
}
export function resample(poly,step){
  const segL=[]; let total=0;
  for(let i=1;i<poly.length;i++){ const l=dist(poly[i],poly[i-1]); segL.push(l); total+=l; }
  const out=[{x:poly[0].x,y:poly[0].y}], cum=[0];
  let s=step, i=0, base=0;
  while(s<total-1e-6){
    while(i<segL.length-1 && base+segL[i]<s){ base+=segL[i]; i++; }
    const f=segL[i]?(s-base)/segL[i]:0;
    out.push({x:poly[i].x+(poly[i+1].x-poly[i].x)*f,y:poly[i].y+(poly[i+1].y-poly[i].y)*f}); cum.push(s); s+=step;
  }
  const e=poly[poly.length-1]; out.push({x:e.x,y:e.y}); cum.push(total);
  return {pts:out,cum,len:total};
}
export const lineGeom=pts=>resample(densePts(pts),0.4);
export function at(S,d){
  d=Math.max(0,Math.min(S.len,d));
  const n=S.pts.length; let i=Math.min(n-2,Math.max(0,Math.floor(d/0.4)));
  while(i<n-2 && S.cum[i+1]<d) i++;
  while(i>0 && S.cum[i]>d) i--;
  const a=S.pts[i], b=S.pts[i+1]; const sl=(S.cum[i+1]-S.cum[i])||1; const f=Math.min(1,Math.max(0,(d-S.cum[i])/sl));
  let tx=b.x-a.x, ty=b.y-a.y; const tl=Math.hypot(tx,ty)||1;
  return {x:a.x+tx*f,y:a.y+ty*f,tx:tx/tl,ty:ty/tl};
}
export function perp(p,a,b){ const dx=b.x-a.x, dy=b.y-a.y, L=Math.hypot(dx,dy); if(L<1e-6) return dist(p,a); return Math.abs(dy*p.x-dx*p.y+b.x*a.y-b.y*a.x)/L; }
export function rdp(pts,eps){ if(pts.length<3) return pts; let dm=0, idx=0; const a=pts[0], b=pts[pts.length-1];
  for(let i=1;i<pts.length-1;i++){ const d=perp(pts[i],a,b); if(d>dm){dm=d;idx=i;} }
  if(dm>eps){ const l=rdp(pts.slice(0,idx+1),eps), r=rdp(pts.slice(idx),eps); return l.slice(0,-1).concat(r); }
  return [a,b]; }
