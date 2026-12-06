import {foodById} from "./foods.mjs";

const openstax="https://openstax.org/books/anatomy-and-physiology-2e/pages/";
const question=(text,key,mode="grounded")=>({text,mode,key});

export const systems=[
  {id:"brain",name:"大脑",tagline:"葡萄糖与神经活动",icon:"✦",hotSpot:[215,88],evidenceKey:"brain",
    contrastKey:"葡萄糖供能与认知",foods:["brown-rice","cooked-oatmeal","boiled-potato"],
    knowledge:"葡萄糖是大脑在日常情况下的主要能源。神经活动需要能量，但一份食物含多少碳水，并不能直接说明吃完后注意力或记忆会怎样变化。",
    reference:["OpenStax · 碳水化合物代谢",openstax+"24-2-carbohydrate-metabolism"],
    questions:[question("葡萄糖怎样参与供能？","glucose"),question("大脑供能和注意力是一回事吗？","brain-energy"),question("葡萄糖供能能说明认知变化吗？","brain","contrast")]},
  {id:"heart",name:"心血管",tagline:"血液运输与液体平衡",icon:"◇",hotSpot:[268,188],evidenceKey:"heart",
    contrastKey:"钠摄入与心血管",foods:["soy-sauce","cooked-salmon","olive-oil"],
    knowledge:"心脏推动血液循环，钠参与维持体液平衡。食物里的脂肪有不同类型，只知道总脂肪的克数，不能判断脂肪组成，也不能推断个人的心血管状况。",
    reference:["OpenStax · 电解质平衡",openstax+"26-3-electrolyte-balance"],
    questions:[question("钠在体液平衡中做什么？","sodium"),question("总脂肪能告诉我脂肪类型吗？","fat"),question("怎样理解钠摄入与心血管的关系？","heart","contrast")]},
  {id:"gut",name:"胃肠道",tagline:"消化、吸收与膳食纤维",icon:"∿",hotSpot:[278,312],evidenceKey:"digestion",
    contrastKey:"膳食纤维与消化",foods:["broccoli-cooked","cooked-oatmeal","black-beans"],
    knowledge:"胃把食物与胃液混合，小肠吸收大部分可吸收的营养。人体的消化酶不能分解膳食纤维，其中一部分到达大肠后会被微生物发酵。",
    questions:[question("小肠是在哪里吸收营养的？","intestine"),question("肠道微生物会怎样利用纤维？","gutMicrobes"),question("为什么不同纤维的去向不一样？","gut","contrast")]},
  {id:"muscle",name:"肌肉",tagline:"从蛋白质到氨基酸",icon:"≈",hotSpot:[269,402],evidenceKey:"muscle",
    contrastKey:"植物蛋白 vs 动物蛋白",foods:["hard-boiled-egg","chicken-breast-roasted","tofu"],
    knowledge:"膳食蛋白质经消化提供氨基酸，身体用它们维护和修补组织，也用来合成肌肉蛋白质。食物里的蛋白质克数只是这条过程的起点。",
    reference:["OpenStax · 蛋白质代谢",openstax+"24-4-protein-metabolism"],
    questions:[question("什么是必需氨基酸？","amino"),question("为什么肌肉需要蛋白质？","muscle-role"),question("植物蛋白和动物蛋白有什么区别？","muscle","contrast")]},
  {id:"bone",name:"骨骼",tagline:"钙储存与维生素 D",icon:"✧",hotSpot:[210,445],evidenceKey:"bone",
    contrastKey:"骨骼 钙与维生素 D",foods:["whole-milk","tofu","cheddar-cheese"],
    knowledge:"骨骼支撑身体，也储存钙等矿物质。维生素 D 参与调节肠道对钙的吸收。一份食物里的钙含量和单次实际吸收的量是两回事。",
    reference:["OpenStax · 营养与骨组织",openstax+"6-6-exercise-nutrition-hormones-and-bone-tissue"],
    questions:[question("骨骼为什么能储存钙？","bone-calcium"),question("维生素 D 和钙吸收有什么关系？","vitamin-d"),question("含钙量和吸收量有什么区别？","bone","contrast")]}
];

export const nutrientsForBody=[
  {key:"carbs",title:"碳水化合物",label:"葡萄糖",unit:"g",targets:["brain","muscle"]},
  {key:"protein",title:"蛋白质",label:"氨基酸",unit:"g",targets:["muscle"]},
  {key:"sodium",title:"钠",label:"钠",unit:"mg",targets:["heart"]},
  {key:"fat",title:"总脂肪",label:"脂肪",unit:"g",targets:["heart"]},
  {key:"calcium",title:"钙",label:"钙",unit:"mg",targets:["bone"]},
  {key:"fiber",title:"膳食纤维",label:"纤维",unit:"g",targets:["gut"]}
];

export function bodyFoodJourney(food){
  if(["蔬菜","豆类","水果"].includes(food.category))return "fiber";
  return food.category==="主食" || (food.per100g.carbs??0)>(food.per100g.protein??0)*2?"starch":"protein";
}

export function bodyPortions(state) {
  const portions=new Map();
  for(const {id,grams} of state.meal){
    if(foodById[id] && Number.isFinite(grams) && grams>0)portions.set(id,(portions.get(id)??0)+grams);
  }
  const plate=[...portions].map(([id,grams])=>({id,grams,from:"餐盘"}));
  return [...plate,...[...new Set(state.pantry)].filter(id=>foodById[id]&&!portions.has(id))
    .map(id=>({id,grams:foodById[id].grams,from:"食材篮"}))];
}

export function bodyRoutes(food) {
  return nutrientsForBody.filter(({key})=>food.per100g[key]>0)
    .flatMap(info=>info.targets.map(target=>({...info,target})));
}

export function communityEvidence(payload) {
  if(!["live","partial"].includes(payload?.mode))return [];
  const seen=new Set();
  return (payload.sources??[]).filter(source=>{
    if(source.type!=="知乎讨论" || !source.title || !source.summary)return false;
    let url;
    try {url=new URL(source.url);} catch {return false;}
    if(url.protocol!=="https:" || !(url.hostname==="zhihu.com" || url.hostname.endsWith(".zhihu.com")))return false;
    const key=url.origin+url.pathname.replace(/\/$/,"");
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  }).slice(0,2);
}
