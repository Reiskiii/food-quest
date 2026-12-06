import {startKitchen} from "./kitchen.mjs";
import {stations} from "./world-layout.mjs";
import {createProgress,createAgent,discover,experience} from "./state.mjs";
import {createMealViews} from "./meal-views.mjs";
import {createExplorationViews} from "./exploration-views.mjs";
import {mountStove} from "./stove-view.mjs";
import {startSparks} from "./sparks.mjs";
import {createTutorial} from "./tutorial.mjs";
import {createTransition} from "./transition.mjs";
import {installPaperMotion} from "./paper-motion.mjs";
import {createEvidenceUI} from "./claim-evidence.mjs";
import {el,button} from "./ui.mjs";

const game=document.querySelector("#game");
const panel=document.querySelector("#panel");
const scrim=document.querySelector("#scrim");
let scrimTimer, closeStove;
const content=document.querySelector("#panel-content");
installPaperMotion(game,panel);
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
  game.dispatchEvent(new Event("fq:progress"));
}

const PHASE_LABEL={IDLE:"待命",OBSERVING:"观察",PLANNING:"思考",SUGGESTING:"建议",WAITING:"等你决定",NAVIGATING:"带路中",EXECUTING:"检索中",EXPLAINING:"讲解中",EXPANDING:"整理星图",QUIZ:"出题",REWARD:"已记录",COOLDOWN:"稍后再说"};

function renderCompanion({phase,suggestion}) {
  const talking=["WAITING","SUGGESTING"].includes(phase) && suggestion;
  const message=phase==="NAVIGATING" ? "跟上我，沿着厨房通道过去。" : talking ? suggestion.prompt
    : phase==="REWARD" ? "新发现已经记进手账啦！" : "想问什么，就到知识星图墙找我。也可以先逛逛厨房。";
  const avatar=el("span","detective-avatar");
  avatar.setAttribute("aria-hidden","true");
  const tag=el("em","companion-phase",PHASE_LABEL[phase]??"");
  const words=el("div","companion-words",el("strong","","蛋黄侦探",tag),el("p","",message));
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
  closeStove?.();
  closeStove=null;
  exploration.close();
  meals.close();
  for (const controller of requests) controller.abort();
  requests.clear();
}

function hide() {
  if (!panel.open) return;
  clearPanelWork();
  current=null;
  panel.close();
  scrim.dataset.open="0";
  clearTimeout(scrimTimer);
  scrimTimer=setTimeout(() => {scrim.hidden=true;},430);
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
  document.querySelector("#panel-subtitle").textContent=String(stations.indexOf(station)+1).padStart(2,"0")+" · "+station.sub;
  panel.dataset.station=id;
  agent.say("IDLE");
  if (!panel.open) {clearTimeout(scrimTimer);panel.show();scrim.hidden=false;requestAnimationFrame(() => {scrim.dataset.open="1";});}
  content.replaceChildren();
  const view=el("div","station-view");
  if(id==="fridge"){
    const note=prop==="eggs"?"打开蛋盒看看。这枚生鸡蛋的食材卡写了哪些信息？":"冰箱门上的便签写着今天的线索。先选一种食材，我们从它的成分查起。";
    view.append(el("div","fridge-intro",el("div","detective-note",el("strong","","蛋黄侦探"),el("p","",note))));
  }
  content.append(view);
  if(id==="stove"){
    closeStove=mountStove(view,{
      state,travel:id=>open(id),heat:()=>kitchen?.heatStove(),
      celebrate(message){state.quiz["stove-weight"]=true;discover(state,"experiment",true);save();reward(message);},
      sendToLab(pair,labels){meals.startStoveComparison(pair,labels);open("lab");},
    });
  } else views[id](view,prop);
  panel.scrollTop=0;
  panel.focus({preventScroll:true});
  panel.dispatchEvent(new CustomEvent("fq:station-show",{detail:{id}}));
}

async function request(kind, input) {
  const query=input.trim().slice(0,500);
  if (liveStatus==="local") return {mode:"unconfigured",sources:[],message:"知乎接口尚未配置 Access Secret。可查看内置科学资料并继续探索。"};
  const controller=new AbortController();
  requests.add(controller);
  try {
    const result=await fetch("./api/"+kind+"?"+new URLSearchParams({q:query}),{signal:controller.signal});
    const payload=await result.json();
    if(kind==="research")evidenceUI.remember(query,payload);
    return payload;
  } catch {
    return {mode:"error",sources:[],error:"暂时无法连接知识服务，请稍后重试。"};
  } finally {
    requests.delete(controller);
  }
}

async function remoteAsk(query,area,trigger) {
  if(!area)return request("ask",query);
  trigger.disabled=true;
  area.replaceChildren(el("p","callout","蛋黄侦探正在整理回答…"));
  agent.say("EXECUTING");
  const answer=await request("ask",query);
  trigger.disabled=false;
  if (!area.isConnected || !panel.open) return answer;
  agent.say("EXPLAINING");
  if (answer.mode==="live") {
    const explanation=["lab","body","tasks"].includes(current)
      ?evidenceUI.sentences(answer.explanation):[answer.explanation];
    area.replaceChildren(el("p","callout",...explanation),el("p","subtle","可以接着问："+answer.nextQuestion));
  }
  else area.replaceChildren(el("p","subtle",answer.message ?? answer.error));
  return answer;
}

const sparks=startSparks([{canvas:document.querySelector("#fx"),host:document.body}]);
const evidenceUI=createEvidenceUI(request);
const context={state,save,toast,travel,agent,reward,stations,request,remoteAsk,evidenceUI,burst:sparks.burst,
  prepTravel(id) {
    if(document.body.hasAttribute("data-ui-lab-demo"))open(id);
    else travel(id);
  },
  showKnowledge(id,food) {
    discover(state,id);
    save();
    exploration.focus(id,food);
    open("stars");
  }
};

const exploration=createExplorationViews(context);
const meals=createMealViews(context);
const views={...meals,body:exploration.body,stars:exploration.stars,tasks:exploration.tasks};
const tutorial=createTutorial({game,panel,state,storage,getNearby:()=>nearbyStation,navigate:travel,leaveStation:hide});

function openSettings() {
  clearPanelWork();
  current="settings";
  panel.dataset.station=current;
  document.querySelector("#panel-title").textContent="设置";
  document.querySelector("#panel-subtitle").textContent="厨房与引导";
  content.replaceChildren(el("div","actions",
    button("重看新手引导",()=>{hide();tutorial.start({force:true});},"primary"),
    button("重置厨房镜头",()=>{kitchen?.reset();hide();})));
  if(!panel.open){clearTimeout(scrimTimer);panel.show();scrim.hidden=false;scrim.dataset.open="1";}
  panel.scrollTop=0;
  panel.focus({preventScroll:true});
}

document.querySelector("#close").addEventListener("click",hide);
panel.addEventListener("cancel",event => {event.preventDefault();hide();});
panel.addEventListener("click",event => { if (event.target===panel && !content.contains(event.target)) {
  const r=panel.getBoundingClientRect();
  if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) hide();
}});
scrim.addEventListener("click",hide);
addEventListener("keydown",event => {if(event.key==="Escape"&&panel.open)hide();});
document.querySelector("#journal").addEventListener("click",() => open("tasks"));
document.querySelector("#settings").addEventListener("click",openSettings);
document.querySelector("#reset").addEventListener("click",() => {if(kitchen){kitchen.reset();toast("镜头已复位");}});

function fallback() {
  if(game.classList.contains("fallback"))return;
  kitchen=null;
  game.classList.add("fallback");
  document.querySelector("#reset").hidden=true;
  const menu=el("section","fallback-menu card stack",el("h2","","厨房导览"),el("p","subtle","设备暂时无法绘制 3D 厨房。可以从这里进入各个探索站。"),
    ...stations.map(s => button(s.icon+" "+s.name,() => open(s.id))));
  document.querySelector("#map-labels").append(menu);
}

const titleScreen=document.querySelector("#title-screen");
const startButton=document.querySelector("#start-game");
const query=new URLSearchParams(location.search);
const deep=query.get("station");
const stationLink=stations.some(station=>station.id===deep);
const forceTutorial=query.get("tutorial")==="1";

function launchGameInit(){
  try {
    kitchen=startKitchen({
      open(id,prop){if(!game.classList.contains("fallback"))open(id,prop);},
      nearby(id) {
        if(game.classList.contains("fallback"))return;
        nearbyStation=id;
        if(!panel.open)agent.observe(id);
        game.dispatchEvent(new Event("fq:nearby"));
      },
      message:toast, paused:() => game.inert||game.classList.contains("fallback")||game.classList.contains("zhihu-dialog-open")||Boolean(current)||document.body.classList.contains("fq-tutorial-modal"), canceled:() => agent.stopNavigation()
    });
  } catch (error) {
    console.warn("3D kitchen unavailable",error);
  }

  fetch("./api/status").then(response => response.ok ? response.json() : null)
    .then(config => {if(config)liveStatus=config.zhihu ? "live" : "local";}).catch(() => {});
  save();

  if(query.get("demo")==="1"&&!state.pantry.length){
    state.pantry=["white-rice","hard-boiled-egg","broccoli-cooked","brown-rice","cooked-salmon","white-rice-raw","eggs","broccoli"];
    state.meal=[{id:"white-rice",grams:150},{id:"hard-boiled-egg",grams:50},{id:"broccoli-cooked",grams:80}];
    ["meal","rice","starch","egg","protein","fiber","intestine"].forEach(id => discover(state,id));
    save();
  }
  return Boolean(kitchen);
}

function handoff({ready,greeting}){
  if(!ready)fallback();
  titleScreen.hidden=true;
  titleScreen.removeAttribute("aria-busy");
  game.inert=false;
  game.tabIndex=-1;
  game.focus({preventScroll:true});
  if(greeting)toast(greeting);
  const started=forceTutorial ? tutorial.start({force:true}) : !stationLink && tutorial.start();
  if(!started && stationLink)open(deep);
}

game.inert=true;
const transition=createTransition({onReveal:launchGameInit,onDone:handoff});
if(stationLink || forceTutorial || query.get("demo")==="1" || ["connected","error"].includes(query.get("zhihu"))){
  titleScreen.classList.add("fq-direct");
  transition.run();
}
else {
  startButton.addEventListener("click",transition.run,{once:true});
}

