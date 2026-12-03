import test from "node:test";
import assert from "node:assert/strict";
import {foods, foodById, nutrients} from "../public/foods.mjs";
import {nutrition, compareMeals,validMeal} from "../public/nutrition.mjs";
import {canStand, route, stationDistance, stations, furniture} from "../public/world-layout.mjs";
import {readProgress,createProgress,discover,nextSuggestion,createAgent} from "../public/state.mjs";

test("USDA seed records have distinct source IDs, nine food groups, and explicit nulls", () => {
  assert.equal(foods.length,61);
  assert.equal(new Set(foods.map(food => food.fdc)).size,61);
  assert.equal(new Set(foods.map(food => food.category)).size,9);
  assert.ok(foods.some(food => Object.values(food.per100g).includes(null)));
  for (const food of foods) {
    assert.match(food.url,/food-details\/\d+\/nutrients$/);
    for (const [key] of nutrients) assert.ok(food.per100g[key]===null || Number.isFinite(food.per100g[key]));
  }
});

test("nutrition preserves missing, zero, weights and a controlled rice substitution", () => {
  const egg={id:"hard-boiled-egg",grams:50};
  assert.equal(nutrition([egg]).protein.value,foodById[egg.id].per100g.protein/2);
  assert.equal(nutrition([egg]).fiber.value,0);
  const a=[{id:"white-rice",grams:150},egg], b=[{id:"brown-rice",grams:150},egg];
  const result=compareMeals(a,b);
  assert.ok(result.fiber.diff>0);
  assert.ok(Math.abs(result.fiber.diff-(foodById["brown-rice"].per100g.fiber-foodById["white-rice"].per100g.fiber)*1.5)<1e-8);
  const missing=foods.find(food => food.per100g.sugars===null);
  assert.equal(nutrition([{id:missing.id,grams:100}]).sugars.value,null);
  assert.equal(compareMeals(a,[...a,{id:missing.id,grams:100}]).sugars.diff,null);
  assert.deepEqual(validMeal([null,{id:"toString",grams:30},{id:egg.id,grams:NaN},egg]),[egg]);
});

test("every station is reachable from spawn and from other stations without crossing furniture", () => {
  const spawn={x:-.48,z:2.68};
  const starts=[spawn,...stations.map(station => route(spawn,station,station).at(-1))];
  for(const item of [...stations,...furniture]) assert.equal(canStand(item.x,item.z),false,item.id);
  assert.equal(canStand(7,0),false);
  for (const start of starts) for (const goal of stations) {
    const path=route(start,goal,goal);
    assert.ok(path,"Expected route to "+goal.id);
    let current=start;
    for (const next of path) {
      for (let ratio=.1;ratio<1.01;ratio+=.1) {
        assert.ok(canStand(current.x+(next.x-current.x)*ratio,current.z+(next.z-current.z)*ratio));
      }
      current=next;
    }
    assert.ok(stationDistance(current.x,current.z,goal)<=.7);
  }
});

test("progress reload, mastery, and adaptive suggestions", () => {
  const values=new Map();
  const storage={getItem:key => values.get(key),setItem:(key,value) => values.set(key,value)};
  const progress=createProgress(storage);
  const events=[];
  const agent=createAgent(progress,e => events.push(e));
  agent.observe();
  assert.equal(events.at(-1).suggestion.id,"collect");
  assert.equal(agent.choose("go"),"fridge");
  assert.equal(events.at(-1).phase,"NAVIGATING");
  progress.state.pantry.push("hard-boiled-egg");
  agent.stopNavigation();
  assert.equal(events.at(-1).suggestion.id,"assemble");
  progress.state.meal=[{id:"hard-boiled-egg",grams:50}];
  progress.state.history.push({a:progress.state.meal,b:[{id:"hard-boiled-egg",grams:65}]});
  discover(progress.state,"protein",true);
  discover(progress.state,"protein");
  progress.save();
  const restored=readProgress(storage);
  assert.equal(restored.learned.protein,"已理解");
  assert.match(nextSuggestion(restored).prompt,/鸡蛋/);
});
