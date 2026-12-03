import {foodById} from "./foods.mjs";
import {validMeal} from "./nutrition.mjs";
import {concepts, quizzes} from "./knowledge.mjs";

const storageKey = "food-quest-v1";
const initial = () => ({pantry:[],meal:[],recipe:null,history:[],learned:{},sources:[],favorites:[],quiz:{},visited:[],tours:[],skipped:[],investigations:0});

export function readProgress(storage) {
  try {
    const raw = JSON.parse(storage.getItem(storageKey));
    if (!raw || typeof raw !== "object") return initial();
    const state = {...initial(), ...raw};
    for (const key of ["pantry","history","sources","favorites","visited","tours","skipped"]) {
      if (!Array.isArray(state[key])) state[key] = [];
    }
    state.pantry = state.pantry.filter(id => Object.hasOwn(foodById,id));
    state.meal = validMeal(state.meal);
    state.recipe = raw.recipe ? validMeal(raw.recipe) : null;
    state.history = state.history.filter(entry => entry && Array.isArray(entry.a) && Array.isArray(entry.b));
    for (const key of ["learned","quiz"]) if (!state[key] || typeof state[key]!=="object" || Array.isArray(state[key])) state[key]={};
    return state;
  } catch {
    return initial();
  }
}

export function createProgress(storage) {
  const state = readProgress(storage);
  let available = true;
  return {
    state,
    save() {
      try { storage.setItem(storageKey, JSON.stringify(state)); }
      catch { available = false; }
      return available;
    }
  };
}

export function discover(state,id,understood=false) {
  if (!Object.hasOwn(concepts,id)) return;
  if (understood || !state.learned[id]) state.learned[id] = understood ? "已理解" : "已发现";
}

export function experience(state) {
  return state.pantry.length * 2 + Object.keys(state.learned).length * 4 + state.history.length * 12
    + quizzes.filter(q => state.quiz[q.id] === true).length * 10 + (state.recipe ? 10 : 0) + state.tours.length * 6;
}

const phases = ["IDLE","OBSERVING","PLANNING","SUGGESTING","WAITING","NAVIGATING","EXECUTING","EXPLAINING","EXPANDING","QUIZ","REWARD","COOLDOWN"];

export function nextSuggestion(state, active) {
  const egg = state.meal.some(row => foodById[row.id].group === "egg") || state.pantry.some(id => foodById[id]?.group === "egg");
  const rice = state.meal.some(row => ["rice","brown"].includes(foodById[row.id].group)) || state.meal.length > 0;
  const suggestions = [
    {id:"collect",station:"fridge",prompt:"先打开冰箱，挑三种你想放进餐盘的食材。",when:!state.pantry.length},
    {id:"assemble",station:"island",prompt:"把选好的食材放上备餐台。改变一份的重量，看看餐盘数据如何变化。",when:state.pantry.length && !state.meal.length},
    {id:"compare",station:"lab",prompt:rice ? "餐盘准备好了！如果只换一种食材，膳食纤维会怎么变化？" : "只改变一个变量，看看两份餐盘有什么不同。",when:state.meal.length && !state.history.length},
    {id:"body",station:"body",prompt:egg ? "鸡蛋的蛋白质进入身体后，在哪里进一步分解和吸收？" : "跟着刚刚这顿饭走一遍，看看小肠如何吸收营养。",when:state.history.length && !state.tours.length},
    {id:"source",station:"stars",prompt:"把刚才的发现连进星图，再问我一个你想查证的问题。",when:state.tours.length && !state.investigations},
    {id:"quiz",station:"tasks",prompt:egg ? "来试一道小测验吧：鸡蛋里的蛋白质由什么组成？" : "试一道小测验，看看你能不能找出营养的下一站。",when:state.tours.length && !Object.values(state.quiz).some(Boolean)}
  ];
  const pending = suggestions.filter(item => item.when && !state.skipped.includes(item.id));
  return pending.find(item => item.station === active) ?? pending[0] ?? null;
}

export function createAgent(progress, render) {
  let phase = "IDLE";
  let active = null;
  let waitUntil = 0;
  let suggestion = null;
  let timer;
  function say(next) {
    if (!phases.includes(next)) throw new Error("Unknown agent phase");
    phase = next;
    render({phase,suggestion});
  }
  function observe(station=active) {
    active = station;
    if (performance.now() < waitUntil || ["NAVIGATING","EXECUTING","EXPLAINING","EXPANDING","REWARD","QUIZ"].includes(phase)) return;
    say("OBSERVING");
    say("PLANNING");
    suggestion = nextSuggestion(progress.state,active);
    if (suggestion) say("SUGGESTING");
    say(suggestion ? "WAITING" : "IDLE");
  }
  return {
    observe, say,
    stopNavigation() { if (phase === "NAVIGATING") { say("IDLE"); observe(); } },
    choose(action) {
      if (!suggestion) return null;
      if (action === "go") { say("NAVIGATING"); return suggestion.station; }
      if (action === "skip") { progress.state.skipped.push(suggestion.id); progress.save(); }
      suggestion = null;
      waitUntil = performance.now()+15000;
      say("COOLDOWN");
      clearTimeout(timer);
      timer = setTimeout(observe,15050);
      return null;
    }
  };
}
