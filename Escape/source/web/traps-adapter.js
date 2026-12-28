import {courseBindings} from './trap-course.js';
// Data binding only. Every trap/hazard state transition, geometry decision,
// timer gate and side-effect choice is made by the compiled Blood module.
export async function initTraps(source) {
  const bytes = (typeof source==='string'||source instanceof URL)
    ? await (async()=>{const r=await fetch(source);if(!r.ok)throw Error('Blood traps: HTTP '+r.status);return r.arrayBuffer()})()
    : source;
  const e=(await WebAssembly.instantiate(bytes,{})).instance.exports;
  for(const symbol of ['escape_trap','escape_floor','escape_pretend','escape_trap_solid','escape_deal','escape_hazard'])
    if(typeof e[symbol]!=='function')throw Error('Missing Blood trap ABI: '+symbol);
  e.__wasm_call_ctors?.(); const n=25, p=e.blood_alloc(n*8,16)>>>0;
  if(!p) throw Error('Cannot allocate Blood trap frame');
  let b=new Float64Array(e.memory.buffer,p,n);
  const kinds=['cut','tips','window','weight','paste','crack','drop','saw','feint','highSaw','gate','catcher','infected','creep','fuse','source','ambush','swap','badSave'];
  const ids=Object.fromEntries(kinds.map((name,i)=>[name,i]));
  const snd={1:'mouse',3:'pop',4:'creak',5:'thud',6:'shing',7:'ding',8:'crack',9:'wheels',10:'aim',11:'save',13:'click',14:'slam',16:'engine',17:'chug',40:'win',42:'hop'};
  const cause={30:'spikes',31:'weight',32:'saw',33:'gate',34:'red',35:'lie',36:'badSave',37:'deleted',38:'hole'};
  const counts={courseCalls:0,trapCalls:0,hazardCalls:0,solids:0,cases:0};
  function mem(){if(b.buffer!==e.memory.buffer)b=new Float64Array(e.memory.buffer,p,n)}
  function events(s){
    // Snapshot before dispatch: a user-defined page callback may re-enter a bridge.
    const first=b[18], second=b[19],third=b[20],fourth=b[21],fifth=b[22],sixth=b[23],seventh=b[24];
    if(first){dispatch(s,first);if(second){dispatch(s,second);if(third){dispatch(s,third);if(fourth){dispatch(s,fourth);if(fifth){dispatch(s,fifth);if(sixth){dispatch(s,sixth);if(seventh)dispatch(s,seventh)}}}}}}
  }
  function dispatch(s,code){
    if(snd[code])s.play(snd[code]);else if(cause[code])s.break(cause[code]);
    else if(code===2)s.say('mouse');else if(code===41)s.win();else if(code>=43&&code<=47)s.say(['again','flee','bridge','hunt','take'][code-43]);else if(code===12)s.shake=5;else if(code===15)s.shake=Math.max(3,s.shake);else throw Error('Unknown Blood trap effect '+code);
  }
  function load(t){
    b[0]=ids[t.kind];b[1]=t.from;b[2]=t.to;b[3]=t.middle;b[4]=t.y;b[5]=t.index;b[6]=t.noticeFrom;
    b[7]=t.triggeredAt;b[8]=t.raisedAt;b[9]=+t.heardFirst;b[10]=+t.heardSecond;
  }
  function stepTraps(s,ts){
    counts.trapCalls++;mem();
    for(const t of ts) {
      load(t);
      b[11]=s.body.x;b[12]=s.body.y;b[13]=+s.body.onGround;b[14]=s.body.standingOn;b[15]=s.time;
      // This is an environment query: authoring a trap on moving geometry
      // means a present program collider must support it at its anchor.
      b[16]=(!t.onProgram || s.solids.items.some(q=>q.id>=1000000&&Math.abs(q.top-t.y)<1&&q.left<=t.middle&&q.right>=t.middle))?1:0;
      if(e.escape_trap(p,n)!==0)throw Error('Failed Blood trap step');
      counts.cases++; t.triggeredAt=b[7];t.raisedAt=b[8];t.heardFirst=!!b[9];t.heardSecond=!!b[10];events(s);
    }
  }
  function addTrapSolids(solids,t,age){mem();load(t);counts.solids++;if(e.escape_trap_solid(p,n,age))solids.add(b[18],b[19],b[20],b[21],b[22])}
  const TRAPS=Object.fromEntries(kinds.map(k=>[k,Object.freeze({
    thinFloor:['cut','crack','catcher'].includes(k),madeByMouse:['cut','window','paste','drop','feint','gate'].includes(k),
    ...(['window','weight'].includes(k)?{addSolids:addTrapSolids}:{})
  })]));
  function raw(k,s,body){b[0]=k;b[5]=s.time;b[6]=s.now;b[7]=body.x;b[8]=body.y}
  function run(){counts.hazardCalls++;const z=e.escape_hazard(p,n);if(z<0)throw Error('Failed Blood hazard step');return z}
  function stepCourseHazards(s,{hazards:h}){const st=s.attempt.hazards;if(!h||!st)return;mem();
    for(const o of h.roofs){raw(0,s,s.body);b[1]=o.from;b[2]=o.to;b[3]=o.y;b[4]=o.rise;run();events(s)}
    for(const o of h.shutters){raw(1,s,s.body);loadShutter(o);run();events(s)}
    for(let i=0;i<h.stamps.length;i++){const o=h.stamps[i];raw(2,s,s.body);b[1]=o.x;b[2]=o.y;b[9]=st.stampsAt[i];run();st.stampsAt[i]=b[9];events(s)}
    for(let i=0;i<h.deletings.length;i++){const o=h.deletings[i];raw(3,s,s.body);b[1]=o.from;b[2]=o.to;b[3]=o.speed;b[9]=st.edges[i]??0;b[10]=st.beganAt[i];b[11]=+(st.edges[i]!==null);run();st.edges[i]=b[11]?b[9]:null;st.beganAt[i]=b[10];events(s)}
  }
  function loadShutter(o){b[1]=o.x;b[2]=o.y;b[3]=o.every;b[4]=o.open;b[17]=o.from}
  function addHazardSolids(s,{hazards:h},ss){if(!h)return;mem();for(let i=0;i<h.shutters.length;i++){const o=h.shutters[i];raw(4,s,s.body);loadShutter(o);if(run())ss.add(600+i,o.x,o.x+40,-560,b[19])}}
  function stepRoomHazards(s,room,bodies){mem();for(const body of bodies){
    for(const o of room.spikes){raw(5,s,body);b[1]=o.from;b[2]=o.to;b[3]=o.y;const c=run();if(c){dispatch(s,c);return true}}
    for(const o of room.saws){raw(6,s,body);b[1]=o.x;b[2]=o.y;b[3]=o.moveX;b[4]=o.moveY;b[17]=o.period;b[11]=o.radius;const c=run();if(c){dispatch(s,c);return true}}
    raw(7,s,body);b[1]=body.lowest??room.bottom;const c=run();if(c){dispatch(s,c);return true}
  }return false}
  const out={...courseBindings(e,p,n,()=>{mem();return b},events,counts),stepTraps,TRAPS,stepCourseHazards,stepRoomHazards,addHazardSolids,counts,
    isFloorGone:(s,t)=>!!e.escape_floor(ids[t.kind],s.since(t.triggeredAt)),
    looksGone:(s,t)=>!!e.escape_pretend(ids[t.kind],s.since(t.triggeredAt),t.raisedAt),
    deal:(deck,i,attempt)=>deck[e.escape_deal(deck.length,i,attempt)],
    memoryBytes:()=>e.memory.buffer.byteLength};
  globalThis.EscapeTraps=out;return out;
}
