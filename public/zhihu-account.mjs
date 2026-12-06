import {el,button,link} from "./ui.mjs";

const toolbar=document.querySelector("#game .toolbar");
const hot=button("知乎热榜",openHot,"pill zhihu-entry");
const account=button("知乎登录",openAccount,"pill zhihu-entry zhihu-account-entry");
toolbar.append(hot,account);
const heading=el("h2","", "");
heading.id="zhihu-dialog-title";
const close=button("关闭",()=>dialog.close(),"pill");
const body=el("div","zhihu-dialog-body");
const dialog=el("dialog","zhihu-dialog",el("header","zhihu-dialog-head",heading,close),body);
dialog.id="zhihu-dialog";
dialog.setAttribute("aria-labelledby",heading.id);
for(const trigger of [hot,account]) trigger.setAttribute("aria-controls",dialog.id);
const game=toolbar.closest("#game");
dialog.addEventListener("close",()=>game.classList.remove("zhihu-dialog-open"));
document.body.append(dialog);
let user=null,enabled=false,loginNote="",revision=0;

async function get(path,options){
  const result=await fetch("./api/zhihu/"+path,{...options,signal:AbortSignal.timeout(13000)});
  const value=await result.json();
  if(!result.ok)throw Object.assign(Error(value.error??"请求暂时失败。"),{status:result.status});
  return value;
}
function image(url,className){
  if(!url)return null;
  const img=el("img",className);
  img.src=url;
  img.alt="";
  img.loading="lazy";
  img.referrerPolicy="no-referrer";
  img.addEventListener("error",()=>img.remove(),{once:true});
  return img;
}
function avatar(profile){
  const placeholder=el("span","zhihu-avatar",Array.from(profile.name)[0]??"知",image(profile.avatar,""));
  placeholder.setAttribute("aria-hidden","true");
  return placeholder;
}
async function refreshProfile(){
  const result=await get("me");
  user=result.user;
  enabled=result.enabled;
  account.replaceChildren(...(user?[avatar(user),el("span","zhihu-header-name",user.name)]:["知乎登录"]));
  account.setAttribute("aria-label",user?"打开知乎用户中心，"+user.name:"知乎登录");
}
function message(text){
  const node=el("p","zhihu-message",text);
  node.setAttribute("role","status");
  return node;
}
function panel(title){
  heading.textContent=title;
  body.replaceChildren();
  if(!dialog.open)dialog.showModal();
  game.classList.add("zhihu-dialog-open");
  return ++revision;
}
const active=id=>id===revision&&dialog.open;
const kinds={answer:"回答",article:"文章",zvideo:"视频",pin:"想法",question:"问题"};
const countFormatter=new Intl.NumberFormat("zh-CN");
function statsText(stats){
  return stats.filter(([n])=>n!==null).map(([n,key])=>countFormatter.format(n)+" "+key).join(" · ");
}
function article(item,hotItem=false){
  const stats=hotItem?"":statsText([[item.likes,"赞同"],[item.comments,"评论"]]);
  return el("li","zhihu-row",hotItem?el("span","zhihu-rank",String(item.rank)):null,
    el("div","zhihu-row-text",link(item.title,item.url),item.summary&&el("p","",item.summary),
      !hotItem&&el("small","",[kinds[item.kind],stats].filter(Boolean).join(" · "))),
    hotItem?image(item.thumbnail,"zhihu-cover"):null);
}

async function openHot(){
  const id=panel("知乎热榜");
  body.replaceChildren(message("正在加载知乎热榜…"));
  try{
    const result=await get("hot");
    if(!active(id))return;
    body.replaceChildren(el("p","zhihu-message","更新于 "+new Date(result.updatedAt).toLocaleString("zh-CN")),
      result.items.length?el("ol","zhihu-list",...result.items.map(item=>article(item,true))):message("热榜暂时没有条目。"));
  }catch(error){
    if(active(id))body.replaceChildren(message(error.message),button("重试",openHot,"pill"));
  }
}

async function openAccount(){
  const id=panel("知乎用户中心");
  body.replaceChildren(message("正在读取登录状态…"));
  try{await refreshProfile();}
  catch(error){if(active(id))body.replaceChildren(message(error.message),button("重试",openAccount,"pill"));return;}
  if(!active(id))return;
  if(!user){
    const authorize=enabled?el("a","pill zhihu-login-link","前往知乎授权"):null;
    if(authorize)authorize.href="./api/zhihu/login";
    body.replaceChildren(message(loginNote||(enabled?"登录后可查看关注的人和公开创作。":"知乎登录尚未配置。")),authorize);
    return;
  }
  const profile=user;
  const end=button("退出登录",async()=>{
    end.disabled=true;
    try{await get("logout",{method:"POST"});await openAccount();}
    catch(error){end.disabled=false;if(active(id))body.prepend(message(error.message));}
  },"pill");
  body.replaceChildren(el("section","zhihu-profile",avatar(profile),el("div","",el("h3","",profile.name),
    profile.headline&&el("p","",profile.headline),profile.description&&el("p","",profile.description),
    profile.url&&link("知乎个人主页",profile.url)),end));
  body.append(pageList("关注的人","following",item=>el("li","zhihu-row",avatar(item),
    el("div","zhihu-row-text",item.url?link(item.name,item.url):el("strong","",item.name),
      item.headline&&el("p","",item.headline),el("small","",statsText([[item.followers,"粉丝"]])))),id),
    pageList("创作信息","creations",item=>article(item),id));
}

function pageList(title,path,render,id){
  const list=el("ul","zhihu-list");
  const status=message("");
  const more=button("加载更多",load,"pill");
  let offset="0";
  async function load(){
    more.disabled=true;
    status.textContent="正在加载…";
    try{
      const page=await get(path+"?"+new URLSearchParams({offset}));
      if(!active(id))return;
      list.append(...page.items.map(render));
      offset=page.nextOffset;
      more.hidden=offset===null;
      more.textContent="加载更多";
      status.textContent=list.children.length
        ?(more.hidden?"已显示全部":"已加载 "+list.children.length+" 条"):"暂无公开条目。";
    }catch(error){
      if(!active(id))return;
      if(error.status===401){loginNote=error.message;await openAccount();return;}
      status.textContent=error.message;
      more.textContent="重试";
    }finally{
      more.disabled=false;
    }
  }
  const section=el("section","zhihu-account-list",el("h3","",title),list,status,more);
  void load();
  return section;
}

const resultUrl=new URL(location.href);
if(resultUrl.searchParams.has("zhihu")){
  if(resultUrl.searchParams.get("zhihu")==="error")loginNote="知乎授权未完成，请重新登录。";
  resultUrl.searchParams.delete("zhihu");
  history.replaceState(history.state,"",resultUrl);
}
void refreshProfile().catch(()=>{});
