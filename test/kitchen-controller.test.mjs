import test from "node:test";
import assert from "node:assert/strict";
import {startKitchen} from "../public/kitchen.mjs";
import {canStand,stations} from "../public/world-layout.mjs";

// Run the real controller with a deterministic animation clock and a recording WebGL sink.
test("walk, orbit, slide against furniture, reach each station and use E",t=>{
  const saved=new Map();
  function inject(name,value){saved.set(name,globalThis[name]);globalThis[name]=value;}
  t.after(()=>{for(const [name,value] of saved)value===undefined?delete globalThis[name]:globalThis[name]=value;});
  let feet,frame,stamp=performance.now(),paused=false,near=null,opened=null;
  const events={},pointer={};
  const gl=new Proxy({
    getShaderParameter:()=>true,getProgramParameter:()=>true,getUniformLocation:(_,name)=>name,
    uniform4f:(name,...args)=>{if(name==="feet")feet=args;}
  },{get:(object,key)=>object[key]??(()=>({}))});
  const canvas={clientWidth:1100,clientHeight:720,getContext:()=>gl,setPointerCapture(){},
    addEventListener:(kind,fn)=>pointer[kind]=fn,getBoundingClientRect:()=>({left:0,top:0,width:1100,height:720})};
  inject("document",{querySelector:selector=>selector==="#world"?canvas:selector==="#map-labels"?{append(){}}:{firstElementChild:{style:{}}},
    createElement:()=>({style:{}})});
  inject("devicePixelRatio",1);
  inject("requestAnimationFrame",fn=>{frame=fn;});
  inject("addEventListener",(kind,fn)=>events[kind]=fn);
  const game=startKitchen({open:id=>{opened=id;paused=true;},nearby:id=>near=id,message(){},paused:()=>paused,canceled(){}});
  const tick=(count=1)=>{while(count--){stamp+=1000/60;frame(stamp);assert.ok(canStand(feet[0],feet[1]));}};
  const key=(key,frames)=>{events.keydown({key,preventDefault(){}});tick(frames);events.keyup({key});};
  tick();
  for(const s of stations){
    paused=false;opened=null;game.travel(s.id);
    for(let i=0;i<750&&!opened;i++)tick();
    assert.equal(opened,s.id,"auto walk "+s.id);
    paused=false;opened=null;
    // At adjoining counters the active label must agree with the destination.
    assert.equal(near,s.id,"nearest after arrival "+s.id);
    key("e",45);assert.equal(opened,s.id,"E at "+s.id);
  }
  paused=false;
  const atStart=feet.slice(0,2);
  pointer.pointerdown({pointerId:1,pointerType:"mouse",button:0,clientX:500,clientY:300});
  pointer.pointermove({pointerId:1,clientX:650,clientY:300});
  pointer.pointerup({pointerId:1,clientX:650,clientY:300});
  key("ArrowRight",16);
  assert.ok(feet[0]>atStart[0]+.65);
  assert.ok(Math.abs((atStart[1]-feet[1])/(feet[0]-atStart[0]) - Math.tan(.18))<.02);
  key("w",480); // hold into the back wall or the run of cabinets
  const blocked=feet.slice(0,2);key("w",60);
  assert.ok(Math.hypot(feet[0]-blocked[0],feet[1]-blocked[1])<.03);
});

