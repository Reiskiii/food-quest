import {Mesh} from "./render.mjs";

export const paint={milk:"#fff3d9",cream:"#f2dfba",sage:"#a8ba91",olive:"#718868",oak:"#ca9868",walnut:"#966846",brass:"#c99e65",rose:"#d89882",yolk:"#efb444",ink:"#383431",mint:"#bdc9a9"};

// A beveled rectangular solid built from four rounded horizontal sections.
export function carved(m,x,y,z,w,h,d,r,c) {
  const radius=Math.min(r,w*.24,d*.24), bevel=Math.min(radius*.6,h*.35);
  const ring=(level,inset)=>{
    const points=[];
    for(let k=0;k<4;k++){
      const sx=k===0||k===3?1:-1,sz=k<2?1:-1;
      const cx=x+sx*(w/2-radius),cz=z+sz*(d/2-radius);
      for(let j=0;j<=4;j++){
        const a=(k+j/4)*Math.PI/2;
        points.push([cx+(radius-inset)*Math.cos(a),y+level,cz+(radius-inset)*Math.sin(a)]);
      }
    }
    return points;
  };
  const rings=[ring(-h/2,bevel),ring(-h/2+bevel,0),ring(h/2-bevel,0),ring(h/2,bevel)];
  for(let i=0;i<rings[0].length;i++){
    const j=(i+1)%rings[0].length;
    m.tri([x,y+h/2,z],rings[3][j],rings[3][i],c);
    m.tri([x,y-h/2,z],rings[0][i],rings[0][j],c);
    for(let k=1;k<4;k++){
      const a=rings[k-1],b=rings[k];
      m.tri(a[i],b[i],b[j],c);m.tri(a[i],b[j],a[j],c);
    }
  }
}
export function placed(target,source,x,y,z,angle=0){
  const cs=Math.cos(angle),sn=Math.sin(angle),v=source.values;
  for(let i=0;i<v.length;i+=6)target.values.push(x+cs*v[i]+sn*v[i+2],y+v[i+1],z-sn*v[i]+cs*v[i+2],v[i+3],v[i+4],v[i+5]);
}
export function stroke(m,points,r,c){
  for(let i=1;i<points.length;i++)m.line(points[i-1],points[i],r,c);
}
export function vessel(m,x,y,z,r,h,c){
  m.lathe(x,y,z,[[0,0],[r*.66,0],[r*.84,h*.13],[r,h*.88],[r,h],[r*.91,h],[r*.77,h*.25],[0,h*.22]],c,20);
}
export function cup(m,x,y,z,c){
  vessel(m,x,y,z,.15,.225,c);
  m.lathe(x,y,z,[[.139,.187],[0,.187]],"#865b40",18);
  const arc=Array.from({length:13},(_,i)=>{const t=-1.65+3.3*i/12;return [x+.12+.112*Math.cos(t),y+.125+.074*Math.sin(t),z];});
  stroke(m,arc,.034,c);
}
export function plant(m,x,y,z,k=1){
  const p=new Mesh();vessel(p,0,0,0,.28,.44,paint.rose);
  p.lathe(0,.39,0,[[0,0],[.25,0]],"#755c44");
  for(let i=0;i<8;i++){
    const a=i*2.4,dx=Math.cos(a)*.25,dz=Math.sin(a)*.25,h=.58+(i%3)*.11;
    p.line([0,.37,0],[dx,h,dz],.027,paint.olive);
    p.orb(dx,h+.09,dz,.21,.44,.16,i%2?paint.olive:paint.sage,-dx*2.8,10,6);
  }
  for(let i=0;i<p.values.length;i+=6)for(let j=0;j<3;j++)p.values[i+j]*=k;
  placed(m,p,x,y,z);
}
export function cabinetry(m,x,z,w,d,color){
  carved(m,x,.12,z,w-.16,.2,d-.12,.065,paint.walnut);
  carved(m,x,.69,z,w,1.03,d,.08,color);
  for(const sign of [-1,1]){
    const xx=x+sign*w*.25,front=z+d/2;
    carved(m,xx,.65,front,w*.46,.78,.075,.035,paint.olive);
    carved(m,xx,.65,front+.036,w*.46-.07,.7,.058,.025,color);
    m.orb(xx-sign*w*.14,.89,front+.1,.10,.095,.095,paint.brass);
  }
  carved(m,x,1.25,z,w+.06,.14,d+.055,.085,paint.oak);
}

