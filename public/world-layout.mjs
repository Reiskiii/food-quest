export const bounds={x:7,z:5.3};
export const radius=.29;
export const stations=[
  {id:"fridge",name:"食材冰箱",sub:"探索食物",icon:"❄",x:-6.04,z:-2.66,w:1.68,d:1.56,y:2.78},
  {id:"island",prop:"plate",action:"摆放餐盘",name:"料理备餐台",sub:"把食物放上餐盘",icon:"◉",x:-.24,z:-4.42,w:3.11,d:1.55,y:1.67},
  {id:"stove",prop:"lid",action:"掀开锅盖",name:"搪瓷炉灶",sub:"锅边的小调查",icon:"♨",x:2.53,z:-4.42,w:2.35,d:1.55,y:2.05},
  {id:"lab",name:"营养实验台",sub:"比较两份餐盘",icon:"◇",x:-.62,z:-.10,w:2.36,d:1.36,y:1.65},
  {id:"body",name:"人体探索墙",sub:"追踪消化与吸收",icon:"♡",x:-6.63,z:.69,w:.68,d:2.04,y:2.73},
  {id:"stars",name:"知识星图墙",sub:"调查营养问题",icon:"✦",x:5.32,z:-4.57,w:2.95,d:1.28,y:2.72},
  {id:"tasks",name:"今日任务板",sub:"挑战与探索手账",icon:"▤",x:-6.61,z:3.55,w:.72,d:1.75,y:2.7}
];
export const furniture=[
  {id:"sink",x:-3.59,z:-4.42,w:3.45,d:1.55,y:1.9},
  {id:"corner",x:-6.07,z:-4.51,w:1.57,d:1.44,y:1.32},
  {id:"cart",stationId:"fridge",prop:"eggs",name:"鸡蛋盒",action:"收集食材",x:-6.04,z:-.93,w:1.15,d:1.67,y:1.83},
  {id:"sideboard",x:-6.43,z:4.33,w:.93,d:1.70,y:1.34},
  {id:"table",x:2.79,z:2.48,w:2.20,d:2.20,y:1.85},
  {id:"chair1",x:1.50,z:2.93,w:.84,d:.86,y:1.45,angle:1.90},
  {id:"chair2",x:3.91,z:3.86,w:.86,d:.86,y:1.45,angle:-2.55},
  {id:"fern",x:6.31,z:-2.78,w:.80,d:.80,y:1.55}
];
// The cabinet rotates about its footprint centre. Its broad-phase box encloses the rotated model.
const cabinet=stations.find(s=>s.id==="fridge"),planter=furniture.find(s=>s.id==="fern");
const fridgeYaw=Math.atan2(planter.x-cabinet.x,planter.z-cabinet.z);
const fridgeCos=Math.cos(fridgeYaw),fridgeSin=Math.sin(fridgeYaw);
export const fridgePose={
  yaw:fridgeYaw,width:cabinet.w,depth:cabinet.d,
  hingeX:cabinet.x+fridgeCos*(.04-cabinet.w/2)+fridgeSin*cabinet.d/2,
  hingeZ:cabinet.z-fridgeSin*(.04-cabinet.w/2)+fridgeCos*cabinet.d/2
};
cabinet.w=Math.abs(fridgeCos)*fridgePose.width+Math.abs(fridgeSin)*fridgePose.depth;
cabinet.d=Math.abs(fridgeSin)*fridgePose.width+Math.abs(fridgeCos)*fridgePose.depth;

export const solids=[...stations,...furniture];

export const interactions=[...stations,...furniture.filter(item=>item.stationId)];

export function canStand(x,z) {
  if (Math.abs(x)>bounds.x-radius || Math.abs(z)>bounds.z-radius) return false;
  return solids.every(s=>{
    const dx=Math.max(Math.abs(x-s.x)-s.w/2,0), dz=Math.max(Math.abs(z-s.z)-s.d/2,0);
    return Math.hypot(dx,dz)>=radius;
  });
}
export function stationDistance(x,z,s) {
  return Math.hypot(Math.max(Math.abs(x-s.x)-s.w/2,0),Math.max(Math.abs(z-s.z)-s.d/2,0));
}
const step=0.35;
export function route(start,goal,station=null) {
  if(!canStand(start.x,start.z)) return null;
  const closestTarget=(x,z)=>!station || interactions.every(other=>other===station ||
    stationDistance(x,z,other)>=stationDistance(x,z,station)-1e-5);
  if(station && stationDistance(start.x,start.z,station)<=0.7 && closestTarget(start.x,start.z)) return [];
  const key=(x,z)=>x+","+z;
  const distance=(x,z)=>station?stationDistance(x,z,station):Math.hypot(x-goal.x,z-goal.z);
  const score=node=>node.cost+distance(node.x*step,node.z*step)/step;
  const first={x:Math.round(start.x/step),z:Math.round(start.z/step),cost:0,prev:null};
  const best=new Map([[key(first.x,first.z),first]]), open=[first];
  while(open.length) {
    open.sort((a,b)=>score(b)-score(a));
    const current=open.pop();
    if(best.get(key(current.x,current.z))!==current) continue;
    if((current.prev || !station) && distance(current.x*step,current.z*step)<(station?0.7:0.29) && closestTarget(current.x*step,current.z*step)) {
      const points=[];
      for(let item=current;item.prev;item=item.prev) points.push({x:item.x*step,z:item.z*step});
      return points.reverse();
    }
    for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]) {
      const x=current.x+dx,z=current.z+dz,id=key(x,z);
      const from=current.prev ? {x:current.x*step,z:current.z*step} : start;
      if(![0.25,0.5,0.75,1].every(t=>canStand(from.x+(x*step-from.x)*t,from.z+(z*step-from.z)*t)) ||
        (best.get(id)?.cost??Infinity)<=current.cost+1) continue;
      const next={x,z,cost:current.cost+1,prev:current};
      open.push(next);
      best.set(id,next);
    }
  }
  return null;
}
