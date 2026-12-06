import test from "node:test";
import assert from "node:assert/strict";
import {groupViewpoints} from "../public/viewpoint-card.mjs";

const sources=Array.from({length:7},(_,index)=>({
  title:String(index),url:"https://example.com/source-"+index,type:index%2?"知乎讨论":"全网检索结果",
}));
const group=(synthesis,selected=[6,4,2,1,0,3,5])=>
  groupViewpoints({mode:"live",sources,selected,synthesis});
const titles=list=>list.map(source=>source.title);

test("viewpoints keep selected ranking and use zero-based citations with a two-source limit",()=>{
  const {columns,count}=group("**支持方**：[0][2][4]，反对：[1]；补充：[3][5][6]");
  assert.equal(count,7);
  assert.deepEqual(titles(columns.支持),["4","2"]);
  assert.deepEqual(titles(columns.反对),["1"]);
  assert.deepEqual(titles(columns.补充),["6","3"]);
});

test("conflicting positions and unlabeled discussion remain supplemental",()=>{
  const {columns}=group("支持：[0]；反对：[0]；来源[1]认为复杂；证据不足，不能判断[2]",[0,1,2]);
  assert.deepEqual(columns.支持,[]);
  assert.deepEqual(columns.反对,[]);
  assert.deepEqual(titles(columns.补充),["0","1"]);
});

test("errors, duplicate links, and a lone verifiable source do not produce a comparison",()=>{
  const copy={...sources[0],url:sources[0].url+"#duplicate"};
  const invalid={...sources[1],url:"javascript:alert(1)"};
  for(const mode of ["partial","error"]){
    const {columns,count}=groupViewpoints({mode,sources:[sources[0],copy,invalid],selected:[0,1,2],synthesis:"支持：[0]；反对：[1]"});
    assert.equal(count,mode==="partial"?1:0);
    assert.deepEqual(Object.values(columns).flat(),[]);
  }
});
