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



const file=new URL("../FoodQuest-UI-Lab.html",import.meta.url);
const q=JSON.stringify;
const node=s=>"document.querySelector("+q(s)+")";
const load=async station=>send("Page.navigate",{url:file.href+(station?"?station="+station+"&demo=1":"?demo=1")});
const waitStation=id=>until("document.querySelector('#panel[open]')?.dataset.station==="+q(id));
const click=selector=>js(node(selector)+".click()");
try{
  await send("Page.enable");await send("Runtime.enable");await send("Page.bringToFront");
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  await send("Emulation.setDeviceMetricsOverride",{width:1200,height:900,mobile:false,deviceScaleFactor:1});
  await send("Page.addScriptToEvaluateOnNewDocument",{source:`
    const storage=new Map([["fq-tutorial-done","1"]]);
    Object.defineProperty(window,"localStorage",{value:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}});
    const descriptor=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,"src");
    Object.defineProperty(HTMLImageElement.prototype,"src",{...descriptor,set(value){
      if(value.startsWith("data:image/svg+xml")&&decodeURIComponent(value).includes("人体探索墙"))window.poster=decodeURIComponent(value);
      descriptor.set.call(this,value);
    }});
  `});
  await load("");
  await until("!!window.poster");
  assert.ok(await js("poster.includes('#efddbc')&&poster.includes('大脑')&&poster.includes('心血管')&&poster.includes('骨骼')&&!poster.includes('#0c141b')"));
  for(const viewport of [{width:1200,height:900,mobile:false},{width:390,height:844,mobile:true}]){
    await send("Emulation.setDeviceMetricsOverride",{...viewport,deviceScaleFactor:1});
    await load("fridge");await waitStation("fridge");
    await until("document.querySelector('.fridge-basket-image')?.naturalWidth>0");
    assert.ok(await js(`(()=>{const box=s=>document.querySelector(s).getBoundingClientRect(), note=box(".fridge-intro .detective-note"), basket=box(".fridge-basket-hud"), detail=box(".fridge-layout"), badge=box(".fridge-basket-count");return note.right<basket.left&&basket.bottom<detail.top&&badge.right<=basket.right})()`));
    assert.match(await js(node(".nut-food-facts summary")+".textContent"),/77\.5 kcal/);
    await click(".nut-mode:last-child");
    assert.match(await js(node(".nut-food-facts summary")+".textContent"),/155 kcal/);
    await click(".nut-food-facts summary");
    assert.ok(await js("document.querySelector('.nut-food-facts details[open] a').href.includes('173424')"));
  }
  await load("tasks");await waitStation("tasks");
  assert.equal(await js("document.querySelectorAll('.quiz-task').length"),4);
  assert.equal(await js("document.querySelectorAll('.quiz-task .quiz-note strong').length"),0);
  const egg='[data-quiz="egg"]';
  await click(egg+" .quiz-choices button:first-child");
  assert.ok(await js(node(egg+" .quiz-note")+".textContent.startsWith('再想想')"));
  await click(egg+" .quiz-choices button:last-child");
  assert.ok(!(await js(node(egg+" .quiz-note")+".textContent")).includes("氨基酸"));
  await click(egg+" .quiz-choices button:nth-child(2)");
  assert.match(await js(node(egg+" .quiz-note strong")+".textContent"),/氨基酸/);
  assert.ok(await js("JSON.parse(localStorage.getItem('food-quest-v1')).quiz.egg===true"));
  const gut='[data-quiz="gut"]';
  await click(gut+" .quiz-tools .quiz-quiet");
  assert.equal(await js(node(gut+" .quiz-note")+".textContent"),"");
  await click(gut+" .quiz-tools .chip");
  assert.match(await js(node(gut+" .quiz-note strong")+".textContent"),/小肠/);
  assert.ok(!await js("JSON.parse(localStorage.getItem('food-quest-v1')).quiz.gut"));
  await load("island");await waitStation("island");
  await until("!!document.querySelector('.prep-metrics progress')");
  assert.match(await js(node('.prep-metric[data-nutrient="protein"] .nut-context')+".textContent"),/%/);
  await click(".prep-paper .nut-mode:last-child");
  assert.match(await js(node(".prep-paper .nut-basis")+".textContent"),/等重/);
  await load("lab");await waitStation("lab");
  await click(".na-empty + .na-actions button:first-child");
  await until("!!document.querySelector('.na-row .nut-context')");
  await click(".na-data .nut-mode:last-child");
  await click(".na-row .na-channel");
  assert.ok(await js("!!document.querySelector('.na-sources:not([hidden]) a[href*=fdc]')"));
  assert.deepEqual(errors,[]);
  console.log("Warm 3D poster, desktop/mobile fridge clearance, serving/source controls, four hidden-by-default quizzes, wrong-answer hints, correct unlock and opt-in reveal verified.");
} finally{
  socket.close();
  await fetch(endpoint+"/json/close/"+target.id,{signal:AbortSignal.timeout(3000)}).catch(()=>{});
}
