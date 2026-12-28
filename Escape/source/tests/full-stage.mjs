// Real released Metro module factories. No DOM, renderer, private TypeScript,
// npm package, or approximate physics are substituted for either simulation.
// Optionally supply a directory of locally authorized winning input recordings.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import crypto from 'node:crypto';import {performance} from 'node:perf_hooks';import {fileURLToPath,pathToFileURL} from 'node:url';
const web=process.env.BENCH_WEB?path.resolve(process.env.BENCH_WEB):path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../web'), chunks=path.join(web,'_expo/static/js/web');
const spec=JSON.parse(fs.readFileSync(path.join(web,'experiment-build.json'))), factories=new Map();
for(const f of fs.readdirSync(chunks)){for(const l of fs.readFileSync(path.join(chunks,f),'utf8').split('\n')){
 if(!l.startsWith('__d(')||!l.endsWith(');'))continue;const m=l.match(/\},([0-9]+),\[/);if(m){const id=+m[1];factories.set(id,id===945 && process.env.AB_WORLD==='1'?l.replace('if(globalThis.EscapeLab.engine==="blood")return globalThis.EscapeWorld.addCourseSolids','if(globalThis.EscapeLab.engine==="blood" && globalThis.EscapeLab.world!==false)return globalThis.EscapeWorld.addCourseSolids'):l);}
}}
const originalFile=new Map();if(process.env.ORIGINAL_PUBLIC){const dir=path.join(process.env.ORIGINAL_PUBLIC,'_expo/static/js/web');
for(const f of fs.readdirSync(dir)){if(!fs.readdirSync(chunks).includes(f))continue;
for(const l of fs.readFileSync(path.join(dir,f),'utf8').split('\n')){const m=l.startsWith('__d(')&&l.endsWith(');')&&l.match(/\},([0-9]+),\[/);if(m)originalFile.set(+m[1],l);}}}
function metro(source){
 const map=new Map();
 function req(id){
  if(map.has(id))return map.get(id).exports;
  const l=source.get(id);if(!l)throw Error('Unresolved release module '+id);
  let fac,dependencies;Function('__d',l)((f,_id,d)=>{fac=f;dependencies=d;});
  let m={exports:{}};map.set(id,m);
  fac(globalThis,req,i=>{const a=req(i);return a.__esModule?a.default:a},i=>{const a=req(i);return a.__esModule?a:{...a,default:a}},m,m.exports,dependencies);return m.exports;
 }return req;
}
function loadMod(name){return import(pathToFileURL(path.join(web,name)))}
const bytes=n=>fs.readFileSync(path.join(web,n+'.wasm'));
await loadMod('blood-kernel.js');await globalThis.initEscapeBlood(bytes('movement'));
for(const [n,fn] of [['things','initEscapeThings'],['programs','initEscapePrograms'],['traps','initTraps'],['ambush','initAmbush'],['legacy','initLegacy'],['world','initWorld'],['shots','initShots'],['overseer','initOverseer']]){
 if(spec.modules.includes(n)){const m=await loadMod(n+'-adapter.js');const f=m[fn]||globalThis[fn]||Object.values(m).find(v=>typeof v==='function');if(typeof f!=='function')throw Error('Unbound '+n);await f(bytes(n));}}
const hashes=Object.fromEntries(fs.readdirSync(web).filter(x=>x.endsWith('.wasm')&&spec.modules.includes(x.slice(0,-5)))
 .map(x=>[x,crypto.createHash('sha256').update(fs.readFileSync(path.join(web,x))).digest('hex')]));
const lab=globalThis.EscapeLab={engine:'js'};
const J=metro(originalFile.size?originalFile:factories),B=metro(factories),origClass=J(890).Stage,jPages=J(872).ALL_PAGES;
lab.engine='blood';const bloodClass=B(890).Stage,bPages=B(872).ALL_PAGES;
const key=Array.from({length:8},(_,m)=>Object.freeze({left:!!(m&1),right:!!(m&2),jump:!!(m&4)}));
const ex=Uint8Array.from({length:3600},(_,i)=>i<90?0:i<210?2:i<258?6:i<290?2:i<320?1:i<360?5:i<660?2:i%334<276?(2+(i%115<22?4:0)):1);
let tests=jPages.map(p=>({id:p.id,kind:'exercise',inputs:ex}));
if(process.argv[2]){
 const dir=process.argv[2],r=JSON.parse(fs.readFileSync(path.join(dir,'original-win-inputs.json'))).records;
 for(const id of ['hop','up','run']){const f=path.join(dir,'solved-'+id+'.json');if(fs.existsSync(f))r.push(JSON.parse(fs.readFileSync(f)));}
 if(process.env.LEGACY_INPUTS){const used=new Set(r.map(o=>o.id));for(const f of JSON.parse(fs.readFileSync(process.env.LEGACY_INPUTS))){if(f.startAt!==0||!f.name.endsWith(', won')||used.has(f.page))continue;used.add(f.page);r.push({id:f.page,inputs:f.inputs.map(([m,n])=>[n,m])});}}
 for(const x of r){if(x.verifiedWin===false)continue;const seq=x.inputs.flatMap(([n,m])=>Array(n).fill(m));tests.push({id:x.id,kind:'recording',inputs:Uint8Array.from(seq)});}
}
const arms={js:{Class:origClass,pages:jPages},blood:{Class:bloodClass,pages:bPages}};if(process.env.AB_WORLD==='1'){if(!spec.modules.includes('world'))throw Error('A/B requires world module');arms.bloodWithoutWorld=arms.blood;}const names=Object.keys(arms);
function run(which,test){
 lab.engine=which==='js'?'js':'blood';lab.world=which!=='bloodWithoutWorld';const {Class,pages}=arms[which],p=pages.find(x=>x.id===test.id);if(!p)throw Error('Unknown route '+test.id);
 const s=new Class(p),bs=test.inputs,t=performance.now();
 for(let i=0;i<bs.length;i++){s.step(key[bs[i]]);s.sounds.length=0;s.lines.length=0;}
 return {ms:performance.now()-t,end:[s.body.x,s.body.y,s.body.vx,s.body.vy,s.body.jumps,s.save,s.breaks,s.state,s.brokenBy,s.clock,s.time,s.camera.x,s.camera.y]};
}
const reps=Math.max(3,+(process.env.SAMPLES||9)),times=Object.fromEntries(names.map(k=>[k,[]])),per={};
for(let rev=0;rev<2;rev++){for(const [i,test] of tests.entries()){for(let j=0;j<names.length;j++)run(names[(j+i+rev)%names.length],test);}}
let firstDiff=null,wins=0;let units=0;let maxFloat=0;
for(let round=0;round<reps;round++){
 const sum=Object.fromEntries(names.map(k=>[k,0]));for(const [i,test] of tests.entries()){
  const results={},k=test.id+' / '+test.kind;per[k]??=Object.fromEntries(names.map(k=>[k,[]]));
  for(let j=0;j<names.length;j++){const name=names[(j+i+round)%names.length];const r=run(name,test);results[name]=r;sum[name]+=r.ms;per[k][name].push(r.ms);}
  if(round===0){units+=test.inputs.length;const {js,blood}=results;if(results.bloodWithoutWorld)assert.deepEqual(blood.end,results.bloodWithoutWorld.end,'Cached vs original world endpoints diverged');
   for(let i=0;i<js.end.length;i++){let a=js.end[i],b=blood.end[i];if(typeof a==='number')maxFloat=Math.max(maxFloat,Math.abs(a-b));
    if(typeof a==='number'?!(Math.abs(a-b)<1e-8):a!==b){firstDiff??={id:test.id,kind:test.kind,field:i,original:a,blood:b};}}
   if(test.kind==='recording'&&js.end[7]==='won'&&blood.end[7]==='won')wins++;
  }
 }for(const name of names)times[name].push(sum[name]);
}
const pct=(a,p)=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*p)-1];
console.log(JSON.stringify({mode:'per release simulation only; no renderer, no audio, same-realm paired warmed alternating passes',
 jsBaseline:originalFile.size?'unpatched original release':'original JS branch of same Pages export',
 modules:spec.modules,hashes,release:spec.originalRelease,node:process.version,levels:jPages.length,fixtures:tests.length,fullWins:wins,
 ticksPerSample:units,samples:reps,firstFinalStateMismatch:firstDiff,maxEndFloatDelta:maxFloat,medianMs:Object.fromEntries(names.map(k=>[k,pct(times[k],.5)])),p95Ms:Object.fromEntries(names.map(k=>[k,pct(times[k],.95)])),withoutWorldDivWith:times.bloodWithoutWorld?pct(times.bloodWithoutWorld,.5)/pct(times.blood,.5):undefined,jsDivBlood:pct(times.js,.5)/pct(times.blood,.5),samplesMs:times,perRouteMedianMs:Object.fromEntries(Object.entries(per).map(([k,v])=>[k,[pct(v.js,.5),pct(v.blood,.5)]]))},null,2));
if(firstDiff)process.exitCode=1;
