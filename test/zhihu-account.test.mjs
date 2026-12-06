import test from "node:test";
import assert from "node:assert/strict";
import {createGameServer} from "../server.mjs";

test("hot list, OAuth state, profile, pagination and logout",async t=>{
  const calls=[];
  const redirectUri="https://game.example/api/zhihu/callback";
  const mock=async (target,options)=>{
    const url=new URL(target);
    calls.push({url,options});
    const paged=(items,next)=>({Code:0,Data:{Items:items,Paging:{IsEnd:next===null,NextOffset:next}}});
    switch(url.pathname){
      case "/api/v1/content/hot_list":
        assert.equal(options.headers.Authorization,"Bearer test-platform");
        assert.equal(url.searchParams.get("Limit"),"30");
        return Response.json({Code:0,Data:{Items:[{Title:"热榜",Url:"https://www.zhihu.com/question/1"}]}});
      case "/access_token":
        assert.equal(options.body.get("redirect_uri"),redirectUri);
        assert.equal(options.body.get("code"),"provider-code");
        return Response.json({access_token:"test-user-token",expires_in:300});
      case "/user":
        assert.equal(options.headers.Authorization,"Bearer test-user-token");
        return Response.json({code:20000,data:{fullname:"测试用户",hash_id:"test-subject",
          avatar_path:"https://pic.zhimg.com/avatar.png",url:"https://openapi.zhihu.com/users/1",description:"测试简介"}});
      case "/api/v1/user/followees":
        assert.equal(options.headers["X-OAuth-Token"],"test-user-token");
        return Response.json(paged([{Fullname:"关注对象"}],url.searchParams.get("Offset")==="0"?25:null));
      case "/api/v1/user/contents":
        assert.equal(options.headers["X-OAuth-Token"],"test-user-token");
        assert.equal(url.searchParams.get("ContentType"),"all");
        return Response.json(paged([{Title:"作品",Url:"https://zhuanlan.zhihu.com/p/1",LikeCount:3}],null));
      default: throw Error("Unexpected upstream path");
    }
  };
  const server=createGameServer({secret:"test-platform",appId:"test-app",appKey:"test-key",redirectUri,fetcher:mock});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  t.after(()=>server.close());
  const base="http://127.0.0.1:"+server.address().port+"/api/zhihu/";
  const get=(path,options)=>fetch(base+path,{...options,redirect:"manual"});
  assert.equal((await get("following")).status,401);
  assert.equal((await (await get("hot")).json()).items[0].rank,1);
  await get("hot");
  assert.equal(calls.filter(r=>r.url.pathname.endsWith("hot_list")).length,1);

  const start=await get("login");
  const authorization=new URL(start.headers.get("location"));
  const state=authorization.searchParams.get("state");
  const pending=start.headers.getSetCookie()[0];
  assert.match(pending,/HttpOnly; SameSite=Lax;.*Secure/);
  const browser={cookie:pending.split(";")[0]};
  const mismatch=await get("callback?authorization_code=provider-code",{headers:browser});
  assert.equal(mismatch.headers.get("location"),"/?zhihu=error");
  assert.equal(calls.some(r=>r.url.pathname==="/access_token"),false);

  const callback="callback?"+new URLSearchParams({authorization_code:"provider-code",state});
  const success=await get(callback,{headers:browser});
  assert.equal(success.headers.get("location"),"/?zhihu=connected");
  assert.equal((await get(callback,{headers:browser})).headers.get("location"),"/?zhihu=error");
  const options={headers:{cookie:success.headers.getSetCookie()[1].split(";")[0]}};
  const profile=await (await get("me",options)).json();
  assert.equal(profile.user.name,"测试用户");
  assert.equal(profile.user.avatar,"https://pic.zhimg.com/avatar.png");
  assert.equal(profile.user.description,"测试简介");
  assert.equal(profile.user.url,"");
  assert.equal(JSON.stringify(profile).includes("test-user-token"),false);
  const page=await (await get("following",options)).json();
  assert.equal(page.nextOffset,"25");
  const next=await (await get("following?offset="+page.nextOffset,options)).json();
  assert.equal(next.nextOffset,null);
  assert.equal((await (await get("creations",options)).json()).items[0].likes,3);
  assert.equal((await get("following?offset=-1",options)).status,400);
  assert.equal((await get("logout",options)).status,405);
  assert.equal((await get("logout",{...options,method:"POST"})).status,200);
  assert.equal((await get("creations",options)).status,401);
});
