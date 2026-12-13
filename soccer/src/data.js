// Plan and drill shapes: sample plan, new drills, normalising old data.
import { G } from './g.js';
import { CY, DEF_SETTINGS, KIND, OBJ_NAMES, SSTORE, VIEWS } from './constants.js';
import { clone, toast, today, uid } from './util.js';

/* ================= data ================= */
export function newDrill(name='New drill'){ return {id:uid(),name,minutes:10,notes:'',view:'full',nets:true,captions:{},stations:{n:0,every:5,names:[]},objects:[],lines:[]}; }
export function newPlan(name='New practice'){ return {id:uid(),name,date:today(),updated:Date.now(),drills:[newDrill('Drill 1')]}; }
export function samplePlan(){
  const p=newPlan('Sample practice'); p.drills=[];
  const o=(type,x,y,extra={})=>({id:uid(),type,x,y,...extra});
  const P=(role,num,team,x,y)=>o('player',x,y,{role,num,team});
  const L=(kind,pts,color,step,extra={})=>({id:uid(),kind,color,step,stop:false,actor:null,points:pts.map(([x,y])=>({x,y})),...extra});
  const w=newDrill('Warm-up: dribble slalom'); w.minutes=10; w.view='half';
  w.notes='Dribble in and out of the cones using both feet.\nSmall touches, head up between cones. Jog back and repeat.';
  w.objects=[P('M',1,'A',112,35),o('puck',114.5,35),P('M',2,'A',112,95),o('puck',114.5,95)];
  for(const x of [128,143,158,173]){ w.objects.push(o('cone',x,35),o('cone',x,95)); }
  w.lines=[L('carry',[[112,35],[128,26],[143,44],[158,26],[173,44],[188,35]],'#111827',1),L('carry',[[112,95],[128,86],[143,104],[158,86],[173,104],[188,95]],'#2563eb',1)];
  const r=newDrill('2v1 to goal'); r.minutes=15; r.view='half';
  r.notes='F1 dribbles wide, F2 makes a run through the middle.\nD1 backpedals and delays.\nF1 passes across, F2 finishes first time.';
  r.objects=[P('F',1,'A',130,40),P('F',2,'A',130,90),P('D',1,'B',160,64),P('G',1,'B',196,CY),o('puck',132.5,40),o('pucks',104,CY),o('cone',118,20),o('cone',118,110),o('coach',108,122,{num:1})];
  r.lines=[
    L('carry',[[130,40],[148,38],[163,45]],'#111827',1),
    L('skate',[[130,90],[150,92],[168,84]],'#2563eb',1),
    L('back',[[160,64],[176,66]],'#dc2626',1,{stop:true}),
    L('pass',[[165,46],[168,84]],'#111827',2),
    L('skate',[[163,45],[176,50],[185,56]],'#111827',2),
    L('shot',[[168,84],[199,58]],'#111827',3)];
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
