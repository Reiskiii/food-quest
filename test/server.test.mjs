import test from "node:test";
import assert from "node:assert/strict";
import {createGameServer} from "../server.mjs";
import {askSprout,investigate,normalizeSources} from "../src/zhihu.mjs";

test("server serves the game and accurately reports unavailable credentials",async t => {
  const server=createGameServer();
  t.after(() => new Promise(resolve => server.close(resolve)));
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
  const root="http://127.0.0.1:"+server.address().port;
  assert.match(await fetch(root).then(r=>r.text()),/今天吃什么？/);
  assert.match((await fetch(root+"/app.mjs")).headers.get("content-type"),/javascript/);
  assert.deepEqual(await fetch(root+"/api/status").then(r=>r.json()),{zhihu:false,agent:"local"});
  assert.equal(await fetch(root+"/api/research").then(r=>r.status),400);
  const result=await fetch(root+"/api/research?q="+encodeURIComponent("蛋白质")).then(r=>r.json());
  assert.equal(result.mode,"unconfigured");
  assert.deepEqual(result.sources,[]);
});

test("investigation calls both documented searches, verifies indexes and preserves sources",async () => {
  const calls=[];
  const fetcher=async (url,options) => {
    calls.push({url,options});
    if (url.includes("completions")) return Response.json({choices:[{message:{content:JSON.stringify({
      candidates:[1,1,55,0],synthesis:"社区条目 [0] 可与资料 [1] 对照。"
    })}}]});
    const own=url.includes("zhihu_search");
    return Response.json({Code:0,Data:{Items:[{Title:"<em>测试条目</em>",
      Url:own?"https://www.zhihu.com/question/1?utm_source=fixture":"https://example.org/evidence",
      AuthorName:"测试作者",ContentText:"资料摘要"}]}});
  };
  const result=await investigate("蛋白质",{secret:"fixture-secret",fetcher});
  assert.equal(result.mode,"live");
  assert.equal(result.sources[0].type,"知乎讨论");
  assert.equal(result.sources[1].type,"全网检索结果");
  assert.match(result.sources[0].url,/utm_source=fixture/);
  assert.deepEqual(result.selected,[1,0]);
  assert.match(result.synthesis,/\[1\]/);
  assert.equal(calls.length,3);
  assert.ok(calls.every(call=>call.options.headers.Authorization==="Bearer fixture-secret"));
  assert.ok(calls.every(call=>/^\d+$/.test(call.options.headers["X-Request-Timestamp"])));
  assert.deepEqual(normalizeSources([{Title:"其他网站",Url:"https://example.org"}],true),[]);
});

test("a failed provider does not lose the other provider's sources",async () => {
  const fetcher=async url => url.includes("global_search") ?
    Response.json({Code:0,Data:{Items:[{Title:"参考资料",Url:"https://example.org/reference"}]}}) :
    new Response("",{status:503});
  const result=await investigate("纤维",{secret:"fixture-secret",fetcher});
  assert.equal(result.mode,"partial");
  assert.equal(result.sources.length,1);
  assert.equal(result.analysisUnavailable,true);
});

test("Zhida gets its JSON contract in the user message",async () => {
  const fetcher=async (_url,options) => {
    const messages=JSON.parse(options.body).messages;
    assert.equal(messages.at(-1).role,"user");
    assert.match(messages.at(-1).content,/explanation.*nextQuestion/);
    assert.match(messages.at(-1).content,/氨基酸/);
    return Response.json({choices:[{message:{content:JSON.stringify({explanation:"氨基酸组成蛋白质。",nextQuestion:"蛋白质在哪里消化？"})}}]});
  };
  const result=await askSprout("氨基酸与蛋白质是什么关系？",{secret:"fixture-secret",fetcher});
  assert.equal(result.mode,"live");
  assert.equal(result.nextQuestion,"蛋白质在哪里消化？");
});
