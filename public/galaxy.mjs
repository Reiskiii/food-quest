import {concepts} from "./knowledge.mjs";
import {createGalaxySky} from "./galaxy-sky.mjs";
import {el,button} from "./ui.mjs";

export const galaxyBranches = [
  {id:"egg", color:"#F5D9A6", topics:[
    ["protein","amino","stomach","intestine"],
    ["raw","weight","safety","nutrition"],
    ["cooking","weight","nutrition","experiment"],
  ]},
  {id:"rice", color:"#a9c6ed", topics:[
    ["starch","mouth","intestine","glucose"],
    ["fiber","colon","gutMicrobes","experiment"],
    ["brownRice","fiber","weight","experiment"],
  ]},
  {id:"experiment", color:"#e6b5cb", topics:[
    ["weight","raw","cooking","nutrition"],
    ["replacement","rice","brownRice","fiber"],
    ["nutrition","protein","starch","fiber"],
  ]},
  {id:"gut", color:"#abd6be", topics:[
    ["intestine","amino","pancreas","colon"],
    ["glucose","starch","liver","heart"],
    ["liver","heart","muscle","glucose"],
  ]},
];

const origin = {id:"meal", color:"#faf5eb", x:0, y:0, children:[]};
const firstPositions=[[150,-136],[169,129],[-163,135],[-159,-132]];
const topicPositions=[
  [[220,-195],[285,-138],[263,-74]],
  [[282,62],[309,129],[257,193]],
  [[-242,188],[-310,133],[-282,66]],
  [[-285,-73],[-307,-141],[-239,-209]],
];

function point(id,color,x,y,children=[]) {return {id,color,x,y,children};}

galaxyBranches.forEach(({id,color,topics},i) => {
  const children=topics.map(([topic,...leaves],j) => {
    const [x,y]=topicPositions[i][j];
    const outward=Math.sign(x);
    const leafX=x+outward*(180+j*180);
    return point(topic,color,x,y,leaves.map((leaf,k) =>
      point(leaf,color,leafX,y+(k-1)*105)
    ));
  });
  origin.children.push(point(id,color,...firstPositions[i],children));
});

export function createGalaxyMap(onSelect, options={}) {
  const frame = el("div","galaxy-map");
  frame.setAttribute("role","group");
  frame.setAttribute("aria-label","知识星图，可拖动画布和滚轮缩放");
  const canvas = el("canvas","galaxy-lines");
  canvas.setAttribute("aria-hidden","true");
  frame.append(canvas);
  const ctx = canvas.getContext("2d");
  const paintSky=createGalaxySky(frame);
  const tilt={x:0,y:0,tx:0,ty:0};
  const started=performance.now();
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const active = new Map();
  const camera = {x:0,y:0,zoom:1};
  let cameraMove, drag, hovered, focused, selected, animation=0, running=false;
  const center=()=>width<=680 ? {x:width*.48,y:height*.36} : {x:width*.36,y:height*.51};
  let width=0, height=0, pixelRatio=1, baseScale=1;

  function show(node,parent,level) {
    const existing = active.get(node);
    if (existing) {
      existing.exit=false;
      return existing;
    }
    const control = button("",() => toggle(entry),"galaxy-node");
    control.setAttribute("aria-label",concepts[node.id].title);
    control.append(el("span","galaxy-star"),el("span","galaxy-label",concepts[node.id].title));
    control.style.setProperty("--node-color",node.color);
    control.dataset.level=level;
    control.style.setProperty("--breath-period",(3.2+(active.size*.71)%1.75)+"s");
    control.style.setProperty("--breath-delay",-(active.size*.83)%4+"s");
    control.classList.toggle("label-left",node.x<0);
    control.dataset.concept=node.id;
    if (node.children.length) control.setAttribute("aria-expanded","false");
    const entry = {node,parent,level,control,phase:active.size*.91,progress:parent?0:1,expanded:false,exit:false};
    control.addEventListener("pointerenter",() => {hovered=entry;});
    control.addEventListener("pointerleave",() => {if (hovered===entry) hovered=null;});
    control.addEventListener("focus",() => {
      focused=entry;
      if(control.matches(":focus-visible") && (entry.x<32 || entry.x>width-32 || entry.y<30 || entry.y>height-65))reveal(entry,false);
    });
    control.addEventListener("blur",() => {if (focused===entry) focused=null;});
    active.set(node,entry);
    frame.append(control);
    return entry;
  }

  function expand(entry) {
    entry.expanded=true;
    entry.control.setAttribute("aria-expanded","true");
    for (const node of entry.node.children) {
      const child=show(node,entry,entry.level+1);
      child.control.tabIndex=0;
      child.control.removeAttribute("aria-hidden");
    }
  }

  function collapse(entry) {
    entry.expanded=false;
    entry.control.setAttribute("aria-expanded","false");
    for (const child of entry.node.children.map(node => active.get(node)).filter(Boolean)) {
      if (child.expanded) collapse(child);
      child.exit=true;
      child.control.tabIndex=-1;
      child.control.setAttribute("aria-hidden","true");
    }
  }

  function choose(entry) {
    selected?.control.removeAttribute("aria-current");
    selected=entry;
    selected.control.setAttribute("aria-current","true");
    onSelect(entry.node.id,{color:entry.node.color});
    reveal(entry,entry.expanded);
    requestDraw();
  }

  function toggle(entry) {
    if(entry.exit)return;
    if(entry.expanded)collapse(entry);
    else if(entry.node.children.length)expand(entry);
    choose(entry);
  }

  function reveal(entry,includeChildren=false) {
    if(!width||!height)return;
    const family = includeChildren ? [entry.node,...entry.node.children] : [entry.node];
    const mobile=width<=680;
    const safeRight=mobile?width-28:Math.min(width-32,width-(options.hudWidth??388)-44);
    const safeBottom=mobile?height*.69:height-34;
    const spanX=Math.max(125,...family.map(n=>Math.abs(n.x-entry.node.x)*2+120));
    const spanY=Math.max(100,...family.map(n=>Math.abs(n.y-entry.node.y)*2+75));
    const zoom=clamp(Math.min(camera.zoom,(safeRight-18)/spanX/baseScale,(safeBottom-24)/spanY/baseScale),.32,3);
    const scale=zoom*baseScale;
    const to={x:-entry.node.x*scale,y:-entry.node.y*scale,zoom};
    if(motion.matches)Object.assign(camera,to);
    else cameraMove={from:{...camera},to,start:performance.now()};
    requestDraw();
  }

  function pathTo(node,id) {
    if(node.id===id)return [node];
    for(const child of node.children){
      const path=pathTo(child,id);
      if(path)return [node,...path];
    }
    return null;
  }

  function focus(id) {
    const live=[...active.values()].find(entry=>entry.node.id===id&&!entry.exit);
    if(live){choose(live);return true;}
    const path=pathTo(origin,id);
    if(!path)return false;
    for(const parent of path.slice(0,-1)){
      const entry=active.get(parent);
      if(!entry.expanded)expand(entry);
    }
    choose(active.get(path.at(-1)));
    return true;
  }

  function reset() {
    cameraMove=null;
    Object.assign(camera,{x:0,y:0,zoom:1});
    Object.assign(tilt,{x:0,y:0,tx:0,ty:0});
    choose(active.get(origin));
    cameraMove=null;
    Object.assign(camera,{x:0,y:0,zoom:1});
  }

  function clamp(value,min,max) {
    return Math.max(min,Math.min(max,value));
  }

  frame.addEventListener("wheel",event => {
    event.preventDefault();
    cameraMove=null;
    const rect=frame.getBoundingClientRect();
    const anchor=center();
    const x=event.clientX-rect.left-anchor.x, y=event.clientY-rect.top-anchor.y;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
    const zoom = clamp(camera.zoom*Math.exp(-event.deltaY*unit*.0014),.32,3);
    const ratio=zoom/camera.zoom;
    camera.x=x-(x-camera.x)*ratio;
    camera.y=y-(y-camera.y)*ratio;
    camera.zoom=zoom;
  },{passive:false});

  frame.addEventListener("pointerdown",event => {
    if (drag || event.button!==0 || event.target.closest("button")) return;
    cameraMove=null;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    frame.setPointerCapture(event.pointerId);
    frame.classList.add("is-dragging");
  });
  frame.addEventListener("pointermove",event => {
    if(event.pointerType==="mouse"){
      const rect=frame.getBoundingClientRect();
      tilt.tx=clamp(((event.clientX-rect.left)/width-.5)*2,-1,1);
      tilt.ty=clamp(((event.clientY-rect.top)/height-.5)*2,-1,1);
    }
    if (drag?.id!==event.pointerId) return;
    camera.x+=event.clientX-drag.x;
    camera.y+=event.clientY-drag.y;
    drag.x=event.clientX;
    drag.y=event.clientY;
  });
  for (const type of ["pointerup","pointercancel","lostpointercapture"]) {
    frame.addEventListener(type,event => {
      if (drag?.id!==event.pointerId) return;
      drag=null;
      frame.classList.remove("is-dragging");
    });
  }

  frame.addEventListener("pointerleave",()=>{tilt.tx=tilt.ty=0;});

  function drawEdge(entry,highlight,scale,time) {
    const parent=entry.parent;
    const pull=Math.min(42*scale,Math.hypot(entry.x-parent.x,entry.y-parent.y)*.15);
    const angle=Math.atan2(entry.y-parent.y,entry.x-parent.x)+Math.PI/2;
    const dx=Math.cos(angle)*pull, dy=Math.sin(angle)*pull;
    const nearby=highlight===entry || highlight===parent;
    ctx.globalAlpha=entry.progress*(nearby ? .93 : highlight ? .23 : .59);
    ctx.strokeStyle=entry.node.color;
    ctx.lineWidth=nearby?1.3:.72;
    ctx.beginPath();
    ctx.moveTo(parent.x,parent.y);
    const x1=parent.x+(entry.x-parent.x)*.30+dx,y1=parent.y+(entry.y-parent.y)*.30+dy;
    const x2=parent.x+(entry.x-parent.x)*.72+dx,y2=parent.y+(entry.y-parent.y)*.72+dy;
    ctx.bezierCurveTo(x1,y1,x2,y2,entry.x,entry.y);
    ctx.stroke();
    if(time>0 && entry.progress>.3){
      const t=(time*(.13+(entry.phase%2)*.025)+entry.phase*.63)%1,u=1-t;
      const px=u**3*parent.x+3*u*u*t*x1+3*u*t*t*x2+t**3*entry.x;
      const py=u**3*parent.y+3*u*u*t*y1+3*u*t*t*y2+t**3*entry.y;
      ctx.fillStyle=entry.node.color;
      ctx.beginPath();ctx.arc(px,py,nearby?2.3:1.5,0,Math.PI*2);ctx.fill();
    }
  }

  const ease = progress => 1-Math.pow(1-progress,3);
  let lastTime=performance.now();
  function draw(now) {
    animation=0;
    if (!running || !frame.isConnected) return;
    const w=frame.clientWidth, h=frame.clientHeight;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    if (w!==width || h!==height || dpr!==pixelRatio) {
      width=w;
      height=h;
      pixelRatio=dpr;
      canvas.width=Math.round(w*dpr);
      canvas.height=Math.round(h*dpr);
      baseScale=Math.min(1.08,w/575,h/(w<=680?620:510));
    }
    const delta=Math.min(now-lastTime,48);
    lastTime=now;
    if (cameraMove) {
      const progress=motion.matches?1:clamp((now-cameraMove.start)/340,0,1);
      for (const key of ["x","y","zoom"]) {
        camera[key]=cameraMove.from[key]+(cameraMove.to[key]-cameraMove.from[key])*ease(progress);
      }
      if (progress===1) cameraMove=null;
    }

    const scale=baseScale*camera.zoom;
    const anchor=center();
    const centerX=anchor.x+camera.x, centerY=anchor.y+camera.y;
    tilt.x=motion.matches?0:tilt.x+(tilt.tx-tilt.x)*.065;
    tilt.y=motion.matches?0:tilt.y+(tilt.ty-tilt.y)*.065;
    const time=motion.matches?0:(now-started)/1000;
    if(width&&height)paintSky(width,height,Math.min(pixelRatio,1.3),time,tilt);
    const highlight=(hovered && !hovered.exit && hovered) || (focused && !focused.exit && focused.control.matches(":focus-visible") && focused);
    if (ctx) {
      ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
      ctx.clearRect(0,0,width,height);
    }

    for (const entry of active.values()) {
      const {node,parent,control,exit,phase}=entry;
      entry.progress=motion.matches ? Number(!exit) : clamp(entry.progress+(exit?-1:1)*delta/420,0,1);
      if (exit && entry.progress===0) {
        control.remove();
        active.delete(node);
        continue;
      }
      const floatX=motion.matches?0:Math.cos(now/1740+phase)*2.5;
      const floatY=motion.matches?0:Math.sin(now/1560+phase)*4.5;
      const targetX=centerX+(node.x+floatX)*scale;
      const targetY=centerY+(node.y+floatY)*scale;
      const growth=ease(entry.progress);
      entry.x=parent ? parent.x+(targetX-parent.x)*growth : targetX;
      entry.y=parent ? parent.y+(targetY-parent.y)*growth : targetY;
      control.style.transform="translate("+entry.x+"px,"+entry.y+"px) translate(-50%,-50%) scale("+scale*(.64+.36*growth)+")";
      control.style.opacity=String(entry.progress);
      if (parent && ctx) drawEdge(entry,highlight,scale,time);
    }
    if(!motion.matches)animation=requestAnimationFrame(draw);
  }

  function requestDraw() {if(running && !animation)animation=requestAnimationFrame(draw);}
  const sizeObserver=new ResizeObserver(requestDraw);
  frame.addEventListener("click",requestDraw);
  frame.addEventListener("wheel",requestDraw);
  frame.addEventListener("pointermove",requestDraw);
  frame.addEventListener("pointerout",requestDraw);
  frame.addEventListener("focusin",requestDraw);
  frame.addEventListener("focusout",requestDraw);

  expand(show(origin,null,0));
  for (const entry of active.values()) entry.progress=1;
  selected=active.get(origin);
  selected.control.setAttribute("aria-current","true");
  return {
    frame,focus,reset,
    resume() {
      if(running)return;
      running=true;
      sizeObserver.observe(frame);
      motion.addEventListener("change",requestDraw);
      lastTime=performance.now();
      hovered=null;
      focused=null;
      requestDraw();
    },
    pause() {
      running=false;
      sizeObserver.disconnect();
      motion.removeEventListener("change",requestDraw);
      cancelAnimationFrame(animation);
      animation=0;
      drag=null;
      frame.classList.remove("is-dragging");
    },
  };
}