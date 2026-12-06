const sheets=new Set(["fridge","stove","lab","tasks","settings"]);
const protectedSheets=new Set(["body","island","stars"]);

function decoration(tag,className){
  const node=document.createElement(tag);
  node.className=className;
  node.setAttribute("aria-hidden","true");
  return node;
}

export function installPaperMotion(game,panel){
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const compact=matchMedia("(max-width:700px)");
  const progress=game.querySelector("#progress");
  const toast=game.querySelector("#game-status");
  const content=panel.querySelector("#panel-content");
  const buttonScope=".toolbar button,.companion button,.fallback-menu button,.fq-tutorial button,.station-label";
  const observedWork=new WeakMap();
  const animations=new WeakMap();
  const easing="cubic-bezier(.18,.86,.32,1.23)";
  let activeSheet,selectedTab,selectedFood,previousXP=progress.textContent,scheduled=0;
  let unlockedQuizzes=new Set();

  function eligible(){return !(panel.open && protectedSheets.has(panel.dataset.station));}
  function animate(node,frames,duration=245){
    if(!node || reduced.matches || !eligible())return;
    animations.get(node)?.cancel();
    animations.set(node,node.animate(frames,{duration,easing}));
  }

  function roll(node,distance=7){
    animate(node,[{transform:"translateY("+distance*(compact.matches?.5:1)+"px)",opacity:.5},
      {transform:"translateY(0)",opacity:1}]);
  }

  function sparkles(node){
    if(reduced.matches || !node)return;
    const bounds=node.getBoundingClientRect();
    const colors=["#ffcf5a","#7bc47f","#57c0e8","#9b6fe0","#f4a6c1"];
    const count=compact.matches?5:9;
    for(let i=0;i<count;i++){
      const bit=decoration("i","paper-confetti");
      const angle=i/count*Math.PI*2;
      const length=(compact.matches?25:43)+i*2;
      Object.assign(bit.style,{left:(bounds.left+bounds.width*.58)+"px",top:(bounds.top+bounds.height*.43)+"px"});
      bit.style.setProperty("--color",colors[i%colors.length]);
      bit.style.setProperty("--dx",Math.cos(angle)*length+"px");
      bit.style.setProperty("--dy",Math.sin(angle)*length+"px");
      bit.style.setProperty("--spin",i*95+"deg");
      content.append(bit);
      bit.addEventListener("animationend",()=>bit.remove(),{once:true});
      setTimeout(()=>bit.remove(),800);
    }
  }

  function decorateFridge(entering){
    const tabs=content.querySelector(".fridge-picks > .chips");
    const active=tabs?.querySelector("[aria-pressed=true]");
    if(!active)return;
    let marker=tabs.querySelector(".paper-tab-marker");
    const old=selectedTab;
    if(!marker){marker=decoration("i","paper-tab-marker");tabs.append(marker);}
    const track=tabs.getBoundingClientRect(),rect=active.getBoundingClientRect();
    if(track.width && rect.width){
      const pose="translate("+(active.offsetLeft+8)+"px,"+(active.offsetTop+active.offsetHeight-5)+"px) scaleX("+Math.max(1,active.offsetWidth-16)+")";
      marker.style.transform=pose;
      if(!entering && old && old!==pose)animate(marker,[{transform:old},{transform:pose}],260);
      selectedTab=pose;
    }
    const card=content.querySelector('.food-card[aria-pressed=true]');
    const facts=content.querySelector(".food-facts");
    const food=content.querySelector(".fridge-detail-icon")?.getAttribute("alt");
    if(!entering && selectedFood!==food){
      animate(card,[{scale:".97"},{scale:"1.045",offset:.62},{scale:"1"}],220);
      roll(facts,8);
    }
    selectedFood=food;
  }

  function decorateStove(){
    const section=content.querySelector(".card");
    if(!section)return;
    const heading=section.querySelector("h3");
    if(heading && !heading.querySelector(".paper-pot")){
      const pot=decoration("span","paper-pot");
      for(let i=0;i<3;i++){
        const bubble=decoration("i","");
        bubble.style.setProperty("--x",17+i*13+"px");
        bubble.style.setProperty("--delay",-1.45*i+"s");
        pot.append(bubble);
      }
      heading.prepend(pot);
    }
    const answer=section.querySelector('[role=status]');
    if(!answer)return;
    const previous=observedWork.get(answer);
    observedWork.set(answer,answer.textContent);
    const done=Boolean(section.querySelector(".chip:disabled"));
    answer.classList.toggle("paper-answer-done",done);
    if(previous===undefined || previous===answer.textContent)return;
    answer.classList.toggle("paper-answer-retry",!done);
    roll(answer);
    if(done)sparkles(answer);
  }

  function decorateTasks(entering){
    const metrics=content.querySelector(".metrics");
    const value=metrics?.children[1]?.querySelector("strong");
    if(value && !value.nextElementSibling){
      const bar=decoration("span","paper-xp");
      const fill=decoration("i","");
      fill.style.setProperty("--xp",Number.parseInt(value.textContent,10)%50/50);
      bar.append(fill);
      value.after(bar);
    }
    const quizzes=new Map([...content.querySelectorAll(".card .positive")].map(status=>{
      const card=status.parentElement;
      return [card.querySelector("h3")?.textContent,card];
    }));
    const newlyUnlocked=!entering && [...quizzes.keys()].find(title=>!unlockedQuizzes.has(title));
    if(newlyUnlocked){
      const card=quizzes.get(newlyUnlocked);
      animate(card,[{scale:".99"},{scale:"1.018",offset:.38},{scale:"1"}],480);
      sparkles(card);
    }
    unlockedQuizzes=new Set(quizzes.keys());
    for(const status of content.querySelectorAll(".card .callout")){
      if(!observedWork.has(status))roll(status,4);
      observedWork.set(status,true);
    }
  }

  function sync(){
    scheduled=0;
    if(!panel.open || !sheets.has(panel.dataset.station)){activeSheet=null;return;}
    const id=panel.dataset.station,entering=id!==activeSheet;
    activeSheet=id;
    if(id==="fridge")decorateFridge(entering);
    if(id==="stove")decorateStove();
    if(id==="tasks")decorateTasks(entering);
    for(const result of content.querySelectorAll(".callout")){
      const text=result.textContent.trim();
      if(result.closest(".detective-note") || result.hasAttribute("role") || observedWork.get(result)===text)continue;
      observedWork.set(result,text);
      if(!entering && /正在.+[。…]?$/.test(text))result.classList.add("paper-loading");
      else result.classList.remove("paper-loading");
    }
  }

  const schedule=()=>{if(!scheduled)scheduled=requestAnimationFrame(sync);};
  const contentObserver=new MutationObserver(schedule);
  contentObserver.observe(content,{childList:true,subtree:true,characterData:true});
  contentObserver.observe(panel,{attributes:true,attributeFilter:["open","data-station"]});
  addEventListener("resize",schedule);
  new MutationObserver(()=>{
    if(previousXP!==progress.textContent && previousXP)roll(progress,9);
    previousXP=progress.textContent;
  }).observe(progress,{childList:true,characterData:true,subtree:true});
  new MutationObserver(()=>{
    if(eligible() && !reduced.matches && toast.textContent){
      const motion=toast.getAnimations().find(animation=>animation.animationName==="paper-toast");
      if(motion)motion.currentTime=0;
    }
  }).observe(toast,{childList:true,characterData:true,subtree:true});
  new MutationObserver(()=>{
    if(!eligible())return;
    const info=document.querySelector(".fq-tutorial:not([hidden]) .fq-tutorial-card-content");
    if(info)animate(info,[{transform:"translateX("+(compact.matches?5:10)+"px) scale(.975)",opacity:.25},{transform:"none",opacity:1}],275);
  }).observe(document.body,{attributes:true,attributeFilter:["data-tutorial-step"]});

  // Observe clicks without changing the existing event, focus, or action.
  document.addEventListener("click",event=>{
    const control=event.target.closest("button");
    if(!control || !eligible() || reduced.matches || control.disabled)return;
    if(!control.matches(buttonScope) && !(panel.open && sheets.has(panel.dataset.station) && panel.contains(control)))return;
    if(control.matches(".food-card") || control.closest(".fridge-picks > .chips"))return;
    const box=control.getBoundingClientRect();
    const x=box.width?box.left+box.width/2:event.clientX, y=box.height?box.top+box.height/2:event.clientY;
    if(!x && !y)return;
    const ripple=decoration("i","paper-ripple");
    ripple.style.left=x+"px";
    ripple.style.top=y+"px";
    game.append(ripple);
    ripple.addEventListener("animationend",()=>ripple.remove(),{once:true});
    setTimeout(()=>ripple.remove(),350);
  },{capture:true,passive:true});
}
