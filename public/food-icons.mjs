// Small pantry illustrations share a 40-unit drawing grid and a warm outline.
const art={
  rice(g){
    g.path("M2 21Q2 16 8 14Q9 7 15 9Q21 3 25 8Q33 7 34 15Q40 17 37 24Q31 32 19 31Q6 30 2 21Z","#f7ecd2");
    g.path("M3 22Q12 29 23 25Q31 27 37 20Q36 32 23 34L14 34Q4 31 3 22Z","#ddccaa");
    for(const [x,y,a] of [[7,19,1],[13,14,-1],[18,20,1],[21,12,-1],[27,16,1],[30,21,-1],[12,23,1],[24,23,1],[25,9,-1],[17,10,1]])g.line("M"+x+" "+y+"q2 "+a*2+" 4 "+a,"#fff9e8",1.9);
  },
  broccoli(g){
    g.path("M10 29L15 23L14 17L24 15L29 22L24 26L23 33L12 35Z","#66834b");
    g.path("M9 29L17 24L16 18L19 18L22 24L20 31L12 34Z","#96a961");
    g.path("M8 23Q2 21 5 16Q3 11 9 10Q9 4 15 7Q20 2 23 7Q29 3 31 10Q37 11 35 17Q37 23 30 25Q26 26 24 22Q19 27 15 23Z","#41694b");
    g.path("M8 16Q8 11 12 12Q13 7 17 9Q19 5 23 10Q29 7 32 13L29 17L23 16L17 18L11 19Z","#688b54");
    for(const [x,y] of [[9,15],[14,12],[21,10],[24,14],[29,13],[13,19],[19,17],[30,19]])g.dot(x,y,.85,"#a5ad6d");
  },
  egg(g){
    g.path("M7 29Q1 21 10 12Q20 0 29 6Q40 12 35 24Q31 36 17 36Q9 34 7 29Z","#e4c8a1");
    g.path("M7 26Q4 19 11 12Q22 1 29 7Q37 14 32 23Q28 34 17 33Q9 32 7 26Z","#fff2d5");
    g.oval(20,21,8,7,"#df993b","#c38a44");
    g.line("M15 21q0 -4 5 -5m-10 0q3 -6 8 -8","#ffdfa0",1.8);
  },
  chicken(g){
    g.path("M4 24Q8 10 20 8L28 8Q38 12 36 21Q32 31 20 33Q7 36 4 24Z","#b36d47");
    g.path("M6 24Q7 15 19 10L29 10Q35 15 31 21Q24 30 12 30Z","#e0a06c");
    g.path("M9 25Q11 19 19 17Q27 16 29 14Q26 23 17 26Z","#f1bf85");
    g.line("M12 17l8 10m-5 -15l10 12m-5 -14l10 10","#9b5838",1.8);
  },
  tomato(g){
    g.path("M4 20Q4 7 17 9Q27 3 34 13Q40 28 27 34Q21 38 11 32Q4 28 4 20Z","#bd5443");
    g.path("M7 17Q11 10 21 10Q30 7 33 16Q28 29 15 30Q7 27 7 17Z","#df7655");
    g.path("M20 14L16 8L19 9L21 5L23 9L28 10L24 12L25 15Z","#6b7847");
    g.line("M10 19q2 -4 5 -5m-5 9l1 2","#f7aa80",2.2);
  },
  oat(g){
    g.path("M3 18Q19 9 37 17Q36 32 24 35L15 35Q5 31 3 18Z","#b88153");
    g.oval(20,17,16.5,8.5,"#a26948","#835839");
    g.oval(20,16,13.5,6.4,"#dac393");
    for(const [x,y] of [[11,15],[14,17],[18,13],[21,17],[26,14],[29,17],[16,19],[24,19]])g.line("M"+x+" "+y+"q2 -2 3 0","#f4ddae",1.9);
    g.line("M7 24q10 5 22 1","#deb78e",1.6);
  },
  carrot(g){
    g.path("M31 11Q28 7 29 3L32 4L34 8L38 5L37 10L34 14Z","#74854f");
    g.path("M32 11Q38 17 25 25L7 35Q3 36 5 31L17 15Q25 6 32 11Z","#db8a48");
    g.path("M9 30Q22 13 27 12Q33 12 32 15L20 24Z","#f0ac65");
    g.line("M13 24l3 2m2 -7l5 3m1 -8l4 2","#a45e3a",1.5);
  },
  pasta(g,whole){
    const noodle=whole?"#bb8b57":"#ecc575";
    g.path("M5 22Q8 15 18 17Q27 12 35 22Z",noodle);
    for(const x of [8,13,18,23])g.line("M"+x+" 22q0 -8 5 -5t5 -6",whole?"#916341":"#c49854",1.5);
    g.path("M3 22Q20 26 37 22Q35 34 22 35L16 35Q7 33 3 22Z","#c3d6ce");
    g.line("M7 26q13 5 26 0","#7d9d96",1.5);
    g.line("M20 16L35 4M24 17L38 8","#956e4b",1.9);
  },
  bread(g,whole){
    g.path("M4 19Q1 13 7 10L19 5Q28 3 34 11Q37 14 34 18L34 28L22 35L6 31Z",whole?"#ad8054":"#d5a167");
    g.path("M5 19Q2 14 7 12Q14 9 21 14Q26 16 23 22L23 33Q17 35 6 30Z",whole?"#d1b081":"#f3dbac");
    for(const [x,y] of [[10,17],[16,22],[11,26],[19,18]])g.dot(x,y,whole?1.1:.75,"#b68c60");
    g.line("M26 10l4 3m-1 -5l3 3","#f4ce93",1.8);
  },
  pork(g){
    g.path("M3 22Q2 17 8 14L19 8Q24 5 30 10Q39 15 35 22L22 31Q15 36 7 30Z","#b87859");
    g.path("M4 22Q6 15 12 15Q20 14 23 22Q25 29 19 32Q9 34 4 26Z","#e7ad91");
    g.line("M9 20q5 -4 9 3m4 -12l5 5m0 -7l5 5","#f7d4b8",1.7);
  },
  beef(g){
    g.path("M3 24Q4 19 10 18Q14 10 19 14Q26 7 30 16Q38 17 37 24Q35 32 20 33Q7 33 3 24Z","#a96551");
    for(const [x,y] of [[7,24],[11,18],[16,21],[22,16],[27,21],[19,27],[30,26]])g.line("M"+x+" "+y+"q2 -4 5 0", "#dc9480",2.1);
  },
  cucumber(g){
    g.path("M4 27Q2 22 10 17L26 7Q34 3 37 10Q39 15 33 19L13 32Q6 36 4 27Z","#74955a");
    g.line("M10 24Q22 14 33 10","#a7bb7d",1.7);
    for(const [x,y] of [[14,24],[23,17],[30,14]])g.dot(x,y,.9,"#506d49");
    g.oval(10,28,6.5,5.5,"#d6df9e","#638658");
    for(const x of [7.5,10.5,13])g.dot(x,x===10.5?26:29,.8,"#a8b57a");
  },
  napa(g){
    g.path("M12 34Q4 29 7 22Q1 17 7 13Q6 6 13 8Q16 1 21 7Q27 1 30 7Q37 8 33 15Q39 19 32 25L22 35Q17 39 12 34Z","#a9c288");
    g.path("M12 32Q8 26 10 20Q15 25 16 29Q18 24 17 15Q21 18 20 27Q26 21 28 16Q28 24 22 31L19 35Q16 36 12 32Z","#efe8c4");
    g.line("M15 32Q12 26 12 23m6 8q3 -6 6 -9","#c1be98",1.2);
  },
  mushroom(g){
    g.path("M16 21L23 20Q22 27 26 31Q27 36 19 35Q15 35 16 30Z","#ecdbb7");
    g.path("M3 21Q4 9 16 6Q29 3 36 16Q40 24 27 25Q15 27 5 25Z","#986d4f");
    g.path("M4 22Q18 25 36 19Q37 26 22 27Q8 29 4 24Z","#d6ba92");
    g.line("M13 13l10 4m-7 2l6 -9","#ead4b5",1.8);
  },
  mango(g){
    g.path("M28 8Q37 9 35 20Q33 31 21 34Q10 37 5 29Q1 23 9 18Q14 16 17 11Q20 6 28 8Z","#efb95c");
    g.path("M27 9Q23 4 18 5Q21 12 27 11Z","#82985f");
    g.line("M27 10q3 -3 3 -6","#826547",1.7);
    g.line("M9 25q1 5 6 6","#f8d88b",2);
  },
  pear(g){
    g.path("M20 9Q25 7 26 14Q27 19 32 23Q38 32 27 35Q16 39 8 32Q4 26 10 21Q16 17 17 12Q17 10 20 9Z","#bcc67c");
    g.line("M21 10q-1 -5 3 -7","#856546",2.1);
    g.path("M22 8Q28 1 33 5Q30 10 22 8Z","#839d68");
    g.line("M11 26q-1 3 2 5","#e1df9a",2);
  },
  tofu(g){
    g.path("M3 16L19 8L36 14L20 23Z","#fcf2d6");
    g.path("M3 16L20 22V34L4 28Z","#e9ddbb");
    g.path("M20 22L36 14L35 27L20 34Z","#d8cbaa");
    for(const [x,y] of [[8,22],[14,26],[24,25],[29,22]])g.dot(x,y,.8,"#bdae90");
  },
  pea(g){
    g.path("M3 28Q4 13 17 12Q28 12 34 6Q38 10 33 20Q27 32 11 34Q4 34 3 28Z","#779961");
    g.path("M5 29Q9 17 20 16Q27 16 32 12Q31 23 19 28Q10 33 5 29Z","#d4db9e");
    for(const [x,y,r] of [[11,26,4],[19,22,4.3],[27,17,3.6]]){g.oval(x,y,r,r,"#8cab66","#6f8b57");g.dot(x-1,y-1,1,"#c6d797");}
  },
  peanut(g){
    g.path("M6 28Q3 23 7 18Q10 15 14 17Q18 17 20 13Q25 8 30 12Q35 17 29 22Q26 24 22 23Q18 24 16 28Q11 34 6 28Z","#d0a16e");
    g.line("M8 22l5 4m-2 -7l6 4m4 -7l5 4m-2 -6l5 3","#a4825b",1.2);
    g.path("M21 31Q22 26 26 25Q33 23 34 28Q35 32 30 34Q23 36 21 31Z","#b9794d");
    g.line("M24 32q4 -4 7 -4","#ebba84",1.5);
  },
  cheese(g){
    g.path("M3 19L26 7Q32 9 36 15L34 18L18 23Z","#efc568");
    g.path("M3 19L36 15V28Q33 27 32 30L4 34Z","#e8b456");
    g.oval(10,26,2.2,2.6,"#c7954b");g.oval(23,23,2.5,2.1,"#ce9746");g.dot(30,19,1.2,"#c99545");
  }
};

export function foodIcon(food){
  const wrap=document.createElement("span");
  wrap.className="food-icon";wrap.setAttribute("aria-hidden","true");
  const whole=food.group==="wholepasta"||food.group==="wholebread";
  const kind=whole?food.group.slice(5):food.group;
  if(!Object.hasOwn(art,kind)){wrap.textContent=food.icon;return wrap;}
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=120;
  const c=canvas.getContext("2d");
  if(!c){wrap.textContent=food.icon;return wrap;}
  c.scale(3,3);c.lineJoin=c.lineCap="round";
  const outline="#826d52";
  const g={
    path(d,color){const p=new Path2D(d);c.fillStyle=color;c.fill(p);c.strokeStyle=outline;c.lineWidth=1.25;c.stroke(p);},
    line(d,color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(d));},
    oval(x,y,rx,ry,color,edge){c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fillStyle=color;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();}},
    dot(x,y,r,color){this.oval(x,y,r,r,color);}
  };
  art[kind](g,whole);wrap.append(canvas);return wrap;
}
