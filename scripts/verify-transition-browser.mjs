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
const hidden="document.querySelector('#title-screen')?.hidden===true";
const free="document.querySelector('#game')?.inert===false";
const cover="document.querySelector('.fq-steam-cover')";
const q=JSON.stringify;
const load=(width,height,query,mobile=false)=>send("Emulation.setDeviceMetricsOverride",{width,height,mobile,deviceScaleFactor:1})
  .then(()=>send("Page.navigate",{url:file.href+query}));
async function tap(){
  const p=await js("(()=>{const r=document.querySelector('#start-game').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
  await send("Input.dispatchMouseEvent",{type:"mousePressed",...p,button:"left",buttons:1,clickCount:1});
  await send("Input.dispatchMouseEvent",{type:"mouseReleased",...p,button:"left",buttons:0,clickCount:1});
}
try{
  await send("Page.enable");await send("Runtime.enable");await send("Page.bringToFront");
  await send("Page.addScriptToEvaluateOnNewDocument",{source:`
    const store=new Map([["fq-tutorial-done","1"]]);
    Object.defineProperty(window,"localStorage",{value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}});
    const mode=new URL(location.href).searchParams.get("qa");
    const nativeRAF=window.requestAnimationFrame, getContext=HTMLCanvasElement.prototype.getContext;
    window.timing={};
    document.addEventListener("click",e=>{if(e.target.id==="start-game")timing.start=performance.now()},{capture:true});
    let first=true;
    window.requestAnimationFrame=function(callback){
      if(first && callback.name==="frame" && callback.toString().includes("renderer.draw")){
        first=false;
        const delay=mode==="slow"?800:mode==="timeout"?2300:0;
        if(delay){setTimeout(()=>nativeRAF.call(window,callback),delay);return 0;}
      }
      return nativeRAF.call(window,callback);
    };
    HTMLCanvasElement.prototype.getContext=function(type,...rest){
      if(this.id!=="world" || type!=="webgl")return getContext.call(this,type,...rest);
      timing.init=performance.now();
      const veil=document.querySelector(".fq-steam-cover");
      timing.cover=veil?Number(getComputedStyle(veil).opacity):null;
      const preview=document.querySelector(".fq-glimpse");
      timing.glimpse=preview?Number(getComputedStyle(preview).opacity):null;
      timing.sentinel=[this.width,this.height];
      if(mode==="failure")return null;
      // Keep the kitchen's real RAF and canvas resize path, but remove software
      // shader startup variance from the deterministic transition timing checks.
      if(mode!=="real")return new Proxy({
        drawArrays(){if(!timing.draw)timing.draw=performance.now();},
        getShaderParameter(){return true;},getProgramParameter(){return true;}
      },{get:(stub,key)=>stub[key]??(()=>0)});
      const gl=getContext.call(this,type,...rest);
      if(gl){
        const draw=gl.drawArrays;
        gl.drawArrays=function(...args){
          if(!timing.draw)timing.draw=performance.now();
          return draw.call(this,...args);
        };
      }
      return gl;
    };
    new MutationObserver(()=>{
      const title=document.querySelector("#title-screen");
      if(title?.classList.contains("fq-title-reveal")&&!timing.reveal)timing.reveal=performance.now();
      if(title?.hidden&&!timing.done)timing.done=performance.now();
    }).observe(document,{subtree:true,attributes:true,attributeFilter:["class","hidden"]});
  `});
  await load(800,450,"");
  await until("document.querySelector('#title-scene img')?.naturalWidth===1672 && document.querySelector('#game')?.inert");
  await tap();
  await until("!!document.querySelector('#fq-transition')");
  await until(hidden+" && "+free);
  const normal=await js("timing");
  assert.equal(normal.cover,1);
  assert.ok(normal.init>=normal.start+1090 && normal.draw>=normal.init && normal.reveal>=normal.draw,JSON.stringify(normal));
  assert.deepEqual(normal.sentinel,[1,1]);
  assert.ok(normal.glimpse>.35);
  assert.ok(normal.done>=normal.reveal);
  const waitBeyondGuide=Math.max(0,normal.reveal-Math.max(normal.init,normal.start+1250));
  const normalDuration=normal.done-normal.start-waitBeyondGuide;
  assert.ok(normalDuration>=2580 && normalDuration<=2800,JSON.stringify(normal));
  assert.ok(await js("document.activeElement.id==='game' && document.querySelector('#game-status').textContent==='欢迎回来，厨房醒啦！' && !document.querySelector('#title-screen').hasAttribute('aria-busy')"));
  console.log("Normal motion",normal);
  await load(390,844,"?qa=slow",true);
  await until("document.querySelector('#title-scene img')?.naturalWidth===941 && document.querySelector('#game')?.inert");
  await tap();
  await until("!!timing.init");
  assert.equal(await js("Number(getComputedStyle("+cover+").opacity)"),1);
  assert.ok(await js("!timing.reveal && document.querySelector('#game').inert"));
  await until("document.querySelector('#fq-transition').classList.contains('fq-steam-hold')");
  assert.equal(await js("Number(getComputedStyle(document.querySelector('.fq-glimpse')).opacity)"),1);
  assert.ok(await js("parseFloat(document.querySelector('#fq-transition').style.getPropertyValue('--steam-y'))>600 && getComputedStyle(document.querySelector('.fq-steam')).filter==='blur(6px)'"));
  await until(hidden+" && "+free);
  const slow=await js("timing");
  assert.ok(slow.draw>=slow.init+770 && slow.reveal>=slow.draw,JSON.stringify(slow));
  assert.ok(slow.done-slow.start-(slow.reveal-slow.init)<=2800,JSON.stringify(slow));
  console.log("Delayed first frame held under steam",slow);
  await load(800,450,"?station=fridge&qa=timeout");
  await until(hidden+" && "+free);
  assert.ok(await js("!timing.reveal && document.querySelector('#panel[open]')?.dataset.station==='fridge' && !!document.querySelector('.fallback-menu')"));
  const timeout=await js("timing");
  assert.ok(timeout.done-timeout.init>=1980 && timeout.done-timeout.init<=2200,JSON.stringify(timeout));
  await until("!!timing.draw");
  assert.equal(await js("getComputedStyle(document.querySelector('#world')).visibility"),"hidden");
  assert.ok(await js("!!document.querySelector('.fallback-menu') && !document.querySelector('#fq-transition')"));
  await load(800,450,"?station=fridge&qa=failure");
  await until(hidden+" && "+free);
  assert.ok(await js("!timing.reveal && !!document.querySelector('.fallback-menu') && !document.querySelector('#fq-transition')"));
  await load(800,450,"?demo=1");
  await until(hidden+" && "+free);
  assert.ok(await js("JSON.parse(localStorage.getItem('food-quest-v1')).pantry.includes('white-rice')"));
  await load(800,450,"?tutorial=1");
  await until("!!document.querySelector('#fq-transition')");
  assert.ok(await js("document.querySelector('.fq-tutorial').hidden"));
  await until(hidden+" && !document.querySelector('.fq-tutorial').hidden");
  await load(768,1024,"?qa=slow");
  await until("document.querySelector('#title-scene img')?.naturalWidth===941 && document.querySelector('#game')?.inert");
  await tap();
  await until("!!timing.init");
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  await until(hidden+" && "+free);
  assert.ok(await js("!!timing.draw && timing.done>=timing.draw && !timing.reveal"));
  await load(390,844,"?station=fridge",true);
  await until(hidden+" && "+free);
  assert.ok(await js("timing.cover===null && !document.querySelector('#fq-transition')"));
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
  await load(800,450,"?station=fridge&qa=real");
  await until("!!timing.draw && "+hidden+" && "+free);
  assert.ok(await js("timing.reveal>=timing.draw && timing.cover===1"));
  assert.deepEqual(errors,[]);
  console.log("Timeout, fallback, all three direct entry routes and reduced motion passed.");
} finally {
  socket.close();
  await fetch(endpoint+"/json/close/"+target.id,{signal:AbortSignal.timeout(3000)}).catch(()=>{});
}
