import {tractStages} from "./digestive-atlas.mjs";
import {createBodyArtwork} from "./body-artwork.mjs";
import {createFlow} from "./digestion-flow.mjs";
import {systems} from "./body-systems.mjs";
import {el,button} from "./ui.mjs";

const svgNS="http://www.w3.org/2000/svg";
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const degrees=Math.PI/180;
const shape=(tag,attrs)=>{
  const node=document.createElementNS(svgNS,tag);
  for(const [name,value] of Object.entries(attrs))node.setAttribute(name,value);
  return node;
};
function stageButton(label,activate,className){
  let lastTouch=-Infinity,start;
  const control=button(label,event=>{
    if(event.detail===0 || performance.now()-lastTouch>550)activate();
  },className);
  control.addEventListener("pointerdown",event=>{
    if(event.pointerType==="touch")start=[event.clientX,event.clientY];
  });
  control.addEventListener("pointerup",event=>{
    if(event.pointerType!=="touch" || !start)return;
    const distance=Math.hypot(event.clientX-start[0],event.clientY-start[1]);
    start=null;
    if(distance>10)return;
    lastTouch=performance.now();
    activate();
  });
  control.addEventListener("pointercancel",()=>{start=null;});
  return control;
}

export function createBodyStage({onStage,onSplit,onCapture,onArrival,onPick,onFeed,onRegister}){
  const frame=el("div","body-stage");
  const {svg,shell,organs,foodLayer}=createBodyArtwork();
  frame.append(svg);
  svg.removeAttribute("role");
  svg.setAttribute("aria-hidden","true");
  const viewport=el("div","body-turntable");
  viewport.tabIndex=0;
  viewport.setAttribute("aria-label","人体转台，左右方向键旋转");
  const wall=el("div","body-wall");
  frame.prepend(wall,viewport);
  const rails=shape("g",{class:"body-rails"});
  svg.append(rails);
  const stageTag=el("span","body-live-tag");
  stageTag.hidden=true;
  const mouth=stageButton("投喂",onFeed,"body-mouth");
  mouth.setAttribute("aria-label","把所选食物喂到嘴边");
  const spots=new Map(systems.map(item=>{
    const spot=stageButton(item.name,()=>onPick(item.id),"body-hotspot");
    spot.dataset.system=item.id;
    spot.dataset.label=item.name;
    spot.dataset.side=item.hotSpot[0]<240?"left":"right";
    frame.append(spot);
    return [item.id,spot];
  }));
  frame.append(stageTag,mouth);
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  let yaw=0,targetYaw=0,raf=0,drag,run=[],from,arrivalOrder=0,stageTimer,flashTimer,activeTissue,routeStart=null,t0=performance.now();
  let hasSplit=false;
  const flow=createFlow(svg,{onStage:id=>onStage(id)});
  foodLayer.style.visibility="hidden";

  function project(source,depth,now,turn=yaw){
    const radians=turn*degrees;
    const scale=1-(1-Math.cos(radians))*.55;
    return [(source[0]-240)*scale+240+Math.sin(radians)*45*depth,source[1]+breath(now)];
  }
  function breath(now){return motion.matches?0:Math.sin((now-t0)/4000*Math.PI*2)*2;}
  function place(node,[x,y]){
    node.style.left=x/4.8+"%";
    node.style.top=y/5.4+"%";
  }
  function geometry(now){
    const shear=Math.sin(yaw*degrees);
    const scale=1-(1-Math.cos(yaw*degrees))*.55;
    for(const [node,depth] of [[shell,.5],[organs,.8],[foodLayer,1]]){
      node.setAttribute("transform","translate("+(240+shear*45*depth)+" "+breath(now)+") scale("+scale+" 1) translate(-240 0)");
    }
    wall.style.transform="translate("+(shear*45*.15)+"px,"+breath(now)+"px)";
    shell.style.opacity=String(.68+shear*.13);
    for(const item of systems)place(spots.get(item.id),project(item.hotSpot,1.1,now));
    place(mouth,project([236,126],1.1,now));
  }
  function drawRoutes(now){
    if(!run.length)return;
    const newlyArrived=[];
    for(const route of run){
      const target=systems.find(item=>item.id===route.target).hotSpot;
      const start=project(from,1,now),end=project(target,1.1,now);
      const control=[(start[0]+end[0])/2+route.bend,(start[1]+end[1])/2];
      route.path.setAttribute("d","M"+start.join(" ")+" Q"+control.join(" ")+" "+end.join(" "));
      const t=route.static?1:route.pressedAt??clamp((now-routeStart-route.delay)/route.duration,0,1);
      route.progress=t;
      const u=1-t;
      const point=[u*u*start[0]+2*u*t*control[0]+t*t*end[0],u*u*start[1]+2*u*t*control[1]+t*t*end[1]];
      route.particle.hidden=route.static || now<routeStart+route.delay || (t===1&&!route.particle.matches(":focus"));
      place(route.particle,t===1?end:point);
      if(t===1&&!route.arrived){route.arrived=true;newlyArrived.push(route);}
    }
    for(const route of newlyArrived)onArrival(route,++arrivalOrder);
  }
  function tick(now){
    raf=0;
    yaw=motion.matches?targetYaw:yaw+(targetYaw-yaw)*(drag?.38:.19);
    if(Math.abs(yaw-targetYaw)<.02)yaw=targetYaw;
    geometry(now);
    if(!hasSplit && flow.progress>=.49){hasSplit=true;onSplit();}
    drawRoutes(now);
    if(!motion.matches)raf=requestAnimationFrame(tick);
  }
  function update(){if(!raf)raf=requestAnimationFrame(tick);}
  function setAngle(angle){targetYaw=clamp(angle,-40,40);update();}
  viewport.addEventListener("pointerdown",event=>{
    if(event.button!==0 || drag)return;
    drag={id:event.pointerId,x:event.clientX,yaw:targetYaw};
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add("is-dragging");
  });
  viewport.addEventListener("pointermove",event=>{
    if(drag?.id!==event.pointerId)return;
    const value=drag.yaw+(event.clientX-drag.x)*.35;
    const edge=clamp(value,-40,40);
    targetYaw=edge+(value-edge)*.075;
    targetYaw=clamp(targetYaw,-44,44);
    update();
  });
  for(const type of ["pointerup","pointercancel","lostpointercapture"])viewport.addEventListener(type,event=>{
    if(drag?.id!==event.pointerId)return;
    drag=null;
    viewport.classList.remove("is-dragging");
    setAngle(targetYaw);
  });
  viewport.addEventListener("keydown",event=>{
    const step=event.key==="ArrowLeft"?-8:event.key==="ArrowRight"?8:0;
    if(step){event.preventDefault();event.stopPropagation();setAngle(targetYaw+step);}
  });
  const handleMotion=()=>{
    if(motion.matches){
      for(const route of run)route.static=true;
      if(flow.progress>0 && flow.progress<1){
        for(const part of tractStages.filter(item=>item.to>flow.progress))flow.seek(part.from+.001);
        flow.seek(1);
      }
    }
    update();
  };
  motion.addEventListener("change",handleMotion);

  function light(id,label){
    clearTimeout(stageTimer);
    clearInterval(flashTimer);
    activeTissue?.classList.remove("body-tissue-lit");
    activeTissue=organs.querySelector('[data-tissue="'+(id==="gut"?"intestine":id)+'"]');
    activeTissue?.classList.add("body-tissue-lit");
    stageTag.hidden=false;
    stageTag.textContent=motion.matches?label:"";
    if(!motion.matches){
      let index=0;
      flashTimer=setInterval(()=>{
        stageTag.textContent=label.slice(0,++index);
        if(index>=label.length)clearInterval(flashTimer);
      },300/label.length);
    }
    stageTimer=setTimeout(()=>activeTissue?.classList.remove("body-tissue-lit"),motion.matches?2000:1000);
  }

  function resetRoutes(){
    rails.replaceChildren();
    for(const route of run)route.particle.remove();
    run=[];
    arrivalOrder=0;
  }
  function split(entries){
    resetRoutes();
    const tract=svg.querySelector("#food-tract");
    const key=tractStages.find(item=>item.id==="intestine");
    const point=tract.getPointAtLength(tract.getTotalLength()*(key.from+key.to)/2);
    from=[point.x,point.y];
    routeStart=performance.now();
    run=entries.map((data,index)=>{
      const name=systems.find(item=>item.id===data.target).name;
      const route={...data,bend:(index%2?1:-1)*(24+index*4),delay:index*290,duration:2050+index*95,static:motion.matches,arrived:false};
      route.path=shape("path",{});
      route.particle=stageButton("",()=>onCapture(route),"body-unit");
      route.particle.dataset.target=route.target;
      route.particle.addEventListener("pointerdown",event=>{
        if(event.button!==0)return;
        route.pressedAt=route.progress;
        route.particle.setPointerCapture(event.pointerId);
      });
      route.particle.addEventListener("lostpointercapture",()=>{route.pressedAt=null;});
      route.particle.setAttribute("aria-label","截获"+route.label+"，查看"+name);
      route.particle.title=route.particle.getAttribute("aria-label");
      route.particle.hidden=true;
      rails.append(route.path);
      frame.append(route.particle);
      onRegister(route);
      return route;
    });
    update();
  }
  function play(journey){
    flow.pause();
    resetRoutes();
    hasSplit=false;
    foodLayer.style.visibility="visible";
    flow.setJourney(journey);
    flow.seek(0);
    if(motion.matches){
      for(const part of tractStages.slice(1))flow.seek(part.from+.001);
      flow.seek(1);
    }else flow.play();
    update();
  }
  update();
  return {frame,viewport,mouth,spots,light,play,split,
    reduced:()=>motion.matches,
    clear(){flow.pause();foodLayer.style.visibility="hidden";resetRoutes();},
    destroy(){flow.destroy();cancelAnimationFrame(raf);clearTimeout(stageTimer);clearInterval(flashTimer);motion.removeEventListener("change",handleMotion);}
  };
}
