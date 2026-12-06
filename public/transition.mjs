const reduce="(prefers-reduced-motion: reduce)";
const back="cubic-bezier(.18,.86,.32,1.23)";
const push="cubic-bezier(.2,.7,.2,1)";
const greeting="欢迎回来，厨房醒啦！";
const guideEnd=1250, normalEnd=2650, maximumMotion=2800, kitchenTimeout=2000;

// The paths follow the silhouettes of the two existing title illustrations.
const artwork={
  landscape:{
    pot:[49.5,77],clock:[95.7,29.5],title:"25,15 70,15 70,45 25,45",button:"35,46 61,46 61,62 35,62",
    lid:"42.5,79 43.2,77.5 45.2,77.3 46.2,75.5 48.3,74.5 47.8,73.3 48.6,71.7 50.7,71.7 51.2,73.7 53.9,75 55.6,77.2 56.5,78.8 56.2,80.5 43.4,81",
    detective:"22.2,72 23.5,69 25.1,68 27.2,68.2 29,64.8 31.6,63 35.6,63.4 38.2,65.8 40,70.9 41.3,69.6 42.5,70.7 42.7,73.6 41.2,76.7 40.8,81.5 39.7,86.5 37.9,89.9 38.5,93.6 36,94.8 34,93.4 33.1,91.4 31.2,91.6 30.1,94.6 28.4,94.5 28.2,91.1 26.7,87.2 25.6,84 24.1,83 24.3,79.1 22.9,76.8",
    lookshan:"56.9,66 57.8,63.1 60.7,63.4 63.7,58.1 65.1,58.6 66.8,63.2 70,63 71.2,64.8 70.4,70.4 69.5,74 69.9,79.2 71.5,83.7 74.1,84 76.6,88.6 75.2,91.6 72.7,93.9 68,93.7 66.9,92.8 65.2,94 62.3,93.8 62,92.8 59.9,93.4 58.8,92.6 59.4,89.5 59.1,85.3 58.8,80 57.7,78.4 59.1,75.6 57.5,72.2",
    tail:"67.5,87 70,84.4 73.4,83.8 76.6,88.6 75.2,91.6 72.7,93.9 67.5,93.8",
    lens:"22.3,70 24.8,68 27.3,68.2 28.9,71.3 28.3,76.2 27.8,79.2 28.3,82.6 27.4,84 26.4,82.6 25.4,79.4 23.3,77.7 22,74.1"
  },
  portrait:{
    pot:[50,85],clock:[89,13.2],title:"3,26 97,26 97,47 3,47",button:"23.7,51.4 76.4,51.4 76.4,61.2 23.7,61.2",
    lid:"40.4,86.2 40.7,85.3 43.7,84.8 46.2,84.2 47.9,84 47,83.7 48,82.9 51.5,82.9 52.3,83.9 56,84.4 58.7,85.2 59.4,86.4 56,87.3 44,87.3",
    detective:"10.9,80 12.1,78.6 15.8,77.9 18.8,78 21.9,76.2 25.7,75.4 31.6,75.3 35.2,76 38.4,77.6 40.3,80.1 42.4,79.1 44,79.5 44,81 42,83.5 41.4,86.5 37.7,90 36.2,90.3 37,91.4 36,92.2 32,92.2 30.9,91.5 26.8,91.4 26.2,92.2 21,92.2 20.3,91.5 21.2,90 18.4,88.4 16.7,86.3 15.1,86.8 14.2,85.4 14.8,84.1 11.6,83 10.7,81.7",
    lookshan:"56.7,77.2 57.7,75.5 63.6,75.4 66.5,73.6 68.9,72.8 71.2,73 73.3,75.5 77.4,75.3 79.8,75.4 79.5,78.2 77.7,80.7 78.4,83.6 79.6,86.4 82.4,86.5 85.1,87.1 86.7,88.6 85,90.4 82.3,91.4 77.8,91.9 73.1,91.7 70.2,91.9 66.8,91.5 65.9,90.8 64,91.7 61.7,91.7 60.5,91.3 61.5,89.9 60.8,87.3 59.1,84.5 59.8,82.2 58.4,80.4",
    tail:"76,88 79.7,86.4 82.4,86.5 85.1,87.1 86.7,88.6 85,90.4 82.3,91.4 77.8,91.9 75.7,91.8",
    lens:"10.9,80 12.1,78.6 15.8,77.9 19.1,77.9 22.3,78.9 23.2,81 21.3,82.8 20,83.5 20.3,85.2 19.1,86 17.7,85.4 16.3,83.8 13.1,83.4 11.6,83 10.7,81.7"
  }
};
const waitFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));

function sprite(shape){
  const points=shape.split(" ").map(point=>point.split(",").map(Number));
  const left=Math.min(...points.map(([x])=>x)), top=Math.min(...points.map(([,y])=>y));
  const width=Math.max(...points.map(([x])=>x))-left, height=Math.max(...points.map(([,y])=>y))-top;
  const local=points.map(([x,y])=>[(x-left)/width*100,(y-top)/height*100]);
  return {left,top,width,height,local};
}

function placeSprite(node,part,parent={left:0,top:0,width:100,height:100}){
  const {left,top,width,height,local}=part;
  const polygon=local.map(([x,y])=>x+"% "+y+"%").join(",");
  Object.assign(node.style,{
    left:(left-parent.left)/parent.width*100+"%",
    top:(top-parent.top)/parent.height*100+"%",
    width:width/parent.width*100+"%",
    height:height/parent.height*100+"%",
    clipPath:"polygon("+polygon+")",
  });
  node.style.setProperty("--cut-size",10000/width+"% "+10000/height+"%");
  node.style.setProperty("--cut-position",left/(100-width)*100+"% "+top/(100-height)*100+"%");
}

function spriteMask(child,parent){
  const points=child.local.map(([x,y])=>[(child.left+child.width*x/100-parent.left)/parent.width*100,
    (child.top+child.height*y/100-parent.top)/parent.height*100].join(",")).join(" ");
  return maskFor([points]);
}

function maskFor(shapes){
  const holes=shapes.map(points=>'<polygon points="'+points+'" fill="black"/>').join("");
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><mask id="art"><rect width="100" height="100" fill="white"/>'+holes+'</mask></defs><rect width="100" height="100" fill="white" mask="url(#art)"/></svg>';
  return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
}

export function createTransition({onReveal,onDone}){
  const screen=document.querySelector("#title-screen");
  const scene=screen.querySelector("#title-scene");
  const picture=scene.querySelector("picture");
  const image=picture.querySelector("img");
  const button=scene.querySelector("#start-game");
  const world=document.querySelector("#world");
  const compact=matchMedia("(max-aspect-ratio:1/1)");
  const motion=matchMedia(reduce);
  const anims=new Set();
  let running=false;
  let sceneClock;

  function play(node,frames,duration,easing="linear",delay=0){
    const track=node.animate(frames,{duration,easing,delay,fill:"forwards"});
    if(sceneClock!==null)track.startTime=sceneClock;
    anims.add(track);
    return track.finished.catch(()=>{});
  }

  // Renderer.draw is the only startup path that resizes the backing store.
  // A sentinel rules out the canvas's built-in nonzero size; a RAF after the
  // resize allows the renderer's synchronous draw to have actually completed.
  function watchFrame(){
    const targetSize=()=>[Math.round(world.clientWidth*Math.min(devicePixelRatio||1,2)),
      Math.round(world.clientHeight*Math.min(devicePixelRatio||1,2))];
    world.width=1;
    world.height=1;
    let frame=0;
    let resolveReady;
    const ready=new Promise(resolve=>{resolveReady=resolve;});
    const observer=new MutationObserver(()=>{
      const [width,height]=targetSize();
      if(width<2 || height<2 || world.width!==width || world.height!==height)return;
      observer.disconnect();
      frame=requestAnimationFrame(()=>resolveReady(true));
    });
    observer.observe(world,{attributes:true,attributeFilter:["width","height"]});
    return {
      ready,
      cancel(){observer.disconnect();cancelAnimationFrame(frame);}
    };
  }

  async function initialize(){
    const deadline=performance.now()+kitchenTimeout;
    let timer;
    const watcher=watchFrame();
    const expired=new Promise(resolve=>{
      timer=setTimeout(()=>resolve(false),Math.max(0,deadline-performance.now()));
    });
    try {
      const painted=Promise.resolve().then(onReveal).then(started=>started?watcher.ready:false);
      return await Promise.race([painted,expired]) && performance.now()<deadline;
    } catch(error) {
      console.warn("Kitchen startup interrupted",error);
      return false;
    } finally {
      clearTimeout(timer);
      watcher.cancel();
    }
  }

  async function run(){
    if(running)return;
    running=true;
    button.disabled=true;
    screen.setAttribute("aria-busy","true");
    if(motion.matches){
      const ready=await initialize();
      onDone({ready});
      return;
    }
    screen.classList.add("is-starting");
    screen.insertAdjacentHTML("beforeend",`<div id="fq-transition" aria-hidden="true">
      <div class="fq-transition-art">
        <div class="fq-title-cut"></div><div class="fq-button-cut"></div><div class="fq-lid"></div>
        <div class="fq-actor fq-detective"><i class="fq-lens"></i></div>
        <div class="fq-actor fq-lookshan"><i class="fq-tail"></i></div>
        <i class="fq-minute"></i>
      </div>
      <div class="fq-steam-cover"></div>
      <div class="fq-glimpse">
        <div class="fq-glimpse-light"></div>
        <div class="fq-glimpse-room"><i class="fq-glimpse-window"></i><i class="fq-glimpse-cabinet"></i></div>
        <div class="fq-glimpse-bubbles"><i></i><i></i><i></i></div>
      </div>
      <div class="fq-steam fq-steam-1"></div><div class="fq-steam fq-steam-2"></div><div class="fq-steam fq-steam-3"></div>
      <div class="fq-bubble">${greeting}</div>
    </div>`);
    const layer=screen.querySelector("#fq-transition");
    const stage=layer.querySelector(".fq-transition-art");
    const select=cls=>layer.querySelector("."+cls);
    const title=select("fq-title-cut"),pressed=select("fq-button-cut"),lid=select("fq-lid"),detective=select("fq-detective"),look=select("fq-lookshan");
    const tail=select("fq-tail"),lens=select("fq-lens"),clock=select("fq-minute"),cover=select("fq-steam-cover");
    const glimpse=select("fq-glimpse"),bubble=select("fq-bubble");
    const puffs=[...layer.querySelectorAll(".fq-steam")];
    const parts={title,button:pressed,lid,detective,lookshan:look,lens,tail};
    let startup,ready=false;
    const began=performance.now();
    sceneClock=document.timeline.currentTime;
    function layout(){
      const pose=compact.matches?artwork.portrait:artwork.landscape;
      const [potX,potY]=pose.pot;
      const width=scene.offsetWidth,height=scene.offsetHeight;
      stage.style.setProperty("--pivot",potX+"% "+potY+"%");
      scene.style.setProperty("--pivot",potX+"% "+potY+"%");
      layer.style.setProperty("--steam-x",((screen.clientWidth-width)/2+width*potX/100)+"px");
      layer.style.setProperty("--steam-y",((screen.clientHeight-height)/2+height*potY/100)+"px");
      clock.style.left=pose.clock[0]+"%";
      clock.style.top=pose.clock[1]+"%";
      const sprites=Object.fromEntries(Object.keys(parts).map(name=>[name,sprite(pose[name])]));
      for(const [name,node] of Object.entries(parts)){
        placeSprite(node,sprites[name],name==="lens"?sprites.detective:name==="tail"?sprites.lookshan:undefined);
      }
      for(const [actor,part] of [[detective,sprites.detective],[look,sprites.lookshan]]){
        const towardPot=potX-part.left-part.width/2;
        actor.style.setProperty("--fq-step-x",towardPot/part.width*74+"%");
      }
      detective.style.setProperty("--part-mask",spriteMask(sprites.lens,sprites.detective));
      look.style.setProperty("--part-mask",spriteMask(sprites.tail,sprites.lookshan));
      const artSource=compact.matches?picture.querySelector("source").srcset:image.src;
      layer.style.setProperty("--art",'url("'+artSource+'")');
      picture.style.maskImage=maskFor([pose.title,pose.button,pose.lid,pose.detective,pose.lookshan]);
    }
    function reduceNow(){
      if(motion.matches)for(const animation of anims)if(animation.playState==="running")animation.finish();
    }
    try {
      layout();
      addEventListener("resize",layout);
      motion.addEventListener("change",reduceNow);
      const steamAt=420;
      const tailWag=[{transform:"rotate(0)"},{transform:"rotate(8deg)"},{transform:"rotate(-8deg)"},{transform:"rotate(8deg)"},{transform:"rotate(0)"}];
      play(title,[{transform:"scale(1)"},{transform:"scale(1.04)",offset:.43},{transform:"scale(1)"}],steamAt,back);
      play(pressed,[{transform:"translateY(0)"},{transform:"translateY(3px)",offset:90/260},{transform:"translateY(0)"}],260,back);
      play(tail,tailWag,steamAt);
      play(lens,[{transform:"rotate(0)"},{transform:"rotate(-10deg)"},{transform:"rotate(8deg)"},{transform:"rotate(0)"}],steamAt);
      play(clock,[{transform:"rotate(60deg)"},{transform:"rotate(68deg)",offset:.64},{transform:"rotate(65deg)",offset:.83},{transform:"rotate(66deg)"}],600,push);
      play(detective,[{transform:"none"},{transform:"translateY(-18px) scaleY(1.08)",offset:.45},
        {transform:"scaleY(.94)",offset:.8},{transform:"none"}],steamAt,back);
      const zoom=[{transform:"scale(1)"},{transform:"scale(1.14)"}];
      for(const node of [scene,stage])play(node,zoom,guideEnd-steamAt,push,steamAt);
      for(const node of [title,pressed])play(node,[{opacity:1},{opacity:0}],280,"ease-out",steamAt);
      play(lid,[{transform:"none"},{transform:"translateY(-14px) rotate(-9deg)",offset:.55},
        {transform:"translateY(-11px) rotate(-7deg)",offset:.78},{transform:"translateY(-12px) rotate(-8deg)"}],320,push,steamAt);
      for(const [index,actor] of [detective,look].entries()){
        play(actor,[{transform:"none",opacity:1},{transform:"translateX("+(index?-6:6)+"px) rotate("+(index?-4:5)+"deg)",opacity:1,offset:.22},
          {transform:"translate(calc(var(--fq-step-x) * .45),-7px) scale(.96)",opacity:1,offset:.45},
          {transform:"translate(calc(var(--fq-step-x) * .7),-1px) scale(.9)",opacity:.84,offset:.62},
          {transform:"translate(var(--fq-step-x),-8px) scale(.8)",opacity:0}],640,push,steamAt+index*55);
      }
      const drift="translate(-50%,-50%) translate(var(--steam-dx),var(--steam-dy))";
      play(puffs[0],[{transform:"translate(-50%,-50%) scale(.18)",opacity:0},
        {transform:"translate(-50%,-58%) scale(.3)",opacity:.25}],120,"ease-out",300);
      puffs.forEach((puff,index)=>{
        const delay=steamAt+index*160;
        play(puff,[{transform:"translate(-50%,-55%) scale(.3)",opacity:index?0:.25},
          {transform:drift+" scale(1.6)",opacity:.6,offset:.46},
          {transform:drift+" scale(3.2)",opacity:index===0 ? .46 : .34}],guideEnd-delay,"ease-out",delay);
      });
      const preview=play(glimpse,[{opacity:0},{opacity:1}],550,"ease-out",700);
      await play(cover,[{opacity:0},{opacity:.3,offset:.42},{opacity:1}],680,"ease-in-out",steamAt);
      // Give the opaque cover a paint before synchronous WebGL setup.
      await waitFrame();
      await waitFrame();
      const initAt=performance.now();
      startup=initialize();
      const settled=startup.then(result=>({result,at:performance.now()}));
      const guideFinished=preview.then(()=>{
        if(motion.matches)return;
        layer.classList.add("fq-steam-hold");
        puffs.forEach(puff=>puff.getAnimations().filter(animation=>anims.has(animation)).forEach(animation=>animation.cancel()));
      });
      const [{result,at}]=await Promise.all([settled,guideFinished]);
      ready=result;
      if(!ready || motion.matches)return;

      screen.classList.add("fq-title-reveal");
      const mist=puffs.map(puff=>{
        const style=getComputedStyle(puff);
        return {transform:style.transform,opacity:Number(style.opacity)};
      });
      layer.classList.remove("fq-steam-hold");
      layer.classList.add("fq-revealing");
      const waiting=Math.max(0,at-Math.max(initAt,began+guideEnd));
      // Leave two frames of headroom for handing focus back on busy devices.
      const remaining=maximumMotion-(performance.now()-began-waiting)-48;
      const revealMs=Math.min(normalEnd-guideEnd,Math.max(0,remaining));
      sceneClock=document.timeline.currentTime;
      const beat=ms=>ms*revealMs/(normalEnd-guideEnd);
      play(world,[{transform:"scale(1.05)"},{transform:"none"}],beat(650),push);
      play(cover,[{opacity:1},{opacity:0}],beat(650),"ease-in");
      play(glimpse,[{opacity:1},{opacity:0}],beat(650),"ease-in");
      puffs.forEach((puff,index)=>play(puff,[mist[index],{transform:drift+" rotate("+(index%2?-12:9)+"deg) scale(5.1)",opacity:0}],beat(650),"ease-in"));
      for(const [index,actor] of [detective,look].entries()){
        const delay=index*80;
        play(actor,[{transform:"translate(calc(var(--fq-step-x) * .55),45px) scale(.82)",opacity:0},
          {transform:"translate(calc(var(--fq-step-x) * .3),18px) scale(.94)",opacity:1,offset:.42},
          {transform:"translateY(3px) scale(1.03,.96)",opacity:1,offset:.83},
          {transform:"none",opacity:1}],beat(480),back,beat(delay));
        play(actor,[{transform:"none"},{transform:"rotate("+(index?7:-7)+"deg) scale(.96,1.03)",offset:.42},
          {transform:"translate(calc(var(--fq-step-x) * .08),-4px) scale(.98)"}],beat(300),push,beat(delay+480));
      }
      play(lens,[{transform:"none"},{transform:"translateY(-5px) rotate(-14deg)",offset:.46},{transform:"none"}],beat(300),back,beat(480));
      play(tail,tailWag,beat(300),"ease-in-out",beat(560));
      await play(bubble,[{transform:"translateX(-50%) scale(.8)",opacity:0},
        {transform:"translateX(-50%) scale(1.04)",opacity:1,offset:.26},
        {transform:"translateX(-50%) scale(1)",opacity:1,offset:.38},
        {transform:"translateX(-50%) scale(1)",opacity:1}],beat(620),"ease-out",beat(780));
    } catch (error) {
      console.warn("Title transition interrupted",error);
    } finally {
      // Preserve the warm cover while recovering from an animation error.
      if(!startup){cover.style.opacity="1";startup=initialize();}
      ready=await startup;
      for(const animation of anims)animation.cancel();
      motion.removeEventListener("change",reduceNow);
      removeEventListener("resize",layout);
      picture.style.removeProperty("mask-image");
      scene.style.removeProperty("--pivot");
      layer.remove();
      screen.classList.remove("is-starting","fq-title-reveal");
      onDone({ready,greeting:ready?greeting:undefined});
    }
  }
  return {run};
}
