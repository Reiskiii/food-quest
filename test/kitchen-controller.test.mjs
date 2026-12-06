import test from "node:test";
import assert from "node:assert/strict";
import {cameraBasis,dot,kitchenHalfHeight,sub} from "../public/math.mjs";
import {startKitchen} from "../public/kitchen.mjs";
import {canStand,stations,furniture,fridgePose} from "../public/world-layout.mjs";
import {readFile} from "node:fs/promises";
import {labMotion} from "../scripts/lab-motion.mjs";

// Exercise the real frame loop and pointer hit-testing with a recording WebGL sink.
function kitchen(t,controller=startKitchen){
  const saved=new Map();
  function inject(name,value){saved.set(name,globalThis[name]);globalThis[name]=value;}
  t.after(()=>{for(const [name,value] of saved)value===undefined?delete globalThis[name]:globalThis[name]=value;});
  const state={paused:false},events={},pointer={};
  let frame,stamp=performance.now();
  const gl=new Proxy({
    getShaderParameter:()=>true,getProgramParameter:()=>true,getUniformLocation:(_,name)=>name,
    uniform4f:(name,...args)=>{if(name==="feet"){state.feet=args;state.poses=[];}
      if(name==="pose")state.poses.push(args);}
  },{get:(object,key)=>object[key]??(()=>({}))});
  const canvas={clientWidth:1100,clientHeight:720,getContext:()=>gl,setPointerCapture(){},
    addEventListener:(kind,fn)=>pointer[kind]=fn,getBoundingClientRect:()=>({left:0,top:0,width:1100,height:720})};
  inject("document",{querySelector:selector=>selector==="#world"?canvas:selector==="#map-labels"?{append(){}}:{firstElementChild:{style:{}}},
    createElement:()=>state.label={style:{}}});
  inject("devicePixelRatio",1);
  inject("requestAnimationFrame",fn=>{frame=fn;});
  inject("addEventListener",(kind,fn)=>events[kind]=fn);
  const game=controller({open:(id,prop)=>{state.opened=id;state.prop=prop;state.paused=true;},nearby:id=>state.near=id,message(){},paused:()=>state.paused,canceled(){}});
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

test("the UI Lab runtime doubles both actor speeds and can still reach each station",async t=>{
  const url=new URL("../public/kitchen.mjs",import.meta.url);
  const source=labMotion(await readFile(url,"utf8")).replace(/from "\.\/([^"]+)"/g,(_,name)=>'from "'+new URL(name,url)+'"');
  const {startKitchen:labKitchen}=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
  const readings=[];
  for(const [label,controller] of [["original",startKitchen],["lab",labKitchen]]){
    await t.test(label,sub=>{
      const {state,key,game,arrive,resume}=kitchen(sub,controller);
      const before=state.feet.slice();
      key("w",2);
      const walk=Math.hypot(state.feet[0]-before[0],state.feet[1]-before[1]);
      let detective=0;
      for(let i=0;i<28;i++){
        const feet=state.feet.slice();
        key("w",1);
        detective=Math.max(detective,Math.hypot(state.feet[2]-feet[2],state.feet[3]-feet[3]));
      }
      readings.push([walk,detective]);
      for(const station of stations){resume();game.travel(station.id);arrive(station.id);}
    });
  }
  // The follow target can be closer than one full step, so check the cap separately.
  assert.ok(Math.abs(readings[1][0]/readings[0][0]-2)<.002);
  assert.ok(readings[1][1]>readings[0][1]);
  assert.ok(source.includes("dt*10.8/Math.max"));
});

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

test("detective faces Liu's back before walking and after changes of direction",t=>{
  const {state,key,tick}=kitchen(t);
  function check(){
    const [px,pz,ex,ez]=state.feet;
    const player=state.poses.find(([x,,z])=>x===px && z===pz);
    const egg=state.poses.find(([x,,z])=>x===ex && z===ez);
    assert.ok(player && egg);
    const fx=Math.sin(player[3]),fz=Math.cos(player[3]);
    const dx=px-.28*fx-ex,dz=pz-.28*fz-ez;
    const alignment=(Math.sin(egg[3])*dx+Math.cos(egg[3])*dz)/Math.hypot(dx,dz);
    assert.ok(alignment>.98,"face points at the back of Liu");
    assert.ok((px-ex)*fx+(pz-ez)*fz>.60,"detective stands behind Liu");
  }
  check();key("a",22);tick(100);check();key("d",22);tick(100);check();
});

test("fridge turns in place toward the floor plant and the upper door pivots at its hinge",t=>{
  const {state,game,tick}=kitchen(t);
  const fridge=stations.find(s=>s.id==="fridge"),plant=furniture.find(s=>s.id==="fern");
  assert.deepEqual([fridge.x,fridge.z],[-6.04,-2.66]);
  assert.equal(fridgePose.yaw,Math.atan2(plant.x-fridge.x,plant.z-fridge.z));
  const door=()=>state.poses.find(([x,,z])=>x===fridgePose.hingeX && z===fridgePose.hingeZ);
  assert.equal(door()[3],fridgePose.yaw);
  game.travel("fridge");
  for(let i=0;i<650 && !state.opened;i++)tick();
  assert.equal(state.opened,"fridge");assert.ok(door()[3]<fridgePose.yaw-.9);
  tick(240);assert.ok(Math.abs(door()[3]-fridgePose.yaw)<.001);
});
