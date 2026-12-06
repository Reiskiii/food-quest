import {foods, foodById, nutrients} from "./foods.mjs";
import {stoveLabNote} from "./stove-data.mjs";
import {createViewpointCard} from "./viewpoint-card.mjs";
import {displayFactor,nutritionLinks,nutritionMeaning,nutritionMode} from "./nutrition-display.mjs";
import {iconFor} from "./food-images.mjs";
import {compareMeals, validMeal, fmt} from "./nutrition.mjs";
import {el, button, select} from "./ui.mjs";

const SAMPLE=[{id:"white-rice",grams:150},{id:"hard-boiled-egg",grams:50}];
const MACROS=5;
const predictionQuestions=[["fiber","B 餐的膳食纤维会比 A 餐多吗？",["纤维会增加","纤维差不多","纤维会减少"]],["protein","换成 B 餐后，整份蛋白质会怎么变？",["蛋白质更多","蛋白质一样多","蛋白质更少"]],["energy","哪份餐盘的总能量更高？",["B 餐的热量更高","两餐热量相同","A 餐的热量更高"]],["sodium","调整餐盘会让钠的总量怎样变化？",["钠会升高","钠没有变化","钠会下降"]],["fat","B 餐里的脂肪总量，会不会和 A 餐不同？",["B 餐的脂肪偏多","两餐脂肪一样","B 餐的脂肪偏少"]],["carbs","把两份完整餐盘放在一起比，碳水化合物谁更多？",["B 餐碳水更多","两份碳水一样多","A 餐碳水更多"]]];
const css=`
.nutrient-analyzer {
  --na-bg:#F2E3C8; --na-surface:#FFF8EA; --na-surface-2:#F7EDD8;
  --na-ink:#383431; --na-ink-2:#6B6258; --na-line:rgba(150,104,70,.22);
  --na-oak:#CA9868; --na-brass:#C99E65; --na-sage:#A8BA91; --na-yolk:#EFB444;
  --na-olive:#718868; --na-rose:#D89882; --na-mute:#B5AA98;
  --na-shadow:inset 0 1px 0 rgba(255,255,255,.85),0 14px 34px -14px rgba(122,84,52,.24),0 2px 6px rgba(122,84,52,.08);
  --na-spring:cubic-bezier(.34,1.56,.64,1);
  display:grid;gap:14px;min-width:0;padding:clamp(11px,2.7vw,22px);
  border:2px solid var(--na-oak);border-radius:20px;color:var(--na-ink);
  background:radial-gradient(ellipse 18% 18% at 8% 5%,#ffffff1e 0,#fff0 100%),var(--na-bg);
  font-size:13px;font-variant-numeric:tabular-nums;box-shadow:var(--na-shadow);
}
.nutrient-analyzer h3,.nutrient-analyzer h4 {color:var(--na-ink);margin:0;font-size:17px;font-weight:750;letter-spacing:-.02em;}
.nutrient-analyzer p,.nutrient-analyzer dl,.nutrient-analyzer dd,.nutrient-analyzer ol {margin:0;}
.nutrient-analyzer .na-card {
  min-width:0;padding:14px;border:1px solid var(--na-line);border-radius:16px;
  background:var(--na-surface);box-shadow:var(--na-shadow);
}
.nutrient-analyzer .na-head {display:flex;align-items:flex-start;justify-content:space-between;gap:14px;}
.nutrient-analyzer .na-head p {color:var(--na-ink-2);line-height:1.6;margin-top:4px;}
.nutrient-analyzer .na-label {
  font-size:11px;letter-spacing:.08em;font-weight:750;color:var(--na-ink-2);
}
.nutrient-analyzer .na-button,.nutrient-analyzer .na-chip {
  font:inherit;font-weight:700;color:var(--na-ink);background:var(--na-surface);
  border:1px solid var(--na-line);border-radius:12px;min-width:0;
  padding:7px 12px;min-height:34px;line-height:1.3;text-align:left;
  box-shadow:inset 0 1px 0 #fffc;
  transition:transform 180ms var(--na-spring),background-color 180ms ease;
}
.nutrient-analyzer .na-button:not(:disabled):hover,.nutrient-analyzer .na-chip:hover {background:var(--na-surface-2);transform:translateY(-1px);}
.nutrient-analyzer .na-button:disabled {opacity:.55;cursor:default;}
.nutrient-analyzer .na-primary,.nutrient-analyzer .na-primary:not(:disabled):hover {background:#efce91;border-color:var(--na-brass);}
.nutrient-analyzer button:focus-visible,.nutrient-analyzer input:focus-visible,.nutrient-analyzer select:focus-visible {outline:2px solid #916335;outline-offset:2px;}
.nutrient-analyzer .na-actions {display:flex;flex-wrap:wrap;gap:7px;align-items:center;}
.nutrient-analyzer .na-challenge {
  flex:0 0 min(45%,238px);padding:9px 11px 10px;border:1px solid var(--na-line);
  border-radius:12px 16px 12px 12px;background:#f4dfae;transform:rotate(-1deg);box-shadow:var(--na-shadow);
}
.nutrient-analyzer .na-challenge p {margin-top:3px;font-size:12px;line-height:1.4;color:var(--na-ink);}
.nutrient-analyzer .na-challenge.is-earned {background:#fff0c7;border-color:var(--na-brass);}
.nutrient-analyzer .na-challenge .na-feedback {min-height:1.4em;font-weight:700;color:#4b6143;}
.nutrient-analyzer .na-meals {display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:8px;}
.nutrient-analyzer .na-meal {
  min-width:0;display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 8px;align-items:center;
  padding:8px 12px;border-radius:99px;border:1px solid var(--na-brass);background:var(--na-surface);
}
.nutrient-analyzer .na-meal strong {display:inline-flex;align-items:center;gap:7px;font-size:13px;}
.nutrient-analyzer .na-meal small {font-size:11px;color:var(--na-ink-2);}
.nutrient-analyzer .na-dot {display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--na-sage);}
.nutrient-analyzer .na-dot-b {background:var(--na-yolk);}
.nutrient-analyzer .na-arrow {font-size:19px;color:#87613d;}
.nutrient-analyzer .na-change {text-align:center;font-weight:730;font-size:12px;line-height:1.45;min-height:18px;overflow-wrap:anywhere;}
.nutrient-analyzer .na-edit {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(66px,.75fr);gap:9px;align-items:end;}
.nutrient-analyzer .na-edit label,.nutrient-analyzer .na-predict label {min-width:0;display:grid;gap:4px;font-size:11px;font-weight:650;color:var(--na-ink-2);}
.nutrient-analyzer input,.nutrient-analyzer select {
  display:block;width:100%;min-width:0;min-height:36px;border:1px solid var(--na-line);
  border-radius:9px;padding:6px 8px;background:var(--na-surface);color:var(--na-ink);
  font:inherit;font-size:13px;box-shadow:none;outline-offset:2px;
}
.nutrient-analyzer input::placeholder {color:var(--na-ink-2);}
.nutrient-analyzer .na-edit-card {display:grid;gap:8px;background:var(--na-surface-2);padding:10px 12px;}
.nutrient-analyzer .na-edit-caption {display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;}
.nutrient-analyzer .na-edit-caption span {color:var(--na-ink-2);font-size:11px;}
.nutrient-analyzer .na-data {padding-block:7px 10px;}
.nutrient-analyzer .na-data-head,.nutrient-analyzer .na-main {display:grid;grid-template-columns:minmax(72px,1.05fr) minmax(0,3.4fr) minmax(97px,1.1fr);gap:8px;align-items:center;}
.nutrient-analyzer .na-data-head {min-height:30px;padding-inline:2px;color:var(--na-ink-2);font-size:11px;letter-spacing:.08em;}
.nutrient-analyzer .na-data-head span:last-child {text-align:right;}
.nutrient-analyzer .na-row {position:relative;border-top:1px solid var(--na-line);padding:6px 2px;}
.nutrient-analyzer .na-main {min-height:45px;}
.nutrient-analyzer .na-name {font-size:12px;line-height:1.3;overflow-wrap:anywhere;}
.nutrient-analyzer .na-tracks {display:grid;gap:1px;min-width:0;}
.nutrient-analyzer .na-channel {
  display:grid;grid-template-columns:minmax(0,1fr) 88px;align-items:center;gap:7px;width:100%;
  border:0;background:none;padding:2px 0;min-height:20px;text-align:left;color:var(--na-ink-2);cursor:pointer;
}
.nutrient-analyzer .na-track {
  display:flex;align-items:center;min-width:0;height:11px;border-radius:99px;
  background:repeating-linear-gradient(90deg,rgba(150,104,70,.18) 0 1px,transparent 1px 20%),var(--na-surface-2);
}
.nutrient-analyzer .na-bar {
  width:100%;height:2px;display:block;border-radius:99px;transform:scaleX(var(--na-proportion,0));
  transform-origin:left center;background:var(--na-sage);transition:transform 300ms ease;
}
.nutrient-analyzer .na-channel[data-side=b] .na-bar {height:6px;background:var(--na-yolk);box-shadow:inset 0 1px 0 #fff9;}
.nutrient-analyzer .na-channel[data-missing=true] .na-bar {
  height:0;border-top:2px dashed var(--na-mute);background:none;box-shadow:none;
}
.nutrient-analyzer .na-channel-value {text-align:right;white-space:nowrap;font-size:11px;}
.nutrient-analyzer .na-channel:hover .na-channel-value {color:var(--na-ink);}
.nutrient-analyzer .na-delta {text-align:right;font-size:13px;font-weight:800;white-space:nowrap;}
.nutrient-analyzer .na-delta[data-tone=plus] {color:var(--na-olive);}
.nutrient-analyzer .na-delta[data-tone=minus] {color:color-mix(in srgb,var(--na-rose),var(--na-ink) 47%);text-decoration:underline;text-decoration-color:var(--na-rose);text-underline-offset:3px;}
.nutrient-analyzer .na-delta[data-tone=unknown] {font-weight:650;color:var(--na-ink-2);font-size:11px;text-decoration:underline dashed var(--na-mute);text-underline-offset:3px;}
.nutrient-analyzer .na-sources {
  margin:5px 0 1px;padding:8px 9px;border-top:1px dashed var(--na-brass);border-radius:8px;
  background:var(--na-surface-2);color:var(--na-ink-2);line-height:1.45;
}
.nutrient-analyzer .na-source-list {display:flex;flex-wrap:wrap;gap:5px 10px;margin-top:5px;}
.nutrient-analyzer .na-source {display:inline-flex;align-items:center;gap:4px;font-size:11px;animation:na-appear 240ms var(--na-spring) backwards;}
.nutrient-analyzer .na-source img,.nutrient-analyzer .na-source canvas {display:block;width:32px;height:32px;object-fit:contain;}
.nutrient-analyzer .na-source strong {color:var(--na-ink);font-weight:750;}
.nutrient-analyzer .na-micro {margin-top:6px;}
.nutrient-analyzer .na-predict {display:grid;gap:8px;}
.nutrient-analyzer .na-predict-form {display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:8px;}
.nutrient-analyzer .na-chip {font-size:11px;border-radius:99px;padding:4px 9px;min-height:28px;}
.nutrient-analyzer .na-note {display:flex;gap:12px;align-items:center;min-height:58px;padding:9px 12px;background:#f9eac7;border:1px solid var(--na-line);border-radius:12px;}
.nutrient-analyzer .na-note .detective-avatar {scale:.72;margin:-4px 0 -4px -5px;transform-origin:left center;}
.nutrient-analyzer .na-note p {line-height:1.55;min-width:0;}
.nutrient-analyzer .na-history {display:grid;gap:7px;}
.nutrient-analyzer .na-timeline {display:grid;gap:5px;margin:0;padding:0 0 0 13px;border-left:1px solid var(--na-brass);list-style:none;max-height:170px;overflow-y:auto;}
.nutrient-analyzer .na-timeline li {position:relative;min-width:0;}
.nutrient-analyzer .na-timeline li::before {content:"";position:absolute;left:-13px;top:10px;width:8px;height:8px;border:1px solid var(--na-brass);border-radius:50%;background:var(--na-surface);}
.nutrient-analyzer .na-timeline li.is-current::before {background:var(--na-yolk);}
.nutrient-analyzer .na-timeline button {width:100%;padding:4px 8px;background:transparent;box-shadow:none;border-color:transparent;}
.nutrient-analyzer .na-timeline button[aria-current=true] {background:var(--na-surface-2);}
.nutrient-analyzer .na-timeline small {display:block;font-size:11px;font-weight:500;color:var(--na-ink-2);word-break:break-word;}
.nutrient-analyzer .na-empty,.nutrient-analyzer .na-live p {color:var(--na-ink-2);line-height:1.55;}
.nutrient-analyzer .na-live:empty {display:none;}
.nutrient-analyzer .na-row.is-hit::after {content:"";position:absolute;inset:1px 0;border-radius:8px;background:#efb44430;pointer-events:none;animation:na-pulse 400ms ease both;}
.nutrient-analyzer .na-sr {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}
@keyframes na-appear {from{opacity:0;transform:translateY(3px)}to{opacity:1;transform:translateY(0)}}
@keyframes na-pulse {0%,100%{opacity:0}35%{opacity:1}}
@media(max-width:530px){
  .nutrient-analyzer .na-head {display:grid;gap:8px;}
  .nutrient-analyzer .na-challenge {transform:rotate(-.5deg);}
  .nutrient-analyzer .na-edit {grid-template-columns:minmax(0,1fr) minmax(0,1fr);}
  .nutrient-analyzer .na-edit label:last-child {grid-column:1/-1;}
  .nutrient-analyzer .na-data-head,.nutrient-analyzer .na-main {grid-template-columns:minmax(58px,.8fr) minmax(0,3fr);}
  .nutrient-analyzer .na-data-head span:last-child {display:none;}
  .nutrient-analyzer .na-delta {grid-column:2;text-align:right;}
  .nutrient-analyzer .na-main {gap:2px 6px;}
  .nutrient-analyzer .na-channel {grid-template-columns:minmax(0,1fr) 73px;gap:5px;}
  .nutrient-analyzer .na-card {padding:10px;}
  .nutrient-analyzer .na-meal {border-radius:16px;padding:7px 8px;}
  .nutrient-analyzer .na-label {letter-spacing:.04em;}
}
@media(prefers-reduced-motion:reduce){
  .nutrient-analyzer .na-button,.nutrient-analyzer .na-chip,.nutrient-analyzer .na-bar {transition:none;transform-origin:left center;}
  .nutrient-analyzer .na-button:not(:disabled):hover,.nutrient-analyzer .na-chip:hover {transform:none;}
  .nutrient-analyzer .na-source,.nutrient-analyzer .na-row.is-hit::after {animation:none;}
}
`;


const gramsOf=meal=>meal.reduce((sum,{grams})=>sum+grams,0);
const sameRow=(a,b)=>a?.id===b?.id && a?.grams===b?.grams;
const sameMeal=(a,b)=>a.length===b.length && a.every((row,i)=>sameRow(row,b[i]));
const complete=side=>side.value!==null && side.missing===0;
const stable=value=>Math.abs(value)<1e-9?0:value;
const amount=(value,unit)=>fmt(value,Math.abs(value)>0 && Math.abs(value)<.01?5:2)+" "+unit;
const signed=(value,unit)=>{
  const n=stable(value);
  return (n>0?"+":n<0?"−":"")+amount(Math.abs(n),unit);
};

function summaryOf(a,b) {
  if(sameMeal(a,b))return "A 和 B 一样，选一项开始调整";
  if(a.length===b.length){
    const edits=a.map((row,index)=>sameRow(row,b[index])?null:[row,b[index]]).filter(Boolean);
    if(edits.length===1){
      const [from,to]=edits[0];
      if(from.id===to.id)return foodById[from.id].name+" · "+amount(from.grams,"g")+" → "+amount(to.grams,"g");
      if(from.grams===to.grams)return foodById[from.id].name+" → "+foodById[to.id].name+"（同为 "+amount(from.grams,"g")+"）";
    }
  }
  if(Math.abs(a.length-b.length)===1){
    const [larger,smaller]=a.length>b.length?[a,b]:[b,a];
    const index=larger.findIndex((row,i)=>!sameRow(row,smaller[i]));
    if(sameMeal(larger.filter((_,i)=>i!==index),smaller)){
      const item=larger[index];
      return (larger===a?"移除 ":"加入 ")+foodById[item.id].name+" · "+amount(item.grams,"g");
    }
  }
  return "这次同时调整了多项";
}

// Aggregate repeated servings by exact food ID, keeping raw and cooked records distinct.
function contributions(side) {
  const totals=new Map();
  for(const {id,amount} of side.sources)totals.set(id,(totals.get(id)??0)+amount);
  return totals;
}

function strongestChange({a,b,diff}) {
  const before=contributions(a), after=contributions(b);
  let strongest=null, best=0;
  for(const id of new Set([...before.keys(),...after.keys()])){
    const shift=(after.get(id)??0)-(before.get(id)??0);
    if(Math.sign(shift)===Math.sign(diff) && Math.abs(shift)>best){
      strongest=id;
      best=Math.abs(shift);
    }
  }
  return strongest && foodById[strongest]?.name;
}

function predictionSign(text) {
  const value=text.trim();
  if(/^(差不多|一样|不变|不升不降|持平)[。！!]*$/.test(value) ||
      /(?:纤维|差异).*(?:不变|一样|持平|没变|没有变化)/.test(value))return 0;
  if(/不(?:会)?(?:更|变)?[高低多少]|不会(?:增加|减少|升高|降低)/.test(value))return null;
  const increase=/(?:更高|变高|升高|上升|偏高|增加|增多|更多|变多|翻倍|提高|[＋+]|升一点|增一点)/.test(value) || /^[高多升涨增]$/.test(value);
  const decrease=/(?:更低|变低|降低|下降|偏低|减少|减低|更少|变少|减半|下跌|[−-]|降一点|少一点)/.test(value) || /^[低少降跌减]$/.test(value);
  return increase===decrease?null:increase?1:-1;
}

function labelWith(text,control) {
  return el("label","",el("span","",text),control);
}

function pill(text,action,primary=false) {
  return button(text,action,"na-button"+(primary?" na-primary":""));
}

function totals(meal) {
  const unique=new Set(meal.map(row=>row.id)).size;
  return fmt(unique)+" 种食材 · "+amount(gramsOf(meal),"g");
}

export function createNutrientAnalyzer({state,save,prep,travel,showKnowledge,remoteAsk,reward,onSave,evidenceUI,request}) {
  let baseline=[], draft=[], guess="", currentHistory=null, dispose=null;
  let editorKind="swap", editorIndex=0, stoveSample=null, questionIndex=0;
  let experimentChallenge;

  function generateChallenge(){
    const choices=[
      ["fiber","让膳食纤维增加","补入含有膳食纤维的食材","higher"],
      ["protein","让蛋白质增加","补入含有蛋白质的食材","higher"],
      ["sodium","让钠减少","把 A 餐换成含钠的基准餐","lower"],
      ["fat","让脂肪减少","把 A 餐换成含脂肪的基准餐","lower"],
    ];
    const [key,goal,hint,direction]=choices[Math.floor(Math.random()*choices.length)];
    const percent=10+5*Math.floor(Math.random()*3);
    return {key,goal,hint,direction,percent};
  }

  function start(meal) {
    stoveSample=null;
    baseline=validMeal(meal);
    experimentChallenge=generateChallenge();
    resetDraft();
  }

  function startStoveComparison(pair,labels){
    start([{id:pair.raw,grams:100}]);
    draft=[{id:pair.cooked,grams:100}];
    stoveSample={pair,labels};
  }

  function resetDraft() {
    draft=baseline.map(row=>({...row}));
    currentHistory=null;
    guess="";
    editorKind="swap";
    editorIndex=0;
  }

  function mount(root) {
    dispose?.();
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    let comparison, revealState=null, openSource=null, showMicros=false, normalized=false;
    let numberFrame=0, writingFrame=0, pulseTimer=0, alive=true;
    const panel=el("section","nutrient-analyzer",el("style","",css));
    const close=()=>{
      alive=false;
      cancelAnimationFrame(numberFrame);
      cancelAnimationFrame(writingFrame);
      clearTimeout(pulseTimer);
    };
    dispose=close;

    const toolTitle=el("div","",el("h3","","营养分析仪"),
      el("p","","按餐盘实际克数计算 · 每次只改一项"));
    const feedback=el("p","na-feedback");
    const goal=el("p");
    const challenge=el("aside","na-challenge",el("span","na-label","实验挑战"),
      goal,feedback);
    panel.append(el("header","na-head",toolTitle,challenge));
    const sampleNote=el("aside","stove-lab-note");
    if(stoveSample){
      const {pair,labels}=stoveSample;
      sampleNote.append(el("strong","","搪瓷炉灶 · "+pair.method),
        el("p","",...evidenceUI.sentences(stoveLabNote(pair))),
        el("p","","原称重记录："+pair.before+" g → 约 "+pair.after+" g（示意重量）"),
        ...labels.map((label,index)=>el("p","",index?"熟样标签 · ":"生样标签 · ",label.name+"｜"+label.condition+"｜"+fmt(label.grams)+" g")));
    }
    sampleNote.hidden=!stoveSample;
    panel.append(sampleNote);
    root.replaceChildren(panel);

    if(!baseline.length){
      challenge.hidden=true;
      const startup=el("div","na-card",el("p","na-empty","选定一份餐盘作为基准餐 A，再用调整餐 B 测试一种改动。"),
        el("div","na-actions",
          state.meal.length && pill("固定当前餐食为 A",()=>{start(state.meal);mount(root);},true),
          pill("用示例餐开始",()=>{start(SAMPLE);mount(root);},!state.meal.length),
          pill("去备餐台",prep)));
      panel.append(startup,el("section","na-card",renderHistory(item=>{loadHistory(item);mount(root);})));
      return;
    }

    const mealA=el("small"), mealB=el("small"), changeText=el("p","na-change");
    function mealTag(text,letters,info) {
      return el("div","na-meal",el("strong","",el("i","na-dot"+(letters==="B"?" na-dot-b":"")),text),info);
    }
    const editor=el("div","na-card na-edit-card");
    panel.append(el("div","na-meals",mealTag("A 基准餐","A",mealA),el("span","na-arrow","→"),mealTag("B 调整餐","B",mealB)),changeText,editor);

    const rows=nutrients.map(makeRow);
    const rowGroup=el("div","na-rows",...rows.map(row=>row.root));
    rowGroup.id="na-nutrient-rows";
    const micro=pill("展开微量营养素",()=>{
      showMicros=!showMicros;
      micro.textContent=showMicros?"收起微量营养素":"展开微量营养素";
      micro.setAttribute("aria-expanded",String(showMicros));
      for(const row of rows.slice(MACROS))row.root.hidden=!showMicros;
      if(openSource?.row.root.hidden)dismissSource();
    });
    micro.classList.add("na-micro");
    micro.setAttribute("aria-expanded","false");
    micro.setAttribute("aria-controls",rowGroup.id);
    const grid=el("section","na-card na-data",
      nutritionMode(next=>{normalized=next;updateComparison(false);}),
      el("p","nut-rule","预测和挑战仍按实际整份计算。B − A 是两份的差值。"),
      el("div","na-data-head",el("span","","营养素"),el("span","","A / B 同刻度"),el("span","","B − A")),
      rowGroup,micro);
    panel.append(grid);

    const prediction=el("input");
    prediction.type="text";
    prediction.maxLength=160;
    prediction.placeholder="例如：换成糙米饭后，纤维会升高";
    prediction.value=guess;
    const note=el("p");
    const announce=el("span","na-sr");
    announce.setAttribute("aria-live","polite");
    const avatar=el("span","detective-avatar");
    const viewsSlot=el("div","na-viewpoints");
    avatar.setAttribute("aria-hidden","true");
    const reveal=pill("揭晓",()=>{
      const direction=readPrediction();
      if(!guess.trim() || (direction===null && comparison[predictionQuestions[questionIndex][0]].diff!==null)){
        showNote("请写下你猜膳食纤维会升高、降低还是不变，也可以直接选下方的方向。");
        prediction.focus();
        return;
      }
      revealState=makeReveal(direction);
      showNote(revealState.text,true,revealState);
      const [,name]=nutrients.find(([key])=>key===predictionQuestions[questionIndex][0]);
      const change=summaryOf(baseline,draft);
      const views=createViewpointCard({request,remoteAsk,evidenceUI});
      viewsSlot.replaceChildren(views.card);
      void views.run("关于"+name+"，怎么解读两餐对照？"+change);
      if(revealState.hit && !reduced.matches){
        const fiber=rows.find(row=>row.key===predictionQuestions[questionIndex][0]).root;
        fiber.classList.remove("is-hit");
        void fiber.offsetWidth;
        fiber.classList.add("is-hit");
        clearTimeout(pulseTimer);
        pulseTimer=setTimeout(()=>fiber.classList.remove("is-hit"),400);
      }
      updateActions();
    },true);
    const directions=el("div","na-actions");
    const question=el("p","na-prediction-question");
    const refreshQuestion=pill("换一题 ↻",()=>{
      questionIndex=(questionIndex+1)%predictionQuestions.length;
      if(currentHistory){currentHistory=null;drawEditor();updateTimeline();}
      prediction.value="";
      resetPulse();
      drawQuestion();
      changePrediction();
    });
    function drawQuestion(){
      const [,prompt,choices]=predictionQuestions[questionIndex];
      question.textContent=prompt;
      directions.replaceChildren(...choices.map(text=>button(text,()=>{
        prediction.value=text;changePrediction();
      },"na-chip")));
    }
    function readPrediction(){
      const choice=predictionQuestions[questionIndex][2].indexOf(guess.trim());
      return choice===-1?predictionSign(guess):1-choice;
    }
    prediction.addEventListener("input",changePrediction);
    const form=el("form","na-predict-form",labelWith("写下你的预测",prediction),reveal);
    form.addEventListener("submit",event=>{event.preventDefault();if(!reveal.disabled)reveal.click();});
    panel.append(el("section","na-card na-predict",el("header","quiz-list-head",el("h4","","预测与揭晓"),refreshQuestion),question,form,directions,el("div","na-note",avatar,note,announce)));
    panel.append(viewsSlot);

    const timeline=el("section","na-card na-history");
    const live=el("div","na-live");
    const saveButton=pill("保存实验",()=>{
      if(!revealState || sameMeal(baseline,draft) || currentHistory!==null)return;
      const id=Math.max(Date.now(),...state.history.map(entry=>typeof entry.id==="number"?entry.id+1:0));
      const entry={id,a:validMeal(baseline),b:validMeal(draft),guess:guess.trim(),question:predictionQuestions[questionIndex][0]};
      state.history=[entry,...state.history].slice(0,40);
      currentHistory=entry;
      onSave(entry.b);
      save();
      reward("实验已记入手账");
      updateActions();
      updateTimeline();
      drawEditor();
    },true);
    const ask=pill("请蛋黄侦探用直答解释",()=>{
      const describe=meal=>meal.map(row=>foodById[row.id].name+" "+amount(row.grams,"g")).join("、").slice(0,175);
      const fiber=comparison.fiber.diff;
      remoteAsk("基准餐 A："+describe(baseline)+"。调整餐 B："+describe(draft)+"。膳食纤维差："+(fiber===null?"资料不足":signed(fiber,"g"))+"。请解释结果并建议一个只改一项的对照。",live,ask);
    });
    const rebase=pill("改用当前餐食为 A",()=>{if(state.meal.length){start(state.meal);hydrate();}});
    rebase.disabled=!state.meal.length;
    panel.append(el("div","na-actions",saveButton,
      pill("重置 B",()=>{resetDraft();hydrate();}),rebase,ask),live,timeline,
      el("div","na-actions",pill("调查米饭与纤维",()=>showKnowledge("rice")),pill("前往人体探索墙",()=>travel("body"))));

    function changePrediction(){
      guess=prediction.value;
      revealState=null;
      viewsSlot.replaceChildren();
      showNote("预测已记下。按「揭晓」查看结果。");
      updateActions();
    }

    function showNote(text,animate=false,result){
      cancelAnimationFrame(writingFrame);
      function finish(){
        if(!result)return;
        const {claim,query}=result;
        note.replaceChildren(claim,metricEvidenceBadge(query),text.slice(claim.length));
      }
      note.textContent=animate&&!reduced.matches?"":text;
      announce.textContent=text;
      if(!animate||reduced.matches){finish();return;}
      const start=performance.now(), chars=Array.from(text);
      function type(now){
        if(!alive)return;
        const length=reduced.matches?chars.length:Math.min(chars.length,Math.floor((now-start)/17)+1);
        note.textContent=chars.slice(0,length).join("");
        if(length<chars.length)writingFrame=requestAnimationFrame(type);
        else finish();
      }
      writingFrame=requestAnimationFrame(type);
    }

    function makeReveal(direction) {
      const [key]=predictionQuestions[questionIndex];
      const result=comparison[key];
      const row=rows.find(item=>item.key===key);
      if(result.diff===null){
        const claim=row.name+"的记录还不完整。";
        return {hit:false,claim,query:"",text:claim+"这次先记作「还没查到」。"};
      }
      const difference=stable(result.diff);
      const contributor=strongestChange({...result,diff:difference});
      const hit=direction===Math.sign(difference);
      const outcome=difference===0 ? row.name+"没有变化（"+amount(0,row.unit)+"）" :
        "B 餐比 A 餐的"+row.name+"变化 "+signed(difference,row.unit)+(contributor?"，和"+contributor+"的变化关系最大":"");
      const claim=outcome+"。";
      return {hit,claim,query:metricEvidenceQuery(row),text:claim+(direction===null?"这次没有选定方向。":hit?"猜对了！":"和预测不一样，可以再看看两份餐盘。")};
    }

    // Share one nutrient lookup across both channels and the prediction result.
    function metricEvidenceQuery(row){
      const names=[...new Set([...baseline,...draft].map(item=>foodById[item.id].name))].sort().slice(0,4);
      return row.name+" 食物成分 "+names.join(" ");
    }

    function metricEvidenceBadge(query){
      return evidenceUI.badge(query,{note:"检索资料供核对营养背景。餐盘数字按食材的 USDA 记录和称重计算，记录链接在对应的 A / B 营养条里。"});
    }

    function updateActions(){
      const changed=!sameMeal(baseline,draft);
      reveal.disabled=!changed;
      ask.disabled=!changed || !draft.length;
      saveButton.disabled=!changed || !revealState || currentHistory!==null;
      saveButton.textContent=currentHistory!==null?"已保存实验":"保存实验";
      prediction.readOnly=currentHistory!==null;
      for(const control of directions.children)control.disabled=currentHistory!==null;
    }

    function loadHistory(item) {
      baseline=validMeal(item.a);
      draft=validMeal(item.b);
      guess=typeof item.guess==="string"?item.guess:"";
      questionIndex=Math.max(0,predictionQuestions.findIndex(([key])=>key===item.question));
      currentHistory=item;
      editorKind="swap";
      editorIndex=0;
    }

    function renderHistory(onSelect) {
      const heading=el("h4","","实验时间轴");
      if(!state.history.length)return el("div","na-history",heading,el("p","na-empty","保存一场实验，就会在这里留下记录。"));
      const list=el("ol","na-timeline");
      state.history.forEach((item,index)=>{
        const enabled=validMeal(item.a).length>0;
        const control=pill("第 "+fmt(state.history.length-index)+" 场 · "+summaryOf(validMeal(item.a),validMeal(item.b)),()=>onSelect(item));
        const current=item===currentHistory;
        if(item.guess)control.append(el("small","","预测 · "+item.guess));
        if(current)control.setAttribute("aria-current","true");
        control.disabled=!enabled;
        list.append(el("li",current?"is-current":"",control));
      });
      return el("div","na-history",heading,list);
    }

    function updateTimeline(){
      timeline.replaceChildren(renderHistory(item=>{
        loadHistory(item);
        hydrate();
        timeline.querySelector("[aria-current=true]")?.focus({preventScroll:true});
      }));
    }


    function setDraft(next) {
      const meal=validMeal(next);
      if(sameMeal(draft,meal))return;
      draft=meal;
      currentHistory=null;
      revealState=null;
      viewsSlot.replaceChildren();
      live.replaceChildren();
      resetPulse();
      showNote("改动已生效。写下预测，再按「揭晓」。");
      updateComparison(true);
      updateTimeline();
      updateActions();
    }

    // Every edit builds B directly from A so it can only change one variable.
    function applyEdit(value) {
      const next=baseline.map(row=>({...row}));
      const original=next[editorIndex];
      switch(editorKind){
        case "swap": original.id=value;break;
        case "grams": original.grams=value;break;
        case "add": next.push({id:value,grams:foodById[value].grams});break;
        case "remove": next.splice(editorIndex,1);break;
      }
      setDraft(next);
    }

    function drawEditor() {
      const caption=el("div","na-edit-caption",el("strong","","调整餐 B"),
        el("span","",currentHistory!==null?"正在回放已保存的实验":"切换调整项会恢复到基准餐"));
      editor.replaceChildren(caption);
      if(currentHistory!==null)return;
      const kinds=[["swap","等重替换"],["grams","调整克数"],["remove","移除一项"]];
      if(baseline.length<40)kinds.push(["add","加入一项"]);
      const mode=select(kinds,editorKind,kind=>{
        setDraft(baseline);
        editorKind=kind;
        drawEditor();
        editor.querySelector("select")?.focus({preventScroll:true});
      });
      const form=el("div","na-edit",labelWith("调整方式",mode));
      const choices=foods.map(food=>[food.id,food.name]);
      if(editorKind==="add"){
        const added=draft.length>baseline.length?draft.at(-1).id:"";
        form.append(labelWith("要加入的食材",select([["","选择食材"],...choices],added,id=>id?applyEdit(id):setDraft(baseline))));
      }else{
        const item=baseline[editorIndex];
        const target=select(baseline.map((row,i)=>[String(i),foodById[row.id].name+" · "+amount(row.grams,"g")]),String(editorIndex),index=>{
          setDraft(baseline);
          editorIndex=Number(index);
          drawEditor();
          editor.querySelectorAll("select")[1]?.focus({preventScroll:true});
        });
        form.append(labelWith("基准食材",target));
        if(editorKind==="swap"){
          form.append(labelWith("替换为",select(choices,draft[editorIndex]?.id??item.id,applyEdit)));
        }else if(editorKind==="grams"){
          const grams=el("input");
          grams.type="number";
          grams.min="1";
          grams.max="2000";
          grams.step="any";
          grams.value=String(draft[editorIndex]?.grams??item.grams);
          grams.addEventListener("input",()=>{
            if(grams.value && grams.checkValidity())applyEdit(grams.valueAsNumber);
          });
          grams.addEventListener("blur",()=>{
            if(!grams.value || !grams.checkValidity())grams.value=String(draft[editorIndex]?.grams??item.grams);
          });
          form.append(labelWith("可食重量（g）",grams));
        }else{
          const remove=pill(sameMeal(baseline,draft)?"移除所选食材":"恢复所选食材",()=>{
            if(sameMeal(baseline,draft))applyEdit(null);
            else setDraft(baseline);
            drawEditor();
            editor.querySelector(".na-edit button")?.focus({preventScroll:true});
          });
          form.append(remove);
        }
      }
      editor.append(form);
      const rice=baseline.findIndex(row=>row.id==="white-rice");
      if(rice!==-1)caption.append(pill("同重量换糙米饭",()=>{
        editorIndex=rice;
        editorKind="swap";
        applyEdit("brown-rice");
        drawEditor();
        editor.querySelector(".na-edit-caption button")?.focus({preventScroll:true});
      }));
    }

    function resetPulse(){
      clearTimeout(pulseTimer);
      for(const row of rows)row.root.classList.remove("is-hit");
    }

    function hydrate() {
      drawQuestion();
      prediction.value=guess;
      revealState=null;
      viewsSlot.replaceChildren();
      dismissSource();
      live.replaceChildren();
      resetPulse();
      drawEditor();
      updateComparison(false);
      if(currentHistory!==null && guess)revealState=makeReveal(readPrediction());
      showNote(revealState?.text??"选一项调整，猜猜膳食纤维会怎么变。",false,revealState);
      updateActions();
      updateTimeline();
    }

    function makeRow([key,name,unit],index) {
      const root=el("div","na-row");
      root.dataset.nutrient=key;
      root.hidden=index>=MACROS;
      const detail=el("div","na-sources");
      detail.hidden=true;
      detail.id="na-source-"+key;
      const delta=el("span","na-delta");
      const row={root,name,unit,key,delta,detail,shown:null,channels:{}};
      const tracks=el("div","na-tracks");
      for(const side of ["a","b"]){
        const bar=el("span","na-bar");
        const value=el("span","na-channel-value");
        const control=button("",()=>{
          if(openSource?.row===row && openSource.side===side && openSource.pinned)dismissSource();
          else showSource(row,side,true);
        },"na-channel");
        control.dataset.side=side;
        control.setAttribute("aria-controls",detail.id);
        control.setAttribute("aria-expanded","false");
        control.append(el("span","na-track",bar),value);
        control.addEventListener("pointerenter",event=>{
          if(event.pointerType!=="touch")showSource(row,side);
        });
        control.addEventListener("focus",()=>{
          if(control.matches(":focus-visible"))showSource(row,side);
        });
        control.addEventListener("keydown",event=>{
          if(event.key==="Escape" && openSource?.row===row){event.stopPropagation();dismissSource();}
        });
        const meaning=el("div","na-context");
        row.channels[side]={control,bar,value,meaning};
        tracks.append(control,meaning);
      }
      root.addEventListener("pointerleave",()=>{
        if(openSource?.row===row && !openSource.pinned && !root.contains(document.activeElement))dismissSource();
      });
      root.addEventListener("focusout",event=>{
        if(openSource?.row===row && !openSource.pinned && !root.contains(event.relatedTarget))dismissSource();
      });
      root.append(el("div","na-main",el("strong","na-name",name),tracks,delta),detail);
      return row;
    }

    function dismissSource() {
      if(!openSource)return;
      openSource.row.detail.hidden=true;
      openSource.row.channels[openSource.side].control.setAttribute("aria-expanded","false");
      openSource=null;
    }

    function showSource(row,side,pinned=false) {
      if(openSource?.row===row && openSource.side===side){
        openSource.pinned ||= pinned;
        return;
      }
      dismissSource();
      openSource={row,side,pinned};
      row.channels[side].control.setAttribute("aria-expanded","true");
      row.detail.hidden=false;
      paintSource();
    }

    // Use the top contributions provided by the comparison for the selected channel.
    function paintSource(){
      if(!openSource)return;
      const {row,side}=openSource;
      const result=comparison[row.key][side], prefix=side==="a"?"A 基准餐":"B 调整餐";
      const meal=side==="a"?baseline:draft;
      const factor=displayFactor(meal,normalized);
      const sorted=[...contributions(result)].filter(([id])=>foodById[id]).sort((a,b)=>b[1]-a[1]);
      const top=sorted.slice(0,3);
      let caption;
      if(!complete(result)){
        caption=prefix+" · "+row.name+"资料不足"+(top.length?"，以下是已有记录的来源。":"。");
      }else if(top.length){
        caption=prefix+"的"+row.name+"共 "+amount(result.value*factor,row.unit)+(sorted.length>3?"，主要来自：":"，来自：");
      }else{
        caption=prefix+"的"+row.name+"为 "+amount(result.value,row.unit)+"，没有食材贡献这一项。";
      }
      const items=top.map(([id,value],i)=>{
        const node=el("span","na-source",iconFor(id),el("span","",foodById[id].name+" "),el("strong","",amount(value*factor,row.unit)));
        node.style.animationDelay=i*45+"ms";
        return node;
      });
      row.detail.replaceChildren(el("p","",caption,metricEvidenceBadge(complete(result)&&meal.length?metricEvidenceQuery(row):"")),el("p","nut-source-title","USDA FoodData Central · 数据出处"),nutritionLinks(meal,row.key),items.length?el("div","na-source-list",...items):null);
    }

    function putDelta(row,value) {
      row.shown=value;
      row.delta.textContent=value===null?"— 资料不足":signed(value,row.unit);
    }

    function updateComparison(animate) {
      if(stoveSample){
        const {pair}=stoveSample;
        sampleNote.hidden=!(baseline.length===1 && draft.length===1 && baseline[0].id===pair.raw && draft[0].id===pair.cooked);
      }
      comparison=compareMeals(baseline,draft);
      mealA.textContent=totals(baseline);
      mealB.textContent=totals(draft);
      changeText.textContent=summaryOf(baseline,draft);
      const jobs=[];
      cancelAnimationFrame(numberFrame);
      for(const [index,row] of rows.entries()){
        const {a,b,diff}=comparison[row.key];
        const aFactor=displayFactor(baseline,normalized), bFactor=displayFactor(draft,normalized);
        const max=Math.max(complete(a)?a.value*aFactor:0,complete(b)?b.value*bFactor:0);
        for(const [side,result] of [["a",a],["b",b]]){
          const {control,bar,value,meaning}=row.channels[side];
          const available=(side==="a"?baseline:draft).length>0 && complete(result);
          const shown=available?result.value*(side==="a"?aFactor:bFactor):null;
          control.dataset.missing=String(!available);
          bar.style.setProperty("--na-proportion",available?(max?shown/max:0):1);
          value.textContent=side.toUpperCase()+" "+(available?amount(shown,row.unit):"还没查到");
          meaning.replaceChildren(nutritionMeaning(row.key,shown,normalized));
          meaning.querySelector(".nut-reading").append(metricEvidenceBadge(available?metricEvidenceQuery(row):""));
          meaning.querySelector(".nut-equivalent > span")?.append(metricEvidenceBadge(metricEvidenceQuery(row)));
          control.setAttribute("aria-label",row.name+" · "+value.textContent+" · 查看来源");
        }
        const target=diff===null || !baseline.length || !draft.length?null:stable(normalized?b.value*bFactor-a.value*aFactor:diff);
        row.delta.dataset.tone=target===null?"unknown":target>0?"plus":target<0?"minus":"same";
        if(animate && !reduced.matches && index<MACROS && row.shown!==null && target!==null && row.shown!==target){
          jobs.push({row,from:row.shown,target});
        }else putDelta(row,target);
      }
      if(jobs.length){
        const start=performance.now();
        function roll(now){
          if(!alive)return;
          const t=reduced.matches?1:Math.max(0,Math.min(1,(now-start)/300));
          for(const {row,from,target} of jobs)putDelta(row,t===1?target:from+(target-from)*t);
          if(t<1)numberFrame=requestAnimationFrame(roll);
        }
        numberFrame=requestAnimationFrame(roll);
      }
      paintSource();
      experimentChallenge??=generateChallenge();
      const target=experimentChallenge;
      goal.textContent="只改一项，"+target.goal+"至少 "+target.percent+"%。";
      const {a,b,diff}=comparison[target.key];
      const enough=complete(a)&&complete(b);
      const feasible=enough && a.value>0;
      const change=target.direction==="higher"?diff:-diff;
      const hit=feasible && !sameMeal(baseline,draft) && change>=a.value*target.percent/100-1e-9;
      challenge.classList.toggle("is-earned",hit);
      feedback.textContent=hit?"蛋黄侦探：漂亮，你找到了平衡！":
        !enough?"资料不足，暂时无法判定。":!feasible?"这份 A 餐没有可用的比较基数。"+target.hint+"后再试。":"";
    }

    hydrate();
  }

  return {start,startStoveComparison,mount,close(){dispose?.();dispose=null;}};
}

