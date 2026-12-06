// USDA FoodData Central, per 100 g of the specified edible reference food.
export const nutrients = [
  ["energy", "能量", "kcal"], ["protein", "蛋白质", "g"], ["carbs", "碳水化合物", "g"],
  ["fat", "脂肪", "g"], ["fiber", "膳食纤维", "g"], ["sodium", "钠", "mg"],
  ["calcium", "钙", "mg"], ["iron", "铁", "mg"], ["potassium", "钾", "mg"], ["vitaminC", "维生素 C", "mg"],
  ["sugars", "总糖", "g"]
];

const rows = [
  ["white-rice","白米饭","主食",150,"rice","",168878,"Rice, white, long-grain, regular, enriched, cooked","FoodData Central SR Legacy 2018-04","energy",130,2.69,28.17,0.28,0.4,1,10,1.2,35,0,0.05],
  ["white-rice-raw","白米（生）","主食",75,"rice","",168877,"Rice, white, long-grain, regular, raw, enriched","FoodData Central SR Legacy 2018-04","energy",365,7.13,79.95,0.66,1.3,5,28,4.31,115,0,0.12],
  ["brown-rice","糙米饭","主食",150,"brown","",168875,"Rice, brown, medium-grain, cooked (Includes foods for USDA's Food Distribution Program)","FoodData Central SR Legacy 2018-04","energy",112,2.32,23.51,0.83,1.8,1,10,0.53,79,0,null],
  ["brown-rice-raw","糙米（生）","主食",75,"brown","",169706,"Rice, brown, medium-grain, raw (Includes foods for USDA's Food Distribution Program)","FoodData Central SR Legacy 2018-04","energy",362,7.5,76.17,2.68,3.4,4,33,1.8,268,0,null],
  ["cooked-oatmeal","燕麦粥","主食",180,"oat","",173905,"Cereals, oats, regular and quick, unenriched, cooked with water (includes boiling and microwaving), without salt","FoodData Central SR Legacy 2018-04","energy",71,2.54,12,1.52,1.7,4,9,0.9,70,0,0.27],
  ["cooked-pasta","意面（熟）","主食",150,"pasta","小麦",169737,"Pasta, cooked, enriched, without added salt","FoodData Central SR Legacy 2018-04","energy",158,5.8,30.86,0.93,1.8,1,7,1.28,44,0,0.56],
  ["whole-wheat-pasta","全麦意面（熟）","主食",150,"wholepasta","小麦",168910,"Pasta, whole-wheat, cooked (Includes foods for USDA's Food Distribution Program)","FoodData Central SR Legacy 2018-04","energy",149,5.99,30.07,1.71,3.9,4,13,1.72,96,0,0.75],
  ["white-bread","白面包","主食",60,"bread","小麦",2707598,"Bread, white","FoodData Central FNDDS (Survey Foods) 2024-10-31","energy",267,9.43,49.2,3.59,2.3,450,211,3.36,117,0,5.34],
  ["whole-wheat-bread","全麦面包","主食",60,"wholebread","小麦",172688,"Bread, whole-wheat, commercially prepared","FoodData Central SR Legacy 2018-04","energy",252,12.45,42.71,3.5,6,455,161,2.47,254,0,4.34],
  ["boiled-potato","水煮土豆","主食",130,"potato","",170440,"Potatoes, boiled, cooked without skin, flesh, without salt","FoodData Central SR Legacy 2018-04","energy",86,1.71,20.01,0.1,1.8,5,8,0.31,328,7.4,0.89],
  ["baked-sweet-potato","烤红薯","主食",130,"sweet","",168483,"Sweet potato, cooked, baked in skin, flesh, without salt","FoodData Central SR Legacy 2018-04","energy",90,2.01,20.71,0.15,3.3,36,38,0.69,475,19.6,6.48],
  ["quinoa","藜麦（熟）","主食",120,"quinoa","",168917,"Quinoa, cooked","FoodData Central SR Legacy 2018-04","energy",120,4.4,21.3,1.92,2.8,7,17,1.49,172,0,0.87],
  ["sweet-corn-cooked","玉米粒（水煮）","主食",90,"corn","",169999,"Corn, sweet, yellow, cooked, boiled, drained, without salt","FoodData Central SR Legacy 2018-04","energy",96,3.41,20.98,1.5,2.4,1,3,0.45,218,5.5,4.54],
  ["sweet-corn","玉米粒（生）","主食",90,"corn","",169998,"Corn, sweet, yellow, raw","FoodData Central SR Legacy 2018-04","energy",86,3.27,18.7,1.35,2,15,2,0.52,270,6.8,6.26],
  ["hard-boiled-egg","水煮全蛋","蛋类",50,"egg","蛋",173424,"Egg, whole, cooked, hard-boiled","FoodData Central SR Legacy 2018-04","energy",155,12.58,1.12,10.61,0,124,50,1.19,126,0,1.12],
  ["eggs","生全蛋","蛋类",50,"egg","蛋",171287,"Egg, whole, raw, fresh","FoodData Central SR Legacy 2018-04","energy",143,12.56,0.72,9.51,0,142,56,1.75,138,0,0.37],
  ["fried-egg","煎全蛋","蛋类",50,"egg","蛋",173423,"Egg, whole, cooked, fried","FoodData Central SR Legacy 2018-04","energy",196,13.61,0.83,14.84,0,207,62,1.89,152,0,0.4],
  ["egg-white","生蛋清","蛋类",33,"white","蛋",172183,"Egg, white, raw, fresh","FoodData Central SR Legacy 2018-04","energy",52,10.9,0.73,0.17,0,166,7,0.08,163,0,0.71],
  ["chicken-breast","鸡胸肉（生）","肉鱼",100,"chicken","",171077,"Chicken, broiler or fryers, breast, skinless, boneless, meat only, raw","FoodData Central SR Legacy 2018-04","energy",120,22.5,0,2.62,0,45,5,0.37,334,0,0],
  ["chicken-breast-roasted","烤鸡胸肉","肉鱼",100,"chicken","",171477,"Chicken, broilers or fryers, breast, meat only, cooked, roasted","FoodData Central SR Legacy 2018-04","energy",165,31.02,0,3.57,0,74,15,1.04,256,0,0],
  ["pork-tenderloin","烤猪里脊","肉鱼",100,"pork","",167905,"Pork, fresh, loin, tenderloin, separable lean and fat, cooked, roasted","FoodData Central SR Legacy 2018-04","energy",147,26.04,0,3.96,0,57,6,1.15,419,0,0],
  ["cooked-salmon","三文鱼（干热烹调）","肉鱼",100,"salmon","鱼",175168,"Fish, salmon, Atlantic, farmed, cooked, dry heat","FoodData Central SR Legacy 2018-04","energy",206,22.1,0,12.35,0,61,15,0.34,384,3.7,0],
  ["cooked-shrimp","虾仁（熟）","肉鱼",85,"shrimp","甲壳类",171971,"Crustaceans, shrimp, mixed species, cooked, moist heat (may contain additives to retain moisture)","FoodData Central SR Legacy 2018-04","energy",119,22.78,1.52,1.7,0,947,91,0.32,170,0,0],
  ["ground-beef-cooked","牛肉末（烤）","肉鱼",90,"beef","",171797,"Beef, ground, 80% lean meat / 20% fat, patty, cooked, broiled","FoodData Central SR Legacy 2018-04","energy",270,25.75,0,17.78,0,75,24,2.48,304,0,0],
  ["broccoli","西兰花（生）","蔬菜",80,"broccoli","",170379,"Broccoli, raw","FoodData Central SR Legacy 2018-04","energy",34,2.82,6.64,0.37,2.6,33,47,0.73,316,89.2,1.7],
  ["broccoli-cooked","西兰花（水煮）","蔬菜",80,"broccoli","",169967,"Broccoli, cooked, boiled, drained, without salt","FoodData Central SR Legacy 2018-04","energy",35,2.38,7.18,0.41,3.3,41,40,0.67,293,64.9,1.39],
  ["carrot","胡萝卜（生）","蔬菜",70,"carrot","",170393,"Carrots, raw","FoodData Central SR Legacy 2018-04","energy",41,0.93,9.58,0.24,2.8,69,33,0.3,320,5.9,4.74],
  ["carrots-cooked","胡萝卜（水煮）","蔬菜",70,"carrot","",170394,"Carrots, cooked, boiled, drained, without salt","FoodData Central SR Legacy 2018-04","energy",35,0.76,8.22,0.18,3,58,30,0.34,235,3.6,3.45],
  ["spinach","菠菜（生）","蔬菜",60,"spinach","",168462,"Spinach, raw","FoodData Central SR Legacy 2018-04","energy",23,2.86,3.63,0.39,2.2,79,99,2.71,558,28.1,0.42],
  ["spinach-cooked","菠菜（水煮）","蔬菜",60,"spinach","",168463,"Spinach, cooked, boiled, drained, without salt","FoodData Central SR Legacy 2018-04","energy",23,2.97,3.75,0.26,2.4,70,136,3.57,466,9.8,0.43],
  ["tomato","番茄（生）","蔬菜",100,"tomato","",170457,"Tomatoes, red, ripe, raw, year round average","FoodData Central SR Legacy 2018-04","energy",18,0.88,3.89,0.2,1.2,5,10,0.27,237,13.7,2.63],
  ["cucumber","黄瓜（生，带皮）","蔬菜",100,"cucumber","",168409,"Cucumber, with peel, raw","FoodData Central SR Legacy 2018-04","energy",15,0.65,3.63,0.11,0.5,2,16,0.28,147,2.8,1.67],
  ["napa-cabbage","大白菜（生）","蔬菜",85,"napa","",169979,"Cabbage, chinese (pe-tsai), raw","FoodData Central SR Legacy 2018-04","energy",16,1.2,3.23,0.2,1.2,9,77,0.31,238,27,1.41],
  ["shiitake-mushrooms","香菇（熟）","蔬菜",65,"mushroom","",168437,"Mushrooms, shiitake, cooked, without salt","FoodData Central SR Legacy 2018-04","energy",56,1.56,14.39,0.22,2.1,4,3,0.44,117,0.3,3.84],
  ["tofu","硬豆腐（未烹调）","豆坚果",100,"tofu","大豆",172475,"Tofu, raw, firm, prepared with calcium sulfate","FoodData Central SR Legacy 2018-04","energy",144,17.27,2.78,8.72,2.3,14,683,2.66,237,0.2,null],
  ["lentils","扁豆（水煮）","豆坚果",100,"lentil","",172421,"Lentils, mature seeds, cooked, boiled, without salt","FoodData Central SR Legacy 2018-04","energy",116,9.02,20.13,0.38,7.9,2,19,3.33,369,1.5,1.8],
  ["chickpeas","鹰嘴豆（水煮）","豆坚果",100,"chickpea","",173757,"Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, without salt","FoodData Central SR Legacy 2018-04","energy",164,8.86,27.42,2.59,7.6,7,49,2.89,291,1.3,4.8],
  ["black-beans","黑豆（水煮）","豆坚果",100,"blackbeans","",173735,"Beans, black, mature seeds, cooked, boiled, without salt","FoodData Central SR Legacy 2018-04","energy",132,8.86,23.71,0.54,8.7,1,27,2.1,355,0,0.32],
  ["green-peas-cooked","豌豆（水煮）","豆坚果",80,"pea","",170420,"Peas, green, cooked, boiled, drained, without salt","FoodData Central SR Legacy 2018-04","energy",84,5.36,15.63,0.22,5.5,3,27,1.54,271,14.2,5.93],
  ["almonds","扁桃仁","豆坚果",25,"almond","树坚果",170567,"Nuts, almonds","FoodData Central SR Legacy 2018-04","energy",579,21.15,21.55,49.93,12.5,1,269,3.71,733,0,4.35],
  ["peanuts","烤花生","豆坚果",25,"peanut","花生",173806,"Peanuts, all types, dry-roasted, without salt","FoodData Central SR Legacy 2018-04","energy",587,24.35,21.26,49.66,8.4,6,58,1.58,634,0,4.9],
  ["apple","苹果（带皮）","水果",150,"apple","",171688,"Apples, raw, with skin (Includes foods for USDA's Food Distribution Program)","FoodData Central SR Legacy 2018-04","energy",52,0.26,13.81,0.17,2.4,1,6,0.12,107,4.6,10.39],
  ["banana","香蕉","水果",110,"banana","",173944,"Bananas, raw","FoodData Central SR Legacy 2018-04","energy",89,1.09,22.84,0.33,2.6,1,5,0.26,358,8.7,12.23],
  ["orange","橙子","水果",130,"orange","",169097,"Oranges, raw, all commercial varieties","FoodData Central SR Legacy 2018-04","energy",47,0.94,11.75,0.12,2.4,0,40,0.1,181,53.2,9.35],
  ["pear","梨","水果",150,"pear","",169118,"Pears, raw","FoodData Central SR Legacy 2018-04","energy",57,0.36,15.23,0.14,3.1,1,9,0.18,116,4.3,9.75],
  ["strawberry","草莓","水果",100,"strawberry","",167762,"Strawberries, raw","FoodData Central SR Legacy 2018-04","energy",32,0.67,7.68,0.3,2,1,16,0.41,153,58.8,4.89],
  ["kiwi","猕猴桃","水果",85,"kiwi","",168153,"Kiwifruit, green, raw","FoodData Central SR Legacy 2018-04","energy",61,1.14,14.66,0.52,3,3,34,0.31,312,92.7,8.99],
  ["mango","芒果","水果",120,"mango","",169910,"Mangos, raw","FoodData Central SR Legacy 2018-04","energy",60,0.82,14.98,0.38,1.6,1,11,0.16,168,36.4,13.66],
  ["whole-milk","全脂牛奶","乳制品",240,"milk","乳",171265,"Milk, whole, 3.25% milkfat, with added vitamin D","FoodData Central SR Legacy 2018-04","energy",61,3.15,4.8,3.25,0,43,113,0.03,132,0,5.05],
  ["skim-milk","脱脂牛奶","乳制品",240,"skim","乳",171269,"Milk, nonfat, fluid, with added vitamin A and vitamin D (fat free or skim)","FoodData Central SR Legacy 2018-04","energy",34,3.37,4.96,0.08,0,42,122,0.03,156,0,5.09],
  ["plain-yogurt","原味全脂酸奶","乳制品",150,"yogurt","乳",171284,"Yogurt, plain, whole milk","FoodData Central SR Legacy 2018-04","energy",61,3.47,4.66,3.25,0,46,121,0.05,155,0.5,4.66],
  ["cheddar-cheese","切达奶酪","乳制品",25,"cheese","乳",173414,"Cheese, cheddar (Includes foods for USDA's Food Distribution Program)","FoodData Central SR Legacy 2018-04","energy",403,22.87,3.37,33.31,0,653,710,0.14,76,0,0.48],
  ["orange-juice","鲜橙汁","饮料",200,"juice","",169098,"Orange juice, raw (Includes foods for USDA's Food Distribution Program)","FoodData Central SR Legacy 2018-04","energy",45,0.7,10.4,0.2,0.2,1,11,0.2,200,50,8.4],
  ["apple-juice","无糖添加苹果汁","饮料",200,"applejuice","",173933,"Apple juice, canned or bottled, unsweetened, without added ascorbic acid","FoodData Central SR Legacy 2018-04","energy",46,0.1,11.3,0.13,0.2,4,8,0.12,101,0.9,9.62],
  ["green-tea","冲泡绿茶","饮料",200,"tea","",171917,"Beverages, tea, green, brewed, regular","FoodData Central SR Legacy 2018-04","energy",1,0.22,0,0,0,1,0,0.02,8,0,0],
  ["coconut-water","椰子水","饮料",200,"coconut","",170174,"Nuts, coconut water (liquid from coconuts)","FoodData Central SR Legacy 2018-04","energy",19,0.72,3.71,0.2,1.1,105,24,0.29,250,2.4,2.61],
  ["soy-milk","豆奶（未强化）","饮料",200,"soymilk","大豆",172446,"Soymilk, original and vanilla, unfortified","FoodData Central SR Legacy 2018-04","energy",54,3.27,6.28,1.75,0.6,51,25,0.64,118,0,3.99],
  ["soy-sauce","酱油","调味品",10,"sauce","大豆、小麦",174277,"Soy sauce made from soy and wheat (shoyu)","FoodData Central SR Legacy 2018-04","energy",53,8.14,4.93,0.57,0.8,5493,33,1.45,435,0,0.4],
  ["olive-oil","橄榄油","调味品",8,"oil","",171413,"Oil, olive, salad or cooking","FoodData Central SR Legacy 2018-04","energy",884,0,0,100,0,2,1,0.56,1,0,0],
  ["sesame-oil","芝麻油","调味品",8,"sesame","芝麻",171016,"Oil, sesame, salad or cooking","FoodData Central SR Legacy 2018-04","energy",884,0,0,100,0,0,0,0,0,0,0],
  ["apple-cider-vinegar","苹果醋","调味品",8,"vinegar","",173469,"Vinegar, cider","FoodData Central SR Legacy 2018-04","energy",21,0,0.93,0,0,5,7,0.2,73,0,0.4]
];

export const foodIcons = {主食:"🍚",蛋类:"🥚",肉鱼:"🐟",蔬菜:"🥬",豆坚果:"🫘",水果:"🍎",乳制品:"🥛",饮料:"☕",调味品:"🫙"};
const icons = {broccoli:"🥦",carrot:"🥕",tomato:"🍅",corn:"🌽",potato:"🥔",sweet:"🍠",shrimp:"🦐",chicken:"🍗",banana:"🍌",orange:"🍊",strawberry:"🍓",kiwi:"🥝",pasta:"🍜",wholepasta:"🍜",bread:"🍞",wholebread:"🍞",pork:"🥩",beef:"🥩",cucumber:"🥒",napa:"🥬",mushroom:"🍄‍🟫",mango:"🥭",pear:"🍐",tofu:"豆腐",pea:"🫛",peanut:"🥜",cheese:"🧀"};
export const foods = rows.map(([id,name,category,grams,group,allergens,fdc,description,release,energySource,...values]) => ({
  id,name,category,grams,group,allergens,fdc,description,release,energySource,
  icon: icons[group] ?? foodIcons[category],
  url: "https://fdc.nal.usda.gov/food-details/" + fdc + "/nutrients",
  per100g: Object.fromEntries(nutrients.map(([key],index) => [key,values[index]]))
}));
export const foodById = Object.fromEntries(foods.map(food => [food.id, food]));
export const featured = ["white-rice","hard-boiled-egg","broccoli-cooked","brown-rice","tofu","broccoli","spinach-cooked","apple"];
