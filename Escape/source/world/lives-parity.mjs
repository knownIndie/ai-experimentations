import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
import {initWorld} from '../web/world-adapter.js';
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dir=path.join(process.argv[2],'_expo/static/js/web');
const src=fs.readFileSync(path.join(dir,fs.readdirSync(dir).find(f=>f.startsWith('__common-713e'))),'utf8');
function factory(id,inputs,insertion='') {let line=src.split('\n').find(s=>s.includes('},'+id+',['));if(!line)throw Error('Pinned original missing');let m={exports:{}};if(insertion)line=line.replace('},'+id+',',';'+insertion+'},'+id+',');Function('__d',line)((f,_,d)=>f(globalThis,n=>inputs[n]||{},null,null,m,m.exports,d));return m.exports;}
const memory=factory(932,{});globalThis.EscapeBlood={course:{usualReach:memory.usualReach}};
factory(946,{818:{clamp:(x,l,h)=>x<l?l:x>h?h:x},932:memory},'globalThis._originalLifeHelpers={firstKey:A,aim:R}');
const world=await initWorld(fs.readFileSync(path.join(base,'web/world.wasm')));let keys=0,aims=0;
for(let i=0;i<120;i++){let end=0;const floors=Array.from({length:12},(_,j)=>{const from=end;end+=250+(i+j)%66;return {from,to:end,y:j%2?440:400}}),l={floors,keys:floors.map(f=>f.to-60)};
for(const _ of [-1,0,1,.01,2])for(const k of l.keys){const x=k-140+_;assert.equal(world.firstKey(l,x),globalThis._originalLifeHelpers.firstKey(l,x));keys++;}
for(let j=1;j<l.floors.length;j++){const g=l.floors[j],pl={kind:'ambush',from:g.from+11,to:g.to-11,y:g.y};for(const delta of [-40,0,44,155,276,340]){const mm={reaches:[delta,delta+6,delta-40]};
 assert.deepEqual(world.aim(l,pl,mm),globalThis._originalLifeHelpers.aim(l,pl,mm));aims++;}}}
console.log(JSON.stringify({source:'actual published release module 946 local helpers',exactRestartKeyComparisons:keys,exactAimedTrapComparisons:aims},null,2));
