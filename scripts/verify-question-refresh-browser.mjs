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
const node=s=>"document.querySelector("+JSON.stringify(s)+")";
async function go(id){
  await send("Page.navigate",{url:file.href+"?station="+id+"&demo=1"});
  await until("document.querySelector('#panel[open]')?.dataset.station==="+JSON.stringify(id));
}
const click=s=>js(node(s)+".click()");
try{
  await send("Page.enable");await send("Runtime.enable");await send("Page.bringToFront");
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  await send("Emulation.setDeviceMetricsOverride",{width:1280,height:900,mobile:false,deviceScaleFactor:1});
  await go("tasks");
  const quizIDs=()=>js("[...document.querySelectorAll('.quiz-task')].map(c=>c.dataset.quiz)");
  const first=await quizIDs();
  assert.equal(first.length,4);
  for(let n=0;n<2;n++){
    await click(".quiz-refresh");
    const ids=await quizIDs();
    assert.equal(ids.length,4);assert.ok(ids.every(id=>!first.includes(id)));
    assert.equal(await js("document.querySelectorAll('.quiz-note strong').length"),0);
  }
  await click(".quiz-refresh");assert.deepEqual(await quizIDs(),first);
  await go("lab");
  await click(".na-empty + .na-actions button:first-child");
  await until("!!document.querySelector('.na-prediction-question')");
  const ask=()=>js(node(".na-prediction-question")+".textContent");
  const opts=()=>js("[...document.querySelectorAll('.na-predict .na-actions .na-chip')].map(b=>b.textContent)");
  const questions=new Set(),choices=new Set();
  for(let n=0;n<6;n++){
    questions.add(await ask());choices.add((await opts()).join("|"));
    assert.equal((await opts()).length,3);
    await click(".na-predict .quiz-list-head button");
  }
  assert.equal(questions.size,6);assert.equal(choices.size,6);
  await click(".na-predict .quiz-list-head button");
  await click(".na-predict .na-actions .na-chip:first-child");
  const media=[{width:1280,height:900,mobile:false},{width:390,height:844,mobile:true}];
  for(const view of media){
    await send("Emulation.setDeviceMetricsOverride",{...view,deviceScaleFactor:1});
    await go("island");
    await until("!!document.querySelector('.prep-paper .nut-value')");
    assert.ok(await js(`(()=>{const paper=document.querySelector(".prep-paper"),s=getComputedStyle(paper),r=paper.getBoundingClientRect(),basket=document.querySelector(".prep-basket").getBoundingClientRect();return s.overflowY==="auto"&&paper.scrollHeight>paper.clientHeight&&(r.bottom<=basket.top||r.top>=basket.bottom)})()`));
  }
  await go("stove");
  assert.equal(await js(node('.stove-food[data-food="white-rice"] small')+".textContent"),"不可下锅");
  await go("stars");
  await until("!!document.querySelector('.galaxy-hud-title')");
  assert.ok(!await js(node(".galaxy-hud")+".innerText.includes('null')"));
  assert.deepEqual(errors,[]);
  console.log("Three batches of four quizzes, six distinct prediction questions and option sets, confined nutrition on desktop/mobile, stove labels and clean galaxy HUD verified.");
}finally{
  socket.close();
  await fetch(endpoint+"/json/close/"+target.id,{signal:AbortSignal.timeout(3000)}).catch(()=>{});
}
