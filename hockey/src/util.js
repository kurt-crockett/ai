// Small helpers: DOM lookup, ids, rounding, escaping, dates.

/* ================= helpers ================= */
export const $=s=>document.querySelector(s);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const R1=n=>Math.round(n*100)/100;
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const uid=()=>Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-4);
export const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
export const clone=o=>JSON.parse(JSON.stringify(o));
export function fmtDate(s){ if(!s) return ''; const [y,m,d]=s.split('-').map(Number); if(!y) return s; return new Date(y,m-1,d).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}); }
export function textOn(hex){ const h=(hex||'#000').replace('#',''); const r=parseInt(h.substr(0,2),16),g=parseInt(h.substr(2,2),16),b=parseInt(h.substr(4,2),16); return (0.299*r+0.587*g+0.114*b)/255>0.6?'#111':'#fff'; }
export function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove('show'),2200); }
export const sumMin=p=>p.drills.reduce((a,d)=>a+(+d.minutes||0),0);
export function clockAt(start,addMin){ const m=/^(\d{1,2}):(\d{2})/.exec(start||''); if(!m) return ''; const d=new Date(2000,0,1,+m[1],+m[2]+(+addMin||0)); return d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}); }
export const offsetMin=(p,i)=>p.drills.slice(0,i).reduce((a,d)=>a+(+d.minutes||0),0);
export const drillClock=(p,i)=>clockAt(p.startTime,offsetMin(p,i));
