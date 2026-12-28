// Compare the production floor builder to the new Blood world under changing
// trap solidity, moving bridges/floors and scrollbars. No fixtures copied out
// of the private game: synthetic level geometry, real unmodified JS algorithm.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';import crypto from 'node:crypto';
import {initWorld} from '../web/world-adapter.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),pub=process.argv[2];if(!pub)throw Error('Pass pinned original public web export');
const dir=path.join(pub,'_expo/static/js/web'),file=fs.readdirSync(dir).find(n=>n.startsWith('__common-713eea4d'));
const source=fs.readFileSync(path.join(dir,file),'utf8').split('\n').find(x=>x.endsWith('},945,[817,933,950,947,942,949,944,951]);'));
const b=fs.readFileSync(path.join(root,'web/world.wasm')),w=await initWorld(b);
const rules={cut:{thinFloor:true,addSolids:(ss,t,age)=>{if(age===1)ss.addLedge(15000,t.from,t.to,320);}},deep:{},other:{}};
const d={TRAPS:rules,isFloorGone:(s,t)=>t.gone,holesOf:a=>a.holes??[],floorOffset:(s,l,i)=>s.attempt.floorOffsets[i]||0,bridgeLook:(s,b)=>b?'there':'gone',scrollOffset:(s,l,i)=>s.attempt.scroll[i],addProgramSolids:ss=>ss.addLedge(19001,10,30,40),addStorySolids:(s,l,ss)=>ss.addLedge(19002,20,80,70),addHazardSolids:(s,l,ss)=>ss.addLedge(19003,100,140,260),addAmbushSolids:(s,l,ss)=>ss.addLedge(19004,360,400,40)};
const modules={817:{GROUND_Y:440},933:{SolidKind:{floor:1000,slab:2000,bridge:5000,scrollBar:6000}},947:d,950:d,942:d,949:d,944:d,951:d};
const m={exports:{}};Function('__d',source)((f,id,deps)=>f(globalThis,n=>modules[n],null,null,m,m.exports,deps));
const original=m.exports.addCourseSolids,make=()=>({rows:[],add(...r){this.rows.push([...r.slice(0,5),r[5]??false]);},addLedge(id,a,b,y){this.add(id,a,b,y,y+18,true)}});
let seed=182781;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),ri=n=>Math.floor(rng()*n);
let cases=0,rows=0;
for(let j=0;j<330;j++){
 const nf=1+ri(9),floors=[],traps=[],trapsInFloor=[],ambushes=[],draggedFloors=[],bridges=[],scrollBars=[];let from=-300;
 for(let i=0;i<nf;i++){
  const width=340+ri(500),to=from+width,y=i%3?440:430;floors.push({from,to,y});const member=[];const n=ri(4);
  for(let k=0;k<n;k++){const x=from+18+k*70;member.push(traps.length);traps.push({from:x,to:x+24,kind:k%2?'deep':'cut',triggeredAt:1,gone:false});}
  trapsInFloor.push(member);if(i%2===0)ambushes.push({holes:[{from:to-96,to:to-65}]});if(i%3===0)draggedFloors.push({floor:i});if(i%2)bridges.push({from:to-2,to:to+60});if(i%3===1)scrollBars.push({from:from+200,to:from+280});from=to+80;
 }
 const l={floors,traps,ambushes,draggedFloors,bridges,scrollBars,trapsInFloor},a={traps,bridges:bridges.map(()=>true),scroll:scrollBars.map(()=>0),floorOffsets:floors.map(()=>0),ambushes:true};const s={attempt:a,time:0,since:t=>t};
 for(let t=0;t<30;t++){if(t%4===0){for(const r of traps)r.gone=rng()<.3;for(const {floor}of draggedFloors)a.floorOffsets[floor]=rng()*13;for(let k=0;k<a.bridges.length;k++)a.bridges[k]=rng()<.6;for(let k=0;k<a.scroll.length;k++)a.scroll[k]=rng()*60;}
   const x=make(),b=make();original(s,l,x);w.addCourseSolids(s,l,b,d);assert.deepEqual(b.rows,x.rows);cases++;rows+=b.rows.length;
 }
}
console.log(JSON.stringify({source:'pinned unmodified release module 945, deterministic synthetic authored layouts',moduleSha256:crypto.createHash('sha256').update(b).digest('hex'),layouts:330,exactWorlds:cases,comparedColliderRows:rows,wasmBuilds:w.builds,cacheHits:w.cached},null,2));
