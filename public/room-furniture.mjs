import {Mesh} from "./render.mjs";
import {paint,carved,placed,stroke,vessel,cup,plant,cabinetry} from "./miniatures.mjs";
import {potMat,tableSetting} from "./still-life.mjs";
const {milk,cream,sage,olive,oak,walnut,brass,rose,ink}=paint;

export function sink(m,x,z){
  cabinetry(m,x,z,3.45,1.55,sage);
  carved(m,x,1.345,z+.08,1.77,.07,1.02,.10,milk);
  carved(m,x,1.384,z+.08,1.55,.027,.83,.1,"#b8bba3");
  carved(m,x,1.401,z+.1,1.28,.012,.62,.09,"#cdd1b9");
  m.lathe(x+.16,1.41,z+.1,[[0,0],[.08,0]],brass);
  const tap=Array.from({length:15},(_,i)=>[x,1.65+.22*Math.sin(Math.PI*i/14),z-.49+.19*(1-Math.cos(Math.PI*i/14))]);
  stroke(m,[[x,1.31,z-.49],...tap,[x,1.59,z-.11]],.066,brass);
  for(let i=0;i<4;i++)m.orb(x+1.05+i*.12,1.57,z+.03,.072,.49,.48,i%2?cream:milk,0,18,10);
  m.box(x+1.25,1.36,z+.03,.65,.08,.48,walnut);

}
export function oven(m,lid,x,z){
  cabinetry(m,x,z,2.35,1.55,sage);
  const f=z+.806;
  carved(m,x,.62,f,1.84,.78,.09,.04,cream);
  carved(m,x,.61,f+.06,1.57,.52,.07,.033,"#46524c");
  m.box(x,.46,f+.104,1.23,.022,.012,"#849183");
  m.box(x,.92,f+.13,1.61,.06,.085,brass);
  for(const dx of [-.69,-.23,.23,.69])m.orb(x+dx,1.12,f+.10,.14,.14,.07,milk,0,14,7);
  carved(m,x,1.335,z,2.15,.065,1.35,.09,"#686e5c");
  for(const dx of [-.49,.49])m.lathe(x+dx,1.37,z,[[0,0],[.40,0],[.39,.046],[.30,.046],[.29,.021],[0,.021]],ink,22);
  const px=x-.48;
  m.lathe(px,1.407,z,[[0,0],[.28,0],[.37,.055],[.39,.37],[.405,.39],[.38,.413],[.344,.385],[.319,.30],[0,.30]],"#deb462",24);
  m.lathe(px,1.407,z,[[0,.32],[.337,.32]],"#b97746",24);
  for(const dx of [-.17,.09,.22])m.orb(px+dx,1.731,z+dx*.45,.116,.057,.10,dx<0?rose:olive,0,9,5);
  potMat(m,x-.82,z+.47);
  lid.lathe(0,0,0,[[0,0],[.41,0],[.40,.055],[.26,.125],[0,.128]],"#f4ce83",24);
  lid.orb(0,.172,0,.15,.115,.15,walnut);
  for(const sign of [-1,1])carved(m,px+sign*.423,1.71,z,.20,.075,.15,.035,walnut);
  vessel(m,x+.50,1.408,z,.315,.115,"#88634d");
  stroke(m,[[x+.71,1.49,z+.12],[x+.89,1.52,z+.25],[x+1.06,1.54,z+.41]],.07,walnut);
}
export function rangeHood(m,x,z){
  const row=(w,d,y)=>[[-w/2,y,0],[w/2,y,0],[w/2,y,d],[-w/2,y,d]].map(([a,b,c])=>[a+x,b,c+z]);
  const low=row(2.47,1.04,2.46),hi=row(1.08,.54,3.18);
  for(let i=0;i<4;i++){const j=(i+1)%4;m.tri(low[i],low[j],hi[i],cream);m.tri(low[j],hi[j],hi[i],cream);}
  carved(m,x,2.46,z+.52,2.52,.13,1.09,.08,olive);
  m.box(x,3.43,z+.245,1.08,.52,.51,cream);
}
export function toolRail(m,x,z){
  m.line([x-1.23,2.51,z],[x+1.23,2.51,z],.06,brass);
  for(let i=0;i<5;i++){
    const xx=x-1+i*.49;
    m.line([xx,2.51,z],[xx,2.33,z+.045],.027,brass);
    m.line([xx,2.35,z+.05],[xx,2.03,z+.076],.077,walnut);
    if(i===0||i===4){
      m.orb(xx,1.9,z+.09,.39,.39,.09,ink);
      m.orb(xx,1.9,z+.139,.32,.32,.033,"#687065");
    }else if(i===1){
      carved(m,xx,1.91,z+.09,.24,.30,.054,.026,oak);
      m.box(xx,1.91,z+.12,.025,.17,.008,walnut);
    }else if(i===2){
      m.orb(xx,1.91,z+.1,.27,.26,.12,brass,0,14,9);
      m.orb(xx,1.92,z+.159,.19,.18,.02,"#ad8c66",0,12,7);
    }else{
      m.orb(xx,1.91,z+.10,.30,.28,.059,"#9caca1",0,14,9);
      for(let j=0;j<7;j++)m.orb(xx+.085*Math.sin(j*2.4),1.91+.081*Math.cos(j*2.4),z+.133,.035,.035,.012,"#586c5f",0,7,4);
    }
  }
}
function chair(){
  const m=new Mesh();
  for(const s of [-1,1])for(const t of [-1,1])m.line([s*.31,.05,t*.30],[s*.25,.68,t*.24],.085,walnut);
  carved(m,0,.68,0,.76,.13,.72,.12,oak);
  carved(m,0,.775,0,.65,.10,.61,.10,sage);
  for(const dx of [-.28,0,.28])m.line([dx,.70,-.29],[dx,1.3,-.38],.06,walnut);
  carved(m,0,1.28,-.38,.73,.18,.13,.06,oak);
  return m;
}
export function dining(m,table,chairs){
  const {x,z}=table;
  m.lathe(x,.025,z,[[0,0],[1.60,0],[1.60,.013],[0,.013]],"#cfac85",48);
  for(let i=0;i<4;i++){const r=1.51-i*.086;m.lathe(x,.041,z,[[r,0],[r-.026,0]],i%2?"#e6c79c":"#af8665",48);}
  m.lathe(x,.047,z,[[0,0],[.55,0],[.6,.06],[.33,.17],[.19,.32],[.18,.84],[.48,.96],[0,.96]],walnut,28);
  m.lathe(x,1.0,z,[[0,0],[1.03,0],[1.10,.055],[1.10,.13],[1.04,.155],[0,.155]],oak,48);
  const y=1.161;
  for(let i=0;i<10;i++)for(let j=0;j<3;j++)m.box(x+(i-4.5)*.192,y,z+(j-1)*.19,.192,.012,.19,[milk,"#eac1a8","#d69484"][(i%2)+(j%2)]);
  tableSetting(m,x,y+.015,z);
  for(const sign of [-1,1])cup(m,x+sign*.69,y+.025,z-.41,sign<0?rose:sage);
  const seat=chair();for(const s of chairs)placed(m,seat,s.x,.02,s.z,s.angle);
}
export function refrigerator(m,door,s){
  const {x,z,w,d}=s;
  carved(m,x,1.34,z,w,2.6,d,.20,"#abbf9e");
  const f=z+d/2;
  carved(m,x,.57,f+.018,w-.06,1.0,.19,.077,"#c6d3af");
  carved(m,x,1.83,f+.02,w-.15,1.40,.055,.025,"#839482");
  for(const yy of [1.41,1.75,2.12]) {
    m.box(x,yy,f+.062,w-.23,.05,.10,milk);
    for(const dx of [-.40,.07,.41])m.orb(x+dx,yy+.14,f+.063,.15,.23,.075,dx>0?cream:rose,0,10,7);
  }
  // Upper door is modeled in hinge-local coordinates.
  const mid=w*.5-.04;
  carved(door,mid,1.84,.10,w-.06,1.53,.20,.085,"#c6d3af");
  for(const [mesh,xx,yy,zz] of [[door,w-.30,1.40,.235],[m,x+w*.5-.30,.85,f+.18]]){
    carved(mesh,xx,yy,zz,.105,.34,.10,.044,brass);
  }
  door.box(mid-.24,1.92,.209,.45,.54,.018,milk);
  door.box(mid-.24,2.12,.222,.41,.073,.015,rose);
  for(let row=0;row<3;row++){
    const yy=2.022-row*.109,left=mid-.412;
    door.box(left,yy,.227,.051,.051,.012,olive);
    door.box(left,yy,.236,.033,.033,.010,milk);
    if(row<2)stroke(door,[[left-.019,yy,.247],[left-.005,yy-.019,.247],[left+.030,yy+.022,.247]],.013,olive);
    stroke(door,[[left+.062,yy,.235],[left+.103,yy+.014,.235],[left+.129,yy-.006,.235],[left+.154,yy+.010,.235],[left+.20,yy+.002,.235]],.014,walnut);
    door.orb(left+.29,yy,.235,.052,row===0?.076:.053,.018,[cream,rose,sage][row],0,8,5);
  }
  for(let i=0;i<5;i++)door.orb(mid+.24+.066*Math.cos(i*1.257),2.21+.066*Math.sin(i*1.257),.22,.105,.105,.05,rose,0,9,5);
  door.orb(mid+.24,2.21,.25,.065,.065,.03,"#ecc56c");

}

