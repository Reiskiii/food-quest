import {anatomy,atlasSize} from "./digestive-atlas.mjs";
const niddk = "https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works";
const openstax = "https://openstax.org/books/anatomy-and-physiology-2e/pages/";
export const evidence = {
  digestion: {title:"消化系统如何工作", author:"美国 NIDDK", type:"科学机构科普", url:niddk, scope:"人体消化、吸收与运输的通用机制"},
  protein: {title:"有机化合物：蛋白质和氨基酸", author:"OpenStax / Rice University", type:"开放教材", url:openstax+"2-5-organic-compounds-essential-to-human-functioning", scope:"蛋白质组成与基本功能"},
  muscle: {title:"骨骼肌", author:"OpenStax / Rice University", type:"开放教材", url:openstax+"10-2-skeletal-muscle", scope:"骨骼肌结构与功能"},
  bone: {title:"骨组织与骨骼系统的功能", author:"OpenStax / Rice University", type:"开放教材", url:openstax+"6-1-the-functions-of-the-skeletal-system", scope:"骨组织支撑、保护与矿物质储存"},
  brain: {title:"中枢神经系统", author:"OpenStax / Rice University", type:"开放教材", url:openstax+"13-2-the-central-nervous-system", scope:"中枢神经系统结构与调节"},
  heart: {title:"心脏的解剖", author:"OpenStax / Rice University", type:"开放教材", url:openstax+"19-1-heart-anatomy", scope:"血液通过心脏进入肺循环与体循环"}
};

export const concepts = {
  gut: {title:"肠道营养",type:"探索主题",text:"一顿饭进入消化道后，小肠吸收多数营养素。继续沿星图探索葡萄糖、氨基酸和膳食纤维会去哪里。",topic:"小肠 消化 营养吸收",source:"digestion",pos:[66,70]},
  raw: {title:"生重",type:"科学概念",text:"生重是食材烹调前的重量。计算营养时，应搭配相同状态下的食物成分记录。"},
  cooking: {title:"烹调",type:"科学概念",text:"煮、蒸、煎的过程可能改变水分或吸收的油量，因此同一种食材的每百克数据会随做法变化。"},
  safety: {title:"食品安全",type:"科学概念",text:"处理生鸡蛋后清洁双手和用过的器具，避免把残留物带到即食食物上。"},
  weight: {title:"可食重量",type:"科学概念",text:"称量实际吃下的部分。例如比较全蛋的营养时，重量里应去掉蛋壳。"},
  nutrition: {title:"营养数据",type:"科学概念",text:"将每百克营养含量乘以可食部分的克数，再除以一百，便得到这份食物的对应营养量。"},
  mouth: {title:"口腔",type:"器官",text:"咀嚼把食物分成小块。唾液中的酶可以开始分解部分淀粉。",source:"digestion"},
  glucose: {title:"葡萄糖",type:"营养素",text:"淀粉消化可产生葡萄糖。葡萄糖在小肠被吸收后，可经血液运输并供组织利用。",source:"digestion"},
  gutMicrobes: {title:"肠道微生物",type:"科学概念",text:"大肠中的部分微生物能发酵某些膳食纤维。发酵程度随纤维种类而变。",source:"digestion"},
  brownRice: {title:"糙米饭",type:"食物",text:"糙米保留麸皮和胚芽。比较两种米饭时，选同为煮熟状态的记录并称取相同重量。",food:"brown-rice"},
  replacement: {title:"食材替换",type:"科学概念",text:"把餐盘中的一种食材换成等重量的另一种，条件相近时能更清楚地观察营养差异。"},
  meal: {title:"我的餐盘",type:"科学概念",text:"用克数记录每种食物的可食部分，再按数据对应的生熟状态加总营养。",topic:"食物可食部 生熟重量 食物成分表",pos:[13,25]},
  egg: {title:"鸡蛋",type:"食物",text:"全蛋是蛋白质的来源之一。数据库里的生全蛋、水煮全蛋和煎全蛋对应不同的参考记录。",topic:"鸡蛋蛋白质 氨基酸",pos:[28,20],food:"hard-boiled-egg"},
  protein: {title:"蛋白质",type:"营养素",text:"蛋白质由氨基酸以肽键连接而成。消化会把膳食蛋白拆成可被吸收的小分子。",topic:"蛋白质消化 小肽 氨基酸",source:"protein",pos:[45,25]},
  amino: {title:"氨基酸",type:"科学概念",text:"氨基酸参与身体蛋白质的合成，例如肌肉里的蛋白质。",topic:"氨基酸 肌肉蛋白质合成 原理",source:"protein",pos:[67,18]},
  mouth: {title:"口腔",type:"器官",text:"牙齿把食物嚼小，舌头帮助搅拌。唾液润湿食物，也开始分解一部分淀粉。",topic:"口腔 咀嚼 唾液 淀粉",source:"digestion",pos:[21,8]},
  esophagus: {title:"食道",type:"器官",text:"吞咽后，食物进入食道，也叫食管。管壁的肌肉一段接一段地收缩，把食物推向胃。",topic:"食管 蠕动 吞咽",source:"digestion",pos:[41,9]},
  gallbladder: {title:"胆囊",type:"器官",text:"胆囊像一个小储袋。肝脏制造的胆汁储存在这里，进餐时流入小肠，帮助消化脂肪。",topic:"胆囊 胆汁 小肠",source:"digestion",pos:[92,47]},
  pancreas: {title:"胰腺",type:"器官",text:"胰腺把含有多种消化酶的胰液送进小肠。这些酶帮助分解淀粉、脂肪和蛋白质。",topic:"胰液 小肠 消化酶",source:"digestion",pos:[65,58]},
  rectum: {title:"直肠",type:"器官",text:"直肠是大肠的最后一段。粪便暂时储存在这里，排便时经肛门排出。",topic:"直肠 大肠 排便",source:"digestion",pos:[52,91]},
  stomach: {title:"胃",type:"器官",text:"胃混合食物与胃液。胃酸提供酸性环境，胃蛋白酶在胃中开始分解一部分蛋白质。",topic:"胃蛋白酶 蛋白质消化 开始",source:"digestion",pos:[53,45]},
  intestine: {title:"小肠",type:"器官",text:"胰液和小肠的酶进一步分解营养素。多数营养素在这里吸收，氨基酸经血液前往肝脏。",topic:"小肠 吸收 氨基酸 双肽 生理",source:"digestion",pos:[73,45]},
  colon: {title:"大肠",type:"器官",text:"大肠吸收水分。某些膳食纤维可被肠道微生物发酵，纤维类型会影响结果。",topic:"膳食纤维 大肠 肠道细菌 发酵",source:"digestion",pos:[61,73]},
  muscle: {title:"肌肉",type:"器官",text:"肌肉细胞利用氨基酸更新蛋白质。一次餐食的营养数据无法预测肌肉变化。",topic:"氨基酸 骨骼肌 蛋白质更新",source:"muscle",pos:[86,26]},
  heart: {title:"心血管",type:"器官",text:"心脏推动血液循环，把经处理或吸收的营养物质运往组织。",topic:"血液 循环 营养运输",source:"heart",pos:[88,62]},
  liver: {title:"肝脏",type:"器官",text:"部分吸收的营养随门静脉血液抵达肝脏，肝脏参与营养的处理、储存和分配，也产生胆汁。",topic:"肝脏 门静脉 营养代谢 胆汁",source:"digestion",pos:[77,72]},
  brain: {title:"大脑",type:"器官",text:"大脑参与调节进食及消化，和消化道之间有神经和激素信号交流。",topic:"大脑 神经 消化系统 调节",source:"brain",pos:[87,83]},
  bone: {title:"骨骼",type:"器官",text:"骨骼提供支撑和保护，也是钙等矿物质的储存结构。",topic:"骨组织 钙 储存",source:"bone",pos:[71,89]},
  rice: {title:"米饭",type:"食物",text:"白米饭和糙米饭可作同重量比较。品种、强化和含水量也会影响记录值。",topic:"白米饭 糙米饭 膳食纤维 比较",food:"brown-rice",pos:[18,53]},
  starch: {title:"淀粉",type:"营养素",text:"淀粉的分解可从口腔开始，随后在小肠继续。吸收后的葡萄糖可以被组织利用。",topic:"淀粉 消化 口腔 小肠 葡萄糖",source:"digestion",pos:[39,63]},
  fiber: {title:"膳食纤维",type:"营养素",text:"食物成分表里的膳食纤维可以用来比较两份餐食。不同种类的纤维对肠道的作用各不相同。",topic:"膳食纤维 分类 大肠",source:"digestion",pos:[39,84]},
  experiment: {title:"对照实验",type:"科学概念",text:"只改变一个变量，可以更容易解释差异。变更食材后仍需留意品种和烹调状态。",topic:"对照实验 控制变量 食品营养",pos:[17,77]}
};

export const edges = [
  ["mouth","吞咽后送入","esophagus"],["esophagus","将食物推向","stomach"],
  ["liver","产生的胆汁储存在","gallbladder"],["gallbladder","将胆汁送入","intestine"],
  ["pancreas","将胰液送入","intestine"],["colon","末段为","rectum"],
  ["meal","包含","egg"],["meal","包含","rice"],["meal","可用于","experiment"],["egg","含有","protein"],
  ["protein","由其组成","amino"],["protein","开始分解","stomach"],["protein","进一步消化","intestine"],
  ["stomach","送往","intestine"],["intestine","吸收","amino"],["amino","参与蛋白质合成","muscle"],
  ["amino","经血液运输","heart"],["intestine","送经门静脉","liver"],["liver","向组织分配","heart"],
  ["rice","含有","starch"],["rice","含有","fiber"],["starch","继续消化","intestine"],
  ["fiber","影响","colon"],["brain","调节","stomach"],["heart","向组织供血","bone"]
];

export const bodyPoints = {
  ...Object.fromEntries(Object.entries(anatomy).map(([id,{point:[x,y]}]) => [id,[100*x/atlasSize[0],100*y/atlasSize[1]]])),
  brain:[50,16],heart:[53,37],muscle:[56,76],bone:[43,81]
};

export const journeys = {
  protein: [["stomach","胃开始分解蛋白质"],["intestine","蛋白质在小肠进一步被分解为氨基酸及小肽"],["liver","吸收后的氨基酸随血液抵达肝脏"],["muscle","组织可利用氨基酸合成自身蛋白质"]],
  starch: [["mouth","从咀嚼和唾液开始，部分淀粉开始分解"],["esophagus","食道的肌肉把食团推向胃"],["stomach","胃混合并将食糜送入小肠"],["intestine","小肠继续消化并吸收葡萄糖"],["liver","部分葡萄糖经门静脉送往肝脏"]],
  fiber: [["stomach","食物在胃中混合"],["intestine","膳食纤维难以被人体消化酶完全分解"],["colon","部分纤维可被大肠微生物发酵"],["rectum","剩余的残渣随粪便来到直肠"]]
};

export const quizzes = [
  {id:"stove-weight",title:"锅边样品标签",question:"捞出这锅米饭，应该用哪张标签记录样品？",options:["生米 · 干重","熟米饭 · 盛出后称重","只写一碗"],answer:1,node:"experiment",hint:"想想取样时米饭的状态，以及秤上放的是哪一份食物。"},
  {id:"egg",title:"餐盘里的积木",question:"鸡蛋里的蛋白质由什么组成？",options:["葡萄糖","氨基酸","脂肪酸"],answer:1,node:"amino",hint:"想想胃把长长的蛋白质链拆开后，得到哪些小分子。"},
  {id:"gut",title:"营养的下一站",question:"大部分营养素在哪里吸收？",options:["胃","大肠","小肠"],answer:2,node:"intestine",hint:"胃把食物混成食糜后，会把它送去哪里？"},
  {id:"control",title:"公平的对比",question:"想比较同重量的白米饭与糙米饭，应该怎么做？",options:["同时换米、换菜、改份量","只替换米饭，并保留熟米饭重量","用生糙米代替熟白米饭"],answer:1,node:"experiment",hint:"只让要观察的变量发生变化。"}
,
  {"id":"nut-portion","title":"同一碗饭","question":"把同一种白米饭从 100 克加到 200 克，整份的能量会怎样？","options":["保持不变","变为原来的两倍","变为原来的一半"],"answer":1,"node":"nutrition","first":"食物配方没变，变化的是取了多少。","second":"想想把两个一模一样的小碗合在一起。","explanation":"同一种食物的重量翻倍，整份能量也随之翻倍。","foods":["white-rice"]},
  {"id":"nut-unit","title":"看清单位","question":"想公平比较两种米饭的能量密度，应该先看哪种记录？","options":["各自的一整锅","各自的一大勺","各自的每 100 克"],"answer":2,"node":"experiment","first":"先把两边放在同一把秤上。","second":"想想哪项记录把两个样品的克数定得一样。","explanation":"每 100 克把样品重量统一，便于比较能量密度。","foods":["white-rice","brown-rice"]},
  {"id":"nut-water","title":"米粒喝水","question":"白米煮成饭后变重，哪一种解释最合适？","options":["米粒吸收了水","锅里新长出了米粒","白米自动多了油脂"],"answer":0,"node":"rice","first":"回想开火前在锅里加入了什么。","second":"想想浸过水的海绵为什么比干海绵重。","explanation":"烹调时米粒吸水，样品会变重。重量增加本身不能说明营养增加。","foods":["white-rice-raw","white-rice"]},
  {"id":"nut-unknown","title":"空格的线索","question":"营养卡写着「还没查到」，这表示什么？","options":["这种成分一定是零","这条记录缺少数据","这项一定比别的食物高"],"answer":1,"node":"nutrition","first":"看看它和明确写出数字的格子有何不同。","second":"想想没拿到秤的读数，能不能断定物品没有重量。","explanation":"缺失表示来源没有可用数值。已测得的 0 是另一种结果。","foods":["white-rice"]},
  {"id":"nut-saliva","title":"嚼一嚼","question":"消化淀粉的第一站在哪里？","options":["大肠","肝脏","口腔"],"answer":2,"node":"mouth","first":"回想食物入口后的第一步。","second":"想想牙齿咀嚼时，食物和哪种液体混在了一起。","explanation":"咀嚼时唾液里的酶就可以开始分解淀粉。","foods":["white-rice"]},
  {"id":"nut-colon","title":"纤维慢车","question":"一部分膳食纤维到了哪一站，可能被肠道微生物利用？","options":["大肠","食道","胃"],"answer":0,"node":"colon","first":"沿路线继续往食糜之后找。","second":"想想小肠之后，哪一站有许多参与发酵的微生物。","explanation":"部分膳食纤维可被大肠中的微生物发酵。","foods":["brown-rice"]},
  {"id":"nut-sodium","title":"找对名字","question":"想比较两个样品里和食盐有关的一项，在营养记录里优先看哪项？","options":["蛋白质","钠","膳食纤维"],"answer":1,"node":"nutrition","first":"想想食盐的名字里有哪些成分。","second":"看看哪项是矿物质，单位通常是毫克。","explanation":"食盐含钠，营养资料用钠的毫克数记录这一营养素。","foods":["soy-sauce"]},
  {"id":"nut-evidence","title":"跟着出处","question":"看到两个食物名字一样但数值不同，哪一步最能帮助核对？","options":["挑看起来顺眼的数字","直接把数字相加","打开出处，核对生熟状态和计量单位"],"answer":2,"node":"experiment","first":"两条记录可能在称不同状态的样品。","second":"看看数字旁的可点击标记会带你到哪里。","explanation":"打开来源可以核对样品状态和计量口径，再决定是否适合比较。","foods":["white-rice-raw","white-rice"]}
];
