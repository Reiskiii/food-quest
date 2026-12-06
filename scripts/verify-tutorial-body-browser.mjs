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
const bodyOnly=process.argv.includes("--body-only");
const mobileOnly=process.argv.includes("--mobile-only");
const q=JSON.stringify;
const node=s=>"document.querySelector("+q(s)+")";
const step=n=>"document.body?.dataset.tutorialStep==="+q(String(n));
const station=id=>"document.querySelector('#panel[open]')?.dataset.station==="+q(id);
const count=()=>js("JSON.parse(localStorage.getItem('food-quest-v1')).pantry.length");
const key=async(key,code=key,modifiers=0)=>{
  const virtualKeyCode=({Enter:13,Tab:9,Escape:27,F6:117," ":32})[key];
  await send("Input.dispatchKeyEvent",{type:"keyDown",key,code,modifiers,windowsVirtualKeyCode:virtualKeyCode,text:key==="Enter"?"\r":key===" "?" ":""});
  await send("Input.dispatchKeyEvent",{type:"keyUp",key,code,modifiers,windowsVirtualKeyCode:virtualKeyCode});
};
async function keyButton(selector){
  await js(node(selector)+".focus({preventScroll:true})");
  await key("Enter");
}
const touch=(type,point)=>send("Input.dispatchTouchEvent",{type,touchPoints:point?[{...point,id:0}]:[]});
async function centre(selector) {
  return js("(()=>{const r="+node(selector)+".getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()");
}
async function tap(selector) {
  await js(node(selector)+".scrollIntoView({block:'nearest'})");
  await wait(100);
  const point=await centre(selector);
  await touch("touchStart",point);
  await touch("touchEnd");
}
async function shot(name,clip) {
  const capture=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false,...(clip?{clip}:{})});
  await writeFile(new URL("../"+name,import.meta.url),Buffer.from(capture.data,"base64"));
}
const ctxSize=(width,height,mobile)=>send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile});
const reduce=value=>send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value}]});
const go=async(selector,expr,via=keyButton)=>{
  await until("Boolean("+node(selector)+")");
  await via(selector);
  await until(expr);
};
const next=".fq-actions .fq-action:first-child";
const bodyRoute=".fq-actions .fq-action:first-child";
const rect=selector=>js(node(selector)+".getBoundingClientRect().toJSON()");
const exercise=async function (mobile) {
  await until(step(1));
  if(!mobile)assert.equal(await js("document.activeElement.textContent"),"开始探索");
  const press=mobile?tap:keyButton;
  await go(next,step(2),press);
  if(!mobile){
    await key("F6"); assert.equal(await js("document.activeElement.textContent"),"跳过引导");
    await key("Tab"); assert.equal(await js("document.activeElement.textContent"),"导航到冰箱");
    await key("Enter");
    await until(step(3));
  }else await go(next,step(3),press);
  await until(station("fridge"));
  const before=await count();
  assert.ok(before===0);
  const rice='.food-card[data-food="white-rice"]';
  await go(rice,step(4),press);
  assert.equal(await count(),1);
  await go(next,station("island"),press);
  const shelf='.prep-food[data-food="white-rice"]';
  if(mobile){
    const item=await centre(shelf),plate=await centre(".prep-plate");
    await touch("touchStart",item);
    await touch("touchMove",{x:item.x,y:item.y-20});
    await touch("touchMove",plate);
    await touch("touchEnd");
    await until(step(5));
  }else await go(shelf,step(5),press);
  await go(next,step(6),press);
  await until(station("lab"));
  await go(bodyRoute,step(7),press);
  await until(station("body"));
  await go(next,"document.querySelector('.fq-tutorial').hidden",press);
  assert.equal(await js("localStorage.getItem('fq-tutorial-done')"),"1");
};

try {
  await send("Page.enable"); await send("Runtime.enable"); await send("Page.bringToFront");
  await ctxSize(1440,1100,false);
  await send("Page.addScriptToEvaluateOnNewDocument",{source:`
    if(location.protocol==="file:"){
      const storage=new Map(JSON.parse(window.name||"[]"));
      Object.defineProperty(window,"localStorage",{value:{
        getItem:key=>storage.get(key)??null,
        setItem:(key,value)=>{storage.set(key,value);window.name=JSON.stringify([...storage]);},
      }});
    }`});
  if(!bodyOnly){
    await send("Page.navigate",{url:file.href});
    await until("document.querySelector('#title-screen')?.hidden===false && document.querySelector('#game')?.inert");
    await keyButton("#start-game");
    await until(step(1));
    await shot("tutorial-welcome-1440x1100.png");
    await wait(5200);
    assert.equal(await js(node(".fq-hint")+".hidden"),false);
    assert.ok(!await js("document.querySelector('#game').classList.contains('fallback')"),"WebGL kitchen must be active");
    await exercise(false);
    console.log("Desktop tutorial completed with keyboard and real kitchen movement.");

    await go("#close","!document.querySelector('#panel').open");
    await go("#settings",station("settings"));
    await go('#panel-content .primary',step(1));
    await key("Escape");
    assert.equal(await js("document.querySelector('.fq-tutorial').hidden"),true);
    await send("Page.reload");
    await until("document.querySelector('#title-screen')?.hidden===false && document.querySelector('#game')?.inert");
    await keyButton("#start-game");
    await until("document.querySelector('#title-screen').hidden && !document.querySelector('#game').inert");
    assert.equal(await js("document.querySelector('.fq-tutorial').hidden"),true);
  }
  const direct=new URL(file);
  direct.searchParams.set("station","body");
  const phase='document.querySelector("#food-flow")?.dataset.stage';
  if(!mobileOnly){
    await send("Page.navigate",{url:direct.href});
    await until(station("body"));
    assert.equal(await js("document.querySelector('.fq-tutorial').hidden"),true);
    await until("document.querySelectorAll('.body-hotspot').length===5");
    await shot("body-wall-desktop.png");
    const rotation='document.querySelector(".body-organ-layer").getAttribute("transform")';
    const previousAngle=await js(rotation);
    await js(node(".body-turntable")+".focus({preventScroll:true})");
    await send("Input.dispatchKeyEvent",{type:"keyDown",key:"ArrowRight",code:"ArrowRight",windowsVirtualKeyCode:39});
    await until(rotation+"!=="+q(previousAngle));
    await keyButton('[data-system="muscle"]');
    await keyButton(".body-footnote summary");
    assert.ok(await js("document.querySelector('.body-source a').href.includes('openstax.org')"));
    await keyButton(".body-question:last-child");
    await until("document.querySelectorAll('.body-perspective .body-unknown').length===2");
    assert.ok(await js("document.querySelectorAll('.body-example a').length===2"));
    await keyButton(".body-question:first-child");
    await until("document.querySelector('.body-results').textContent.includes('核对本次追问限定的资料')");
    await js(`window.phases=[];new MutationObserver(()=>window.phases.push(document.querySelector("#food-flow").dataset.stage)).observe(document.querySelector("#food-flow"),{attributes:true,attributeFilter:["data-stage"]});`);
    const card=await centre('.body-food[data-food="'+(bodyOnly?"brown-rice":"white-rice")+'"]'),mouth=await centre(".body-mouth");
    const mouse=(type,point,button,buttons)=>send("Input.dispatchMouseEvent",{type,...point,button,buttons,clickCount:type==="mouseMoved"?0:1});
    await mouse("mousePressed",card,"left",1);
    await mouse("mouseMoved",{x:mouth.x+10,y:mouth.y+10},"left",1);
    await until("document.querySelector('.body-mouth').classList.contains('is-near')");
    await mouse("mouseReleased",mouth,"left",0);
    await until("!document.querySelector('.body-report').textContent.includes('尚未开始')");
    const brainUnit='.body-unit[data-target="brain"]:not([hidden])';
    await until(`(()=>{const button=${node(brainUnit)};if(!button)return false;const r=button.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===button})()`);
    const particle=await centre(brainUnit);
    await mouse("mouseMoved",particle,"none",0);
    await keyButton(brainUnit);
    await until("document.querySelector('[data-system=brain]').getAttribute('aria-pressed')==='true'");
    await until(phase+'==="rectum"');
    assert.ok(await js("window.phases.includes('stomach')&&window.phases.includes('intestine')&&window.phases.includes('colon')"));
    assert.ok(await js("document.querySelector('.body-progress').textContent.includes('11')"));
    console.log("Desktop turntable, evidence, offline contrast, feeding and capture verified.");
  }


  await ctxSize(390,844,true);
  await send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:1});
  await reduce("reduce");
  await js("window.name='[]'");
  const forced=new URL(file);
  forced.searchParams.set("tutorial","1");
  forced.searchParams.set("station","stars");
  await send("Page.navigate",{url:bodyOnly?direct.href:forced.href});
  if(!bodyOnly)await exercise(true);
  await until(station("body"));
  const mobile=await rect(".body-stage");
  assert.ok(mobile.left>=0 && mobile.right<=390);
  assert.equal(await js("document.querySelector('#panel').scrollWidth"),390);
  await shot("body-wall-mobile.png");
  await tap('[data-system="gut"]');
  await until("document.querySelector('.body-reading-card').classList.contains('is-open')");
  await shot("body-wall-mobile.png");
  await tap(".body-close");
  await tap(".body-primary");
  await until(phase+'==="rectum"');
  await until("!!document.querySelector('.body-channels button')");
  assert.equal(await js("document.querySelectorAll('.body-unit:not([hidden])').length"),0);

  assert.deepEqual(errors,[]);
  console.log("Mobile touch tutorial, forced replay, reduced motion and unclipped chart verified.");
} finally {
  socket.close();
  await fetch(endpoint+"/json/close/"+target.id,{signal:AbortSignal.timeout(3000)}).catch(()=>{});
}
