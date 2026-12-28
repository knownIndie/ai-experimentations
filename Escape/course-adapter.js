// Data binding and presentation effects only. The compiled module orders
// each course phase and gates it on the result of the preceding phase.
export function bindEscapeCourse(e){
 for(const sym of ['escape_course_resume','escape_course_box','escape_course_camera','escape_floor_watch','escape_misc','escape_mood','escape_region','escape_say','escape_story_rule'])if(typeof e[sym]!=='function')throw Error('Missing Blood course export: '+sym);
 const n=16,p=e.blood_alloc(n*8,16)>>>0;if(!p)throw Error('Course state allocation');
 let v=new Float64Array(e.memory.buffer,p,n),steps=0,phases=0;
 const mem=()=>v.byteLength?v:(v=new Float64Array(e.memory.buffer,p,n));
 const cache=new WeakMap(),clean=typeof FinalizationRegistry==='function'?new FinalizationRegistry(rows=>{for(const [p,size] of rows)e.blood_free(p,size)}):null;
 function viewFor(layout){
  let a=cache.get(layout);if(a)return a;const refs=[];
  function own(rows){const len=rows.length,sz=Math.max(8,len*8),ptr=e.blood_alloc(sz,16)>>>0;if(!ptr)throw Error('Course layout allocation');new Float64Array(e.memory.buffer,ptr,len).set(rows);refs.push([ptr,sz]);return [ptr,len];}
  a={red:own(layout.redPlaces.flatMap(o=>[o.from,o.to])),floors:own(layout.floors.flatMap(o=>[o.from,o.to,o.y]))};cache.set(layout,a);clean?.register(layout,refs);return a;
 }
 let cap=8,ep=e.blood_alloc(cap*8,16)>>>0;let edges=new Float64Array(e.memory.buffer,ep,cap);
 function tempEdges(len){if(len>cap){const size=Math.max(cap*2,len),ptr=e.blood_alloc(size*8,16)>>>0;if(!ptr)throw Error('Course camera allocation');e.blood_free(ep,cap*8);ep=ptr;cap=size;edges=new Float64Array(e.memory.buffer,ep,cap);}else if(!edges.byteLength){edges=new Float64Array(e.memory.buffer,ep,cap);}return edges;}
 function isRedPlace(l,x){const [off,len]=viewFor(l).red;return !!e.escape_region(off,len,x)}
 function stepMood(s,l){
  const m=s.attempt.mood,f=l.flickers[m.flickers],r=viewFor(l).red,q=mem();
  q[0]=s.time;q[1]=s.body.x;q[3]=f?.x??Infinity;q[4]=f?.seconds??0;q[5]=l.takeover??Infinity;q[6]=m.flickers;q[7]=m.flickersUntil;q[8]=+m.isRed;q[9]=m.changedAt;q[10]=+s.kept.takenOver;q[11]=m.takenAt;
  const effects=e.escape_mood(p,n,r[0],r[1]);m.flickers=q[6];m.flickersUntil=q[7];m.isRed=!!q[8];m.changedAt=q[9];s.kept.takenOver=!!q[10];m.takenAt=q[11];
  if(effects&1)s.play('aim');if(effects&2){s.shake=6;s.play('thud');s.play('engine');}
 }
 function createMood(l,x){const at=l.flickers.reduce((i,f)=>i+e.escape_say(0,x,f.x,0),0);return {isRed:isRedPlace(l,x),changedAt:-1,flickersUntil:-1,flickers:at,takenAt:-1};}
 function stepBox(s,l){
  const q=mem(),b=s.attempt.box;q[0]=s.time;q[1]=s.body.x;q[2]=l.boxFrom??Infinity;q[3]=+!!b;q[4]=b?.x??0;q[5]=b?.startedAt??0;q[6]=s.since(s.attempt.fakeWinAt);q[7]=s.shake;
  const ev=e.escape_course_box(p,n),x=q[4],at=q[5],shake=q[7];if(ev&1){s.attempt.box={x,startedAt:at};s.play('engine');s.say('doze');}else if(b)b.x=x;
  if(ev&2){s.play('chug');s.shake=shake;}if(ev&4)s.break('box');
 }
 function watch(s,l,act){
  const f=viewFor(l).floors,q=mem(),b=s.body;q[0]=b.x;q[1]=b.y;q[2]=+b.onGround;q[3]=s.attempt.floorIndex;
  const landed=e.escape_floor_watch(p,n,f[0],f[1]);s.attempt.floorIndex=q[3];if(landed){const reach=q[4];act.rememberReach(s.memory,reach);const land=s.attempt.story?.landings;if(land){land.push(b.x);if(land.length>2)land.shift();}}
 }
 const said={jumps:'sawJump',lands:'sawLand',runs:'sawRun'};
 function lines(s,l){if(e.escape_say(s.time,s.body.x,0,1))s.say(l.startLine);if(s.attempt.lesson&&e.escape_say(s.time,s.body.x,0,2))s.say(said[s.attempt.lesson.habit]);for(const {x,line}of l.lines)if(e.escape_say(s.time,s.body.x,x,0))s.say(line);}
 const splats=(x,y)=>!!e.escape_misc(x,y,1);
 function step(s,l,d){
  const b=s.body,a=s.attempt,stand=b.onGround?b.standingOn:0;let carried=false,done=0;
  steps++;while((done=e.escape_course_resume(done,+(s.state==='playing'),+carried,b.y))!==0){phases++;switch(done){
   case 1:stepMood(s,l);lines(s,l);if(l.learns)d.follow(a.track,b.x,!b.onGround,b.landedAt);d.stepTraps(s,a.traps);break;
   case 2:d.stepPrograms(s,l.programs,a.programsAt);break;
   case 3:d.stepCorruptions(s,l);break;
   case 4:watch(s,l,d);d.stepStory(s,l);break;
   case 5:d.stepHazards(s,l);break;
   case 6:d.stepAmbushes(s,l);break;
   case 7:d.stepScrollBars(s,stand);d.stepBridges(s,l,stand);d.stepHunt(s,l);break;
   case 8:d.stepDraggedFloors(s,l);carried=d.stepCarryBack(s,l);break;
   case 9:d.stepShots(s,a.shots,l.throwers,splats);break;
   case 10:stepBox(s,l);break;
   case 11:s.break('hole');break;
   case 12:d.stepSaves(s,l,stand!==0);d.stepKey(s,l,stand!==0);break;
   default:throw Error('Unknown Blood course instruction '+done);
  }}
 }
 function aimCamera(s,l,target){const h=s.attempt.hazards?.edges,sz=(h?.length??0)*2,arr=tempEdges(sz),q=mem();for(let i=0;i<sz/2;i++){arr[i*2]=h[i]??Infinity;arr[i*2+1]=l.hazards.deletings[i].to;}q[0]=s.body.x;q[1]=s.body.y;q[2]=s.heading;q[4]=l.width;q[5]=+!!s.attempt.box;q[6]=+!!s.attempt.hunter;e.escape_course_camera(p,n,ep,sz);target.x=q[3];target.y=q[7];}
 const rememberReach=(r,x)=>{r.reaches.push(e.escape_misc(x,0,2));if(r.reaches.length>6)r.reaches.shift()};
 const usualReach=r=>r.reaches.length?r.reaches.reduce((a,b)=>e.escape_misc(a,b,3)):255;
 const follow=(t,x,air,at)=>{if(e.escape_misc(x,t.steps.at(-1)?.x??t.from,4))t.steps.push({x,inAir:air});if(e.escape_misc(at,t.landedAt,5)){t.landedAt=at;t.landings.push(x);}};
 return {step,aimCamera,isRedPlace,stepMood,createMood,stepBox,rememberReach,usualReach,follow,
 progress:(x,last)=>e.escape_misc(x,last,0),get steps(){return steps},get phases(){return phases}};
}
