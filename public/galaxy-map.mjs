import {concepts} from "./knowledge.mjs";
import {el,button} from "./ui.mjs";

export const galaxyBranches = [
  {id:"egg", color:"#ead09b", topics:[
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
  {id:"intestine", color:"#abd6be", topics:[
    ["amino","protein","liver","muscle"],
    ["glucose","starch","liver","heart"],
    ["liver","heart","muscle","glucose"],
  ]},
];

const origin = {id:"meal", color:"#faf5eb", x:0, y:0, children:[]};

function nodeAt(id,color,angle,radius) {
  return {id,color,x:Math.cos(angle)*radius,y:Math.sin(angle)*radius,children:[]};
}

galaxyBranches.forEach(({id,color,topics},i) => {
  const angle = -Math.PI/4 + i*Math.PI/2;
  const branch = nodeAt(id,color,angle,194);
  origin.children.push(branch);
  topics.forEach(([topic,...leaves],index) => {
    const direction = angle + (index-1)*.48;
    const child = nodeAt(topic,color,direction,354);
    branch.children.push(child);
    leaves.forEach((leaf,index) => child.children.push(nodeAt(leaf,color,direction + (index-1)*.15,754)));
  });
});

export function createGalaxyMap(onSelect) {
  const frame = el("div","galaxy-map");
  frame.setAttribute("role","group");
  frame.setAttribute("aria-label","知识星图，可拖动画布和滚轮缩放");
  const canvas = el("canvas","galaxy-lines");
  canvas.setAttribute("aria-hidden","true");
  frame.append(canvas);
  const ctx = canvas.getContext("2d");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const active = new Map();
  const camera = {x:0,y:0,zoom:1};
  let cameraMove, drag, hovered, focused, animation;
  let width=0, height=0, pixelRatio=1, baseScale=1;

  function show(node,parent,level) {
    const existing = active.get(node);
    if (existing) {
      existing.exit=false;
      return existing;
    }
    const control = button(concepts[node.id].title,() => toggle(entry),"galaxy-node");
    control.style.setProperty("--node-color",node.color);
    control.dataset.level=level;
    if (node.children.length) control.setAttribute("aria-expanded","false");
    const entry = {node,parent,level,control,phase:active.size*.91,progress:parent?0:1,expanded:false,exit:false};
    control.addEventListener("pointerenter",() => {hovered=entry;});
    control.addEventListener("pointerleave",() => {if (hovered===entry) hovered=null;});
    control.addEventListener("focus",() => {focused=entry;});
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

  function toggle(entry) {
    if (entry.exit) return;
    onSelect(entry.node.id);
    if (entry.expanded) collapse(entry);
    else if (entry.node.children.length) {
      expand(entry);
      reveal(entry);
    }
  }

  function reveal(entry) {
    const family = [entry.node,...entry.node.children];
    const xs = family.map(node => node.x), ys = family.map(node => node.y);
    const left = Math.min(...xs)-70, right = Math.max(...xs)+70;
    const top = Math.min(...ys)-32, bottom = Math.max(...ys)+32;
    const zoom = Math.min(camera.zoom,(width-28)/(right-left)/baseScale,(height-28)/(bottom-top)/baseScale);
    const scale = zoom*baseScale;
    const x = Math.min(width/2-14-right*scale,Math.max(14-width/2-left*scale,camera.x));
    const y = Math.min(height/2-14-bottom*scale,Math.max(14-height/2-top*scale,camera.y));
    if (zoom>0 && (x!==camera.x || y!==camera.y || zoom!==camera.zoom)) {
      cameraMove={from:{...camera},to:{x,y,zoom},start:performance.now()};
    }
  }

  function clamp(value,min,max) {
    return Math.max(min,Math.min(max,value));
  }

  frame.addEventListener("wheel",event => {
    event.preventDefault();
    cameraMove=null;
    const rect=frame.getBoundingClientRect();
    const x=event.clientX-rect.left-width/2, y=event.clientY-rect.top-height/2;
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

  function drawEdge(entry,highlight,scale) {
    const parent=entry.parent;
    const pull=Math.min(42*scale,Math.hypot(entry.x-parent.x,entry.y-parent.y)*.15);
    const angle=Math.atan2(entry.y-parent.y,entry.x-parent.x)+Math.PI/2;
    const dx=Math.cos(angle)*pull, dy=Math.sin(angle)*pull;
    const nearby=highlight===entry || highlight===parent;
    ctx.globalAlpha=entry.progress*(nearby ? .87 : highlight ? .12 : .42);
    ctx.strokeStyle=entry.node.color;
    ctx.lineWidth=nearby?1.8:1;
    ctx.beginPath();
    ctx.moveTo(parent.x,parent.y);
    ctx.bezierCurveTo(
      parent.x+(entry.x-parent.x)*.30+dx,parent.y+(entry.y-parent.y)*.30+dy,
      parent.x+(entry.x-parent.x)*.72+dx,parent.y+(entry.y-parent.y)*.72+dy,
      entry.x,entry.y
    );
    ctx.stroke();
  }

  const ease = progress => 1-Math.pow(1-progress,3);
  let lastTime=performance.now();
  function draw(now) {
    if (!frame.isConnected) return;
    const w=frame.clientWidth, h=frame.clientHeight;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    if (w!==width || h!==height || dpr!==pixelRatio) {
      width=w;
      height=h;
      pixelRatio=dpr;
      canvas.width=Math.round(w*dpr);
      canvas.height=Math.round(h*dpr);
      baseScale=Math.min(1,w/436,h/400);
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
    const centerX=width/2+camera.x, centerY=height/2+camera.y;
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
      if (parent && ctx) drawEdge(entry,highlight,scale);
    }
    animation=requestAnimationFrame(draw);
  }

  expand(show(origin,null,0));
  for (const entry of active.values()) entry.progress=1;
  return {
    frame,
    resume() {
      lastTime=performance.now();
      hovered=null;
      focused=null;
      animation=requestAnimationFrame(draw);
    },
    pause() {
      cancelAnimationFrame(animation);
      drag=null;
      frame.classList.remove("is-dragging");
    },
  };
}
