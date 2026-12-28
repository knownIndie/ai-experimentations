// Differential oracle: the unchanged, pinned public Metro release.
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
const root=process.argv[2],dir=path.dirname(fileURLToPath(import.meta.url)),where='../web/';
const files=fs.readdirSync(root,{recursive:true}).filter(p=>path.basename(p).startsWith('__common-713ee')&&p.endsWith('.js'));assert.equal(files.length,1);
const defs=new Map(),mods=new Map();const ctx=vm.createContext({console,__d:(fn,id,dependencies)=>defs.set(id,{fn,dependencies})});vm.runInContext(fs.readFileSync(path.join(root,files[0]),'utf8'),ctx);
function req(id){if(mods.has(id))return mods.get(id).exports;let d=defs.get(id);if(!d)throw Error('Unmapped oracle '+id);let m={exports:{}};mods.set(id,m);d.fn(ctx,req,v=>req(v).default||req(v),req,m,m.exports,d.dependencies);return m.exports;}
const orig=req(1864);
const code=fs.readFileSync(path.join(dir,where,'overseer-adapter.js'),'utf8');await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));const p=await globalThis.initEscapeOverseer(fs.readFileSync(path.join(dir,where,'overseer.wasm')));
let rng=2908;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};const int=n=>Math.floor(random()*n);
const json=o=>JSON.parse(JSON.stringify(o));let candidates=0,changes=0,checks=0,learns=0,retains=0,clears=0,habitCounts={lands:0,jumps:0,runs:0};
function layout(i){
  let end=1000+int(10000);
  let l={keys:[end+150],floors:[{from:-300,to:end,y:440}],redPlaces:[{from:0,to:end+30}],traps:[],saves:[],throwers:[]};
  if(i%3===0)return l;
  if(i%5===0)l.floors=[{from:-300,to:end/3,y:i%2?440:500},{from:end/3+210,to:end,y:440}];
  if(i%3===1)l.redPlaces=[{from:300,to:end/4},{from:end/2,to:end+30}];
  if(i%7===0)l.takeover=200+int(end/3);
  if(i%8===0)l.boxFrom=end-500;
  if(i%9===0)l.hunt={from:int(end/2),to:end/2+500};
  if(i%11===0)l.carryBack={from:int(end/2)+100,distance:250};
  l.saves=Array.from({length:int(5)},()=>int(end/40)*40);
  l.traps=Array.from({length:int(7)},()=>{let from=int(end/40)*40;return {kind:['paste','saw','drop'][int(3)],from,to:from+160,y:440}});
  l.throwers=Array.from({length:int(3)},()=>{let x=int(end);return {x,leap:i%3===1?{from:x-400,to:x+200}:undefined}});
  return l;
}
function trace(start,xEnd,mood){
 const steps=[],landings=[];for(let x=start+20;x<=xEnd;x+=20){const inAir=mood===1?true:mood===2?false:random()>.6;steps.push({x,inAir});if(mood===0&&int(10)<3)landings.push(x+(random()-.5)*30);}
 return {from:start,steps,landings,landedAt:0};
}
for(let i=0;i<300;i++){
 const l=layout(i),expect=json(orig.possibleLessons(l)),actual=p.possibleLessons(l);
 assert.deepEqual(actual,expect,'candidate eligibility '+i);candidates+=actual.length;
 const a={lives:[],calm:0,red:0,lesson:null},b=json(a);const end=l.floors.at(-1).to;
 let start=120;
 for(let n=0;n<28;n++){
   if(n%11===10)start+=200;
   const track=trace(start,end-int(600),Math.floor(n/4)%3),restart=n%13===12?start+50:start;
   orig.learn(a,l,track,restart);p.learn(b,l,track,restart);
   assert.deepEqual(json(b),json(a),'watch decisions '+i+'/'+n);checks++;
   if(b.lesson){
      if(b.red===2){learns++;habitCounts[b.lesson.habit]++;}else retains++;
      assert.deepEqual(json(orig.changeTraps(l.traps,b.lesson)),p.changeTraps(l.traps,b.lesson));changes++;
   }
   if(b.calm===0&&b.lives.length===0)clears++;
 }
}
assert(learns>0&&retains>0&&clears>0&&Object.values(habitCounts).every(v=>v>0));
console.log(JSON.stringify({layouts:p.candidateCalls,candidates,watchTransitions:p.learnCalls,changes,learns,retains,clears,habitCounts,memoryBytes:p.memoryBytes},null,2));
