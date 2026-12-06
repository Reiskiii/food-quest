import {mountPrepTable} from "./prep-table.mjs";
import {makeFridgeBasket} from "./fridge-basket.mjs";
import {nutritionMode,nutritionValue} from "./nutrition-display.mjs";
import {iconFor} from "./food-images.mjs";
import {createNutrientAnalyzer} from "./nutrient-analyzer.mjs";
import {foods, foodById, foodIcons, featured, nutrients} from "./foods.mjs";
import {validMeal} from "./nutrition.mjs";
import {discover} from "./state.mjs";
import {el,button,link} from "./ui.mjs";

const copyMeal = meal => meal.map(row => ({...row}));
const categories = ["全部",...Object.keys(foodIcons)];
const demoFoods = ["white-rice","hard-boiled-egg","broccoli-cooked"];

export function createMealViews(ctx) {
  const {state,save,toast,travel,prepTravel,showKnowledge,remoteAsk,burst,reward} = ctx;
  let filter = "全部", search = "", selected = "hard-boiled-egg";
  const analyzer=createNutrientAnalyzer({
    state,save,travel,showKnowledge,remoteAsk,reward,request:ctx.request,evidenceUI:ctx.evidenceUI,prep:()=>travel("island"),
    onSave(meal){discover(state,"experiment",true);discover(state,"meal");meal.forEach(row=>unlockFood(row.id));},
  });
  const changes = [];
  let future = [], closeIsland, closeFridge;

  function unlockFood(id) {
    const food = foodById[id];
    if (food.group === "egg") { discover(state,"egg"); discover(state,"protein"); }
    if (["rice","brown"].includes(food.group)) { discover(state,"rice"); discover(state,"starch"); }
    if (food.per100g.fiber > 0) discover(state,"fiber");
  }

  function collect(id) {
    if (!state.pantry.includes(id)) {
      state.pantry.push(id);
      unlockFood(id);
      save();
      toast("已收集 "+foodById[id].name);
      return true;
    }
    return false;
  }

  function renderFridge(root,prop) {
    if(prop==="eggs"){selected="eggs";filter=foodById[selected].category;search="";}
    const input = el("input");
    input.type = "search";
    input.placeholder = "搜索食材或记录名称";
    input.setAttribute("aria-label","搜索食材");
    input.value = search;
    const tabs = el("div","chips");
    const list = el("div","food-grid");
    const detail = el("section","card stack");
    const picks = el("div","fridge-picks");
    const basket = makeFridgeBasket({
      pantry:() => state.pantry,collect,burst,
      onLand(id) {
        const card=[...list.children].find(item => item.dataset.food===id);
        if(card && !card.querySelector("small"))card.append(el("small","","已收集"));
        if(selected===id)showDetail();
      },
    });
    closeFridge=basket.close;
    let normalized=false;
    const measures=nutritionMode(next=>{normalized=next;showDetail();},"这一份按食材卡上的默认份量计算。");
    function showDetail() {
      const food = foodById[selected];
      const picture=iconFor(food.id);
      picture.classList.add("fridge-detail-icon");
      detail.replaceChildren(
        el("h3","",picture," "+food.name),
        el("p","subtle",food.description),
        el("p","","默认份量 "+food.grams+" g 可食部"+(food.allergens ? " · 含 "+food.allergens : "")),
        measures,
        el("div","food-facts nut-food-facts",...nutrients.map(([key,label,unit]) => nutritionValue(key,label,unit,
          food.per100g[key]===null?null:food.per100g[key]*(normalized?1:food.grams/100),[{id:food.id}],normalized))),
        link("USDA FoodData Central · "+food.fdc,food.url),
        el("div","actions",button(state.pantry.includes(food.id) ? "已收集 ✓" : "加入食材篮",() => basket.fly(food.id,picture),"primary"),
          button("查看相关知识",() => showKnowledge(food.group === "egg" ? "egg" : ["rice","brown"].includes(food.group) ? "rice" : "meal",food)))
      );
      detail.querySelector(".primary").disabled = state.pantry.includes(food.id);
    }
    function draw() {
      tabs.replaceChildren(...categories.map(category => {
        const tab = button(category,() => { filter = category; draw(); },"chip");
        tab.setAttribute("aria-pressed",String(category === filter));
        return tab;
      }));
      const needle = search.trim().toLowerCase();
      const matches = [...foods].sort((a,b) => (featured.includes(b.id)?1:0)-(featured.includes(a.id)?1:0))
        .filter(food => (filter === "全部" || food.category === filter) && (food.name+" "+food.description).toLowerCase().includes(needle));
      list.replaceChildren(...matches.map(food => {
        const picture=iconFor(food.id);
        picture.classList.add("fridge-food-icon");
        const card = button("",() => {
          selected=food.id;
          for(const item of list.children)item.setAttribute("aria-pressed",String(item===card));
          showDetail();
          basket.fly(food.id,picture);
        },"food-card");
        card.dataset.food=food.id;
        card.append(picture,el("span","",food.name),state.pantry.includes(food.id) ? el("small","","已收集") : "");
        card.setAttribute("aria-pressed",String(food.id === selected));
        return card;
      }));
      if (!matches.length) list.append(el("p","empty","没有找到匹配的食材。"));
    }
    input.addEventListener("input",() => { search=input.value; draw(); });
    const starter = button("收集米饭、鸡蛋和西兰花",() => {
      for(const id of demoFoods) {
        const picture=list.querySelector('[data-food="'+id+'"] img');
        basket.fly(id,picture ?? starter);
      }
    });
    root.querySelector(".fridge-intro").append(basket.hud);
    picks.append(el("div","fridge-controls",input),tabs,list);
    root.append(el("div","split fridge-layout",picks,detail),
      el("div","actions",starter,button("去料理备餐台",() => basket.whenSettled(() => prepTravel("island")),"primary")),basket.layer);
    showDetail();
    draw();
  }

  function island(root) {
    function update(next,recording=true) {
      if (recording) {
        changes.push(copyMeal(state.meal));
        if (changes.length>30) changes.shift();
        future=[];
      }
      state.meal=validMeal(next);
      if (state.meal.length) discover(state,"meal");
      state.meal.forEach(row => unlockFood(row.id));
      save();
    }

    closeIsland=mountPrepTable(root,{
      readMeal:() => state.meal,
      readPantry:() => state.pantry,
      commit:update,
      undo() {if(changes.length){future.push(copyMeal(state.meal));update(changes.pop(),false);}},
      redo() {if(future.length){changes.push(copyMeal(state.meal));update(future.pop(),false);}},
      hasUndo:() => changes.length>0,
      hasRedo:() => future.length>0,
      saveRecipe() {state.recipe=copyMeal(state.meal);save();toast("餐食已保存");},
      loadRecipe() {if(state.recipe)update(copyMeal(state.recipe));},
      hasRecipe:() => Boolean(state.recipe),
      start() {analyzer.start(state.meal);travel("lab");},
      fridge:() => prepTravel("fridge"),
    });
  }

  return {
    fridge:renderFridge,island,lab:analyzer.mount,
    startStoveComparison:analyzer.startStoveComparison,
    close(){closeIsland?.();closeFridge?.();analyzer.close();closeIsland=closeFridge=null;},
  };
}
