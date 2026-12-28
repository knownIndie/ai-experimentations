/* Browser adapter only. Gameplay lives in the Blood module. Supply an absolute
   wasm URL (or a Uint8Array in deterministic replay tests). No JS fallback. */
(function(root) {
  'use strict';
  async function initEscapeBlood(source,options={}) {
    let e;
    if (typeof source === 'string' || source instanceof URL) {
      const res = await fetch(source);
      if (!res.ok) throw new Error('Escape Blood could not load: '+res.status);
      const bytes = await res.arrayBuffer();
      e = (await WebAssembly.instantiate(bytes, {})).instance.exports;
    } else {
      e = (await WebAssembly.instantiate(source, {})).instance.exports;
    }
    e.__wasm_call_ctors?.();
    if (typeof e.escape_move !== 'function' || typeof e.escape_touches !== 'function') throw new Error('Incompatible Escape Blood module');
    const count=31, bp = e.blood_alloc(count*8,16)>>>0;
    if(!bp) throw new Error('Failed allocating body memory');
    let cap=128, sp=e.blood_alloc(cap*6*8,16)>>>0;
    if(!sp) throw new Error('Failed allocating collider memory');
    let buf=null, b, ss;
    let ticks=0, contacts=0;
    function memory(n) {
      if(n>cap) {
        const newer=Math.max(n,cap*2), ptr=e.blood_alloc(newer*6*8,16)>>>0;
        if(!ptr) throw new Error('Failed growing collider memory');
        e.blood_free(sp,cap*6*8);sp=ptr;cap=newer;buf=null;
      }
      if(buf===null||buf.byteLength===0) {
        buf=e.memory.buffer; b=new Float64Array(buf,bp,count);ss=new Float64Array(buf,sp,cap*6);
      }
    }
    // Persistent collider storage: the stage writes its per-tick world directly
    // into the engine's linear memory instead of building objects and copying
    // each of them into WASM later. Public JS records are materialized only when
    // legacy page code/diagnostics actually inspect the list.
    const packedKey=Symbol('Escape packed colliders'), solidTypes=new WeakMap();
    const gcSlots=typeof FinalizationRegistry==='function'?new FinalizationRegistry(a=>{if(a.ptr)e.blood_free(a.ptr,a.cap*48)}):null;
    let packedTicks=0,packedColliders=0,copiedColliders=0;
    function solidClass(Base){
      if(solidTypes.has(Base))return solidTypes.get(Base);
      class PackedSolids extends Base{
        constructor(){super();const a=this.items;this.pool=[];this.rows=a;this.reserve={ptr:0,cap:0};this.count=0;this.readCount=0;
          this.cellView=null;this.cellBuf=null;this[packedKey]=this;Object.defineProperty(a,packedKey,{value:this});
          Object.defineProperty(this,'items',{configurable:true,get:()=>this.unpack()});gcSlots?.register(this,this.reserve,this);
          this.grow(128);
        }
        get length(){return this.count}
        grow(target){
          const cap=Math.max(128,this.reserve.cap*2,target),nb=cap*48,ptr=e.blood_alloc(nb,16)>>>0;
          if(!ptr)throw new Error('Cannot grow level collision pool');
          const dst=new Float64Array(e.memory.buffer,ptr,cap*6);
          if(this.reserve.ptr){const old=this.reserve;dst.set(new Float64Array(e.memory.buffer,old.ptr,this.count*6));e.blood_free(old.ptr,old.cap*48);}
          this.reserve.ptr=ptr;this.reserve.cap=cap;this.cellBuf=e.memory.buffer;this.cellView=dst;
        }
        cells(){if(this.cellBuf!==e.memory.buffer){this.cellBuf=e.memory.buffer;this.cellView=new Float64Array(this.cellBuf,this.reserve.ptr,this.reserve.cap*6);}return this.cellView}
        clear(){this.count=0;this.readCount=0;this.rows.length=0}
        add(id,l,r,t,b,one=false){
          if(this.count===this.reserve.cap)this.grow(this.count+1);
          const s=this.cellView.byteLength?this.cellView:this.cells(),k=this.count++*6;s[k]=id;s[k+1]=l;s[k+2]=r;s[k+3]=t;s[k+4]=b;s[k+5]=one?1:0;
        }
        unpack(){
          const s=this.cells();
          while(this.readCount<this.count){const i=this.readCount++,k=i*6;
            const row=this.pool[i]??(this.pool[i]={id:0,left:0,right:0,top:0,bottom:0,oneWay:false});
            row.id=s[k];row.left=s[k+1];row.right=s[k+2];row.top=s[k+3];row.bottom=s[k+4];row.oneWay=!!s[k+5];this.rows.push(row);
          }
          return this.rows;
        }
      }
      solidTypes.set(Base,PackedSolids);return PackedSolids;
    }
    function moveBody(body,buttons,solids,now,dt,movement,events) {
      const n=solids.length,world=solids[packedKey]; memory(world?0:n);
      b[0]=body.x;b[1]=body.y;b[2]=body.vx;b[3]=body.vy;b[4]=body.onGround?1:0;
      b[5]=body.standingOn;b[6]=body.solidX;b[7]=body.solidY;b[8]=body.facing;
      b[9]=body.jumpBuffer;b[10]=body.coyote;b[11]=body.liftedAt;b[12]=body.jumpCut?1:0;
      b[13]=body.landedAt;b[14]=body.landingSpeed;b[15]=body.wall;b[16]=body.jumps;
      b[19]=buttons.left?1:0;b[20]=buttons.right?1:0;b[21]=buttons.jump?1:0;b[22]=buttons.jumpPressed?1:0;
      b[23]=now;b[24]=dt;b[25]=movement.speed??332;b[26]=movement.gravity??1880;
      b[27]=movement.maxFall??1010;b[28]=movement.canJump===false?0:1;
      b[29]=movement.minX??-Infinity;b[30]=movement.maxX??Infinity;
      if(world){packedTicks++;packedColliders+=n;}else{copiedColliders+=n;}
      if(!world)for(let i=0,k=0;i<n;i++,k+=6){const s=solids[i];ss[k]=s.id;ss[k+1]=s.left;ss[k+2]=s.right;ss[k+3]=s.top;ss[k+4]=s.bottom;ss[k+5]=s.oneWay?1:0;}
      if(e.escape_move(bp,count,world?world.reserve.ptr:sp,n*6)!==0) throw new Error('Invalid body/collider buffer');
      body.x=b[0];body.y=b[1];body.vx=b[2];body.vy=b[3];body.onGround=!!b[4];body.standingOn=b[5];
      body.solidX=b[6];body.solidY=b[7];body.facing=b[8];body.jumpBuffer=b[9];body.coyote=b[10];
      body.liftedAt=b[11];body.jumpCut=!!b[12];body.landedAt=b[13];body.landingSpeed=b[14];
      body.wall=b[15];body.jumps=b[16];events.jumped=!!b[17];events.landed=!!b[18];ticks++;
    }
    function touches(body,left,top,right,bottom,margin=3) {
      contacts++;return !!e.escape_touches(body.x,body.y,left,top,right,bottom,margin);
    }
    const stageTypes = new WeakMap();
    const N = 17, stagePtr=e.blood_alloc(N*8,16)>>>0;
    if(!stagePtr)throw new Error('Failed allocating stage memory');
    let stageView=null,stageBuffer=null,stageTicks=0,stageEvents=0;
    function state(o) {
      if(stageBuffer===null||stageBuffer.byteLength===0){stageBuffer=e.memory.buffer;stageView=new Float64Array(stageBuffer,stagePtr,N);}
      const v=stageView;
      v[0]=o.now;v[1]=o.stateTime;v[2]=o.shake;v[3]=+o.moving;v[4]=o.clock;v[5]=o.time;v[6]=+o.jumpWasHeld;
      v[7]=o.state==='playing'?0:o.state==='broken'?1:2;
      v[8]=o.heading;v[9]=o.camera.x;v[10]=o.camera.y;v[13]=o.breaks;v[14]=o.save;v[15]=+o.hasSaves;return v;
    }
    function event(o,which,mark){
      const v=state(o), r=e.escape_stage_event(stagePtr,N,which,mark);
      if(r<0)throw new Error('Invalid stage event');
      if(!r)return false;
      o.state=v[7]===0?'playing':v[7]===1?'broken':'won';o.stateTime=v[1];o.shake=v[2];o.breaks=v[13];o.save=v[14];
      stageEvents++;return true;
    }
    function stageClass(Base){
      if(stageTypes.has(Base))return stageTypes.get(Base);
      class BloodStage extends Base{
        constructor(...args){super(...args);if(gcSlots && options.packedSolids===true){
          const original=this.solids, Packed=solidClass(original.constructor), next=new Packed();
          for(const v of original.items)next.add(v.id,v.left,v.right,v.top,v.bottom,v.oneWay);this.solids=next;
        }}
        moveMainBody(movement){moveBody(this.body,this.buttons,this.solids[packedKey]?this.solids:this.solids.items,this.now,1/120,movement,this.moveEvents);
          if(this.moveEvents.jumped)this.play('jump');if(this.moveEvents.landed)this.play('step');
        }
        step(input,pressed){
          const flags=(input.left?1:0)|(input.right?2:0)|(input.jump?4:0);
          const v=state(this),action=e.escape_stage_tick(stagePtr,N,flags,pressed==null?-1:pressed?1:0);
          if(action<0)throw new Error('Invalid stage memory');
          this.now=v[0];this.stateTime=v[1];this.shake=v[2];this.moving=!!v[3];this.clock=v[4];this.time=v[5];this.jumpWasHeld=!!v[6];
          this.buttons.left=input.left;this.buttons.right=input.right;this.buttons.jump=input.jump;this.buttons.jumpPressed=!!v[16];stageTicks++;
          if(action===2){this.restart();return;}if(action===0)return;
          if(action===1){
            this.page.adjustButtons?.(this,this.buttons);
            const movement=this.page.movement(this);this.updateSolids();this.moveMainBody(movement);this.page.step(this);
          }
          this.heading=e.escape_stage_heading(this.heading,this.body.vx);
          this.moveCamera(.075);
        }
        moveCamera(pull){
          this.page.aimCamera(this,this.cameraTarget);
          const v=state(this);v[11]=this.cameraTarget.x;v[12]=this.cameraTarget.y;
          e.escape_camera(stagePtr,N,pull);this.camera.x=v[9];this.camera.y=v[10];
        }
        break(cause){if(!event(this,0,0))return;this.brokenBy=cause;this.page.onBreak?.(this,cause);this.play('break');
          if(this.remains.length>70)this.remains.shift();this.remains.push({x:this.body.x,y:this.body.y,copy:this.breaks});
        }
        reachSave(mark){if(event(this,1,mark)){this.splits[mark]=this.clock;this.play('save');}}
        win(){if(event(this,2,0)){this.splits[this.page.starts.length]=this.clock;this.play('win');}}
      }
      stageTypes.set(Base,BloodStage);return BloodStage;
    }
    const course=await (await import("./course-adapter.js")).bindEscapeCourse(e);
    const story=(await import("./story-adapter.js")).bindStory(e,course);
    const api={moveBody,touches,stageClass,solidClass,course,story,get packedTicks(){return packedTicks},get packedColliders(){return packedColliders},get copiedColliders(){return copiedColliders},get stageTicks(){return stageTicks},get stageEvents(){return stageEvents},get ticks(){return ticks},get contacts(){return contacts},
      get memoryBytes(){return e.memory.buffer.byteLength},version:'0.0.25'};
    root.EscapeBlood=api; return api;
  }
  root.initEscapeBlood=initEscapeBlood;
})(globalThis);
