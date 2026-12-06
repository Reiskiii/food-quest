import {el,button,link} from "./ui.mjs";

const evidenceLifetime=5*60*1000;
const evidenceTypes={"知乎讨论":"community","全网检索结果":"web"};

function evidenceQuery(text){
  return text.trim().replace(/\s+/g," ").slice(0,150);
}

export function verifiedSources(sources){
  const seen=new Set();
  return sources.filter(source=>{
    if(typeof source?.title!=="string" || !source.title.trim() || !Object.hasOwn(evidenceTypes,source.type))return false;
    let url;
    try {url=new URL(source.url);} catch {return false;}
    if(!["http:","https:"].includes(url.protocol) || url.username || url.password)return false;
    url.hash="";
    if(seen.has(url.href))return false;
    seen.add(url.href);
    return true;
  });
}

export function evidenceSummary(summary){
  const characters=Array.from((summary??"").trim());
  return characters.length>120?characters.slice(0,119).join("")+"…":characters.join("");
}

// Own the shared search cache and render an inline drawer beside each claim.
export function createEvidenceUI(request){
  const cache=new Map(), pending=new Map(), jobs=new WeakMap();
  let activeDrawer, nextId=0;
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!target.isConnected){observer.unobserve(target);continue;}
      if(isIntersecting){
        observer.unobserve(target);
        jobs.get(target)?.();
      }
    }
  });

  function remember(query,payload){
    if(!["live","partial"].includes(payload?.mode))return;
    const sources=Array.isArray(payload.sources)?payload.sources:[];
    const ordered=Array.isArray(payload.selected)?payload.selected.map(index=>sources[index]):sources;
    cache.set(evidenceQuery(query),{expires:Date.now()+evidenceLifetime,sources:verifiedSources(ordered)});
    if(cache.size>120)cache.delete(cache.keys().next().value);
  }

  function cached(query){
    const item=cache.get(query);
    if(item?.expires>Date.now())return item.sources;
    cache.delete(query);
  }

  function lookup(query){
    const saved=cached(query);
    if(saved)return Promise.resolve(saved);
    if(!pending.has(query)){
      pending.set(query,request("research",query)
        .then(payload=>{
          remember(query,payload);
          return cached(query)??[];
        })
        .catch(()=>[])
        .finally(()=>pending.delete(query)));
    }
    return pending.get(query);
  }

  function close(restoreFocus){
    if(!activeDrawer)return;
    const {drawer,control}=activeDrawer;
    activeDrawer=null;
    drawer.remove();
    control.setAttribute("aria-expanded","false");
    if(restoreFocus&&control.isConnected)control.focus({preventScroll:true});
  }

  document.addEventListener("keydown",event=>{
    if(event.key!=="Escape" || !activeDrawer?.drawer.isConnected)return;
    event.preventDefault();
    event.stopPropagation();
    close(true);
  },true);

  function badge(text,{sources:supplied,note}={}){
    const query=evidenceQuery(text);
    const holder=el("span","claim-evidence");
    const unavailable=el("span","claim-evidence-unavailable","暂无出处");

    function render(sources){
      if(!sources.length){holder.replaceChildren(unavailable);return;}
      const id="claim-sources-"+(++nextId);
      const control=button("查 "+sources.length+" 条",()=>{
        if(activeDrawer?.control===control){close(true);return;}
        close(false);
        const closeButton=button("关闭",()=>close(true),"claim-evidence-close");
        const list=el("span","claim-evidence-list",...sources.map(source=>{
          const kind=el("span","claim-evidence-kind",source.type);
          kind.dataset.kind=evidenceTypes[source.type];
          return el("span","claim-evidence-entry",link(source.title,source.url),
            el("span","claim-evidence-meta",el("span","",source.author||"作者未标注"),kind),
            el("span","claim-evidence-copy",evidenceSummary(source.summary)),
            el("span","claim-evidence-scope",source.scope),link("读原文",source.url));
        }));
        const drawer=el("span","claim-evidence-drawer",
          el("span","claim-evidence-heading",el("strong","","数据出处"),closeButton),
          note?el("span","claim-evidence-note",note):null,list,
          el("span","claim-evidence-footer","观点来自实时检索，仅作学习参考，不构成健康建议"));
        drawer.id=id;
        drawer.setAttribute("role","region");
        drawer.setAttribute("aria-label","数据出处");
        holder.append(drawer);
        control.setAttribute("aria-expanded","true");
        activeDrawer={drawer,control};
        closeButton.focus({preventScroll:true});
      },"claim-evidence-trigger");
      control.setAttribute("aria-controls",id);
      control.setAttribute("aria-expanded","false");
      holder.replaceChildren(control);
    }

    const existing=supplied?verifiedSources(supplied):cached(query);
    if(existing)render(existing);
    else if(!query || location.protocol==="file:" || !navigator.onLine)render([]);
    else {
      holder.append(el("span","claim-evidence-unavailable","查找出处…"));
      jobs.set(holder,async ()=>{
        const sources=await lookup(query);
        if(holder.isConnected)render(sources);
      });
      observer.observe(holder);
    }
    return holder;
  }

  function sentences(text){
    return (text.match(/[^。！？]+[。！？]*/g)??[text]).flatMap(sentence=>[sentence,badge(sentence)]);
  }

  return {badge,remember,sentences};
}
