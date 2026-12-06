import {verifiedSources,evidenceSummary} from "./claim-evidence.mjs";
import {el,button,link} from "./ui.mjs";

const missingViewpoints="暂无可核实观点";
const viewpointDisclaimer="观点来自实时检索，仅作学习参考，不构成健康建议";
const viewpointColumns=["支持","反对","补充"];

export function groupViewpoints(payload){
  const columns={支持:[],反对:[],补充:[]};
  if(!["live","partial"].includes(payload?.mode) || !Array.isArray(payload.sources))return {columns,count:0};
  const {sources}=payload;
  const stances=new Map();
  const synthesis=typeof payload.synthesis==="string"?payload.synthesis.replace(/\*\*/g,""):"";
  const citations=/\[(\d+)\]/g;
  for(const clause of synthesis.split(/[。！？；;\n]|[，,](?=\s*(?:支持|反对|补充)(?:方|观点|资料)?\s*[:：])/)){
    // Only explicit, clause-level stance labels can assign a citation.
    const label=clause.match(/^\s*(?:[-•]\s*)?(?:【(支持|反对|补充)】|(支持|反对|补充)(?:方|观点|资料)?(?=\s*[:：\[]))/);
    const inline=clause.match(/^\s*(?:(?:资料|来源|结果|研究|讨论)\s*)?((?:\[\d+\]\s*)+)(明确)?(支持|反对|补充)(?=[这一该上述「“]|\s*[:：])/);
    const stance=label?.[1]??label?.[2]??inline?.[3];
    const rest=clause.slice((label??inline)?.[0].length??0);
    if(!stance || /支持|反对|补充|不能判断|证据不足|未表态/.test(rest))continue;
    for(const [,number] of (inline?.[1]??rest).matchAll(citations)){
      const index=Number(number);
      if(!stances.has(index))stances.set(index,new Set());
      stances.get(index).add(stance);
    }
  }
  const indexed=Array.isArray(payload.selected)?payload.selected:sources.map((_,index)=>index);
  const selected=indexed.filter(index=>Number.isInteger(index)&&index>=0&&index<sources.length).map(index=>sources[index]);
  const usable=verifiedSources(selected);
  if(usable.length<2)return {columns,count:usable.length};
  for(const source of usable){
    const labels=stances.get(sources.indexOf(source));
    const column=labels?.size===1?[...labels][0]:"补充";
    if(columns[column].length<2)columns[column].push(source);
  }
  return {columns,count:usable.length};
}

export function createViewpointCard({request,remoteAsk,evidenceUI}){
  const heading=el("h4");
  const badgeSlot=el("span","viewpoint-badge-slot");
  const field=el("input","viewpoint-query");
  field.type="search";
  field.maxLength=150;
  field.setAttribute("aria-label","对照问题");
  const search=el("button","viewpoint-control","查找观点");
  search.type="submit";
  const results=el("div","viewpoint-grid");
  const status=el("p","viewpoint-status");
  status.setAttribute("role","status");
  const form=el("form","viewpoint-search",field,search);
  const follow=button("继续追问 ↗",next,"viewpoint-control");
  const card=el("section","viewpoint-card",el("header","viewpoint-heading",heading,badgeSlot),form,status,results,
    el("footer","viewpoint-footer",el("small","",viewpointDisclaimer),follow));
  let current="", followUps=0, generation=0, answerForRound=null;
  follow.disabled=true;

  function updateColumns(columns,animate){
    let index=0;
    const entries=viewpointColumns.map(label=>el("section","viewpoint-column",el("h5","",label),
      ...(columns[label].length?columns[label].map(source=>{
        const kind=el("span","viewpoint-kind",source.type);
        kind.dataset.kind=source.type==="知乎讨论"?"community":"web";
        const entry=el("article","viewpoint-source",link(source.title,source.url),
          el("p","viewpoint-meta",el("span","",source.author||"作者未标注"),kind),
          el("p","",evidenceSummary(source.summary)||"暂无摘要"),link("读原文",source.url));
        if(animate)entry.style.setProperty("--viewpoint-delay",index++*120+"ms");
        return entry;
      }):[el("p","viewpoint-empty",missingViewpoints)])));
    results.classList.toggle("is-entering",animate);
    results.replaceChildren(...entries);
  }

  async function run(question,{continuing=false,answer=null}={}){
    current=question.trim().slice(0,150);
    if(!current || !card.isConnected)return;
    const id=++generation;
    if(!continuing)followUps=0;
    answerForRound=answer;
    field.value=current;
    heading.textContent=current;
    badgeSlot.replaceChildren();
    results.replaceChildren();
    follow.disabled=true;
    status.textContent="蛋黄侦探正在查找知乎讨论…";
    const payload=await request("research",current).catch(()=>null);
    if(id!==generation || !card.isConnected)return;
    const {columns,count}=groupViewpoints(payload);
    const shown=Object.values(columns).flat();
    const animate=count>=2 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    updateColumns(columns,animate);
    if(count>=2)badgeSlot.append(evidenceUI.badge(current,{sources:shown}));
    const discussions=shown.filter(item=>item.type==="知乎讨论").length;
    const finalStatus=count<2?missingViewpoints+"，换个问法试试":
      "本次并置 "+shown.length+" 条来源，其中 "+discussions+" 篇知乎讨论。立场不明确的资料归入「补充」。";
    status.textContent=animate&&discussions?"蛋黄侦探正在翻 "+discussions+" 篇知乎讨论…":finalStatus;
    if(animate){
      const animations=results.getAnimations({subtree:true});
      await Promise.allSettled(animations.map(animation=>animation.finished));
      if(id!==generation || !card.isConnected)return;
      status.textContent=finalStatus;
    }
    if(followUps===3)status.append(" 可以换个方向再问。");
    follow.disabled=count<2 || followUps===3;
  }

  async function next(){
    if(follow.disabled)return;
    const id=generation;
    follow.disabled=true;
    status.textContent="蛋黄侦探正在想下一问…";
    const instruction="围绕这道问题提出一个中性、可核实的后续问题，写入 nextQuestion；只延伸一个变量，不给个人健康建议。当前问题："+current;
    const suggestion=await Promise.resolve(answerForRound).catch(()=>null);
    if(id!==generation || !card.isConnected)return;
    const answer=suggestion?.mode==="live"&&suggestion.nextQuestion?suggestion:await remoteAsk(instruction).catch(()=>null);
    if(id!==generation || !card.isConnected)return;
    const question=answer?.mode==="live"&&typeof answer.nextQuestion==="string"?answer.nextQuestion.trim():"";
    if(!question || question.slice(0,150)===current){
      status.textContent="暂时没有新的追问，可以换个方向再问。";
      return;
    }
    followUps++;
    await run(question,{continuing:true});
  }

  form.addEventListener("submit",event=>{event.preventDefault();void run(field.value);});
  return {card,run};
}
