// Flat bindings for the course's existing JS objects. Geometric/timing rules
// are in traps/course.blood, shared by collision and by the original renderer.
export function courseBindings(e,p,n,frame,dispatchEvents,counts){
 const piece=e.escape_piece, opts=['coming','there','gone'];
 function run(){counts.courseCalls++;const a=e.escape_course(p,n);if(a<0)throw Error('Failed Blood course tick');return a}
 function base(s,k){const b=frame();b[0]=k;b[1]=s.time;b[2]=s.body.x;b[3]=s.body.y;b[4]=+s.body.onGround;return b}
 function bridgeHolds(width){return piece(0,width,0,0,0)}
 function bridgeLook(s,v){return opts[piece(1,s.since(v.placedAt),s.since(v.steppedOnAt),v.holds,0)]}
 function scrollOffset(s,l,i){const v=s.attempt.scrollBars[i],x=l.scrollBars[i];return piece(2,s.since(v.scrolledAt),x.to-x.from,v.direction,0)}
 function draggedOffset(s,l,i){return piece(3,s.since(s.attempt.floorsDraggedAt[i]),l.draggedFloors[i].distance,0,0)}
 function floorOffset(s,l,i){const n=l.draggedFloors.findIndex(q=>q.floor===i);return n<0?0:draggedOffset(s,l,n)}
 function saveX(s,l,i){const x=l.saves[i];if(l.shySave?.index!==i||!s.kept.saveFled)return x;return piece(4,x,l.shySave.distance,s.attempt.saveFledAt,s.time)}
 function isKeyMoving(s){return !!piece(5,s.attempt.keyIndex,s.since(s.attempt.keyMovedAt),0,0)}
 function keyX(s,l){const a=s.attempt,i=a.keyIndex;return piece(6,i,s.since(a.keyMovedAt),l.keys[i-1]??0,l.keys[i])}
 function stepSaves(s,l,on){if(!s.hasSaves)return;const a=s.attempt,k=s.kept;
   if(l.shySave){const b=base(s,0);b[6]=l.saves[l.shySave.index];b[7]=+k.saveFled;b[8]=a.saveFledAt;run();
      k.saveFled=!!b[7];a.saveFledAt=b[8];dispatchEvents(s)}
   for(let i=0;i<l.saves.length;i++){const b=base(s,1);b[4]=+on;b[6]=saveX(s,l,i);if(run())s.reachSave(i+1)}
 }
 function stepKey(s,l,on){const a=s.attempt,k=s.kept,i=a.keyIndex,b=base(s,2);b[4]=+on;b[6]=i;b[7]=l.keys[i];b[8]=+(i===l.keys.length-1);b[9]=a.keyMovedAt;
   b[11]=+k.fakeWinShown;b[12]=l.fakeKey??-9;b[13]=a.fakeWinAt;b[14]=a.fakeWinClock;b[15]=s.clock;b[16]=a.box?.x??Infinity;
   run();a.keyIndex=b[6];a.keyMovedAt=b[9];k.fakeWinShown=!!b[11];a.fakeWinAt=b[13];a.fakeWinClock=b[14];if(a.box)a.box.x=b[16];dispatchEvents(s)
 }
 function stepBridges(s,l,on){for(let i=0;i<l.bridges.length;i++){const v=l.bridges[i],a=s.attempt.bridges[i],b=base(s,3);
   b[5]=on;b[6]=v.from;b[7]=v.to;b[8]=+v.doomed;b[9]=i;b[10]=a.holds;b[11]=a.placedAt;b[12]=a.steppedOnAt;b[13]=+a.popped;
   run();a.placedAt=b[11];a.steppedOnAt=b[12];a.popped=!!b[13];dispatchEvents(s)
 }}
 function stepScrollBars(s,on){for(let i=0;i<s.attempt.scrollBars.length;i++){const a=s.attempt.scrollBars[i],b=base(s,4);b[5]=on;b[6]=i;b[7]=a.scrolledAt;run();a.scrolledAt=b[7];dispatchEvents(s)}}
 function stepDraggedFloors(s,l){for(let i=0;i<l.draggedFloors.length;i++){const a=s.attempt.floorsDraggedAt,b=base(s,5);b[6]=l.floors[l.draggedFloors[i].floor].from;b[7]=a[i];run();a[i]=b[7];dispatchEvents(s)}}
 function stepHunt(s,l){if(!l.hunt)return;const a=s.attempt,b=base(s,6),z=a.hunter;b[6]=l.hunt.from;b[7]=l.hunt.to;b[8]=+!!z;b[9]=+a.huntOver;
   b[10]=z?.x??0;b[11]=z?.y??0;b[12]=z?.startedAt??0;run();
   if(b[8]){a.hunter??={};a.hunter.x=b[10];a.hunter.y=b[11];a.hunter.startedAt=b[12]}else if(z)a.hunter=null;
   a.huntOver=!!b[9];dispatchEvents(s)
 }
 function stepCarryBack(s,l){if(!l.carryBack)return false;const a=s.attempt,b=base(s,7),k=s.kept; b[6]=l.carryBack.from;b[7]=l.carryBack.distance;b[8]=a.carriedAt;b[9]=a.carriedFromX;b[10]=+k.carriedBack;
  const held=!!run();a.carriedAt=b[8];a.carriedFromX=b[9];k.carriedBack=!!b[10];
  if(held){s.body.x=b[2];s.body.y=b[3];s.body.vx=0;s.body.vy=0;s.body.onGround=false;s.body.standingOn=0;s.body.coyote=0}
  dispatchEvents(s);return held
 }
 function stepRoomSaves(s,saves){for(let i=0;i<saves.length;i++){const v=saves[i],b=base(s,8);b[6]=v.x;b[7]=v.y;b[8]=v.reach;if(run())s.reachSave(i+1)}}
 return {bridgeHolds,bridgeLook,scrollOffset,draggedOffset,floorOffset,saveX,isKeyMoving,keyX,stepSaves,stepKey,stepBridges,stepScrollBars,stepDraggedFloors,stepHunt,stepCarryBack,stepRoomSaves};
}
