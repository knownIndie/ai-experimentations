/* Escape movement lab. Browser shell only: no movement rules, no tracking or network reporting. */
(() => {
"use strict";
const signal=performance.now.bind(performance), requested=new URLSearchParams(location.search).get("engine");
const modules=(document.currentScript?.dataset?.bloodModules||'movement,stage').split(',');
let engine="blood";
try{engine=requested==="js"||requested==="blood"?requested:(sessionStorage.getItem("escape-lab-engine")==="js"?"js":"blood");sessionStorage.setItem("escape-lab-engine",engine)}catch{engine=requested==="js"?"js":"blood"}
let previous=0,pendingInput=null,firstFrame=null,ready=null,live=false,lastBeat=0,lastRoute="",lastStage=null;
let frames=0,ticks=0,paused=true;
const ring=(size)=>({values:new Float64Array(size),count:0,pos:0});
const intervals=ring(360),sim=ring(360),render=ring(360),input=ring(48);
function push(r,v){if(!Number.isFinite(v)||v<0)return;r.values[r.pos]=v;r.pos=(r.pos+1)%r.values.length;r.count=Math.min(r.count+1,r.values.length)}
function values(r){return Array.from(r.values.subarray(0,r.count))}
function percentile(r,q){const a=values(r).sort((a,b)=>a-b);return a.length?a[Math.min(a.length-1,Math.ceil(q*a.length)-1)]:null}
function average(r){return r.count?values(r).reduce((s,e)=>s+e,0)/r.count:null}
function clear(){previous=0;pendingInput=null;for(const r of [intervals,sim,render,input]){r.count=0;r.pos=0}frames=0;ticks=0}
document.addEventListener('visibilitychange',()=>{clear();lastStage=null;live=false;refresh()});
function noteInput(e){if(!e.isTrusted||e.repeat||e.composedPath().includes(host))return;
 if(e.type==="keydown"&&!['ArrowUp','ArrowLeft','ArrowRight','ArrowDown','KeyA','KeyD','Space','KeyW'].includes(e.code))return;
 if(document.visibilityState==="visible" && live && pendingInput===null)pendingInput=signal();
}
window.addEventListener('keydown',noteInput,{capture:true,passive:true});
window.addEventListener('pointerdown',noteInput,{capture:true,passive:true});
function frame(a,b,c,count,stage,route,isPaused){
 if(document.visibilityState!=="visible")return;
 if(lastRoute!==route||paused!==isPaused||previous&&a-previous>750)clear();
 lastRoute=route;paused=isPaused;live=true;lastStage=stage;lastBeat=c;
 if(firstFrame===null)firstFrame=c;
 if(previous&&a>previous)push(intervals,a-previous);previous=a;
 push(sim,b-a);push(render,c-b);frames++;ticks+=count;
 if(pendingInput!==null){push(input,Math.max(0,c-pendingInput));pendingInput=null}
}
const read=()=>({
 engine,scope:engine==="blood"?"Blood: "+modules.join(", ")+"; remaining page rules JS; Skia display":"Original JS movement and page rules; Skia display",
 source:"7b22e45",route:lastRoute||null,visible:document.visibilityState==="visible",
 active:live && signal()-lastBeat<1200,paused,frames,ticks,firstGameplayFrameMs:firstFrame,firstScreenMs:ready,
 rollingFrameMs:percentile(intervals,.50),p95FrameMs:percentile(intervals,.95),
 fps:average(intervals)>0?1000/average(intervals):null,simulationMs:percentile(sim,.50),renderSubmissionMs:percentile(render,.50),
 lastInputToGameCallbackMs:input.count?input.values[(input.pos+input.values.length-1)%input.values.length]:null,
 jsHeapBytes:Number.isFinite(performance.memory?.usedJSHeapSize)?performance.memory.usedJSHeapSize:null,
 wasmCalls:{movement:globalThis.EscapeBlood?.ticks??0,contacts:globalThis.EscapeBlood?.contacts??0,stageTicks:globalThis.EscapeBlood?.stageTicks??0,stageEvents:globalThis.EscapeBlood?.stageEvents??0,packed:globalThis.EscapeBlood?.packedTicks??0,traps:globalThis.EscapeTraps?.counts?.trapCalls??0,hazards:globalThis.EscapeTraps?.counts?.hazardCalls??0,trapSolids:globalThis.EscapeTraps?.counts?.solids??0,programs:globalThis.EscapePrograms?.calls??0,programDangers:globalThis.EscapePrograms?.dangerCalls??0,programStarts:globalThis.EscapePrograms?.startsChecked??0,inputSolids:globalThis.EscapePrograms?.solidsAdded??0,things:globalThis.EscapeThings?.calls??0,course:globalThis.EscapeBlood?.course?.steps??0,coursePhases:globalThis.EscapeBlood?.course?.phases??0,courseRuleEvents:globalThis.EscapeTraps?.counts?.courseCalls??0,ambushTicks:globalThis.EscapeAmbush?.counts?.ticks??0,ambushEvaluations:globalThis.EscapeAmbush?.counts?.evaluations??0,ambushGeometry:globalThis.EscapeAmbush?.counts?.geometry??0,storyTicks:globalThis.EscapeBlood?.story?.ticks??0,storyOperations:globalThis.EscapeBlood?.story?.operations??0,legacySteps:globalThis.EscapeLegacy?.counts?.pageSteps??0,legacyDecisions:globalThis.EscapeLegacy?.counts?.decisions??0,worldTicks:globalThis.EscapeWorld?.ticks??0,worldBuilds:globalThis.EscapeWorld?.builds??0,worldCached:globalThis.EscapeWorld?.cached??0,shotsTicks:globalThis.EscapeShots?.counts?.ticks??0,shotsThrowers:globalThis.EscapeShots?.counts?.throwers??0,shotsSlots:globalThis.EscapeShots?.counts?.slots??0,overseer:globalThis.EscapeOverseer?.calls??0,overseerLearn:globalThis.EscapeOverseer?.learnCalls??0,overseerChange:globalThis.EscapeOverseer?.changeCalls??0},
 wasmBytesByModule:{engine:globalThis.EscapeBlood?.memoryBytes??0,programs:globalThis.EscapePrograms?.memoryBytes??0,things:globalThis.EscapeThings?.memoryBytes??0,traps:globalThis.EscapeTraps?.memoryBytes?.()??0,ambush:globalThis.EscapeAmbush?.memoryBytes?.()??0,legacy:globalThis.EscapeLegacy?.memoryBytes?.()??0,world:globalThis.EscapeWorld?.memoryBytes??0,shots:globalThis.EscapeShots?.memoryBytes?.()??0,overseer:globalThis.EscapeOverseer?.memoryBytes??0},
 movementWasmBytes:globalThis.EscapeBlood?.memoryBytes??null,
 player:lastStage?{x:lastStage.body?.x,y:lastStage.body?.y,state:lastStage.state,time:lastStage.time,save:lastStage.save}:null
});
window.EscapeLab=Object.freeze({engine,frame,read,reset:clear});
const host=document.createElement("div");host.id="escape-lab-hud";document.body.append(host);
const root=host.attachShadow({mode:"open"});
root.innerHTML=`<style>
 :host{all:initial;position:fixed;right:max(7px,env(safe-area-inset-right));bottom:max(7px,env(safe-area-inset-bottom));z-index:2147483646;display:flex;align-items:flex-end;flex-direction:column-reverse;color:#242329;font:600 11px/1.4 ui-monospace,SFMono-Regular,Consolas,monospace}
 *{box-sizing:border-box}button,a{font:inherit;color:inherit;cursor:pointer}button:focus-visible,a:focus-visible{outline:3px solid #288a7d;outline-offset:2px}
 #toggle{display:flex;align-items:center;gap:5px;margin-left:auto;border:1px solid #bbb5a8;border-radius:5px;padding:6px 8px;background:#fbf8edee;min-height:28px;line-height:1;letter-spacing:.025em;touch-action:manipulation}
 .signal{width:6px;height:6px;background:#cb732b;border-radius:100%}#panel{margin-bottom:4px;max-height:min(80vh,480px);overflow:auto;width:min(276px,calc(100vw - 14px));padding:12px;background:#202129f7;color:#f9f7ea;border:1px solid #554f4e;border-radius:8px;box-shadow:0 4px 12px #0003}[hidden]{display:none!important}
 strong{display:block;font-size:14px}.sub{margin:3px 0 8px;color:#d1caba;font-weight:500}dl{margin:0;display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:9px}dt,dd{padding:3px 0;border-bottom:1px solid #ffffff17}dd{margin:0;text-align:right;color:#ffe593;font-variant-numeric:tabular-nums}small{display:block;color:#c4bdb0;font-size:9px;margin:7px 0 0}.buttons{display:flex;gap:5px;flex-wrap:wrap;margin-top:9px}.buttons button,.buttons a{background:#373840;border:1px solid #6b6864;border-radius:4px;text-decoration:none;padding:5px 7px}.buttons a{color:#bce7de}.foot{color:#bdbdbd;font-size:9px;margin:5px 0 0}
 @media(pointer:coarse){:host{bottom:auto;top:calc(60px + env(safe-area-inset-top));flex-direction:column}#panel{margin-bottom:0;max-height:calc(100dvh - 104px);margin-top:4px}#toggle{min-height:40px}}
 @media(max-width:520px){#toggle{font-size:10px;padding:5px 7px}}
 @media(pointer:coarse){#toggle{min-height:44px}}
 </style>
 <button id="toggle" type="button" aria-expanded="false" aria-controls="panel" title="Development build. Toggle performance HUD (F2)."><span class="signal"></span><span id="tag"></span> · HUD</button>
 <section id="panel" hidden aria-label="Performance monitor"><strong>Escape / Blood Lab</strong><div class="sub" id="scope"></div><dl></dl>
 <small>Frame and CPU: recent gameplay frames. Input → callback is a browser proxy, not display latency. Draw includes audio mix, interpolation and CPU draw submission, not GPU time.</small>
 <div class="buttons"><a id="switch">Switch engine</a><button id="reset" type="button">Reset samples</button><button id="hide" type="button">Close</button></div>
 <p class="foot">Development build · local measurements only · no telemetry</p></section>`;
const $=id=>root.getElementById(id), dl=root.querySelector('dl');const tag=engine==='blood'?'BLOOD':'JS';
$("tag").textContent="DEV / "+tag;$("scope").textContent=read().scope;
const next=new URL(location.href);next.searchParams.set('engine',engine==='blood'?'js':'blood');$("switch").textContent="Load "+(engine==='blood'?'JS control':'Blood kernel');
function syncLink(){const url=new URL(location.href);url.searchParams.set('engine',engine==='blood'?'js':'blood');$("switch").href=url.toString()}
const entries=[['State','state'],['Frame rate','fps'],['Frame p50 / p95','frame'],['Simulation CPU p50','sim'],['Draw CPU p50','draw'],['Input → callback','input'],['Time to first screen','ready'],['First game frame','first'],['JS heap*','heap'],['WASM linear memory','wasm'],['Movement / stage calls','calls'],['Trap / hazard calls','traps'],['Program / danger calls','programs'],['Things / course calls','more'],['Ambush tick / eval','ambush'],['Story / legacy steps','story'],['World / projectile ticks','world'],['Overseer calls','overseer']];
for(const [label,key]of entries){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.id=key;dl.append(dt,dd)}
const ms=(x,n=2)=>x===null?'—':x.toFixed(n)+' ms', bytes=x=>x===null?'unavailable':(x/1048576).toFixed(1)+' MiB';
function refresh(){if($("panel").hidden)return;syncLink();const d=read();$("state").textContent=d.active?(d.paused?'paused':d.route):'menu / idle';
 $('fps').textContent=d.active&&d.fps?d.fps.toFixed(1)+' fps':'—';$('frame').textContent=d.active&&d.rollingFrameMs!==null?d.rollingFrameMs.toFixed(1)+' / '+ms(d.p95FrameMs,1):'—';
 $('sim').textContent=d.active?ms(d.simulationMs):'—';$('draw').textContent=d.active?ms(d.renderSubmissionMs):'—';$('input').textContent=ms(d.lastInputToGameCallbackMs,1);
 $('ready').textContent=ms(d.firstScreenMs,0);$('first').textContent=ms(d.firstGameplayFrameMs,0);$('heap').textContent=bytes(d.jsHeapBytes);$('wasm').textContent=engine==='js'?'not used':bytes(Object.values(d.wasmBytesByModule).reduce((n,v)=>n+v,0));$('calls').textContent=d.wasmCalls.movement+' / '+d.wasmCalls.stageTicks;$('traps').textContent=d.wasmCalls.traps+' / '+d.wasmCalls.hazards;$('programs').textContent=d.wasmCalls.programs+' / '+d.wasmCalls.programDangers;$('more').textContent=d.wasmCalls.things+' / '+d.wasmCalls.course;$('ambush').textContent=d.wasmCalls.ambushTicks+' / '+d.wasmCalls.ambushEvaluations;$('story').textContent=d.wasmCalls.storyTicks+' / '+d.wasmCalls.legacySteps;$('world').textContent=d.wasmCalls.worldTicks+' / '+d.wasmCalls.shotsTicks;$('overseer').textContent=d.wasmCalls.overseer}
function toggle(force){const show=force??$("panel").hidden;$("panel").hidden=!show;$("toggle").setAttribute('aria-expanded',String(show));refresh()}
$("toggle").onclick=()=>toggle();$("hide").onclick=()=>toggle(false);$("reset").onclick=()=>{clear();refresh()};
window.addEventListener('keydown',e=>{if(e.key==='F2'){e.preventDefault();toggle()}});
const observer=new MutationObserver(()=>{if(ready===null&&document.querySelector('#root canvas, #root [role]')){ready=signal();observer.disconnect()}});
observer.observe(document.getElementById('root'),{childList:true,subtree:true});
setInterval(refresh,600);
})();
