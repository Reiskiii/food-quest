export const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
export const sub=(a,b)=>a.map((x,i)=>x-b[i]);
export const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
export function cameraBasis(target,yaw,pitch) {
  const back=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
  const right=unit(cross([0,1,0],back));
  return {target,back,right,up:cross(back,right)};
}
export function orthoCamera({target,back,right,up},width,height) {
  const axes=[right.map(v=>v/width),up.map(v=>v/height),back.map(v=>-v/35)];
  const offset=axes.map(axis=>-dot(axis,target));
  return new Float32Array([
    axes[0][0],axes[1][0],axes[2][0],0,axes[0][1],axes[1][1],axes[2][1],0,
    axes[0][2],axes[1][2],axes[2][2],0,...offset,1
  ]);
}
export function rayBox(origin,direction,min,max) {
  let enter=0,exit=Infinity;
  for(let i=0;i<3;i++) {
    if(Math.abs(direction[i])<1e-8) {
      if(origin[i]<min[i]||origin[i]>max[i]) return Infinity;
      continue;
    }
    const a=(min[i]-origin[i])/direction[i],b=(max[i]-origin[i])/direction[i];
    enter=Math.max(enter,Math.min(a,b));
    exit=Math.min(exit,Math.max(a,b));
    if(enter>exit) return Infinity;
  }
  return enter;
}

export function kitchenHalfHeight(aspect,yaw,pitch) {
  const halfX=7.18,halfZ=5.51;
  const horizontal=halfX*Math.cos(yaw)+halfZ*Math.sin(yaw);
  const depth=halfX*Math.sin(yaw)+halfZ*Math.cos(yaw);
  const vertical=depth*Math.sin(pitch)+2.30*Math.cos(pitch);
  return Math.max(horizontal/(.945*aspect),vertical/.80);
}
