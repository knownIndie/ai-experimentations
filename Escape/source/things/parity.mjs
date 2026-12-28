import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=process.argv[2];if(!source)throw Error('Usage: node things/parity.mjs PINNED_PUBLIC_RELEASE');
const files=path.join(source,'_expo/static/js/web');
const html=fs.readFileSync(path.join(source,'play/one/index.html'),'utf8');
const common=fs.readdirSync(files).find(x=>x.startsWith('__common-')&&html.includes(x));
assert(common,'original published common bundle not found');
const modules=new Map(),memo=new Map();
let oracleId;
for(const line of fs.readFileSync(path.join(files,common),'utf8').split('\n')){
  if(!line.startsWith('__d(')||!line.endsWith(');'))continue;
  Function('__d',line)((f,id,d)=>{modules.set(id,{f,d});if(line.includes('Object.defineProperty(e,"thingOf"'))oracleId=id});
}
assert(oracleId!==undefined,'original things module missing');
function use(id){if(memo.has(id))return memo.get(id);const {f,d}=modules.get(id);const mod={exports:{}};f(globalThis,use,null,null,mod,mod.exports,d);memo.set(id,mod.exports);return mod.exports}
const oracle=use(oracleId);
await import(path.join(base,'web/things-adapter.js'));
const bytes=fs.readFileSync(path.join(base,'web/things.wasm'));
const blood=await globalThis.initEscapeThings(bytes);
assert.deepEqual(blood.kinds,oracle.THING_KINDS);
let seed=4133;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
let checks=0,fields=0,maxErr=0;
const cmp=(a,b,label)=>{
 assert.equal(a.length,b.length,label+' length '+JSON.stringify([a,b]));
 for(let j=0;j<a.length;j++){
   if(typeof a[j]==='number'){
     const err=Math.abs(a[j]-b[j]);maxErr=Math.max(maxErr,err);
     assert(err<=1e-7,label+' field '+j+' '+JSON.stringify([a,b])+' err '+err);
   }else assert.deepEqual(a[j],b[j],label+' field '+j);
   fields++;
 }
 checks++;
};
function stage(body,now){
 const sounds=[];return {now,body,sounds,play:s=>sounds.push(s),touches:(l,t,r,b,p=3)=>body.x+14-p>l&&body.x-14+p<r&&body.y-p>t&&body.y-44+2*p<b};
}
const report={};
for(const kind of blood.kinds){
 const o=oracle.thingOf(kind), n=blood.thingOf(kind);assert.equal(!!o.isStill,!!n.isStill,kind+' isStill');
 for(const k of ['pieces','dangers','bottom','touchLasts','startsAt','act'])assert.equal(typeof n[k],typeof o[k],kind+' property '+k)
 const before=checks;
 for(let i=0;i<1200;i++){
   const p={kind,x:rnd()*800-400,y:rnd()*300-120,width:50+rnd()*800,height:60+rnd()*520,seconds:.1+rnd()*8};
   for(const [k,v] of Object.entries({stays:rnd()*3,style:i%4,red:i%7,dx:rnd()*300-150,dy:rnd()*300-150,rise:rnd()*340,notice:rnd()*240,size:rnd()*160,turn:i%43,spot:rnd()}))if(rnd()<.5)p[k]=v;
   const since=i%13===0?-1:i%11===0?0:rnd()*50,time=rnd()*50;
   const desc=kind+' i='+i+' '+JSON.stringify({p,since,time});
   if(o.pieces){const a=[],b=[];o.pieces(p,since,time,(...v)=>a.push(...v));n.pieces(p,since,time,(...v)=>b.push(...v));cmp(a,b,desc+' pieces')}
   if(o.dangers){const a=[],b=[];o.dangers(p,since,(...v)=>a.push(...v));n.dangers(p,since,(...v)=>b.push(...v));cmp(a,b,desc+' dangers')}
   for(const k of ['bottom','touchLasts','startsAt'])if(o[k])cmp([o[k](p)],[n[k](p)],desc+' '+k);
   if(o.act){
     const body={x:p.x+rnd()*p.width,y:i%4===0?p.y:p.y+rnd()*p.height,vy:rnd()*1200-600,onGround:i%2===0,standingOn:42,coyote:4,jumpCut:false,liftedAt:time-.2};
     const s1=stage({...body},time),s2=stage({...body},time);
     o.act(s1,p,since);n.act(s2,p,since);
     cmp(Object.values(s1.body),Object.values(s2.body),desc+' act');assert.deepEqual(s2.sounds,s1.sounds,desc+' sounds');
   }
 }
 report[kind]={checks:checks-before};
}
console.log(JSON.stringify({oracleId,kinds:blood.kinds.length,checks,fields,maxErr,counters:{pieces:blood.pieceCalls,dangers:blood.dangerCalls,meta:blood.metaCalls,actions:blood.actionCalls},wasmBytes:bytes.length,wasmSha256:crypto.createHash('sha256').update(bytes).digest('hex'),report},null,2));
