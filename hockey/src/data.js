// Plan and drill shapes: sample plan, new drills, normalising old data.
import { G } from './g.js';
import { DEF_SETTINGS, KIND, OBJ_NAMES, SSTORE, VIEWS } from './constants.js';
import { clone, toast, today, uid } from './util.js';

/* ================= data ================= */
export function newDrill(name='New drill'){ return {id:uid(),name,minutes:10,notes:'',view:'full',nets:true,captions:{},stations:{n:0,every:5,names:[]},objects:[],lines:[]}; }
export function newPlan(name='New practice'){ return {id:uid(),name,date:today(),updated:Date.now(),drills:[newDrill('Drill 1')]}; }
export function samplePlan(){
  const p=newPlan('Sample practice'); p.drills=[];
  const o=(type,x,y,extra={})=>({id:uid(),type,x,y,...extra});
  const P=(role,num,team,x,y)=>o('player',x,y,{role,num,team});
  const L=(kind,pts,color,step,extra={})=>({id:uid(),kind,color,step,stop:false,actor:null,points:pts.map(([x,y])=>({x,y})),...extra});
  const w=newDrill('Warm-up: circle skate'); w.minutes=8; w.view='full';
  w.notes='Players follow the cones around the end-zone circles.\nKnees bent, full strides, heads up.';
  w.objects=[P('F',1,'A',60,30),P('F',2,'A',140,55),o('cone',31,4.5),o('cone',31,80.5),o('cone',5,42.5),o('cone',169,4.5),o('cone',169,80.5),o('cone',195,42.5)];
  w.lines=[L('skate',[[60,30],[31,10],[10,42.5],[31,75],[60,55]],'#2563eb',1),L('skate',[[140,55],[169,75],[190,42.5],[169,10],[140,30]],'#16a34a',1)];
  const r=newDrill('2-on-1 rush'); r.minutes=12; r.view='half';
  r.notes='F1 carries wide, F2 drives the middle lane.\nD1 skates backward and takes away the pass.\nF1 passes across, F2 shoots far side.';
  r.objects=[P('F',1,'A',128,24),P('F',2,'A',128,62),P('D',1,'B',150,42.5),P('G',1,'B',185.5,42.5),o('puck',130.5,25),o('pucks',104,42.5),o('cone',112,12),o('cone',112,73),o('coach',106,79,{num:1})];
  r.lines=[
    L('carry',[[128,24],[145,20],[162,27]],'#111827',1),
    L('skate',[[128,62],[148,67],[166,60]],'#2563eb',1),
    L('back',[[150,42.5],[171,44]],'#dc2626',1,{stop:true}),
    L('pass',[[162,27],[166,60]],'#111827',2),
    L('skate',[[162,27],[172,32],[180,36]],'#111827',2),
    L('shot',[[166,60],[188.5,44.5]],'#111827',3)];
  p.drills=[w,r]; p.sample=p.updated; return p; // sample===updated means never edited
}
export function normDrill(d){ d=d||{}; d.id=d.id||uid(); d.name=d.name||'Drill'; d.minutes=+d.minutes||0; d.notes=d.notes||''; if(!VIEWS[d.view]) d.view='full'; if(d.nets===undefined) d.nets=true; const cp={}; if(d.captions&&typeof d.captions==='object') for(const [k,v] of Object.entries(d.captions)) if(+k>=1&&String(v||'').trim()) cp[+k]=String(v).slice(0,140); d.captions=cp; const st=d.stations||{}; d.stations={n:[0,2,3,4].includes(+st.n)?+st.n:0,every:Math.min(60,Math.max(1,+st.every||5)),names:Array.isArray(st.names)?st.names.map(x=>String(x||'').slice(0,30)):[]}; if(d.libId&&typeof d.libId!=='string') delete d.libId;
  d.objects=(d.objects||[]).filter(o=>o&&OBJ_NAMES[o.type]).map(o=>({...o,id:o.id||uid(),x:+o.x||0,y:+o.y||0}));
  d.lines=(d.lines||[]).filter(l=>l&&KIND[l.kind]&&Array.isArray(l.points)&&l.points.length>=2).map(l=>({id:l.id||uid(),kind:l.kind,color:l.color||'#111827',step:Math.max(1,+l.step||1),stop:!!l.stop,end:['pivot','screen'].includes(l.end)?l.end:'',actor:l.actor||null,width:+l.width||1,delay:Math.min(10,Math.max(0,+l.delay||0)),speed:Math.min(2,Math.max(.4,+l.speed||1)),points:l.points.map(q=>({x:+q.x||0,y:+q.y||0}))}));
  return d; }
export function normLib(x){ if(!x||!x.drill) return null; return {id:x.id||uid(),tags:Array.isArray(x.tags)?x.tags.map(String).filter(Boolean):[],saved:+x.saved||Date.now(),lastUsed:+x.lastUsed||0,uses:+x.uses||0,drill:normDrill(x.drill)}; }
export function normTpl(x){ if(!x||!Array.isArray(x.drills)) return null; return {id:x.id||uid(),name:String(x.name||'Template'),saved:+x.saved||Date.now(),drills:x.drills.map(normDrill)}; }
export function normPlan(p){ p=p||{}; p.id=p.id||uid(); p.name=p.name||'Practice'; p.date=p.date||today(); p.startTime=/^\d{1,2}:\d{2}$/.test(p.startTime||'')?p.startTime:''; p.ranAt=+p.ranAt||0; p.absent=Array.isArray(p.absent)?p.absent.map(String):[]; p.groups=Array.isArray(p.groups)?p.groups.filter(Array.isArray).map(g=>g.map(String)):[]; p.updated=p.updated||Date.now(); p.drills=(p.drills||[]).map(normDrill); if(!p.drills.length) p.drills=[newDrill('Drill 1')]; return p; }
export function loadSettings(){ try{ const s=JSON.parse(localStorage.getItem(SSTORE)); if(s) return {...clone(DEF_SETTINGS),...s,roster:{A:[],B:[],...(s.roster||{})},teams:{A:{...DEF_SETTINGS.teams.A,...(s.teams&&s.teams.A)},B:{...DEF_SETTINGS.teams.B,...(s.teams&&s.teams.B)}}}; }catch(e){} return clone(DEF_SETTINGS); }
export function saveSettings(){ try{ localStorage.setItem(SSTORE,JSON.stringify(G.settings)); return true; }catch(e){ toast('Could not save settings — storage may be full'); return false; } }
