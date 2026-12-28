// Browser ABI only. Geometry, progress, collision and hazard decisions belong
// to the Blood module. Stage/Skia visitors keep the original public release API.
const kinds=['typing','download','answer','message','window','music','sort','file','step','piano','tabs','wheel','snake','scan','blink','saver','spam'];
const ids=new Map(kinds.map((k,i)=>[k,i]));
export async function initEscapePrograms(source) {
  let bytes=source;
  if(typeof source==='string'||source instanceof URL) {const res=await fetch(source);if(!res.ok)throw Error('Escape program binary unavailable: '+res.status);bytes=await res.arrayBuffer();}
  const {instance:{exports:e}}=await WebAssembly.instantiate(bytes,{});
  if(typeof e.escape_pieces!=='function'||typeof e.escape_dangers!=='function'||typeof e.escape_prepare!=='function'||typeof e.escape_pack_solids!=='function')throw Error('Incompatible Escape program ABI');
  e.__wasm_call_ctors?.();
  let pcap=0,opcap=0,pp=0,op=0,buffer=null,p,o,calls=0,dcalls=0;
  const wordCache=new Map();
  function reserve(i,n){if(i>pcap){let c=Math.max(i,Math.max(32,pcap*2));let v=e.blood_alloc(c*8,16)>>>0;if(!v)throw Error('Program input allocation');if(pp)e.blood_free(pp,pcap*8);pp=v;pcap=c;buffer=null;}if(n>opcap){let c=Math.max(n,Math.max(321,opcap*2));let v=e.blood_alloc(c*8,16)>>>0;if(!v)throw Error('Program output allocation');if(op)e.blood_free(op,opcap*8);op=v;opcap=c;buffer=null;}if(buffer!==e.memory.buffer){buffer=e.memory.buffer;p=new Float64Array(buffer,pp,pcap);o=new Float64Array(buffer,op,opcap);}}
  function run(hazard,place,since,time,visitor) {
    const id=ids.get(place.kind);
    if(id===undefined){
      if(!globalThis.EscapeThings?.has(place.kind))throw Error('Unmapped Blood program '+place.kind);
      return hazard?globalThis.EscapeThings.dangers(place,since,visitor):globalThis.EscapeThings.pieces(place,since,time,visitor);
    }
    let text=place.text??'',words=null;
    if(id===0){words=wordCache.get(text);if(!words){words=text.split(' ').map(w=>w.length);if(wordCache.size>=256)wordCache.clear();wordCache.set(text,words);}}
    const n=19+(words?.length??0);
    reserve(n,321);
    p[0]=place.x;p[1]=place.y;p[2]=place.width;p[3]=place.height;p[4]=place.seconds;
    p[5]=place.stays??(id===3?2:id===10?1.3:id===14?.7:0);p[6]=place.wipes??0;p[7]=place.closes??0;p[8]=place.stopsAt??1;
    p[9]=place.dx??0;p[10]=place.dy??0;p[11]=place.red??0;p[12]=place.holds??0;p[13]=place.style??0;p[14]=place.wanders?1:0;
    p[15]=place.rise??0;p[16]=place.letter??17;p[17]=place.space??40;p[18]=text.length;if(words)p.set(words,19);
    const execute=()=>hazard?e.escape_dangers(id,pp,n,since,op,opcap):e.escape_pieces(id,pp,n,since,time,op,opcap);
    let count=execute();if(count<0||!Number.isSafeInteger(count))throw Error('Invalid program geometry state');
    if(1+count*5>opcap){reserve(n,1+count*5);count=execute();}
    if(hazard)dcalls++;else calls++;
    if(!visitor)return count;
    for(let i=0,b=1;i<count;i++,b+=5){
      if(hazard)visitor(o[b],o[b+1],o[b+2],o[b+3]); else visitor(o[b],o[b+1],o[b+2],o[b+3],!!o[b+4]);
    }
  }
  // The origin stage provides callback sinks, not decisions. Thin borrowed
  // state buffers are reused between ticks; geometry has independent storage.
  const qp=e.blood_alloc(96,16)>>>0;if(!qp)throw Error('Program timer allocation');
  let qb=null,q,steps=0,packed=0;
  function state(){if(qb!==e.memory.buffer){qb=e.memory.buffer;q=new Float64Array(qb,qp,12);}return q;}
  function metaFor(p){if(ids.has(p.kind))return null;if(!globalThis.EscapeThings?.has(p.kind))throw Error('Unmapped Blood program '+p.kind);return globalThis.EscapeThings.thingOf(p.kind);}
  function retry(p,stage,meta){return meta?.startsAt?{...p,turn:e.escape_retry_turn(p.turn??0,stage.breaks,stage.state==='broken')} : p;}
  function step(stage,places,times){
    for(let ix=0;ix<places.length;ix++){
      const given=places[ix],meta=metaFor(given),p=retry(given,stage,meta);
      const q=state(), id=ids.get(p.kind)??-1, trigger=meta?.startsAt?.(p);
      q[0]=times[ix];q[1]=meta?.touchLasts?.(p)??-1;q[2]=stage.body.standingOn;q[3]=stage.body.x;
      q[4]=trigger??p.x;q[5]=p.notice??(id===7||id===12?130:300);q[6]=meta?.isStill?1:0;
      q[7]=p.text?.length??0;q[8]=p.seconds;q[9]=p.wipes??0;q[10]=trigger!==undefined?1:0;
      const flags=e.escape_prepare(id,ix,stage.time,qp,12);steps++;
      if(flags<0)throw Error('Invalid program lifecycle');times[ix]=q[0];if(!(flags&1))continue;
      if(flags&2)stage.play('mouse');if(flags&4)stage.play('ding');if(flags&8)stage.play('type');
      meta?.act?.(stage,p,times[ix]);const t=stage.time-times[ix];
      run(true,p,t,0,(l,top,r,b)=>{if(stage.touches(l,top,r,b))stage.break('red')});
      run(false,p,t,stage.time,(_,l,r,top,red)=>{if(red&&stage.touches(l+6,top-4,r-6,top+14))stage.break('red')});
    }
  }
  function solids(list,places,started,time){
    for(let ix=0;ix<places.length;ix++){
      const p=places[ix],start=started[ix],since=start===-1?-1:time-start,meta=metaFor(p);
      const bottom=meta?.bottom?.(p),fixed=bottom!==undefined;
      let count=0;
      if(!meta){count=run(false,p,since,time,null);}
      else {
        reserve(19,321);
        globalThis.EscapeThings.pieces(p,since,time,(part,l,r,t,red)=>{
          const b=1+count*5;
          if(b+4>=opcap){const old=o.slice(0,b);reserve(19,b+5);o.set(old);}
          o[b]=part;o[b+1]=l;o[b+2]=r;o[b+3]=t;o[b+4]=red?1:0;count++;
        });
      }
      o[0]=count;
      if(e.escape_pack_solids(ix,fixed,bottom??0,op,opcap)!==count)throw Error('Invalid program solids');
      packed+=count;
      for(let k=0,b=1;k<count;k++,b+=5)list.add(o[b],o[b+1],o[b+2],o[b+3],o[b+4],!fixed);
    }
  }
  const result={step,solids,get startsChecked(){return steps},get solidsAdded(){return packed},has:k=>ids.has(k),pieces:(p,s,t,v)=>run(false,p,s,t,v),dangers:(p,s,v)=>run(true,p,s,0,v),get calls(){return calls},get dangerCalls(){return dcalls},get memoryBytes(){return e.memory.buffer.byteLength}};
  globalThis.EscapePrograms=result;return result;
}
