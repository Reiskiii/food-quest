const TAU=Math.PI*2;
const DUST=1820;

function canvas(size){
  const surface=document.createElement("canvas");
  surface.width=surface.height=size;
  return surface;
}

function sequence(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

function cloud(){
  const map=canvas(580), ctx=map.getContext("2d"), image=ctx.createImageData(580,580);
  const noise=sequence(713);
  const grids=[6,12,24,48,96,192].map(size=>({size,data:Float32Array.from({length:size*size},noise)}));
  function grain({size,data},x,y){
    x*=size-1;y*=size-1;
    const ix=Math.floor(x),iy=Math.floor(y);
    const a=x-ix,b=y-iy, u=a*a*(3-2*a),v=b*b*(3-2*b);
    const row=iy*size+ix;
    return (data[row]*(1-u)+data[row+1]*u)*(1-v)+(data[row+size]*(1-u)+data[row+size+1]*u)*v;
  }
  for(let j=0;j<580;j++)for(let i=0;i<580;i++){
    const x=i/580,y=j/580;
    const dx=x-.5,dy=y-.5, r=Math.hypot(dx,dy);
    const t=Math.atan2(dy,dx);
    const f=grids.reduce((n,g,k)=>n+(grain(g,x,y)-.43)*(.55**k),0);
    const arms=Math.pow(.5+.5*Math.cos(t*2-11*r+f*5),3);
    const veil=Math.exp(-Math.hypot(dx+dy*.22,dy*1.2)*5.8);
    const lane=Math.exp(-Math.pow((dy+dx*.54)*8.4,2))*Math.exp(-r*3.7);
    const opacity=Math.min(.85,Math.max(0,(veil*.31+arms*veil*.72+lane*.32)*(f+.58)));
    const warmth=.5+.5*Math.sin(t+9*r+f*3);
    const peak=Math.max(0,f+.08)*lane;
    const k=(j*580+i)*4;
    image.data[k]=70+warmth*92+peak*142;
    image.data[k+1]=31+warmth*21+peak*130;
    image.data[k+2]=122+warmth*25+peak*83;
    image.data[k+3]=opacity*255;
  }
  ctx.putImageData(image,0,0);
  return map;
}

function starFields(){
  const rng=sequence(9021), fields=[canvas(1320),canvas(1320),canvas(1320)];
  const color=["#eac1ff","#f3a3cc","#c0d9ff","#ffeadc","#93d9dc"];
  const flicker=[];
  for(let i=0;i<DUST;i++){
    const layer=i<1190?0:i<1720?1:2;
    const ctx=fields[layer].getContext("2d");
    const t=rng()*TAU, radial=.04+Math.pow(rng(),.83)*.46;
    const arm=i%3 ? (i%2)*Math.PI+radial*10.4+(rng()-.5)*1.45 : t;
    const band=i%5!==0;
    const x=band?.5+Math.cos(arm)*radial:.025+rng()*.95;
    const y=band?.5+Math.sin(arm)*radial*(.35+rng()*.28)+(rng()-.5)*.16:.025+rng()*.95;
    const px=x*1320,py=y*1320;
    const size=(layer===0?.48:layer===1?1:2.8)*(1+rng()*.72);
    ctx.globalAlpha=(layer===0?.18:layer===1?.44:.7)+rng()*.17;
    ctx.fillStyle=color[Math.floor(rng()*color.length)];
    if(layer===2){
      ctx.save();ctx.translate(px,py);ctx.beginPath();
      ctx.moveTo(0,-size*2.25);ctx.lineTo(size*.29,-size*.26);ctx.lineTo(size*1.36,0);
      ctx.lineTo(size*.29,size*.26);ctx.lineTo(0,size*2.25);ctx.lineTo(-size*.29,size*.26);
      ctx.lineTo(-size*1.36,0);ctx.lineTo(-size*.29,-size*.26);ctx.fill();ctx.restore();
    }else ctx.fillRect(px,py,size,size);
    if(i%5===0)flicker.push({x:x-.5,y:y-.5,phase:rng()*TAU,pulse:.55+rng()*1.4,tint:ctx.fillStyle});
  }
  return {fields,flicker};
}

let art;
export function createGalaxySky(frame){
  const surface=canvas(1);
  surface.className="galaxy-sky";
  surface.setAttribute("aria-hidden","true");
  frame.prepend(surface);
  const ctx=surface.getContext("2d",{alpha:false});
  art??={cloud:cloud(),...starFields()};
  const halo=canvas(112);
  const h=halo.getContext("2d");
  const gradient=h.createRadialGradient(56,56,2,56,56,55);
  gradient.addColorStop(0,"#f0b7ff42");gradient.addColorStop(.25,"#bd66d533");gradient.addColorStop(1,"#61217200");
  h.fillStyle=gradient;h.fillRect(0,0,112,112);
  let backdrop;
  return function paint(w,h,dpr,time,tilt){
    const dw=Math.max(1,Math.round(w*dpr)),dh=Math.max(1,Math.round(h*dpr));
    if(surface.width!==dw||surface.height!==dh||!backdrop){
      surface.width=dw;surface.height=dh;
      backdrop=ctx.createRadialGradient(w*.42,h*.46,0,w*.47,h*.48,Math.hypot(w,h)*.63);
      backdrop.addColorStop(0,"#261238");backdrop.addColorStop(.53,"#1a0f2e");backdrop.addColorStop(1,"#0a0612");
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.globalAlpha=1;ctx.fillStyle=backdrop;ctx.fillRect(0,0,w,h);
    const cx=w*.43,cy=h*.51, span=Math.max(Math.hypot(w,h)*1.29,970);
    const turn=time*TAU/108;
    const rim=tilt.x*.349;
    ctx.save();ctx.translate(cx+tilt.x*28,cy+tilt.y*21);
    ctx.rotate(-.55+turn+rim*.55);ctx.scale(1,1+tilt.y*.16);
    ctx.globalAlpha=.88+Math.sin(time*.81)*.09;
    ctx.drawImage(art.cloud,-span/2,-span/2,span,span);
    ctx.globalAlpha=.71;ctx.drawImage(halo,-span*.34,-span*.34,span*.68,span*.68);
    ctx.restore();
    for(const [i,layer] of art.fields.entries()){
      const offset=11+i*17;
      ctx.save();ctx.translate(cx+tilt.x*offset,cy+tilt.y*offset);ctx.rotate(-.47+turn*(.62+i*.16)+rim*(.3+i*.22));
      ctx.scale(1,1+tilt.y*.19);
      ctx.globalAlpha=.92;ctx.drawImage(layer,-span/2,-span/2,span,span);ctx.restore();
    }
    ctx.save();ctx.translate(cx+tilt.x*17,cy+tilt.y*12);ctx.rotate(-.47+turn*.78+rim*.44);
    for(const grain of art.flicker){
      const value=.5+.5*Math.sin(grain.phase+time*grain.pulse);
      ctx.globalAlpha=.08+value**3*.61;
      ctx.fillStyle=grain.tint;ctx.fillRect(grain.x*span,grain.y*span,1+value*1.65,.55+value*.86);
    }
    ctx.restore();
    ctx.save();ctx.translate(cx,cy);
    for(let i=0;i<3;i++){
      ctx.globalAlpha=.27-i*.055;
      ctx.strokeStyle=["#e998c9","#a993ee","#f0b8d5"][i];ctx.lineWidth=.65;
      const angle=-.46+i*.47+rim*.24;
      const rx=span*(.29+i*.047),ry=span*(.111+i*.024);
      ctx.beginPath();ctx.ellipse(0,0,rx,ry,angle,.12+i*.4,Math.PI*(1.84-i*.12));ctx.stroke();
      const t=time*(.11+i*.037)+i*2.2;
      const x=rx*Math.cos(t),y=ry*Math.sin(t),ca=Math.cos(angle),sa=Math.sin(angle);
      ctx.globalAlpha=.07;ctx.beginPath();ctx.ellipse(0,0,rx,ry,angle,t-.075,t);ctx.stroke();
      ctx.globalAlpha=.56;ctx.fillStyle="#ffe1f4";ctx.fillRect(x*ca-y*sa,x*sa+y*ca,1.7,1.7);
    }
    ctx.restore();
    const meteor=time%16.3;
    if(time>0&&meteor>14.7&&meteor<15.75){
      const p=(meteor-14.7)*.96, x=w*(.71-p*.48),y=h*(.1+p*.43);
      const streak=ctx.createLinearGradient(x,y,x+75,y-42);
      streak.addColorStop(0,"#fff2f5");streak.addColorStop(1,"#cf9fff00");
      ctx.globalAlpha=Math.sin(Math.PI*p)*.83;ctx.strokeStyle=streak;ctx.lineWidth=1.3;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+75,y-42);ctx.stroke();
    }
    ctx.globalAlpha=1;
  };
}
