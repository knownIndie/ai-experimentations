// The JS side serializes the public stage's arrays and reconstructs objects.
// The Blood module decides eligibility, ordering, matching, cooldown, trap.
(function(root){
'use strict';
const habits=['lands','jumps','runs'], kinds=['tips','saw','drop'];
async function initEscapeOverseer(source){
  const bytes=typeof source==='string'||source instanceof URL
    ? await fetch(source).then(r=>{if(!r.ok)throw Error('Overseer binary HTTP '+r.status);return r.arrayBuffer()})
    : source;
  const e=(await WebAssembly.instantiate(bytes,{})).instance.exports;
  e.__wasm_call_ctors?.();
  for(const k of ['escape_possible_lessons','escape_learn','escape_adaptive_trap'])if(typeof e[k]!=='function')throw Error('Incompatible Overseer ABI');
  const slots=[{p:0,n:0},{p:0,n:0},{p:0,n:0},{p:0,n:0}];
  function allot(i,n) {
    const s=slots[i];
    if(n>s.n){
      const size=Math.max(32,n,s.n*2),p=e.blood_alloc(size*8,16)>>>0;
      if(!p)throw Error('Overseer input allocation');
      if(s.p)e.blood_free(s.p,s.n*8);s.p=p;s.n=size;
    }
    return s.p;
  }
  function write(i,v){let p=allot(i,v.length);new Float64Array(e.memory.buffer,p,v.length).set(v);return p}
  function view(i,n){return new Float64Array(e.memory.buffer,slots[i].p,n)}
  function wireLayout(v){
    const {floors,traps,saves,keys,hunt,carryBack,throwers,takeover,boxFrom,redPlaces}=v;
    const a=[floors.at(-1).to,takeover??-Infinity,boxFrom??Infinity,hunt?1:0,hunt?.from??0,hunt?.to??0,carryBack?1:0,carryBack?.from??0,carryBack?.distance??0,keys.at(-1)];
    if(!Number.isFinite(a[0]))throw Error('Invalid adaptive layout end');
    for(const f of floors)a.push(1,f.from,f.to,f.y,0);
    for(const t of traps)a.push(2,t.from,t.to,t.kind==='paste'?1:0,0);
    for(const s of saves)a.push(3,s,0,0,0);
    for(const t of throwers){a.push(4,t.x,0,0,0);if(t.leap)a.push(5,t.leap.from,t.leap.to,0,0);}
    for(const p of redPlaces)a.push(6,p.from,p.to,0,0);
    return a;
  }
  function wireTrace(t){if(!t)return [NaN,0];const a=[t.from,t.steps.length];for(const s of t.steps)a.push(s.x,s.inAir?1:0);for(const x of t.landings)a.push(x);return a}
  function lesson(habit,from,to){if(!habits[habit])throw Error('Invalid Blood Overseer result');return {habit:habits[habit],kind:kinds[habit],from,to}}
  let selections=0,learnCalls=0,changes=0;
  function possibleLessons(layout){
     const a=wireLayout(layout),p=write(0,a);let n=1+9*Math.max(0,Math.ceil((a[0]-320)/40));
     let ptr=allot(3,n),count=e.escape_possible_lessons(p,a.length,ptr,n);
     if(count<0||1+3*count>n)throw Error('Invalid Overseer candidate count');
     selections++;
     const out=view(3,n),res=[];
     for(let i=0;i<count;i++){const k=1+i*3;res.push(lesson(out[k],out[k+1],out[k+2]));}
     return res;
  }
  function learn(watch,layout,track,startX){
     const a=wireLayout(layout),first=wireTrace(watch.lives.at(-1)),next=wireTrace(track);
     const ap=write(0,a),fp=write(1,first),np=write(2,next),qp=write(3,[watch.calm,watch.red,watch.lesson?habits.indexOf(watch.lesson.habit):-1,watch.lesson?.from??0,watch.lesson?.to??0,startX]);
     const outcome=e.escape_learn(ap,a.length,fp,first.length,np,next.length,qp,6);
     if(outcome<0||outcome>3)throw Error('Invalid Overseer lesson state');
     learnCalls++;
     const q=view(3,6);watch.calm=q[0];watch.red=q[1];
     watch.lives=[...watch.lives.slice(-1),track];
     if(outcome===2){watch.lesson=null;watch.lives=[];}
     else if(outcome===3){watch.lesson=lesson(q[2],q[3],q[4]);}
  }
  function changeTraps(traps,l){
     const k=kinds.indexOf(l.kind);if(k<0)throw Error('Unknown adaptive lesson '+l.kind);
     const p=allot(3,4),r=e.escape_adaptive_trap(k,l.from,l.to,p,4);
     if(r!==0)throw Error('Invalid adaptive trap result');
     changes++;const out=view(3,4);return [...traps,{kind:kinds[out[0]],from:out[1],to:out[2],y:out[3]}]
  }
  return root.EscapeOverseer=Object.freeze({possibleLessons,learn,changeTraps,get candidateCalls(){return selections},get learnCalls(){return learnCalls},get changeCalls(){return changes},get calls(){return selections+learnCalls+changes},get memoryBytes(){return e.memory.buffer.byteLength}});
}
root.initEscapeOverseer=initEscapeOverseer;
})(globalThis);
