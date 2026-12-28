/* Bunyan — the coach plans food with the person (4.84)
   Owner, 28 Dec: "make sure the coach shows a lot of flexibility in the food planning, and if the user
   selected a lot of food preference the coach should take this into consideration".

   What it takes: another meal ("change my breakfast", "I'm bored of my food"), a food they feel like or
   have at home ("fish today", "pasta for dinner", "I have eggs and tuna"), what they love or will not
   eat, and what they are out of. Each comes back as whole meals to tap (engine/mealplan.js
   mealOptions), at the calories the plan has there, for today, with Undo.
   mealAsk(text) → {k, meal, foods, groups} or null: read only from words that ask for it, so a question
   about a food ("how much protein in fish?") goes where it did. */
import {fold} from "../../coach/intent.js";
import {allowed, FAMILY, likeable, mealOptions, slotKind} from "../../engine/mealplan.js";
import {eatenToday} from "../../engine/formulas.js";
import {leftOn, mealName, planFor, slotsOn} from "../../engine/meals.js";
import {FOODDB, foodName, sumNutrition} from "../../engine/nutrition.js";
import {t} from "../../i18n/dict.js";
import {S} from "../../state.js";
import {fmtN, num, today} from "../../util.js";
import {fill} from "./kit.js";
import {namedFood} from "./route-core.js";

function W(l){return new RegExp("(?:^| )(?:"+l.join("|")+")(?= |$)");}
/* A kind of food: the words for it, and the foods it can be, everyday ones first. */
var GROUPS=[
  ["fish",["fish","seafood","سمك","السمك","سمكه","اسماك","بحريات"],["tilapia_ck","salmon_ck","shrimp_ck","seabass","fish_grilled_generic","tuna_water"]],
  ["meat",["meat","red meat","beef","steak","لحمه","لحم","اللحمه","لحوم","بوفتيك"],["beef_lean_ck","kofta","beef_steak","mince_cooked","kabab_halla"]],
  ["chicken",["chicken","فراخ","الفراخ","دجاج","فرخه"],["chicken_breast_ck","chicken_shish","charcoal_chicken","chicken_thigh_ck"]],
  ["eggs",["eggs?","بيض","البيض","بيضه"],["egg_boiled","omelette","shakshuka","egg_scrambled"]],
  ["pasta",["pasta","macaroni","spaghetti","مكرونه","المكرونه","معكرونه"],["pasta_ck"]],
  ["rice",["rice","رز","الرز","ارز"],["rice_egyptian","rice_basmati"]],
  ["potato",["potato","potatoes","بطاطس","البطاطس"],["potato_baked","sweet_potato_baked"]],
  ["bread",["bread","عيش","العيش","خبز"],["baladi_bran","baladi","bread_wholegrain"]],
  ["tuna",["tuna","تونه","التونه"],["tuna_water"]],
  ["shrimp",["shrimps?","prawns?","جمبري","الجمبري"],["shrimp_ck"]],
  ["salmon",["salmon","سالمون","السالمون"],["salmon_ck"]],
  ["beans",["ful","foul","beans","fava","فول","الفول"],["ful"]],
  ["lentils",["lentils?","عدس","العدس"],["lentils"]],
  ["cheese",["cheese","جبنه","الجبنه","جبن"],["gebna_areesh","halloumi","cottage_low"]],
  ["yogurt",["yogh?urt","زبادي","الزبادي"],["greek_yog_0","greek_yog"]],
  ["oats",["oats?","oatmeal","porridge","شوفان","الشوفان"],["oats"]],
  ["tomato",["tomato","tomatoes","طماطم","الطماطم"],["tomato"]],
  ["burger",["burgers?","برجر","البرجر"],["burger_bun"]],
  ["dairy",["dairy","milk","lactose","لبن","اللبن","حليب","البان","الالبان","لاكتوز","اللاكتوز"],["milk"]],
  ["nuts",["nuts","tree nuts","walnuts?","almonds?","مكسرات","المكسرات"],["almonds"]],
  ["peanuts",["peanuts?","peanut butter","سوداني","الفول السوداني","فول سوداني"],["peanuts"]],
  ["gluten",["gluten","wheat","جلوتين","الجلوتين","قمح","القمح"],["baladi_bran"]],
  ["sesame",["sesame","tahini","tahina","سمسم","السمسم","طحينه","الطحينه"],["tahina"]],
  ["soy",["soya?","tofu","صويا","الصويا"],["tofu_firm"]],
  ["vegetarian",["vegetarian","no meat","without meat","veggie","نباتي","من غير لحمه"],["lentils","omelette","shakshuka","chickpea"]]];
GROUPS=GROUPS.map(function(g){return {k:g[0],w:W(g[1]),src:g[1],ids:g[2]};});
/* What leaving a kind out means: one of the plan's own leave-outs, so every dish with it goes, or every
   food of its family where the plan has none. */
var KEYOF={fish:"fish",meat:"redmeat",chicken:"poultry",eggs:"eggs",shrimp:"shellfish",dairy:"dairy",nuts:"nuts",peanuts:"peanuts",gluten:"gluten",sesame:"sesame",soy:"soy"};
function family(id){var b=String(id).replace(/_(ck|raw|baked|boiled|fried|plain|dry|canned|fresh|grilled|can|frozen)$/,"");return (FOODDB||[]).filter(function(f){return f.id===b||f.id.indexOf(b+"_")===0;}).map(function(f){return f.id;}).concat([id]);}
/* {keys, ids}: what is left out for these kinds and names. */
function leaves(groups,foods){
  var keys=[],ids=[];groups.forEach(function(g){if(KEYOF[g.k])keys.push(KEYOF[g.k]);else if(FAMILY[g.k])keys.push("k:"+g.k);});
  foods.forEach(function(id){ids=ids.concat(family(id));});
  return {keys:keys.filter(function(k,i){return keys.indexOf(k)===i;}),ids:ids.filter(function(x,i){return ids.indexOf(x)===i;})};}
function tokens(l){return l.keys.concat(l.ids.map(function(id){return "x:"+id;}));}
var MEALS=[["Breakfast",W(["breakfast","فطار","الفطار","فطاري","فطور","الفطور"])],["Lunch",W(["lunch","غدا","الغدا","غداء","الغداء","غدايا"])],["Dinner",W(["dinner","supper","tonight","عشا","العشا","عشاء","العشاء","عشايا","بالليل"])],["Snack",W(["snacks?","سناك","السناك"])]];
/* Asking about a food, its numbers or its health: never read as asking for a meal of it. */
var ABOUT=W(["how (?:much|many)","calories?","kcal","macros?","protein in","healthy","unhealthy","good for","bad for","is it (?:ok|bad|good)","why","what is","whats","allerg(?:y|ic)","recipe","cook(?:ed)? it","raw","train(?:ing)?","work ?outs?","gym","lift(?:ing)?","exercises?","sore","lose","gain","اتمرن","تمرين","التمرين","تمريني","الجيم","مكسر","سعرات?","سعره","بروتين","كام","مفيد","مضر","ليه","حساسيه","عندي حساسيه","وصفه"]);
/* Already eaten: a log, not a wish. */
var ATE=W(["i (?:just )?(?:ate|had)","ive (?:just )?(?:eaten|had)","i have (?:just )?(?:eaten|had)","log","logged","skipped","اكلت","كلت","سجل","سجلي","فوت"]);
var OTHER=[W(["(?:change|swap|replace|switch) (?:my |the |todays |this )*(?:breakfast|lunch|dinner|supper|snacks?|meals?|food|menu)","(?:another|different|new|other|something else for) (?:meal|breakfast|lunch|dinner|supper|snacks?|food|menu|option|idea)s?",
    "(?:bored|sick|tired) (?:of|with) (?:my |this |the |these |eating )*(?:meals?|food|breakfast|lunch|dinner|menu|plan|diet|same)","something (?:different|else|new)(?: to eat| for \\S+)?(?: today)?","(?:dont|do not) (?:like|want|feel like) (?:my |this |the |eating |having )*(?:breakfast|lunch|dinner|snacks?|meals?|meal plan|food)",
    "(?:meal|breakfast|lunch|dinner|snack|food) ideas?","what else (?:can|could|should) i (?:eat|have|make|cook)","what (?:can|could|should) i (?:make|cook)","what (?:can|could) i (?:eat|have) instead","surprise me"]),
  W(["(?:غير|غيري|بدل|بدلي|غيرلي|عايز اغير|عايزه اغير|عاوز اغير) (?:لي )?(?:الفطار|الغدا|العشا|السناك|الاكل|اكلي|الوجبه|فطاري|غدايا|عشايا|الوجبات|الفطور|الغداء|العشاء)","(?:زهقت|مليت|زهقان|زهقانه) (?:من )?\\S*(?: \\S+){0,2}(?:الاكل|الفطار|الغدا|العشا|الوجبات|اكل|النظام)","(?:حاجه|اكل|فطار|غدا|عشا|وجبه) (?:تانيه|تاني|مختلفه|مختلف|جديده|جديد)",
    "(?:مش عاجبني|مش عاجبني|مش عايز|مش عايزه|مش حابب|مش حابه) (?:الاكل|الفطار|الغدا|العشا|الوجبه|الوجبات|النظام)","(?:اقترح|اقترحي|اقتراح|افكار)(?: \\S+){0,2} ?(?:فطار|غدا|عشا|سناك|اكل|وجبه|وجبات)?"])];
var WISH=W(["i (?:want|wanna|need|fancy|crave|feel like|would like|would love|am craving)","id (?:like|love)","im craving","craving","feel like (?:having|eating)","can i (?:have|eat|get)","could i (?:have|eat)","let(?: ?s|s us) (?:have|eat)","give me","make (?:me|my)","make it","i(?:ll| will) have","(?:have|eat|having|eating) \\S+(?: \\S+)? (?:today|tonight|instead|for)","in the mood for","something with","meal with","(?:breakfast|lunch|dinner|snack) with",
  "عايز","عايزه","عاوز","عاوزه","نفسي","نفسي في","ممكن","ينفع","اعملي","اعمل لي","هاكل","هاتلي","خليها","خليه","خلي","اكل"]);
var HAVE=W(["i (?:only )?(?:have|got|have got)","ive got","i(?:ve)? only have","at home","in the fridge","in my fridge","in the house","whats? in my kitchen","what can i (?:make|cook|do) with","use up","using",
  "عندي","معايا","في التلاجه","في البيت","متوفر","اعمل ايه ب","اعمل ايه من"]);
var ALLERGY=/allerg|intoleran|coeliac|celiac|حساسي|سيلياك/,SWEET=W(["(?:something|some|anything) sweet","a sweet","dessert","sweet tooth","craving (?:sugar|sweets?|chocolate)","(?:حاجه|اي حاجه) حلوه","(?:نفسي في )?(?:حلو|الحلو|حلويات|شيكولاته)"]),
  NEG=/^(.*?)(?:^| )(without(?: any)?|with no|no|not|(?:i )?(?:dont|do not) (?:want|feel like|fancy)(?: to (?:eat|have))?(?: any)?|(?:i )?have no|من غير|بدون|مش عايزه?(?: اكل)?|مش عاوزه?(?: اكل)?|مش نفسي في) (.+)$/;
var CAN=W(["(?:can|could|may|should) i (?:have|eat|get)"]);
var SKIPPED=W(["i (?:just )?(?:skipped|missed) (?:my |the )?(?:breakfast|lunch|dinner|meal|snack)","(?:didnt|did not|havent) (?:eat|have|had|eaten) (?:my |any )?(?:breakfast|lunch|dinner)","(?:فوت|فاتني|نسيت) (?:الفطار|الغدا|العشا|وجبه|الوجبه)","(?:مفطرتش|متغدتش|متعشتش|ما فطرتش|ما اتغدتش|ما اتعشتش)"]);
var TOOMUCH=W(["(?:ate|eaten|had) (?:way |a bit |far |so )?too much","i overate","i over ate","i went over","(?:كلت|اكلت) (?:كتير|كتير اوي|زياده)"]);
var FLIP=W(["swap","switch","exchange","flip","بدل","بدلي","اعكس"]),QUICK=W(["(?:quick|fast|easy|simple) (?:to (?:make|cook|prepare|eat)|meals?|breakfast|lunch|dinner|snacks?|food|recipe)","something (?:quick|fast|easy|simple)","no cooking","without cooking","no time to cook","dont (?:want|feel like) (?:to )?cook(?:ing)?","(?:حاجه|اكله|وجبه) (?:سريعه|سهله|خفيفه)","من غير طبخ","مش عايز اطبخ","مش عايزه اطبخ","مفيش وقت"]);
var COUNT=/(?:^| )(?:i want|make it|give me|i eat|i have|only|just|split it into|i prefer|can i have|عايز|عايزه|خليهم|باكل|بس) (?:only |just |to eat |to have )?(two|three|four|five|six|[2-6]|وجبتين|تلات|اربع|خمس|ست)(?: meals?| وجبات)?(?: (?:a day|instead|only|per day|في اليوم|بس|بدل)| ?$)/;
/* Ready with no pan or oven, or a few minutes in one. */
var NOCOOK=/^(tuna_water|gebna_|cottage|greek_yog|skyr|labneh|halloumi|feta|laban|milk|soy_milk|egg_boiled|egg_scrambled|omelette|egg_fried|ful|lupini|baladi|pita|aish|bread|toast|bagel|tortilla|oats$|muesli|granola|bran_flakes|banana|apple|orange|mango|guava|strawberry|blueberries|dates|tomato$|cucumber|salad|salata|avocado|olive_oil|tahina|hummus|almonds|walnuts|peanut|pistachios|pumpkin_seeds|parmesan|turkey_breast|chickpea|black_beans|kidney_beans|whey|rice_cake|crackers|honey|cream_cheese)/;
var LOVE=W(["i (?:really )?(?:love|like|enjoy|prefer|adore)","my favou?rites? (?:food )?(?:is|are)","add \\S+(?: \\S+)? to my (?:favou?rites?|likes)(?: foods?)?","add \\S+(?: \\S+)? to (?:the )?foods i like",
  "بحب","احب","بعشق","باحب","اكلتي المفضله"]);
var HATE=W(["i (?:really )?(?:hate|dislike|cant stand|detest|never eat|dont eat|do not eat|dont like|do not like)","(?:no more|stop giving me|stop suggesting|never suggest|dont give me|dont suggest)","take \\S+(?: \\S+)? out of my (?:plan|meals)",
  "بكره","مبحبش","ما بحبش","مش بحب","مابحبش","مش باكل","مباكلش","ما باكلش","بلاش"]);
var OUT=W(["i (?:dont|do not) have(?: any)?","(?:im|i am|we are|were|ran|run) out of","there is no","theres no","no \\S+ (?:at home|left|in the house)","i cant find",
  "مش عندي","معنديش","ما عنديش","مفيش عندي","خلص عندي","خلصان","ملقتش","مش لاقي"]);
var MINE=W(["(?:foods?|things?|stuff|what) (?:that )?i (?:like|love|picked|chose|selected)","(?:my|with my|from my|use my) (?:favou?rites?|likes|preferences)(?: foods?)?","favou?rite foods?","اللي بحبه","اللي باحبه","اللي بحبها","المفضله","المفضل","اللي اخترته","اللي اخترتها"]);

function meals(f){var m="";MEALS.forEach(function(x){if(!m&&x[1].test(f))m=x[0];});return m;}
/* The foods in the words: kinds first, then a food by its name. */
function named(f){
  var groups=[],rest=" "+f+" ";
  GROUPS.forEach(function(g){if(g.w.test(rest)){groups.push(g);g.src.forEach(function(w){rest=rest.replace(new RegExp(" (?:"+w+")(?= )","g")," ");});}});
  /* "Tuna" is fish, and only tuna; "chicken" said with "shish" is still chicken. */
  if(groups.length>1)groups=groups.filter(function(g){return !(g.k==="fish"&&groups.some(function(x){return /tuna|shrimp|salmon/.test(x.k);})||g.k==="vegetarian"&&groups.length>1);});
  var foods=[];
  rest.replace(STOPW," ").split(/ (?:and|with|or|و|مع|او|&|,) | و(?=\S{3})/).forEach(function(x){x=x.replace(/\s+/g," ").trim();if(x.length<3)return;var y=namedFood(x,true);if(y&&foods.indexOf(y.id)<0)foods.push(y.id);});
  return {groups:groups,foods:foods};}
var STOPW=/(?:^| )(?:i|im|id|ive|want|wanna|like|love|hate|have|got|only|some|any|a|an|the|my|me|for|to|of|in|at|on|is|it|and then|today|tonight|now|please|can|could|eat|eating|having|make|cook|give|add|food|foods|meal|meals|plan|home|fridge|house|left|dont|do|not|really|enjoy|feel|instead|favou?rites?|out|ran|no|more|what|should|would|something|craving|breakfast|lunch|dinner|supper|snacks?|عايز|عايزه|عاوز|عاوزه|نفسي|في|النهارده|انهارده|دلوقتي|بحب|بكره|مبحبش|مش|عندي|معنديش|معايا|اكل|اكله|الاكل|اعمل|اعملي|ايه|ممكن|ينفع|البيت|التلاجه|الفطار|فطار|الغدا|غدا|العشا|عشا|سناك|علي|من|لي|انا|بس|خلص|بلاش|باكل|اللي)(?= )/g;
function mealAsk(text){
  var f=" "+fold(text).replace(/[?؟.!,،]/g," ").replace(/[’']/g,"").replace(/\s+/g," ").trim()+" ",q=f.trim();
  if(q.split(" ").length>16)return null;
  var x0=named(q);
  /* An allergy is never a wish for the food, however it is said. */
  if(ALLERGY.test(q)&&!/^(is|what|which|how|do|does|can|are|هل|ايه|ازاي)\b/.test(q))return x0.groups.length+x0.foods.length?{k:"allergy",groups:x0.groups,foods:x0.foods}:null;
  if(SWEET.test(q))return {k:"sweet",meal:"Snack"};
  /* "Without", "no", "don't want": what follows is not wanted, what comes before may be. */
  var ng=NEG.exec(q);
  if(ng&&!HATE.test(q)&&!OUT.test(q)){var no=named(ng[3]||""),yes=named(ng[1]||"");
    if(no.groups.length+no.foods.length){var nr={k:yes.groups.length+yes.foods.length?"with":"out",meal:meals(q),groups:yes.groups,foods:yes.foods,not:no};
      if(nr.k==="out"){nr.groups=no.groups;nr.foods=no.foods;nr.soft=1;}return nr;}}
  /* A meal missed, or too much of one: what the day asks for now. */
  if(SKIPPED.test(q))return {k:"skipped",meal:meals(q)};
  if(TOOMUCH.test(q)&&!/yesterday|last night|weekend|امبارح|مبارح/.test(q))return {k:"toomuch",meal:meals(q)};
  var two=MEALS.filter(function(x){return x[1].test(q);}).map(function(x){return x[0];}),cnt=COUNT.exec(q);
  if(two.length===2&&FLIP.test(q))return {k:"flip",a:two[0],b:two[1]};
  if(cnt){var cn={two:2,three:3,four:4,five:5,six:6,"وجبتين":2,"تلات":3,"اربع":4,"خمس":5,"ست":6}[cnt[1]||cnt[2]]||+(cnt[1]||cnt[2])||2;if(cn>=2&&cn<=6)return {k:"count",n:cn};}
  if(QUICK.test(q))return {k:"quick",meal:meals(q)};
  if(ATE.test(q)||ABOUT.test(q)&&!(HAVE.test(q)&&!CAN.test(q)))return null;
  var m=meals(q),x=named(q),any=x.groups.length+x.foods.length>0;
  if(MINE.test(q)&&/plan|meals?|menu|which|how many|وجبات|اكل|نظام|خطه/.test(q))return {k:/which|how many|are in|انهي|كام/.test(q)?"which":"mine",meal:m};
  if(any&&OUT.test(q))return {k:"out",meal:m,groups:x.groups,foods:x.foods};
  if(any&&HATE.test(q))return {k:"hate",meal:m,groups:x.groups,foods:x.foods};
  if(any&&LOVE.test(q)&&!/would|to (?:have|eat|know)|عايز/.test(q))return {k:"love",meal:m,groups:x.groups,foods:x.foods};
  if(any&&(HAVE.test(q)||WISH.test(q)))return {k:"with",meal:m,groups:x.groups,foods:x.foods,have:HAVE.test(q)&&!CAN.test(q)};
  if(!any&&(OTHER[0].test(q)||OTHER[1].test(q)))return {k:"other",meal:m};
  return null;}

/* ---- answered ------------------------------------------------------------------------------ */
function byId(id){return (S.myFoods||[]).concat(FOODDB||[]).filter(function(x){return x.id===id;})[0];}
function prefOf(){var pr=S.prefs||{};return {diet:pr.diet,avoid:pr.avoid||[],powder:!!pr.powder,style:pr.fstyle||"egy",likes:pr.likes||[],mine:S.myFoods||[]};}
/* The meal it is about: the one named, else the next one not eaten, else the last. fit: a food that has
   its own time of day (eggs for breakfast) goes there while it is still to come. */
function slotFor(name,kind){
  var d=today(),all=slotsOn(d),left=leftOn(d).filter(function(x){return (x.plan||[]).length;}),pick=null;
  if(name)pick=slotNamed(name,all);
  if(!pick&&kind)pick=left.filter(function(x){return slotKind(x.id,all)===kind;})[0];
  return pick||left[0]||all[all.length-1];}
/* "Dinner" on a day whose meals are numbered: its last main meal; lunch the first, and so on. */
function slotNamed(name,all){
  var x=all.filter(function(s){return s.id===name;})[0];if(x)return x;
  var l=all.filter(function(s){return slotKind(s.id,all)===(name==="Breakfast"||name==="Snack"?name:"Main");});return (name==="Dinner"?l[l.length-1]:l[0])||null;}
function targetOf(sl,all){
  var pl=planFor(sl.id,today());
  if(pl.length){var s=sumNutrition(pl);return {kcal:s.kcal,p:s.p,c:s.c,f:s.f};}
  var g=S.goals||{},w=all.map(function(x){var k=slotKind(x.id,all);return k==="Snack"?.5:k==="Breakfast"?.9:1.2;}),i=all.indexOf(sl),u=w.reduce(function(a,b){return a+b;},0),sh=(w[i]||1)/u;
  return {kcal:num(g.kcal)*sh,p:num(g.p)*sh,c:num(g.c)*sh,f:num(g.f)*sh};}
/* Whole meals for one slot of today. must: foods they have to hold. */
function ideasFor(id,must,n,not){
  var d=today(),all=slotsOn(d),sl=all.filter(function(x){return x.id===id;})[0];if(!sl)return [];
  var tg=targetOf(sl,all);if(!(tg.kcal>0))return [];
  var day={};all.forEach(function(x){if(x.id!==id)planFor(x.id,d).forEach(function(i){if(i.fid)day[i.fid]=1;});});
  var pr=prefOf();if(not)pr=Object.assign({},pr,{avoid:pr.avoid.concat(tokens(not)),likes:pr.likes});
  return mealOptions(slotKind(id,all),tg,pr,{must:must||[],now:planFor(id,d).map(function(x){return x.fid;}),day:day,n:n||3});}
function pack(items){return items.map(function(x){return x.fid+":"+x.grams;}).join(",");}
function namesOf(items){return items.map(function(x){return foodName(x);});}
function optsOf(l){return l.map(function(x){var s=sumNutrition(x.items);
  return {v:pack(x.items),l:namesOf(x.items).join(" + "),sub:fill(t("{k} kcal · {p} g protein · {c} g carbs · {f} g fat"),{k:fmtN(Math.round(s.kcal)),p:Math.round(s.p),c:Math.round(s.c),f:Math.round(s.f)})};});}
function pickOf(lead,sl,l){return {s:"pick",what:"meal",lead:lead,opts:optsOf(l),act:"meal.set",p:{meal:sl.id},slot:"items",none:false};}
function sayOf(lead,acts){return {s:"say",lead:lead,acts:acts||[]};}
var OPENFOOD=function(){return [{l:t("Open Food"),a:{"data-tab":"food"}}];};
/* The foods a kind or a name stands for that this person may eat, the ones they like first. */
function idsOf(g,pr0){var pr=pr0||prefOf(),lk=pr.likes;return g.ids.filter(function(id){var f=byId(id);return f&&allowed(f,pr);}).sort(function(a,b){return (lk.indexOf(b)>=0?1:0)-(lk.indexOf(a)>=0?1:0);});}
function kindOfFood(id){var f=byId(id);return f?/Fruits|Sweets/.test(f.cat)?"Snack":/^(oats|ful|omelette|shakshuka|egg_|gebna|labneh|halloumi)/.test(id)?"Breakfast":"":"";}
function hasNumbers(){return num((S.goals||{}).kcal)>0||slotsOn(today()).some(function(x){return (x.plan||[]).length;});}
function mealAnswer(r){
  var pr=prefOf(),liked=pr.likes.length;
  if(/^(with|other|mine|quick|sweet)$/.test(r.k)&&!hasNumbers())return sayOf(t("There's no meal plan or calorie target to build from yet. The assessment makes both."),[{l:t("Take the assessment"),a:{"data-setup":"1"}}]);
  if(r.k==="sweet"){
    var ss=slotFor("Snack",""),sw=(pr.likes.concat(["dates","greek_yog","mango","banana","strawberry"])).filter(function(id,i,a){var f=byId(id);return a.indexOf(id)===i&&f&&(f.cat==="Fruits"||f.cat==="Sweets"||/yog|dates/.test(id))&&allowed(f,pr);}).slice(0,4),so=[];
    sw.forEach(function(id){so=so.concat(ideasFor(ss.id,[id],1));});
    return so.length?pickOf(fill(t("Something sweet that fits {m}, for about the calories in your plan. Tap one to have it today:"),{m:mealName(ss.id)}),ss,so.slice(0,3)):sayOf(t("Fruit with yogurt, or a few dates, is the sweet that fits most days."),OPENFOOD());}
  if(r.k==="which"){
    var have=[],no=[],pl={};slotsOn(today()).forEach(function(s){(s.plan||[]).forEach(function(i){pl[i.fid]=1;});});
    pr.likes.forEach(function(id){var f=byId(id);if(f)(pl[id]?have:no).push(foodName(f));});
    if(!liked)return sayOf(t("You haven't picked any foods you like yet. Tell me, like “I love shrimp”, and I'll plan with them."));
    return sayOf((have.length?fill(t("In today's plan: {a}."),{a:have.join(", ")}):t("None of them is in today's plan."))+(no.length?" "+fill(t("Not today: {b}. Ask for any of them and I'll build a meal around it."),{b:no.slice(0,12).join(", ")}):""),OPENFOOD());}
  var groups=r.groups||[],foods=(r.foods||[]).filter(function(id){return byId(id);}),said=groups.map(function(g){return g.k;}).concat(foods);
  if(r.k==="count")return sayOf(fill(t("Yes. The same calories and protein in {n} meals a day, built from what you like. You'll see the whole plan first; nothing changes until you use it."),{n:r.n}),[{l:fill(t("Show me {n} meals a day"),{n:r.n}),a:{"data-pgen":"m"+r.n}}]);
  if(r.k==="flip"){var al=slotsOn(today()),sa=slotNamed(r.a,al),sb=slotNamed(r.b,al);r=Object.assign({},r,{a:sa?sa.id:r.a,b:sb?sb.id:r.b});var fa=planFor(r.a,today()),fb=planFor(r.b,today());
    if(!fa.length||!fb.length)return sayOf(t("One of those meals has nothing planned today, so there is nothing to swap."),OPENFOOD());
    return {s:"confirm",act:"meal.flip",p:{a:r.a,b:r.b},lead:"",run:true,done:fill(t("{a} and {b} have changed places today. The day's calories stay the same."),{a:mealName(r.a),b:mealName(r.b)}),undone:t("Undone. Both meals are as they were.")};}
  if(r.k==="skipped"||r.k==="toomuch"){
    var g=S.goals||{},e=eatenToday(today()),kl=Math.round(num(g.kcal)-e.kcal),ord=leftOn(today()),at=ord.map(function(x){return x.id;}).indexOf(r.meal),nx=ord.filter(function(x,i){return (x.plan||[]).length&&i>at;})[0],kn=nx?Math.round(sumNutrition(nx.plan).kcal):0;
    if(r.k==="skipped")return sayOf(t("That's all right, one meal changes little. Have it now if you're hungry, or carry on.")+(nx?" "+fill(t("Next is {m}, about {k} kcal: no need to squeeze both into one."),{m:mealName(nx.id),k:fmtN(kn)}):""),OPENFOOD());
    return sayOf(t("It happens, and one meal won't undo your work. Don't skip the next one to make up for it.")+(kl>0&&e.kcal>0?" "+fill(t("By what you've logged, {k} kcal are left today."),{k:fmtN(kl)}):" "+t("Eat normally from here; the week matters more than one meal."))+(nx&&e.kcal>0&&kl>0&&kn>kl+100?" "+fill(t("{m} is planned at {k} kcal, so a lighter one fits better: ask me for one."),{m:mealName(nx.id),k:fmtN(kn)}):""),OPENFOOD());}
  if(r.k==="quick"){
    var qs=slotFor(r.meal,""),ql=ideasFor(qs.id,[],40).filter(function(x){return x.items.every(function(i){return NOCOOK.test(i.fid);});}).slice(0,3);
    return ql.length?pickOf(fill(t("{m} with little or no cooking, for about the calories in your plan. Tap one to have it today:"),{m:mealName(qs.id)}),qs,ql):sayOf(t("I have nothing quick that fits that meal. Tuna, eggs, yogurt or areesh with bread and salad are the fastest: tell me what you have."));}
  if(r.k==="love"){
    /* Loving a food left out by its own name puts it back; one of a kind left out (an allergy, a diet) does not. */
    var lv0=leaves(groups,foods),mineToo=lv0.ids.map(function(id){return "x:"+id;}).concat(lv0.keys.filter(function(k){return k.slice(0,2)==="k:";}));pr=Object.assign({},pr,{avoid:pr.avoid.filter(function(x){return mineToo.indexOf(x)<0;})});
    var add=[];groups.forEach(function(g){add=add.concat(idsOf(g,pr).slice(0,g.k==="fish"||g.k==="meat"||g.k==="chicken"||g.k==="eggs"?3:2));});add=add.concat(foods.filter(function(id){return likeable(byId(id))&&allowed(byId(id),pr);}));
    add=add.filter(function(id,i){return add.indexOf(id)===i&&pr.likes.indexOf(id)<0;});
    if(!add.length)return sayOf(foods.length&&!foods.some(function(id){return allowed(byId(id),pr);})?t("That doesn't fit what you've told me you leave out, so I won't plan with it."):t("I have that one already. It comes first when I plan your meals."));
    var nm=add.map(function(id){return foodName(byId(id));}).join(", ");
    return {s:"confirm",act:"food.like",p:{ids:add,back:mineToo},lead:"",run:true,done:fill(t("Noted: you like {f}. It comes first when I plan or change a meal."),{f:nm}),undone:t("Undone. Your favourite foods are as they were.")};}
  if(r.k==="hate"||r.k==="allergy"){
    var lv=leaves(groups,foods),n2=(groups.map(function(g){return t(GNAME[g.k]);}).concat(foods.map(function(id){return foodName(byId(id));}))).join(", "),al2=r.k==="allergy";
    if(!lv.keys.length&&!lv.ids.length)return null;
    if(tokens(lv).every(function(x){return pr.avoid.indexOf(x)>=0;}))return sayOf(fill(t(al2?"{f} is already left out of your meals. Recipes and packets differ, so check the label too.":"{f} is already left out of your meals."),{f:n2}));
    return {s:"confirm",act:"food.leave",p:lv,lead:fill(t(al2?"An allergy to {f}: leave it out of every meal I plan?":"Leave {f} out of your meals from now on?"),{f:n2}),item:n2,
      detail:t(al2?"I go by how a dish is usually made. Recipes and packets differ, so check the label, and follow your doctor for a serious allergy.":"I'll stop offering it, and swap it where your plan has it."),
      cta:t("Leave it out"),done:fill(t("{f}: left out. I won't plan with it. You can change it in Settings, Nutrition."),{f:n2}),undone:t("Undone. It can be in your meals again.")};}
  if(r.k==="out"){
    /* Out of it: the meal that has it today, without it. */
    var lo=leaves(groups,foods),bad=Object.assign({},pr,{avoid:tokens(lo),diet:"any",powder:true}),gone=function(id){var f=byId(id);return !!f&&!allowed(f,bad);};
    var hit=slotsOn(today()).filter(function(s){return (s.plan||[]).some(function(i){return gone(i.fid);})&&(!r.meal||s.id===r.meal);})[0];
    if(!hit)return sayOf(t("It isn't in today's plan, so nothing has to change."),OPENFOOD());
    var alt=ideasFor(hit.id,[],3,lo);
    return alt.length?pickOf(fill(t("No problem. {m} without it, for about the same calories. Tap one to have it today:"),{m:mealName(hit.id)}),hit,alt):sayOf(t("I couldn't build a meal without it that fits. Open Food and tap it to swap it."),OPENFOOD());}
  if(r.k==="with"){
    /* Each kind as its everyday food; one kind alone is offered several ways. */
    var mn=r.not?leaves(r.not.groups,r.not.foods):null,may=groups.map(function(g){return idsOf(g);});
    if(groups.length&&may.some(function(l){return !l.length;})||foods.some(function(id){return !allowed(byId(id),pr);}))return sayOf(t("That doesn't fit what you've told me you leave out, so I won't plan with it. Change it in Settings, Nutrition, if it's no longer true."));
    var first=may.map(function(l){return l[0];}).concat(foods);
    if(first.length===1&&first[0]==="burger_bun"&&allowed(byId("mince_cooked"),pr))first.push("mince_cooked");
    var sl=slotFor(r.meal,r.meal?"":first.map(kindOfFood).filter(Boolean)[0]||"Main"),l=[];
    if(may.length===1&&!foods.length&&may[0].length>1)may[0].slice(0,3).forEach(function(id){l=l.concat(ideasFor(sl.id,[id],1,mn));});
    else l=ideasFor(sl.id,first.slice(0,4),3,mn);
    if(!l.length&&first.length>1)l=ideasFor(sl.id,first.slice(0,1),3,mn);
    if(!l.length)return sayOf(fill(t("I couldn't fit that into {m} at your numbers. Open the meal and add it, and I'll count it."),{m:mealName(sl.id)}),OPENFOOD());
    return pickOf(fill(t(r.have?"With what you have, {m} could be one of these, for about the calories in your plan. Tap one to have it today:":"Yes. {m} with it, for about the calories in your plan. Tap one to have it today:"),{m:mealName(sl.id)}),sl,l);}
  /* Another meal, or the plan from what they like. */
  var s2=slotFor(r.meal,""),l2=ideasFor(s2.id,[],3);
  if(!l2.length)return sayOf(t("There's no meal plan or calorie target to build from yet. The assessment makes both."),[{l:t("Take the assessment"),a:{"data-setup":"1"}}]);
  var some=l2.some(function(x){return x.liked;}),a=pickOf(fill(t(some?"{m}, another way, starting with foods you like. About the same calories. Tap one to have it today:":"{m}, another way. About the same calories. Tap one to have it today:"),{m:mealName(s2.id)}),s2,l2);
  if(r.k==="mine")a.acts=[{l:t("Rebuild the whole plan"),a:{"data-pgen":"1"}}];
  return a;}
var GNAME={fish:"Fish",meat:"Red meat",chicken:"Chicken",eggs:"Eggs",pasta:"Pasta",rice:"Rice",potato:"Potato",bread:"Bread",tuna:"Tuna",shrimp:"Shrimp",salmon:"Salmon",beans:"Ful",lentils:"Lentils",dairy:"Dairy",nuts:"Tree nuts",peanuts:"Peanuts",gluten:"Gluten",sesame:"Sesame",soy:"Soy",cheese:"Cheese",yogurt:"Yogurt",oats:"Oats",tomato:"Tomato",burger:"Burger",vegetarian:"Meat"};
/* A meal chosen: today's, done at once, with Undo. */
function mealChosen(p){
  var nm=String(p.items||"").split(",").map(function(x){var f=byId(x.split(":")[0]);return f?foodName(f):"";}).filter(Boolean).join(" + "),m=mealName(p.meal);
  return {s:"confirm",act:"meal.set",p:{meal:p.meal,items:p.items},lead:"",run:true,done:fill(t("{m} today: {b}. Your plan for other days stays as it is."),{m:m,b:nm}),undone:fill(t("Undone. {m} is as it was."),{m:m})};}

export {ideasFor, mealAnswer, mealAsk, mealChosen, pack};
