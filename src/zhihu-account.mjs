import {randomBytes} from "node:crypto";

const platform="https://developer.zhihu.com";
const oauth="https://openapi.zhihu.com";
const pendingCookie="fq_zhihu_pending";
const sessionCookie="fq_zhihu_session";
const loginWindow=600;
const pageSize=20;
const nonce=()=>randomBytes(32).toString("base64url");
const clean=(value,limit=300)=>typeof value==="string"?value.replace(/<[^>]*>/g,"").trim().slice(0,limit):"";
const stats=value=>Number.isSafeInteger(value)&&value>=0?value:null;

function trustedUrl(value,domain){
  try {
    const url=new URL(value);
    if(url.protocol==="https:"&&!url.username&&!url.password&&!url.port &&
      (url.hostname===domain || url.hostname.endsWith("."+domain)))return url.href;
  }catch{}
  return "";
}

function readProfile(payload){
  const user=payload.data?.user??payload.data??payload.user??payload;
  const name=clean(user.name??user.fullname??user.nickname??user.Fullname,100);
  const slug=clean(user.url_token??user.urlToken??user.UrlToken,100);
  if(!name||!(user.hash_id||user.uid||user.id||slug))throw Error("Missing Zhihu profile identity");
  const publicUrl=trustedUrl(user.profile_url??user.url,"zhihu.com");
  return {name,headline:clean(user.headline??user.Headline),description:clean(user.description,500),
    avatar:trustedUrl(user.avatar_path??user.avatar_url??user.avatar??user.avatarUrl??user.AvatarUrl,"zhimg.com"),
    url:publicUrl&&!publicUrl.startsWith(oauth+"/")?publicUrl:
      (slug?"https://www.zhihu.com/people/"+encodeURIComponent(slug):"")};
}

function normalizeContent(item){
  const title=clean(item?.Title,180),url=trustedUrl(item?.Url,"zhihu.com");
  if(!title||!url)return null;
  return {title,url,summary:clean(item.Summary),kind:clean(item.ContentType,20),
    likes:stats(item.LikeCount),comments:stats(item.CommentCount),createdAt:stats(item.CreatedAt)};
}

function normalizeFollowee(item){
  const name=clean(item?.Fullname,100);
  if(!name)return null;
  return {name,headline:clean(item.Headline),url:trustedUrl(item.Url,"zhihu.com"),
    avatar:trustedUrl(item.AvatarUrl,"zhimg.com"),followers:stats(item.FollowerCount)};
}

function queryCookie(req,name){
  return req.headers.cookie?.split(";").map(part=>part.trim()).find(part=>part.startsWith(name+"="))?.slice(name.length+1);
}

export function createZhihuAccount({secret,appId,appKey,redirectUri,fetcher=fetch}={}){
  const pending=new Map(),sessions=new Map();
  const followRoutes=new Map([["/api/zhihu/following","followees"],["/api/zhihu/creations","contents"]]);
  let callback,hotCache,hotRequest;
  try {
    const url=new URL(redirectUri);
    if((url.protocol==="https:" || url.protocol==="http:" && ["localhost","127.0.0.1"].includes(url.hostname)) &&
      !url.username&&!url.password&&!url.hash&&!url.search && url.pathname==="/api/zhihu/callback")callback=url;
  }catch{}
  const enabled=Boolean(secret&&appId&&appKey&&callback);
  const cookie=(name,value,age)=>name+"="+value+"; Path=/; HttpOnly; SameSite=Lax; Max-Age="+age+
    (callback?.protocol==="https:"?"; Secure":"");
  const json=(res,status,value)=>res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}).end(JSON.stringify(value));
  const redirect=(res,path,cookies=[])=>res.writeHead(303,{Location:path,"Set-Cookie":cookies,"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}).end();
  const error=(res,status,message)=>json(res,status,{error:message});
  function keep(map,key,value,limit){
    const now=Date.now();
    for(const [id,entry] of map)if(entry.until<=now)map.delete(id);
    if(map.size>=limit)map.delete(map.keys().next().value);
    map.set(key,value);
  }
  async function zhihuJson(url,options){
    const response=await fetcher(url,{...options,redirect:"error",signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Object.assign(Error("Zhihu request failed"),{status:response.status});
    return response.json();
  }
  async function data(path,params,token){
    const headers={Authorization:"Bearer "+secret,"Content-Type":"application/json",
      "X-Request-Timestamp":String(Math.floor(Date.now()/1000))};
    if(token)headers["X-OAuth-Token"]=token;
    const payload=await zhihuJson(platform+"/api/v1/"+path+"?"+new URLSearchParams(params),{headers});
    if(Number(payload?.Code??payload?.code)!==0)throw Object.assign(Error("Zhihu data error"),{
      status:Number(payload?.Code??payload?.code)===20001?401:502});
    const result=payload.Data??payload.data;
    if(!Array.isArray(result?.Items))throw Error("Missing Zhihu data items");
    return result;
  }
  async function hotList(){
    if(hotCache?.until>Date.now())return hotCache.value;
    hotRequest??=data("content/hot_list",{Limit:30}).then(result=>{
      const items=result.Items.flatMap((item,index)=>{
        const title=clean(item?.Title,180),url=trustedUrl(item?.Url,"zhihu.com");
        return title&&url?[{rank:index+1,title,url,summary:clean(item.Summary),
          thumbnail:trustedUrl(item.ThumbnailUrl,"zhimg.com")}]:[];
      });
      const value={items,updatedAt:new Date().toISOString()};
      hotCache={value,until:Date.now()+180000};
      return value;
    }).finally(()=>{hotRequest=null;});
    return hotRequest;
  }

  return async function route(req,res,url){
    const path=url.pathname;
    if(!path.startsWith("/api/zhihu/"))return false;
    const method=path==="/api/zhihu/logout"?"POST":"GET";
    if(req.method!==method){
      res.setHeader("Allow",method);
      error(res,405,"请求方式错误。");
      return true;
    }
    const sessionId=queryCookie(req,sessionCookie);
    const session=sessions.get(sessionId);
    if(session&&session.until<=Date.now())sessions.delete(sessionId);
    try{
      if(path==="/api/zhihu/hot"){
        if(!secret){error(res,503,"知乎热榜尚未配置。");return true;}
        json(res,200,await hotList());
      }else if(path==="/api/zhihu/login"){
        if(!enabled){error(res,503,"知乎登录尚未配置。");return true;}
        const state=nonce();
        keep(pending,state,{until:Date.now()+loginWindow*1000},512);
        const authorize=new URL(oauth+"/authorize");
        authorize.search=new URLSearchParams({app_id:appId,redirect_uri:callback.href,response_type:"code",state});
        redirect(res,authorize.href,[cookie(pendingCookie,state,loginWindow)]);
      }else if(path==="/api/zhihu/callback"){
        const state=url.searchParams.get("state");
        const attempt=pending.get(state);
        const code=url.searchParams.get("authorization_code")??url.searchParams.get("code");
        const expire=cookie(pendingCookie,"",0);
        if(!enabled||!attempt||attempt.until<=Date.now()||state!==queryCookie(req,pendingCookie)||!code||code.length>2048){
          redirect(res,"/?zhihu=error",[expire]);
          return true;
        }
        pending.delete(state);
        try{
          const response=await zhihuJson(oauth+"/access_token",{method:"POST",
            headers:{"Content-Type":"application/x-www-form-urlencoded"},
            body:new URLSearchParams({app_id:appId,app_key:appKey,grant_type:"authorization_code",redirect_uri:callback.href,code})});
          const grant=response.data??response;
          const ttl=Math.min(Number(grant.expires_in),86400);
          if(typeof grant.access_token!=="string"||!grant.access_token||!Number.isSafeInteger(ttl)||ttl<=0)throw Error("Invalid OAuth grant");
          const profile=readProfile(await zhihuJson(oauth+"/user",{headers:{Authorization:"Bearer "+grant.access_token}}));
          const id=nonce();
          sessions.delete(sessionId);
          keep(sessions,id,{token:grant.access_token,profile,until:Date.now()+ttl*1000,pages:new Map(),requests:[]},1024);
          redirect(res,"/?zhihu=connected",[expire,cookie(sessionCookie,id,ttl)]);
        }catch{
          redirect(res,"/?zhihu=error",[expire]);
        }
      }else if(path==="/api/zhihu/me"){
        json(res,200,{enabled,user:sessions.has(sessionId)?session.profile:null});
      }else if(path==="/api/zhihu/logout"){
        if(req.headers.origin&&req.headers.origin!==callback?.origin){
          error(res,403,"请从游戏页面退出登录。");
          return true;
        }
        sessions.delete(sessionId);
        res.setHeader("Set-Cookie",cookie(sessionCookie,"",0));
        json(res,200,{ok:true});
      }else if(followRoutes.has(path)){
        if(!sessions.has(sessionId)){error(res,401,"请先登录知乎。");return true;}
        const offset=url.searchParams.get("offset")??"0";
        if(!/^\d{1,19}$/.test(offset)||BigInt(offset)>9223372036854775807n){
          error(res,400,"分页参数无效。");return true;
        }
        const key=path+":"+offset;
        if(session.pages.has(key)){json(res,200,session.pages.get(key));return true;}
        const now=Date.now();
        session.requests=session.requests.filter(time=>now-time<60000);
        if(session.requests.length>=12){error(res,429,"请稍后再加载。");return true;}
        session.requests.push(now);
        const kind=followRoutes.get(path);
        const result=await data("user/"+kind,{Offset:offset,Limit:pageSize,...(kind==="contents"?{ContentType:"all"}:{})},session.token);
        const next=result.Paging?.NextOffset;
        const nextOffset=typeof next==="string"&&/^\d{1,19}$/.test(next)?next:Number.isSafeInteger(next)&&next>=0?String(next):null;
        const value={items:result.Items.map(kind==="contents"?normalizeContent:normalizeFollowee).filter(Boolean),
          nextOffset:result.Paging?.IsEnd===false&&nextOffset!==offset?nextOffset:null};
        if(session.pages.size>=32)session.pages.delete(session.pages.keys().next().value);
        session.pages.set(key,value);
        json(res,200,value);
      }else error(res,404,"找不到这个知乎功能。");
    }catch(failure){
      if(failure.status===401&&session&&followRoutes.has(path)){
        sessions.delete(sessionId);
        res.setHeader("Set-Cookie",cookie(sessionCookie,"",0));
        error(res,401,"知乎授权已失效或未开通公开数据权限，请重新登录。");
      }else error(res,502,"知乎服务暂时不可用，请稍后重试。");
    }
    return true;
  };
}
