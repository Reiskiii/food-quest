import {writeFile,mkdir} from "node:fs/promises";
import {setTimeout as wait} from "node:timers/promises";
import {setTimeout,clearTimeout} from "node:timers";

const endpoint="http://127.0.0.1:9241";
const stations=["fridge","island","stove","tasks","body","stars"];
await mkdir(new URL("../qa-replay/",import.meta.url),{recursive:true});
for(const station of stations){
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
  try{
    await send("Page.enable");await send("Runtime.enable");
    await send("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
    const file=new URL("../FoodQuest-UI-Lab.html",import.meta.url);
    file.searchParams.set("demo","1");file.searchParams.set("station",station);
    await send("Page.navigate",{url:file.href});
    await wait(1500);
    const info=await js(`({panel:document.querySelector('#panel')?.dataset.station,open:document.querySelector('#panel')?.open,text:(document.querySelector('#panel-content')?.innerText||'').slice(0,300)})`);
    console.log(station,JSON.stringify(info));
    const data=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
    await writeFile(new URL("../qa-replay/station-"+station+".png",import.meta.url),Buffer.from(data.data,"base64"));
    if(errors.length)console.log("ERRORS",station,errors);
  } catch(e){console.log("FAIL",station,e.message);} finally{
    socket.close();
    await fetch(endpoint+"/json/close/"+target.id,{signal:AbortSignal.timeout(3000)}).catch(()=>{});
  }
}
