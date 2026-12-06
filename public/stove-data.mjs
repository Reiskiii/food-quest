import {foodById} from "./foods.mjs";

export const stovePairs=[
  ["white-rice-raw","white-rice",150,390,"水煮","rice"],
  ["brown-rice-raw","brown-rice",150,360,"水煮","rice"],
  ["eggs","hard-boiled-egg",50,50,"水煮"],
  ["chicken-breast","chicken-breast-roasted",100,75,"烤","loss"],
  ["broccoli","broccoli-cooked",80,75,"水煮"],
  ["carrot","carrots-cooked",70,70,"水煮"],
  ["spinach","spinach-cooked",60,45,"水煮"],
  ["sweet-corn","sweet-corn-cooked",90,90,"水煮"],
].map(([raw,cooked,before,after,method,water])=>({raw,cooked,before,after,method,water}));

export function stovePair(id){return stovePairs.find(pair=>pair.raw===id);}

export function stoveRecords(state){
  return (Array.isArray(state.stoveNotes)?state.stoveNotes:[]).filter(record=>
    record && stovePair(record.raw) && Array.isArray(record.labels) && record.labels.length===2 &&
    record.labels.every(label=>label && typeof label.name==="string" && typeof label.condition==="string" && Number.isFinite(label.grams)));
}

export function stoveProgress(state){return new Set(stoveRecords(state).map(record=>record.raw)).size;}

export function stoveWaterNote(pair){
  if(pair.water==="rice")return "这次示意里，多出的约 "+(pair.after-pair.before)+" g 来自米粒吸水。营养没有凭空变多。";
  if(pair.water==="loss")return "这次烤完变轻了。烹调时会失去一部分水分，重量差只是示意。";
  return "这组用来看看烹调前后的差别。沥水方式会影响称重，重量差只是示意。";
}

export function stoveLabNote(pair){
  if(pair.water==="rice")return "同一种食材 · 生熟对照。米饭吸了水，先比较同样 100 g 的能量和膳食纤维。";
  return "同一种食材 · 生熟对照。先比较同样 100 g，看看"+foodById[pair.raw].name+"烹调前后的能量和膳食纤维。";
}
