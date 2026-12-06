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
  for(let i=0;i<270;i++){
    if(await js(expression))return;
    await wait(60);
  }
  throw Error("Condition failed: "+expression+" "+JSON.stringify(errors));
}



const base=process.argv[3]??"http://127.0.0.1:3068/";
const offline=new URL("../FoodQuest-UI-Lab.html",import.meta.url);
const spot=selector=>"document.querySelector("+JSON.stringify(selector)+")";
const load=url=>send("Page.navigate",{url});
const station=id=>"document.querySelector('#panel[open]')?.dataset.station==="+JSON.stringify(id);
const click=selector=>js(spot(selector)+".click()");
async function dragToScale(id){
  const points=await js(`[...document.querySelectorAll('.stove-food[data-food="${id}"],.stove-tray')].map(el=>{
    const r=el.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2};
  })`);
  const [from,to]=points;
  await send("Input.dispatchMouseEvent",{type:"mousePressed",...from,button:"left",buttons:1,clickCount:1});
  await send("Input.dispatchMouseEvent",{type:"mouseMoved",...to,button:"left",buttons:1});
  await until("document.querySelector('.stove-tray')?.classList.contains('is-target')");
  await send("Input.dispatchMouseEvent",{type:"mouseReleased",...to,button:"left",buttons:0,clickCount:1});
}
async function label(name,condition,grams){
  await js(`(()=>{
    const form=document.querySelector('.stove-label-form');
    const values=${JSON.stringify([name,condition,grams])};
    [...form.querySelectorAll('input')].forEach((input,index)=>{input.value=values[index];});
    form.requestSubmit();
  })()`);
}
try{
  await send("Page.enable");await send("Runtime.enable");await send("Page.bringToFront");
  await send("Storage.clearDataForOrigin",{origin:new URL(base).origin,storageTypes:"local_storage"});
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  await send("Emulation.setDeviceMetricsOverride",{width:1200,height:900,mobile:false,deviceScaleFactor:1});
  await load(base+"?station=stove");
  await until(station("stove"));
  assert.equal(await js(spot(".stove-basket-list button")+".textContent"),"去冰箱收集食材");
  await click(".stove-basket-list button");
  await until(station("fridge"));
  await until("!!document.querySelector('.food-card[data-food=white-rice-raw]')");
  await click(".food-card[data-food=white-rice-raw]");
  await click(".food-card[data-food=apple]");
  await until("JSON.parse(localStorage.getItem('food-quest-v1')).pantry.length===2");
  await load(base+"?station=stove");
  await until(station("stove")+" && !!document.querySelector('.stove-tray') && document.querySelector('.stove-scale-art').naturalWidth>0");
  await dragToScale("apple");
  assert.match(await js(spot(".stove-weight-label")+".textContent"),/样品重量/);
  assert.ok(await js(spot(".stove-cook")+".hidden"));
  await click(".stove-scale-actions button:last-child");
  await dragToScale("white-rice-raw");
  assert.match(await js(spot(".stove-weight-label")+".textContent"),/150 g/);
  assert.ok(await js("!document.querySelector('.stove-cook .chip') && !document.querySelector('.stove-fire').disabled"));
  await click(".stove-fire");
  await until("document.querySelector('.stove-readout').textContent.includes('390')");
  assert.match(await js(spot(".stove-water-note")+".textContent"),/240 g/);
  assert.match(await js(spot(".stove-compare")+".textContent"),/365 kcal/);
  await label("白米","生",150);
  await label("白米饭","熟",390);
  await click(".stove-handoff .primary");
  await until(station("lab")+" && !!document.querySelector('.stove-lab-note:not([hidden])')");
  assert.match(await js(spot(".stove-lab-note")+".textContent"),/100 g/);
  assert.match(await js(spot(".na-meals")+".textContent"),/100 g.*100 g/);
  await load(base+"?station=tasks");
  await until(station("tasks")+" && !!document.querySelector('.stove-record')");
  await js(spot(".stove-record")+".open=true");
  assert.match(await js(spot(".stove-record")+".innerText"),/白米饭.*熟.*390 g/);
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,mobile:true,deviceScaleFactor:1});
  await load(offline.href+"?station=stove&demo=1");
  await until(station("stove")+" && document.querySelector('.stove-scale-art')?.naturalWidth>0");
  assert.match(await js(spot(".stove-scale-art")+".src"),/^data:image\/webp/);
  await click(".stove-food[data-food=eggs]");await click(".stove-tray");await click(".stove-fire");
  await until("document.querySelector('.stove-compare').hidden===false");
  assert.match(await js(spot(".stove-compare")+".textContent"),/熟重 · 示意重量/);
  assert.equal(await js("document.documentElement.scrollWidth"),390);
  assert.deepEqual(errors,[]);
  console.log("Web collection, real drag, unpaired food, rice heating, labels, lab slots, persisted journal and 390px offline demo passed.");
} finally {
  socket.close();
  await fetch(endpoint+"/json/close/"+target.id,{signal:AbortSignal.timeout(3000)}).catch(()=>{});
}
