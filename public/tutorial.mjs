import {el, button} from "./ui.mjs";

const doneKey="fq-tutorial-done";
const copy=[
  ["欢迎来到食物任务","我是蛋黄侦探。这座厨房藏着 61 种食物的秘密——跟我走一趟，你就知道怎么玩了。","准备好了吗？点「开始探索」，我来带路。"],
  ["先动起来","先动起来。点击地面，走到冰箱前面。","也可以用 WASD、方向键或左下角的摇杆。找不到冰箱？点「导航到冰箱」。"],
  ["挑一样食材","打开冰箱，挑一样食材收进篮子。生熟状态别搞混，后面算营养会用上。","点食材卡，等它飞进菜篮。再挑一样没收集过的，就能继续。"],
  ["动手搭餐","把它拖到餐盘上。对，就是这样——份量由你决定。","把菜篮里已经收集的食材拖进白瓷盘。用键盘时，选中食材按 Enter 也能放进去。"],
  ["看懂营养","看看右边这张小票。餐盘里的这一份有多少营养？换成同样一百克看，又会有什么变化？","餐盘右边能看总量。点「打开营养实验台」，还能比较两份餐盘。"],
  ["再挖一层","还想往下挖？人体站看消化过程，星图站看知识怎么连成网。","任选人体探索墙或知识星图，打开一个就行。"],
  ["开始自由探索","上手了。蛋黄侦探先撤，厨房交给你了——随时可以从设置里再找我。",""]
];

const totals=meal=>{
  const result=new Map();
  for(const {id,grams} of meal) result.set(id,(result.get(id)??0)+grams);
  return result;
};

export function createTutorial({game,panel,state,storage,getNearby,navigate,leaveStation}) {
  const overlay=el("div","fq-tutorial");
  overlay.hidden=true;
  const ring=el("span","fq-ring",el("span","fq-ring-glow"));
  ring.setAttribute("aria-hidden","true");
  const card=el("section","fq-tutorial-card");
  card.setAttribute("aria-labelledby","fq-step-title");
  const content=el("div","fq-tutorial-card-content");
  const avatar=el("span","detective-avatar");
  avatar.setAttribute("aria-hidden","true");
  const title=el("h2");
  title.id="fq-step-title";
  const text=el("p","fq-text");
  const heading=el("div","fq-title",avatar,el("div","",el("span","fq-guide-name","蛋黄侦探"),title));
  const stepNumber=el("span","fq-step-number");
  const skip=button("跳过引导",finish,"fq-skip");
  const hint=el("p","fq-hint");
  hint.hidden=true;
  hint.setAttribute("role","status");
  const actions=el("div","fq-actions");
  const dots=el("div","fq-dots");
  dots.setAttribute("aria-hidden","true");
  content.append(el("div","fq-card-top",stepNumber,skip),heading,text,hint,actions,dots);
  card.append(content);
  overlay.append(ring,card);
  document.body.append(overlay);

  let step=-1, alreadyDone=false, frame=0, hintTimer=0, target=null, lastFocus=null;
  let pantryBefore=new Set(), mealBefore=new Map();
  let resize=null, observer=null;
  try {alreadyDone=storage?.getItem(doneKey)==="1";} catch {}

  const station=()=>panel.open ? panel.dataset.station : null;
  const route=(label,id)=>button(label,()=>navigate(id),"fq-action fq-route");
  function placeSoon(){
    if(step>=0&&!frame) frame=requestAnimationFrame(place);
  }

  function targetForStep(){
    if(step===1)return game.querySelector("#world");
    const entrance=()=>game.querySelector(".station-label:not([hidden])") ?? (!panel.open ? game.querySelector("#world") : null);
    if(step===2)return station()==="fridge" ? panel.querySelector(".fridge-picks") : entrance();
    // 第 4 步（动手搭餐）目标只在备餐台存在。未到备餐台前不锚定就近站点标签，
    // 否则会抓到冰箱便签导致高亮框错位；导航到位后由 showed() 重新定位到备餐台。
    if(step===3)return station()==="island" ? panel.querySelector(".prep-stage") : null;
    if(step===4)return panel.querySelector(".prep-paper, .lab-compare");
    // 第 6 步（index 5）是选择去人体墙还是星图的过渡步，不锚定会漂移的就近站点标签。
    // 之前返回 entrance() 会抓到导航途中路过的「鸡蛋盒」标签，高亮框先跳过去再移到人体墙。
    // 目标站点面板打开后由 showed() 直接进入第 7 步（居中显示），中途保持卡片稳定即可。
    if(step===5)return station()==="body" || station()==="stars" ? panel : game.querySelector("#world");
    return null;
  }

  function place(){
    frame=0;
    if(step<0)return;
    const w=document.documentElement.clientWidth,h=document.documentElement.clientHeight;
    const margin=16, compact=w<=700;
    const next=targetForStep();
    if(next!==target) {
      if(target)resize?.unobserve(target);
      target=next;
      if(target)resize?.observe(target);
    }
    const rect=target?.getBoundingClientRect();
    const center=step===0||step===6;
    const left=rect ? Math.max(margin,rect.left) : w*.12;
    const top=rect ? Math.max(margin,rect.top) : h*.14;
    const right=rect ? Math.min(w-margin,rect.right) : w*.88;
    const bottom=rect ? Math.min(h-margin,rect.bottom) : h*.7;
    const visible=rect && right-left>12 && bottom-top>12;
    card.dataset.center=String(center);
    const cw=card.offsetWidth,ch=card.offsetHeight;
    let cx,cy;
    if(center){cx=(w-cw)/2;cy=Math.max(margin,(h-ch)/2);}
    else if(compact){cx=margin;cy=h-ch-margin;}
    else if(!visible){cx=margin;cy=h-ch-margin;}
    else {
      const clampX=x=>Math.max(margin,Math.min(w-cw-margin,x));
      const clampY=y=>Math.max(margin,Math.min(h-ch-margin,y));
      const safeCenter=clampX((left+right-cw)/2);
      if(bottom+12+ch<=h-margin){cx=safeCenter;cy=bottom+12;}
      else if(left-cw-12>=margin){cx=left-cw-12;cy=clampY(top);}
      else if(right+cw+12<=w-margin){cx=right+12;cy=clampY(top);}
      else if(top-ch-12>=margin){cx=safeCenter;cy=top-ch-12;}
      else {cx=margin;cy=h-ch-margin;}
    }
    if(visible){
      const safeBottom=compact?Math.min(bottom,cy-8):bottom;
      ring.hidden=safeBottom-top<12;
      ring.style.transform="translate3d("+left+"px,"+top+"px,0)";
      ring.style.width=right-left+"px";
      ring.style.height=Math.max(12,safeBottom-top)+"px";
      const radius=getComputedStyle(target).borderTopLeftRadius;
      ring.style.borderRadius=parseFloat(radius)>0?radius:"17px";
    }else{
      ring.hidden=step!==0;
      ring.style.width=Math.min(480,w-32)+"px";
      ring.style.height=Math.min(290,h-32)+"px";
      ring.style.transform="translate3d("+Math.max(16,(w-480)/2)+"px,"+Math.max(16,(h-290)/2)+"px,0)";
      ring.style.borderRadius="24px";
    }
    card.style.transform="translate3d("+cx+"px,"+cy+"px,0)";
    overlay.style.setProperty("--fq-card-space",ch+margin*2+"px");
    document.body.style.setProperty("--fq-card-space",ch+margin*2+"px");
  }

  function go(index) {
    step=index;
    const terminal=index===0||index===6;
    overlay.classList.toggle("fq-terminal-shade",index===6);
    game.inert=terminal;
    document.body.classList.toggle("fq-tutorial-modal",terminal);
    document.body.dataset.tutorialStep=String(index+1);
    card.setAttribute("role",terminal?"dialog":"region");
    if(terminal)card.setAttribute("aria-modal","true");else card.removeAttribute("aria-modal");
    const [heading,paragraph,tip]=copy[index];
    title.textContent=heading;
    text.textContent=paragraph;
    hint.textContent=tip;
    hint.hidden=true;
    stepNumber.textContent=String(index+1).padStart(2,"0")+" / 07";
    dots.replaceChildren(...copy.map((_,i)=>el("i",i===index?"is-current":i<index?"is-done":"")));
    actions.replaceChildren();
    const next=index===0?button("开始探索",()=>{
      leaveStation();
      go(1);
    },"fq-action"):index===6?button("开始自由探索",finish,"fq-action"):null;
    if(next)actions.append(next);
    if(index===1)actions.append(route("导航到冰箱","fridge"));
    if(index===2 && station()!=="fridge")actions.append(route("打开冰箱","fridge"));
    // 第 4 步的文案与操作对象都属于备餐台。进入本步时若还停在别的站点
    // （典型是第 3 步收集完仍在冰箱），主动导航过去，避免「卡片说搭餐、背景却是冰箱」。
    if(index===3 && station()!=="island"){
      actions.append(route("去备餐台","island"));
      navigate("island");
    }
    if(index===4)actions.append(route("打开营养实验台","lab"));
    if(index===5)actions.append(route("去人体探索墙","body"),route("去知识星图","stars"));
    // 进度不再自动推进，每一步都给一个明确的「继续」按钮，由玩家点击才进入下一步。
    if(!terminal)actions.append(button("继续下一步",()=>go(index+1),"fq-action fq-advance"));
    if(!terminal)actions.append(button("返回操作区",focusOperation,"fq-action fq-quiet"));
    if(index===2)pantryBefore=new Set(state.pantry);
    if(index===3)mealBefore=totals(state.meal);
    if(index===4 && innerWidth<=700)panel.querySelector(".prep-paper")?.scrollIntoView({block:"start"});
    clearTimeout(hintTimer);
    if(tip)hintTimer=setTimeout(()=>{hint.hidden=false;placeSoon();},5000);
    content.getAnimations().forEach(animation=>animation.cancel());
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches)content.animate(
      [{transform:"translateY(16px)",opacity:0},{transform:"translateY(0)",opacity:1}],
      {duration:300,easing:"cubic-bezier(.2,.8,.2,1)"}
    );
    if(terminal)next.focus({preventScroll:true});
    else if(card.contains(document.activeElement) || document.activeElement===document.body)focusOperation();
    placeSoon();
  }

  function focusOperation(){
    const current=station();
    const element=step===2&&current==="fridge" ? panel.querySelector(".food-card") :
      step===3&&current==="island" ? panel.querySelector(".prep-food[data-owned=true]") :
      current ? panel : game.querySelector("#world");
    if(element){
      if(!element.matches("button,[tabindex]"))element.tabIndex=-1;
      element.focus({preventScroll:true});
    }
  }

  // 进度事件只用于刷新提示与卡片位置，不再自动推进步骤。
  // 步骤切换一律由玩家点击引导卡片上的按钮触发，避免"没点按钮就自己跳下一步"。
  function sync() {
    placeSoon();
  }

  function showed(event){
    const id=event.detail.id;
    // 到达目标站点后移除对应的导航按钮（按钮已完成使命），但不自动进入下一步。
    if((step===2 && id==="fridge") || (step===3 && id==="island")){
      actions.querySelector(".fq-route")?.remove();
      focusOperation();
    }
    placeSoon();
  }

  function onKey(event){
    if(step<0)return;
    if(event.key==="Escape"){event.preventDefault();event.stopImmediatePropagation();finish();return;}
    if(event.key==="F6"){
      event.preventDefault();
      if(card.contains(document.activeElement)&&step>0&&step<6)focusOperation();else skip.focus();
      return;
    }
    if(event.key!=="Tab" || !card.contains(document.activeElement))return;
    const items=[...card.querySelectorAll("button:not(:disabled)")];
    const first=items[0],last=items.at(-1);
    if(event.shiftKey && document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus();}
  }

  function start({force=false}={}){
    if(step>=0 || (!force&&alreadyDone))return false;
    lastFocus=document.activeElement;
    overlay.hidden=false;
    document.body.classList.add("fq-tutorial-active");
    resize=new ResizeObserver(placeSoon);
    resize.observe(card);
    observer=new MutationObserver(placeSoon);
    observer.observe(game,{subtree:true,childList:true,attributes:true,attributeFilter:["open","hidden","data-station"]});
    window.addEventListener("resize",placeSoon);
    window.addEventListener("scroll",placeSoon,true);
    window.addEventListener("keydown",onKey,true);
    game.addEventListener("fq:progress",sync);
    game.addEventListener("fq:nearby",sync);
    panel.addEventListener("fq:station-show",showed);
    go(0);
    return true;
  }

  function finish(){
    if(step<0)return;
    step=-1;
    alreadyDone=true;
    try {storage?.setItem(doneKey,"1");} catch {}
    overlay.hidden=true;
    game.inert=false;
    document.body.classList.remove("fq-tutorial-active","fq-tutorial-modal");
    delete document.body.dataset.tutorialStep;
    document.body.style.removeProperty("--fq-card-space");
    clearTimeout(hintTimer);
    cancelAnimationFrame(frame);
    frame=0;
    resize.disconnect();
    observer.disconnect();
    target=null;
    window.removeEventListener("resize",placeSoon);
    window.removeEventListener("scroll",placeSoon,true);
    window.removeEventListener("keydown",onKey,true);
    game.removeEventListener("fq:progress",sync);
    game.removeEventListener("fq:nearby",sync);
    panel.removeEventListener("fq:station-show",showed);
    if(lastFocus?.isConnected && lastFocus!==document.body && (!lastFocus.closest("dialog") || panel.open))lastFocus.focus({preventScroll:true});
    else if(panel.open)panel.focus({preventScroll:true});
  }

  return {start, get active(){return step>=0;}};
}
