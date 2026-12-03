import {cross,sub,unit,dot} from "./math.mjs";

const sun=unit([-0.46,0.87,0.38]);
const colors=new Map();
function rgb(hex) {
  if(!colors.has(hex)) colors.set(hex,[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16)/255));
  return colors.get(hex);
}

export class Mesh {
  constructor(){this.values=[];}
  tri(a,b,c,hex,flat=false) {
    const normal=unit(cross(sub(b,a),sub(c,a)));
    const light=flat?1:0.79+0.21*Math.max(dot(normal,sun),0);
    const color=rgb(hex).map(v=>v*light);
    for(const p of [a,b,c]) this.values.push(...p,...color);
  }
  box(x,y,z,w,h,d,color) {
    const p=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]
      .map(([a,b,c])=>[x+a*w/2,y+b*h/2,z+c*d/2]);
    for(const [a,b,c,e] of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]]) {
      this.tri(p[a],p[b],p[c],color);
      this.tri(p[a],p[c],p[e],color);
    }
  }
  lathe(x,y,z,profile,color,segments=16) {
    const rings=profile.map(([radius,height]) => Array.from({length:segments},(_,i) => {
      const angle=i*Math.PI*2/segments;
      return [x+radius*Math.cos(angle),y+height,z+radius*Math.sin(angle)];
    }));
    for(let row=0;row<rings.length-1;row++) {
      for(let side=0;side<segments;side++) {
        const next=(side+1)%segments;
        const a=rings[row][side],b=rings[row][next],c=rings[row+1][next],d=rings[row+1][side];
        if(profile[row][0]>0)this.tri(a,c,b,color);
        if(profile[row+1][0]>0)this.tri(a,d,c,color);
      }
    }
  }
  orb(x,y,z,w,h,d,color,tilt=0,segments=12,rings=7,flat=false) {
    const point=(row,col)=>{
      const lat=row/rings*Math.PI,lon=col/segments*Math.PI*2;
      const a=Math.sin(lat)*Math.cos(lon)*w/2,b=Math.cos(lat)*h/2;
      return [x+a*Math.cos(tilt)-b*Math.sin(tilt),y+a*Math.sin(tilt)+b*Math.cos(tilt),z+Math.sin(lat)*Math.sin(lon)*d/2];
    };
    for(let i=0;i<rings;i++) for(let j=0;j<segments;j++) {
      const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
      if(i!==rings-1)this.tri(a,c,b,color,flat);
      if(i!==0)this.tri(a,d,c,color,flat);
    }
  }
  line(a,b,width,color) {
    const axis=unit(sub(b,a)),side=unit(cross(axis,Math.abs(axis[1])>0.9?[1,0,0]:[0,1,0]));
    const up=cross(axis,side);
    const p=[a,b].map(point=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([s,t])=>point.map((v,i)=>v+(s*side[i]+t*up[i])*width/2)));
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      this.tri(p[0][j],p[0][k],p[1][j],color);
      this.tri(p[1][j],p[0][k],p[1][k],color);
    }
  }
}

export function makeRenderer(canvas) {
  const gl=canvas.getContext("webgl",{alpha:false,antialias:true});
  if(!gl) throw Error("设备无法启用 WebGL。");
  const compile=(type,source)=>{
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const program=gl.createProgram();
  gl.attachShader(program,compile(gl.VERTEX_SHADER,
    "attribute vec3 p; attribute vec3 c; uniform mat4 view; varying vec3 color; void main(){color=c; gl_Position=view*vec4(p,1.0);}"));
  gl.attachShader(program,compile(gl.FRAGMENT_SHADER,
    "precision mediump float; varying vec3 color; void main(){gl_FragColor=vec4(color,1.0);}"));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const p=gl.getAttribLocation(program,"p"),c=gl.getAttribLocation(program,"c"),view=gl.getUniformLocation(program,"view");
  gl.enableVertexAttribArray(p);
  gl.enableVertexAttribArray(c);
  const dynamic=gl.createBuffer();
  function upload(mesh,buffer=gl.createBuffer(),usage=gl.STATIC_DRAW){
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.values),usage);
    return {buffer,count:mesh.values.length/6};
  }
  return {
    upload,
    draw(matrix,parts,actors){
      const dpr=Math.min(devicePixelRatio||1,2);
      const w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      gl.viewport(0,0,w,h);
      gl.clearColor(0.98,0.968,0.941,1);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(view,false,matrix);
      for(const part of [...parts,upload(actors,dynamic,gl.DYNAMIC_DRAW)]){
        gl.bindBuffer(gl.ARRAY_BUFFER,part.buffer);
        gl.vertexAttribPointer(p,3,gl.FLOAT,false,24,0);
        gl.vertexAttribPointer(c,3,gl.FLOAT,false,24,12);
        gl.drawArrays(gl.TRIANGLES,0,part.count);
      }
    }
  };
}
