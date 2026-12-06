import {writeFile} from "node:fs/promises";
import {setTimeout as wait} from "node:timers/promises";
import {setTimeout,clearTimeout} from "node:timers";

const endpoint="http://127.0.0.1:9241";
const response=await fetch(endpoint+"/json/new?about:blank",{method:"PUT",signal:AbortSignal.timeout(5000)});
const target=await response.json();
const socket=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((yes,no)=>{
  const timeout=setTimeout(()=>no(Error("socket timeout")),5000);
  socket.addEventListener("open",()=>{clearTimeout(timeout);yes();},{once:true});
  socket.addEventListener("error",no,{once:true});
});
let id=0;
const pending=new Map(), errors=[];
socket.addEventListener("message",event=>{
  const message=JSON.parse(event.data);
  if(message.method==="Runtime.exceptionThrown")errors.push(message.params.exceptionDetails.text);
  const cb=pending.get(message.id);
  if(cb){pending.delete(message.id);cb(message);}
});
function send(method,params={}){
  return new Promise((yes,no)=>{
    const command=++id;
    const timeout=setTimeout(()=>{pending.delete(command);no(Error("timeout "+method));},8000);
    pending.set(command,message=>{clearTimeout(timeout);if(message.error)no(Error(JSON.stringify(message.error)));else yes(message.result);});
    socket.send(JSON.stringify({id:command,method,params}));
  });
}
async function js(expression){
  const a=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
  if(a.exceptionDetails)throw Error(JSON.stringify(a.exceptionDetails));
  return a.result.value;
}
async function shot(name){
  const data=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
  await writeFile(new URL("../qa-replay/"+name+".png",import.meta.url),Buffer.from(data.data,"base64"));
  console.log("shot:",name);
}
const {mkdir}=await import("node:fs/promises");
await mkdir(new URL("../qa-replay/",import.meta.url),{recursive:true});
try{
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  const file=new URL("../FoodQuest-UI-Lab.html",import.meta.url);
  file.searchParams.set("demo","1");
  await send("Page.navigate",{url:file.href});
  await wait(1800);
  console.log("title:",await js("document.title"));
  console.log("body text:",(await js("document.body.innerText")).slice(0,600));
  await shot("01-home");
  // 尝试点击各站点标签 / 按钮，记录可用操作
  const buttons=await js("[...document.querySelectorAll('button')].map(b=>({t:b.textContent.trim().slice(0,20),id:b.id,cls:b.className.slice(0,40)})).slice(0,40)");
  console.log("buttons:",JSON.stringify(buttons,null,1));
} finally {
  socket.close();
  await fetch(endpoint+"/json/close/"+target.id,{signal:AbortSignal.timeout(3000)}).catch(()=>{});
}
