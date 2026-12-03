import {Mesh} from "./render.mjs";
import {stations} from "./world-layout.mjs";
import {windowTrim,sidePantry,fridgeDetails,islandDetails,labDetails,boardDetails} from "./kitchen-dressing.mjs";

const cream="#faf1dc", pale="#fff9eb", ink="#65686c", wood="#d7b999", rose="#eabbcb",
  blue="#a9c9e8", green="#b9d1ac", yellow="#f2d994", floor="#e8d6b9";
const shadow=(m,x,z,w,d)=>m.orb(x,0.019,z,w,0.009,d,"#cfbfa7",0,18,4,true);

function cabinet(m,x,z,w,d,h,color){
  m.box(x,0.075,z,w-0.14,0.15,d-0.12,"#9f806a");
  m.box(x,h/2+0.038,z,w,h-0.076,d,color);
  m.box(x,h+0.019,z,w+0.10,0.06,d+0.09,"#d2a585");
  m.box(x,h+0.075,z,w+0.13,0.06,d+0.12,pale);
  for(const offset of [-1,1]){
    m.box(x+offset*w/4,h*0.49,z+d/2+0.018,w/2-0.075,h*0.73,0.04,color);
    m.box(x+offset*w/4,h*0.49,z+d/2+0.043,w/2-0.16,h*0.60,0.02,color);
    m.box(x+offset*w/4,h*0.69,z+d/2+0.062,0.25,0.038,0.065,"#b68967");
  }
}

export function kitchenArt(){
  const m=new Mesh(),back=new Mesh(),side=new Mesh();
  m.box(0,-0.27,0,14.18,0.33,10.77,"#c9a582");
  m.box(0,-0.101,0,14.24,0.08,10.82,"#e2c3a2");
  m.box(0,-0.037,0,14.06,0.092,10.64,"#d7bf9f");
  for(let x=0;x<14;x++) for(let z=0;z<11;z++){
    const worldX=x-6.5,worldZ=(z-5)*0.96;
    const lit=z>0 && z<6 && (Math.abs(worldX-(-2.9+z*0.31))<0.98 || Math.abs(worldX-(2.7+z*0.31))<0.98);
    const color=lit ? ((x+z)%2?"#fbefd7":"#f8e9cd") : ((x+z)%2?"#f4e3c8":"#f8ecd7");
    m.box(worldX,-0.018,worldZ,0.984,0.058,0.944,color);
  }
  for(const z of [-5.24,5.24])m.box(0,0.055,z,14,0.12,0.11,floor);
  for(const x of [-6.94,6.94])m.box(x,0.055,0,0.11,0.12,10.5,floor);
  back.box(0,1.47,-5.34,14.1,2.94,0.15,"#e9dfcc");
  back.box(0,0.63,-5.23,14,1.26,0.09,"#c8d4ba");
  for(let row=0;row<4;row++) for(let col=0;col<32;col++){
    const x=-6.92+col*0.437+row%2*0.218;
    if(x>6.91)continue;
    back.box(x,0.164+row*0.303,-5.178,0.419,0.286,0.023,
      ["#d6e0c9","#dce4d0","#d0dbc4"][(row+col*2)%3]);
  }
  back.box(0,1.267,-5.16,14,0.073,0.14,wood);
  for(const x of [-3,3]){
    back.box(x,2,-5.23,2.35,1.51,0.135,pale);
    back.box(x,2,-5.12,2.1,1.25,0.12,"#bed6df");
    back.orb(x-0.48,2.265,-5.044,0.27,0.27,0.055,"#f4d592",0,12,5);
    for (const [dx,dy,s] of [[0.28,2.24,0.52],[0.53,2.18,0.58],[-0.71,2.07,0.35]])
      back.orb(x+dx,dy,-5.045,s,0.13,0.047,"#e8f0ea",0,10,5);
    for (const [a,b,c,paint,depth] of [
      [[-1.025,1.405],[-0.38,1.82],[0.6,1.405],"#8fae93",-5.045],
      [[-0.13,1.405],[0.63,1.76],[1.018,1.405],"#9db99b",-5.044],
      [[-1.025,1.405],[0.22,1.585],[1.018,1.405],"#c0ceaa",-5.043]
    ]) back.tri([x+a[0],a[1],depth],[x+b[0],b[1],depth],[x+c[0],c[1],depth],paint,true);
    back.box(x,2,-4.99,0.06,1.3,0.074,pale);
    back.box(x,1.98,-4.98,2.1,0.06,0.074,pale);
    windowTrim(back,x);
  }
  side.box(-7.05,1.06,-1.35,0.15,2.12,7.99,"#eae1d1");
  side.box(-6.947,0.58,-1.35,0.075,1.16,7.99,"#d9e1d1");
  side.box(-6.885,1.17,-1.35,0.09,0.06,7.99,wood);
  sidePantry(side);
  for(const s of stations){
    const {x,z,w,d,y,color}=s;
    shadow(m,x+0.18,z+0.18,w+0.48,d+0.43);
    if(s.id==="fridge"){
      m.box(x,1.2,z,w,2.4,d,blue);
      m.box(x,1.69,z+d/2+0.022,w-0.1,1.3,0.067,"#bad5ec");
      m.box(x,0.57,z+d/2+0.022,w-0.1,0.83,0.067,"#bad5ec");
      for(const yy of [0.79,1.78])m.box(x+0.52,yy,z+d/2+0.093,0.072,0.38,0.1,pale);
      m.box(x,0.13,z+d/2+0.02,w-0.2,0.15,0.075,"#8ea7bb");
      fridgeDetails(m,s);
      continue;
    }
    if(s.id==="island"||s.id==="lab"){
      cabinet(m,x,z,w-0.12,d-0.1,1.02,color);
      if(s.id==="island"){
        m.box(x,0.019,z+1.43,2.52,0.02,0.81,"#cb9ea2");
        for(let col=0;col<12;col++) for(let row=0;row<4;row++){
          m.box(x-1.144+col*0.208,0.031,z+1.13+row*0.199,0.207,0.006,0.197,
            ["#e6bfc1","#f0d5d1","#dcaeb3"][(col%2)+(row%2)]);
        }
        for(const side of [-1,1]) for(let i=0;i<6;i++)
          m.box(x+side*1.272,0.023,z+1.1+i*0.133,0.085,0.016,0.045,"#e7c8c1");
        islandDetails(m,s);
      }else{
        labDetails(m,s);
      }
      continue;
    }
    for(const offset of [-1,1])m.box(x+offset*(w/2-0.18),y/2-0.16,z,0.105,y-0.32,d*0.72,wood);
    m.box(x,y-0.72,z,w,1.28,0.23,color);
    m.box(x,y-0.72,z+0.13,w-0.17,1.1,0.07,s.id==="stars"?"#576c85":pale);
    const front=z+0.18;
    if(s.id==="body"){
      m.orb(x,y-0.4,front,0.29,0.27,0.06,rose);
      m.orb(x,y-0.79,front,0.38,0.47,0.07,blue);
      m.orb(x+0.06,y-0.76,front+0.063,0.14,0.19,0.05,rose,-0.5);
      m.orb(x,y-0.92,front+0.068,0.22,0.13,0.05,yellow);
      for(const i of [-1,1]){
        m.line([x+i*0.12,y-0.66,front],[x+i*0.29,y-0.89,front],0.077,blue);
        m.line([x+i*0.09,y-0.94,front],[x+i*0.16,y-1.15,front],0.08,blue);
      }
    }else if(s.id==="stars"){
      const stars=[[-0.7,-0.84],[-0.27,-0.48],[0.1,-0.77],[0.42,-0.59],[0.7,-0.96]];
      stars.forEach(([xx,yy],i)=>{
        if(i)m.line([x+stars[i-1][0],y+stars[i-1][1],front],[x+xx,y+yy,front],0.021,blue);
        m.orb(x+xx,y+yy,front+0.024,0.105,0.105,0.06,i===2?rose:yellow);
      });
    }else{
      for(let i=0;i<3;i++){
        m.box(x+(i-1)*0.34,y-0.63+(i%2)*0.13,front,0.25,0.29,0.025,[rose,yellow,green][i]);
        m.box(x+(i-1)*0.34,y-0.55+(i%2)*0.13,front+0.023,0.06,0.033,0.027,wood);
      }
      m.box(x,y-1.02,front,0.74,0.037,0.028,wood);
    }
    boardDetails(m,s);
  }
  return {m,back,side};
}

export function actorsArt(player,sprout,time,near,pose){
  const m=new Mesh();
  if(near) m.orb(near.x,0.016,near.z,near.w+0.55,0.009,near.d+0.55,"#e7cf91",0,22,4,true);
  shadow(m,player.x,player.z,0.88,0.66);
  shadow(m,sprout.x,sprout.z,0.51,0.43);
  const born=Math.max(0,pose.until-time);
  const swing=player.moving?Math.sin(time*(player.running?13:9)):0;
  const jump=pose.kind==="reward"&&born>0?Math.abs(Math.sin(born*7))*0.27:0;
  const bob=0.023*Math.sin(time*4)+Math.abs(swing)*(player.running?0.08:0.047)+jump;
  const ball=(ox,y,oz,w,h,d,color)=>m.orb(player.x+ox*Math.cos(player.angle)+oz*Math.sin(player.angle),y+bob,
    player.z-ox*Math.sin(player.angle)+oz*Math.cos(player.angle),w,h,d,color,0,10,6);
  for(const i of [-1,1]){
    ball(i*0.15,0.16+Math.max(0,i*swing)*0.071,i*swing*0.12,0.22,0.24,0.25,ink);
    ball(i*0.34,0.58+(born>0?0.21:0),i*swing*0.11,0.16,0.27,0.16,"#ecc2a6");
  }
  ball(0,0.51,0,0.59,0.63,0.45,blue);
  ball(0,0.51,0.212,0.39,0.42,0.095,cream);
  ball(0,0.92,0,0.66,0.56,0.58,"#ecc2a6");
  ball(0,1.19,-0.004,0.65,0.27,0.62,pale);
  ball(0,1.31,0,0.56,0.29,0.55,pale);
  for(const i of [-1,1])ball(i*0.12,0.92,0.263,0.047,0.062,0.051,ink);
  const float=0.045*Math.sin(time*4.5)+0.6*jump;
  m.orb(sprout.x,0.43+float,sprout.z,0.46,0.46,0.42,"#a6c299");
  m.orb(sprout.x-0.13,0.72+float,sprout.z,0.16,0.39,0.14,"#86a978",0.66);
  m.orb(sprout.x+0.08,0.74+float,sprout.z,0.16,0.42,0.14,"#a1bd80",-0.61);
  for(const i of [-1,1])m.orb(sprout.x+i*0.082,0.45+float,sprout.z+0.184,0.041,0.052,0.042,ink,0,8,5);
  return m;
}
