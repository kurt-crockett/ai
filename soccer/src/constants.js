// Fixed tables: line kinds, colours, roles, views, symbols, default settings.

/* ================= constants ================= */
export const APP_VERSION='2026.12.13';
export const STORE='soccerPlanner.v1', SSTORE='soccerPlanner.settings.v1';
export const SYNC={key:'soccerPlanner.sync.v1',file:'soccer-planner-sync.json',desc:'Soccer Practice Planner sync (encrypted)',app:'SoccerPracticePlanner'};
export const KIND={skate:{label:'Run',speed:14},back:{label:'Backpedal',speed:8},carry:{label:'Dribble',speed:11},pass:{label:'Pass',speed:34},shot:{label:'Shot',speed:60}};
export const LINE_KINDS=Object.keys(KIND);
export const isLineTool=t=>LINE_KINDS.includes(t);
export const isSkate=k=>k==='skate'||k==='back'||k==='carry';
export const COLORS=['#111827','#ffffff','#dc2626','#2563eb','#facc15','#9333ea'];
export const ROLES=['F','W','M','D','G'];
// Field: 105 × 68 m pitch drawn 200 units long (MU units per metre).
export const FL=200, MU=200/105, FW=Math.round(68*MU*100)/100, CY=FW/2;
export const VIEWS={full:{x:-6,y:-6,w:212,h:FW+12},half:{x:94,y:-6,w:112,h:FW+12},zone:{x:128,y:-6,w:78,h:FW+12},halfL:{x:-6,y:-6,w:112,h:FW+12},zoneL:{x:-6,y:-6,w:78,h:FW+12}};
export const isLeftView=v=>v==='halfL'||v==='zoneL';
export const RED='#c8102e', BLUE='#0033a0';
export const FONT='font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" text-anchor="middle" dy=".36em"';
export const OBJ_NAMES={player:'Player',coach:'Coach',puck:'Ball',pucks:'Balls',cone:'Cone',disc:'Marker',pole:'Pole',net:'Goal',minigoal:'Mini goal',text:'Text',number:'Number',hurdle:'Hurdle',ladder:'Ladder',mannequin:'Mannequin',gear:'Gear'};
export const GEAR=[['hurdle','Hurdle'],['ladder','Ladder'],['mannequin','Mannequin']];
export const GOAL={net:{h:6.97,d:3.8},minigoal:{h:3,d:2.2}};
export const isGoal=t=>t==='net'||t==='minigoal';
export const ORDER={hurdle:.5,ladder:.4,mannequin:2.5,number:4.5,text:5,net:0,minigoal:0,disc:1,cone:1,pole:1,pucks:2,player:3,coach:3,puck:4};
export const NET_DIRS=[['up','↑ Up',270],['left','← Left',180],['right','→ Right',0],['down','↓ Down',90]];
export const netDirOf=o=>{ const r=((o.rot||0)%360+360)%360; const d=NET_DIRS.find(x=>x[2]===r); return d?d[0]:''; };
export const isMover=o=>o.type==='player'||o.type==='coach';
export const DEF_SETTINGS={teams:{A:{name:'Team A',color:'#1d4ed8'},B:{name:'Team B',color:'#dc2626'}},size:1,orient:'auto',showSteps:true,pwHash:null,field:'stripes',printStyle:'same',center:{type:'none',text:'',initials:'',image:null},roster:{A:[],B:[]},labelMode:'role'};
export const FIELDS={stripes:{label:'Striped grass',bg:'#5aa85a',st:{c:'#64b464',dir:'v',n:14},ln:'#fff'},checker:{label:'Stadium checkerboard',bg:'#3f9a46',st:{c:'#48a650',dir:'chk',n:12},ln:'#fff'},bands:{label:'Horizontal stripes',bg:'#4f9d55',st:{c:'#5aab60',dir:'h',n:8},ln:'#fff'},flat:{label:'Classic coaching board',bg:'#2f8f46',st:null,ln:'#fff'},white:{label:'Whiteboard (white with green lines)',bg:'#ffffff',st:null,ln:'#16a34a'}};
