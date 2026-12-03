import {Mesh} from "./render.mjs";
import {paint,carved,placed,stroke,vessel} from "./miniatures.mjs";

const {milk,cream,sage,olive,oak,walnut,brass,rose,yolk}=paint;
const red="#cc5944",lightRed="#eb8262",blue="#789aad",glass="#b1c8c1",leaf="#587d53";
const models=new Map();
function copy(m,key,x,y,z,build,angle=0){
  if(!models.has(key)){const part=new Mesh();build(part);models.set(key,part);}
  placed(m,models.get(key),x,y,z,angle);
}
function plate(m,x,y,z){
  copy(m,"blue rim plate",x,y,z,p=>{
    p.lathe(0,0,0,[[0,0],[.23,0],[.35,.043],[.392,.077],[.394,.087],[.35,.087],[.28,.052],[0,.042]],milk,26);
    p.lathe(0,0,0,[[.386,.087],[.367,.089]],blue,26);
  });
}
function jar(m,x,y,z,kind){
  const h=[.42,.34,.51][kind],r=.128;
  copy(m,"seasoning"+kind,x,y,z,p=>{
    p.lathe(0,0,0,[[0,0],[r,0],[r+.009,.034],[r,h-.096],[.095,h-.071],[.095,h-.04],[0,h-.04]],[rose,"#b7bf94",cream][kind],14);
    p.lathe(0,0,0,[[0,h-.08],[.113,h-.08],[.113,h],[0,h]],walnut,14);
    p.box(0,h*.49,r+.005,.16,.105,.012,milk);
    p.box(0,h*.48,r+.014,.093,.018,.009,olive);
  });
}
function basket(m,x,y,z,r){
  const profile=[[0,0],[r*.68,0],[r*.80,.06],[r,.28],[r,.31],[r*.93,.31],[r*.71,.07],[0,.06]];
  m.lathe(x,y,z,profile,"#bc8e5f",20);
  for(const h of [.11,.18,.25,.31]){
    const radius=r*(.75+.25*h/.31);
    m.lathe(x,y,z,[[radius,h-.01],[radius+.016,h],[radius,h+.018]],"#e2b77f",20);
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,cs=Math.cos(a),sn=Math.sin(a);
    m.line([x+.76*r*cs,y+.047,z+.76*r*sn],[x+r*cs,y+.31,z+r*sn],.023,oak);
  }
  stroke(m,Array.from({length:19},(_,i)=>{const a=Math.PI*i/18;return [x+r*Math.cos(a),y+.26+.44*Math.sin(a),z-.055];}),.042,walnut);
}
function tomato(m,x,y,z,r){
  m.orb(x,y+r*.8,z,r*2,r*1.67,r*2,red,0,14,8);
  for(let i=0;i<5;i++){const a=i*1.257;m.tri([x,y+1.68*r,z],[x+.13*r,y+r*1.61,z+.16*r],[x+Math.cos(a)*r*.62,y+1.50*r,z+Math.sin(a)*r*.62],leaf);}
}
export function produce(m,x,y,z){
  basket(m,x,y,z,.44);
  for(const [dx,dz] of [[-.20,.10],[.06,.18],[-.10,-.15]])tomato(m,x+dx,y+.17,z+dz,.143);
  const bx=x+.17,bz=z-.14;
  m.orb(bx,y+.40,bz,.17,.27,.15,sage,0,9,5);
  for(let i=0;i<6;i++)m.orb(bx+.105*Math.sin(i*2.4),y+.5+.046*(i%2),bz+.10*Math.cos(i*2.4),.24,.215,.22,i%2?leaf:olive,0,9,6);
}
export function pantryCart(m,s){
  const {x,z,w,d}=s;
  for(const side of [-1,1])for(const end of [-1,1]){
    const xx=x+side*(w/2-.11),zz=z+end*(d/2-.12);
    m.orb(xx,.137,zz,.154,.22,.21,"#675f4e",0,12,7);
    carved(m,xx,.72,zz,.089,1.15,.088,.025,walnut);
  }
  for(const y of [.265,1.17]){
    carved(m,x,y,z,w,.102,d,.07,oak);
    for(const a of [-1,1])m.box(x,y+.074,z+a*(d/2-.041),w,.10,.073,walnut);
  }
  stroke(m,[[x-w*.38,1.22,z+d*.47],[x-w*.38,1.40,z+d*.48],[x+w*.38,1.40,z+d*.48],[x+w*.38,1.22,z+d*.47]],.069,brass);
  m.orb(x,.58,z-.30,.71,.57,.57,cream,-.075,14,9);
  carved(m,x,.84,z-.30,.53,.074,.15,.035,walnut);
  m.box(x+w*.28,.59,z-.30,.034,.22,.29,sage);
  for(let i=0;i<4;i++)m.orb(x-.18+.13*(i%3),.43+i*.036,z+.35+.117*(i%2),.30,.23,.26,i%2?oak:"#bc975f",.15*i,10,6);
  const y=1.226;
  const ex=x+.08,ez=z+.22;
  carved(m,ex,y+.06,ez,.89,.14,.59,.068,"#92a98e");
  for(let a=0;a<3;a++)for(let b=0;b<2;b++){
    const xx=ex+(a-1)*.271,zz=ez+(b-.5)*.26;
    m.lathe(xx,y+.093,zz,[[.128,0],[.14,.034],[.111,.039],[.098,.004]],"#bdcbb1",12);
    if(a!==2||b!==0)m.orb(xx,y+.207,zz,.222,.287,.224,(a+b)%2?cream:milk,0,14,9);
  }
  const bx=x-.23,bz=z-.46;
  m.lathe(bx,y,bz,[[0,0],[.14,0],[.152,.05],[.152,.33],[.087,.43],[.082,.54],[.094,.55],[.093,.58],[0,.58]],glass,18);
  m.lathe(bx,y,bz,[[.151,.055],[.155,.30],[.146,.345]],milk,18);
  m.lathe(bx,y,bz,[[0,.57],[.10,.57],[.10,.625],[0,.625]],blue,18);
  carved(m,x+.17,y+.079,z-.42,.43,.153,.43,.052,"#92ad92");
  carved(m,x+.17,y+.158,z-.42,.45,.045,.45,.05,milk);
  m.box(x+.17,y+.185,z-.42,.12,.012,.40,rose);
}
function checked(m,x,y,z,w,d,rows,cols,vertical=false){
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const c=[milk,"#b9cbd0",blue][i%2+j%2],xx=x+((i+.5)/cols-.5)*w;
    if(vertical)m.box(xx,y-(j+.5)/rows*d,z,w/cols,.001+d/rows,.014,c);
    else m.box(xx,y,z+((j+.5)/rows-.5)*d,w/cols,.012,d/rows,c);
  }
}
function herb(m,x,y,z,mint){
  vessel(m,x,y,z,.18,.29,mint?milk:rose);
  for(let i=0;i<3;i++){
    const xx=x+(i-1)*.077,zz=z+.067*Math.cos(i*2.5),base=y+.19;
    m.line([x,base,z],[xx,base+.45+.10*(i%2),zz],.021,leaf);
    for(let j=0;j<4;j++){
      const sign=j%2?1:-1,yy=base+.17+j*.087;
      const start=[xx,yy,zz],tip=[xx+sign*(mint?.15:.18),yy+(mint?.13:.066),zz+.04];
      const mid=[(tip[0]+xx)/2,yy+.076,zz+.018];
      const rim=mint?[[.18,.024],[.35,.044],[.42,.025],[.60,.047],[.69,.024],[.82,.026]]:[[.22,.061],[.54,.082],[.77,.048]];
      const side=(t,width)=>[xx+(tip[0]-xx)*t,yy+(tip[1]-yy)*t,zz+.04*t+width];
      const edge=[start,...rim.map(v=>side(...v)),tip,...rim.slice().reverse().map(([t,w])=>side(t,-w))];
      edge.forEach((pt,k)=>m.tri(mid,pt,edge[(k+1)%edge.length],j%2?(mint?olive:leaf):sage,true));
    }
  }
}
export function washing(m,x,z){
  herb(m,x-1.42,1.73,-4.89,false);herb(m,x-.94,1.73,-4.89,true);
  const bx=x+.34;
  m.lathe(bx,1.73,-4.89,[[0,0],[.12,0],[.14,.05],[.14,.27],[.085,.34],[.077,.40],[.068,.40]],glass,16);
  for(let i=0;i<5;i++){
    const dx=(i-2)*.065,dz=.066*Math.cos(i*2);
    stroke(m,[[bx+dx*.2,2.01,-4.89],[bx+dx*.4,2.21,-4.89+dz],[bx+dx,2.45+.05*(i%3),-4.89+dz]],.039,i%2?leaf:olive);
  }
  checked(m,x-.95,1.33,z+.64,.52,.29,3,5);
  checked(m,x-.95,1.33,z+.81,.52,.37,4,5,true);
  for(const dz of [-.22,.22])m.line([x+.95,1.46,z+dz],[x+1.59,1.46,z+dz],.036,brass);
  for(let i=0;i<3;i++)plate(m,x-1.34,1.319+i*.062,z-.13);
}
export function preparation(m,x,z){
  const y=1.32,bx=x-.90;
  carved(m,bx,y+.032,z+.12,.96,.07,.79,.1,oak);
  carved(m,bx+.53,y+.033,z+.12,.22,.063,.20,.05,walnut);
  const tx=bx-.15,tz=z+.18;
  m.orb(tx,y+.19,tz,.39,.27,.39,red,0,16,9);
  m.lathe(tx,y+.26,tz,[[0,0],[.177,0],[.177,.022],[0,.022]],lightRed,22);
  for(let i=0;i<6;i++){const a=i*1.048;m.orb(tx+.103*Math.cos(a),y+.284,tz+.103*Math.sin(a),.047,.013,.027,cream,0,8,4);}
  tomato(m,bx+.20,y+.07,z-.05,.131);
  m.box(bx,y+.073,z+.42,.41,.025,.085,"#aab9b6");m.box(bx+.30,y+.082,z+.42,.20,.052,.09,walnut);
  for(let i=0;i<2;i++)vessel(m,bx+i*.46,y,z-.46,.17,.109,i?sage:rose);
  plate(m,x+1.04,y,z+.17);
  for(let i=0;i<3;i++)m.orb(x+1.11+i*.047,y+.076,z+.09,.091,.037,.062,i%2?olive:leaf,0,8,5);
}
export function seasonings(m,x,z){
  for(let i=0;i<3;i++)jar(m,x+.64+i*.31,1.32,z-.53,i);
}
export function potMat(m,x,z){
  checked(m,x,1.381,z,.47,.31,3,5);
}
export function mealSamples(m,x,z){
  const y=1.32;
  for(const side of [-1,1]){
    const xx=x+side*.52;
    plate(m,xx,y,z+.21);
    for(let i=0;i<8;i++)m.orb(xx+.102*Math.sin(i*2.4),y+.098+.018*(i%3),z+.21+.089*Math.cos(i*2.4),.14,.09,.117,side===1?"#c89869":"#f4e8c8",0,9,5);
    m.box(xx,y+.023,z+.54,.28,.034,.13,side<0?blue:rose);
  }
  carved(m,x-.69,y+.071,z-.40,.56,.14,.38,.055,sage);
  m.lathe(x-.69,y+.14,z-.42,[[0,0],[.207,0],[.207,.041],[0,.041]],milk,18);
  m.box(x-.68,y+.076,z-.20,.23,.055,.012,"#5d766d");
  carved(m,x+.61,y+.025,z-.40,.63,.054,.37,.036,walnut);
  m.box(x+.61,y+.059,z-.40,.55,.013,.30,milk);
  for(let i=0;i<3;i++)m.box(x+.62,y+.069,z-.46+i*.061,.35-i*.033,.007,.013,blue);
  m.box(x+.61,y+.081,z-.554,.18,.04,.068,brass);
}
export function tableSetting(m,x,y,z){
  const jugX=x-.02,jugZ=z-.42;
  m.lathe(jugX,y,jugZ,[[0,0],[.14,0],[.20,.07],[.18,.36],[.129,.43],[.14,.49],[.12,.49],[.114,.42]],glass,20);
  stroke(m,[[jugX+.14,y+.36,jugZ],[jugX+.29,y+.40,jugZ],[jugX+.30,y+.22,jugZ],[jugX+.16,y+.13,jugZ]],.044,glass);
  m.tri([jugX-.12,y+.45,jugZ-.05],[jugX-.23,y+.52,jugZ],[jugX-.11,y+.46,jugZ+.06],glass);
  m.line([jugX-.04,y+.09,jugZ+.187],[jugX-.068,y+.29,jugZ+.159],.018,milk);
  basket(m,x+.06,y,z+.40,.29);
  for(let i=0;i<3;i++){
    const xx=x-.083+i*.134,zz=z+.38+(i%2)*.077;
    m.orb(xx,y+.279,zz,.188,.20,.31,i%2?"#d7a368":"#e5b979",-.19,12,7);
    for(let j=0;j<2;j++)m.box(xx,y+.371,zz-.03+j*.075,.076,.011,.023,cream);
  }
  for(const s of [-1,1]){
    const xx=x+s*.68;plate(m,xx,y,z);
    m.line([xx+s*.005,y+.02,z+.38],[xx+s*.005,y+.025,z+.63],.026,walnut);
    m.orb(xx,y+.029,z+.354,.067,.022,.11,brass,0,10,5);
  }
}
export function sideboard(m,s){
  const {x,z,w,d}=s;
  for(const dx of [-.36,.36])for(const dz of [-.64,.64])m.box(x+dx,.16,z+dz,.10,.29,.10,walnut);
  carved(m,x,.55,z,w,.69,d,.076,sage);carved(m,x,.93,z,w+.07,.105,d+.06,.072,oak);
  for(const k of [-1,1]){m.box(x+w*.5,.55,z+k*d*.24,.055,.49,.69,cream);m.orb(x+w*.5+.057,.60,z+k*.17,.086,.074,.074,brass);}
  for(let i=0;i<4;i++)vessel(m,x,.995+.063*i,z+.47,.265,.154,i%2?milk:blue);
  const book=new Mesh();
  for(const sign of [-1,1]){
    const page=(u,v)=>[sign*u,.042+Math.sin(Math.PI*u/.46)*.048+u*.09,v];
    book.box(sign*.229,.019,0,.46,.042,.59,rose);
    for(let i=0;i<6;i++){
      const a=i*.46/6,b=(i+1)*.46/6;
      book.tri(page(a,-.28),page(b,-.28),page(a,.28),milk,true);
      book.tri(page(b,-.28),page(b,.28),page(a,.28),milk,true);
    }
    if(sign>0){for(let i=0;i<4;i++)stroke(book,[page(.08,-.16+i*.080),page(.21,-.16+i*.080),page(.37-i*.023,-.16+i*.080)].map(([a,b,c])=>[a,b+.007,c]),.014,walnut);}
    else {book.orb(-.24,.126,.01,.21,.022,.24,red,0,14,6);book.orb(-.24,.14,-.089,.08,.014,.061,leaf);}
  }
  placed(m,book,x+.03,.99,z-.32,1.26);
}

