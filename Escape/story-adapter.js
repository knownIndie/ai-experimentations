// The original renderer, editor and stage keep observing their existing JS
// object graph. Each branch about a file, guess, gate, save, corrupt surface
// or break in the story runs in Blood. JS dispatches the indicated effects.
export function bindStory(e,course){
 if(typeof e.escape_story_rule!=='function')throw Error('Missing Blood story ABI');
 const n=32,p=e.blood_alloc(n*8,16)>>>0;if(!p)throw Error('Story allocation failed');
 let q=new Float64Array(e.memory.buffer,p,n),ticks=0,ops=0;
 function field(s){if(!q.byteLength)q=new Float64Array(e.memory.buffer,p,n);q[0]=s.time;q[1]=s.body?.x??0;q[2]=s.body?.y??0;q[3]=+!!s.body?.onGround;q[4]=s.body?.standingOn??0;return q;}
 function run(k){ops++;const result=e.escape_story_rule(k,p,n);if(result<0)throw Error('Invalid story op');return result;}
 function fileGone(s,f){field(s);q[6]=f.goneAt;q[7]=f.backAt;run(1);return q[20];}
 function canBring(s,st,key){field(s);q[6]=+!!key.bringsMouse;q[7]=st.lostAt;q[8]=st.backAt;return !!run(12);}
 function hasFile(s,f){field(s);q[5]=f.goneAt;q[6]=f.backAt;return !!run(4);}
 function isKeyLit(s,key,st){return canBring(s,st,key)||key.brings.some(i=>hasFile(s,st.files[i]));}
 function gates(s,story,st,i){const g=story.gates[i],a=st.gates[i];field(s);q[5]=g.x;q[6]=g.waits;q[7]=+!!g.hurts;q[8]=+(story.loss?.gate===i);q[10]=a.shutAt;q[11]=a.droppedAt;q[12]=+a.heardOpen;q[13]=st.lostAt;q[14]=st.backAt;q[15]=s.attempt?.mood?.flickersUntil??-1;}
 function gateOpen(s,l,st,i){gates(s,l,st,i);run(7);return q[20];}
 function isHeld(s,l,st,i){gates(s,l,st,i);return !!run(8);}
 function files(s,l,st){
  for(const [i,o] of l.files.entries()){const f=st.files[i];field(s);
   q[5]=f.touchedAt;q[6]=f.goneAt;q[7]=f.backAt;q[8]=+f.isSafe;q[9]=o.goesAt??Infinity;q[10]=o.goesAfter??0;q[11]=+(o.goesAfter!==undefined);q[12]=i;
   const ev=run(0);f.touchedAt=q[5];f.goneAt=q[6];f.backAt=q[7];f.isSafe=!!q[8];if(ev===1)s.play('delete');else if(ev===2)s.play('creak');
  }
 }
 function undo(s,l,st){field(s);q[5]=l.undoKeys.length;run(2);const index=q[20],fresh=index!==st.onKey;
  st.onKey=index;const k=l.undoKeys[index];if(!k)return;
  const has=k.brings.some(i=>hasFile(s,st.files[i]));field(s);q[5]=+fresh;q[6]=+!!k.bringsMouse;q[7]=st.lostAt;q[8]=st.backAt;q[9]=+has;
  const ev=run(3);if(ev===1){s.play('click');return;}if(!(ev&2))return;
  st.keysAt[index]=s.time;s.play('undo');for(const i of k.brings){const f=st.files[i];field(s);q[5]=f.goneAt;if(run(17))f.backAt=s.time;}
  if(ev&4){st.backAt=s.time;s.play('tap');}
 }
 function guesses(s,l,st,mem){for(const [i,o] of l.guesses.entries()){const g=st.guesses[i];
  // Cached user history is consulted only while a guess can still lock.
  const expected=g.lockedAt===-1?mem(s.memory):0;field(s);q[5]=o.edge;q[6]=o.landing;q[7]=o.y??440;q[8]=g.lockedAt;q[9]=g.x;q[10]=+g.isKnown;q[11]=g.missedAt;q[12]=expected;q[13]=s.memory.reaches.length;
  const ev=run(5);g.lockedAt=q[8];g.x=q[9];g.isKnown=!!q[10];g.missedAt=q[11];
  if(ev&1){s.play('lock');s.say(ev&2?'guessKnown':'guessFirst');}else if(ev&4){s.break('guess');}else if(ev&8){s.play('glitch');s.say('guessMissed');}
 }}
 function stepStory(s,{story:l}){const st=s.attempt.story;if(!l||!st)return;ticks++;
  files(s,l,st);undo(s,l,st);
  for(let i=0;i<l.gates.length;i++){
   const g=st.gates[i];gates(s,l,st,i);const ev=run(6);g.shutAt=q[10];g.droppedAt=q[11];g.heardOpen=!!q[12];s.attempt.mood.flickersUntil=q[15];if(ev&1)s.play('slam');if(ev&2)s.play('wheels');if(ev&4)s.play('thud');
  }
  field(s);q[5]=l.loss?.at??Infinity;q[6]=st.lostAt;if(run(9)){st.lostAt=s.time;s.shake=6;s.play('glitch');s.play('slam');}
  for(const [i,r] of l.runs.entries()){field(s);q[5]=r.at;q[6]=st.runsAt[i];if(run(10)){st.runsAt[i]=s.time;s.play('glitch');}}
  const beat=l.beats.findIndex(b=>{field(s);q[5]=b.from;q[6]=b.to;q[7]=+!!b.whenLost;q[8]=s.attempt.tries;return !!run(11);});
  if(st.beat!==beat){st.beat=beat;if(l.beats[beat]?.taps)s.play('tap');}
  guesses(s,l,st,course.usualReach);
 }
 function addStorySolids(s,{story:l},ss){const st=s.attempt.story;if(!l||!st)return;
  l.files.forEach((o,i)=>{if(fileGone(s,st.files[i])<=0)ss.addLedge(100+i,o.x,o.x+o.width,o.y);});
  l.undoKeys.forEach((o,i)=>ss.add(300+i,o.x,o.x+84,o.y-34,o.y));
  l.gates.forEach((o,i)=>{const op=gateOpen(s,l,st,i);if(op<1)ss.add(400+i,o.x,o.x+34,-460,440-op*156);});
 }
 function corruptedBy(s,c,i){field(s);q[5]=s.attempt.corruptedAt[i];q[6]=c.seconds;run(13);return q[20];}
 function stepCorruptions(s,l,eachCorrupted){
  const times=s.attempt.corruptedAt;for(const [i,c] of l.corruptions.entries()){
   const type=c.on==='ground'?0:c.on==='save'?1:2;
   if(times[i]===-1){
    let begin=false;if(c.begins==='touch'){field(s);q[5]=type;q[6]=c.program??-1;q[7]=c.piece??-1;q[8]=c.y;q[9]=c.from;q[10]=c.to;begin=!!run(14);}
    if(c.begins==='near')eachCorrupted(s,l,c,(a,b)=>{field(s);q[5]=a;q[6]=b;q[7]=c.close;if(run(15))begin=true;});
    if(!begin)continue;times[i]=s.time;s.play('creak');
   }
   if(corruptedBy(s,c,i)<1)continue;
   eachCorrupted(s,l,c,(left,right,top,bottom)=>{field(s);q[5]=left;q[6]=right;q[7]=top;q[8]=type;q[9]=+(bottom!==undefined);q[10]=bottom??0;if(run(16))s.break('red');});
  }
 }
 return {fileGone,isKeyLit,gateOpen,isHeld,stepStory,addStorySolids,corruptedBy,stepCorruptions,get ticks(){return ticks},get operations(){return ops}};
}
