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
let id=0;const pending=new Map();
socket.addEventListener("message",e=>{
  const m=JSON.parse(e.data);const cb=pending.get(m.id);if(cb){pending.delete(m.id);cb(m);}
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
};
const info=async()=>js(`(() => {
  const c=document.querySelector('.fq-tutorial-card');
  if(!c||c.hidden)return {active:false};
  const q=s=>c.querySelector(s);
  const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)};};
  return {step:document.body.dataset.tutorialStep,title:q('h2')?.textContent,
    text:q('.fq-text')?.textContent, hint:q('.fq-hint')?.textContent,hintHidden:q('.fq-hint')?.hidden,
    buttons:[...c.querySelectorAll('button')].map(b=>b.textContent.trim()),
    card:rect(c),ring:rect(document.querySelector('.fq-ring:not([hidden])'))};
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
  await wait(3400);
  await clickText("开始探索");await wait(400);
  await clickText("导航到冰箱");await wait(800);
  // 收集一个还没收集的食材（data-food 不在已收集列表）
  const picked=await js(`(() => {
    const cards=[...document.querySelectorAll('.food-card')];
    const c=cards.find(x=>!x.querySelector('small')&&!x.closest('.prep-shelf'));
    if(!c)return {ok:false,n:cards.length};
    const id=c.dataset.food;c.click();return {ok:true,id};
  })()`);
  console.log("picked:",JSON.stringify(picked));await wait(1500);
  await log("AFTER-COLLECT");await snap("step3-collected");
  // 现在应该进入"动手搭餐"，找按钮
  let b=await info();
  console.log("buttons:",JSON.stringify(b.buttons));
  const goIsland=await clickText("去备餐台");console.log("goIsland:",goIsland);await wait(900);
  const added=await js(`(() => {
    const c=[...document.querySelectorAll('.prep-food')].find(x=>x.dataset.owned==='true');
    if(!c)return false;c.click();return true;
  })()`);
  console.log("added:",added);await wait(1200);
  await log("AFTER-PLATE");await snap("step4-plate");
  b=await info();console.log("buttons:",JSON.stringify(b.buttons));
  console.log("click lab:",await clickText("打开营养实验台"));await wait(900);
  await log("STEP5");await snap("step5-lab");
  console.log("click body:",await clickText("去人体探索墙"));await wait(900);
  await log("STEP6");await snap("step6-body");
  console.log("click finish:",await clickText("开始自由探索"));await wait(500);
  await log("AFTER");await snap("after2");
}catch(e){console.log("FAIL",e.message);}finally{
  socket.close();
  await fetch(endpoint+"/json/close/"+target.id,{signal:AbortSignal.timeout(3000)}).catch(()=>{});
}
