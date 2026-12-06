import assert from "node:assert/strict";
import {writeFile} from "node:fs/promises";
import {setTimeout as wait} from "node:timers/promises";
import {setTimeout,clearTimeout} from "node:timers";

const endpoint=process.argv[2] ?? "http://127.0.0.1:9241";
const response=await fetch(endpoint+"/json/new?about:blank",{method:"PUT",signal:AbortSignal.timeout(5000)});
const target=await response.json();
const socket=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((yes,no)=>{
  const timeout=setTimeout(()=>no(Error("Could not open browser test socket")),5000);
  socket.addEventListener("open",()=>{clearTimeout(timeout);yes();},{once:true});
  socket.addEventListener("error",no,{once:true});
});
let id=0;
const pending=new Map(), errors=[];
socket.addEventListener("message",event=>{
  const message=JSON.parse(event.data);
  if(message.method==="Runtime.exceptionThrown")errors.push(message.params.exceptionDetails);
  const callback=pending.get(message.id);
  if(callback){pending.delete(message.id);callback(message);}
});

function send(method,params={}) {
  return new Promise((yes,no)=>{
    const command=++id;
    const timeout=setTimeout(()=>{
      pending.delete(command);
      no(Error("Browser timeout during "+method));
    },7500);
    pending.set(command,message=>{
      clearTimeout(timeout);
      if(message.error)no(Error(JSON.stringify(message.error)));
      else yes(message.result);
    });
    socket.send(JSON.stringify({id:command,method,params}));
  });
}

async function js(expression) {
  const answer=await send("Runtime.evaluate",{expression,returnByValue:true});
  if(answer.exceptionDetails)throw Error(JSON.stringify(answer.exceptionDetails));
  return answer.result.value;
}

async function until(expression) {
  for(let i=0;i<60;i++){
    if(await js(expression))return;
    await wait(60);
  }
  throw Error("Condition failed: "+expression+" "+JSON.stringify(errors));
}

const file=new URL("../FoodQuest-UI-Lab.html",import.meta.url);
file.searchParams.set("station","fridge");
const q=s=>JSON.stringify(s);
const node=s=>"document.querySelector("+q(s)+")";
const mouse=(type,coords)=>send("Input.dispatchMouseEvent",{type,...coords,
  button:"left",buttons:type==="mouseReleased"?0:1,clickCount:1});
const touch=(type,coords)=>send("Input.dispatchTouchEvent",{type,touchPoints:coords?[{...coords,id:0}]:[]});
const title=(text)=>js("[...document.querySelectorAll('button')].find(b=>b.textContent==="+q(text)+")?.click()");
const badge=()=>js(node(".fridge-basket-count")+".textContent");
const fridge=id=>'.food-card[data-food="'+id+'"]';
const shelf=id=>'.prep-food[data-food="'+id+'"]';
const bite=id=>'.prep-bite[data-food="'+id+'"]';
const energy=()=>js(node('[data-nutrient="energy"] b')+".textContent");

async function point(selector) {
  return js("(()=>{const r="+node(selector)+".getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
}

async function click(selector) {
  const coords=await point(selector);
  await mouse("mousePressed",coords);
  await mouse("mouseReleased",coords);
}

async function drag(source,destination,valid=true) {
  const from=await point(source);
  const to=typeof destination==="string" ? await point(destination) : destination;
  await js(`window.prepPointerLog=[];for(const event of ["pointermove","pointerdown","lostpointercapture"])document.addEventListener(event,e=>window.prepPointerLog.push([e.type,e.clientX,e.clientY,e.target.className]),{capture:true,once:true});`);
  // Lift straight out of the shelf first, matching the touch drag gesture.
  await mouse("mousePressed",from);
  assert.equal(await js(node(".prep-ghost img")+"?.naturalWidth"),160);
  await mouse("mouseMoved",{x:from.x,y:from.y-20});
  await mouse("mouseMoved",to);
  await wait(48);
  if(valid){
    try {await until(node(".prep-plate")+'.classList.contains("is-target")');}
    catch(error){
      console.log("Drag trace",from,to,await js(`({events:window.prepPointerLog,plate:document.querySelector('.prep-plate').getBoundingClientRect().toJSON(),ghost:document.querySelector('.prep-ghost')?.style.transform,view:[innerWidth,innerHeight]})`));
      await shot("prep-test-debug.png");
      throw error;
    }
  }
  await mouse("mouseReleased",to);
}

async function verifyViewport(width,height) {
  const bounds=await js(`(()=>{
    const sel=['.prep-porcelain','.prep-paper','.prep-basket','.prep-actions'];
    const [plate,paper,basket,actions]=sel.map(s=>document.querySelector(s).getBoundingClientRect());
    const separate=plate.right<=paper.left||plate.bottom<=paper.top;
    const scroll=document.querySelector('#panel');
    return {width:innerWidth,height:innerHeight,separate,horizontal:scroll.scrollWidth,
      bounds:[plate,paper,basket,actions].map(r=>[r.left,r.top,r.right,r.bottom])};
  })()`);
  assert.equal(bounds.width,width);
  assert.equal(bounds.height,height);
  assert.ok(bounds.separate);
  assert.equal(bounds.horizontal,width);
  for(const [left,top,right,bottom] of bounds.bounds)
    assert.ok(left>=0 && top>=0 && right<=width && bottom<=height,JSON.stringify(bounds));
}

async function shot(name) {
  if(process.env.FQ_QA_NO_SCREENSHOTS==="1")return;
  const data=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
  await writeFile(new URL("../"+name,import.meta.url),Buffer.from(data.data,"base64"));
}

try {
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Page.addScriptToEvaluateOnNewDocument",{source:`if(location.protocol==="file:"){
    const items=new Map();
    Object.defineProperty(window,"localStorage",{value:{
      getItem:key=>items.get(key)??null,
      setItem:(key,value)=>items.set(key,value),
    }});
  }`});
  await send("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send("Page.navigate",{url:file.href});
  await until('document.querySelector(".fridge-basket-count")?.textContent==="0"');
  assert.equal(await js("location.protocol"),"file:");
  await until("[...document.querySelectorAll('.food-card img')].every(img=>img.naturalWidth===160 && img.alt)");
  await click(fridge("white-rice"));
  assert.equal(await badge(),"0");
  assert.equal(await js("document.querySelectorAll('.fridge-flight').length"),1);
  const flightFrom=await js("getComputedStyle(document.querySelector('.fridge-flight')).transform");
  await wait(210);
  const flightTo=await js("getComputedStyle(document.querySelector('.fridge-flight')).transform");
  assert.notEqual(flightFrom,flightTo);
  assert.equal(await badge(),"0");
  await until('document.querySelector(".fridge-basket-count").textContent==="1"');
  await click(fridge("white-rice"));
  assert.equal(await js("document.querySelectorAll('.fridge-flight').length"),0);
  assert.equal(await badge(),"1");
  await click(fridge("hard-boiled-egg"));
  await click(fridge("broccoli-cooked"));
  await title("去料理备餐台");
  await until("Boolean(document.querySelector('.prep-plate'))");
  assert.equal(await js("document.querySelectorAll('.prep-food[data-owned=true]').length"),3);
  assert.equal(await js(node(".prep-porcelain")+".naturalWidth"),512);
  assert.equal(await energy(),"0");
  await drag(shelf("white-rice"),".prep-plate");
  const count=await js("document.querySelectorAll('.prep-crumb').length");
  assert.ok(count>=6 && count<=10);
  await until('document.querySelector(\'[data-nutrient="energy"] b\').textContent==="195"');
  assert.equal(await js(node('[data-nutrient="protein"] b')+".textContent"),"4.04");
  await drag(shelf("white-rice"),".prep-plate");
  await until('document.querySelector(\'[data-nutrient="energy"] b\').textContent==="390"');
  assert.equal(await js(node(bite("white-rice")+" small")+".textContent"),"300 g");
  await drag(shelf("hard-boiled-egg"),{x:1395,y:215},false);
  await until("!document.querySelector('.prep-ghost')");
  assert.equal(await energy(),"390");
  await drag(bite("white-rice"),".prep-basket-contents",false);
  await until('document.querySelector(\'[data-nutrient="energy"] b\').textContent==="0"');
  await drag(shelf("hard-boiled-egg"),".prep-plate");
  await until('Boolean(document.querySelector(\'.prep-bite[data-food="hard-boiled-egg"]\'))');
  await wait(460);
  await click(bite("hard-boiled-egg"));
  await until('document.querySelector(\'[data-nutrient="energy"] b\').textContent==="0"');
  for(const id of ["white-rice","hard-boiled-egg","broccoli-cooked"])await drag(shelf(id),".prep-plate");
  await until('document.querySelector(\'[data-nutrient="energy"] b\').textContent==="300.5"');
  await wait(500);
  await verifyViewport(1440,900);
  await shot("prep-table-1440x900.png");
  console.log("Desktop fridge flight, backlog, duplicate, drop, removal and nutrients verified.");

  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:1});
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  await wait(240);
  await verifyViewport(390,844);
  const from=await point(shelf("white-rice"));
  await touch("touchStart",from);
  await touch("touchMove",{x:from.x-16,y:from.y});
  await touch("touchMove",{x:from.x-51,y:from.y});
  await touch("touchEnd");
  assert.ok(await js(node(".prep-shelf")+".scrollLeft")>0);
  await js(node(".prep-shelf")+".scrollLeft=0");
  await wait(150);
  const starting=await point(shelf("white-rice"));
  const plate=await point(".prep-plate");
  await touch("touchStart",starting);
  await touch("touchMove",{x:starting.x,y:starting.y-25});
  await touch("touchMove",plate);
  await touch("touchEnd");
  assert.equal(await energy(),"495.5");
  assert.equal(await js("document.querySelectorAll('.prep-crumb').length"),0);
  await verifyViewport(390,844);
  await shot("prep-table-390x844.png");
  await title("去冰箱");
  await until("Boolean(document.querySelector('.fridge-basket-count'))");
  assert.equal(await badge(),"3");
  await js(node(fridge("brown-rice"))+'.scrollIntoView({block:"nearest"})');
  await wait(180);
  const next=await point(fridge("brown-rice"));
  await touch("touchStart",next);
  await touch("touchEnd");
  await until('document.querySelector(".fridge-basket-count").textContent==="4"');
  assert.equal(await js("document.querySelectorAll('.fridge-flight').length"),0);
  assert.deepEqual(errors,[]);
  console.log("Mobile horizontal shelf scroll, touch drag and reduced-motion collection verified.");
} finally {
  socket.close();
  await fetch(endpoint+"/json/close/"+target.id,{signal:AbortSignal.timeout(3000)}).catch(()=>{});
}

