import {BASKET, iconFor} from "./food-images.mjs";
import {queuePrepFrame, cancelPrepFrame} from "./prep-motion.mjs";
import {el} from "./ui.mjs";

export function makeFridgeBasket({pantry,collect,burst,onLand}) {
  const art=el("img","fridge-basket-image");
  art.src=BASKET;
  art.alt="菜篮";
  art.draggable=false;
  const badge=el("span","fridge-basket-count");
  badge.setAttribute("aria-live","polite");
  const hud=el("aside","fridge-basket-hud",art,badge);
  hud.setAttribute("aria-label","已收集食材");
  const layer=el("div","fridge-flight-layer");
  layer.setAttribute("aria-hidden","true");

  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const pending=new Map();
  const tracks=new Map();
  let after=null;

  function count() {
    badge.textContent=String(pantry().length);
  }

  function track(node,frames,duration,done,easing="linear") {
    tracks.get(node)?.animation.cancel();
    const animation=node.animate(frames,{duration,easing,fill:"both"});
    animation.pause();
    animation.currentTime=0;
    tracks.set(node,{animation,duration,start:performance.now(),done});
    queuePrepFrame(tick);
  }

  function tick(now) {
    for(const [node,motion] of [...tracks]){
      if(tracks.get(node)!==motion)continue;
      motion.animation.currentTime=reduced.matches && pendingHasNode(node) ? motion.duration : Math.max(0,Math.min(motion.duration,now-motion.start));
      if(motion.animation.currentTime>=motion.duration){
        tracks.delete(node);
        motion.animation.cancel();
        motion.done?.();
      }
    }
    if(tracks.size)queuePrepFrame(tick);
  }

  function pendingHasNode(node) {
    return [...pending.values()].includes(node);
  }

  function land(id,ghost,destination) {
    ghost?.remove();
    pending.delete(id);
    if(collect(id)){
      count();
      onLand(id);
      if(reduced.matches)track(badge,[{opacity:.45},{opacity:1}],120);
      else {
        track(art,[{transform:"scale(1)"},{transform:"scale(1.06)",offset:.28},{transform:"scale(.988)",offset:.72},{transform:"scale(1)"}],260);
        track(badge,[{transform:"translateY(0)"},{transform:"translateY(-7px)",offset:.34},{transform:"translateY(0)"}],260);
        burst(destination[0],destination[1],.85,hud,{count:10+Math.floor(Math.random()*5),warm:true,ring:false});
      }
    }
    if(!pending.size && after){const next=after;after=null;next();}
  }

  function fly(id,origin) {
    if(pantry().includes(id) || pending.has(id)){
      if(!reduced.matches)track(art,[{transform:"translateX(0)"},{transform:"translateX(-4px)"},{transform:"translateX(4px)"},{transform:"translateX(0)"}],200);
      return;
    }
    const basket=art.getBoundingClientRect();
    const destination=[basket.left+basket.width*.58,basket.top+basket.height*.54];
    if(reduced.matches){land(id,null,destination);return;}
    const start=origin.getBoundingClientRect();
    const ghost=iconFor(id);
    ghost.className="fridge-flight";
    ghost.style.width=start.width+"px";
    ghost.style.height=start.height+"px";
    layer.append(ghost);
    pending.set(id,ghost);
    const x=start.left+start.width/2;
    const y=start.top+start.height/2;
    const angle=(Math.random()-.5)*16;
    const frames=Array.from({length:25},(_,index) => {
      const t=index/24;
      const dx=x+(destination[0]-x)*t;
      const dy=y+(destination[1]-y)*t-90*Math.sin(Math.PI*t);
      return {transform:"translate3d("+dx+"px,"+dy+"px,0) translate(-50%,-50%) scale("+(1-.58*t)+") rotate("+angle*t+"deg)"};
    });
    track(ghost,frames,760,() => land(id,ghost,destination),"cubic-bezier(.22,.61,.36,1)");
    const stars=matchMedia("(max-width:700px)").matches?1:2;
    for(let i=1;i<=stars;i++){
      const spark=el("i","paper-flight-spark");
      spark.style.inset="0 auto auto 0";
      layer.append(spark);
      const trail=frames.map((frame,index)=>({
        transform:frames[Math.max(0,index-i*2)].transform+" translateY("+(i*5)+"px)",
        opacity:index<3 || index>21?0:.68/i,
      }));
      track(spark,trail,760,()=>spark.remove(),"cubic-bezier(.22,.61,.36,1)");
    }
  }

  count();
  return {
    hud, layer, fly,
    whenSettled(action) {if(pending.size)after=action;else action();},
    close() {
      cancelPrepFrame(tick);
      after=null;
      for(const {animation} of tracks.values())animation.cancel();
      for(const ghost of pending.values())ghost.remove();
      for(const spark of layer.querySelectorAll(".paper-flight-spark"))spark.remove();
      tracks.clear();
      pending.clear();
    },
  };
}

