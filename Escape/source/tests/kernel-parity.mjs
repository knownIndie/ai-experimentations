import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const src=process.argv[2];if(!src)throw new Error('Usage: node tests/kernel-parity.mjs <original public export checkout>');
const bundles=path.join(src,'_expo/static/js/web');
const html=fs.readFileSync(path.join(src,'play/one/index.html'),'utf8');
const use=[...fs.readdirSync(bundles)].filter(x=>html.includes(x));
const modules=new Map(), memo=new Map();
const srcmod=(factory,id,deps)=>modules.set(id,{factory,deps});
let bodyId=null;
for(const name of use) {
  const lines=fs.readFileSync(path.join(bundles,name),'utf8').split('\n');
  for(const line of lines){
    if(!line.startsWith('__d(')||!line.endsWith(');'))continue;
    if (line.includes('shortJumpShare')&&line.includes('Object.defineProperty(e,"moveBody"')) {
      Function('__d',line)((f,id,d)=>{bodyId=id;srcmod(f,id,d)});
    } else if(line.includes('Object.defineProperty(e,"clamp"')||line.includes('Object.defineProperty(e,"NO_SOLID"')){Function('__d',line)(srcmod)}
  }
}
assert(bodyId!==null,'Pinned release body module not found');
function usemod(id){
  if(memo.has(id))return memo.get(id);const {factory,deps}=modules.get(id);const module={exports:{}};
  factory(globalThis,usemod,null,null,module,module.exports,deps);memo.set(id,module.exports);return module.exports;
}
const original=usemod(bodyId);
await import(path.join(base,'web/blood-kernel.js'));
const wasmBytes=fs.readFileSync(path.join(base,'web/movement.wasm'));
const blood=await globalThis.initEscapeBlood(wasmBytes);
const dt=1/120;
const rect=(id,left,right,top,bottom,oneWay=false)=>({id,left,right,top,bottom,oneWay});
const props=['x','y','vx','vy','onGround','standingOn','solidX','solidY','facing','jumpBuffer','coyote','liftedAt','jumpCut','landedAt','landingSpeed','wall','jumps','lowest'];
let equalSteps=0, touchesChecks=0, jumps=0, lands=0;let maxErr=0;
function trace(seed, scene, shouldCheck=true){
  let prng=seed>>>0; const rnd=()=>((prng=Math.imul(1664525,prng)+1013904223>>>0)/4294967296);
  const orig=original.createBody(20,200);const other={...orig};
  const lists=[rect(1,-150,95,200,380),rect(2,120,240,200,450),rect(3,245,270,135,415),rect(4,70,170,150,166,true),rect(5,170,230,90,103),rect(6,275,650,205,600),rect(7,550,720,160,178,true)];
  if(scene===1){for(let i=0;i<150;i++){const x=900+16*i;lists.push(rect(i+30,x,x+24,190+i%5*9,340,i%4===0))}}
  let jump=false,dir=1;
  for(let tick=0;tick<1600;tick++){
    const now=tick*dt;lists[3].top=150+Math.sin(now)*30; lists[3].left=70+Math.sin(now*3)*12;
    const old=jump;if(tick%13===0)jump=rnd()<.53;if(tick%89===0)dir=rnd()<.67?1:-1;
    const key={left:dir<0,right:dir>0,jump,jumpPressed:jump&&!old};
    const ev1={},ev2={};
    const movement={minX:-80,maxX:1850,canJump:tick%271!==14,gravity:tick%477>391?810:1880,
     speed:tick%329>278?400:332,maxFall:1010};
    original.moveBody(orig,key,lists,now,dt,movement,ev1);
    blood.moveBody(other,key,lists,now,dt,movement,ev2);
    if(shouldCheck) {
      for(const k of props){let err=0;if(typeof orig[k]==='number'&&typeof other[k]==='number')err=Math.abs(orig[k]-other[k]);else if(orig[k]!==other[k])err=Infinity;
        if(err>1e-10 || !Number.isFinite(err)) throw Error('Diverged '+JSON.stringify({seed,tick,k,orig:orig[k],blood:other[k],err}));maxErr=Math.max(maxErr,err);}
      assert.equal(ev1.landed,ev2.landed);assert.equal(ev1.jumped,ev2.jumped);
      if(ev2.landed)lands++;if(ev2.jumped)jumps++;
      for(let j=0;j<3;j++){const p=lists[(tick*3+j)%lists.length],margin=j===0?3:j===1?0:8;
        assert.equal(original.touches(orig,p.left,p.top,p.right,p.bottom,margin),blood.touches(other,p.left,p.top,p.right,p.bottom,margin));touchesChecks++;}
      equalSteps++;
    }
    if(orig.y>550){const newb=original.createBody(20,200);Object.assign(orig,newb);Object.assign(other,newb)}
  }
}
for(let s=0;s<30;s++){trace(10923+s*1777,s%2)}
const sorted=x=>[...x].sort((a,b)=>a-b),pct=(a,p)=>sorted(a)[Math.floor((a.length-1)*p)];
// This is a body-kernel benchmark including JS->Wasm marshaling. It is not a frame rate
// and does not stand in for full replay, paint, audio, DOM work or physical input latency.
function workload(size){
 const S=[rect(9,-1e6,1e6,220,420)];
 for(let i=1;i<size;i++)S.push(rect(i+10,1400+i*23,1410+i*23,180,240,i%6===0));
 return S;
}
const repeats=13,rounds=8000;
function bench(f,ss){
 const b=original.createBody(24,220),ev={},keys={left:false,right:true,jump:false,jumpPressed:false},m={minX:-1000,maxX:1100};
 const st=performance.now();
 for(let i=0;i<rounds;i++){keys.right=i%600<300;keys.left=!keys.right;keys.jump=i%141<52;keys.jumpPressed=i%141===0;f(b,keys,ss,i*dt,dt,m,ev)}
 return (performance.now()-st)*1000/rounds;
}
const micro=[];
for(const n of [8,48,160]){const ss=workload(n),A=[],B=[];for(let i=0;i<6;i++){bench(original.moveBody,ss);bench(blood.moveBody,ss)}
 for(let i=0;i<repeats;i++){if(i%2===0){A.push(bench(original.moveBody,ss));B.push(bench(blood.moveBody,ss))}else{B.push(bench(blood.moveBody,ss));A.push(bench(original.moveBody,ss))}}
 micro.push({solids:n,repeats,stepsPerSample:rounds,unit:'microseconds_per_step',jsMedian:pct(A,.5),bloodMedian:pct(B,.5),jsP95:pct(A,.95),bloodP95:pct(B,.95),jsDivBlood:pct(A,.5)/pct(B,.5)});
}
// More representative: reconstruct all solids each simulated step just as
// Stage.updateSolids() does (same numbers and same insertion order in all arms).
// The only optimization in the third arm is direct persistent-memory storage.
const SolidList=usemod(933).SolidList;
const PackedList=blood.solidClass(SolidList);
const worldMicro=[];
for (const size of [8,48,160]){
  const rows=workload(size),arms=['js','packedAfter','direct'];
  function timed(arm){
    const list=arm==='direct'?new PackedList():new SolidList(), fn=arm==='js'?original.moveBody:blood.moveBody;
    const b=original.createBody(24,220),evt={},keys={left:false,right:true,jump:false,jumpPressed:false},opts={minX:-1000,maxX:1100};
    const start=performance.now();
    for(let i=0;i<rounds;i++){
      list.clear();
      for(let j=0;j<rows.length;j++){const r=rows[j],dy=j===1?(i%300)*.01:0;list.add(r.id,r.left,r.right,r.top+dy,r.bottom+dy,r.oneWay);}
      keys.right=i%600<300;keys.left=!keys.right;keys.jump=i%141<52;keys.jumpPressed=i%141===0;
      fn(b,keys,arm==='direct'?list:list.items,i*dt,dt,opts,evt);
    }
    return (performance.now()-start)*1000/rounds;
  }
  for(let i=0;i<4;i++)for(const a of arms)timed(a);
  const times={js:[],packedAfter:[],direct:[]};
  for(let s=0;s<repeats;s++)for(let i=0;i<3;i++){let a=arms[(i+s)%3];times[a].push(timed(a))}
  const m=Object.fromEntries(arms.map(a=>[a,pct(times[a],.5)])),p=Object.fromEntries(arms.map(a=>[a,pct(times[a],.95)]));
  worldMicro.push({solids:size,unit:'us_per_world_rebuild_plus_step',jsMedian:m.js,jsObjectsThenWasmMedian:m.packedAfter,directWasmWorldMedian:m.direct,p95:p,jsDivDirect:m.js/m.direct,oldBridgeDivNew:m.packedAfter/m.direct});
}
// Isolate kernel execution from per-tick marshaling; inputs and collision
// records match the full-bridge workload above. The timing difference also
// includes JS wrapper/counter overhead, not just memory copies.
const raw=(await WebAssembly.instantiate(wasmBytes,{})).instance.exports;raw.__wasm_call_ctors?.();
const bp=raw.blood_alloc(31*8,16),sp=raw.blood_alloc(160*6*8,16),bb=new Float64Array(raw.memory.buffer,bp,31),ss=new Float64Array(raw.memory.buffer,sp,160*6);
const fields=['x','y','vx','vy','onGround','standingOn','solidX','solidY','facing','jumpBuffer','coyote','liftedAt','jumpCut','landedAt','landingSpeed','wall','jumps'];
function rawBench(rows) {
 const obj=original.createBody(24,220);bb.fill(0);fields.forEach((k,i)=>bb[i]=+obj[k]);
 bb[24]=dt;bb[25]=332;bb[26]=1880;bb[27]=1010;bb[28]=1;bb[29]=-1000;bb[30]=1100;
 rows.forEach((r,i)=>ss.set([r.id,r.left,r.right,r.top,r.bottom,+r.oneWay],i*6));
 const st=performance.now();for(let i=0;i<rounds;i++){
   bb[20]=+(i%600<300);bb[19]=1-bb[20];bb[21]=+(i%141<52);bb[22]=+(i%141===0);bb[23]=i*dt;
   raw.escape_move(bp,31,sp,rows.length*6);
 } return {us:(performance.now()-st)*1000/rounds,end:Array.from(bb.slice(0,17))};
}
const boundary=[];
for(const size of [8,48,160]){
 const rows=workload(size),a=[],b=[];let last;for(let i=0;i<6;i++){rawBench(rows);bench(blood.moveBody,rows);}
 for(let i=0;i<repeats;i++){if(i%2===0){last=rawBench(rows);a.push(last.us);b.push(bench(blood.moveBody,rows));}else{b.push(bench(blood.moveBody,rows));last=rawBench(rows);a.push(last.us);}}
 const body=original.createBody(24,220),ev={},k={};for(let i=0;i<rounds;i++){k.right=i%600<300;k.left=!k.right;k.jump=i%141<52;k.jumpPressed=i%141===0;original.moveBody(body,k,rows,i*dt,dt,{minX:-1000,maxX:1100},ev);}
 assert.deepEqual(last.end,fields.map(f=>+body[f]),'raw kernel benchmark performed different work');
 const rawUs=pct(a,.5),bridgeUs=pct(b,.5);boundary.push({solids:size,unit:'us/tick',rawWasmPlusFiveInputSlotsMedian:rawUs,fullJsToWasmMedian:bridgeUs,incrementalBridgeUs:bridgeUs-rawUs,rawP95:pct(a,.95),fullP95:pct(b,.95)});
}
const result={boundary,worldMicro,jsSource:'deployed original module',originalBodyMetroID:bodyId,runtime:process.version,wasmBytes:wasmBytes.length,wasmSha256:crypto.createHash('sha256').update(wasmBytes).digest('hex'),equalSteps,touchesChecks,jumps,lands,maxErr,micro};
console.log(JSON.stringify(result,null,2));
