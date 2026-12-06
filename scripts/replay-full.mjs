import {writeFile,mkdir} from "node:fs/promises";
import {setTimeout as wait} from "node:timers/promises";
import {setTimeout,clearTimeout} from "node:timers";

const endpoint="http://127.0.0.1:9241";
const out=new URL("../qa-full/",import.meta.url);
await mkdir(out,{recursive:true});
const base=new URL("../FoodQuest-UI-Lab.html",import.meta.url).href;

async function tab(mobile=false){
  const r=await fetch(endpoint+"/json/new?about:blank",{method:"PUT",signal:AbortSignal.timeout(5000)});
  const t=await r.json();
  const ws=new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((y,n)=>{const to=setTimeout(()=>n(Error("ws timeout")),5000);ws.addEventListener("open",()=>{clearTimeout(to);y();},{once:true});ws.addEventListener("error",n,{once:true});});
  let seq=0;const pending=new Map();const errors=[],logs=[];
  ws.addEventListener("message",e=>{
    const m=JSON.parse(e.data);
    if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
    if(m.method==="Runtime.consoleAPICalled"&&m.params.type==="error")logs.push(m.params.args.map(a=>a.value??a.description).join(" "));
    const cb=pending.get(m.id);
    if(cb){pending.delete(m.id);cb(m);}
  });
  const send=(method,params={})=>new Promise((y,n)=>{
    const c=++seq;const to=setTimeout(()=>{pending.delete(c);n(Error("timeout "+method));},12000);
    pending.set(c,m=>{clearTimeout(to);if(m.error)n(Error(JSON.stringify(m.error)));else y(m.result);});
    ws.send(JSON.stringify({id:c,method,params}));
  });
  const js=async expr=>{
    const a=await send("Runtime.evaluate",{expression:expr,returnByValue:true,awaitPromise:true});
    if(a.exceptionDetails)return "[JS] "+JSON.stringify(a.exceptionDetails).slice(0,300);
    return a.result.value;
  };
  const shot=async name=>{
    const d=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
    await writeFile(new URL(name+".png",out),Buffer.from(d.data,"base64"));
  };
  await send("Page.enable");await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride",mobile?{width:390,height:844,deviceScaleFactor:1,mobile:true}:{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  return {send,js,shot,errors,logs,close:async()=>{ws.close();await fetch(endpoint+"/json/close/"+t.id).catch(()=>{});}};
}
const log=(k,v)=>console.log(k+": "+JSON.stringify(v).slice(0,1000));

{
  const t=await tab();
  try{
    await t.send("Page.navigate",{url:base});
    await wait(1600);
    log("HOME",await t.js("({title:document.title,text:document.body.innerText.slice(0,260),start:!!document.querySelector('#start-game')})"));
    await t.shot("01-home");
    await t.js("document.querySelector('#start-game')?.click()");
    await wait(350);await t.shot("02-notice");
    await wait(650);await t.shot("03-steam");
    await wait(3200);await t.shot("04-ingame");
    log("INGAME",await t.js("({titleHidden:document.querySelector('#title-screen')?.hidden,inert:document.querySelector('#game')?.inert,toast:(document.querySelector('#game-status')||{}).textContent?.slice(0,100)})"));
  }catch(e){console.log("HOME_FAIL",e.message);}
  finally{if(t.errors.length)log("HOME_JS",t.errors.slice(0,3));await t.close();}
}

const actions={
  fridge:async t=>{
    log("FRIDGE_CLICK",await t.js("(()=>{const c=[...document.querySelectorAll('.food-card')].find(x=>!x.querySelector('small'));c?.click();return c?.dataset.food||'none';})()"));
    await wait(1000);
  },
  island:async t=>{
    log("ISLAND_CLICK",await t.js("(()=>{const c=document.querySelector('.prep-food');c?.click();return c?.textContent?.trim().slice(0,20)||'none';})()"));
    await wait(700);
  },
  stove:async t=>{
    log("STOVE_PICK",await t.js("(()=>{const c=document.querySelector('.stove-food');c?.click();return c?.dataset.food||'none';})()"));
    await wait(300);
    log("STOVE_TRAY",await t.js("(()=>{const b=document.querySelector('.stove-tray');b?.click();return !!b;})()"));
    await wait(600);
    log("STOVE_FIRE",await t.js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('开火'));if(b&&!b.disabled){b.click();return 'clicked';}return b?'disabled':'none';})()"));
    await wait(1000);
  },
  tasks:async t=>{
    log("TASK_CLICK",await t.js("(()=>{const b=[...document.querySelectorAll('#panel-content button')].find(x=>x.textContent.trim()&&x.textContent.length>2);b?.click();return b?.textContent.trim().slice(0,30)||'none';})()"));
    await wait(700);
  },
  body:async t=>{
    log("BODY_CLICK",await t.js("(()=>{const b=[...document.querySelectorAll('#panel-content button')].find(x=>/投喂|喂|开始|追踪|播放/.test(x.textContent));b?.click();return b?.textContent.trim().slice(0,30)||'none';})()"));
    await wait(1100);
  },
  stars:async t=>{
    log("STAR_CLICK",await t.js("(()=>{const n=document.querySelector('.galaxy-node');n?.click();return n?.getAttribute('aria-label')||'none';})()"));
    await wait(700);
  },
  lab:async t=>{await wait(400);}
};
for(const s of ["fridge","island","stove","tasks","body","stars","lab"]){
  const t=await tab();
  try{
    const u=new URL(base);u.searchParams.set("demo","1");u.searchParams.set("station",s);
    await t.send("Page.navigate",{url:u.href});
    await wait(3600);
    log(s.toUpperCase(),await t.js("({station:document.querySelector('#panel')?.dataset.station,text:((document.querySelector('#panel-content')||{}).innerText||'').slice(0,220),buttons:[...document.querySelectorAll('#panel-content button')].map(b=>b.textContent.trim()).filter(Boolean).slice(0,14)})"));
    await t.shot("station-"+s+"-before");
    if(actions[s])await actions[s](t);
    await t.shot("station-"+s+"-after");
    log(s+"_AFTER",await t.js("((document.querySelector('#panel-content')||{}).innerText||'').slice(-220)"));
  }catch(e){console.log(s.toUpperCase()+"_FAIL",e.message);}
  finally{
    if(t.errors.length)log(s+"_JS",t.errors.slice(0,3));
    if(t.logs.length)log(s+"_CONSOLE",t.logs.slice(0,3));
    await t.close();
  }
}

{
  const t=await tab(true);
  try{
    const u=new URL(base);u.searchParams.set("demo","1");
    await t.send("Page.navigate",{url:u.href});
    await wait(3600);
    await t.shot("mobile-ingame");
    const u2=new URL(base);u2.searchParams.set("demo","1");u2.searchParams.set("station","body");
    await t.send("Page.navigate",{url:u2.href});
    await wait(3600);
    await t.shot("mobile-body");
    log("MOBILE",await t.js("({w:innerWidth,station:document.querySelector('#panel')?.dataset.station,overflow:document.documentElement.scrollWidth>innerWidth})"));
  }catch(e){console.log("MOBILE_FAIL",e.message);}
  finally{await t.close();}
}
console.log("DONE");
