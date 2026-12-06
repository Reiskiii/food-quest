import {foodById, nutrients} from "./foods.mjs";
import {nutrition, fmt} from "./nutrition.mjs";
import {displayFactor,nutritionLinks,nutritionMeaning,nutritionMode} from "./nutrition-display.mjs";
import {BASKET, PLATE, iconFor} from "./food-images.mjs";
import {queuePrepFrame, cancelPrepFrame} from "./prep-motion.mjs";
import {tableArt, benchProps, paperGrain} from "./prep-art.mjs";
import {el, button} from "./ui.mjs";

const staples = ["white-rice","broccoli-cooked","hard-boiled-egg","chicken-breast-roasted","tomato","cooked-oatmeal","carrot","tofu"];
const names = {"broccoli-cooked":"水煮西兰花","hard-boiled-egg":"水煮蛋",tomato:"番茄",carrot:"生胡萝卜"};
const duration = 400;
const clamp = (number,min,max) => Math.max(min,Math.min(number,max));
const ease = t => 1-(1-t)**3;
const translate = (x,y) => "translate3d("+x+"px,"+y+"px,0)";
const center = rect => [rect.left+rect.width/2,rect.top+rect.height/2];
const nameOf = id => names[id] ?? foodById[id].name;

export function mountPrepTable(root,{readMeal,readPantry,commit,undo,redo,hasUndo,hasRedo,saveRecipe,loadRecipe,hasRecipe,start,fridge}) {
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const table=el("section","prep-table",tableArt());
  const title=el("header","prep-title",el("h2","","料理备餐台"),el("p","","挑食材，搭一份自己的餐盘"));
  const empty=el("p","prep-empty",el("strong","","我的餐盘"),el("span","","把食材拖进盘中"));
  const target=el("span","prep-drop-point");
  target.setAttribute("aria-hidden","true");
  const plateImage=el("img","prep-porcelain");
  plateImage.src=PLATE;
  plateImage.alt="白瓷餐盘";
  plateImage.draggable=false;
  const plateHighlight=el("span","prep-plate-halo");
  const plate=el("div","prep-plate",plateImage,plateHighlight,empty,target);
  plate.setAttribute("aria-label","我的餐盘，食材投放区");
  const stage=el("div","prep-stage",benchProps(),plate);
  const nutritionRows=el("dl","prep-metrics");
  const metrics=nutrients.filter(([key])=>["energy","protein","carbs","fat","fiber","sodium"].includes(key)).map(([key,title,unit]) => {
    const number=el("b","","0");
    const suffix=el("small","",unit);
    const label=el("dt","",key==="energy"?"热量":key==="carbs"?"碳水":title);
    const source=el("details","nut-source",el("summary","",number,suffix," ⓘ"),el("p","nut-source-title","USDA FoodData Central · 数据出处"));
    const meaning=el("div","prep-meaning");
    const line=el("div","prep-metric nut-value",label,el("dd","",source,meaning));
    line.dataset.nutrient=key;
    nutritionRows.append(line);
    const highlight=el("span","prep-metric-outline");
    line.append(highlight);
    return {key,unit,number,suffix,value:0,highlight,source,meaning};
  });
  const ingredientList=el("ul","prep-list");
  let normalized=false;
  const serving=nutritionMode(next=>{normalized=next;refresh({initial:true});});
  const paper=el("aside","prep-paper",paperGrain(),el("h3","","餐盘营养"),nutritionRows,el("h4","","当前食材"),ingredientList);
  paper.insertBefore(serving,nutritionRows);
  const shelf=el("div","prep-shelf");
  const basketArt=el("img","prep-basket-image");
  basketArt.src=BASKET;
  basketArt.alt="菜篮";
  basketArt.draggable=false;
  const basketContents=el("div","prep-basket-contents",basketArt);
  basketContents.setAttribute("aria-hidden","true");
  const help=el("p","prep-help","拖入餐盘 · 拖回菜篮或点击可移除");
  const basket=el("section","prep-basket",
    el("div","prep-basket-head",el("h3","","食材篮"),help,button("去冰箱",fridge,"prep-plain")),
    el("div","prep-basket-inner",basketContents,shelf));
  const undoButton=button("撤销",() => {undo();refresh();},"prep-action");
  const redoButton=button("恢复",() => {redo();refresh();},"prep-action");
  const saveButton=button("保存餐食",() => {saveRecipe();refresh();},"prep-action");
  const loadButton=button("载入",() => {loadRecipe();refresh();},"prep-action");
  const startButton=button("去实验台 →",start,"prep-action prep-start");
  const actions=el("div","prep-actions",undoButton,redoButton,loadButton,saveButton,startButton);
  const announcement=el("p","prep-sr");
  announcement.setAttribute("role","status");
  const effects=el("div","prep-effects");
  effects.setAttribute("aria-hidden","true");
  table.append(title,stage,paper,basket,actions,announcement,effects);
  root.replaceChildren(table);

  const plated=new Map(), positions=new Map(), animations=new Set();
  let drag=null, rolling=null, plateScale=1;
  const owned=new Set(readPantry());
  const cards=new Set([...owned,...staples]);

  function drawShelf() {
    for (const id of cards) {
      const label=nameOf(id), grams=foodById[id].grams;
      const inBasket=owned.has(id);
      const card=button("",e => {
        if(!inBasket)fridge();
        else if(e.detail===0)add(id);
      },"prep-food");
      card.dataset.food=id;
      card.dataset.owned=String(inBasket);
      card.setAttribute("aria-label",label+(inBasket?"，加 "+grams+" 克":"，去冰箱领取"));
      card.append(iconFor(id),el("strong","",label),el("small","",grams+" g"));
      if(inBasket)card.addEventListener("pointerdown",event => begin(event,card,id,"basket"));
      shelf.append(card);
    }
    const visible=[...owned].slice(0,9);
    for(const [index,id] of visible.entries()){
      const picture=iconFor(id);
      picture.classList.add("prep-basket-preview");
      const proportion=visible.length===1 ? .5 : index/(visible.length-1);
      picture.style.left=(26+48*proportion)+"%";
      picture.style.top=(index%2===0?49:58)+"%";
      picture.style.transform="translate(-50%,-50%) scale(.32) rotate("+((index%5-2)*7)+"deg)";
      basketContents.append(picture);
    }
    shelf.addEventListener("wheel",event => {
      if (shelf.scrollWidth>shelf.clientWidth && Math.abs(event.deltaY)>Math.abs(event.deltaX)) {
        shelf.scrollLeft+=event.deltaY;
        event.preventDefault();
      }
    },{passive:false});
  }

  function getTotals() {
    const totals=new Map();
    for (const {id,grams} of readMeal()) totals.set(id,(totals.get(id) ?? 0)+grams);
    return totals;
  }

  function spot(point) {
    const angle=Math.random()*Math.PI*2;
    const candidates=[];
    const limit=12.2;
    if (point) {
      const [x,y]=[point[0]-50,(point[1]-54)/.72];
      const ratio=Math.min(1,limit*.85/Math.max(1,Math.hypot(x,y)));
      candidates.push([50+x*ratio,54+y*ratio*.72]);
    }
    for (let i=0;i<41;i++) {
      const radius=i===0?0:3+Math.sqrt(Math.random())*(limit-3);
      const theta=angle+i*2.39996;
      candidates.push([50+Math.cos(theta)*radius,54+Math.sin(theta)*radius*.72]);
    }
    const gap=([x,y]) => Math.min(...[...positions.values()].map(([a,b]) => Math.hypot(a-x,b-y)));
    return candidates.find(candidate => gap(candidate)>10) ?? candidates.sort((a,b) => gap(b)-gap(a))[0];
  }

  function displayPlate(totals,dropId,dropPoint) {
    for (const [id,node] of plated) {
      if (totals.has(id)) continue;
      node.remove();
      plated.delete(id);
      positions.delete(id);
    }
    for (const [id,grams] of totals) {
      let item=plated.get(id);
      if (!item) {
        const coords=spot(id===dropId ? dropPoint : null);
        positions.set(id,coords);
        const label=el("small","");
        item=button("",event => {if(event.detail===0)remove(id);},"prep-bite");
        const image=iconFor(id);
        const perspective=.55+clamp((coords[1]-45)/18,0,1)*.2;
        image.style.transform="scale("+perspective+","+perspective*.62+")";
        item.append(el("span","prep-bite-art",image),label);
        item.style.left=coords[0]+"%";
        item.style.top=coords[1]+"%";
        item.style.zIndex=String(2+Math.round(coords[1]-45));
        item.dataset.food=id;
        item.addEventListener("pointerdown",event => begin(event,item,id,"plate"));
        plated.set(id,item);
        plate.append(item);
      }
      item.setAttribute("aria-label","移除 "+nameOf(id)+" "+fmt(grams)+" 克");
      item.lastElementChild.textContent=fmt(grams)+" g";
    }
    empty.hidden=totals.size>0;
    plate.classList.toggle("is-crowded",totals.size>10);
  }

  function displayList(totals) {
    ingredientList.replaceChildren(...[...totals].map(([id,grams]) => {
      const weight=el("input","prep-weight");
      const otherCount=readMeal().filter(row => row.id!==id).length;
      weight.type="number";
      weight.min="1";
      weight.max=String((40-otherCount)*2000);
      weight.step="any";
      weight.value=grams;
      weight.setAttribute("aria-label",nameOf(id)+" 克数");
      weight.addEventListener("change",() => {
        const value=weight.valueAsNumber;
        if (!weight.checkValidity() || !Number.isFinite(value)) {weight.value=grams;return;}
        const next=readMeal().filter(row => row.id!==id);
        for (let remaining=value;remaining>0;) {
          let amount=Math.min(2000,remaining);
          if(remaining>2000 && remaining<2001) amount=remaining-1;
          next.push({id,grams:amount});
          remaining-=amount;
        }
        commit(next);
        refresh();
        weightFor(id)?.focus({preventScroll:true});
      });
      const row=el("li","",el("span","",nameOf(id)),el("label","prep-grams",weight," g"));
      row.dataset.food=id;
      return row;
    }));
    if (!totals.size) ingredientList.append(el("li","prep-list-empty","餐盘还是空的"));
  }

  function weightFor(id) {
    return [...ingredientList.children].find(row => row.dataset.food===id)?.querySelector("input");
  }

  function paintNumbers(now) {
    if (!rolling) return;
    const t=reduced.matches ? 1 : clamp((now-rolling.start)/duration,0,1);
    for (const [metric,from,target] of rolling.values) {
      const next=target.value;
      metric.value=next===null ? null : (from??0)+(next-(from??0))*ease(t);
      metric.number.textContent=next===null?"还没查到":fmt(metric.value,metric.key==="energy"?1:2);
      metric.suffix.textContent=next===null ? "" : metric.unit+(target.missing?" · 部分":"");
      metric.highlight.style.opacity=from===next || reduced.matches ? "0" : String(Math.sin(Math.PI*t));
    }
    if (t===1) rolling=null;
  }

  function refresh({id,point,initial=false}={}) {
    const totals=getTotals();
    displayPlate(totals,id,point);
    if (drag?.source==="plate" && !totals.has(drag.id)) cancelDrag();
    displayList(totals);
    const meal=readMeal(), data=nutrition(meal), factor=displayFactor(meal,normalized);
    for(const metric of metrics){
      const item=data[metric.key];
      item.value=meal.length && !item.missing && item.value!==null?item.value*factor:null;
      metric.meaning.replaceChildren(nutritionMeaning(metric.key,item.value,normalized));
      metric.source.querySelector(".nut-source-links")?.remove();
      metric.source.append(nutritionLinks(meal,metric.key));
    }
    rolling={start:performance.now(),values:metrics.map(metric => [metric,initial?data[metric.key].value:metric.value,data[metric.key]])};
    if(initial || reduced.matches) paintNumbers(rolling.start+duration);
    else schedule();
    undoButton.disabled=!hasUndo();
    redoButton.disabled=!hasRedo();
    loadButton.disabled=!hasRecipe();
    saveButton.disabled=startButton.disabled=!totals.size;
  }

  function add(id,startPosition,point) {
    const next=readMeal().map(row => ({...row}));
    const portion=foodById[id].grams;
    const same=next.findLast(row => row.id===id && row.grams+portion<=2000);
    if (same) same.grams+=portion;
    else if (next.length<40) next.push({id,grams:portion});
    else {
      announcement.textContent="餐盘已满";
      return false;
    }
    commit(next);
    refresh({id,point});
    const item=plated.get(id);
    const end=center(item.getBoundingClientRect());
    if (!reduced.matches) {
      animate(item,460,t => {
        const spring=t===1?1:1-Math.exp(-t*8)*Math.cos(t*12);
        const x=startPosition ? (startPosition[0]-end[0])*(1-spring)*.22 : 0;
        const y=(startPosition ? (startPosition[1]-end[1])*.22 : -19)*(1-spring);
        item.style.transform=translate(x,y)+" translate(-50%,-50%) scale("+(1.14-.14*spring)+")";
      },() => {item.style.transform="";},true);
      scatter(end,id);
    }
    announcement.textContent=nameOf(id)+" 已加入 "+portion+" 克";
    return true;
  }

  function remove(id) {
    commit(readMeal().filter(row => row.id!==id));
    refresh();
    announcement.textContent="已移除 "+nameOf(id);
  }

  function schedule() { queuePrepFrame(tick); }

  function tick(now) {
    if(!table.isConnected)return;
    if(drag)paintDrag();
    const desired=plate.classList.contains("is-target")?1.03:1;
    plateScale=reduced.matches || Math.abs(plateScale-desired)<.001 ? desired : plateScale+(desired-plateScale)*.27;
    const pulse=desired>1 && !reduced.matches;
    plateImage.style.transform="scale("+plateScale+")";
    plateHighlight.style.opacity=pulse ? String(.54+.25*Math.sin(now/150)) : desired>1?".66":"0";
    paintNumbers(now);
    for(const effect of animations) {
      const t=reduced.matches ? 1 : clamp((now-effect.start)/effect.duration,0,1);
      effect.draw(t);
      if(t===1){animations.delete(effect);effect.finish();}
    }
    if(rolling || animations.size || plateScale!==desired || pulse)schedule();
  }

  function animate(node,length,draw,finish,replace=false) {
    if(replace)for(const effect of animations)if(effect.node===node)animations.delete(effect);
    draw(0);
    animations.add({node,start:performance.now(),duration:length,draw,finish});
    schedule();
  }

  function scatter([x,y],id) {
    const colors={broccoli:"#6c8b49",tomato:"#bb5948",carrot:"#dc8946",egg:"#d6a14a",chicken:"#a76645"};
    const shade=colors[foodById[id].group] ?? "#c4a276";
    const count=6+Math.floor(Math.random()*5);
    for(let i=0;i<count;i++){
      const bit=el("i","prep-crumb");
      bit.style.background=i%3===0?"#fff0c5":shade;
      const angle=i/count*Math.PI*2+Math.random()*.4;
      const radius=24+Math.random()*29;
      effects.append(bit);
      animate(bit,330+Math.random()*130,t => {
        bit.style.transform=translate(x+Math.cos(angle)*radius*ease(t), y+Math.sin(angle)*radius*ease(t)-Math.sin(t*Math.PI)*10)+" rotate("+(t*65+i*11)+"deg)";
        bit.style.opacity=String(1-t);
      },() => bit.remove());
    }
  }

  function begin(event,origin,id,source) {
    if(drag || event.button!==0 || !event.isPrimary)return;
    const ghost=el("div","prep-ghost",iconFor(id));
    effects.append(ghost);
    origin.classList.add("prep-picked");
    const [sx,sy]=center(origin.getBoundingClientRect());
    drag={id,source,origin,ghost,pointer:event.pointerId,sx,sy,x:event.clientX,y:event.clientY,
      downX:event.clientX,downY:event.clientY,touch:event.pointerType==="touch",scroll:false,moved:false,
      scrollStart:shelf.scrollLeft};
    table.setPointerCapture(event.pointerId);
    paintDrag();
    schedule();
  }

  function hit(x,y) {
    const rect=plate.getBoundingClientRect();
    const px=(x-rect.left)/rect.width*100, py=(y-rect.top)/rect.height*100;
    return {inside:Math.hypot((px-50)/39,(py-51)/28)<1,point:[px,py]};
  }

  function paintDrag() {
    if(drag.scroll)return;
    const {x,y}=drag;
    drag.ghost.style.transform=translate(x,y)+" translate(-50%,-58%) scale(1.1)";
    const {inside,point:[px,py]}=hit(x,y);
    const highlight=drag.source==="basket" && inside;
    plate.classList.toggle("is-target",highlight);
    if(highlight){
      const rect=plate.getBoundingClientRect();
      target.style.transform=translate(rect.width*px/100,rect.height*py/100)+" translate(-50%,-50%)";
    }
  }

  table.addEventListener("pointermove",event => {
    if(drag?.pointer!==event.pointerId)return;
    drag.x=event.clientX;
    drag.y=event.clientY;
    const dx=drag.x-drag.downX,dy=drag.y-drag.downY;
    if(!drag.moved && Math.hypot(dx,dy)>8){
      drag.moved=true;
      if(drag.touch && drag.source==="basket" && shelf.scrollWidth>shelf.clientWidth && Math.abs(dx)>Math.abs(dy)*1.2){
        drag.scroll=true;
        drag.ghost.hidden=true;
        drag.origin.classList.remove("prep-picked");
        plate.classList.remove("is-target");
      }
    }
    if(drag.scroll)shelf.scrollLeft=drag.scrollStart-dx;
    schedule();
  });

  function cancelDrag() {
    if(!drag)return;
    const current=drag;
    drag=null;
    plate.classList.remove("is-target");
    current.origin.classList.remove("prep-picked");
    current.ghost.remove();
    schedule();
  }

  function finish(event,canceled=false) {
    if(drag?.pointer!==event.pointerId)return;
    const current=drag;
    const {id,source,origin,ghost,scroll,sx,sy,downX,downY}=current;
    const {clientX:x,clientY:y}=event;
    const {inside,point}=hit(x,y);
    const tapped=!current.moved && Math.hypot(x-downX,y-downY)<=8;
    drag=null;
    plate.classList.remove("is-target");
    schedule();
    const cleanup=() => {origin.classList.remove("prep-picked");ghost.remove();};
    if(scroll){cleanup();return;}
    if(!canceled && source==="basket" && inside && add(id,[x,y],point)){cleanup();return;}
    const onTable=document.elementFromPoint(x,y)?.closest(".prep-table")===table;
    if(!canceled && source==="plate" && (tapped || (!inside && onTable))){remove(id);cleanup();return;}
    if(reduced.matches){cleanup();return;}
    animate(ghost,300,t => {
      const k=t===1?1:1-Math.exp(-t*7)*Math.cos(t*10);
      ghost.style.transform=translate(x+(sx-x)*k,y+(sy-y)*k)+" translate(-50%,-50%)";
      ghost.style.opacity=String(1-.15*ease(t));
    },cleanup);
  }

  table.addEventListener("pointerup",event => finish(event));
  table.addEventListener("pointercancel",() => cancelDrag());
  table.addEventListener("lostpointercapture",() => cancelDrag());
  drawShelf();
  refresh({initial:true});
  return () => {
    cancelDrag();
    cancelPrepFrame(tick);
    animations.clear();
  };
}
