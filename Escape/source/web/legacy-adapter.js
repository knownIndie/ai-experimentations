// Six non-course rooms from V1, with authored placement read from the original
// public game data. Blood returns the stage operation order and each room's
// state transitions; the host supplies game objects, audio/line delivery,
// the shared movement/hazard engines and the renderer's collider interface.
export async function initLegacy(src){
 const srcBytes=typeof src==='string'||src instanceof URL?await(async()=>{const r=await fetch(src);if(!r.ok)throw Error('Legacy HTTP '+r.status);return r.arrayBuffer()})():src;
 const e=(await WebAssembly.instantiate(srcBytes,{})).instance.exports;e.__wasm_call_ctors?.();if(!e.escape_legacy||!e.escape_legacy_order)throw Error('Legacy ABI mismatch');
 const n=60,p=e.blood_alloc(n*8,16)>>>0;if(!p)throw Error('Legacy allocation failed');let b=new Float64Array(e.memory.buffer,p,n);
 const counts={pageSteps:0,decisions:0,callbacks:0},ids=['stuck','down','copies','ago','both','his'];
 const names=['STUCK','DOWN','COPIES','AGO','BOTH','HIS'];
 const sound={4:'hop',5:'mouse',7:'ding',8:'pop',9:'wheels',14:'creak',16:'click',21:'engine',22:'aim',24:'save',25:'thud'};
 const speech={2:'again',3:'flee',6:'mouse',10:'drag',13:'roof',15:'tidy',18:'past',19:'past2'};
 const cause={11:'redLine',12:'box',17:'past',20:'apart',27:'click',28:'saw'};
 function fill(s,id){if(b.buffer!==e.memory.buffer)b=new Float64Array(e.memory.buffer,p,n);
  const body=s.body??{};b[0]=id;b[1]=s.time??0;b[2]=body.x;b[3]=body.y;b[4]=body.vx;b[5]=body.vy;b[6]=+!!body.onGround;b[7]=s.save??0;b[8]=s.heading??0;b[9]=s.clock??0}
 function cmd(op,...args){for(let i=0;i<args.length;i++)b[i+10]=args[i];counts.decisions++;const z=e.escape_legacy(op,p,n);if(z<0)throw Error('Bad legacy frame');return z}
 function fx(s){const a=[];for(let j=40;j<54&&b[j];j++)a.push(b[j]);for(const q of a){if(sound[q])s.play(sound[q]);else if(speech[q])s.say(speech[q]);else if(cause[q])s.break(cause[q]);else if(q===1)s.win();else if(q===23)s.shake=4;else if(q===26)s.shake=8;else throw Error('Unknown legacy effect '+q)}}
 const cache=new WeakMap(),ignore={jumped:false,landed:false};
 function flying(s,k){fill(s,-1);return !!cmd(1,k.index,k.movedAt,0,0,0,0)}
 function pos(s,k,places,axis){const goal=places[k.index],from=places[k.index-1]??goal;fill(s,-1);cmd(1,k.index,k.movedAt,goal.x,goal.y,from.x,from.y);return b[axis]}
 function key(s,k,places,reach=150,id=-1){fill(s,id);const pt=places[k.index];cmd(2,k.index,k.movedAt,pt.x,pt.y,+(k.index===places.length-1),reach);k.index=b[10];k.movedAt=b[11];fx(s)}
 function gap(s,d,idx){fill(s,1);const l=d.DOWN_LINES[idx];cmd(9,l.from,0,l.draggedTo??NaN,s.attempt.draggedAt[idx]);return b[30]}
 function door(s,d,idx){const a=s.attempt.pressedAt,buttons=d.AGO_DOORS[idx].buttons;let latest=-Infinity;for(const ix of buttons){if(a[ix]===-1){latest=-1;break}latest=Math.max(latest,a[ix])}fill(s,3);cmd(18,latest);return b[30]}
 function playing(s,d,i){const r=d.RECORDINGS[i];fill(s,3);return !!cmd(15,r.fromSave,s.attempt.trail.length,r.ticks)}
 function isHole(s,i){fill(s,5);return !!cmd(23,s.attempt.holeAt[i])}
 function doorClosed(s,i){fill(s,4);return !!cmd(20,i,s.attempt.doorOpenedAt[i])}
 const ex={
 isKeyFlying:flying,runawayKeyX:(s,k,v)=>pos(s,k,v,30),runawayKeyY:(s,k,v)=>pos(s,k,v,31),stepRunawayKey:key,
 roomHelper(k,d){if(k==='doorBottom')return(s,i)=>door(s,d,i);if(k==='gapLeft')return(s,i)=>gap(s,d,i);if(k==='isRecordingPlaying')return(s,i)=>playing(s,d,i);if(k==='isAtDoor')return(body,x)=>{fill({body},4);return !!cmd(19,x)};if(k==='isDoorClosed')return doorClosed;if(k==='isHole')return isHole;throw Error('Unknown room helper '+k)}
 };
 function wrapPage(page,d,deps={}){
  if(cache.has(page))return cache.get(page);const id=ids.indexOf(page.id);if(id<0)throw Error('Unknown legacy page '+page.id);
  const lk=d[names[id]+'_LAYOUT'],keys=d[names[id]+'_KEYS'],locks=d.LOCKS;
  const bound={...page,
   step(s){const a=s.attempt,k=s.kept,bo=s.body;let lockCount=0,atEnd=false;counts.pageSteps++;
    for(let j=0;;j++){const act=e.escape_legacy_order(id,j,+(s.state==='playing'));if(!act)break;counts.callbacks++;fill(s,id);
     if(act===1){if(cmd(0))s.say(page.id)}
     else if(act===2){if(globalThis.EscapeTraps.stepRoomHazards(s,lk,id===4?[bo,a.second]:[bo]))return}
     else if(act===3){key(s,a.key,keys,id===0?170:id===1?190:150,id)}
     else if(act===4){globalThis.EscapeTraps.stepRoomSaves(s,lk.saves)}
     else if(act===10){s.moving=true;cmd(3,a.popupAt,+a.popupHeard,+a.popupClosed);a.popupAt=b[10];a.popupHeard=!!b[11];a.popupClosed=!!b[12];fx(s)}
     else if(act===11){for(let i=0;i<d.DOWN_LINES.length;i++){const l=d.DOWN_LINES[i];cmd(6,l.y,l.from,l.draggedTo??NaN,l.to,+l.red,a.draggedAt[i]);a.draggedAt[i]=b[15];fx(s)}}
     else if(act===12){cmd(7,a.ceiling);a.ceiling=b[10];fx(s)}
     else if(act===13){lk.saves.forEach((v,i)=>{fill(s,id);if(cmd(8,v.y))s.reachSave(i+1)})}
     else if(act===14){const held=k.copies.some(q=>cmd(10,q.x,q.y));cmd(11,a.gate,+held);a.gate=b[10];fx(s)}
     else if(act===15){deps.shots(s,a.shots,d.COPIES_THROWERS,(x,y)=>lk.blocks.some(o=>x>o.left&&x<o.right&&y>o.top&&y<o.bottom))}
     else if(act===16){const cp=k.copies.find(q=>cmd(12,q.x));const gone=cmd(13,+k.tidied,a.tidiedAt,a.tidying??NaN,cp?.number??NaN);
      k.tidied=!!b[10];a.tidiedAt=b[11];a.tidying=Number.isNaN(b[12])?null:b[12];if(gone){const num=b[30];k.copies=k.copies.filter(c=>c.number!==num);a.tidying=null}fx(s)}
     else if(act===17){if(s.moving)a.trail.push(bo.x,bo.y)}
     else if(act===18){d.AGO_BUTTONS.forEach((v,i)=>{cmd(14,a.pressedAt[i],v.x,v.y,v.doneAt);a.pressedAt[i]=b[10];fx(s)})}
     else if(act===19){d.RECORDINGS.forEach((v,i)=>{if(playing(s,d,i)){cmd(16,a.trail.x(v.ticks),a.trail.y(v.ticks));fx(s)}})}
     else if(act===20){cmd(17);fx(s)}
     else if(act===21){globalThis.EscapeBlood.moveBody(a.second,s.buttons,s.solids.items,s.now,1/120,{minX:0,maxX:7000},ignore)}
     else if(act===22){d.BOTH_DOORS.forEach((x,i)=>{fill(s,id);if(cmd(21,a.doorOpenedAt[i],x,a.second.x)){a.doorOpenedAt[i]=s.time;fx(s);s.reachSave(i+1)}})}
     else if(act===23){cmd(22,a.second.x,+a.second.onGround);fx(s)}
     else if(act===24){
      lockCount=k.locksBroken.filter(Boolean).length;
      if(cmd(24,lockCount,a.keyDroppedAt)){a.target=null;a.sawAt=null;a.keyDroppedAt=b[11];fx(s);atEnd=true;continue}
      const how=cmd(25,a.nextClickAt,+!!a.target,lockCount,a.target?.at??-1);
      if(how===1){a.target={x:b[30],y:b[31],at:s.time};fx(s)}
      if(how===2){const target=a.target;a.target=null;a.nextClickAt=b[30];a.lastClick={x:target.x,y:target.y,at:s.time};fx(s);
       for(let i=0;i<a.holeAt.length;i++){if(cmd(26,target.x,target.y,i))a.holeAt[i]=s.time}
       locks.forEach((l,i)=>{if(cmd(27,l.x,l.y,target.x,target.y,+k.locksBroken[i])){
        k.locksBroken[i]=true;a.lockBrokenAt[i]=s.time;fx(s);s.say(({1:'lock1',3:'lock3',5:'lock5'})[k.locksBroken.filter(Boolean).length])}});
       cmd(28,target.x,target.y);fx(s)
      }
     }else if(act===25&&!atEnd){if(cmd(29,lockCount)){a.sawAt={x:b[30],y:b[31]};fx(s)}}
    }
   },
   aimCamera(s,target){fill(s,id);cmd(30,id===4?s.attempt.second.x:s.attempt?.direction??0);target.x=b[30];target.y=b[31]},
   progress(s){fill(s,id);cmd(31,id===4?s.attempt.second.x:id===5?s.kept.locksBroken.filter(Boolean).length:s.attempt?.key?.index??0,+(s.state==='won'));return b[30]},
   addSolids(s,ss){
    lk.blocks.forEach((q,i)=>ss.add(7000+i,q.left,q.right,q.top,q.bottom,q.oneWay));
    if(id===0){fill(s,id);const q=d.STUCK_POPUP;if(cmd(5,s.attempt.popupAt))ss.add(4000,q.left,q.right,q.top,q.bottom)}
    else if(id===1){d.DOWN_LINES.forEach((v,i)=>{if(!v.red&&Math.abs(v.y-s.body.y)<=900){ss.add(1000+2*i,-10,v.from,v.y,v.y+30);ss.add(1001+2*i,v.to,970,v.y,v.y+30)}})}
    else if(id===2){for(const q of s.kept.copies)ss.add(9000+q.number,q.x-17,q.x+17,q.y-38,q.y);ss.add(8000,d.GATE.from,d.GATE.to,-600,s.attempt.gate)}
    else if(id===3){d.AGO_DOORS.forEach((q,i)=>{const h=door(s,d,i);if(h>-500)ss.add(8000+i,q.from,q.to,-600,h)})}
    else if(id===4){d.LANES.forEach((v,i)=>ss.add(1000+i,v.from,v.to,v.y,v.y+v.depth));
      d.BOTH_DOORS.forEach((x,i)=>{if(doorClosed(s,i))ss.add(8000+i,x,x+d.BOTH_DOOR_WIDTH,-400,485)})}
    else if(id===5){for(let i=0;i<d.TILES;i++)if(!isHole(s,i))ss.add(1000+i,i*100,(i+1)*100,440,1140)}
   }
  };
  if(id===0){bound.adjustButtons=(s,keys)=>{fill(s,id);cmd(4,s.attempt.direction,s.body.wall);s.attempt.direction=b[30];keys.left=b[30]<0;keys.right=b[30]>0}}
  if(id===1){bound.movement=s=>{fill(s,id);const canJump=!!cmd(32,0,+s.buttons.jump);return {canJump,maxFall:b[30],gravity:1500,minX:0,maxX:960}}}
  if(id===2){bound.onBreak=(s,cause)=>{if(cause!=='hole')s.kept.copies=[...s.kept.copies,{x:s.body.x,y:s.body.y,number:s.breaks}].slice(-3)}}
  cache.set(page,bound);return bound
 }
 const api={...ex,wrapPage,counts,memoryBytes:()=>e.memory.buffer.byteLength};globalThis.EscapeLegacy=api;return api
}
