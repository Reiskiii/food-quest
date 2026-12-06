import {writeFile,mkdir} from "node:fs/promises";
import {setTimeout as wait} from "node:timers/promises";
import {setTimeout,clearTimeout} from "node:timers";

const endpoint="http://127.0.0.1:9241";
await mkdir(new URL("../qa-tutorial/",import.meta.url),{recursive:true});
const response=await fetch(endpoint+"/json/new?about:blank",{method:"PUT",signal:AbortSignal.timeout(5000)});
const target=await response.json();
const socket=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((yes,no)=>{
  const t=setTimeout(()=>no(Error("socket timeout")),5000);
  socket.addEventListener("open",()=>{clearTimeout(t);yes();},{once:true});
  socket.addEventListener("error",no,{once:true});
});
let id=0;const pending=new Map(),errors=[];
socket.addEventListener("message",e=>{
  const m=JSON.parse(e.data);
  if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails.text);
  const cb=pending.get(m.id);if(cb){pending.delete(m.id);cb(m);}
});
const send=(method,params={})=>new Promise((yes,no)=>{
  const c=++id;const t=setTimeout(()=>{pending.delete(c);no(Error("timeout "+method));},8000);
  pending.set(c,m=>{clearTimeout(t);if(m.error)no(Error(JSON.stringify(m.error)));else yes(m.result);});
  socket.send(JSON.stringify({id:c,method,params}));
});
const js=async expression=>{
  const a=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
  if(a.exceptionDetails)throw Error(JSON.stringify(a.exceptionDetails));return a.result.value;
};
const snap=async name=>{
  const data=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
  await writeFile(new URL("../qa-tutorial/"+name+".png",import.meta.url),Buffer.from(data.data,"base64"));
  console.log("shot:",name);
};
const info=async()=>js(`(() => {
  const c=document.querySelector('.fq-tutorial-card');
  if(!c||c.hidden)return {active:false};
  const q=s=>c.querySelector(s);
  const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)};};
  return {
    active:true,
    step:document.body.dataset.tutorialStep,
    title:q('h2')?.textContent,
    text:q('.fq-text')?.textContent,
    hint:q('.fq-hint')?.textContent,
    hintHidden:q('.fq-hint')?.hidden,
    buttons:[...c.querySelectorAll('button')].map(b=>b.textContent.trim()),
    card:rect(c),
    ring:rect(document.querySelector('.fq-ring:not([hidden])')),
    modal:document.body.classList.contains('fq-tutorial-modal'),
    inert:document.querySelector('#game')?.inert
  };
})()`);
const clickText=async text=>js(`(() => {
  const b=[...document.querySelectorAll('.fq-tutorial-card button')].find(x=>x.textContent.trim()===${JSON.stringify(text)});
  if(!b)return false;b.click();return true;
})()`);
const log=async label=>console.log(label,JSON.stringify(await info()));

try{
  await send("Page.enable");await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  const file=new URL("../FoodQuest-UI-Lab.html",import.meta.url);
  file.searchParams.set("demo","1");file.searchParams.set("tutorial","1");
  await send("Page.navigate",{url:file.href});
  await wait(3600);
  await log("STEP0");await snap("step-0");
  console.log("click start:",await clickText("开始探索"));await wait(500);
  await log("STEP1");await snap("step-1");
  await wait(5200);await log("STEP1-hint");await snap("step-1-hint");
  console.log("click navigate:",await clickText("导航到冰箱"));await wait(900);
  await log("STEP2");await snap("step-2");
  // 选一个还没收集的食材
  const picked=await js(`(() => {
    const cards=[...document.querySelectorAll('.fridge-picks .food-card')];
    const c=cards.find(x=>!x.querySelector('small'));
    if(!c)return false;c.click();return true;
  })()`);
  console.log("picked food:",picked);await wait(1200);
  await log("STEP3");await snap("step-3");
  console.log("click island:",await clickText("去备餐台"));await wait(900);
  const added=await js(`(() => {
    const c=document.querySelector('.prep-food[data-owned="true"]');
    if(!c)return false;c.click();return true;
  })()`);
  console.log("added to plate:",added);await wait(1200);
  await log("STEP4");await snap("step-4");
  console.log("click lab:",await clickText("打开营养实验台"));await wait(900);
  await log("STEP5");await snap("step-5");
  console.log("click body:",await clickText("去人体探索墙"));await wait(900);
  await log("STEP6");await snap("step-6");
  console.log("click finish:",await clickText("开始自由探索"));await wait(500);
  await log("AFTER");await snap("after");
  if(errors.length)console.log("ERRORS",errors);
}catch(e){console.log("FAIL",e.message);}finally{
  socket.close();
  await fetch(endpoint+"/json/close/"+target.id,{signal:AbortSignal.timeout(3000)}).catch(()=>{});
}
