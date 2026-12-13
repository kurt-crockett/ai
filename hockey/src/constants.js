// Fixed tables: line kinds, colours, roles, views, symbols, default settings.

/* ================= constants ================= */
export const APP_VERSION='2026.12.13';
export const STORE='hockeyPlanner.v1', SSTORE='hockeyPlanner.settings.v1';
export const SYNC={key:'hockeyPlanner.sync.v1',file:'hockey-planner-sync.json',desc:'Hockey Practice Planner sync (encrypted)',app:'HockeyPracticePlanner'};
export const KIND={skate:{label:'Skate',speed:14},back:{label:'Backward',speed:9},carry:{label:'With puck',speed:12},pass:{label:'Pass',speed:45},bank:{label:'Board pass',speed:40},shot:{label:'Shot',speed:75}};
export const LINE_KINDS=Object.keys(KIND);
export const isLineTool=t=>LINE_KINDS.includes(t);
export const isSkate=k=>k==='skate'||k==='back'||k==='carry';
export const COLORS=['#111827','#dc2626','#2563eb','#16a34a','#ea580c','#9333ea'];
export const ROLES=['F','C','LW','RW','W','D','LD','RD','G'];
export const VIEWS={full:{x:-2.5,y:-2.5,w:205,h:90},half:{x:97,y:-2.5,w:105.5,h:90},zone:{x:121.5,y:-2.5,w:81,h:90},halfL:{x:-2.5,y:-2.5,w:105.5,h:90},zoneL:{x:-2.5,y:-2.5,w:81,h:90}};
export const isLeftView=v=>v==='halfL'||v==='zoneL';
export const RED='#c8102e', BLUE='#0033a0';
export const FONT='font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" text-anchor="middle" dy=".36em"';
export const OBJ_NAMES={player:'Player',coach:'Coach',puck:'Puck',pucks:'Pucks',cone:'Cone',net:'Net',resurfacer:'Resurfacer',text:'Text',number:'Number',tire:'Tire',stick:'Stick',bumper:'Bumper',gear:'Gear'};
export const GEAR=[['tire','Tire'],['stick','Stick'],['bumper','Bumper']];
export const ORDER={tire:.5,stick:.6,bumper:.5,number:4.5,text:5,net:0,resurfacer:1,cone:1,pucks:2,player:3,coach:3,puck:4};
export const NET_DIRS=[['up','↑ Up',270],['left','← Left',180],['right','→ Right',0],['down','↓ Down',90]];
export const netDirOf=o=>{ const r=((o.rot||0)%360+360)%360; const d=NET_DIRS.find(x=>x[2]===r); return d?d[0]:''; };
export const RES_STYLES=[['classic','Classic'],['stripe','Team stripe'],['trail','Wet-ice trail']];
export const isMover=o=>o.type==='player'||o.type==='coach'||o.type==='resurfacer';
export const DEF_SETTINGS={teams:{A:{name:'Team A',color:'#1d4ed8'},B:{name:'Team B',color:'#dc2626'}},size:1,orient:'auto',showSteps:true,pwHash:null,rinkStyle:'classic',printStyle:'same',center:{type:'none',text:'',initials:'',image:null},roster:{A:[],B:[]},labelMode:'role'};
