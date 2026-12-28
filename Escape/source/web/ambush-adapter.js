// Adaptive enemy bindings. Input/output objects are the exact shapes used by
// the published game. Gameplay state transitions run in the Blood instance.
export async function initAmbush(src){
 const buf=(typeof src==='string'||src instanceof URL)?await(async()=>{const r=await fetch(src);if(!r.ok)throw Error('Blood ambush HTTP '+r.status);return r.arrayBuffer()})():src;
 const e=(await WebAssembly.instantiate(buf,{})).instance.exports;e.__wasm_call_ctors?.();
 if(!e.escape_ambush||!e.escape_ambush_part)throw Error('Incompatible Blood ambush ABI');
 const n=80,p=e.blood_alloc(n*8,16)>>>0;if(!p)throw Error('Could not allocate Blood ambush frame');let b=new Float64Array(e.memory.buffer,p,n);
 const counts={ticks:0,evaluations:0,geometry:0};
 const klist=['land','stand','over','walk','soft','empty','mixed','hole','floor','ghost','key','chase','bluff','guide','echo','fork','tiles','area','again'],kmap=Object.fromEntries(klist.map((s,i)=>[s,i]));
 const snd=['','slam','click','hop','glitch','creak','pop','delete','mouse','engine','chug','undo'], lines={13:'onceMore',14:'softSpikes',15:'ghostGround',16:'chaseLie'}, death={20:'guess',21:'spikes',22:'past',23:'red'};
 const flag=v=>v===undefined?NaN:+v,way=v=>v===undefined?NaN:+(v==='high');
 function view(){if(b.buffer!==e.memory.buffer)b=new Float64Array(e.memory.buffer,p,n)}
 function evalNow(op){b[0]=op;counts.evaluations++;const z=e.escape_ambush(p,n);if(z<0)throw Error('Blood ambush input');return z}
 function fx(s){const codes=[];for(let i=18;i<=24&&b[i];i++)codes.push(b[i]);for(const c of codes){if(snd[c])s.play(snd[c]);else if(c===12)s.snapCamera();else if(lines[c])s.say(lines[c]);else if(death[c])s.break(death[c]);else throw Error('Unknown ambush effect '+c)}}
 function stub(s){view();const v=s.body;b[2]=s.time;b[3]=s.now;b[4]=v.x;b[5]=v.y;b[6]=v.vx;b[7]=v.vy;b[8]=+v.onGround;b[9]=v.landedAt}
 function pack(a,st){b[1]=kmap[a.kind];b[10]=a.edge??a.from??a.x;b[11]=a.landing??a.to;b[12]=a.rise??a.patch??a.tile;
  b[13]=a.count;b[14]=a.kind==='tiles'?a.groups:+!!(a.jumps||a.watches||a.turns);b[15]=a.kind==='tiles'?a.beats:way(a.first);
  b[25]=st.at;b[26]=st.leaves;b[27]=st.peak;b[28]=st.opens??-1;b[29]=+st.isPast;b[30]=+st.isRecorded;b[31]=st.answer===null?-1:+(st.answer==='roof');
  b[32]=st.spots.length;b[33]=st.spots[0]??0;b[34]=st.spots[1]??0;b[35]=st.spots[2]??0}
 function unpack(st){st.at=b[25];st.leaves=b[26];st.peak=b[27];st.opens=b[28]===-1?null:b[28];st.isPast=!!b[29];st.isRecorded=!!b[30];st.answer=b[31]===-1?null:b[31]?'roof':'more';
  if(st.spots.length!==b[32]||st.spots.some((x,i)=>x!==b[33+i]))st.spots=Array.from({length:b[32]},(_,i)=>b[33+i])}
 const learnFields=['reach','isHigh','didJump','real','walked','way','lies','sawIt'];
 function knowledge(ks,peer,alternate,typical){b[40]=ks.reach??NaN;b[41]=flag(ks.isHigh);b[42]=flag(ks.didJump);b[43]=ks.real??NaN;b[44]=ks.walked??NaN;b[45]=way(ks.way);b[46]=flag(ks.lies);b[47]=flag(ks.sawIt);
  b[48]=peer?.reach??NaN;b[49]=flag(peer?.didJump);b[50]=way(peer?.way);b[51]=flag(peer?.isHigh);b[52]=alternate?.reach??NaN;b[53]=+(typical>200)}
 function learn(ks){for(let j=0;j<learnFields.length;j++){const v=b[40+j];if(!Number.isNaN(v))ks[learnFields[j]]=j===1||j===2||j===6||j===7?!!v:j===5?v?'high':'low':v}}
 function stepAmbushes(s,l){
  const all=s.attempt.ambushes;if(!all)return;counts.ticks++;stub(s);b[37]=all.stoodAt;b[38]=all.stoodX;evalNow(0);all.stoodAt=b[37];all.stoodX=b[38];
  for(let i=0;i<l.ambushes.length;i++){const a=l.ambushes[i];if(a.kind!=='key')continue;const st=all.each[i];stub(s);pack(a,st);if(evalNow(1)){st.at=b[25];Object.assign(s.body,{vy:b[7],onGround:false,standingOn:0,coyote:0,jumpBuffer:0,jumpCut:true,liftedAt:s.now});fx(s)}}
  for(let i=0;i<l.ambushes.length;i++){const a=l.ambushes[i];if(a.kind!=='guide'&&a.kind!=='again')continue;const st=all.each[i];
   stub(s);pack(a,st);b[59]=l.fakeKey===undefined?0:l.keys[l.fakeKey];b[60]=+s.kept.fakeWinShown;b[61]=s.attempt.fakeWinAt;
   const r=evalNow(2);if(r===2){Object.assign(s.body,{x:b[4],y:b[5],standingOn:-1});s.shake=6}st.at=b[25];fx(s)
  }
  if(all.isHelped){all.dread=0;for(let i=0;i<l.ambushes.length;i++){const a=l.ambushes[i];if(a.kind==='over'){stub(s);pack(a,all.each[i]);evalNow(3);fx(s)}}return}
  let dread=0;
  const ks=s.kept.ambush.known,reach=s.memory.reaches;
  for(let i=0;i<l.ambushes.length&&s.state==='playing';i++){
   const a=l.ambushes[i],st=all.each[i],z=ks[i];
   stub(s);pack(a,st);b[36]=dread;b[37]=all.stoodAt;const typical=a.kind==='over'&&reach.length?reach.reduce((v,q)=>v+(q-v)*.45):255;
   knowledge(z,ks[a.like],ks[a.also],typical);
   evalNow(7);dread=b[36];unpack(st);learn(z);
   const pathPoint=b[55],landing=b[56],strike=b[57],wanted=b[64];
   if(a.kind==='echo'){
    if(landing)z.now.landings.push({x:s.body.x,at:z.now.path.length*4*(1/120)});
    if(pathPoint)z.now.path.push({x:s.body.x,y:s.body.y});
   }
   fx(s);
   if(strike){const dest=strike===2?(z.places?.find(x=>Math.abs(x-wanted)<110)??wanted):wanted;
    const floor=l.floors.find(o=>o.y===440&&dest>o.from-40&&dest<o.to+40);
    stub(s);pack(a,st);b[64]=dest;b[65]=floor?.from??0;b[66]=floor?.to??0;b[67]=+!!floor;
    if(evalNow(6)){const pos=b[64];unpack(st);z.places=[...(z.places??[]).filter(v=>Math.abs(v-pos)>110),pos].slice(-6);fx(s)}
   }
   if(a.kind==='echo'&&z.last&&st.at!==-1){for(const mark of z.last.landings){stub(s);pack(a,st);b[62]=mark.x;b[63]=mark.at;evalNow(5);fx(s)}}
  }
  b[36]=dread;b[39]=all.dread;evalNow(4);all.dread=b[39];fx(s)
 }
 function part(op,a=0,q=0,c=0,d=0){view();b[0]=op;b[1]=a;b[2]=q;b[3]=c;b[4]=d;counts.geometry++;return e.escape_ambush_part(p,n)}
 function triesSince(k,s){view();b[71]=k.save;b[72]=k.before;part(0,k.save,s.save,s.breaks,+s.hasSaves);k.save=b[71];k.before=b[72];return b[70]}
 function isLost(i){part(1,i);return !!b[70]}
 function ambushOut(s,st){part(2,st.at,st.leaves,s.time);return b[70]}
 function roofDown(s,st){part(3,st.at,s.time);return b[70]}
 function holeSince(s,st,i){part(4,st.at,st.opens??-1,i,s.time);return b[70]}
 function tileTurn(a,now){part(5,a.groups,a.beats,now);return {group:b[70],beat:b[71],isGone:!!b[72]}}
 function isTileThere(s,i,a,tile,now=s.now){view();b[5]=+s.attempt.ambushes.isHelped;b[6]=+!!s.kept.ambush.known[i].lies;part(6,a.groups,a.beats,now,tile);return !!b[70]}
 function chaseEdge(s,st){return part(7,st.at,st.peak,s.time)===1?null:b[70]}
 function echoNow(s,i){const path=s.kept.ambush.known[i].last?.path,st=s.attempt.ambushes.each[i];if(!path||part(8,st.at,s.time)===1)return null;return path[b[70]]??null}
 function guideNow(s,a,st){if(part(9,st.at,a.from,a.to,s.time)===1)return null;const x=b[70],hop=a.hops.find(o=>x>o.x&&x<o.x+o.width);if(!hop)return{x,y:440,isUp:false,isThere:x===a.to};part(10,x,hop.x,hop.width);return{x,y:b[70],isUp:true,isThere:false}}
 function createAmbushes(as,k,s){
  for(let i=0;i<as.length;i++){const a=as[i],z=k.known[i];if(a.kind==='mixed'){part(11,z.walked??NaN,z.real??NaN,i,a.count);z.real=b[70];z.walked=undefined}
   if(a.kind==='tiles'){part(12,flag(z.lies),+!!a.lies,+!!a.always,+!!z.sawIt);z.lies=!!b[70];z.sawIt=false}
   if(a.kind==='echo'){if(z.now?.path.length)z.last=z.now;z.now={path:[],landings:[]}}
  }
  return {each:as.map(a=>({at:-1,spots:[],leaves:-1,answer:null,peak:0,opens:null,isRecorded:false,isPast:(a.kind==='land'&&s.body.x>a.landing)||(a.kind==='chase'&&s.body.x>a.from)})),stoodAt:-1,stoodX:0,dread:0,isHelped:triesSince(k,s)>=8}
 }
 function forkPieces(a){const m=(a.from+a.to)/2;return [{from:a.from,to:m-95},{from:m-95,to:m+95},{from:m+95,to:a.to}]}
 function holesOf(a){if(a.kind==='hole')return[a];if(a.kind==='floor')return[{from:a.from,to:a.from+130},{from:a.from+215,to:a.from+385}];if(a.kind==='fork'){const m=(a.from+a.to)/2;return [{from:m-85,to:m+85}]};return[]}
 function addAmbushSolids(s,l,solid){let tiles=0;for(let i=0;i<l.ambushes.length;i++){const a=l.ambushes[i],st=s.attempt.ambushes?.each[i];
   if(a.kind==='tiles'){for(let t=0;t<a.count;t++,tiles++)if(isTileThere(s,i,a,t))solid.addLedge(700+tiles,a.from+t*a.tile,a.from+(t+1)*a.tile,440)}
   if(a.kind==='fork')forkPieces(a).forEach((z,j)=>{if(j!==1||holeSince(s,st,1)<=0)solid.addLedge(800+i*3+j,z.from,z.to,440-a.rise)});
   if(a.kind==='ghost')solid.addLedge(500+i*2,a.from,a.to,440);
   holesOf(a).forEach((z,j)=>{if(holeSince(s,st,j)<=0)solid.add(500+i*2+j,z.from,z.to,440,1140)})
 }}
 const api={counts,stepAmbushes,createAmbushes,triesSince,isLost,ambushOut,roofDown,holeSince,tileTurn,isTileThere,chaseEdge,echoNow,guideNow,addAmbushSolids,memoryBytes:()=>e.memory.buffer.byteLength};
 globalThis.EscapeAmbush=api;return api
}
