const ivory = "#fff3dc";
const oak = "#c49671";
const sage = "#8bac8a";
const darkSage = "#63816b";
const terracotta = "#d6937c";
const apricot = "#efb185";
const blue = "#9eb9d3";
const rose = "#e2a4a8";
const brass = "#c29b64";

function leaf(m, x, y, z, tilt, color) {
  m.orb(x,y,z,0.135,0.34,0.16,color,tilt,8,5);
}

function herb(m, x, y, z, potColor, variant = 0) {
  m.lathe(x,y,z,[[0,0],[0.115,0],[0.157,0.22],[0.172,0.22],[0.172,0.255],[0.145,0.255],[0.133,0.211],[0,0.211]],potColor,12);
  m.lathe(x,y,z,[[0,0.218],[0.135,0.218]],"#795f49",12);
  for (let i=0;i<5;i++) {
    const angle=i*2.4+variant;
    const dx=Math.cos(angle)*0.17, dz=Math.sin(angle)*0.10;
    const top=y+0.55+(i%3)*0.045;
    m.line([x,y+0.23,z],[x+dx,top-0.06,z+dz],0.024,darkSage);
    leaf(m,x+dx,top-0.04,z+dz,-dx*6,[sage,"#a2b881",darkSage][i%3]);
  }
}

function tin(m,x,y,z,r,h,glaze) {
  m.lathe(x,y,z,[[0,0],[r*0.86,0],[r,0.03],[r,h-0.045],[r*0.93,h-0.022],[0,h-0.022]],glaze,12);
  m.lathe(x,y,z,[[0,h-0.035],[r*1.04,h-0.035],[r*1.04,h],[0,h]],ivory,12);
  m.box(x,y+h*0.44,z+r,0.17,0.092,0.014,ivory);
}

function mugX(m,x,y,z,color) {
  m.lathe(x,y,z,[[0,0],[0.09,0],[0.104,0.022],[0.115,0.19],[0.095,0.19],[0.085,0.042],[0,0.042]],color,12);
  const start=[x+0.07,y+0.14,z+0.04], end=[x+0.08,y+0.05,z+0.052];
  const outer=[x+0.172,y+0.137,z+0.05], lower=[x+0.168,y+0.066,z+0.054];
  for (const [a,b] of [[start,outer],[outer,lower],[lower,end]]) m.line(a,b,0.035,color);
}

function blossom(m,x,y,z,r,color) {
  for (let i=0;i<5;i++) {
    const a=i*2*Math.PI/5+Math.PI/2;
    m.orb(x+Math.cos(a)*r*0.53,y+Math.sin(a)*r*0.53,z,r*0.78,r*0.78,0.026,color,0,8,4,true);
  }
  m.orb(x,y,z+0.015,r*0.65,r*0.65,0.027,"#edc177",0,8,4,true);
}

export function windowTrim(m,x) {
  const sillZ=-4.89;
  m.box(x,1.226,sillZ,2.54,0.055,0.35,oak);
  m.box(x,2.74,-5.01,2.44,0.042,0.12,brass);
  for (const s of [-1,1]) {
    m.orb(x+s*1.235,2.74,-5.01,0.10,0.10,0.10,brass,0,8,4);
    for (let i=0;i<5;i++) {
      const width=0.18-i*0.008;
      const yy=2.44-i*0.028;
      m.box(x+s*(1.02-i*0.064),yy,-4.94+(i%2)*0.033,width,0.55-i*0.056,0.07,i%2?"#dce5d4":"#c7d6be");
    }
    m.box(x+s*1.002,2.24,-4.88,0.18,0.042,0.043,"#d5a081");
  }
  herb(m,x+0.73,1.254,sillZ+0.025,x<0?terracotta:ivory,x);
  if (x>0) mugX(m,x-0.66,1.254,sillZ+0.025,rose);
}

export function sidePantry(m) {
  const wallX=-6.79;
  m.box(wallX,1.78,-0.97,0.45,0.105,2.05,oak);
  for (const z of [-1.78,-0.19]) {
    m.box(wallX-0.093,1.66,z,0.14,0.22,0.085,"#aa7c60");
    m.line([wallX-0.13,1.56,z],[wallX+0.13,1.75,z],0.045,oak);
  }
  tin(m,wallX+0.035,1.833,-1.56,0.145,0.34,blue);
  tin(m,wallX+0.02,1.833,-1.18,0.123,0.27,rose);
  for (let i=0;i<4;i++) {
    const z=-0.78+i*0.104;
    m.box(wallX+0.012,1.833+(0.14+(i%2)*0.035),z,0.23,0.28+(i%2)*0.07,0.088,
      [sage,apricot,blue,terracotta][i]);
    m.box(wallX+0.133,1.94+(i%2)*0.025,z,0.014,0.03,0.07,ivory);
  }
  herb(m,wallX+0.025,1.833,-0.07,terracotta,2);
  m.line([wallX+0.07,1.43,-1.63],[wallX+0.07,1.43,-0.41],0.048,brass);
  for (let i=0;i<3;i++) {
    const z=-1.47+i*0.39;
    m.line([wallX+0.087,1.432,z],[wallX+0.136,1.32,z],0.033,brass);
    mugX(m,wallX+0.072,1.11,z,[rose,ivory,blue][i]);
  }
}

export function fridgeDetails(m,s) {
  const {x,z,d}=s;
  const front=z+d/2+0.09;
  tin(m,x-0.49,2.402,z+0.14,0.20,0.36,ivory);
  tin(m,x-0.02,2.402,z+0.10,0.17,0.28,rose);
  m.box(x+0.43,2.484,z-0.12,0.44,0.165,0.47,"#d4aa7b");
  m.box(x+0.43,2.578,z-0.12,0.47,0.046,0.50,"#b48763");
  m.box(x+0.43,2.502,z+0.12,0.18,0.072,0.018,ivory);
  m.box(x-0.30,1.48,front,0.33,0.39,0.012,ivory);
  m.box(x-0.30,1.631,front+0.01,0.33,0.085,0.01,rose);
  for (let j=0;j<3;j++) for (let i=0;i<5;i++) {
    m.box(x-0.413+i*0.057,1.51-j*0.066,front+0.012,0.025,0.022,0.012,(j===1 && i===3)?terracotta:"#ddd3b7");
  }
  blossom(m,x+0.24,1.92,front,0.10,rose);
  m.orb(x+0.18,1.27,front,0.09,0.21,0.037,apricot,-0.38,8,5);
  leaf(m,x+0.214,1.393,front+0.01,-0.56,sage);
}

export function islandDetails(m,s) {
  const {x,z}=s;
  const boardX=x+0.61, boardZ=z+0.20;
  m.box(boardX,1.132,boardZ,0.86,0.045,0.51,"#cb9e74");
  m.box(boardX+0.47,1.133,boardZ,0.17,0.046,0.16,"#bb8966");
  for (let i=0;i<3;i++) m.box(boardX-0.29+i*0.23,1.157,boardZ,0.012,0.007,0.41,"#dcb28c");
  m.orb(boardX-0.12,1.21,boardZ+0.04,0.29,0.10,0.13,apricot,0,10,5);
  for (let i=0;i<3;i++) m.orb(boardX+0.08+i*0.095,1.193,boardZ+0.04,0.06,0.058,0.11,"#e89562",0,8,4);
  m.box(boardX-0.08,1.177,boardZ-0.13,0.39,0.025,0.075,"#aebbc1");
  m.box(boardX+0.20,1.188,boardZ-0.13,0.18,0.048,0.085,"#667a78");

  const px=x-0.62,pz=z+0.17;
  m.lathe(px,1.112,pz,[[0,0],[0.32,0],[0.43,0.05],[0.46,0.093],[0.43,0.104],[0.36,0.057],[0,0.053]],blue,20);
  m.orb(px-0.04,1.184,pz,0.45,0.026,0.315,ivory,0,14,5);
  m.orb(px+0.016,1.208,pz+0.04,0.153,0.068,0.14,"#edbd65",0,12,6);
  for(let i=0;i<3;i++) m.orb(px-0.25+i*0.059,1.209,pz-0.10+i*0.03,0.081,0.063,0.084,sage,0,8,4);

  const bx=x+1.0,bz=z-0.46;
  m.lathe(bx,1.116,bz,[[0,0],[0.23,0],[0.37,0.095],[0.4,0.18],[0.365,0.185],[0.31,0.095],[0,0.045]],"#d6ad89",18);
  m.lathe(bx,1.116,bz,[[0.397,0.168],[0.405,0.173],[0.397,0.187],[0.364,0.187]],"#e5c5a1",18);
  for(const [dx,dz,color] of [[-0.15,0.06,rose],[0.15,0.05,apricot],[0,-0.14,sage]]) {
    m.orb(bx+dx,1.35,bz+dz,0.23,0.20,0.22,color,0,10,5);
    m.line([bx+dx,1.438,bz+dz],[bx+dx+0.032,1.488,bz+dz],0.022,darkSage);
  }
  mugX(m,x-1.19,1.116,z-0.44,rose);
  m.box(x-0.26,0.991,z+0.949,0.44,0.29,0.026,"#c0d0aa");
  m.box(x-0.26,1.125,z+0.785,0.44,0.021,0.32,"#cbdab8");
  for(let i=0;i<4;i++) {
    const xx=x-0.414+i*0.103;
    m.box(xx,0.991,z+0.965,0.022,0.276,0.008,"#e3e7cc");
    m.box(xx,1.138,z+0.785,0.022,0.006,0.31,"#e3e7cc");
  }
}

export function labDetails(m,s) {
  const {x,z}=s;
  m.box(x-0.34,1.173,z+0.16,0.72,0.115,0.48,blue);
  m.lathe(x-0.34,1.229,z+0.1,[[0,0],[0.214,0],[0.252,0.041],[0.252,0.064],[0,0.064]],ivory,16);
  m.box(x-0.32,1.177,z+0.406,0.21,0.062,0.018,darkSage);
  for(let i=0;i<3;i++) m.box(x-0.38+i*0.05,1.177,z+0.419,0.024,0.021,0.009,"#e0e5bd");
  m.box(x+0.44,1.152,z-0.15,0.56,0.068,0.38,oak);
  m.box(x+0.44,1.365,z-0.15,0.53,0.042,0.34,"#d9b78f");
  for(const dx of [0.214,0.667]) m.box(x+dx,1.26,z-0.15,0.032,0.23,0.31,oak);
  for(let i=0;i<3;i++) {
    const xx=x+0.27+i*0.168;
    m.lathe(xx,1.178,z-0.16,[[0,0],[0.064,0],[0.074,0.07],[0.074,0.4-i*0.036],[0.059,0.4-i*0.036],[0.059,0.34],[0,0.34]],
      [rose,"#e9be75",blue][i],12);
    m.lathe(xx,1.178,z-0.16,[[0,0.4-i*0.036],[0.078,0.4-i*0.036],[0.078,0.437-i*0.036],[0,0.437-i*0.036]],ivory,12);
  }
  m.box(x+0.38,1.131,z+0.43,0.49,0.045,0.27,"#95ad83");
  m.box(x+0.38,1.157,z+0.43,0.43,0.01,0.23,ivory);
  for(let i=0;i<3;i++) m.box(x+0.365,1.166,z+0.37+i*0.055,0.26,0.007,0.015,"#d5cbb3");
}

export function boardDetails(m,s) {
  const {x,y,z,id}=s;
  const front=z+0.207;
  const width=s.w-0.21;
  if(id==="stars") {
    for(let i=0;i<11;i++) {
      const u=Math.sin(i*13.51)*0.89,v=Math.cos(i*7.93)*0.47;
      m.orb(x+u,y-0.72+v,front,0.034+(i%3)*0.009,0.039,0.012,i%3?"#a8bfd3":ivory,0,6,4,true);
    }
    for(const [dx,dy,size] of [[-0.68,-0.35,0.075],[0.47,-0.96,0.10],[0.83,-0.49,0.063]]) {
      const mid=[x+dx,y+dy,front+0.01], arms=[[0,1],[0.5,0],[0,-1],[-0.5,0]];
      arms.forEach(([a,b],i)=>{
        const [c,d]=arms[(i+1)%arms.length];
        m.tri(mid,[mid[0]+a*size,mid[1]+b*size,mid[2]],[mid[0]+c*size,mid[1]+d*size,mid[2]],"#ebd49c",true);
      });
    }
  }
  if(id==="body") {
    for(const sign of [-1,1]) for(let i=0;i<3;i++) {
      m.box(x+sign*0.71,y-0.53-i*0.19,front,0.38-i*0.039,0.024,0.017,["#aec2ae","#e0b4ac","#abbdd3"][i]);
    }
  }
  m.box(x,y-1.27,z+0.188,width,0.053,0.235,oak);
  if(id==="tasks") {
    m.box(x-0.29,y-1.22,z+0.22,0.33,0.047,0.13,"#c8b48a");
    m.box(x+0.22,y-1.221,z+0.22,0.23,0.03,0.033,terracotta);
    m.box(x+0.355,y-1.22,z+0.22,0.043,0.028,0.032,ivory);
  }
}
