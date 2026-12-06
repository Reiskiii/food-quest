import {atlasMarkup} from "./digestive-atlas.mjs";
import {systems} from "./body-systems.mjs";

const svgNS="http://www.w3.org/2000/svg";
const shape=(tag,attrs)=>{
  const node=document.createElementNS(svgNS,tag);
  for(const [name,value] of Object.entries(attrs))node.setAttribute(name,value);
  return node;
};
const systemArt={
  brain:'<path d="M200 86q-3-10 8-15q7-7 18-2q9-5 18 3q9 1 13 10q6 7 1 15q0 8-10 10q-8 7-18 2q-12 4-19-5q-10-3-11-11Z" fill="#efb444" stroke="#a87242" stroke-width="2"/><path d="M212 85q6-9 15-3m-7 16q7-10 15-8m4-11q10 1 9 12" fill="none" stroke="#fff1ca" stroke-width="2"/>',
  heart:'<path d="M255 182q-9-6-8-17q9-6 17 8q10-9 19-2q12 10 4 23q-7 10-18 13q-14-9-14-25Z" fill="#d89882" stroke="#a66d56" stroke-width="2"/><path d="M271 184q12-14 10 4" fill="none" stroke="#ffe7cc" stroke-width="2"/>',
  muscle:'<path d="M257 361q10-16 18-2q9 22 2 68q-4 13-10 9q-11-10-14-46q-2-17 4-29Z" fill="#ca9868" stroke="#9f704d" stroke-width="2"/><path d="M265 371q-4 25 4 43m3-43q4 22 0 38" fill="none" stroke="#fff0d6" stroke-width="2" opacity=".65"/>',
  bone:'<path d="M203 418q-9-7-3-13q6-5 10 2q7-6 10 0q3 7-5 11l-1 45q8 7 4 12q-4 6-10 0q-6 7-11 0q-4-6 5-13Z" fill="#f2dfba" stroke="#c29a63" stroke-width="2"/>'
};
const warmColors={"#e8929e":"#d89882","#c7a2c6":"#d9a47f","#6d5574":"#9e7559","#875461":"#a56b56","#a05f6a":"#ad6f58","#c98b6e":"#b78361","#9dbb76":"#a8ba91","#efab8f":"#d89882","#e8a377":"#e7b45e","#9dc0a6":"#b8be8b","#497468":"#827851","#b49fc0":"#c39a75","#695878":"#9b7152"};

export function createBodyArtwork(){
  const template=document.createElement("template");
  template.innerHTML=atlasMarkup();
  const svg=template.content.firstElementChild;
  const shell=svg.querySelector("g[filter]");
  shell.removeAttribute("filter");
  const torso=shell.firstElementChild;
  torso.setAttribute("d",torso.getAttribute("d").replace("L231 423 L240 369 Q249 420 254 455","L231 438 Q235 410 240 405 Q248 421 254 455"));
  const head=shell.children[1];
  head.setAttribute("d","M250 61 C222 57 202 70 201 93 Q200 102 194 109 Q191 115 202 116 L203 124 Q203 140 221 142 L227 152 Q239 158 254 147 C279 138 283 108 275 86 Q268 67 250 61Z");
  for(const path of shell.children){
    if(path.getAttribute("fill")!=="none")path.setAttribute("fill","#fff8ea");
    path.setAttribute("stroke",path.getAttribute("fill")==="none"?"#d9b98d":"#fffdf6");
  }
  const organs=shape("g",{class:"body-organ-layer"});
  for(const organ of [...shell.querySelectorAll("[data-tissue]")]){
    for(const part of organ.children)for(const key of ["fill","stroke"]){
      const old=part.getAttribute(key);
      if(warmColors[old])part.setAttribute(key,warmColors[old]);
    }
    organs.append(organ);
  }
  for(const [id,markup] of Object.entries(systemArt)){
    const organ=shape("g",{"data-tissue":id});
    organ.innerHTML=markup;
    organs.prepend(organ);
  }
  svg.querySelector("rect[fill]").remove();
  svg.querySelector("ellipse").setAttribute("fill","#986d49");
  svg.querySelectorAll("[data-label]").forEach(n=>n.remove());
  const foodLayer=svg.querySelector("#food-flow");
  foodLayer.before(organs);
  return {svg,shell,organs,foodLayer};
}

export function bodyPosterMarkup(){
  const {svg,shell}=createBodyArtwork();
  svg.setAttribute("viewBox","88 24 304 502");
  svg.setAttribute("width","608");
  svg.setAttribute("height","1004");
  shell.setAttribute("opacity",".78");
  svg.querySelector("ellipse").setAttribute("opacity",".16");
  svg.querySelector("#food-flow").remove();
  svg.querySelector("#food-tract").remove();
  svg.querySelector("defs").remove();
  svg.prepend(shape("rect",{x:88,y:24,width:304,height:502,fill:"#efddbc"}));
  svg.insertBefore(shape("rect",{x:96,y:32,width:288,height:486,rx:9,fill:"none",stroke:"#c9a783","stroke-width":2}),shell);
  const title=shape("text",{x:240,y:54,"text-anchor":"middle","font-size":18,"font-weight":750,fill:"#67452e"});
  title.textContent="人体探索墙";
  svg.append(title);
  for(const {name,hotSpot:[x,y]} of systems){
    const left=x<240;
    const labelWidth=Math.max(45,name.length*15+13);
    const start=left?x-17-labelWidth:x+17;
    svg.append(shape("line",{x1:x,y1:y,x2:left?start+labelWidth:start,y2:y,stroke:"#a98158","stroke-width":1.3}),
      shape("circle",{cx:x,cy:y,r:6.5,fill:"#efb444",stroke:"#fff8ea","stroke-width":2}),
      shape("rect",{x:start,y:y-11,width:labelWidth,height:22,rx:11,fill:"#fff8ea",stroke:"#c8a879"}));
    const label=shape("text",{x:start+labelWidth/2,y:y+5,"text-anchor":"middle",fill:"#67452e","font-size":14,"font-weight":700});
    label.textContent=name;
    svg.append(label);
  }
  return new XMLSerializer().serializeToString(svg);
}
