import {concepts,evidence} from "./knowledge.mjs";
import {foodById} from "./foods.mjs";
import {el,button,link} from "./ui.mjs";

const copy={
  "stove-weight":["想想煮的时候，锅里加了什么。","你提起勺子的那一刻，秤上这份和下锅前还处在同一种状态吗？","标签应写清秤上的样品处在哪个状态，才能和对应的营养数据放在一起读。"],
  egg:["题目在问一大串东西由哪些小零件组成。","先排除和糖、油脂更有关的那两类小分子。","蛋白质像一条串珠链，每颗珠子就是一个氨基酸。"],
  gut:["想想食物离开胃以后，还会去哪儿。","顺着消化路线找一找：在食物到达大肠前，哪一站把大部分可吸收成分送进身体？","多数营养素在小肠被吸收；胃主要搅拌和初步分解食物。"],
  control:["想想这场实验到底要比哪一样。","如果食材种类、烹调状态和称重都一起变了，你还能知道差别从哪来吗？","把要比较的变量只留一个：更换米饭的品种，记录时保持烹调状态和重量一致。"],
};

export function quizTask(quiz,{done,credited,answer,showKnowledge,review,evidenceUI}){
  const [first,second,explanation]=copy[quiz.id]??[quiz.first,quiz.second,quiz.explanation];
  const options=el("div","quiz-choices"), note=el("div","quiz-note"), tools=el("div","quiz-tools");
  note.setAttribute("aria-live","polite");
  note.tabIndex=-1;
  tools.hidden=done;
  let attempts=0,revealed=false;
  const card=el("section","card stack quiz-task",el("p","eyebrow",quiz.title),el("h3","",quiz.question),
    el("p","subtle","选一项 · 完成奖励：+10 基础 XP 与相关知识"),options,tools,note);
  card.dataset.quiz=quiz.id;
  function reveal(){
    revealed=true;
    tools.hidden=true;
    const concept=concepts[quiz.node];
    const source=evidence[concept.source];
    const urls=source ? [link(source.title,source.url)] : (quiz.foods??["white-rice-raw","white-rice",...(quiz.id==="control"?["brown-rice"]:[])]).map(id=>{
      const food=foodById[id];
      return link(food.name+" · USDA FDC "+food.fdc,food.url);
    });
    note.replaceChildren(el("strong","","答案："+quiz.options[quiz.answer]),el("p","",...evidenceUI.sentences(explanation)),
      el("p","subtle",done||credited?"知识点："+concept.title:"亲自答对后可解锁知识点："+concept.title),
      el("div","quiz-evidence",el("span","subtle","内置学习资料"),...urls),done||credited?button("打开知识点",()=>showKnowledge(quiz.node),"chip"):null);
    if(card.isConnected)note.focus({preventScroll:true});
  }
  const direct=button("直接看答案",()=>{
    const confirm=button("确认，直接看答案",reveal,"chip");
    tools.replaceChildren(el("span","","确定先不自己猜、直接看答案吗？"),confirm,button("我再想想",()=>{
      tools.replaceChildren(direct);direct.focus();
    },"quiz-quiet"));
    confirm.focus();
  },"quiz-quiet");
  if(!done)tools.append(direct);
  for(const [index,option] of quiz.options.entries()){
    options.append(button(option,()=>{
      if(done)return;
      if(index!==quiz.answer){
        attempts++;
        if(!revealed)note.textContent="再想想。"+(attempts===1?first:second);
        return;
      }
      answer();
    },"chip"));
  }
  if(done){
    for(const option of options.children)option.disabled=true;
    const control=button("回看答案与解析",()=>{reveal();control.remove();},"quiz-quiet");
    card.insertBefore(control,note);
    if(review){reveal();control.remove();}
  }
  return card;
}
