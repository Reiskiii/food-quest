import {nutritionValue,referenceNote} from "./nutrition-display.mjs";
import {anatomy,tractStages} from "./digestive-atlas.mjs";
import {createBodyStage} from "./body-stage.mjs";
import {bodyFoodJourney,bodyPortions,bodyRoutes,nutrientsForBody,systems} from "./body-systems.mjs";
import {createViewpointCard} from "./viewpoint-card.mjs";
import {foodById} from "./foods.mjs";
import {iconFor} from "./food-images.mjs";
import {concepts,evidence} from "./knowledge.mjs";
import {discover} from "./state.mjs";
import {el,button,link} from "./ui.mjs";

const systemById=Object.fromEntries(systems.map(item=>[item.id,item]));
const targets=[...systems,...tractStages.map(({id})=>({id,name:anatomy[id].label,evidenceKey:"digestion"}))];
const stageCopy={
  mouth:"咀嚼把食物切碎并和唾液混合。唾液中的酶开始分解一部分淀粉。",
  esophagus:"吞咽后，食道的肌肉依次收缩，把食团推向胃。",
  stomach:"胃肌收缩，把食物与胃液混合。胃酸和酶帮助开始分解蛋白质。",
  intestine:"小肠继续消化食物，也是大部分可吸收营养进入身体的地方。",
  colon:"大肠继续吸收水分，微生物会发酵一部分到达这里的膳食纤维。",
  rectum:"直肠暂时储存排便前的粪便。"
};
const contrastFields={brain:["carbs"],heart:["sodium","fat"],gut:["fiber"],muscle:["protein"],bone:["calcium"]};
const samples=["hard-boiled-egg","brown-rice","broccoli-cooked"];
const fmt=new Intl.NumberFormat("zh-CN",{maximumFractionDigits:2});

function sourceCard(source,reference){
  return el("div","body-source",link(source.title,source.url),el("small","",source.author+" · "+source.type),
    el("p","",source.scope),reference?link(reference[0],reference[1]):null);
}

function datum(food,key,grams=null){
  const field=nutrientsForBody.find(item=>item.key===key);
  const value=food.per100g[key];
  return nutritionValue(key,field.title,field.unit,value===null?null:value*(grams??100)/100,[{id:food.id}],grams===null);
}

function center(node){
  const r=node.getBoundingClientRect();
  return {x:r.left+r.width/2,y:r.top+r.height/2};
}

export function mountBodyWall(root,{state,save,request,remoteAsk,showKnowledge,prepTravel,evidenceUI}){
  const heading=el("div","body-heading",el("p","body-eyebrow","FOOD QUEST / 身体研究站"),el("h2","","一口食物的旅程"),
    el("p","","把食物拖到嘴边，或选中食物后按「投喂」。"));
  const progress=el("p","body-progress");
  const fed=el("span","","本次投喂：尚未开始");
  const count=el("span","","本次分流：0 种营养");
  const report=el("div","body-report",fed,count);
  const phase=el("div","body-phases");
  const channels=el("div","body-channels");
  const values=el("div","body-values");
  const challenge=el("p","body-challenge","小挑战：让大脑热点亮起来。");
  const fiberChallenge=el("p","body-challenge");
  const content=el("div","body-reading");
  const card=el("aside","body-reading-card",content);
  card.setAttribute("aria-label","研究站知识");
  const shelf=el("div","body-shelf");
  const foodList=el("div","body-food-list");
  const portions=bodyPortions(state);
  const plate=portions.filter(choice=>choice.from==="餐盘");
  const fiberAmount=choice=>foodById[choice.id].per100g.fiber*choice.grams/100;
  const compareFiber=plate.length>1 && plate.every(choice=>foodById[choice.id].per100g.fiber!=null);
  const maxFiber=compareFiber?Math.max(...plate.map(fiberAmount)):0;
  const feedChoices=portions.length?portions:samples.map(id=>({id,grams:foodById[id].grams,from:"样本"}));
  const trayLabel=el("p","body-eyebrow",portions.length?"餐盘与食材篮":"体验样本 · 餐盘与食材篮为空");
  const feedButton=button("投喂所选食物",()=>feed(),"body-primary");
  shelf.append(el("div","body-shelf-title",trayLabel,feedButton),foodList);
  const disclosure=el("p","body-disclaimer",
    "分流为示意，不代表真实代谢路径、时间或比例。营养粒是示意计量单位，位置用来标记阶段，不代表分子结构。头部侧转仅为视角设计。");
  const phaseButtons=new Map();
  const seen=new Set();
  const panel=root.closest("dialog");
  let picked=feedChoices[0], selected="gut", inspected=false, active=null, feeding=false, destroyed=false;
  let drag=null, manualGhost=null, animation=null, feedTimer=0, skipClick=false;
  const stage=createBodyStage({
    onStage(id){
      if(!active)return;
      for(const [key,control] of phaseButtons){
        if(id===key)control.setAttribute("aria-current","step");
        else control.removeAttribute("aria-current");
      }
      mark(id);stage.light(id,anatomy[id].label);
    },
    onSplit(){if(active)stage.split(bodyRoutes(foodById[active.id]));},
    onCapture(route){read(route.target);},
    onRegister(route){
      const item=systemById[route.target];
      channels.append(button(route.label+" → "+item.name,()=>read(item.id),"body-route"));
    },
    onArrival(route){
      seen.add(route.key);
      count.textContent="本次分流："+seen.size+" 种营养";
      stage.light(route.target,systemById[route.target].name);
      const dot=stage.spots.get(route.target);
      dot.classList.remove("body-spot-pulse");
      if(!stage.reduced())dot.getBoundingClientRect();
      dot.classList.add("body-spot-pulse");
      if(route.target==="brain")challenge.textContent="小挑战达成：本次碳水化合物示意线抵达大脑。";
    },
    onPick:id=>read(id),
    onFeed:()=>feed()
  });
  heading.append(progress);

  function updateProgress(){
    const total=targets.filter(({id})=>state.learned[id]).length;
    progress.textContent=total+" / 11 · "+(total===11?"完整人体地图":"知识卡");
    for(const [id,spot] of stage.spots)spot.classList.toggle("is-found",Boolean(state.learned[id]));
    for(const [id,chip] of phaseButtons)chip.classList.toggle("is-found",Boolean(state.learned[id]));
  }

  function mark(id){
    if(state.learned[id])return false;
    discover(state,id);
    save();
    updateProgress();
    return true;
  }

  for(const step of tractStages){
    const chip=button(anatomy[step.id].label,()=>read(step.id),"body-phase");
    chip.dataset.phase=step.id;
    phaseButtons.set(step.id,chip);
    phase.append(chip);
  }

  function goToPlate(id){
    const listener=event=>{
      if(event.detail?.id!=="island")return;
      panel.removeEventListener("fq:station-show",listener);
      clearTimeout(timeout);
      const item=panel.querySelector('.prep-plate button[data-food="'+id+'"]') ??
        panel.querySelector('.prep-food[data-food="'+id+'"]');
      if(!item)return;
      requestAnimationFrame(()=>{
        if(!item.isConnected)return;
        item.focus();
        item.scrollIntoView({block:"nearest",inline:"nearest"});
        if(!stage.reduced())item.animate([{outline:"3px solid #c99e65"},{outline:"0 solid #c99e65"}],{duration:1000});
      });
    };
    const timeout=setTimeout(()=>panel.removeEventListener("fq:station-show",listener),10000);
    panel.addEventListener("fq:station-show",listener);
    prepTravel("island");
  }

  function compareFoodFacts(item){
    const data=el("section","body-perspective",el("h4","","数据怎么说"),el("p","","每 100 g 可食部分 · USDA"));
    const ids=item.id==="muscle"?["tofu","hard-boiled-egg"]:item.foods.slice(0,2);
    for(const id of ids){
      const food=foodById[id];
      data.append(el("div","body-example",link(food.name,food.url),...contrastFields[item.id].map(key=>datum(food,key))));
    }
    data.append(el("p","nut-rule",referenceNote));
    if(item.id==="muscle")data.append(el("small","",...evidenceUI.sentences("这些条目比较蛋白质含量，不能据此比较氨基酸组成或吸收率。")));
    return data;
  }

  function read(id,unlock=true){
    const item=systemById[id];
    const entry=item??targets.find(target=>target.id===id);
    const source=evidence[entry.evidenceKey];
    const name=entry.name;
    const wasNew=unlock&&mark(id);
    selected=id;
    inspected=inspected||unlock;
    for(const [key,spot] of stage.spots)spot.setAttribute("aria-pressed",String(inspected&&key===id));
    if(unlock)stage.light(id,name);
    const close=button("收起",()=>{
      card.classList.remove("is-open");
      (stage.spots.get(id)??phaseButtons.get(id))?.focus({preventScroll:true});
    },"body-close");
    close.setAttribute("aria-label","收起研究站卡片");
    const footnote=el("details","body-footnote",el("summary","","[1]"),sourceCard(source,item?.reference));
    footnote.querySelector("summary").setAttribute("aria-label","展开证据来源");
    const proof=link("",item?.reference?.[1]??source.url);
    proof.classList.add("body-proof");
    proof.setAttribute("aria-label","查证这段知识的原文");
    const title=el("div","body-card-title",el("h3","",name+(item?"研究站":"")),footnote,close);
    const output=el("div","body-results");
    output.setAttribute("aria-live","polite");
    const status=el("span","body-status"+(state.learned[id]?" is-found":""),state.learned[id]?"知识已解锁":"尚未解锁");
    content.replaceChildren(el("p","body-eyebrow",item?.tagline??"消化道手记"),title,status,
      el("p","body-knowledge",...evidenceUI.sentences(item?.knowledge??stageCopy[id]),proof));
    if(item){
      const related=el("div","body-related",...item.foods.map(id=>{
        const control=button("",()=>goToPlate(id),"");
        control.append(iconFor(id),el("span","",foodById[id].name));
        control.title="前往备餐台查看"+foodById[id].name;
        return control;
      }));
      const actions=el("div","body-questions",...item.questions.map(question=>button(question.text,event=>{
        const result=el("div","body-answer");
        const views=createViewpointCard({request,remoteAsk,evidenceUI});
        if(question.mode==="contrast"){
          output.replaceChildren(views.card,compareFoodFacts(item));
          void views.run(question.text);
          return;
        }
        const url=item.reference?.[1]??source.url;
        const context="只根据下列材料回答问题。若材料不足，就说明不足。请勿提供健康建议。回答末尾附原文 URL。\n问题："+question.text+
          "\n资料："+item.knowledge+"\n证据范围："+source.scope+"\n原文："+url;
        const trigger=event.currentTarget;
        output.replaceChildren(result,link("核对本次追问限定的资料",url),views.card);
        const answer=remoteAsk(context,result,trigger);
        void views.run(question.text,{answer});
      },"body-question")));
      content.append(el("p","body-eyebrow","相关食物"),related,el("p","body-eyebrow","继续探索"),actions);
    }
    const map=button("在知识星图查看 ↗",()=>showKnowledge(id),"body-map-link");
    content.append(output,map);
    if(inspected && innerWidth<=720){card.classList.add("is-open");content.scrollTop=0;}
    if(wasNew && !stage.reduced())content.animate([{transform:"perspective(650px) rotateX(-8deg)",opacity:.66},{transform:"none",opacity:1}],{duration:500,easing:"cubic-bezier(.2,.8,.2,1)"});
  }

  function setPicked(choice){
    picked=choice;
    for(const control of foodList.children){
      control.setAttribute("aria-pressed",String(control.dataset.food===choice.id));
    }
    feedButton.setAttribute("aria-label","投喂"+foodById[choice.id].name);
  }

  function moveGhost(event){
    const mouth=center(stage.mouth);
    const near=Math.hypot(event.clientX-mouth.x,event.clientY-mouth.y)<=48;
    stage.mouth.classList.toggle("is-near",near);
    drag.x=near?event.clientX+(mouth.x-event.clientX)*.35:event.clientX;
    drag.y=near?event.clientY+(mouth.y-event.clientY)*.35:event.clientY;
    drag.near=near;
    const node=drag.ghost;
    node.style.left=drag.x+"px";
    node.style.top=drag.y+"px";
  }

  function feed(ghost=null){
    if(feeding || destroyed || !picked){ghost?.remove();return;}
    feeding=true;
    const choice=picked;
    const food=foodById[choice.id];
    const reduced=stage.reduced();
    const mouth=center(stage.mouth);
    const start=ghost?center(ghost):center([...foodList.children].find(item=>item.dataset.food===choice.id));
    manualGhost=ghost??el("span","body-drag-food",iconFor(choice.id));
    if(!ghost)root.append(manualGhost);
    manualGhost.style.left=mouth.x+"px";
    manualGhost.style.top=mouth.y+"px";
    stage.clear();
    stage.mouth.classList.remove("is-near");
    if(!reduced){
      animation=manualGhost.animate([
        {transform:"translate(-50%,-50%) translate("+(start.x-mouth.x)+"px,"+(start.y-mouth.y)+"px) scale(1)",opacity:1},
        {transform:"translate(-50%,-50%) scale(.09)",opacity:0}
      ],{duration:320,easing:"cubic-bezier(.2,.7,.2,1)",fill:"forwards"});
    }
    function startMeal(){
      manualGhost?.remove();
      manualGhost=null;
      feeding=false;
      active=choice;
      const grams=fmt.format(choice.grams);
      fed.textContent="本次投喂："+food.name+" "+grams+" g";
      seen.clear();
      count.textContent="本次分流：0 种营养";
      challenge.textContent="小挑战：让大脑热点亮起来。";
      channels.replaceChildren();
      values.replaceChildren(el("p","nut-rule",referenceNote+" 这一份按投喂克数计算。"),...nutrientsForBody.map(({key})=>datum(food,key,choice.grams)));
      if(compareFiber)fiberChallenge.textContent=choice.from==="餐盘" && fiberAmount(choice)===maxFiber
        ?"纤维挑战达成：这份食材含 "+fmt.format(maxFiber)+" g 纤维，是餐盘里含量最高的一份。"
        :"纤维挑战：再从餐盘中挑一份，找出按当前份量含纤维最多的食材。";
      stage.play(bodyFoodJourney(food));
    }
    if(reduced){startMeal();return;}
    feedTimer=setTimeout(startMeal,440);
  }

  for(const choice of feedChoices){
    const food=foodById[choice.id];
    const control=button("",()=>{
      if(skipClick){skipClick=false;return;}
      setPicked(choice);
    },"body-food");
    control.dataset.food=choice.id;
    control.append(iconFor(choice.id),el("span","",food.name),el("small","",fmt.format(choice.grams)+" g · "+choice.from));
    control.addEventListener("pointerdown",event=>{
      if(event.button!==0 || feeding || drag)return;
      setPicked(choice);
      drag={id:event.pointerId,x:event.clientX,y:event.clientY,downX:event.clientX,downY:event.clientY};
      control.setPointerCapture(event.pointerId);
    });
    control.addEventListener("pointermove",event=>{
      if(drag?.id!==event.pointerId)return;
      if(!drag.ghost && Math.hypot(event.clientX-drag.downX,event.clientY-drag.downY)<5)return;
      if(!drag.ghost){drag.ghost=el("span","body-drag-food",iconFor(choice.id));root.append(drag.ghost);}
      moveGhost(event);
    });
    for(const type of ["pointerup","pointercancel","lostpointercapture"])control.addEventListener(type,event=>{
      if(drag?.id!==event.pointerId)return;
      const {ghost,near}=drag;
      drag=null;
      stage.mouth.classList.remove("is-near");
      if(!ghost)return;
      skipClick=type==="pointerup";
      if(skipClick)setTimeout(()=>{skipClick=false;},0);
      if(near&&type==="pointerup")feed(ghost);
      else ghost.remove();
    });
    foodList.append(control);
  }

  function escape(event){
    if(event.key==="Escape" && card.classList.contains("is-open")){
      event.stopPropagation();
      event.preventDefault();
      card.classList.remove("is-open");
      (stage.spots.get(selected)??phaseButtons.get(selected))?.focus({preventScroll:true});
    }
  }
  root.addEventListener("keydown",escape);
  const wall=el("div","body-research-wall",heading,el("div","body-layout",
    el("div","body-main",report,stage.frame,el("p","body-stage-hint","拖动或用方向键转动 · 点击发光营养粒查看去向"),
      phase,shelf,challenge,compareFiber?fiberChallenge:null,channels,values),card),disclosure);
  root.replaceChildren(wall);
  setPicked(picked);
  if(compareFiber)fiberChallenge.textContent="纤维挑战：按当前份量，餐盘里哪一份食材的纤维最多？";
  read("gut",false);
  updateProgress();
  return ()=>{
    destroyed=true;
    stage.destroy();
    clearTimeout(feedTimer);
    animation?.cancel();
    manualGhost?.remove();
    drag?.ghost?.remove();
    root.removeEventListener("keydown",escape);
  };
}
