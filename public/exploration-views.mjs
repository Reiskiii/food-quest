import {concepts, edges, evidence, bodyPoints, journeys, quizzes} from "./knowledge.mjs";
import {foodById} from "./foods.mjs";
import {discover, experience} from "./state.mjs";
import {el,button,link,field} from "./ui.mjs";

function citation(source) {
  return el("article","card source-card",
    link(source.title,source.url),el("p","subtle",[source.author,source.type,source.scope].filter(Boolean).join(" · ")),
    source.summary && el("p","",source.summary));
}

function drawBody(canvas) {
  const ctx=canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(2,2);
  function line(a,b,width,color) {
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineCap="round";ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  }
  function oval(x,y,rx,ry,color) {
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle="#a39380";ctx.lineWidth=1;ctx.stroke();
  }
  for (const side of [-1,1]) {
    line([120+side*23,145],[120+side*37,245],28,"#b9cce0");
    line([120+side*30,94],[120+side*57,160],22,"#ebc6ad");
    oval(120+side*37,248,16,9,"#8e9cae");
  }
  oval(120,118,39,55,"#f0d5bf");
  oval(120,47,34,35,"#ebc6ad");
  oval(120,43,19,13,"#eabbcb");
  oval(131,109,12,14,"#d594a3");
  oval(102,135,14,8,"#b28b84");
  oval(134,139,14,12,"#e9bc8f");
  oval(120,165,24,18,"#bdcba2");
  for (let i=0;i<3;i++) line([110,158+i*7],[130,158+i*7],3,"#ecedc8");
}

export function createExplorationViews(ctx) {
  const {state,save,showKnowledge,travel,agent,request,reward,toast,remoteAsk} = ctx;
  let organ="stomach", chartMode="sky", node="meal", selectedFood=null;
  let sky={x:0,y:0,scale:1};
  let crumbs=[], selectedJourney=null, activeStep=0;
  let bodyTimer;
  const feedback=new Map();

  function body(root) {
    clearTimeout(bodyTimer);
    const dish=state.meal.map(row => foodById[row.id].name).join("、");
    const journey=selectedJourney ?? (state.meal.some(row => foodById[row.id].group === "egg") ? "protein" : dish ? "starch" : "protein");
    const graphic=el("div","body-chart");
    const canvas=el("canvas");canvas.width=480;canvas.height=560;canvas.setAttribute("aria-hidden","true");
    graphic.append(canvas);
    drawBody(canvas);
    const details=el("div","stack");
    const marker=el("span","body-marker");
    marker.setAttribute("aria-hidden","true");
    graphic.append(marker);
    const passage=el("div","callout","选择一条营养旅程，观察示意动画。");
    const buttons={};

    function pick(id,mark=true) {
      organ=id;
      const item=concepts[id];
      if (mark) { discover(state,id);save(); }
      for (const [key,spot] of Object.entries(buttons)) spot.setAttribute("aria-pressed",String(key===id));
      details.replaceChildren(el("h3","",item.title),el("p","",item.text),citation(evidence[item.source]),
        button("在星图中查看",() => showKnowledge(id)));
    }
    for (const [id,[x,y]] of Object.entries(bodyPoints)) {
      if (id==="mouth") continue;
      const spot=button(concepts[id].title,() => {clearTimeout(bodyTimer);marker.hidden=true;pick(id);},"organ");
      spot.style.left=x+"%";spot.style.top=y+"%";
      buttons[id]=spot;
      graphic.append(spot);
    }
    const controls=el("div","chips");
    const sequence=el("ol","journey-list");
    const steps=journeys[journey];
    function showStep(index) {
      activeStep=index;
      const [id,label]=steps[index];
      const [x,y]=bodyPoints[id];
      marker.hidden=false;marker.style.left=x+"%";marker.style.top=y+"%";
      if (id!=="mouth") pick(id);
      passage.textContent=label;
      [...sequence.children].forEach((row,i) => row.classList.toggle("current",i===index));
    }
    function play(index) {
      if (!root.isConnected || !root.contains(graphic) || !root.closest("dialog")?.open) return;
      showStep(index);
      if (index+1<steps.length) bodyTimer=setTimeout(() => play(index+1),1500);
      else if (!state.tours.includes(journey)) {
        state.tours.push(journey);
        if (journey==="protein") { discover(state,"protein",true); discover(state,"amino"); }
        if (journey==="starch") discover(state,"starch",true);
        if (journey==="fiber") discover(state,"fiber",true);
        save();reward("已完成一条人体探索旅程");
      }
    }
    for (const [id,name] of [["protein","蛋白质"],["starch","淀粉"],["fiber","膳食纤维"]]) {
      const toggle=button(name,() => {selectedJourney=id;activeStep=0;body(root);},"chip");
      toggle.setAttribute("aria-pressed",String(journey===id));
      controls.append(toggle);
    }
    for (const [index,[,label]] of steps.entries()) sequence.append(el("li","",
      button(label,() => {clearTimeout(bodyTimer);showStep(index);},"step")));
    marker.hidden=true;
    root.replaceChildren(el("p","intro",dish ? "跟随餐盘里的食物："+dish : "点击器官，或播放一条营养物质的旅程。"),controls,
      el("div","split",graphic,details),passage,sequence,
      el("div","actions",button("播放旅程",() => {clearTimeout(bodyTimer);play(0);},"primary"),
        button("从当前步骤播放",() => {clearTimeout(bodyTimer);play(activeStep);}),button("去知识星图墙",() => travel("stars"))),
      el("p","subtle","动画为通用机制示意。移动速度和路径仅帮助阅读，无法推断个人的生理指标。"));
    pick(organ,false);
  }

  function stars(root) {
    const rootNodes = () => ({...concepts,...Object.fromEntries(state.sources.map(source => [source.id,{
      title:source.label ?? source.title,type:source.type,text:source.summary || source.scope,scope:source.scope,
      sourceItem:source,pos:source.pos
    }]))});
    const graphEdges = () => [...edges,...state.sources.map(s => [s.parent,s.type==="知乎讨论"?"讨论":s.curated?"参考":"相关资料",s.id])];

    function open(id) {
      if (id!==node) {crumbs.push(node);node=id;selectedFood=null;}
      discover(state,id);save();
      render();
    }

    function drawSky(nodes, visible, links) {
      const frame=el("div","sky-frame");
      frame.setAttribute("aria-label","可拖动和缩放的知识星空");
      const layer=el("div","sky-layer");
      const lines=el("div","stars-edges");
      const planet=el("div","stars-nodes");
      layer.append(lines,planet);frame.append(layer);
      const position=([x,y]) => [x*8,y*4];
      for (const [a,,b] of links) {
        if (!visible.has(a)||!visible.has(b)) continue;
        const [x,y]=position(nodes[a].pos),[xx,yy]=position(nodes[b].pos);
        const edge=el("i","star-edge");
        edge.style.left=x+"px";edge.style.top=y+"px";edge.style.width=Math.hypot(xx-x,yy-y)+"px";
        edge.style.transform="rotate("+Math.atan2(yy-y,xx-x)+"rad)";
        lines.append(edge);
      }
      for (const id of visible) {
        const item=nodes[id], [x,y]=position(item.pos);
        const star=button("",() => open(id),"star-node");
        star.append(el("span","star-dot","✦"),el("span","star-name",item.title));
        star.style.left=x+"px";star.style.top=y+"px";
        star.classList.toggle("current",id===node);
        star.classList.toggle("dim",!state.learned[id] && !item.sourceItem && id!=="meal");
        star.setAttribute("aria-label",item.title);
        planet.append(star);
      }
      const apply=() => {layer.style.transform="translate("+sky.x+"px,"+sky.y+"px) scale("+sky.scale*Math.max(0.43,frame.clientWidth/800)+")";};
      frame.addEventListener("wheel",event => {
        event.preventDefault();sky.scale=Math.max(0.6,Math.min(2.4,sky.scale*Math.exp(-event.deltaY*.001)));apply();
      },{passive:false});
      let drag=null;
      frame.addEventListener("pointerdown",event => {
        if (event.target.closest("button")) return;
        drag={x:event.clientX,y:event.clientY};frame.setPointerCapture(event.pointerId);
      });
      frame.addEventListener("pointermove",event => {
        if (!drag) return;
        sky.x+=event.clientX-drag.x;sky.y+=event.clientY-drag.y;
        drag={x:event.clientX,y:event.clientY};apply();
      });
      for (const key of ["pointerup","pointercancel","lostpointercapture"]) frame.addEventListener(key,() => {drag=null;});
      requestAnimationFrame(apply);
      const zoom=delta => () => {sky.scale=Math.max(0.6,Math.min(2.4,sky.scale+delta));apply();};
      return el("div","stack",frame,el("div","actions",
        button("＋ 放大",zoom(.2)),button("− 缩小",zoom(-.2)),
        button("重置星图",() => {sky={x:0,y:0,scale:1};apply();})));
    }

    function saveSources(found, parent) {
      let added=0;
      const existing = new Set(state.sources.map(source => source.parent+" "+source.url));
      for (const source of found) {
        if (added>=5 || state.sources.length>=150 || existing.has(parent+" "+source.url)) continue;
        existing.add(parent+" "+source.url);
        const index=state.sources.filter(item => item.parent===parent).length;
        const [x,y]=concepts[parent].pos;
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
      const nodes=rootNodes();
      if (!Object.hasOwn(nodes,node)) node="meal";
      const links=graphEdges();
      const item=nodes[node];
      const itemId=node;
      const neighbors=links.filter(([a,,b]) => a===node || b===node);
      const visible=new Set(["meal",node,...Object.keys(state.learned),...state.sources.map(s => s.id)]);
      for (const [a,,b] of neighbors) {visible.add(a);visible.add(b);}
      for (const id of visible) if (!Object.hasOwn(nodes,id)) visible.delete(id);

      const switcher=el("div","chips");
      for (const [key,label] of [["sky","星空"],["network","知识网络"],["favorites","我的收藏"]]) {
        const tab=button(label,() => {chartMode=key;render();},"chip");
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
      if (chartMode==="sky") graph=drawSky(nodes,visible,links);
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
      query.type="search";query.maxLength=150;query.value=item.topic ?? (nodes[item.sourceItem?.parent]?.topic || "");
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
        output.replaceChildren(el("p","callout",status),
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
          added && button("查看新节点",() => {chartMode="network";open(parent);}));
        if (parent==="rice") output.append(button("去实验台做米饭替换实验",() => travel("lab")));
      },"primary");
      const explain=button("请蛋黄侦探讲解",() => remoteAsk((query.value.trim() || item.title)+"。用游戏伙伴的语气解释，并提出一个可继续探索的问题。",ai,explain));
      root.replaceChildren(nav,graph,detail,el("section","card stack",el("h3","","营养调查站"),
        field("要查证的问题",query),el("div","actions",submit,explain),output,ai));
    }
    render();
  }

  function tasks(root) {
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
      const exams=el("div","stack",el("h3","","蛋黄侦探的小测验"));
      for (const quiz of quizzes) {
        const card=el("section","card stack",el("p","eyebrow",quiz.title),el("h3","",quiz.question));
        const done=state.quiz[quiz.id]===true;
        const options=el("div","chips");
        quiz.options.forEach((option,index) => {
          const choice=button(option,() => {
            agent.say("QUIZ");
            if (index===quiz.answer) {
              state.quiz[quiz.id]=true;
              discover(state,quiz.node,true);
              feedback.delete(quiz.id);
              save();reward("答对了！知识已标记为已理解。");
            } else feedback.set(quiz.id,"蛋黄侦探："+quiz.hint);
            render();
          },"chip");
          choice.disabled=done;
          choice.setAttribute("aria-pressed",String(done && index===quiz.answer));
          options.append(choice);
        });
        card.append(options,done ? el("p","positive","✓ 已掌握") : feedback.has(quiz.id) && el("p","callout",feedback.get(quiz.id)));
        exams.append(card);
      }
      root.replaceChildren(summary,goals,exams,el("details","card stack",el("summary","","厨房路线"),
        ...ctx.stations.map(s => button(s.icon+" "+s.name,() => travel(s.id)))));
    }
    render();
  }
  return {
    body,stars,tasks,
    focus(id,food=null) { if (node!==id) crumbs.push(node);node=id;selectedFood=food;chartMode="network"; },
    close() { clearTimeout(bodyTimer); }
  };
}
