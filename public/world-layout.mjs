export const bounds = { x:7,z:5.3 };
export const radius = 0.29;
export const stations = [
  {id:"fridge",name:"食材冰箱",sub:"探索食物",icon:"✿",x:-5.6,z:-3.35,w:1.65,d:1.4,y:2.8,color:"#a9c9e8"},
  {id:"island",name:"中央料理岛台",sub:"把食物放上餐盘",icon:"◉",x:0,z:0.1,w:3.3,d:1.85,y:1.53,color:"#eabbcb"},
  {id:"lab",name:"营养实验台",sub:"比较两份餐盘",icon:"◇",x:5.6,z:-3.25,w:1.8,d:1.6,y:1.64,color:"#b9d1ac"},
  {id:"body",name:"人体探索墙",sub:"追踪消化与吸收",icon:"♡",x:0,z:-4.15,w:2.6,d:0.8,y:2.55,color:"#f2d994"},
  {id:"stars",name:"知识星图墙",sub:"调查营养问题",icon:"✦",x:5.3,z:2.65,w:2.25,d:0.8,y:2.55,color:"#a9c9e8"},
  {id:"tasks",name:"今日任务板",sub:"挑战与探索手账",icon:"▤",x:-5.68,z:2.23,w:1.55,d:1.12,y:2.1,color:"#f2d994"}
];
export function canStand(x,z) {
  if (Math.abs(x)>bounds.x-radius || Math.abs(z)>bounds.z-radius) return false;
  return stations.every(s=>{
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
  if(station && stationDistance(start.x,start.z,station)<=0.7) return [];
  const key=(x,z)=>x+","+z;
  const distance=(x,z)=>station?stationDistance(x,z,station):Math.hypot(x-goal.x,z-goal.z);
  const score=node=>node.cost+distance(node.x*step,node.z*step)/step;
  const first={x:Math.round(start.x/step),z:Math.round(start.z/step),cost:0,prev:null};
  const best=new Map([[key(first.x,first.z),first]]), open=[first];
  while(open.length) {
    open.sort((a,b)=>score(b)-score(a));
    const current=open.pop();
    if(best.get(key(current.x,current.z))!==current) continue;
    if((current.prev || !station) && distance(current.x*step,current.z*step)<(station?0.7:0.29)) {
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
