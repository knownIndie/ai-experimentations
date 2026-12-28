// Thin bridge: all geometry and body decisions come from the Blood WASM exports.
(function(root){
'use strict';
const kinds=['stairs','pillars','block','tower','switch','dots','swing','feed','ticker','resize','stack','menu','banner','leak','falls','lift','spring','belt','fan','portal','spikes','surprise','saws','press','bars','beam','mines','rain','shock','axe','clock','bug','flyer','zip'];
const ids=new Map(kinds.map((x,i)=>[x,i]));
async function initEscapeThings(source){
  const input=typeof source==='string'||source instanceof URL
    ? await fetch(source).then(r=>{if(!r.ok)throw Error('Things WASM '+r.status);return r.arrayBuffer()})
    : source;
  const e=(await WebAssembly.instantiate(input,{})).instance.exports;
  e.__wasm_call_ctors?.();
  for(const k of ['escape_thing_pieces','escape_thing_dangers','escape_thing_meta','escape_thing_action'])if(typeof e[k]!=='function')throw Error('Missing Blood things export '+k);
  let cap=512, out=e.blood_alloc((1+cap*5)*8,16)>>>0;
  const pp=e.blood_alloc(15*8,16)>>>0, bp=e.blood_alloc(9*8,16)>>>0;
  if(!pp||!bp||!out)throw Error('Things allocation failed');
  let buffer, p, a, b;
  let pieceCalls=0,dangerCalls=0,metaCalls=0,actionCalls=0;
  function views(){if(buffer!==e.memory.buffer){buffer=e.memory.buffer;p=new Float64Array(buffer,pp,15);a=new Float64Array(buffer,out,1+cap*5);b=new Float64Array(buffer,bp,9)}}
  function place(v){views();p[0]=v.x;p[1]=v.y;p[2]=v.width;p[3]=v.height;p[4]=v.seconds;p[5]=v.stays??NaN;p[6]=v.style??0;p[7]=v.red??0;p[8]=v.dx??NaN;p[9]=v.dy??NaN;p[10]=v.rise??NaN;p[11]=v.notice??NaN;p[12]=v.size??NaN;p[13]=v.turn??0;p[14]=v.spot??NaN;}
  function id(kind){const n=ids.get(kind);if(n===undefined)throw Error('Unsupported Blood thing '+kind);return n}
  function has(kind){return ids.has(kind)}
  function output(kind,v,since,time,visit,danger){
    const which=id(kind);place(v);
    function execute(){
      if(danger){dangerCalls++;return e.escape_thing_dangers(which,pp,15,since,out,1+cap*5)}
      pieceCalls++;return e.escape_thing_pieces(which,pp,15,since,time,out,1+cap*5)
    }
    let count=execute();
    if(count<0)throw Error('Invalid Blood thing geometry');
    if(count>cap){
      const next=e.blood_alloc((1+count*5)*8,16)>>>0;
      if(!next)throw Error('Things allocation failed');
      e.blood_free(out,(1+cap*5)*8);cap=count;out=next;buffer=null;views();
      count=execute();
      if(count<0||count>cap)throw Error('Unstable Blood thing geometry');
    }
    // Visit can cause an onBreak callback. Snapshot to avoid nested host call
    // clobbering the output buffer, including during synchronous callbacks.
    const rows=a.slice(1,1+count*5);
    for(let i=0;i<rows.length;i+=5){
      if(danger)visit(rows[i],rows[i+1],rows[i+2],rows[i+3]);
      else visit(rows[i],rows[i+1],rows[i+2],rows[i+3],!!rows[i+4]);
    }
  }
  function pieces(v,since,time,visit){output(v.kind,v,since,time,visit,false)}
  function dangers(v,since,visit){output(v.kind,v,since,0,visit,true)}
  function meta(v,mode){place(v);metaCalls++;return e.escape_thing_meta(id(v.kind),pp,15,mode)}
  function act(stage,v){
    place(v);const body=stage.body;
    b[0]=body.x;b[1]=body.y;b[2]=body.vy;b[3]=body.onGround?1:0;b[4]=body.standingOn;b[5]=body.coyote;b[6]=body.jumpCut?1:0;b[7]=body.liftedAt;b[8]=stage.now;
    actionCalls++;
    const event=e.escape_thing_action(id(v.kind),pp,15,bp,9);
    if(event<0)throw Error('Invalid Blood thing action');
    body.x=b[0];body.y=b[1];body.vy=b[2];body.onGround=!!b[3];body.standingOn=b[4];body.coyote=b[5];body.jumpCut=!!b[6];body.liftedAt=b[7];
    if(event===1)stage.play('jump');if(event===2)stage.play('ding');
  }
  const defs=kinds.map((kind,i)=>{
    const t={};
    if(i<4||i>=16&&i<=19)t.isStill=true;
    if(i<18)t.pieces=pieces;
    if(i<3)t.bottom=v=>meta(v,0);
    if(i===14||i===15)t.touchLasts=v=>meta(v,1);
    if(i===21)t.startsAt=v=>meta(v,2);
    if(i>=16&&i<=19)t.act=act;
    if(i>=20)t.dangers=dangers;
    return Object.freeze(t)
  });
  const thingOf=kind=>has(kind)?defs[id(kind)]:undefined;
  return root.EscapeThings=Object.freeze({has,pieces,dangers,thingOf,get pieceCalls(){return pieceCalls},get dangerCalls(){return dangerCalls},get metaCalls(){return metaCalls},get actionCalls(){return actionCalls},get calls(){return pieceCalls+dangerCalls+metaCalls+actionCalls},get memoryBytes(){return e.memory.buffer.byteLength},kinds:Object.freeze(kinds)});
}
root.initEscapeThings=initEscapeThings;
})(globalThis);
