import {stations,solids,fridgePose,interactions,stationDistance,canStand,route} from "./world-layout.mjs";
import {clamp,cameraBasis,orthoCamera,kitchenHalfHeight,sub,dot,rayBox} from "./math.mjs";
import {makeRenderer} from "./render.mjs";
import {kitchenArt} from "./kitchen-art.mjs";

import {cast} from "./characters.mjs";

export function startKitchen({open,nearby,message,paused,canceled}){
  const canvas=document.querySelector("#world");
  const renderer=makeRenderer(canvas,solids);
  const art=kitchenArt(),ground=renderer.upload(art.m),door=renderer.upload(art.door);
  const curtain=renderer.upload(art.curtain),lid=renderer.upload(art.lid);
  const actor=Object.fromEntries(Object.entries(cast()).map(([name,mesh])=>[name,renderer.upload(mesh)]));
  const stove=stations.find(s=>s.id==="stove");
  const keys=new Set(),pointers=new Map();
  const player={x:-.48,z:2.68,angle:.40,moving:false,running:false};
  const detective={x:player.x-1.05*Math.sin(player.angle),z:player.z-1.05*Math.cos(player.angle),angle:player.angle};
  const trail=[{x:player.x,z:player.z}];
  const initial={yaw:.68,pitch:.59,zoom:1};
  const camera={...initial},target=[0,1.66,0];
  let pending=null,doorAngle=0,doorUntil=0;
  const pose={kind:"idle",until:0};
  const joystick=document.querySelector("#joystick");
  const stick={x:0,z:0,id:null};
  const label=document.createElement("button");
  label.className="station-label";
  label.type="button";
  label.hidden=true;
  document.querySelector("#map-labels").append(label);
  let near=null,path=[],goal=null,basis,width=10,height=8,last=performance.now(),now=0,gesture=false;
  function travel(s){
    if(stationDistance(player.x,player.z,s)<=0.95){
      interact(s);
      return;
    }
    const next=route(player,s,s);
    if(next?.length){path=next;goal=s;}
    else if(next)interact(s);
    else message("这条路暂时走不通。");
  }
  function interact(s){
    if(pending||paused())return;
    keys.clear();path=[];goal=null;
    pose.kind="interact";pose.until=now+.65;
    if(s.id==="fridge")doorUntil=now+2.2;
    if(s.id==="stove")stoveSteamUntil=now+3.2;
    pending={station:s,time:now+.54};
  }
  let stoveSteamUntil=0;
  label.onclick=()=>{if(near)interact(near);};
  addEventListener("keydown",event=>{
    if(paused()||pending||event.metaKey||event.ctrlKey||event.altKey)return;
    const key=event.key.toLowerCase();
    if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","shift","f","e"].includes(key)){
      event.preventDefault();
      keys.add(key);
      if((key==="e"||key==="f")&&near&&!event.repeat)interact(near);
    }
  });
  addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
  addEventListener("blur",()=>{keys.clear();pointers.clear();stick.x=0;stick.z=0;stick.id=null;});
  canvas.addEventListener("contextmenu",e=>e.preventDefault());
  canvas.addEventListener("wheel",e=>{
    if(paused())return;
    e.preventDefault();
    camera.zoom=clamp(camera.zoom*Math.exp(e.deltaY*0.001),0.46,1.5);
  },{passive:false});

  function pick(clientX,clientY){
    const rect=canvas.getBoundingClientRect();
    const x=(2*(clientX-rect.left)/rect.width-1)*width;
    const y=(1-2*(clientY-rect.top)/rect.height)*height;
    const origin=basis.target.map((v,i)=>v+basis.right[i]*x+basis.up[i]*y+basis.back[i]*25);
    const dir=basis.back.map(v=>-v);
    const depth=-origin[1]/dir[1];
    let clicked=null,best=depth;
    for(const s of solids){
      const d=rayBox(origin,dir,[s.x-s.w/2,0,s.z-s.d/2],[s.x+s.w/2,s.y,s.z+s.d/2]);
      if(d<best){clicked=s;best=d;}
    }
    if(clicked){if(interactions.includes(clicked))travel(clicked);return;}
    const point={x:origin[0]+dir[0]*depth,z:origin[2]+dir[2]*depth};
    if(canStand(point.x,point.z)){
      const next=route(player,point);
      if(next){if(goal)canceled();path=next;goal=null;}
    }
  }
  canvas.addEventListener("pointerdown",e=>{
    if(paused() || (e.pointerType==="mouse" && e.button!==0 && e.button!==2))return;
    if(!pointers.size)gesture=false;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,orbit:true,button:e.button});
    if(pointers.size>1)gesture=true;
  });
  canvas.addEventListener("pointermove",e=>{
    const p=pointers.get(e.pointerId);
    if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(pointers.size===2){
      const other=[...pointers.values()].find(point=>point!==p);
      const old=Math.hypot(p.x-other.x,p.y-other.y);
      const next=Math.hypot(e.clientX-other.x,e.clientY-other.y);
      if(next>10&&old>10)camera.zoom=clamp(camera.zoom*old/next,0.46,1.5);
    }else if(p.orbit&&(gesture||Math.hypot(e.clientX-p.sx,e.clientY-p.sy)>5)){
      camera.yaw=clamp(camera.yaw-dx*.006,.18,1.24);
      camera.pitch=clamp(camera.pitch+dy*0.006,0.43,.88);
      gesture=true;
    }
    p.x=e.clientX;p.y=e.clientY;
  });
  canvas.addEventListener("pointerup",e=>{
    const p=pointers.get(e.pointerId);
    if(p&&!gesture&&p.button===0&&Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<7&&basis)pick(e.clientX,e.clientY);
    pointers.delete(e.pointerId);
  });
  for(const type of ["pointercancel","lostpointercapture"])canvas.addEventListener(type,e=>pointers.delete(e.pointerId));
  function moveStick(e){
    if(stick.id!==e.pointerId)return;
    const rect=joystick.getBoundingClientRect();
    const dx=e.clientX-rect.left-rect.width/2, dz=e.clientY-rect.top-rect.height/2;
    const scale=Math.max(32,Math.hypot(dx,dz));
    stick.x=dx/scale;stick.z=dz/scale;
    joystick.firstElementChild.style.transform="translate("+stick.x*27+"px,"+stick.z*27+"px)";
  }
  joystick.onpointerdown=e=>{stick.id=e.pointerId;joystick.setPointerCapture(e.pointerId);moveStick(e);};
  joystick.onpointermove=moveStick;
  joystick.onpointerup=joystick.onpointercancel=joystick.onlostpointercapture=()=>{
    stick.x=0;stick.z=0;stick.id=null;joystick.firstElementChild.style.transform="";
  };
  function frame(stamp){
    const dt=clamp((stamp-last)/1000,0,0.04);
    last=stamp;now=stamp/1000;
    let dx=0,dz=0;
    if(!paused()&&!pending){
      const ux=Number(keys.has("d")||keys.has("arrowright"))-Number(keys.has("a")||keys.has("arrowleft"))+stick.x;
      const uz=Number(keys.has("s")||keys.has("arrowdown"))-Number(keys.has("w")||keys.has("arrowup"))+stick.z;
      if(ux||uz){
        if(goal)canceled();
        path=[];goal=null;
        dx=ux*Math.cos(camera.yaw)+uz*Math.sin(camera.yaw);
        dz=-ux*Math.sin(camera.yaw)+uz*Math.cos(camera.yaw);
      }else if(path.length){
        let point=path[0];
        if(Math.hypot(point.x-player.x,point.z-player.z)<0.075){path.shift();point=path[0];}
        if(point){dx=point.x-player.x;dz=point.z-player.z;}
        else if(goal)interact(goal);
      }
    }else keys.clear();
    player.moving=Boolean(dx||dz);
    player.running=keys.has("shift");
    if(player.moving){
      const distance=Math.hypot(dx,dz), speed=dt*(player.running?5.1:3.35);
      const scale=path.length?Math.min(1,speed/distance):speed/Math.max(1,distance);
      if(canStand(player.x+dx*scale,player.z))player.x+=dx*scale;
      if(canStand(player.x,player.z+dz*scale))player.z+=dz*scale;
      const turn=Math.atan2(dx,dz)-player.angle;
      player.angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*14);
    }
    if(pending && now>=pending.time){const s=pending.station;pending=null;open(s.stationId??s.id,s.prop);}
    // Walk in the player's footsteps around counters and chairs.
    const tail=trail.at(-1);
    if(!tail || Math.hypot(player.x-tail.x,player.z-tail.z)>.15)trail.push({x:player.x,z:player.z});
    const forwardX=Math.sin(player.angle),forwardZ=Math.cos(player.angle);
    const rear={x:player.x-1.05*forwardX,z:player.z-1.05*forwardZ};
    const gap=Math.hypot(player.x-detective.x,player.z-detective.z);
    let waypoint=trail.length>7 || gap>1.18 ? trail[0] : null;
    if(gap<1.95 && canStand(rear.x,rear.z)){
      const dx=rear.x-detective.x,dz=rear.z-detective.z;
      const clear=[.25,.5,.75,1].every(t=>canStand(detective.x+t*dx,detective.z+t*dz));
      if(clear){
        waypoint=rear;
        if(trail.length>1)trail.splice(0,trail.length-1);
        // When Liu turns back, circle around him before settling behind him.
        const rx=detective.x-player.x,rz=detective.z-player.z;
        if(rx*forwardX+rz*forwardZ>-.25 && gap<1.4){
          const side=rx*forwardZ-rz*forwardX>=0?1:-1;
          for(const sign of [side,-side]){
            const flank={x:player.x+.86*sign*forwardZ-.42*forwardX,z:player.z-.86*sign*forwardX-.42*forwardZ};
            if(canStand(flank.x,flank.z)){waypoint=flank;break;}
          }
        }
      }
    }
    if(waypoint){
      const dx=waypoint.x-detective.x,dz=waypoint.z-detective.z,dist=Math.hypot(dx,dz);
      const step=Math.min(1,dt*5.4/Math.max(.001,dist));
      if(canStand(detective.x+dx*step,detective.z+dz*step)){detective.x+=dx*step;detective.z+=dz*step;}
      if(waypoint===trail[0] && dist<.17)trail.shift();
    }
    const targetAngle=Math.atan2(player.x-.28*forwardX-detective.x,player.z-.28*forwardZ-detective.z);
    const turn=targetAngle-detective.angle;
    detective.angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*14));
    doorAngle+=((now<doorUntil?1.12:0)-doorAngle)*(1-Math.exp(-dt*8));
    let next=null,dist=0.95;
    for(const s of interactions){
      const d=stationDistance(player.x,player.z,s);
      if(d<dist){next=s;dist=d;}
    }
    if(next!==near){
      near=next;label.hidden=!near;
      if(near)label.textContent=near.name+" · E "+(near.action??"调查");
      nearby(near?.stationId??near?.id??null);
    }
    const aspect=canvas.clientWidth/Math.max(canvas.clientHeight,1);
    const damping=1-Math.exp(-dt*5);
    const followWeight=Math.max(0,1-camera.zoom)*.9;
    const desired=[player.x*followWeight,1.66,player.z*followWeight];
    for(let i=0;i<3;i++)target[i]+=(desired[i]-target[i])*damping;
    height=kitchenHalfHeight(aspect,camera.yaw,camera.pitch)*camera.zoom;
    width=height*aspect;
    basis=cameraBasis(target,camera.yaw,camera.pitch);
    if(near){
      const relative=sub([near.x+(near.prop==="plate"?1.04:near.prop==="lid"?-.48:0),near.y+0.32,near.z],target);
      label.style.left=clamp((dot(relative,basis.right)/width+1)*50,13,87)+"%";
      label.style.top=clamp((1-dot(relative,basis.up)/height)*50,16,82)+"%";
    }
    const swing=player.moving?Math.sin(now*(player.running?13:9)):0;
    const hop=pose.kind==="reward"&&pose.until>now?Math.abs(Math.sin((pose.until-now)*7))*.26:0;
    const bob=.014*Math.sin(now*3)+.033*Math.abs(swing)+hop;
    const yaw=player.angle,cs=Math.cos(yaw),sn=Math.sin(yaw);
    const lidAge=3.2-(stoveSteamUntil-now);
    const lift=stoveSteamUntil>now?Math.min(1,lidAge/.34,(3.2-lidAge)/.54):0;
    const parts=[[ground],[lid,stove.x-.48-lift*.16,1.813+.36*lift,stove.z-.05*lift],
      [curtain,-3.55,3.64,-4.89+.023*Math.sin(now*1.15),.008*Math.sin(now*1.15)],[door,fridgePose.hingeX,0,fridgePose.hingeZ,fridgePose.yaw-doorAngle],
      [actor.liu,player.x,bob,player.z,yaw],
      [actor.egg,detective.x,.018*Math.sin(now*3.4)+hop*.45,detective.z,detective.angle]];
    for(const sign of [-1,1]){
      const limb=(mesh,x,y,z)=>parts.push([mesh,player.x+cs*x+sn*z,y,player.z-sn*x+cs*z,yaw]);
      limb(actor.leg,sign*.20,hop+Math.max(0,swing*sign)*.065,sign*swing*.13);
      limb(actor.arm,sign*.446,bob+(pose.kind==="interact"&&pose.until>now&&sign===1?.10:0),-sign*swing*.115);
    }
    const count=stoveSteamUntil>now?4:2;
    for(let i=0;i<count;i++){
      const t=(now*.65+i/count)%1;
      if(t>.88)continue;
      parts.push([actor.steam,stove.x-.48+.10*Math.sin(i*3+t*3),1.97+t*.49,stove.z+.05*Math.cos(i),t*1.4]);
    }
    renderer.draw(orthoCamera(basis,width,height),parts,player,detective);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return {
    heatStove(){stoveSteamUntil=now+3.2;},
    travel:id=>{const station=stations.find(s=>s.id===id);if(station)travel(station);},
    celebrate(){pose.kind="reward";pose.until=now+1.4;},
    reset(){Object.assign(camera,initial);},
    cancelTravel(){path=[];goal=null;}
  };
}
