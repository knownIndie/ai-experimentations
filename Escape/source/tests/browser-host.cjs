/* Verify the public browser export on a localhost Pages-path equivalent. No real site, cloud measurements or personal saves touched. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const source=path.resolve(__dirname,'../web'), basePath=JSON.parse(fs.readFileSync(path.join(source,'experiment-build.json'))).base+'/';
const mime={'.js':'text/javascript','.wasm':'application/wasm','.html':'text/html','.json':'application/json','.ttf':'font/ttf','.otf':'font/otf','.png':'image/png','.wav':'audio/wav','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{let u;try{u=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400).end();return}if(!u.startsWith(basePath)){res.writeHead(404).end();return}let f=path.resolve(source,'.'+u.slice(basePath.length-1));if(f!==source&&!f.startsWith(source+path.sep)){res.writeHead(400).end();return}if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Content-Length':fs.statSync(f).size,'Cache-Control':'no-store'});fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const origin='http://127.0.0.1:'+server.address().port,base=origin+basePath;
let b;try{b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results=[];
for(const engine of ['blood','js']){const ctx=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:1});
await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('data:')||r.request().url().startsWith('blob:')?r.continue():r.abort());
const p=await ctx.newPage(), errors=[],fetched=[];p.on('pageerror',e=>(errors.push(e.message),console.error('PAGE '+engine,e.message)));p.on('response',r=>{if(r.url().startsWith(origin))fetched.push([r.status(),new URL(r.url()).pathname])});
await p.goto(base+'play/one/?engine='+engine,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!document.querySelector('canvas')&&!document.querySelector('#loading'),null,{timeout:25000});
if((await p.locator('body').innerText()).includes('who keeps breaking?'))await p.getByText('play',{exact:true}).click();
await p.waitForFunction(()=>globalThis.EscapeLab?.read()?.frames>=2,null,{timeout:25000});
const before=await p.evaluate(()=>({lab:EscapeLab.read(),wt:globalThis.EscapeBlood?.ticks??0,wc:globalThis.EscapeBlood?.contacts??0}));
await p.keyboard.down('ArrowRight');await p.keyboard.down('Space');await p.waitForTimeout(130);await p.keyboard.up('Space');await p.waitForFunction(x=>Math.abs(globalThis.EscapeLab.read().player?.x-x)>6,before.lab.player.x,{timeout:18000});await p.keyboard.up('ArrowRight');
const after=await p.evaluate(()=>({lab:EscapeLab.read(),wt:globalThis.EscapeBlood?.ticks??0,wc:globalThis.EscapeBlood?.contacts??0}));assert.equal(after.lab.engine,engine);
assert.ok(after.lab.frames>0);assert.ok(after.lab.ticks>0);assert.ok(after.lab.player.x!==before.lab.player.x||after.lab.player.y!==before.lab.player.y,'Real keyboard input must move player');
const kernelLoaded=fetched.some(([s,url])=>s===200&&url.endsWith('/movement.wasm'));
if(engine==='blood'){assert.equal(kernelLoaded,true);assert.ok(after.wt>before.wt);assert.ok(after.lab.wasmCalls.stageTicks>before.lab.wasmCalls.stageTicks);assert.ok(after.lab.movementWasmBytes>0)}else{assert.equal(kernelLoaded,false);assert.equal(after.wt,0)}
await p.keyboard.press('F2');await p.locator('#escape-lab-hud').getByRole('region',{name:'Performance monitor'}).waitFor({timeout:3000});assert.equal(await p.locator('#escape-lab-hud').getByText('Development build',{exact:false}).isVisible(),true);
const evidence={engine,canvasCount:await p.locator('canvas').count(),renderer:b.version(),before,after,errors,failed:fetched.filter(([s])=>s>=400)};console.log(JSON.stringify(evidence));results.push(evidence);assert.equal(errors.length,0);assert.equal(evidence.failed.length,0);
if(process.env.SCREEN_DIR){fs.mkdirSync(process.env.SCREEN_DIR,{recursive:true});await p.screenshot({path:path.join(process.env.SCREEN_DIR,'host-'+engine+'-hud.png')})}
await ctx.close()}
if(process.env.TOUCH_CHECK!=='0')for(const viewport of [{width:390,height:844},{width:844,height:390}]){
 const c=await b.newContext({viewport,deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'play/one/?engine=blood',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>!!document.querySelector('canvas')&&!document.querySelector('#loading'),null,{timeout:25000});
 if((await p.locator('body').innerText()).includes('who keeps breaking?'))await p.getByText('play',{exact:true}).tap();
 await p.waitForFunction(()=>globalThis.EscapeBlood?.ticks>1,null,{timeout:15000});
 const sample=()=>p.evaluate(()=>({x:EscapeLab.read().player.x,y:EscapeLab.read().player.y,cb:EscapeLab.read().lastInputToGameCallbackMs,t:EscapeBlood.ticks}));
 const before=await sample(),cdp=await c.newCDPSession(p),touch={x:Math.round(viewport.width*.38),y:Math.round(viewport.height*.82),id:1},jump={x:Math.round(viewport.width*.83),y:touch.y,id:2};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch]});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch,jump]});
 await p.waitForFunction(b=>Math.abs(EscapeLab.read().player.x-b.x)>3&&EscapeLab.read().player.y<b.y-3,before,{timeout:16000});
 const after=await sample();await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 if(process.env.SCREEN_DIR)await p.screenshot({path:path.join(process.env.SCREEN_DIR,'touch-'+viewport.width+'.png')});
 assert.equal(errors.length,0);console.log('touch '+viewport.width+'×'+viewport.height+' '+JSON.stringify({before,after,errors}));results.push({input:'touch',viewport,before,after,errors});await c.close();
}
if(process.env.MENU_CHECK!=='0'){
 const ctx=await b.newContext({viewport:{width:960,height:540}}),page=await ctx.newPage(),errors=[],failed=[];
 await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('data:')||r.request().url().startsWith('blob:')?r.continue():r.abort());
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
 await page.goto(base+'pages/?engine=blood');await page.getByRole('button',{name:'Settings',exact:true}).click({timeout:20000});
 await page.waitForURL(url=>url.pathname.replace(/\/$/,'')===basePath+'settings',{timeout:10000});await page.waitForFunction(()=>document.body.innerText.toLowerCase().includes('sound')||document.body.innerText.toLowerCase().includes('settings'));
 assert.equal(await page.evaluate(()=>globalThis.EscapeLab.engine),'blood');
 await page.goBack();await page.waitForURL(url=>url.pathname.replace(/\/$/,'')===basePath+'pages',{timeout:10000});
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);console.log('Actual Pages menu → Settings → back within experiment path: passed.');
 results.push({menuNavigation:'passed',mode:'blood',errors,failed});await ctx.close();
}
const p=await b.newPage();await p.route('**/movement.wasm',r=>r.fulfill({status:404,body:'intentionally missing'}));await p.goto(base+'play/one/?engine=blood',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.querySelector('#says')?.textContent?.includes('did not load'),null,{timeout:8000});assert.equal(await p.locator('canvas').count(),0);console.log('Missing WASM: failed closed; no JS game started.');await p.close();
if(process.env.RESULT_FILE)fs.writeFileSync(process.env.RESULT_FILE,JSON.stringify({results,negativeControl:'passed'},null,2)+'\n');
}finally{if(b)await b.close();await new Promise(ok=>server.close(ok))}})().catch(e=>{console.error(e);process.exitCode=1});
