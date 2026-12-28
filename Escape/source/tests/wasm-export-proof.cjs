/* Independent browser audit. Monitors actual instantiated WASM export calls,
 * not merely incremented HUD counters. Requires Playwright and Chromium. */
'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const web=path.resolve(__dirname,'../web'), manifest=JSON.parse(fs.readFileSync(path.join(web,'experiment-build.json'))), base=manifest.base+'/';
const types={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{
 let u;try{u=decodeURIComponent(new URL(req.url,'http://local').pathname)}catch{res.writeHead(400).end();return}
 if(!u.startsWith(base)){res.writeHead(404).end();return}
 let f=path.resolve(web,'.'+u.slice(base.length-1));if(!f.startsWith(web+path.sep)&&f!==web){res.writeHead(400).end();return}
 if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
 if(!fs.existsSync(f)){res.writeHead(404).end();return}
 res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const origin='http://127.0.0.1:'+server.address().port;
 let browser;try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const results=[];
 for(const engine of ['blood','js']){
   const c=await browser.newContext({viewport:{width:960,height:540}});
   await c.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('data:')||r.request().url().startsWith('blob:')?r.continue():r.abort());
   // Hook only modules with actual Escape ABI. Do not wrap unrelated Skia/runtime wasm.
   await c.addInitScript(()=>{
     const record=window.__escapeWasmObserved={modules:[],calls:{}};
     const wrap=(result)=>{
       const instance=result.instance??result;
       if(!instance?.exports)return result;
       const symbols=Object.keys(instance.exports).filter(k=>k.startsWith('escape_')&&typeof instance.exports[k]==='function');
       if(!symbols.length)return result;
       record.modules.push(symbols.sort());
       const exports={...instance.exports};
       for(const name of symbols){
         const original=exports[name];
         exports[name]=(...args)=>{const out=original(...args);record.calls[name]=(record.calls[name]||0)+1;return out};
       }
       const wrapped=new Proxy(instance,{get(target,key){return key==='exports'?exports:Reflect.get(target,key,target)}});
       return result.instance?{...result,instance:wrapped}:wrapped;
     };
     for(const name of ['instantiate','instantiateStreaming']){
       if(typeof WebAssembly[name]!=='function')continue;
       const original=WebAssembly[name];WebAssembly[name]=async(...args)=>wrap(await original(...args));
     }
   });
   const p=await c.newPage(),errors=[],responses=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(origin))responses.push([r.status(),new URL(r.url()).pathname])});
   await p.goto(origin+base+'play/one/?engine='+engine,{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>!!document.querySelector('canvas')&&!document.querySelector('#loading'),null,{timeout:30000});
   if((await p.locator('body').innerText()).includes('who keeps breaking?'))await p.getByText('play',{exact:true}).click();
   await p.waitForFunction(()=>globalThis.EscapeLab?.read()?.frames>=3,null,{timeout:25000});
   const before=await p.evaluate(()=>({state:EscapeLab.read(),wasm:window.__escapeWasmObserved}));
   await p.keyboard.down('ArrowRight');await p.keyboard.down('Space');
   await p.waitForTimeout(150);await p.keyboard.up('Space');
   await p.waitForFunction(x=>Math.abs(EscapeLab.read().player.x-x)>8,before.state.player.x,{timeout:18000});
   await p.keyboard.up('ArrowRight');
   const after=await p.evaluate(()=>({state:EscapeLab.read(),wasm:window.__escapeWasmObserved}));
   assert.equal(after.state.engine,engine);
   if(engine==='blood'){
     assert(after.wasm.calls.escape_move>(before.wasm.calls.escape_move||0),'actual movement wasm export must run after real keyboard input');
     assert(after.wasm.calls.escape_stage_tick>(before.wasm.calls.escape_stage_tick||0));
     assert(after.wasm.calls.escape_pieces>0);
     assert(after.wasm.calls.escape_trap>0);
     assert(after.wasm.modules.some(x=>x.includes('escape_thing_pieces')));
   }else{
     assert.equal(after.wasm.modules.length,0);
     assert.deepEqual(after.wasm.calls,{});
     assert(!responses.some(([code,p])=>code===200&&['/movement.wasm','/programs.wasm','/traps.wasm','/things.wasm'].some(x=>p.endsWith(x))));
   }
   assert.equal(errors.length,0,JSON.stringify(errors));
   const result={engine,beforeCalls:before.wasm.calls,afterCalls:after.wasm.calls,modules:after.wasm.modules,playerBefore:before.state.player,playerAfter:after.state.player};
   // Authored level 1 need not exercise additional designer parts. Separate
   // real browser ABI smoke uses fixture objects; not a claim of level use.
   if(engine==='blood'){
      result.thingsFixture=await p.evaluate(()=>{
       const T=EscapeThings, calls={...window.__escapeWasmObserved.calls};
       const pieces=[],dangers=[],sounds=[];
       T.thingOf('stairs').pieces({kind:'stairs',x:0,y:0,width:120,height:120,seconds:1},0,0,(...v)=>pieces.push(v));
       T.thingOf('spikes').dangers({kind:'spikes',x:0,y:0,width:120,height:30,seconds:1,style:2},0,(...v)=>dangers.push(v));
       const spring={kind:'spring',x:0,y:100,width:150,height:20,seconds:1,rise:300},body={x:65,y:100,vy:0,onGround:true,standingOn:7,coyote:5,jumpCut:false,liftedAt:-1};
       T.thingOf('spring').act({body,now:1,play:x=>sounds.push(x)},spring,0);
       const bottom=T.thingOf('block').bottom({kind:'block',x:0,y:10,width:20,height:40,seconds:1});
       return {pieces,dangers,body,sounds,bottom,before:calls,after:{...window.__escapeWasmObserved.calls}};
      });
      const t=result.thingsFixture;
      assert.equal(t.pieces.length,3);assert.equal(t.dangers.length,1);assert(t.body.vy<0);assert(t.sounds.includes('jump'));assert.equal(t.bottom,50);
      for(const key of ['escape_thing_pieces','escape_thing_dangers','escape_thing_meta','escape_thing_action'])assert(t.after[key]>(t.before[key]||0),key+' ran in browser');
   }
   results.push(result);await c.close();
 }
 const report={browser:browser.version(),proof:'Actual exported functions invoked including real game movement; supplemental things synthetic browser fixtures clearly separate',results};
 console.log(JSON.stringify(report,null,2));if(process.env.RESULT_FILE)fs.writeFileSync(process.env.RESULT_FILE,JSON.stringify(report,null,2)+'\n');
 }finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok))}
})().catch(err=>{console.error(err);process.exitCode=1});
