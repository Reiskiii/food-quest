import test from "node:test";
import assert from "node:assert/strict";
import {foodById} from "../public/foods.mjs";
import {stovePair,stovePairs,stoveProgress,stoveRecords,stoveWaterNote} from "../public/stove-data.mjs";

test("the eight stove pairs keep real ingredient records separate from illustrative weights",()=>{
  assert.equal(stovePairs.length,8);
  assert.deepEqual(stovePairs.map(pair=>pair.method).filter(method=>method!=="水煮"),["烤"]);
  for(const pair of stovePairs){
    assert.notEqual(pair.raw,pair.cooked);
    for(const id of [pair.raw,pair.cooked]){
      assert.ok(foodById[id]);
      assert.equal(typeof foodById[id].per100g.energy,"number");
      assert.equal(typeof foodById[id].per100g.fiber,"number");
    }
  }
  for(const id of ["apple","banana","whole-milk","peanuts","white-rice","fried-egg"])assert.equal(stovePair(id),undefined);
  assert.match(stoveWaterNote(stovePair("white-rice-raw")),/240 g/);
  assert.doesNotMatch(stoveWaterNote(stovePair("chicken-breast")),/吸水/);
});

test("stove records survive replay while the badge counts each pair once",()=>{
  assert.deepEqual(stoveRecords({}),[]);
  const record=raw=>({raw,labels:[{name:"样品",condition:"生",grams:100},{name:"样品",condition:"熟",grams:100}]});
  const state={stoveNotes:[record("eggs"),record("eggs"),record("broccoli"),record("white-rice-raw"),record("apple"),null]};
  assert.equal(stoveRecords(state).length,4);
  assert.equal(stoveProgress(state),3);
});
