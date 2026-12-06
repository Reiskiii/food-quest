import test from "node:test";
import assert from "node:assert/strict";
import {bodyFoodJourney,bodyPortions,bodyRoutes,communityEvidence,systems} from "../public/body-systems.mjs";
import {foodById} from "../public/foods.mjs";
import {concepts,evidence} from "../public/knowledge.mjs";

test("body research stations have indexed evidence, real food records and three prompts",()=>{
  assert.equal(systems.length,5);
  for(const item of systems){
    assert.ok(concepts[item.id]);
    assert.ok(evidence[item.evidenceKey].url.startsWith("https://"));
    assert.equal(item.questions.length,3);
    assert.equal(item.questions.filter(q=>q.mode==="contrast").length,1);
    assert.equal(item.foods.length,3);
    assert.ok(item.foods.every(id=>foodById[id]?.url));
  }
});

test("feeding keeps raw and cooked foods separate and only routes known positive nutrients",()=>{
  const plate=bodyPortions({meal:[{id:"white-rice",grams:30},{id:"white-rice",grams:40}],pantry:["white-rice","white-rice-raw"]});
  assert.deepEqual(plate.map(row=>[row.id,row.grams]),[["white-rice",70],["white-rice-raw",75]]);
  assert.equal(bodyFoodJourney(foodById["hard-boiled-egg"]),"protein");
  assert.equal(bodyFoodJourney(foodById["brown-rice"]),"starch");
  assert.equal(bodyFoodJourney(foodById["broccoli-cooked"]),"fiber");
  assert.deepEqual(bodyRoutes({per100g:{carbs:1,fiber:null,protein:0}}).map(route=>route.target),["brain","muscle"]);
});

test("contrast separates real provider results from errors, duplicates and untrusted URLs",()=>{
  const base={title:"Fixture",summary:"Provider excerpt",type:"知乎讨论"};
  const entries=["https://www.zhihu.com/question/1","https://www.zhihu.com/question/1?share=1","https://zhihu.com.fake.test/2","https://zhuanlan.zhihu.com/p/3"].map(url=>({...base,url}));
  assert.deepEqual(communityEvidence({mode:"partial",sources:entries}),[entries[0],entries[3]]);
  assert.deepEqual(communityEvidence({mode:"unconfigured",sources:entries}),[]);
});
