import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {initShots} from '../web/shots-adapter.js';
const root=process.argv[2];if(!root)throw Error('Usage: node shots/parity.mjs /path/to/pinned/public/export');const here=path.dirname(fileURLToPath(import.meta.url)),dir=path.join(root,'_expo/static/js/web'),markup=fs.readFileSync(path.join(root,'play/one/index.html'),'utf8'),defs=new Map(),cache=new Map();
for(const f of fs.readdirSync(dir).filter(n=>markup.includes(n)))for(const l of fs.readFileSync(path.join(dir,f),'utf8').split('\n'))if(l.startsWith('__d(')&&l.endsWith(');'))Function('__d',l)((fn,id,deps)=>defs.set(id,{fn,deps}));
function req(id){if(cache.has(id))return cache.get(id);const q=defs.get(id);if(!q)throw Error('missing module '+id);const m={exports:{}};cache.set(id,m.exports);q.fn(globalThis,req,null,null,m,m.exports,q.deps);return m.exports}
const orig=req(935),bodyMath=req(931),bytes=fs.readFileSync(path.join(here,'../web/shots.wasm')),blood=await initShots(bytes);
const report={scenarios:0,pairedTicks:0,poseComparisons:0,effects:{},wasmBytes:bytes.length,wasmSha256:crypto.createHash('sha256').update(bytes).digest('hex')};
function stage(){return {now:0,time:0,body:{x:0,y:0,vx:0},events:[],shake:0,since(t){return t===-1?-1:this.time-t},play(id){this.events.push(id)},break(q){this.events.push('break:'+q)},touches(...params){return bodyMath.touches(this.body,...params)}}}
for(let c=0;c<30;c++){let a=stage(),b=stage(),za=orig.createShots(),zb=orig.createShots();const throws=[{x:350,y:265,from:-290,to:1600},{x:610,y:165,from:200,to:900}];if(c%3) throws.push({x:870,y:160,from:200,to:1400,leap:{from:360,to:1090}});const offset=[0,.08,.19][c%3];
 for(let tick=0;tick<1700;tick++){const t=tick/120,k=40+c*11;const px=200+450*(Math.sin(t*.8+c)*.8+.8),py=420-Math.abs(Math.sin(t*.9+c*0.1))*k,maxV=c%4===3?0:160;
  for(const s of [a,b]){s.events=[];s.time=t;s.now=t+offset;s.body={x:px,y:py,vx:Math.cos(t*.8+c)*maxV}}
  const wall=(x,y)=>c%5===0?false:(x>770&&x<820||y>430);
  orig.stepShots(a,za,throws,wall);blood.stepShots(b,zb,throws,wall);try{assert.deepEqual(zb,za);assert.deepEqual(b.events,a.events);assert.equal(b.shake,a.shake)}catch(e){console.error('c,tick',c,tick);throw e}
  for(const h of throws){const old=orig.leaperAt(a,za,h),newPt=blood.leaperAt(b,zb,h);if(old){assert.ok(Math.abs(newPt.x-old.x)<1e-12&&Math.abs(newPt.y-old.y)<1e-12)}else assert.equal(newPt,null);report.poseComparisons++}
  for(const v of a.events)report.effects[v]=(report.effects[v]||0)+1;report.pairedTicks++}report.scenarios++}
console.log(JSON.stringify({...report,wasmCounters:blood.counts},null,2));
