import test from "node:test";
import assert from "node:assert/strict";
import {cameraBasis,dot,kitchenHalfHeight,sub} from "../public/math.mjs";
import {startKitchen} from "../public/kitchen.mjs";
import {canStand,stations,furniture} from "../public/world-layout.mjs";

// Exercise the real frame loop and pointer hit-testing with a recording WebGL sink.
function kitchen(t){
  const saved=new Map();
  function inject(name,value){saved.set(name,globalThis[name]);globalThis[name]=value;}
  t.after(()=>{for(const [name,value] of saved)value===undefined?delete globalThis[name]:globalThis[name]=value;});
  const state={paused:false},events={},pointer={};
  let frame,stamp=performance.now();
  const gl=new Proxy({
    getShaderParameter:()=>true,getProgramParameter:()=>true,getUniformLocation:(_,name)=>name,
    uniform4f:(name,...args)=>{if(name==="feet")state.feet=args;}
  },{get:(object,key)=>object[key]??(()=>({}))});
  const canvas={clientWidth:1100,clientHeight:720,getContext:()=>gl,setPointerCapture(){},
    addEventListener:(kind,fn)=>pointer[kind]=fn,getBoundingClientRect:()=>({left:0,top:0,width:1100,height:720})};
  inject("document",{querySelector:selector=>selector==="#world"?canvas:selector==="#map-labels"?{append(){}}:{firstElementChild:{style:{}}},
    createElement:()=>state.label={style:{}}});
  inject("devicePixelRatio",1);
  inject("requestAnimationFrame",fn=>{frame=fn;});
  inject("addEventListener",(kind,fn)=>events[kind]=fn);
  const game=startKitchen({open:(id,prop)=>{state.opened=id;state.prop=prop;state.paused=true;},nearby:id=>state.near=id,message(){},paused:()=>state.paused,canceled(){}});
  const tick=(count=1)=>{while(count--){stamp+=1000/60;frame(stamp);assert.ok(canStand(state.feet[0],state.feet[1]));}};
  const key=(key,frames)=>{events.keydown({key,preventDefault(){}});tick(frames);events.keyup({key});};
  function orbit(dx){
    const e={pointerId:1,pointerType:"mouse",button:0,clientX:500,clientY:300};
    pointer.pointerdown(e);pointer.pointermove({...e,clientX:500+dx});pointer.pointerup({...e,clientX:500+dx});tick();
  }
  function click(point,yaw){
    const basis=cameraBasis([0,1.66,0],yaw,.59),p=sub(point,basis.target);
    const half=kitchenHalfHeight(1100/720,yaw,.59);
    const e={pointerId:1,pointerType:"mouse",button:0,clientX:550+360*dot(basis.right,p)/half,clientY:360-360*dot(basis.up,p)/half};
    pointer.pointerdown(e);pointer.pointerup(e);
  }
  function resume(){state.paused=false;state.opened=null;}
  function arrive(id){for(let i=0;i<750&&!state.opened;i++)tick();assert.equal(state.opened,id);}
  tick();
  return {state,game,tick,key,orbit,click,resume,arrive};
}

test("walk, orbit, slide against furniture, reach each station and use E",t=>{
  const {state,game,tick,key,orbit,resume,arrive}=kitchen(t);
  for(const s of stations){
    resume();game.travel(s.id);arrive(s.id);resume();
    assert.equal(state.near,s.id);
    key("e",45);assert.equal(state.opened,s.id);
  }
  resume();
  const atStart=state.feet.slice(0,2);orbit(150);key("ArrowRight",16);
  assert.ok(state.feet[0]>atStart[0]+.65);
  assert.ok(Math.abs((atStart[1]-state.feet[1])/(state.feet[0]-atStart[0])-Math.tan(.18))<.02);
  key("w",480);const blocked=state.feet.slice(0,2);key("w",60);
  assert.ok(Math.hypot(state.feet[0]-blocked[0],state.feet[1]-blocked[1])<.03);
});

for(const yaw of [.68,.36])test("collect, prep, lift the lid, walk around the table and inspect samples at yaw "+yaw,t=>{
  const {state,tick,key,orbit,click,resume,arrive}=kitchen(t);
  if(yaw!==.68)orbit((.68-yaw)/.006);
  function investigate(point,id,prop){
    resume();click(point,yaw);arrive(id);assert.equal(state.prop,prop);
    if(prop==="eggs")assert.match(state.label.textContent,/鸡蛋盒/);
    resume();key("e",45);assert.equal(state.opened,id);assert.equal(state.prop,prop);resume();
  }
  const cart=furniture.find(f=>f.id==="cart");
  investigate([cart.x+.08,1.47,cart.z+.22],"fridge","eggs");
  investigate([.8,1.41,-4.25],"island","plate");
  investigate([2.05,1.98,-4.42],"stove","lid");
  for(const [x,z] of [[4.95,.35],[5.22,3.48],[5.05,4.87],[2.35,4.89]]){
    click([x,0,z],yaw);tick(420);
    assert.ok(Math.hypot(state.feet[0]-x,state.feet[1]-z)<.43,"floor waypoint "+[x,z]+" got "+state.feet.slice(0,2));
  }
  investigate([-.10,1.41,.12],"lab",undefined);
});

test("the orthographic overview contains the entire plinth and wall caps",()=>{
  for(const aspect of [16/9,1.1,9/16])for(const yaw of [.18,.68,1.24])for(const pitch of [.43,.59,.88]){
    const basis=cameraBasis([0,1.66,0],yaw,pitch),height=kitchenHalfHeight(aspect,yaw,pitch);
    for(const x of [-7.18,7.18])for(const y of [-.52,3.91])for(const z of [-5.51,5.51]){
      const p=sub([x,y,z],basis.target);
      assert.ok(Math.abs(dot(p,basis.right))<height*aspect*.95);
      assert.ok(Math.abs(dot(p,basis.up))<height*.81);
    }
  }
});
