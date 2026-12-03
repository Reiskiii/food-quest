import {foods, foodById, foodIcons, featured, nutrients} from "./foods.mjs";
import {nutrition, compareMeals, validMeal, fmt} from "./nutrition.mjs";
import {discover} from "./state.mjs";
import {el,button,link,field,select} from "./ui.mjs";

const copyMeal = meal => meal.map(row => ({...row}));
const categories = ["全部",...Object.keys(foodIcons)];
const valueText = (nutrient,unit) => fmt(nutrient.value)+(nutrient.value === null ? "" : " "+unit)+(nutrient.missing && nutrient.value !== null ? "（部分）" : "");
const demoFoods = ["white-rice","hard-boiled-egg","broccoli-cooked"];
const groups = id => foods.filter(food => food.group === foodById[id].group);

function nutritionView(meal) {
  const data = nutrition(meal);
  const metrics = el("div","metrics");
  for (const [key,name,unit] of nutrients.slice(0,5)) {
    metrics.append(el("div","metric",el("span","",name),el("strong","",valueText(data[key],unit))));
  }
  const details = el("details","card",el("summary","","微量营养素与主要来源"));
  for (const [key,name,unit] of nutrients) {
    const source = data[key].sources[0];
    details.append(el("p","subtle",name+" "+valueText(data[key],unit)+(source ? " · 主要来自 "+foodById[source.id].name : "")));
  }
  details.append(el("p","subtle","数据缺失时仅显示已知部分。单项数值来自各食材参考记录。"));
  const variety = new Set(meal.map(row => foodById[row.id].category)).size;
  return el("div","stack",metrics,el("p","subtle","食物种类 "+new Set(meal.map(row => row.id)).size+" · 覆盖 "+variety+" 类"),details);
}

export function createMealViews(ctx) {
  const {state,save,toast,travel,agent,showKnowledge,remoteAsk} = ctx;
  let filter = "全部", search = "", selected = "hard-boiled-egg", baseline = null, draft = null, guess = "", selectedHistory = null;
  const changes = [];
  let future = [];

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
    }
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
    function showDetail() {
      const food = foodById[selected];
      detail.replaceChildren(
        el("h3","",food.icon+" "+food.name),
        el("p","subtle",food.description),
        el("p","","默认份量 "+food.grams+" g 可食部"+(food.allergens ? " · 含 "+food.allergens : "")),
        el("div","food-facts",...nutrients.map(([key,label,unit]) => el("span","",label+" "+fmt(food.per100g[key])+(food.per100g[key] === null ? "" : " "+unit)))),
        el("p","subtle","以上为每 100 g 对应状态的可食部参考值。不同品种和品牌可能有差异。"),
        link("USDA FoodData Central · "+food.fdc,food.url),
        el("div","actions",button(state.pantry.includes(food.id) ? "已收集 ✓" : "加入食材篮",() => { collect(food.id); showDetail(); draw(); },"primary"),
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
        const card = button("",() => { selected=food.id; showDetail(); draw(); },"food-card");
        card.append(el("span","food-icon",food.icon),el("span","",food.name),state.pantry.includes(food.id) ? el("small","","已收集") : "");
        card.setAttribute("aria-pressed",String(food.id === selected));
        return card;
      }));
      if (!matches.length) list.append(el("p","empty","没有找到匹配的食材。"));
    }
    input.addEventListener("input",() => { search=input.value; draw(); });
    const starter = button("收集米饭、鸡蛋和西兰花",() => { demoFoods.forEach(collect); draw(); showDetail(); });
    root.append(el("div","split",el("div","stack",input,tabs,list),detail),
      el("div","actions",starter,button("去料理备餐台",() => travel("island"),"primary")));
    showDetail();
    draw();
  }

  function editRows(meal,onChange,{all=true}={}) {
    const container = el("div","stack");
    for (const [index,row] of meal.entries()) {
      const food = foodById[row.id];
      const grams = el("input");
      grams.type="number"; grams.min="1"; grams.max="2000"; grams.step="any"; grams.value=row.grams;
      grams.addEventListener("change",() => {
        if (!grams.checkValidity() || !grams.value) { grams.value=row.grams; return; }
        onChange(meal.map((item,i) => i===index ? {...item,grams:Number(grams.value)} : item));
      });
      const available = all ? foods : foods.filter(f => state.pantry.includes(f.id) || f.id === food.id);
      const options = [[row.id,food.name], ...available.filter(item => item.id !== row.id).map(item => [item.id,item.name])];
      const replace = select(options,row.id,id => onChange(meal.map((item,i) => i===index ? {...item,id} : item)));
      replace.setAttribute("aria-label","替换 "+food.name);
      const remove = button("×",() => onChange(meal.filter((_,i) => i!==index)),"pill icon-button");
      remove.setAttribute("aria-label","移除 "+food.name);
      const alternatives = groups(food.id);
      const cooking = alternatives.length > 1 ? select(alternatives.map(item => [item.id,item.name]),row.id,id => {
        onChange(meal.map((item,i) => i===index ? {...item,id} : item));
      }) : null;
      container.append(el("div","meal-row",el("span","food-icon",food.icon),
        el("div","row-food",replace,cooking && field("有记录的生熟状态",cooking)),field("克",grams),remove));
    }
    return container;
  }

  function island(root) {
    function update(next, recording=true) {
      if (recording) {
        changes.push(copyMeal(state.meal));
        if (changes.length>30) changes.shift();
        future=[];
      }
      state.meal=validMeal(next);
      if (state.meal.length) discover(state,"meal");
      state.meal.forEach(row => unlockFood(row.id));
      save();
      render();
    }

    function add(id) {
      if (!state.pantry.includes(id)) return;
      if (state.meal.length >= 40) { toast("餐盘最多容纳 40 条食材记录。"); return; }
      update([...state.meal,{id,grams:foodById[id].grams}]);
    }

    function render() {
      const tray = el("section","plate card stack",el("h3","","我的餐盘"),
        state.meal.length ? editRows(state.meal,update) : el("p","empty","把食材拖到这里，或点击左侧食材。"));
      tray.addEventListener("dragover",event => { event.preventDefault(); tray.classList.add("drag-over"); });
      tray.addEventListener("dragleave",event => { if (!tray.contains(event.relatedTarget)) tray.classList.remove("drag-over"); });
      tray.addEventListener("drop",event => { event.preventDefault(); tray.classList.remove("drag-over"); add(event.dataTransfer.getData("text/plain")); });
      const pantry = el("section","card stack",el("h3","","食材篮"));
      if (!state.pantry.length) pantry.append(el("p","subtle","先到冰箱收集食材。"),button("前往冰箱",() => travel("fridge")));
      else {
        const ingredients = el("div","chips");
        for (const id of state.pantry) {
          const food=foodById[id];
          const ingredient = button(food.icon+" "+food.name,() => add(id),"chip");
          ingredient.draggable=true;
          ingredient.addEventListener("dragstart",event => {
            event.dataTransfer.setData("text/plain",id);
            event.dataTransfer.effectAllowed="copy";
          });
          ingredients.append(ingredient);
        }
        pantry.append(ingredients);
      }
      const undo = button("撤销",() => { future.push(copyMeal(state.meal)); update(changes.pop(),false); });
      const redo = button("恢复",() => { changes.push(copyMeal(state.meal)); update(future.pop(),false); });
      const recipe = button("保存餐食",() => { state.recipe=copyMeal(state.meal); save(); toast("餐食已保存"); render(); });
      const load = button("载入已保存餐食",() => update(copyMeal(state.recipe)));
      const start = button("用这份餐食开始实验",() => { baseline=copyMeal(state.meal); draft=copyMeal(baseline); guess=""; selectedHistory=null; travel("lab"); },"primary");
      undo.disabled=!changes.length; redo.disabled=!future.length; recipe.disabled=start.disabled=!state.meal.length;
      root.replaceChildren(el("div","split",pantry,tray),
        el("p","subtle","按记录状态填写可食部分重量。切换生熟条目会保留输入克数，请按实际称重更新。"),
        el("div","actions",undo,redo,recipe,state.recipe && load,start),nutritionView(state.meal));
    }
    render();
  }

  function lab(root) {
    function render() {
      if (!baseline?.length) {
        const use = button("固定当前餐食为 A",() => {
          baseline=copyMeal(state.meal);draft=copyMeal(baseline);selectedHistory=null;render();
        },"primary");
        use.disabled=!state.meal.length;
        root.replaceChildren(el("p","intro","保留原餐盘 A，再改变 B 的食物、份量或生熟记录。"),el("div","actions",use,button("先去搭餐",() => travel("island"))));
        return;
      }
      const left = el("section","card stack",el("h3","","餐盘 A · 固定对照"),
        ...baseline.map(row => el("p","subtle",foodById[row.id].name+" · "+row.grams+" g")));
      const right = el("section","card stack",el("h3","","餐盘 B · 实验变量"),
        editRows(draft,next => {draft=validMeal(next);selectedHistory=null;render();}));
      const choices=[["","选择新增食材"], ...foods.map(food => [food.id,food.name])];
      right.append(select(choices,"",id => {
        if (!id || draft.length >= 40) return;
        draft=[...draft,{id,grams:foodById[id].grams}];selectedHistory=null;render();
      }));
      const whiteIndex = baseline.findIndex(row => row.id === "white-rice");
      if (whiteIndex !== -1) right.append(button("同重量换糙米饭",() => {
        draft=baseline.map((row,index) => index===whiteIndex ? {...row,id:"brown-rice"} : {...row});
        selectedHistory=null;
        render();
      }));
      const prediction=el("input");
      prediction.placeholder="例如：改成糙米饭后纤维会更多";
      prediction.maxLength=160;prediction.value=guess;
      prediction.addEventListener("input",() => {guess=prediction.value;});
      const comparison = compareMeals(baseline,draft);
      const changed = JSON.stringify(baseline)!==JSON.stringify(draft);
      const table=el("table","compare-table",el("thead","",el("tr","",...["营养素","A","B","B − A"].map(name => el("th","",name)))));
      const body=el("tbody");
      for (const [key,label,unit] of nutrients) {
        const {a,b,diff}=comparison[key];
        const delta=diff===null ? "资料不足" : (diff>0?"+":"")+fmt(diff)+" "+unit;
        body.append(el("tr","",el("th","",label),el("td","",valueText(a,unit)),el("td","",valueText(b,unit)),
          el("td",diff>0?"positive":diff<0?"negative":"",delta)));
      }
      table.append(body);
      const summary = el("div","callout");
      const fiber=comparison.fiber;
      const strongestA=foodById[fiber.a.sources[0]?.id]?.name;
      const strongestB=foodById[fiber.b.sources[0]?.id]?.name;
      summary.textContent=!changed ? "蛋黄侦探：先在餐盘 B 改一个变量，我再和你一起读结果。"
        : "蛋黄侦探：这次纤维差为 "+(fiber.diff===null?"未知":fmt(fiber.diff)+" g")+"。A 的主要纤维来源是"+(strongestA??"未知")+"，B 的是"+(strongestB??"未知")+"。";
      const record=button(selectedHistory ? "已保存实验 ✓" : "保存实验",() => {
        state.history.unshift({id:Date.now(),a:copyMeal(baseline),b:copyMeal(draft),guess:guess.trim()});
        state.history=state.history.slice(0,40);
        selectedHistory=state.history[0].id;
        discover(state,"experiment",true);discover(state,"meal");
        draft.forEach(row => unlockFood(row.id));
        save();ctx.reward("实验已记入手账");render();
      },"primary");
      record.disabled=!changed || !draft.length || selectedHistory!==null;
      const live = el("div","stack");
      const ask=button("请蛋黄侦探用直答解释",() => {
        const describe = meal => meal.map(row => foodById[row.id].name+" "+row.grams+"g").join("、").slice(0,180);
        const query="A "+describe(baseline)+"；B "+describe(draft)+"；已计算的膳食纤维差 "+fmt(fiber.diff)+"g。解释可能原因并给一个控制变量建议。";
        remoteAsk(query,live,ask);
      });
      ask.disabled=!changed || !draft.length;
      const history=el("details","card stack",el("summary","","实验历史 · "+state.history.length));
      for (const [index,item] of state.history.entries()) {
        history.append(button("实验 "+(state.history.length-index)+(item.guess?" · "+item.guess:""),() => {
          baseline=copyMeal(item.a);draft=copyMeal(item.b);guess=item.guess;selectedHistory=item.id;render();
        }));
      }
      const rebase=button("改用当前餐食为 A",() => {baseline=copyMeal(state.meal);draft=copyMeal(baseline);guess="";selectedHistory=null;render();});
      rebase.disabled=!state.meal.length;
      root.replaceChildren(el("div","split",left,right),field("写下你的猜想",prediction),
        el("div","table-wrap",table),summary,
        el("div","actions",record,button("重置 B",() => {draft=copyMeal(baseline);guess="";selectedHistory=null;render();}),
          rebase,ask,
          button("调查米饭与纤维",() => showKnowledge("rice"))),
        live,history,button("前往人体探索墙",() => travel("body")));

    }
    render();
  }
  return {fridge:renderFridge,island,lab};
}
