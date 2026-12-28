import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url'; import {initTraps} from '../web/traps-adapter.js';
const here=path.dirname(fileURLToPath(import.meta.url)), publicRoot=process.argv[2];
if(!publicRoot) throw Error('Usage: node traps/parity.mjs /path/to/pinned/public/export');
const dir=path.join(publicRoot,'_expo/static/js/web');
const markup=fs.readFileSync(path.join(publicRoot,'play/one/index.html'),'utf8');
const defs=new Map(),cache=new Map();
for(const f of fs.readdirSync(dir).filter(n=>markup.includes(n))){
 for(const l of fs.readFileSync(path.join(dir,f),'utf8').split('\n')){
   if(l.startsWith('__d(')&&l.endsWith(');'))Function('__d',l)((fn,id,deps)=>defs.set(id,{fn,deps}));
 }
}
function req(id){if(cache.has(id))return cache.get(id);const q=defs.get(id);if(!q)throw Error('missing module '+id);const m={exports:{}};cache.set(id,m.exports);q.fn(globalThis,req,null,null,m,m.exports,q.deps);return m.exports}
const original=req(947), origRoom=req(938),origCourse=req(949),origDeck=req(1865),bodyMath=req(931);
const wasm=fs.readFileSync(path.join(here,'../web/traps.wasm')), blood=await initTraps(wasm);
const ts=['cut','tips','window','weight','paste','crack','drop','saw','feint','highSaw','gate','catcher','infected','creep','fuse','source','ambush','swap','badSave'];
let seed=384;const rand=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
const choose=a=>a[Math.floor(rand()*a.length)];
const stage=(body,time,solids=[])=>({body:{...body},time,now:time+.39,solids:{items:solids},events:[],shake:0,
 since(t){return t===-1?-1:this.time-t},play(a){this.events.push('play:'+a)},say(a){this.events.push('say:'+a)},
 break(a){this.events.push('break:'+a);this.shake=6},touches(...v){return bodyMath.touches(this.body,...v)}});
const solidList=()=>({items:[],add(...x){this.items.push(x)}});
function check(stageA,stageB,ctx){assert.deepEqual(stageA.events,stageB.events,ctx);assert.equal(stageA.shake,stageB.shake,ctx)}
const res={originalModules:{traps:947,room:938,course:949,deck:1865},kinds:ts.length,trapSteps:0,appearance:0,trapGeometry:0,trapEffects:0,trapBreaks:0,deckDraws:0,courseTicks:0,courseSolidQueries:0,roomHazardScans:0,roomBreaks:0};
const marks=[-1,0,.1,.12,.35,.5,.55,.6,.7,.75,.83,1.9,2.1,2.3,2.6,3],boundary=[-1e-10,0,1e-10];
for(const kind of ts){
 for(let shot=0;shot<1400;shot++){
   const l=150,r=381,y=choose([440,368,270]),x=choose([l-480,l-400,l-380,l-332,l-100,l+20,(r+l)/2,r-15,r+104,r+400,l-525+rand()*1150]);
   const body={x,y:y+choose([-310,-288,-214,-185,-135,-89,-52,-36,-5,0,4,10]),onGround:rand()<.5,standingOn:choose([0,2003])};
   const ct=shot%3===0?4.125:7+rand()*26;const ta=choose(marks),ra=choose(marks);
   const t={kind,from:l,to:r,y,middle:(r+l)/2,index:3,noticeFrom:choose([l,l-30]),says:undefined,triggeredAt:ta<0?-1:ct-(ta+choose(boundary)),
   raisedAt:ra<0?-1:ct-(ra+choose(boundary)),heardFirst:rand()<.4,heardSecond:rand()<.4,onProgram:rand()<.5};
   const u={...t},ss=rand()<.5?[{id:1000003,top:y+.8,left:l,right:r}]:[];
   const a=stage(body,ct,ss),b=stage(body,ct,ss);const marker=kind+' '+shot;
   original.stepTraps(a,[t]);blood.stepTraps(b,[u]);assert.deepEqual(t,u,marker);check(a,b,marker);
   res.trapEffects+=a.events.length;res.trapBreaks+=a.events.filter(x=>x.startsWith('break:')).length;res.trapSteps++;
   assert.equal(original.isFloorGone(a,t),blood.isFloorGone(b,u));assert.equal(original.looksGone(a,t),blood.looksGone(b,u));res.appearance+=2;
   const s1=solidList(),s2=solidList();
   original.TRAPS[kind].addSolids?.(s1,t,a.since(t.triggeredAt));blood.TRAPS[kind].addSolids?.(s2,u,b.since(u.triggeredAt));
   assert.deepEqual(s1.items,s2.items,marker+' solids');res.trapGeometry++;
 }
}
for(let n=0;n<300;n++)for(let i=0;i<20;i++){const d=origDeck.deckFor(n%2?230:280);assert.equal(origDeck.deal(d,i,n),blood.deal(d,i,n));res.deckDraws++}
for(let shot=0;shot<28;shot++){
 const hs={roofs:[{from:143,to:213,y:440,rise:97}],shutters:[{x:320,y:440,every:3.51,open:1.62,from:shot%3-1.7}],stamps:[{x:455,y:440}],deletings:[{from:43,to:831,speed:281}]};
 const room={bottom:580,spikes:[{from:160,to:191,y:420}],saws:[{x:270,y:300,moveX:70,moveY:36,radius:39,period:1.8}]};
 const layout={hazards:hs},a=stage({},0),b=stage({},0);a.attempt={hazards:origCourse.createHazardState(hs)};b.attempt=structuredClone(a.attempt);
 for(let i=0;i<720;i++){
   const t=i/120;a.time=b.time=t;a.now=b.now=t+shot*.4;
   const bo={x:100+Math.sin((i+shot*10)/100)*280+i*.8,y:choose([270,315,400+rand()*40,511,626])};a.body={...bo};b.body={...bo};a.events=[];b.events=[];
   origCourse.stepHazards(a,layout);blood.stepCourseHazards(b,layout);check(a,b,'course '+shot+'/'+i);assert.deepEqual(a.attempt,b.attempt);res.courseTicks++;
   const s1=solidList(),s2=solidList();origCourse.addHazardSolids(a,layout,s1);blood.addHazardSolids(b,layout,s2);
   assert.equal(s1.items.length,s2.items.length,'shutter presence');for(let j=0;j<s1.items.length;j++) for(let k=0;k<s1.items[j].length;k++) assert.ok(Math.abs(s1.items[j][k]-s2.items[j][k])<1e-9,'shutter height');
   res.courseSolidQueries++;const bodies=[bo,{x:bo.x-80,y:bo.y+20,lowest:620}];
   a.events=[];b.events=[];assert.equal(origRoom.stepHazards(a,room,bodies),blood.stepRoomHazards(b,room,bodies));check(a,b);res.roomHazardScans++;res.roomBreaks+=a.events.length;
 }
}
const geo=req(944),trick=req(1862),ex=req(1860);
res.courseTriggerComparisons=0;res.courseGeometryComparisons=0;res.exitWins=0;
for(let seed=0;seed<40;seed++){
 const s1=stage({},0),s2=stage({},0),states=[s1,s2];
 const layout={keys:[190,310,562],fakeKey:1,saves:[153,299],shySave:{index:1,distance:55},
  hunt:{from:150,to:600},carryBack:{from:317,distance:92},bridges:[{from:120,to:255,doomed:true},{from:285,to:700,doomed:false}],
  scrollBars:[{from:144,to:335},{from:295,to:380}],floors:[{from:0,to:190},{from:270,to:370}],draggedFloors:[{floor:1,distance:85}]};
 for(const s of states){s.hasSaves=seed%3!==0;s.kept={saveFled:false,fakeWinShown:false,carriedBack:false};
  s.attempt={bridges:[{placedAt:-1,steppedOnAt:-1,holds:.13,popped:false},{placedAt:-1,steppedOnAt:-1,holds:.42,popped:false}],
    scrollBars:[{scrolledAt:-1,direction:-1},{scrolledAt:-1,direction:1}],floorsDraggedAt:[-1],
    hunter:null,huntOver:false,carriedAt:-1,carriedFromX:0,saveFledAt:-1,fakeWinAt:-1,fakeWinClock:0,keyMovedAt:-1,keyIndex:0,box:{x:600}};
  s.reachSave=function(i){this.events.push('checkpoint:'+i)};s.win=function(){this.events.push('win')}}
 for(let i=0;i<800;i++){
  const bo={x:i*.7+seed/20+60*Math.sin(i/60),y:i%19<12?440:385,onGround:i%19<12,standingOn:i%11<7?5000:6000,vx:20,vy:1,coyote:2};
  for(const s of states){s.body={...bo};s.clock=i/90;s.time=i/120;s.events=[]}
  const on=bo.onGround;
  const apis=[[trick.stepBridges,blood.stepBridges,[layout,bo.standingOn]],[trick.stepScrollBars,blood.stepScrollBars,[bo.standingOn]],
  [trick.stepDraggedFloors,blood.stepDraggedFloors,[layout]],[trick.stepHunt,blood.stepHunt,[layout]],
  [trick.stepCarryBack,blood.stepCarryBack,[layout]],[ex.stepSaves,blood.stepSaves,[layout,on]],[ex.stepKey,blood.stepKey,[layout,on]],
  [origRoom.stepRoomSaves,blood.stepRoomSaves,[[{x:213,y:440,reach:60}]]]];
  for(const [orig,port,args] of apis){assert.equal(orig(s1,...args),port(s2,...args));res.courseTriggerComparisons++}
  check(s1,s2,'course triggers '+seed+'/'+i);assert.deepEqual(s1.body,s2.body);assert.deepEqual(s1.attempt,s2.attempt);assert.deepEqual(s1.kept,s2.kept);
  if(s1.events.includes('win'))res.exitWins++;
  for(const [f,args] of [['bridgeLook',[s1.attempt.bridges[0]]],['scrollOffset',[layout,0]],['scrollOffset',[layout,1]],
  ['draggedOffset',[layout,0]],['floorOffset',[layout,1]],['saveX',[layout,1]],['isKeyMoving',[]],['keyX',[layout]]]){
    assert.equal(geo[f](s1,...args),blood[f](s2,...args));res.courseGeometryComparisons++}
 }
}
res.wasmBytes=wasm.length;res.wasmSha256=crypto.createHash('sha256').update(wasm).digest('hex');
res.liveCalls=blood.counts;console.log(JSON.stringify(res,null,2));
