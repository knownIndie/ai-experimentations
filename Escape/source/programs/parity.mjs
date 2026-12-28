// Differential oracle: shipped public JS, not a rewritten mirror of the port.
// Usage: node programs/parity.mjs /path/to/original/public/release
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
const root=process.argv[2],dir=path.dirname(fileURLToPath(import.meta.url)),where='../web/';
const files=fs.readdirSync(root,{recursive:true}).filter(p=>path.basename(p).startsWith('__common-713ee')&&p.endsWith('.js'));assert.equal(files.length,1);
const defs=new Map(),mods=new Map();const ctx=vm.createContext({console,__d:(fn,id,dependencies)=>defs.set(id,{fn,dependencies})});vm.runInContext(fs.readFileSync(path.join(root,files[0]),'utf8'),ctx);
function req(id){if(mods.has(id))return mods.get(id).exports;let d=defs.get(id);if(!d)throw Error('Unmapped oracle '+id);let m={exports:{}};mods.set(id,m);d.fn(ctx,req,v=>req(v).default||req(v),req,m,m.exports,d.dependencies);return m.exports;}
const orig=req(950);
const code=fs.readFileSync(path.join(dir,where,'programs-adapter.js'),'utf8');
const {initEscapePrograms}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const b=await initEscapePrograms(fs.readFileSync(path.join(dir,where,'programs.wasm')));
let checks=0,scalars=0,maxError=0,maxAt=null,kinds=[];
let seed=317;function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
function collect(f){const v=[];f((...args)=>v.push(args));return v;}
for(const kind of orig.PROGRAM_KINDS){kinds.push(kind);for(let c=0;c<15;c++){
 let config={kind,x:13.2,y:213.1,width:354+13*c,height:183+5*c,seconds:[.1,.7,2,3.6,7][c%5],text:['find your own way',' show  spaces ','a👨‍🚀b c','a '.repeat(100)][c%4]};
 if(c%3)Object.assign(config,{wipes:.7,stays:1+c/10,red:(c%5)+1,holds:c%4,closes:1.3,stopsAt:.55,wanders:c%2===1,style:c%5,rise:16,space:17+c,letter:14,dx:91,dy:-40});
 const times=[-100000,-.001,0,.02,.021,.4,.65,.7,.9,1,1.2,1.3,1.55,2,2.7,3.1,4.3,11.88,120,...Array.from({length:300},()=>random()*53)];
 for(const s of times){let t=Math.max(0,s)+.375;for(const hazard of [false,true]){
  const a=collect(v=>hazard?orig.eachDanger(config,s,v):orig.eachPiece(config,s,t,v));
  const n=collect(v=>hazard?b.dangers(config,s,v):b.pieces(config,s,t,v));
  let loc=kind+' config '+c+' t '+s+' '+(hazard?'dangers':'pieces');
  assert.equal(n.length,a.length,loc+' piece count');checks++;
  a.forEach((r,i)=>r.forEach((val,k)=>{scalars++;if(typeof val==='boolean'){assert.equal(n[i][k],val,loc);return;}let d=Math.abs(n[i][k]-val);if(d>maxError){maxError=d;maxAt=loc+'/'+i+'/'+k;}assert(d<1e-7,loc+' delta '+d+' got '+n[i][k]+' wanted '+val);}));
 }}
}}
console.log(JSON.stringify({kinds,checks,scalars,maxError,maxAt,wasmCalls:b.calls+b.dangerCalls},null,2));

// Fixed-step mini-stage. Private sources are not needed or copied.
// Passing --things additionally exercises every supplemental program & actions.
let kindList=[...kinds];
if(process.argv.includes('--things')){
 const src=fs.readFileSync(path.join(dir,where,'things-adapter.js'),'utf8');
 const mod=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 await (mod.initEscapeThings||globalThis.initEscapeThings)(fs.readFileSync(path.join(dir,where,'things.wasm')));
 kindList.push(...Object.keys(orig.THINGS));
}
let init=999;function rng(){init=(Math.imul(1664525,init)+1013904223)>>>0;return init/4294967296;}
const config=kindList.map((kind,i)=>({kind,x:(i%5)*120,y:(i%4)*64,width:180+i%7*19,height:72+i%6*19,seconds:.3+(i%7)*.2,red:i%6,holds:i%3,notice:i%2?undefined:50,dx:160,dy:-130,style:i%3,text:'stateful tests',turn:i%3}));
const origTimes=config.map(()=>-1),portTimes=origTimes.slice();
function stage(base){return {...base,events:[],body:{...base.body},play(k){this.events.push(k);},break(k){this.events.push('break:'+k);this.state='broken';},touches(l,t,r,b,m=3){return this.body.x+14-m>l && this.body.x-14+m<r && this.body.y-m>t && this.body.y-44+m*2<b;}}}
function list(){return {items:[],add(id,l,r,t,b,one=false){this.items.push([id,l,r,t,b,one])},addLedge(id,l,r,t){this.add(id,l,r,t,t+18,true)}}}
let solidChecks=0,lifeChecks=0;
for(let n=0;n<1973;n++){
 if(n%271===0){origTimes.fill(-1);portTimes.fill(-1);}
 const i=n%config.length,p=config[i],on=rng()>.4,j=(n%2===0?1:-1)*rng()*7;
 const obj={time:(n%271)/120,now:n/120,state:n%11===0?'broken':'playing',breaks:Math.floor(n/63),body:{x:n%3===0?p.x+j:rng()*660-150,y:n%3===0?p.y+j:rng()*330-80,vy:rng()*480-200,liftedAt:-1,coyote:0,standingOn:on?1000000+64*i:0,jumpCut:false,onGround:on}};
 const js=stage(obj),blood=stage(obj);
 orig.stepPrograms(js,config,origTimes);b.step(blood,config,portTimes);
 assert.deepEqual(portTimes,origTimes,'starts frame '+n);
 assert.deepEqual(blood.events,js.events,'signals frame '+n);
 for(const key in js.body)if(typeof js.body[key]==='number')assert(Math.abs(blood.body[key]-js.body[key])<1e-7,'body '+key+', frame '+n);else assert.equal(blood.body[key],js.body[key]);lifeChecks++;
 const a=list(),z=list();orig.addProgramSolids(a,config,origTimes,js.time);b.solids(z,config,portTimes,blood.time);
 assert.equal(z.items.length,a.items.length,'pool n '+n);for(let i=0;i<a.items.length;i++){const v=z.items[i],w=a.items[i];for(let j=0;j<5;j++){assert(Math.abs(v[j]-w[j])<1e-7,'solid '+i+','+j+' frame '+n);solidChecks++;}assert.equal(v[5],w[5]);}
}
console.log(JSON.stringify({lifecycleTicks:lifeChecks,programInstances:kindList.length,solidNumerics:solidChecks,bloodStartsChecked:b.startsChecked,bloodSolidRows:b.solidsAdded}));
