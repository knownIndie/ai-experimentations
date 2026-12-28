// Bridge the renderer's existing slot objects and stage effects into Blood.
// The wasm decides conditionals, timing, prediction, trajectories and contact.
export async function initShots(src){
 const bytes=typeof src==='string'||src instanceof URL?await(async()=>{const r=await fetch(src);if(!r.ok)throw Error('Shots HTTP '+r.status);return r.arrayBuffer()})():src;
 const e=(await WebAssembly.instantiate(bytes,{})).instance.exports;e.__wasm_call_ctors?.();if(!e.escape_throw||!e.escape_orb||!e.escape_leaper)throw Error('Shots ABI mismatch');
 const n=25,p=e.blood_alloc(n*8,16)>>>0;if(!p)throw Error('Shots allocation failed');let b=new Float64Array(e.memory.buffer,p,n);
 const counts={ticks:0,throwers:0,slots:0};
 function fill(s,z,t){if(b.buffer!==e.memory.buffer)b=new Float64Array(e.memory.buffer,p,n);b[0]=s.time;b[1]=s.now;b[2]=s.body.x;b[3]=s.body.y;b[4]=s.body.vx;b[5]=t.from;b[6]=t.to;b[7]=t.x;b[8]=t.y;b[9]=t.leap?.from??NaN;b[10]=t.leap?.to??NaN;b[12]=z.leapsAt;b[13]=z.leavesAt}
 function shotAge(s,q){return s.time-q.thrownAt}
 function shotX(q,age){return e.escape_mark(q.x,q.vx,age)} function shotY(q,age){return e.escape_mark(q.y,q.vy,age)}
 function leaperAt(s,z,t){fill(s,z,t);const q=e.escape_leaper(p,n);if(q===-1)throw Error('Shots pose frame');return q?null:{x:b[14],y:b[15]}}
 function stepShots(s,z,throwers,isWall){counts.ticks++;
  for(const t of throwers){counts.throwers++;fill(s,z,t);if(e.escape_throw(p,n)===-1)throw Error('Shots frame');z.leapsAt=b[12];z.leavesAt=b[13];
   for(let j=18;j<n&&b[j];j++){switch(b[j]){case 1:s.play('creak');break;case 2:s.play('hop');break;case 3:s.play('thud');break;case 4:{const q=z.flying[z.next];q.flying=true;q.x=b[14];q.y=b[15];q.vx=b[16];q.vy=b[17];q.thrownAt=s.time;z.next=(z.next+1)%z.flying.length;s.play('throw');break}case 5:s.shake=5;break;case 6:s.play('aim');break;default:throw Error('Unknown shots event')}}}
  for(let j=0;j<z.flying.length;j++){const q=z.flying[j];if(!q.flying)continue;counts.slots++;const age=shotAge(s,q),x=shotX(q,age),y=shotY(q,age),res=e.escape_orb(age,x,y,s.body.x,s.body.y,+!!isWall(x,y));
   if(res===1||res===2){if(res===1)s.play('splat');z.splats[j]={x,at:s.time};q.flying=false}else if(res===3){s.break('cross');return}}
 }
 const api={stepShots,leaperAt,shotAge,shotX,shotY,counts,counters:counts,memoryBytes:()=>e.memory.buffer.byteLength};globalThis.EscapeShots=api;return api;
}
