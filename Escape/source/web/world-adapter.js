// The map is immutable. Keep one authored-data template and only replace
// state fields that can actually change. The actual collision segments and
// their insertion order are computed by Blood, not re-created in JS.
export async function initWorld(src){
 const bytes=typeof src==='string'||src instanceof URL?await fetch(src).then(r=>{if(!r.ok)throw Error('Blood world unavailable: '+r.status);return r.arrayBuffer();}):src;
 const e=(await WebAssembly.instantiate(bytes,{})).instance.exports;e.__wasm_call_ctors?.();
 if(typeof e.escape_world!=='function')throw Error('Missing Blood collision world');
 let cap=0,outCap=0,pp=0,op=0,p,o,buf=null,builds=0,ticks=0,staticHits=0;
 const layouts=new WeakMap();
 function ensure(n,k){
  if(n>cap||k>outCap){const nc=Math.max(cap,n),no=Math.max(outCap,k);const np=e.blood_alloc(nc*8,16)>>>0,nop=e.blood_alloc(no*8,16)>>>0;if(!np||!nop)throw Error('Collision geometry allocation failed');if(pp)e.blood_free(pp,cap*8);if(op)e.blood_free(op,outCap*8);pp=np;op=nop;cap=nc;outCap=no;buf=null;}
  if(!buf||!buf.byteLength){buf=e.memory.buffer;p=new Float64Array(buf,pp,cap);o=new Float64Array(buf,op,outCap);}
 }
 function prepare(l,d){
  const indices=l.trapsInFloor.flat(),holes=l.ambushes.flatMap(a=>d.holesOf(a));
  const nf=l.floors.length,nt=l.traps.length,nm=indices.length,nh=holes.length,nb=l.bridges.length,ns=l.scrollBars.length;
  const fi=6,ti=fi+nf*6,mi=ti+nt*4,hi=mi+nm,bi=hi+nh*2,si=bi+nb*3;
  const n=si+3*ns,k=2+6*(nf+2*nm+nf*nh+nb+ns),v=new Float64Array(n);v.set([nf,nt,nm,nh,nb,ns]);let off=0;
  l.floors.forEach((r,i)=>{const len=l.trapsInFloor[i].length;v.set([r.from,r.to,r.y,0,off,len],fi+i*6);off+=len;});v.set(indices,mi);
  holes.forEach((r,i)=>v.set([r.from,r.to],hi+i*2));l.bridges.forEach((r,i)=>v.set([r.from,r.to,0],bi+i*3));
  l.scrollBars.forEach((r,i)=>v.set([r.from,r.to,0],si+i*3));
  return {v,k,fi,ti,bi,si,nf,nt,nb,ns,geometry:null,activeTraps:null,dragged:l.draggedFloors.map((r,i)=>[r.floor,i])};
 }
 function addCourseSolids(s,l,ss,d){
  ticks++;let c=layouts.get(l);if(!c){c=prepare(l,d);layouts.set(l,c);}const {v,fi,ti,bi,si}=c,a=s.attempt;
  let changed=!c.geometry;
  function put(i,val){if(v[i]!==val){v[i]=val;changed=true;}}
  for(const [floor,i] of c.dragged){put(fi+floor*6+3,d.floorOffset(s,l,floor));}
  if(c.activeTraps!==a.traps){c.activeTraps=a.traps;for(let i=0;i<c.nt;i++){const t=a.traps[i];put(ti+i*4,t.from);put(ti+i*4+1,t.to);put(ti+i*4+3,+!!d.TRAPS[t.kind].thinFloor);}}
  for(let i=0;i<c.nt;i++)put(ti+i*4+2,+d.isFloorGone(s,a.traps[i]));
  for(let i=0;i<c.nb;i++)put(bi+i*3+2,+(d.bridgeLook(s,a.bridges[i])==='there'));
  for(let i=0;i<c.ns;i++)put(si+i*3+2,d.scrollOffset(s,l,i));
  if(changed){ensure(v.length,c.k);p.set(v);if(e.escape_world(pp,v.length,op,c.k)!==0)throw Error('Invalid authored collision world');const n=2+o[0]*6;
   if(!c.geometry||c.geometry.length<n)c.geometry=new Float64Array(c.k);c.geometry.set(o.subarray(0,n));builds++;
  }else staticHits++;
  const geom=c.geometry,mid=geom[1],end=geom[0];
  function emit(i){const j=2+i*6;ss.add(geom[j],geom[j+1],geom[j+2],geom[j+3],geom[j+4],!!geom[j+5]);}
  for(let i=0;i<mid;i++)emit(i);
  for(const t of a.traps)d.TRAPS[t.kind].addSolids?.(ss,t,s.since(t.triggeredAt));
  for(let i=mid;i<end;i++)emit(i);
  d.addProgramSolids(ss,l.programs,a.programsAt,s.time);d.addStorySolids(s,l,ss);d.addHazardSolids(s,l,ss);
  if(a.ambushes)d.addAmbushSolids(s,l,ss);
 }
 const spawnLayouts=new WeakMap(),gc=typeof FinalizationRegistry==='function'?new FinalizationRegistry(refs=>{for(const [p,b]of refs)e.blood_free(p,b);}):null;
 function spawnArrays(l){let c=spawnLayouts.get(l);if(c)return c;const refs=[];function arr(a){const n=a.length,b=Math.max(8,n*8),p=e.blood_alloc(b,16)>>>0;if(!p)throw Error('Spawn layout allocation');new Float64Array(e.memory.buffer,p,n).set(a);refs.push([p,b]);return [p,n];}
 c={floors:arr(l.floors.flatMap(f=>[f.from,f.to,f.y])),keys:arr(l.keys)};spawnLayouts.set(l,c);gc?.register(l,refs);return c;}
 const firstKey=(l,x)=>e.escape_start_key(...spawnArrays(l).keys,x);
 const aim=(l,place,mem)=>{const f=spawnArrays(l).floors,from=e.escape_ambush_aim(f[0],f[1],place.from,place.to,place.y,globalThis.EscapeBlood.course.usualReach(mem));if(from===-9000000000)throw Error('Invalid authored ambush floor');return {...place,from,to:from+84};};
 const life=(op,a,b)=>e.escape_life_value(op,a,b);
 const api={addCourseSolids,firstKey,aim,life,get ticks(){return ticks},get builds(){return builds},get cached(){return staticHits},get memoryBytes(){return e.memory.buffer.byteLength}};
 globalThis.EscapeWorld=api;return api;
}
