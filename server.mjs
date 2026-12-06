import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {fileURLToPath,pathToFileURL} from "node:url";
import {resolve,sep,extname} from "node:path";
import {investigate,askSprout} from "./src/zhihu.mjs";
import {createZhihuAccount} from "./src/zhihu-account.mjs";
import {labMotion} from "./scripts/lab-motion.mjs";

const root=fileURLToPath(new URL("./public/",import.meta.url));
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".json":"application/json; charset=utf-8",".webp":"image/webp"};
const json=(res,status,data)=>{res.writeHead(status,{"Content-Type":types[".json"],"Cache-Control":"no-store"});res.end(JSON.stringify(data));};

export function createGameServer(config={}){
  const limits=new Map();
  const cache=new Map();
  const zhihuAccount=createZhihuAccount(config);
  return createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,"http://localhost");
      res.setHeader("X-Content-Type-Options","nosniff");
      res.setHeader("Referrer-Policy","strict-origin-when-cross-origin");
      if(await zhihuAccount(req,res,url))return;
      if(req.method!=="GET"){res.setHeader("Allow","GET");json(res,405,{error:"此地址只接受 GET。"});return;}
      if(url.pathname==="/favicon.ico"){res.writeHead(204);res.end();return;}
      if(url.pathname==="/api/status"){
        json(res,200,{zhihu:Boolean(config.secret),agent:config.secret?"zhida":"local"});
        return;
      }
      if(["/api/research","/api/ask"].includes(url.pathname)){
        const query=(url.searchParams.get("q")??"").trim();
        const maxLength=url.pathname==="/api/ask"?500:150;
        if(!query||query.length>maxLength){json(res,400,{error:"问题长度须为 1 至 "+maxLength+" 个字符。"});return;}
        if(!config.secret){json(res,200,{mode:"unconfigured",sources:[],message:"知乎搜索与直答尚未授权，请在服务端配置 Access Secret。"});return;}
        const key=url.pathname+" "+query;
        const cached=cache.get(key);
        const now=Date.now();
        if(cached?.expires>now){json(res,200,cached.result);return;}
        const ip=req.socket.remoteAddress;
        for(const [id,entry] of limits)if(entry.until<now)limits.delete(id);
        const limit=limits.get(ip)??{count:0,until:now+60000};
        if(limit.count>=12){json(res,429,{error:"请求过于频繁，请稍后再试。"});return;}
        limit.count++;limits.set(ip,limit);
        const result=url.pathname==="/api/research"?await investigate(query,config):await askSprout(query,config);
        if(!result.error&&result.mode==="live"){
          if(cache.size>=100)cache.delete(cache.keys().next().value);
          cache.set(key,{result,expires:now+300000});
        }
        json(res,result.error?502:200,result);
        return;
      }
      const filename=resolve(root,"."+decodeURIComponent(url.pathname==="/"?"/index.html":url.pathname));
      if(!filename.startsWith(resolve(root)+sep)||!types[extname(filename)]){
        json(res,404,{error:"找不到文件。"});return;
      }
      const source=await readFile(filename);
      const bytes=url.pathname==="/kitchen.mjs" ? labMotion(source.toString("utf8")) : source;
      res.writeHead(200,{"Content-Type":types[extname(filename)]});
      res.end(bytes);
    }catch(error){
      json(res,error.code==="ENOENT"?404:500,{error:error.code==="ENOENT"?"找不到文件。":"服务暂时无法完成请求。"});
    }
  });
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const port=Number(process.env.PORT||3000),host=process.env.HOST||"127.0.0.1";
  createGameServer({secret:process.env.ZHIHU_ACCESS_SECRET,model:process.env.FOOD_QUEST_ZHIDA_MODEL,
    appId:process.env.ZHIHU_APP_ID||"1331",appKey:process.env.ZHIHU_APP_KEY,redirectUri:process.env.ZHIHU_REDIRECT_URI})
    .listen(port,host,()=>console.log("Food Quest · http://"+host+":"+port));
}
