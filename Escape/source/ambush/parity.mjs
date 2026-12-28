import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url'; import {initAmbush} from '../web/ambush-adapter.js';
const here=path.dirname(fileURLToPath(import.meta.url)), publicRoot=process.argv[2];
if(!publicRoot) throw Error('Usage: node ambush/parity.mjs /path/to/pinned/public/export');
const dir=path.join(publicRoot,'_expo/static/js/web');
const markup=fs.readFileSync(path.join(publicRoot,'play/one/index.html'),'utf8');
const defs=new Map(),cache=new Map();
for(const f of fs.readdirSync(dir).filter(n=>markup.includes(n))){
 for(const l of fs.readFileSync(path.join(dir,f),'utf8').split('\n')){
   if(l.startsWith('__d(')&&l.endsWith(');'))Function('__d',l)((fn,id,deps)=>defs.set(id,{fn,deps}));
 }
}
function req(id){if(cache.has(id))return cache.get(id);const q=defs.get(id);if(!q)throw Error('missing module '+id);const m={exports:{}};cache.set(id,m.exports);q.fn(globalThis,req,null,null,m,m.exports,q.deps);return m.exports}
const orig=req(942),bodyMath=req(931),bytes=fs.readFileSync(path.join(here,'../web/ambush.wasm')),port=await initAmbush(bytes);
const makeA=()=>[
 {kind:'land',edge:300,landing:415,also:0,like:0},{kind:'stand',from:315,to:550},{kind:'over',from:330,to:420,like:0},
 {kind:'walk',x:425},{kind:'soft',from:280,to:590},{kind:'empty',from:225,to:580},{kind:'mixed',from:170,patch:80,count:5},
 {kind:'hole',from:360,to:510},{kind:'floor',from:280,jumps:true,like:0},{kind:'ghost',from:240,to:700},
 {kind:'key',from:230,to:500,rise:132},{kind:'chase',from:160},{kind:'bluff',from:200,to:620},
 {kind:'guide',from:150,to:810,hops:[{x:354,width:170},{x:540,width:260}]},{kind:'echo',from:220,to:780},
 {kind:'fork',from:300,to:690,rise:140,first:'low',turns:true,like:0},
 {kind:'tiles',from:240,tile:59,count:10,groups:2,beats:3,lies:true,always:false},
 {kind:'area',from:290,to:820},{kind:'again',x:400,to:100}
];
const seedK=(known,kind,life)=>{const z=known[0];if(life===1){z.reach=170;z.isHigh=true;z.didJump=false;z.way='high';}
 if(kind==='echo'&&life===3)z.now={path:[{x:400,y:440}],landings:[{x:440,at:.2},{x:460,at:.8}]};
 if(kind==='area'&&life===3)z.places=[350,420,590];};
function newStage(n=1){return{body:{x:0,y:440,vx:0,vy:0,onGround:true,landedAt:0,standingOn:0,coyote:0,jumpBuffer:0,jumpCut:false,liftedAt:0},state:'playing',attempt:{fakeWinAt:-1},kept:{ambush:orig.createAmbushKept(n),fakeWinShown:true},memory:{reaches:[]},save:0,breaks:0,hasSaves:true,shake:0,events:[],now:0,time:0,
 since(v){return v===-1?-1:this.time-v},play(q){this.events.push('play:'+q)},say(q){this.events.push('say:'+q)},break(q){this.events.push('break:'+q);this.state='broken'},snapCamera(){this.events.push('camera')},touches(...args){return bodyMath.touches(this.body,...args)}}}
const ss=()=>({items:[],add(...args){this.items.push(args)},addLedge(...args){this.items.push(['ledge',...args])}});
const stats={kinds:19,pairedTicks:0,comparedSolids:0,geometryCalls:0,firstBreaks:0,effects:0,ghostSamples:0,matchedActions:{},kindCoverage:{}};let detail='';
function same(a,b,label){try{assert.deepEqual(a,b)}catch(err){console.error(detail,label,err.message.slice(0,1900));throw err}}
for(const init of makeA()){
 const a=newStage(),b=newStage(); const l={ambushes:[init],floors:[{from:0,to:470,y:440},{from:520,to:900,y:440}],fakeKey:0,keys:[670]};const hits={effects:0,ticks:0};
 for(let life=0;life<10;life++){
  for(const s of [a,b]){s.state='playing';s.body.x=life===7?650:0;s.breaks=life%4;s.hasSaves=life!==6;s.save=life===4?1:0;s.kept.fakeWinShown=life%5!==0;s.attempt.fakeWinAt=life===5?.3:-1;s.memory.reaches=life%2?[125,300,110]:[];seedK(s.kept.ambush.known,init.kind,life)}
  if(life===8){a.breaks=b.breaks=10}
  a.attempt.ambushes=orig.createAmbushes(l.ambushes,a.kept.ambush,a);b.attempt.ambushes=port.createAmbushes(l.ambushes,b.kept.ambush,b);
  detail=init.kind+' life='+life+' init';same(a.attempt,b.attempt,'initial');same(a.kept,b.kept,'learn/initialize');
  for(let i=0;i<480;i++){
   detail=init.kind+' life='+life+' t='+i;
   const t=i/120, heading=life%2===0?1.75:2.7,still=i>180&&i<290&&life%3===0;
   const x=still?400:(i*heading + (life%3)*70 + 90*Math.sin(i/65));
   const ph=(i+(life%4)*13)%95;const flight=!still&&ph>29&&ph<84;
   const y=flight?440-169*Math.sin((ph-30)/54*Math.PI):440,vy=flight?-560*Math.cos((ph-30)/54*Math.PI):0;
   for(const s of [a,b]){s.time=t;s.now=t+life*.13;s.state='playing';s.events=[];s.body={x,y,vx:still?0:295,vy,onGround:!flight,landedAt:Math.floor((i+life%4*13)/95)+.15,standingOn:500,coyote:12,jumpBuffer:6,jumpCut:false,liftedAt:-1}}
   orig.stepAmbushes(a,l);port.stepAmbushes(b,l);same(a.body,b.body,'body');same(a.events,b.events,'events');same(a.state,b.state,'stage');same(a.attempt,b.attempt,'attempt');same(a.kept,b.kept,'learned');same(a.shake,b.shake,'shake');
   for(const tag of b.events) stats.matchedActions[tag]=(stats.matchedActions[tag]??0)+1;
   stats.effects+=a.events.length;hits.effects+=a.events.length;if(a.state==='broken')stats.firstBreaks++;
   const st=a.attempt.ambushes.each[0],su=b.attempt.ambushes.each[0];
   const za=ss(),zb=ss();orig.addAmbushSolids(a,l,za);port.addAmbushSolids(b,l,zb);same(za.items,zb.items,'solids');stats.comparedSolids++;
   for(const [f,args1,args2] of [['ambushOut',[a,st],[b,su]],['roofDown',[a,st],[b,su]],['holeSince',[a,st,0],[b,su,0]],['chaseEdge',[a,st],[b,su]]]){
     same(orig[f](...args1),port[f](...args2),f);stats.geometryCalls++}
   if(init.kind==='tiles'){same(orig.tileTurn(init,a.now),port.tileTurn(init,b.now),'tileTurn');for(let j=0;j<init.count;j++)same(orig.isTileThere(a,0,init,j),port.isTileThere(b,0,init,j),'tilePresent');stats.geometryCalls+=init.count+1}
   if(init.kind==='guide'){same(orig.guideNow(a,init,st),port.guideNow(b,init,su),'guide');stats.geometryCalls++}
   if(init.kind==='echo'){const ghost=orig.echoNow(a,0);same(ghost,port.echoNow(b,0),'echo');if(ghost)stats.ghostSamples++;stats.geometryCalls++}
   stats.pairedTicks++;hits.ticks++;
  }
 }
 stats.kindCoverage[init.kind]=hits;
}
stats.wasmBytes=bytes.length;stats.wasmSha256=crypto.createHash('sha256').update(bytes).digest('hex');stats.executed=port.counts;console.log(JSON.stringify(stats,null,2));
