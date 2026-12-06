import {quizTask} from "./quiz-task.mjs";
import {stoveJournal} from "./stove-view.mjs";
import {mountBodyWall} from "./body-wall.mjs";
import {concepts, edges, evidence, quizzes} from "./knowledge.mjs";
import {foodById} from "./foods.mjs";
import {discover, experience} from "./state.mjs";
import {createGalaxyMap, galaxyBranches} from "./galaxy.mjs";
import {el,button,link,field} from "./ui.mjs";

function citation(source) {
  return el("article","card source-card",
    link(source.title,source.url),el("p","subtle",[source.author,source.type,source.scope].filter(Boolean).join(" · ")),
    source.summary && el("p","",source.summary));
}

export function createExplorationViews(ctx) {
  const {state,save,showKnowledge,travel,agent,request,reward,toast,remoteAsk} = ctx;
  let chartMode="sky", node="meal", selectedFood=null;
  let activeMap=null, requestedFocus=null;
  let crumbs=[];
  let closeBody=null;

  function body(root) {
    closeBody?.();
    closeBody=mountBodyWall(root,ctx);
  }

  function stars(root) {
    chartMode="sky";
    const initialFocus=requestedFocus?.id;
    node=requestedFocus?.id ?? "meal";
    selectedFood=requestedFocus?.food ?? null;
    requestedFocus=null;
    crumbs=[];
    const dialog=root.closest("dialog");
    dialog.scrollTop=0;
    const mapLinks=galaxyBranches.flatMap(({id,topics}) => [
      ["meal","关联",id],
      ...topics.flatMap(([topic,...leaves]) => [[id,"关联",topic],...leaves.map(leaf => [topic,"关联",leaf])]),
    ]);
    const knownLinks=new Set(edges.map(([from,,to]) => [from,to].sort().join("/")));
    const graphLinks=[...edges,...mapLinks.filter(([from,,to]) => {
      const key=[from,to].sort().join("/");
      if (knownLinks.has(key)) return false;
      knownLinks.add(key);
      return true;
    })];
    const rootNodes = () => ({...concepts,...Object.fromEntries(state.sources.map(source => [source.id,{
      title:source.label ?? source.title,type:source.type,text:source.summary || source.scope,scope:source.scope,
      sourceItem:source,pos:source.pos
    }]))});
    const graphEdges = () => [...graphLinks,...state.sources.map(s => [s.parent,s.type==="知乎讨论"?"讨论":s.curated?"参考":"相关资料",s.id])];

    function open(id) {
      if (id!==node) {crumbs.push(node);node=id;selectedFood=null;}
      discover(state,id);save();
      render();
    }

    function saveSources(found, parent) {
      let added=0;
      const existing = new Set(state.sources.map(source => source.parent+" "+source.url));
      for (const source of found) {
        if (added>=5 || state.sources.length>=150 || existing.has(parent+" "+source.url)) continue;
        existing.add(parent+" "+source.url);
        const index=state.sources.filter(item => item.parent===parent).length;
        const [x,y]=concepts[parent].pos ?? [50,50];
        const angle=(index%7)*Math.PI*2/7;
        const radius=13+Math.floor(index/7)*7;
        const pos=[Math.max(5,Math.min(95,x+Math.cos(angle)*radius)),Math.max(7,Math.min(91,y+Math.sin(angle)*radius))];
        state.sources.push({...source,id:"source-"+state.sources.length,parent,pos});
        added++;
      }
      if (added) save();
      return added;
    }

    function render() {
      dialog.dataset.starView=chartMode;
      if (chartMode==="sky") {
        let tone="#faf5eb";
        const shell=el("div","galaxy-shell");
        const hudBody=el("div","galaxy-hud-body");
        const hud=el("aside","galaxy-hud");
        const header=button("KNOWLEDGE // 知识节点",()=>{
          const collapsed=hud.classList.toggle("is-collapsed");
          hudBody.hidden=collapsed;
          header.setAttribute("aria-expanded",String(!collapsed));
        },"galaxy-hud-toggle");
        header.setAttribute("aria-controls","galaxy-hud-body");
        header.setAttribute("aria-expanded","true");
        hudBody.id="galaxy-hud-body";
        hud.append(header,hudBody);
        function paintHud(){
          const item=rootNodes()[node];
          if(!item)return;
          hud.style.setProperty("--galaxy-accent",tone);
          const source=item.sourceItem ?? evidence[item.source];
          const food=selectedFood ?? (item.food && foodById[item.food]);
          const related=[...new Set(graphLinks.filter(([a,,b])=>a===node||b===node)
            .map(([a,,b])=>a===node?b:a))].filter(id=>concepts[id]);
          const actions=el("div","galaxy-related");
          for(const id of related.slice(0,6)) actions.append(button(concepts[id].title,event=>{
            if(!activeMap.focus(id)){chartMode="network";open(id);}
            else if(event.detail===0)activeMap.frame.querySelector("[aria-current=true]")?.focus({preventScroll:true});
          },"galaxy-tag"));
          const details=button("调查站与收藏",()=>{
            chartMode="network";render();
            root.querySelector(".chip[aria-pressed=true]")?.focus();
          },"galaxy-details");
          hudBody.replaceChildren(...[el("div","galaxy-hud-title",el("h3","",item.title),el("span","galaxy-type",item.type)),
            el("p","galaxy-copy",item.text),source?.url?el("div","galaxy-evidence",el("span","","证据来源"),link(source.title,source.url)):null,
            food?.url?el("div","galaxy-evidence",el("span","","USDA"),link(food.name+" · "+food.fdc,food.url)):null,
            related.length>0&&actions,el("div","galaxy-hud-foot",details,el("p","","移动鼠标旋转 · 点击亮星展开"))].filter(Boolean));
        }
        if(activeMap)activeMap.pause();
        activeMap = createGalaxyMap((id,meta) => {
          if (id!==node) {crumbs.push(node);node=id;selectedFood=null;}
          tone=meta.color;
          discover(state,id);save();
          paintHud();
        });
        const title=el("h2","galaxy-heading","知识星图",el("span","","KNOWLEDGE GALAXY"));
        const reset=button("↺",()=>activeMap.reset(),"galaxy-reset");
        reset.setAttribute("aria-label","重置星图视角");
        shell.append(activeMap.frame,title,hud,reset);
        root.replaceChildren(shell);
        paintHud();
        activeMap.resume();
        if(node!=="meal")requestAnimationFrame(()=>{
          if(!shell.isConnected)return;
          if(!activeMap.focus(node)&&initialFocus){chartMode="network";render();}
        });
        return;
      }
      activeMap?.pause();
      const nodes=rootNodes();
      if (!Object.hasOwn(nodes,node)) node="meal";
      const links=graphEdges();
      const item=nodes[node];
      const itemId=node;
      const neighbors=links.filter(([a,,b]) => a===node || b===node);
      const switcher=el("div","chips");
      for (const [key,label] of [["sky","星空"],["network","知识网络"],["favorites","我的收藏"]]) {
        const tab=button(label,() => {chartMode=key;render();if (key==="sky") root.querySelector(".galaxy-details")?.focus();},"chip");
        tab.setAttribute("aria-pressed",String(chartMode===key));switcher.append(tab);
      }
      const nav=el("div","actions",switcher);
      if (crumbs.length) nav.append(button("← 上一个知识点",() => {node=crumbs.pop();selectedFood=null;render();}));
      const detail=el("section","card stack",el("p","eyebrow",item.type+" · "+
        (item.sourceItem ? (item.sourceItem.curated?"已发现 · 内置参考资料":"已发现 · 内容待验证") : state.learned[node] ?? (node==="meal"?"已发现":"未发现"))),
        el("h3","",item.title),el("p","",item.text));
      if (item.sourceItem) detail.append(citation(item.sourceItem));
      if (item.source) detail.append(citation(evidence[item.source]));
      const food=selectedFood ?? (item.food && foodById[item.food]);
      if (food) detail.append(link("USDA 参考记录 · "+food.name+" #"+food.fdc,food.url));
      detail.append(button(state.favorites.includes(node)?"取消收藏":"收藏这个知识点",() => {
        if (state.favorites.includes(node)) state.favorites=state.favorites.filter(id => id!==node);
        else state.favorites.push(node);
        discover(state,node);save();render();
      }));

      let graph;
      if (chartMode==="network") {
        graph=el("section","card stack",el("h3","","与「"+item.title+"」相连"));
        for (const [from,relation,to] of neighbors) {
          const other=from===node?to:from;
          graph.append(el("div","relation",
            el("span","subtle",nodes[from].title+" → "+relation+" → "+nodes[to].title),
            button(nodes[other].title,() => open(other))));
        }
        if (!neighbors.length) graph.append(el("p","subtle","尝试调查这一知识点，加入可追溯的资料。"));
      }
      if (chartMode==="favorites") {
        graph=el("section","card stack",el("h3","","收藏的知识"));
        for (const id of state.favorites) if (Object.hasOwn(nodes,id)) graph.append(button(nodes[id].title,() => {chartMode="network";open(id);}));
        if (!state.favorites.length) graph.append(el("p","subtle","收藏后的知识点会留在这里。"));
      }

      const output=el("div","stack");
      const ai=el("div","stack");
      const seeded=item.source ? evidence[item.source] : itemId==="rice" ? {
        title:"USDA 米饭参考数据",url:foodById["brown-rice"].url,author:"USDA",type:"食物成分数据库",scope:"糙米饭记录，可与白米饭做同重量比较"
      } : evidence.digestion;
      const query=el("input");
      query.type="search";query.maxLength=150;query.value=item.topic ?? (item.sourceItem ? nodes[item.sourceItem.parent]?.topic ?? "" : item.title);
      query.placeholder="输入一个要查证的问题";
      const parent=item.sourceItem?.parent ?? itemId;
      const submit=button("检索并扩展星图",async () => {
        const q=query.value.trim();
        if (!q) {query.focus();return;}
        submit.disabled=true;
        output.replaceChildren(el("p","callout","蛋黄侦探正在检索社区讨论与全网资料…"));
        agent.say("EXECUTING");
        const response=await request("research",q);
        if (!output.isConnected || !root.closest("dialog")?.open) return;
        submit.disabled=false;
        state.investigations++;
        discover(state,parent);
        agent.say("EXPANDING");
        const rawSources=response.sources ?? [];
        const found=(response.selected ?? rawSources.map((_,index) => index)).map(index => rawSources[index]).filter(Boolean);
        const added=saveSources([...found,...[seeded].map(source => ({...source,curated:true}))],parent);
        save();agent.say("EXPLAINING");
        const status=response.mode==="unconfigured" ? response.message+(added?" 已把相关参考资料加入星图。":"")
          : response.error ?? (added ? "星图已加入 "+added+" 条资料。":"当前结果没有可添加的新来源。");
        output.replaceChildren(...[el("p","callout",status),
          el("h3","","知乎社区讨论"),
          ...((response.sources ?? []).map((source,index) => ({source,index})).filter(({source}) => source.type==="知乎讨论").map(({source,index}) => citation({...source,title:"["+index+"] "+source.title}))),
          el("h3","","科学资料与全网检索"),citation(seeded),
          ...((response.sources ?? []).map((source,index) => ({source,index})).filter(({source}) => source.type!=="知乎讨论").map(({source,index}) => citation({...source,title:"["+index+"] "+source.title}))),
          el("p","subtle","全网条目和社区观点均保留出处。检索结果需阅读原文并核对证据。"),
          el("h3","","蛋黄侦探的比较"),
          el("p","",concepts[parent].text),
          response.mode==="partial" && el("p","subtle","部分检索未返回。"+response.message),
          response.analysisUnavailable && el("p","subtle","直答暂未返回分析，仍可查看检索资料。"),
          response.synthesis && el("p","callout",response.synthesis),
          added && button("查看新节点",() => {chartMode="network";open(parent);})].filter(Boolean));
        if (parent==="rice") output.append(button("去实验台做米饭替换实验",() => travel("lab")));
      },"primary");
      const explain=button("请蛋黄侦探讲解",() => remoteAsk((query.value.trim() || item.title)+"。用游戏伙伴的语气解释，并提出一个可继续探索的问题。",ai,explain));
      root.replaceChildren(nav,graph,detail,el("section","card stack",el("h3","","营养调查站"),
        field("要查证的问题",query),el("div","actions",submit,explain),output,ai));
    }
    render();
  }

  function tasks(root) {
    let activeQuiz=null, page=0;
    function render() {
      const xp=experience(state);
      const summary=el("div","metrics",
        ...[["等级","Lv. "+(1+Math.floor(xp/50))],["探索经验",xp+" XP"],["食物图鉴",state.pantry.length+" 种"],
          ["星图节点",Object.keys(state.learned).length+state.sources.length+" 个"],["对照实验",state.history.length+" 次"]]
          .map(([name,value]) => el("div","metric",el("span","",name),el("strong","",value))));
      const challenges=[
        ["会做对照的厨师","保存一项餐盘对照实验",Boolean(state.history.length)],
        ["人体旅行家","走完一条营养旅程",Boolean(state.tours.length)],
        ["星图收集员","发现至少 6 个知识节点",Object.keys(state.learned).length>=6]
      ];
      const goals=el("div","card stack",el("h3","","挑战与徽章"),...challenges.map(([name,detail,done]) =>
        el("p","",done?"✦ ":"○ ",el("strong","",name)," · "+detail)));
      const refresh=button("刷新题目 ↻",()=>{page=(page+1)%Math.ceil(quizzes.length/4);activeQuiz=null;render();root.querySelector(".quiz-refresh").focus({preventScroll:true});},"pill quiz-refresh");
      const exams=el("div","stack",el("header","quiz-list-head",el("h3","","蛋黄侦探的小实验"),refresh));
      for(const quiz of quizzes.slice(page*4,page*4+4)){
        const credited=state.quiz[quiz.id]===true;
        const stoveRecorded=quiz.id==="stove-weight" && Boolean(state.stoveNotes?.length);
        const done=credited && (!stoveRecorded || state.stoveQuizAnswered===true);
        exams.append(quizTask(quiz,{done,credited,review:activeQuiz===quiz.id,showKnowledge,evidenceUI:ctx.evidenceUI,answer(){
          agent.say("QUIZ");
          if(quiz.id==="stove-weight")state.stoveQuizAnswered=true;
          state.quiz[quiz.id]=true;
          discover(state,quiz.node,true);
          activeQuiz=quiz.id;
          save();
          if(!credited)reward("答对了！解锁一条知识记录。");
          render();
          const revealed=root.querySelector('[data-quiz="'+quiz.id+'"] .quiz-note');
          revealed?.focus({preventScroll:true});
          revealed?.scrollIntoView({block:"nearest"});
        }}));
      }
      root.replaceChildren(summary,goals,stoveJournal(state),exams,el("details","card stack",el("summary","","厨房路线"),
        ...ctx.stations.map(s => button(s.icon+" "+s.name,() => travel(s.id)))));
    }
    render();
  }
  return {
    body,stars,tasks,
    focus(id,food=null) { requestedFocus={id,food}; },
    close() { closeBody?.();closeBody=null;activeMap?.pause();activeMap=null; }
  };
}
