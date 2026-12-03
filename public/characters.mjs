import {Mesh} from "./render.mjs";
import {stroke} from "./miniatures.mjs";

function shape(m,levels,color,sides=30){
  const rings=levels.map(([y,rx,rz,cx=0,cz=0])=>Array.from({length:sides},(_,i)=>{
    const a=i/sides*2*Math.PI;return [cx+rx*Math.cos(a),y,cz+rz*Math.sin(a)];
  }));
  for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
    const k=(j+1)%sides,a=rings[i-1],b=rings[i];
    m.tri(a[j],b[j],b[k],color);m.tri(a[j],b[k],a[k],color);
  }
}
export function cast(){
  const liu=new Mesh(),leg=new Mesh(),arm=new Mesh(),egg=new Mesh(),steam=new Mesh();
  const fur="#fffaf0",black="#2e2c2c",shell="#fae6bd",cream="#ffefcf",yolk="#f4b534",brown="#633f28";
  shape(liu,[[.36,.02,.02],[.39,.28,.23],[.47,.40,.30],[.58,.45,.35],[.77,.47,.36],[1.03,.44,.32],[1.32,.42,.30,0,.01],[1.49,.40,.29,0,.04],[1.56,.34,.26],[1.59,.23,.20],[1.60,.01,.01]],fur,36);
  for(const s of [-1,1]){
    shape(liu,[[1.43,.172,.19,s*.246],[1.53,.157,.158,s*.255],[1.66,.115,.122,s*.285],[1.76,.072,.080,s*.30],[1.81,.028,.039,s*.309],[1.817,.003,.004,s*.309]],fur,22);
    liu.orb(s*.286,1.342,.225,.072,.085,.070,black,0,16,9);
  }
  liu.orb(0,1.353,.279,.50,.34,.49,fur,0,24,12);
  liu.orb(0,1.35,.476,.345,.291,.292,black,0,28,16);
  liu.orb(-.058,1.42,.596,.046,.026,.014,"#655f58",0,10,6);
  liu.orb(0,.56,-.339,.28,.29,.28,fur,0,18,12);
  leg.orb(0,.23,0,.123,.38,.134,black,0,14,9);
  leg.orb(0,.09,.042,.19,.15,.233,black,0,18,9);
  arm.orb(0,.81,0,.138,.44,.152,black,.08,16,10);
  arm.orb(.012,.61,.012,.15,.16,.16,black,0,12,9);
  const center=.60,rx=.428,ry=.475,rz=.377,segments=48;
  egg.orb(0,center,.048,.827,.912,.72,yolk,0,36,22);
  // Draw the bottom of the yolk inward behind the thicker, scalloped lower shell.
  for(let i=0;i<egg.values.length;i+=6){
    const t=Math.max(0,Math.min(1,(.63-egg.values[i+1])/.14));
    egg.values[i+2]-=t*.085;
  }
  // Shell meridians frame the yolk. At the sides and back they join at the crown.
  const point=(angle,latitude,r=1)=>[r*rx*Math.cos(latitude)*Math.sin(angle),center+r*ry*Math.sin(latitude),r*rz*Math.cos(latitude)*Math.cos(angle)];
  const border=a=>{
    const front=Math.cos(a);
    return front<=.32 ? Math.PI/2-.002 : -.10+1.70*(1-Math.pow((front-.32)/.68,.55));
  };
  function surface(bottom,top,glaze,rows){
    for(let i=0;i<segments;i++){
      const a=i*2*Math.PI/segments,b=(i+1)*2*Math.PI/segments;
      for(let j=0;j<rows;j++){
        const v=j/rows,q=(j+1)/rows;
        const sample=(angle,t)=>point(angle,bottom(angle,i+(angle===b?1:0))*(1-t)+top(angle,i+(angle===b?1:0))*t);
        const p=sample(a,v),s=sample(b,v),u=sample(b,q),t=sample(a,q);
        egg.tri(p,s,u,glaze);egg.tri(p,u,t,glaze);
      }
    }
  }
  const jag=(a,i)=>-.16+.08*(i%4===2?1:i%4===0?-1:0);
  surface(()=>-1.56,jag,shell,10);
  for(let i=0;i<segments;i++){
    const a=i*2*Math.PI/segments,b=(i+1)*2*Math.PI/segments,p=point(a,jag(a,i)),q=point(b,jag(b,i+1)),u=point(a,jag(a,i),.94),v=point(b,jag(b,i+1),.94);
    egg.tri(p,q,v,cream);egg.tri(p,v,u,cream);
  }
  // The hood uses a recessed lower edge across the back and a tall arch over the face.
  const hoodBottom=a=>Math.cos(a)<.32?-.255:Math.max(-.25,1.41-border(a));
  surface(hoodBottom,()=>1.57,cream,14);
  for(const s of [-1,1]){
    egg.orb(s*.139,.716,.365,.061,.088,.05,brown,0,16,9);
    egg.orb(s*.226,.631,.337,.112,.066,.032,"#ed9672",0,14,8);
    stroke(egg,[[s*.105,.817,.323],[s*.14,.833,.321],[s*.178,.818,.309]],.022,brown);
    egg.orb(s*.167,.126,.022,.187,.19,.213,shell,0,14,9);
  }
  egg.orb(0,.629,.391,.062,.074,.038,"#925726",0,14,9);
  egg.orb(-.23,.494,.30,.127,.21,.136,shell,-.40,16,10);
  const gx=.345,gy=.748,gz=.353;
  stroke(egg,[[gx-.031,.38,gz],[gx,gy-.105,gz]],.056,"#a07143");
  for(let i=0;i<28;i++){
    const p=t=>[gx+.129*Math.cos(t),gy+.144*Math.sin(t),gz];
    egg.line(p(2*Math.PI*i/28),p(2*Math.PI*(i+1)/28),.038,"#a17549");
  }
  stroke(egg,[[gx-.072,gy+.048,gz],[gx-.045,gy+.088,gz],[gx-.013,gy+.10,gz]],.013,"#fff3d8");
  egg.orb(.313,.48,.306,.148,.167,.149,shell,0,16,9);
  stroke(steam,Array.from({length:12},(_,i)=>[.044*Math.sin(i*.49),i*.023,0]),.023,"#fff0d4");
  return {liu,leg,arm,egg,steam};
}

