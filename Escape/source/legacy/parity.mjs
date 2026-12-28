import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url'; import {initLegacy} from '../web/legacy-adapter.js'; import {initTraps} from '../web/traps-adapter.js'; import '../web/blood-kernel.js';
const here=path.dirname(fileURLToPath(import.meta.url)), publicRoot=process.argv[2];
if(!publicRoot) throw Error('Usage: node traps/parity.mjs /path/to/pinned/public/export');
const dir=path.join(publicRoot,'_expo/static/js/web');
const markup=fs.readFileSync(path.join(publicRoot,'play/one/index.html'),'utf8');
const defs=new Map(),cache=new Map();
const entryName=fs.readdirSync(dir).find(f=>f.startsWith('entry-')&&markup.includes(f));const entry=fs.readFileSync(path.join(dir,entryName),'utf8');
for(const f of fs.readdirSync(dir).filter(n=>markup.includes(n)||entry.includes(n))){
 for(const l of fs.readFileSync(path.join(dir,f),'utf8').split('\n')){
   if(l.startsWith('__d(')&&l.endsWith(');'))Function('__d',l)((fn,id,deps)=>defs.set(id,{fn,deps}));
 }
}
function req(id){if(cache.has(id))return cache.get(id);const q=defs.get(id);if(!q)throw Error('missing module '+id);const m={exports:{}};cache.set(id,m.exports);q.fn(globalThis,req,x=>{let o=req(x);return o.__esModule?o.default:o},req,m,m.exports,q.deps);return m.exports}
const bytes=fs.readFileSync(path.join(here,'../web/legacy.wasm')),legacy=await initLegacy(bytes);await initTraps(fs.readFileSync(path.join(here,'../web/traps.wasm')));await globalThis.initEscapeBlood(fs.readFileSync(path.join(here,'../web/movement.wasm')));
const proj=[['stuck',965,'stuckKey'],['down',964,'pageDown'],['copies',934,'copies'],['ago',963,'oneSecondAgo'],['both',941,'splitView'],['his',962,'hisTurn']];
const all=Object.fromEntries(proj.map(([id,no,key])=>{const d=req(no);const base=d[key];return[id,[base,legacy.wrapPage(base,d,{shots:req(935).stepShots})]]}));
const fixtures=process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3],'utf8')):[];
for(const [id] of proj)for(let startAt=0;startAt<all[id][0].starts.length;startAt++){
 let rng=93+startAt;const inputs=[];for(let j=0;j<65;j++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;inputs.push([(rng%3===0?1:2)|(rng%4===0?4:0),10+rng%35])}
 fixtures.push({page:id,startAt,inputs,name:'exploratory '+startAt})
}
const Stage=req(890).Stage,results={roomCount:6,comparisons:0,matchingTicks:0,wins:[],cases:[],wasmBytes:bytes.length,wasmSha256:crypto.createHash('sha256').update(bytes).digest('hex')};
function st(s){return [s.now,s.time,s.clock,s.stateTime,s.heading,s.shake,s.moving,s.body,s.buttons,s.camera,s.state,s.save,s.splits,s.breaks,s.brokenBy,s.kept,s.attempt,s.remains,s.sounds,s.lines,s.memory,s.page.progress(s)]}
for(const f of fixtures){const pair=all[f.page];if(!pair)continue;const a=new Stage(pair[0],f.startAt),b=new Stage(pair[1],f.startAt);let ticks=0;
 for(const [mask,repeat] of f.inputs)for(let j=0;j<repeat;j++){const btn={left:!!(mask&1),right:!!(mask&2),jump:!!(mask&4)};a.step(btn);b.step(btn);ticks++;
  const aa=st(a),bb=st(b);try{assert.deepEqual(aa,bb)}catch(err){console.log(f.name,f.page,'tick',ticks,err.message.slice(0,1600));process.exit(1)}a.sounds.length=b.sounds.length=0;a.lines.length=b.lines.length=0;
 }
 results.comparisons++;results.matchingTicks+=ticks;results.cases.push({page:f.page,start:f.startAt,kind:f.name,ticks,outcome:a.state,breaks:a.breaks});
 if(a.state==='won'&&f.startAt===0&&!results.wins.includes(f.page))results.wins.push(f.page);
}
results.executed=legacy.counts;console.log(JSON.stringify(results,null,2));
