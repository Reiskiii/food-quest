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
file.searchParams.set("station","stars");
const q=JSON.stringify;
const node=s=>"document.querySelector("+q(s)+")";
const count=level=>"document.querySelectorAll("+q('.galaxy-node[data-level="'+level+'"]:not([aria-hidden=true])')+").length";
const center=async s=>js("(()=>{const r="+node(s)+".getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()");
const ready=s=>"Number("+node(s)+"?.style.opacity)===1";
const mouse=(type,p,button="none",buttons=0)=>send("Input.dispatchMouseEvent",{type,...p,button,buttons,clickCount:type==="mouseMoved"?0:1});
async function click(s){
  const p=await center(s);
  await mouse("mousePressed",p,"left",1);
  await mouse("mouseReleased",p,"left");
}
async function screenshot(name){
  const data=await send("Page.captureScreenshot",{format:"png"});
  await writeFile(new URL("../"+name,import.meta.url),Buffer.from(data.data,"base64"));
}
const close=(real,target)=>Math.abs(real-target)<1.25;
const primary='.galaxy-node[data-level="0"]';
const egg='.galaxy-node[data-level="1"][data-concept="egg"]';
const protein='.galaxy-node[data-level="2"][data-concept="protein"]';
try{
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Page.addScriptToEvaluateOnNewDocument",{source:`
    const strokes=CanvasRenderingContext2D.prototype.stroke,clear=CanvasRenderingContext2D.prototype.clearRect;
    window.galaxyEdges=[];
    CanvasRenderingContext2D.prototype.clearRect=function(...args){
      if(this.canvas.classList.contains("galaxy-lines"))window.galaxyEdges=[];
      return clear.apply(this,args);
    };
    CanvasRenderingContext2D.prototype.stroke=function(...args){
      if(this.canvas.classList.contains("galaxy-lines"))window.galaxyEdges.push([this.globalAlpha,this.lineWidth]);
      return strokes.apply(this,args);
    };
  `});
  await send("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send("Page.navigate",{url:file.href});
  await until(ready(egg));
  assert.equal(await js(count(0)),1);
  assert.equal(await js(count(1)),4);
  assert.equal(await js(count(2)),0);
  assert.equal(await js(node(".galaxy-map")+".innerText.split('\\n').filter(Boolean).length"),5);
  assert.equal(await js(node(primary)+".textContent"),"我的餐盘");
  assert.ok(!(await js(node(".galaxy-hud")+".textContent")).includes("undefined"));
  const firstFloat=await center(egg);
  await wait(400);
  assert.notDeepEqual(await center(egg),firstFloat);
  await screenshot("knowledge-galaxy-live-desktop.png");
  await mouse("mouseMoved",await center(egg));
  await until("window.galaxyEdges.length===4 && window.galaxyEdges.filter(([a])=>a>.8).length===1 && window.galaxyEdges.filter(([a])=>a<.3).length===3");
  await click(egg);
  await until(count(2)+"===3");
  const growth=await js(node(protein)+".style.opacity");
  assert.ok(Number(growth)<1);
  await until(ready(protein));
  await until("document.querySelector('.galaxy-hud-title h3').textContent==='鸡蛋'");
  await wait(420);
  await click(protein);
  await until(count(3)+"===3");
  await until(ready('.galaxy-node[data-level="3"]'));
  await screenshot("knowledge-galaxy-live-expanded.png");
  await click(egg);
  await until("document.querySelectorAll('.galaxy-node').length===5");
  await click(primary);
  await until("document.querySelectorAll('.galaxy-node').length===1");
  await click(primary);
  await until(ready(egg));
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  await wait(130);
  const before=await center(primary),anchor={x:460,y:310};
  await send("Input.dispatchMouseEvent",{type:"mouseWheel",...anchor,deltaX:0,deltaY:-100});
  await wait(110);
  const after=await center(primary),ratio=Math.exp(.14);
  assert.ok(close(after.x,anchor.x+(before.x-anchor.x)*ratio) && close(after.y,anchor.y+(before.y-anchor.y)*ratio));
  const start={x:90,y:760};
  await mouse("mousePressed",start,"left",1);
  await mouse("mouseMoved",{x:140,y:731},"left",1);
  await mouse("mouseReleased",{x:140,y:731},"left",0);
  await wait(100);
  const shifted=await center(primary);
  assert.ok(close(shifted.x,after.x+50) && close(shifted.y,after.y-29));
  await click(".galaxy-details");
  await until("document.querySelector('#panel').dataset.starView==='network'");
  await js("[...document.querySelectorAll('#panel button')].find(b=>b.textContent==='星空').click()");
  await until(ready(egg));
  await js("document.querySelector('.galaxy-tag').click()");
  await until(node(egg)+".getAttribute('aria-current')==='true'");
  assert.ok(await js("document.querySelector('.galaxy-evidence a').href.startsWith('https://')"));
  await js(node(egg)+".focus({preventScroll:true})");
  assert.ok(await js("document.activeElement==="+node(egg)));
  await send("Input.dispatchKeyEvent",{type:"keyDown",key:"Enter",code:"Enter",windowsVirtualKeyCode:13,text:"\r",unmodifiedText:"\r"});
  await send("Input.dispatchKeyEvent",{type:"keyUp",key:"Enter",code:"Enter",windowsVirtualKeyCode:13});
  await until(node(egg)+".getAttribute('aria-expanded')==='true'");
  const staticPosition=await center(egg);
  await wait(240);
  assert.deepEqual(await center(egg),staticPosition);
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await send("Page.reload");
  await until(ready(egg));
  assert.equal(await js("document.querySelector('#panel').scrollWidth"),390);
  assert.ok(await js("[...document.querySelectorAll('.galaxy-node')].every(n=>{const r=n.getBoundingClientRect();return r.left>0 && r.right<innerWidth && r.top>0 && r.bottom<innerHeight})"));
  await screenshot("knowledge-galaxy-live-mobile.png");
  await click(".galaxy-hud-toggle");
  assert.equal(await js(node(".galaxy-hud-toggle")+".getAttribute('aria-expanded')"),"false");
  assert.equal(await js("getComputedStyle("+node(".galaxy-hud-body")+").display"),"none");
  await click(".galaxy-hud-toggle");
  await until("document.querySelector('.galaxy-hud-toggle').getAttribute('aria-expanded')==='true'");
  assert.deepEqual(errors,[]);
  console.log("Initial layout, growth, levels, collapse, line highlight, zoom anchor, drag, network and mobile fit verified.");
} finally {
  socket.close();
  await fetch(endpoint+"/json/close/"+target.id,{signal:AbortSignal.timeout(3000)}).catch(()=>{});
}
