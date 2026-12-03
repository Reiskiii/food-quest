import {startKitchen} from "./kitchen.mjs";
import {stations} from "./world-layout.mjs";
import {createProgress,createAgent,discover,experience} from "./state.mjs";
import {createMealViews} from "./meal-views.mjs";
import {createExplorationViews} from "./exploration-views.mjs";
import {quizzes} from "./knowledge.mjs";
import {el,button} from "./ui.mjs";

const panel=document.querySelector("#panel");
const content=document.querySelector("#panel-content");
const companion=document.querySelector("#companion");
const status=document.querySelector("#game-status");
let toastTimer,rewardTimer,kitchen,agent,nearbyStation=null,current=null,requests=new Set();
let liveStatus="unknown";
let storage;
try { storage=window.localStorage; } catch { /* Progress remains available in memory. */ }
const progress=createProgress(storage);
const {state}=progress;

function toast(text) {
  status.textContent=text;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(() => {status.textContent="";},3000);
}

function save() {
  if (!progress.save()) toast("浏览器未提供本地存储，进度仅保留在本次游玩。");
  document.querySelector("#progress").textContent="探索手账 · "+experience(state)+" XP";
  if (!panel.open) agent?.observe(nearbyStation);
}

function renderCompanion({phase,suggestion}) {
  const talking=["WAITING","SUGGESTING"].includes(phase) && suggestion;
  const message=phase==="NAVIGATING" ? "跟上我，沿着厨房通道过去。" : talking ? suggestion.prompt
    : phase==="REWARD" ? "新发现已经记进手账啦！" : "想问什么，就到知识星图墙找我。也可以先逛逛厨房。";
  const avatar=el("span","detective-avatar");
  avatar.setAttribute("aria-hidden","true");
  const words=el("div","companion-words",el("strong","","蛋黄侦探"),el("p","",message));
  companion.replaceChildren(avatar,words);
  if (talking) companion.append(el("div","companion-actions",
    button("带我过去 →",() => {const id=agent.choose("go");if(id)travel(id);},"primary"),
    button("稍后",() => agent.choose("later"),"plain"),
    button("跳过",() => agent.choose("skip"),"plain")));
  if (phase==="NAVIGATING") companion.append(button("取消带路",() => {kitchen?.cancelTravel();agent.stopNavigation();},"plain"));
}

agent=createAgent(progress,renderCompanion);

function reward(message) {
  kitchen?.celebrate();
  toast(message);
  agent.say("REWARD");
  clearTimeout(rewardTimer);
  rewardTimer=setTimeout(() => {agent.say("IDLE");agent.observe(nearbyStation);},1450);
}

function clearPanelWork() {
  exploration.close();
  for (const controller of requests) controller.abort();
  requests.clear();
}

function hide() {
  if (!panel.open) return;
  clearPanelWork();
  current=null;
  panel.close();
  agent.say("IDLE");
  agent.observe(nearbyStation);
}

function travel(id) {
  hide();
  if (kitchen) kitchen.travel(id);
  else open(id);
}

function open(id,prop) {
  const station=stations.find(item => item.id===id);
  if (!station) return;
  clearPanelWork();
  current=id;
  if (!state.visited.includes(id)) {state.visited.push(id);progress.save();}
  document.querySelector("#panel-title").textContent=station.name;
  document.querySelector("#panel-subtitle").textContent=station.icon+" "+station.sub;
  panel.dataset.station=id;
  agent.say("IDLE");
  if (!panel.open) panel.showModal();
  content.replaceChildren();
  const plateName=state.meal.length?"你现在的餐盘":"第一份餐盘";
  const guidance={
    fridge:prop==="eggs"?"打开蛋盒看看。这枚生鸡蛋的食材卡写了哪些信息？":"冰箱门上的便签写着今天的线索。先选一种食材，我们从它的成分查起。",
    island:"在备餐台上改变一种食材的份量，哪一项营养数据会跟着变？",
    stove:"锅盖冒气啦。同一种食材，煮熟前后每百克的数据会一样吗？"
  };
  if(guidance[id])content.append(el("div","detective-note",el("strong","","蛋黄侦探"),el("p","",guidance[id])));
  if(id==="stove"){
    const quiz=quizzes.find(q=>q.id==="stove-weight");
    const investigation=el("section","card stack",el("h3","",quiz.question));
    const options=el("div","chips"),answer=el("p","callout");
    answer.setAttribute("role","status");
    function reflect(){
      const done=state.quiz[quiz.id]===true;
      if(done)answer.textContent="✓ 已记入手账。记录生熟状态和可食重量，才能在实验台比较两份样品。";
      for(const choice of options.children)choice.disabled=done;
    }
    quiz.options.forEach((text,i)=>options.append(button(text,()=>{
      if(state.quiz[quiz.id]===true)return;
      if(i!==quiz.answer){answer.textContent="蛋黄侦探："+quiz.hint;return;}
      state.quiz[quiz.id]=true;discover(state,quiz.node,true);save();reward("锅边调查已记入探索手账");reflect();
    },"chip")));
    if(!state.quiz[quiz.id])answer.textContent="选一张适合这锅熟米饭的样品标签。";
    reflect();investigation.append(options,answer);content.append(investigation);
    content.append(el("section","card stack",el("h3","","锅边调查"),el("p","","先记录食材的生熟状态，再做一次等重对照。你可以从食材冰箱挑选有独立记录的食物，也可以带着"+plateName+"去实验台。"),
      el("div","actions",button("去冰箱查看食材",()=>travel("fridge"),"primary"),button("去实验台比较",()=>travel("lab"),"chip"))));
  }else{
    const view=el("div","station-view");
    content.append(view);
    views[id](view,prop);
  }
  panel.scrollTop=0;
  document.querySelector("#close").focus({preventScroll:true});
}

async function request(kind, input) {
  const query=input.trim().slice(0,500);
  if (liveStatus==="local") return {mode:"unconfigured",sources:[],message:"知乎接口尚未配置 Access Secret。可查看内置科学资料并继续探索。"};
  const controller=new AbortController();
  requests.add(controller);
  try {
    const result=await fetch("./api/"+kind+"?"+new URLSearchParams({q:query}),{signal:controller.signal});
    return await result.json();
  } catch {
    return {mode:"error",sources:[],error:"暂时无法连接知识服务，请稍后重试。"};
  } finally {
    requests.delete(controller);
  }
}

async function remoteAsk(query,area,trigger) {
  trigger.disabled=true;
  area.replaceChildren(el("p","callout","蛋黄侦探正在整理回答…"));
  agent.say("EXECUTING");
  const answer=await request("ask",query);
  if (!area.isConnected || !panel.open) return;
  trigger.disabled=false;
  agent.say("EXPLAINING");
  if (answer.mode==="live") area.replaceChildren(el("p","callout",answer.explanation),el("p","subtle","可以接着问："+answer.nextQuestion));
  else area.replaceChildren(el("p","subtle",answer.message ?? answer.error));
}

const context={state,save,toast,travel,agent,reward,stations,request,remoteAsk,
  showKnowledge(id,food) {
    discover(state,id);
    save();
    exploration.focus(id,food);
    open("stars");
  }
};

const exploration=createExplorationViews(context);
const views={...createMealViews(context),body:exploration.body,stars:exploration.stars,tasks:exploration.tasks};

document.querySelector("#close").addEventListener("click",hide);
panel.addEventListener("cancel",event => {event.preventDefault();hide();});
panel.addEventListener("click",event => { if (event.target===panel && !content.contains(event.target)) {
  const r=panel.getBoundingClientRect();
  if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) hide();
}});
document.querySelector("#journal").addEventListener("click",() => open("tasks"));
document.querySelector("#reset").addEventListener("click",() => {if(kitchen){kitchen.reset();toast("镜头已复位");}});

function fallback() {
  document.querySelector("#game").classList.add("fallback");
  document.querySelector("#reset").hidden=true;
  const menu=el("section","fallback-menu card stack",el("h2","","厨房导览"),el("p","subtle","设备暂时无法绘制 3D 厨房。可以从这里进入各个探索站。"),
    ...stations.map(s => button(s.icon+" "+s.name,() => open(s.id))));
  document.querySelector("#map-labels").append(menu);
}

try {
  kitchen=startKitchen({
    open, nearby(id) {nearbyStation=id;if(!panel.open)agent.observe(id);},
    message:toast, paused:() => Boolean(current), canceled:() => agent.stopNavigation()
  });
} catch (error) {
  console.warn("3D kitchen unavailable",error);
  fallback();
}

fetch("./api/status").then(response => response.ok ? response.json() : null)
  .then(config => {if(config)liveStatus=config.zhihu ? "live" : "local";}).catch(() => {});
save();
