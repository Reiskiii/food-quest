import test from "node:test";
import assert from "node:assert/strict";
import {nutritionReading,displayFactor} from "../public/nutrition-display.mjs";
import {foodById} from "../public/foods.mjs";

test("nutrition context uses exact threshold edges and actual food records",()=>{
  assert.equal(nutritionReading("protein",8.99).band,"少");
  assert.equal(nutritionReading("protein",9).band,"适中");
  assert.equal(nutritionReading("protein",24).band,"适中");
  assert.equal(nutritionReading("protein",24.01).band,"多");
  assert.equal(nutritionReading("fat",60).limit,true);
  const reading=nutritionReading("protein",20);
  assert.equal(reading.equivalent,20*100/foodById[reading.comparable.id].per100g.protein);
  assert.equal(nutritionReading("protein",null),null);
  assert.equal(nutritionReading("iron",18).pct,100);
  assert.equal(nutritionReading("sugars",1).pct,null);
  assert.equal(displayFactor([{id:"white-rice",grams:150}],true),2/3);
  assert.equal(displayFactor([{id:"white-rice",grams:150}],false),1);
});
