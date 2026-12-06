import {Mesh} from "./render.mjs";
import {stations,furniture,fridgePose} from "./world-layout.mjs";
import {sidePantry,boardDetails} from "./kitchen-dressing.mjs";
import {paint,placed,carved,plant,cup,vessel,cabinetry} from "./miniatures.mjs";
import {sink,oven,rangeHood,toolRail,dining,refrigerator} from "./room-furniture.mjs";
import {produce,pantryCart,washing,preparation,seasonings,mealSamples,sideboard} from "./still-life.mjs";
const {milk,cream,sage,olive,oak,walnut,brass,rose}=paint;

function windowView(m,curtain,x){
  const z=-5.13;
  carved(m,x,2.65,z,3.68,2.02,.16,.063,walnut);
  m.box(x,2.65,z+.093,3.51,1.85,.064,"#c6ddcf");
  const hills=[["#b4caa7",2.40,.37],["#9ab59b",2.24,.29],["#a2b789",2.07,.17]];
  for(const [c,base,h] of hills)for(let i=0;i<28;i++){
    const u=i/28,v=(i+1)/28,f=t=>base+h*Math.sin(t*5.6+h*30);
    const xx=t=>x-1.73+3.46*t,zz=z+.133+(2.5-base)*.018;
    m.tri([xx(u),1.76,zz],[xx(v),1.76,zz],[xx(v),f(v),zz],c,true);
    m.tri([xx(u),1.76,zz],[xx(v),f(v),zz],[xx(u),f(u),zz],c,true);
  }
  m.orb(x-.84,3.16,z+.155,.40,.40,.026,"#fae4ab",0,24,12,true);
  for(const dx of [-1.74,-.58,.58,1.74])m.box(x+dx,2.65,z+.20,.077,1.91,.074,milk);
  for(const dy of [-.95,.15,.95])m.box(x,2.65+dy,z+.20,3.57,.075,.075,milk);
  carved(m,x,1.67,z+.17,3.90,.11,.50,.058,oak);
  for(let i=0;i<13;i++){
    const xx=(i-6)*.289;curtain.box(xx,0,0,.288,.23,.09,i%2?cream:sage);
    curtain.orb(xx,-.11,0,.286,.17,.09,i%2?cream:sage,0,12,7);
  }
  plant(m,x+1.46,1.728,z+.22,.53);
}
function frame(m,s){
  const {id}=s,w=id==="stars"?2.78:1.68;
  const board=new Mesh(),y=2.73;
  if(id==="body"){
    const width=1.75,height=width*540/480,cy=2.03;
    carved(board,0,cy,0,width+.12,height+.12,.15,.06,walnut);
    board.box(0,cy,.084,width,height,.035,cream);
    const corners=[[-width/2,cy+height/2,0,0],[-width/2,cy-height/2,0,1],
      [width/2,cy-height/2,1,1],[width/2,cy+height/2,1,0]];
    for(const index of [0,1,2,0,2,3]){
      const [x,y,u,v]=corners[index];
      board.values.push(x,y,.11,-1,u,v);
    }
    placed(m,board,-6.87,.09,s.z,Math.PI/2);
    return;
  }
  carved(board,0,1.93,0,w,1.53,.15,.065,walnut);
  board.box(0,1.93,.084,w-.12,1.40,.038,id==="stars"?"#566d70":milk);
  if(id==="stars"){
    const pts=[[-.97,1.72],[-.56,2.17],[-.12,1.89],[.45,2.22],[.92,1.85]];
    pts.forEach(([a,b],i)=>{if(i)board.line([...pts[i-1],.13],[a,b,.13],.023,"#bacabd");
      board.orb(a,b,.14,.093,.093,.030,"#f6cf7d",0,14,8);});
    for(let i=0;i<16;i++)board.orb(Math.sin(i*5.37)*1.24,1.92+Math.cos(i*8.79)*.54,.13,.033,.033,.02,cream,0,8,4);
  }else{
    for(let i=0;i<3;i++){
      const x=(i-1)*.39,yy=1.91+(i%2)*.19;
      board.box(x,yy,.13,.34,.44,.028,[sage,"#ead096",rose][i]);
      for(let j=0;j<3;j++)board.box(x,yy+.05-j*.065,.15,.22-j*.035,.014,.012,walnut);
      board.orb(x,yy+.17,.165,.043,.043,.032,brass);
    }
  }
  boardDetails(board,{x:0,z:0,w,y,id});
  const side=id!=="stars";
  if(side){placed(m,board,-6.87,.09,s.z,Math.PI/2);return;}
  placed(m,board,s.x,.36,-5.1);
  cabinetry(m,s.x,s.z,s.w,s.d,cream);
  for(let i=0;i<6;i++){
    const x=s.x-.98+i*.12,h=.37+.08*(i%3);
    m.box(x,1.32+h/2,s.z,.106,h,.4,[olive,rose,oak][i%3]);
    m.box(x,1.32+h*.72,s.z+.205,.08,.026,.012,milk);
  }
  plant(m,s.x+.96,1.32,s.z,.68);
}
function shell(m,curtain){
  m.box(0,-.551,0,38,.020,36,"#f5ebd9");
  carved(m,0,-.31,0,14.36,.40,10.94,.20,"#936c4d");
  carved(m,0,-.117,0,14.31,.13,10.90,.14,"#d4aa78");
  m.box(0,-.056,0,14.06,.093,10.63,"#af835d");
  const wood=["#e8c798","#e2bd8e","#e9c99a","#e4bf92","#ebcda1"];
  for(let row=0;row<19;row++){
    const z=-5.02+row*.555;let x=-7,part=0;
    while(x<6.99){const end=Math.min(7,x+(part===0?1.62+(row%3)*.94:3.81));
      m.box((x+end)/2,-.012,z,end-x-.014,.038,.544,wood[(row*3+part)%5]);x=end;part++;}
  }
  for(let r=0;r<2;r++)for(let j=0;j<16;j++){
    const x=-6.56+j*.875,z=-3.30+r*.60;
    m.box(x,.013,z,.863,.015,.585,(r+j)%2?"#e4ccaa":"#eedcc0");
    if((r+j)%4===0)for(const d of [-1,1])for(const e of [-1,1])
      m.orb(x+d*.054,.023,z+e*.054,.084,.008,.084,"#cbab87",0,8,4,true);
  }
  const wall="#f2e3c8";
  m.box(0,1.91,-5.37,14.18,3.82,.20,wall);
  m.box(-7.06,1.91,0,.20,3.82,10.67,"#ede1c9");
  for(const [y,h,c] of [[.12,.22,walnut],[1.32,.073,oak],[3.82,.16,walnut]]){
    m.box(0,y,-5.34,14.30,h,.29,c);m.box(-7.02,y,-.01,.28,h,10.86,c);
  }
  for(let i=0;i<31;i++)for(let j=0;j<4;j++){
    const x=-6.76+i*.45+(j%2)*.12;
    if(x>6.89)continue;
    m.box(x,.24+j*.30,-5.248,.44,.29,.035,["#d9ddbd","#e2e4cb","#d2d9ba"][(i+j)%3]);
  }
  windowView(m,curtain,-3.55);
  sidePantry(m);
  const clock=new Mesh();
  clock.orb(0,0,0,.83,.83,.105,walnut,0,36,18);
  clock.orb(0,0,.052,.73,.73,.043,milk,0,36,18);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    clock.line([.27*Math.sin(a),.27*Math.cos(a),.082],[.32*Math.sin(a),.32*Math.cos(a),.082],.019,walnut);
  }
  clock.line([0,0,.087],[-.13,.11,.087],.026,olive);
  clock.line([0,0,.09],[.19,.085,.09],.020,walnut);
  placed(m,clock,-6.91,2.83,-1.12,Math.PI/2);
  // A flat woven runner leads from the pantry to the wall exhibits.
  carved(m,-5.15,.026,1.43,1.06,.023,2.67,.08,"#a5ac84");
  for(const side of [-1,1])for(let i=0;i<3;i++)
    m.box(-5.15,.041,1.43+side*(1.19-i*.086),.96,.008,.028,i===1?rose:milk);
}
export function kitchenArt(){
  const m=new Mesh(),door=new Mesh(),lid=new Mesh(),curtain=new Mesh();shell(m,curtain);
  const find=id=>furniture.find(s=>s.id===id);
  const s=find("sink");sink(m,s.x,s.z);washing(m,s.x,s.z);
  const corner=find("corner");cabinetry(m,corner.x,corner.z,corner.w,corner.d,sage);
  plant(m,corner.x,1.32,corner.z,.9);
  pantryCart(m,find("cart"));sideboard(m,find("sideboard"));
  for(const s of stations){
    if(s.id==="fridge"){
      const unit=new Mesh();
      refrigerator(unit,door,{x:0,z:0,w:fridgePose.width,d:fridgePose.depth});
      produce(unit,.21,2.641,.04);
      placed(m,unit,s.x,0,s.z,fridgePose.yaw);
      continue;
    }
    if(s.id==="stove"){oven(m,lid,s.x,s.z);rangeHood(m,s.x,-5.24);continue;}
    if(s.id==="island"||s.id==="lab"){
      cabinetry(m,s.x,s.z,s.w,s.d,s.id==="island"?sage:cream);
      if(s.id==="island") {
        preparation(m,s.x,s.z);seasonings(m,s.x,s.z);toolRail(m,s.x,-5.01);
        carved(m,s.x,3.04,-4.98,3.0,.103,.56,.05,oak);
        for(let i=0;i<4;i++)vessel(m,s.x-.99+i*.42,3.10,-4.96,.16,.22+(i%2)*.09,[rose,milk,sage,cream][i]);
        plant(m,s.x+.99,3.10,-4.98,.57);
      }else mealSamples(m,s.x,s.z);
      continue;
    }
    frame(m,s);
  }
  dining(m,find("table"),[find("chair1"),find("chair2")]);
  const fern=find("fern");plant(m,fern.x,.025,fern.z,1.58);
  return {m,door,curtain,lid};
}

