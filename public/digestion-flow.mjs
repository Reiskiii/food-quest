import {tractStages} from "./digestive-atlas.mjs";

const NS="http://www.w3.org/2000/svg";
const palette={
  protein:{core:"#f3b08e",shell:"#ffe0c2",small:"#ffd9a8"},
  starch:{core:"#f2cf7c",shell:"#fff2c4",small:"#ffe9a8"},
  fiber:{core:"#a9cba7",shell:"#e0f2dc",small:"#bfe0b9"},
};
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const stageAt=t=>tractStages.find(stage=>t<stage.to)??tractStages.at(-1);
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
function mix(from,to,t) {
  const start=rgb(from),end=rgb(to);
  return "rgb("+start.map((channel,i)=>Math.round(channel+(end[i]-channel)*t)).join(",")+")";
}

export function createFlow(svg,{onStage=()=>{}}={}) {
  const tract=svg.querySelector("#food-tract");
  const layer=svg.querySelector("#food-flow");
  const total=tract.getTotalLength();
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const pointAt=t=>tract.getPointAtLength(clamp(t,0,1)*total);
  const particles=Array.from({length:7},()=>{
    const boundary=document.createElementNS(NS,"g");
    const group=document.createElementNS(NS,"g");
    const shell=document.createElementNS(NS,"circle");
    const core=document.createElementNS(NS,"circle");
    shell.setAttribute("r","7.2");
    core.setAttribute("r","4.4");
    group.append(shell,core);
    group.setAttribute("data-particle","");
    boundary.append(group);
    layer.append(boundary);
    return {boundary,group,shell,core};
  });
  let journey="protein",progress=0,raf=0,last=0,playing=false,preview=true,markedStage=null;
  const displayed=()=>preview ? .39 : progress;

  function paint(){
    const shown=displayed();
    const colors=palette[journey];
    for(const [i,{boundary,group,shell,core}] of particles.entries()){
      const t=clamp(shown-(i%3)*.012,0,1);
      const phase=stageAt(t);
      const localT=clamp((t-phase.from)/(phase.to-phase.from),0,1);
      const {x,y}=pointAt(t);
      let r=1,swing=0,fill=colors.core,opacity=1;
      switch(phase.id){
        case "mouth": r=1.05-(i%3)*.14;swing=Math.sin(t*220+i)*3.2;break;
        case "esophagus": r=.78;swing=Math.sin(t*260+i*1.7)*2.1;break;
        case "stomach": {
          const a=t*46+i*1.35;
          r=.72+Math.sin(a)*.16;
          swing=Math.cos(a)*4.4;
          break;
        }
        case "intestine":
          r=.9*clamp(1-localT*1.05,.38,1);
          swing=Math.sin(t*310+i)*2.6;
          if(journey!=="fiber")fill=mix(colors.core,colors.small,localT);
          break;
        case "colon":
          r=journey==="fiber"?.58+Math.sin(t*120+i)*.09:.48;
          if(journey!=="fiber")fill="#a9b8a2";
          break;
        case "rectum": r=.52;opacity=1-localT;break;
      }
      // Shape changes around the centre point; particle centres never leave the curve.
      const stretch=1+swing*.027;
      const radius=Math.max(.38,r);
      const mask=t-phase.from<.016 || phase.to-t<.016 ? "joint" : phase.id;
      boundary.setAttribute("mask","url(#tract-mask-"+mask+")");
      group.setAttribute("transform","translate("+x.toFixed(3)+" "+y.toFixed(3)+") scale("+(radius*stretch).toFixed(3)+" "+(radius/stretch).toFixed(3)+")");
      group.setAttribute("opacity",opacity.toFixed(3));
      group.dataset.phase=phase.id;
      shell.setAttribute("fill",colors.shell);
      shell.setAttribute("opacity",".64");
      core.setAttribute("fill",fill);
    }
    const phase=stageAt(shown).id;
    if(phase!==markedStage){
      markedStage=phase;
      layer.dataset.stage=phase;
      onStage(phase);
    }
  }

  function tick(now){
    if(!playing)return;
    const dt=Math.max(0,Math.min(.45,(now-last)/1000));
    last=now;
    progress=clamp(progress+dt/12,0,1);
    paint();
    if(progress<1)raf=requestAnimationFrame(tick);
    else {playing=false;raf=0;}
  }
  function pause(){
    playing=false;
    cancelAnimationFrame(raf);
    raf=0;
  }
  function seek(t){
    pause();
    preview=false;
    progress=clamp(t,0,1);
    paint();
  }
  function play(){
    if(playing)return;
    preview=false;
    if(progress>=1)progress=0;
    if(reduce.matches){progress=1;paint();return;}
    playing=true;
    last=performance.now();
    paint();
    raf=requestAnimationFrame(tick);
  }
  function setJourney(id){
    if(Object.hasOwn(palette,id)){journey=id;paint();}
  }
  function destroy(){pause();for(const {boundary} of particles)boundary.remove();}

  paint();
  return {setJourney,play,pause,seek,destroy,stage:()=>stageAt(displayed()).id,get progress(){return progress;}};
}
