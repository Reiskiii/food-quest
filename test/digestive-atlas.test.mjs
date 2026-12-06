import test from "node:test";
import assert from "node:assert/strict";
import {anatomy,atlasMarkup,atlasSize} from "../public/digestive-atlas.mjs";
import {concepts,bodyPoints,journeys} from "../public/knowledge.mjs";

test("digestive labels, discovery targets and journey markers refer to the same organs",()=>{
  const svg=atlasMarkup(),organs=Object.entries(anatomy);
  assert.equal(organs.length,9);
  assert.equal(new Set(organs.map(([,organ])=>organ.color)).size,9);
  for(const [id,{label,point}] of organs){
    assert.equal(label,concepts[id].title);
    assert.equal(concepts[id].source,"digestion");
    assert.ok(svg.includes('data-label="'+id+'"'));
    assert.ok(svg.includes('data-tissue="'+id+'"'));
    assert.deepEqual(bodyPoints[id],point.map((n,i)=>100*n/atlasSize[i]));
  }
  for(const steps of Object.values(journeys))for(const [id] of steps)assert.ok(bodyPoints[id] && concepts[id]);
});

test("the nine straight callouts in the rendered SVG never intersect",()=>{
  const lines=Array.from(atlasMarkup().matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g),
    match=>[match.slice(1,3).map(Number),match.slice(3,5).map(Number)]);
  assert.equal(lines.length,9);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  for(const [i,[a,b]] of lines.entries())for(const [c,d] of lines.slice(i+1)){
    assert.ok(cross(a,b,c)*cross(a,b,d)>0 || cross(c,d,a)*cross(c,d,b)>0);
  }
});
