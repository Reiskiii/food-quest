import {BASKET,iconFor} from "./food-images.mjs";
import {foodById} from "./foods.mjs";
import {fmt} from "./nutrition.mjs";
import {nutritionValue} from "./nutrition-display.mjs";
import {stovePair,stovePairs,stoveProgress,stoveRecords,stoveWaterNote} from "./stove-data.mjs";
import {el,button,field,link} from "./ui.mjs";

const scaleArt="./assets/stove-scale.webp";
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
function art(src,alt,cls){
  const image=el("img",cls); image.src=src; image.alt=alt; image.draggable=false; return image;
}

export function stoveJournal(state){
  const records=stoveRecords(state);
  const count=stoveProgress(state);
  const question=el("p","subtle","蛋黄侦探：你刚才记的是哪张？展开卡片看看你写的标签。");
  const groups=new Map();
  for(const record of [...records].reverse()){
    if(!groups.has(record.raw))groups.set(record.raw,[]);
    groups.get(record.raw).push(record);
  }
  const showLabels=record=>record.labels.map((label,index)=>el("p","",index===0?"生样标签 · ":"熟样标签 · ",label.name+"｜"+label.condition+"｜"+fmt(label.grams)+" g"));
  return el("section","stove-journal card stack",
    el("h3","","生熟对照图鉴"),
    el("p","stove-journal-progress",count+" / "+stovePairs.length+" 组 · "+(count>=3?"已解锁「火候学徒」":"集齐 3 个不同配对，解锁「火候学徒」")),
    records.length?question:el("p","subtle","在搪瓷炉灶完成一组称重和标签，这里就会出现你的第一张对照卡。"),
    ...[...groups].map(([raw,[latest,...older]])=>{
      const pair=stovePair(raw);
      return el("details","stove-record",
        el("summary","",foodById[pair.raw].name+" → "+foodById[pair.cooked].name+" · "+pair.method),
        ...showLabels(latest),
        el("p","subtle","示意称重记录："+pair.before+" g → 约 "+pair.after+" g"),
        older.length?el("details","stove-older-labels",el("summary","","较早的标签（"+older.length+" 组）"),
          ...older.map(record=>el("div","stove-stamped",...showLabels(record)))):null);
    }));
}

export function mountStove(root,{state,travel,sendToLab,celebrate,heat}){
  const board=el("section","stove-workbench");
  const hintText=el("p"); hintText.setAttribute("role","status");
  const hint=el("div","detective-note",el("strong","","蛋黄侦探"),hintText);
  const basketList=el("div","stove-basket-list");
  const basket=el("section","stove-sheet stove-basket",el("header","stove-basket-hud",
    art(BASKET,"","stove-basket-icon"),el("strong","","菜篮子"),el("span","stove-count",String(state.pantry.length))),basketList);
  const readout=el("output","stove-readout","0 g");
  readout.setAttribute("aria-hidden","true");
  const status=el("strong","stove-weight-label","空秤");
  status.setAttribute("aria-live","polite");
  const specimen=el("div","stove-specimen");
  const scale=el("div","stove-scale",art(scaleArt,"托盘式厨房秤","stove-scale-art"),specimen,readout);
  const tray=button("",()=>{if(selected)weigh(selected);},"stove-tray");
  tray.setAttribute("aria-label","将选中的食材放上秤");
  const clear=button("清空秤盘",reset,"pill");
  const returnSample=button("放回菜篮",reset,"pill");
  scale.append(tray);
  const weighSheet=el("section","stove-sheet stove-weigh",el("h3","","称一称"),
    scale,status,el("div","stove-scale-actions",returnSample,clear));
  const cooking=el("section","stove-sheet stove-cook");
  const comparison=el("section","stove-sheet stove-compare");
  const notebook=el("section","stove-sheet stove-label");
  const handoff=el("div","stove-handoff");
  board.append(hint,basket,weighSheet,cooking,comparison,notebook,handoff);
  root.replaceChildren(board);
  const panelHead=root.closest("#panel").querySelector(".panel-head");
  const headerSize=new ResizeObserver(()=>{
    board.style.setProperty("--stove-header-height",panelHead.getBoundingClientRect().height+"px");
  });
  headerSize.observe(panelHead);
  let selected=null, weighed=null, stage="empty", labels=[], timer=0, frame=0, currentGrams=0, drag=null, skipClick=false;
  const live="用菜篮里已经收集的食材取样。挑一份生食材放到秤上。";

  function say(text){hintText.textContent=text;}
  function display(grams,approx=false){
    cancelAnimationFrame(frame);
    const from=currentGrams;
    const start=performance.now();
    function update(now){
      const t=reduced()?1:Math.min(1,(now-start)/240);
      currentGrams=t===1?grams:Math.round(from+(grams-from)*(1-(1-t)**3));
      readout.textContent=(approx?"约 ":"")+currentGrams+" g";
      if(t<1)frame=requestAnimationFrame(update);
    }
    if(reduced())update(start);
    else frame=requestAnimationFrame(update);
  }

  function dropArt(id){
    const image=iconFor(id);
    specimen.replaceChildren(image);
    if(!reduced())image.animate([{transform:"translateY(-13px) scale(.94)",opacity:.5},{transform:"translateY(2px) scale(1.025)",opacity:1,offset:.72},{transform:"none"}],220);
    if(!reduced())scale.animate([{transform:"translateY(0)"},{transform:"translateY(3px)",offset:.4},{transform:"translateY(0)"}],210);
  }

  function reset(){
    clearTimeout(timer);
    cancelDrag();
    stage="empty"; selected=null; weighed=null; labels=[];
    specimen.replaceChildren();
    display(0);
    status.textContent="空秤";
    say(state.pantry.length?live:"菜篮还空着。去冰箱挑一份能下锅的生食材吧！");
    sync();
  }

  function weigh(id){
    if(stage==="heating" || !state.pantry.includes(id) || !foodById[id])return;
    weighed=id;selected=id;stage="raw";labels=[];
    const pair=stovePair(id);
    const cooked=stovePairs.some(item=>item.cooked===id);
    const grams=pair?.before??foodById[id].grams;
    dropArt(id);display(grams);
    status.textContent=(pair?"生重":cooked?"熟食称重":"样品重量")+" · "+grams+" g";
    if(pair && stoveRecords(state).some(record=>record.raw===id))say("这组你记过了，要不要换个食材？想再做一次也行。");
    else if(pair)say("生重记好了！直接开火，等出锅再称一次。");
    else if(cooked)say("这份已经熟啦。找一份同种食材的生版，再试一次。");
    else if(/milk/.test(id))say("这瓶奶在这站没有生熟搭档，先放回篮子吧！");
    else say("这个不用开火，留着做沙拉吧！可以把它放回篮子。");
    sync();
  }

  function fire(pair){
    if(stage!=="raw")return;
    stage="heating";
    say("锅盖打开啦！等它出锅，我们再称一次。");
    heat();
    sync();
    timer=setTimeout(()=>{
      stage="cooked";
      dropArt(pair.cooked);display(pair.after,true);
      status.textContent="熟重 · 示意重量 · 约 "+pair.after+" g";
      say(pair.water==="rice"?"咦，变重了！米把水吸进去了，营养可没凭空变多。再各拿一百克比比？":"出锅啦！先看称重，再各拿一百克比比。");
      sync();
    },reduced()?350:1400);
  }

  function compare(pair){
    const foods=[foodById[pair.raw],foodById[pair.cooked]];
    const drop=el("span","stove-water-drops",...(pair.water?Array.from({length:3},()=>el("i")):[]));
    drop.setAttribute("aria-hidden","true");
    if(pair.water==="loss")drop.classList.add("is-loss");
    comparison.replaceChildren(el("h3","","看见变化"),
      el("div","stove-weights",
        el("div","",iconFor(pair.raw),el("span","","生重"),el("strong","",pair.before+" g")),
        drop,
        el("div","",iconFor(pair.cooked),el("span","","熟重 · 示意重量"),el("strong","","约 "+pair.after+" g"))),
      el("p","stove-water-note",stoveWaterNote(pair)),
      el("h4","","同样 100 g，差在哪儿？"));
    for(const [key,name,unit] of [["energy","能量","kcal"],["fiber","膳食纤维","g"]]){
      const values=foods.map(food=>food.per100g[key]);
      comparison.append(el("div","stove-nutrient",el("strong","",name),...values.map((value,index)=>
        nutritionValue(key,index?"熟样":"生样",unit,value,[{id:foods[index].id}],true))));
    }
    comparison.append(el("p","subtle","称重示意与营养条目独立，以下按每 100 克比较。占比采用通用成人参考值，不是个人建议。少 ＜15%，适中 15–40%，多 ＞40%。"),
      el("div","stove-sources",...foods.map(food=>link(food.name,food.url))));
  }

  function showForm(pair){
    const index=labels.length;
    const form=el("form","stove-label-form");
    const inputs=[el("input"),el("input"),el("input")];
    const [name,condition,grams]=inputs;
    for(const input of inputs){input.required=true;input.maxLength=36;}
    grams.type="number";grams.min="1";grams.max="2000";grams.step="any";
    const checked=el("p","subtle","看一眼上方称重条，再写下你的记录。");
    checked.setAttribute("role","status");
    const stamp=el("button","primary","盖章，存入手账");stamp.type="submit";
    let confirmed="";
    form.append(field("食材名",name),field("生熟状态",condition),field("克数（g）",grams),checked,stamp);
    form.addEventListener("submit",event=>{
      event.preventDefault();
      const label={name:name.value.trim(),condition:condition.value.trim(),grams:Number(grams.value)};
      if(!label.name || !label.condition){checked.textContent="还有一栏需要写几个字。";return;}
      const expected=index?pair.after:pair.before;
      const baseName=foodById[pair.raw].name.replace(/（[^）]*）/g,"").replace(/^生/,"");
      const correctName=label.name.includes(baseName) || label.name===foodById[index?pair.cooked:pair.raw].name;
      const correctState=index?/熟|水煮|煮熟|烤熟|烤制/.test(label.condition):/生|干重|未烹调|未煮/.test(label.condition);
      const key=JSON.stringify(label);
      if((label.grams!==expected || !correctState || !correctName) && confirmed!==key){
        confirmed=key;
        checked.textContent="这一栏和称重记录看起来有点不同。可以改一改，也可以再盖一次章，保留你的写法。";
        return;
      }
      labels.push(label);
      if(labels.length===1){
        showForm(pair);
        notebook.querySelector("input").focus();
        return;
      }
      const previous=stoveProgress(state);
      state.stoveNotes=[...stoveRecords(state),{raw:pair.raw,labels}];
      stage="recorded";
      celebrate(previous<3 && stoveProgress(state)>=3?"解锁徽章：火候学徒！":"两张样品标签已存入探索手账。");
      sync();
      handoff.querySelector("button").focus({preventScroll:true});
    });
    notebook.replaceChildren(el("h3","","手写样品标签 · "+(index+1)+" / 2"),
      el("p","subtle",index?"写出锅后的熟样标签。":"先写下锅前的生样标签。"),form);
  }

  function sync(){
    const pair=stovePair(weighed);
    const isCooked=stage==="cooked" || stage==="recorded";
    clear.disabled=stage==="empty";
    returnSample.hidden=stage!=="raw";
    tray.disabled=!selected || stage==="heating";
    for(const item of basketList.querySelectorAll("button[data-food]")){
      item.disabled=stage==="heating";
      item.setAttribute("aria-pressed",String(item.dataset.food===selected));
    }
    cooking.hidden=!pair || isCooked;
    if(!cooking.hidden){
      const busy=stage==="heating";
      const pot=el("span","paper-pot");
      pot.setAttribute("aria-hidden","true");
      if(busy)for(let i=0;i<3;i++){
        const puff=el("i");
        puff.style.setProperty("--x",17+i*13+"px");puff.style.setProperty("--delay",i*.11+"s");pot.append(puff);
      }
      const ignite=button("开火",()=>fire(pair),"primary stove-fire");ignite.disabled=busy;
      const track=el("div","stove-heat-track",el("i"));
      if(busy)track.setAttribute("aria-label","烹调进行中");
      cooking.replaceChildren(el("h3","",pot,"烹调样品"),el("div","actions",ignite),...(busy?[track]:[]));
    }
    comparison.hidden=!isCooked;
    notebook.hidden=!isCooked;
    handoff.hidden=stage!=="recorded";
    if(isCooked)compare(pair);
    if(stage==="cooked")showForm(pair);
    if(stage==="recorded"){
      notebook.replaceChildren(el("h3","","探索手账"),
        ...labels.map((label,index)=>el("p","stove-stamped",index?"熟样 · ":"生样 · ",label.name+"｜"+label.condition+"｜"+fmt(label.grams)+" g")),
        el("p","subtle","已盖章 · 可在任务站的生熟对照图鉴回看。"));
      handoff.replaceChildren(button("带着两份样品去实验台",()=>sendToLab(pair,labels),"primary"),
        button("再做一组",reset,"pill"));
    }
  }

  function inTray(x,y){
    const r=tray.getBoundingClientRect();
    return ((x-r.left-r.width/2)/(r.width/2+9))**2+((y-r.top-r.height/2)/(r.height/2+9))**2<=1;
  }

  function cancelDrag(){
    drag?.ghost?.remove();
    drag=null;
    tray.classList.remove("is-target");
  }

  function moveGhost(id,x,y){
    if(!drag.ghost){
      drag.ghost=iconFor(id);
      drag.ghost.classList.add("stove-drag");
      drag.ghost.setAttribute("aria-hidden","true");
      document.body.append(drag.ghost);
    }
    drag.ghost.style.transform="translate("+x+"px,"+y+"px) translate(-50%,-50%)";
  }

  function attachDrag(control,id){
    control.addEventListener("pointerdown",event=>{
      skipClick=false;
      if(event.button!==0 || stage==="heating")return;
      drag={id:event.pointerId,x:event.clientX,y:event.clientY};
      control.setPointerCapture(event.pointerId);
    });
    control.addEventListener("pointermove",event=>{
      if(drag?.id!==event.pointerId)return;
      if(!drag.ghost && Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<=7)return;
      const hit=inTray(event.clientX,event.clientY);
      const box=tray.getBoundingClientRect();
      const x=hit?(event.clientX+box.left+box.width/2)/2:event.clientX;
      const y=hit?(event.clientY+box.top+box.height/2)/2:event.clientY;
      moveGhost(id,x,y);
      tray.classList.toggle("is-target",hit);
    });
    control.addEventListener("pointerup",event=>{
      if(drag?.id!==event.pointerId)return;
      const moved=Boolean(drag.ghost);
      skipClick=moved;
      cancelDrag();
      if(moved && inTray(event.clientX,event.clientY))weigh(id);
      else if(moved)say("秤盘在篮子下面。没放上去也没关系，再试一次。");
    });
    control.addEventListener("pointercancel",cancelDrag);
    control.addEventListener("lostpointercapture",cancelDrag);
  }

  for(const id of state.pantry){
    const food=foodById[id];
    const card=button("",()=>{
      if(skipClick){skipClick=false;return;}
      selected=id;
      say("选好了 "+food.name+"。点一下秤盘，或者把它拖过去。");
      for(const item of basketList.querySelectorAll("button[data-food]"))item.setAttribute("aria-pressed",String(item===card));
      tray.disabled=false;
    },"stove-food");
    card.dataset.food=id;
    card.append(iconFor(id),el("span","",food.name),el("small","",stovePair(id)?"可下锅":"不可下锅"));
    basketList.append(card);
    attachDrag(card,id);
  }
  if(!state.pantry.length)basketList.append(button("去冰箱收集食材",()=>travel("fridge"),"primary"));
  specimen.addEventListener("pointerdown",event=>{
    if(stage!=="raw" || event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    specimen.setPointerCapture(event.pointerId);
  });
  specimen.addEventListener("pointermove",event=>{
    if(drag?.id===event.pointerId && Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>7)moveGhost(weighed,event.clientX,event.clientY);
  });
  specimen.addEventListener("pointerup",event=>{
    if(drag?.id!==event.pointerId)return;
    cancelDrag();
    const b=basket.getBoundingClientRect();
    if(stage==="raw" && event.clientX>=b.left && event.clientX<=b.right && event.clientY>=b.top && event.clientY<=b.bottom)reset();
  });
  specimen.addEventListener("pointercancel",cancelDrag);
  specimen.addEventListener("lostpointercapture",cancelDrag);
  reset();
  return ()=>{headerSize.disconnect();clearTimeout(timer);cancelAnimationFrame(frame);cancelDrag();};
}
