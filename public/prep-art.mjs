import {el} from "./ui.mjs";

function randomizer(seed) {
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed/4294967296;
  };
}

function drawSheet(c,x,y,w,h) {
  c.save();
  c.translate(x,y);
  c.rotate(-.24);
  c.fillStyle="#63332140";
  c.fill(new Path2D("M7 10L"+(w+14)+" 8L"+(w+20)+" "+(h+11)+"L9 "+(h+19)+"Z"));
  const shape=new Path2D("M0 1L"+w+" 0L"+(w+4)+" "+(h-8)+"L1 "+h+"Z");
  c.fillStyle="#dcc296";
  c.fill(shape);
  c.clip(shape);
  c.fillStyle="#88433e30";
  for(let x=5;x<w;x+=20)c.fillRect(x,0,8,h);
  for(let y=3;y<h;y+=20)c.fillRect(0,y,w,8);
  c.strokeStyle="#fae1ab92";
  c.setLineDash([2,3]);
  c.strokeRect(4,5,w-8,h-12);
  c.setLineDash([]);
  c.fillStyle="#6f353628";
  c.fill(new Path2D("M0 "+h+"L"+w+" "+(h-8)+"L"+w+" "+(h-17)+"Z"));
  c.restore();
}

function drawRollingPin(c) {
  c.save();
  c.translate(117,258);
  c.rotate(-.48);
  const part=(d,color)=>{c.fillStyle=color;c.fill(new Path2D(d));};
  part("M-5 -91Q13 -103 22 -82L21 -55Q35 -49 33 -25L30 67L18 80L19 112Q10 132 -3 114L-5 80Q-24 77 -21 57L-18 -36Q-21 -49 -10 -58Z","#63332148");
  part("M-8 -100Q-2 -111 7 -100L9 -63L14 74L5 117Q0 122 -8 116L-9 70L-12 -62Z","#673d29");
  part("M-12 -72Q4 -77 19 -69L22 65Q4 77 -19 66L-18 -56Z","#965a35");
  part("M-12 -69Q1 -74 15 -68L14 56Q-1 63 -17 59L-16 -51Z","#bf8050");
  part("M-12 -63Q0 -68 5 -64L-1 55L-9 58Z","#dba370");
  part("M-19 64Q5 56 22 63L21 68Q5 82 -19 69Z","#73442d");
  part("M-16 63Q7 58 19 63Q11 71 -15 68Z","#e1a875");
  c.strokeStyle="#613b283f";
  c.lineWidth=1.3;
  c.stroke(new Path2D("M7 -62Q9 -16 3 30L5 51M-10 -49L-12 40M12 2L13 30M-7 81L-6 112"));
  c.restore();
}

export function tableArt() {
  const canvas=el("canvas","prep-wood");
  canvas.width=1440;
  canvas.height=900;
  canvas.setAttribute("aria-hidden","true");
  const c=canvas.getContext("2d");
  if(!c)return canvas;
  const rand=randomizer(31);
  const palette=["#bb8657","#ad754a","#bb8152","#ac7148","#bf8654","#a96f49","#b87f52"];
  for(let board=0;board<7;board++){
    const left=board*222-48, tone=palette[board];
    c.fillStyle=tone;c.fillRect(left,0,223,900);
    c.fillStyle="#603a29";c.fillRect(left,0,2,900);
    c.fillStyle="#eac39070";c.fillRect(left+2,0,3,900);
    for(let i=0;i<100;i++){
      const x=left+5+rand()*211,y=rand()*900,length=25+rand()*390;
      c.strokeStyle=i%3===0?"#673d2660":i%3===1?"#fce0a958":"#d2a07260";
      c.lineWidth=.25+rand()*1.45;
      c.beginPath();c.moveTo(x,y);
      c.bezierCurveTo(x-3+rand()*8,y+length*.22,x-7+rand()*14,y+length*.7,x-3+rand()*6,y+length);
      c.stroke();
    }
  }
  for(let i=0;i<9800;i++){
    c.fillStyle=i%3===0?"#4f2c2221":"#ffe6b52d";
    c.fillRect(rand()*1440,rand()*900,.5+rand()*2,.45+rand()*2.7);
  }
  for(const [x,y] of [[210,380],[580,670],[905,165],[1220,610]]){
    c.save();c.translate(x,y);c.rotate(.08);
    for(let i=0;i<5;i++){
      c.strokeStyle=i%2?"#e3b48070":"#75462978";
      c.beginPath();c.ellipse(0,0,5+i*5,13+i*11,0,.3,Math.PI*1.93);c.stroke();
    }
    c.restore();
  }
  for(let i=0;i<32;i++){
    const x=220+rand()*740,y=90+rand()*630;
    c.strokeStyle=i%2?"#f3ca9963":"#76482c70";
    c.beginPath();c.moveTo(x,y);c.lineTo(x+8+rand()*35,y-8-rand()*12);c.stroke();
  }
  return canvas;
}

export function benchProps() {
  const canvas=el("canvas","prep-props");
  canvas.width=750;
  canvas.height=460;
  canvas.setAttribute("aria-hidden","true");
  const c=canvas.getContext("2d");
  if(!c)return canvas;
  const rand=randomizer(55);
  drawSheet(c,517,115,174,181);
  drawRollingPin(c);
  c.save();
  c.translate(113,101);
  c.fillStyle="#62332342";c.beginPath();c.ellipse(8,10,44,34,0,0,Math.PI*2);c.fill();
  for(const [a,b,color] of [[42,34,"#825340"],[40,31,"#dbbc86"],[33,25,"#ab764a"],[29,22,"#efe0b7"]]){
    c.fillStyle=color;c.beginPath();c.ellipse(0,0,a,b,-.1,0,Math.PI*2);c.fill();
  }
  for(let i=0;i<130;i++){
    const angle=rand()*Math.PI*2,d=rand();
    c.fillStyle=i%2?"#fff4d4":"#ddc597";
    c.fillRect(Math.cos(angle)*27*d,Math.sin(angle)*20*d,1+rand()*2,1+rand()*2);
  }
  c.restore();
  for(let i=0;i<145;i++){
    const angle=rand()*Math.PI*2,d=Math.sqrt(rand()),x=195+Math.cos(angle)*76*d,y=124+Math.sin(angle)*68*d;
    c.fillStyle=i%3?"#f9e7bb87":"#ffe8c9d4";
    c.fillRect(x,y,.6+rand()*2,.5+rand()*2);
  }
  return canvas;
}

export function paperGrain() {
  const canvas=el("canvas","prep-paper-grain");
  canvas.width=220;
  canvas.height=220;
  canvas.setAttribute("aria-hidden","true");
  const c=canvas.getContext("2d");
  if(!c)return canvas;
  const rand=randomizer(331);
  for(let i=0;i<1100;i++){
    const x=rand()*220,y=rand()*220;
    c.fillStyle=i%3?"#9660371f":"#fffbeefe";
    c.fillRect(x,y,.5+rand()*2,.3+rand());
  }
  return canvas;
}
