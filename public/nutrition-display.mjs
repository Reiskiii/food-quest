import {foodById} from "./foods.mjs";
import {iconFor} from "./food-images.mjs";
import {fmt} from "./nutrition.mjs";
import {el,button,link} from "./ui.mjs";

const refs={energy:[2000,"kcal","white-rice",false],protein:[60,"g","hard-boiled-egg",false],
  fat:[60,"g","olive-oil",true],carbs:[300,"g","white-rice",false],sodium:[2000,"mg","soy-sauce",false],
  fiber:[25,"g","cooked-oatmeal",false],calcium:[1300,"mg","whole-milk",false],
  iron:[18,"mg","hard-boiled-egg",false],potassium:[4700,"mg","banana",false],
  vitaminC:[90,"mg","broccoli",false]};
export const referenceNote="通用成人参考值，不是个人建议。少 ＜15%，适中 15–40%，多 ＞40%。标签只描述占比。";
const fda="https://www.fda.gov/food/nutrition-facts-label/daily-value-nutrition-and-supplement-facts-labels";

export function displayFactor(meal,normalized){
  const grams=meal.reduce((sum,row)=>sum+row.grams,0);
  return normalized && grams>0 ? 100/grams : 1;
}

export function nutritionReading(key,value){
  if(!Number.isFinite(value))return null;
  const ref=refs[key];
  const comparable=ref ? foodById[ref[2]] : Object.values(foodById).find(food=>food.per100g[key]>0);
  const equivalent=comparable?value*100/comparable.per100g[key]:null;
  if(!ref)return {comparable,equivalent,pct:null};
  const [daily,unit,,limit]=ref;
  const pct=value/daily*100;
  return {pct,band:pct<15?"少":pct<=40?"适中":"多",daily,unit,limit,comparable,equivalent};
}

export function nutritionMode(onChange,portionText="这一份按当前称重计算。"){
  let normalized=false;
  const context=el("p","nut-basis",portionText);
  const label=el("p","nut-rule",referenceNote," ",link("钙、铁、钾、维生素 C 参考来源",fda));
  const toggles=[button("这一份",()=>set(false),"nut-mode"),button("每 100 克",()=>set(true),"nut-mode")];
  toggles[0].setAttribute("aria-pressed","true");toggles[1].setAttribute("aria-pressed","false");
  function set(next){
    if(normalized===next)return;
    normalized=next;
    toggles.forEach((item,index)=>item.setAttribute("aria-pressed",String(Boolean(index)===next)));
    context.textContent=next?"每 100 克是等重比较。实际这份可能比 100 克多或少。":portionText;
    onChange(next);
  }
  return el("div","nut-mode-box",el("div","nut-modes",...toggles),context,label);
}

export function nutritionLinks(rows,key){
  const ids=[...new Set(rows.map(row=>row.id))].filter(id=>foodById[id]);
  if(!ids.length)return el("p","nut-source-links","餐盘还空着。放入食材后就能查出处。");
  return el("div","nut-source-links",...ids.map(id=>{
    const food=foodById[id];
    return link(food.name+" · FDC "+food.fdc+(food.per100g[key]===null?"（还没查到）":""),food.url);
  }));
}

export function nutritionMeaning(key,value,normalized){
  const reading=nutritionReading(key,value);
  if(!reading)return el("p","nut-reading","蛋黄侦探：这项还没查到，先给它留个空吧。");
  const {pct,band,daily,unit,limit,comparable,equivalent}=reading;
  const subject=normalized?"拿 100 克来比":"看这一份";
  let reference;
  if(pct===null){
    reference=el("p","nut-reading","总糖没有每日参考值。可以用同样 100 克来比较不同食材。");
  }else{
    const meter=el("progress","nut-meter");
    meter.max=100;meter.value=Math.min(100,pct);
    meter.setAttribute("aria-label","占通用成人参考"+(limit?"上限":"量")+" "+fmt(pct,1)+"%");
    const ratio=pct>0&&pct<.1?"不到 0.1%":fmt(pct,1)+"%";
    const speech=pct>100?"已经超过一天的通用参考"+(limit?"上限":"量")+"啦。":
      pct>50?"已经超过一天通用参考"+(limit?"上限":"量")+"的一半啦。":
      pct>=30&&pct<=36?"大约占一天通用参考"+(limit?"上限":"量")+"的三分之一。":
      pct<15?"占一天通用参考"+(limit?"上限":"量")+"的一小部分。":"大约占一天通用参考"+(limit?"上限":"量")+"的 "+ratio+"。";
    const badge=el("b","nut-band",band);
    badge.dataset.band=String(pct<15?0:pct<=40?1:2);
    reference=el("div","nut-reference",el("div","nut-percent",badge,el("span","",ratio+" · "+(limit?"上限":"参考")+" "+daily+" "+unit)),meter,
      el("p","nut-reading","蛋黄侦探："+subject+"，"+speech));
  }
  const portions=equivalent!==null?equivalent/comparable.grams:null;
  const visual=comparable
    ?el("div","nut-equivalent",iconFor(comparable.id),el("span","","只比这一项："+(portions>0&&portions<.1?"不到 0.1":"约 "+fmt(portions,1))+" 份"+comparable.name+"（每份 "+comparable.grams+" g）"))
    :null;
  return el("div","nut-context",reference,visual);
}

export function nutritionValue(key,label,unit,value,rows,normalized){
  const details=el("details","nut-source");
  const title=el("summary","",label+"：",Number.isFinite(value)?fmt(value)+" "+unit:"还没查到"," ⓘ");
  details.append(title,el("p","nut-source-title","USDA FoodData Central · 数据出处"),nutritionLinks(rows,key));
  return el("div","nut-value",details,nutritionMeaning(key,value,normalized));
}
