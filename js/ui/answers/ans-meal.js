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
import {allowed, eatenAs, FAMILY, likeable, slotKind} from "../../engine/mealplan.js";
import {mealOptions} from "../../engine/mealwith.js";
import {moreMeals} from "../../engine/mealmore.js";
import {eatenToday, who} from "../../engine/formulas.js";
import {isPreg, kidneys} from "../../data/goals.js";
import {offerTo} from "../../engine/conditions.js";
import {addDays, isoWeekday, wdName} from "../../engine/schedule.js";
import {isWeek, plansOf, leftOn, mealName, planFor, slotsOn} from "../../engine/meals.js";
import {FOODDB, foodName, sumNutrition} from "../../engine/nutrition.js";
import {t} from "../../i18n/dict.js";
import {S} from "../../state.js";
import {fmtN, num, today} from "../../util.js";
import {refitLabel, refitToday} from "../refitday.js";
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
  ["mango",["mangos?","mangoes","manga","مانجا","مانجه","مانجو","المانجا","المانجو"],["mango"]],
  ["banana",["bananas?","موز","الموز"],["banana"]],["apple",["apples?","تفاح","التفاح"],["apple"]],["orange",["oranges?","برتقال","البرتقال"],["orange"]],
  ["dates",["dates","بلح","البلح","تمر","التمر"],["dates"]],["strawberry",["strawberr(?:y|ies)","فراوله","الفراوله"],["strawberry"]],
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
var ALP="(?:و|ف|ب)?(?:ل|ال|بال|لل)?";
var MEALS=[["Breakfast",W(["breakfast","brekkie",ALP+"(?:فطار|فطور|فطاري|فطورى|فطوري)","(?:ا|ه|ن)?فطر"])],["Lunch",W(["lunch",ALP+"(?:غدا|غداء|غدايا)","(?:ا|ه|ن)تغد[اي]"])],["Dinner",W(["dinner","supper","tonight",ALP+"(?:عشا|عشاء|عشايا)","(?:ا|ه|ن)تعش[اي]","بالليل"])],["Snack",W(["snacks?",ALP+"سناك"])]];
/* ---- what is not a menu's to answer (4.85; the models that tried to break it, 28 Dec) ----------------
   A symptom, a condition, a doctor or a medicine; food that may have gone off; eating or not eating to
   punish or to shrink; a habit told; training: these go to the answers written for them. */
var BODY=W(["gout","reflux","ibs","ulcer","kidneys?","my liver","fatty liver","liver (?:disease|problem)s?","diabet\\S*","insulin","(?:blood )?sugar (?:is|level|drops?|low|high)","pregnan\\S*","breast ?feed\\S*","cholesterol","(?:blood )?pressure","doctors?","dr","hospital","medicines?","medications?","pills?","tablets?","pains?","aches?","\\S*ache","cramps?","nausea\\S*","(?:feel|feeling|felt|am|im|got|makes? me|made me) sick","dizzy","faint","shaky","shaking","trembling","sweaty","poison\\S*","diarr\\S*","constipat\\S*","bloat\\S*","heartburn","surgery","operation","ramadan","fasting","suhoor","iftar",
  "نقرس","النقرس","ارتجاع","قولون","القولون","قرحه","كلي","الكلي","كليتي","سكري","السكري","السكر عندي","عندي السكر","عندي سكر","ضغط","الضغط","حامل","برضع","دكتور","الدكتور","دكتوري","مستشفي","دوا","الدوا","علاج","وجع","بيوجع\\S*","بتوجع\\S*","مغص","دوخه","دايخ","دايخه","بترعش","برتعش","تسمم","اسهال","امساك","ترجيع","صيام","صايم","صايمه","رمضان","سحور","السحور"]),
  SPOIL=W(["expired?","went bad","gone bad","gone off","left out","overnight","smells?","rotten","mou?ld\\S*","safe to eat","منتهي","منتهيه","بايت","بايته","ريحته\\S*","ريحتها","فاسد","فاسده","معفن"]),
  HURTS=W(["punish\\S*","on purpose","proud","starv\\S*","guilt\\S*","ashamed","disgust\\S*","vomit\\S*","thr[eo]w up","purg\\S*","bing\\S*","stop eating","hate myself","for (?:a|an|two|three|four|\\d+) (?:days?|weeks?)","(?:lose|drop) (?:weight|fat)","بعاقب","اعاقب","قاصد","قاصده","عن قصد","فخور","فخوره","ذنب","بالذنب","استفرغ","رجعت","ايام","اسبوع","اجوع","بجوع"]),
  SHAKES=W(["shaky","shaking","trembling","dizzy","faint","sweaty","بترعش","برتعش","دايخ","دايخه","دوخه"]),
  COND=W(["gout","reflux","ibs","ulcer","kidney (?:problems?|disease|stones?|issues?)","kidneys","fatty liver","liver (?:disease|problem)s?","(?:my )?doctor (?:told|said|says|forbade|banned|stopped)(?: \\S+)*","نقرس","النقرس","ارتجاع","قولون","القولون","قرحه","عندي كلي","الكلي","كليتي","(?:ال)?دكتور (?:منعني|قالي|مانعني)","منعني"]),
  HABIT=W(["every ?day","every (?:morning|night|meal|week)","always","usually","daily","fish tank","is (?:that|it|this) (?:boring|normal|ok|enough|too much)","كل يوم","دايما","دائما","عاده"]),
  TRAIN=W(["squats?","bench","deadlifts?","chest","for (?:my )?back","my back","legs?","shoulders?","arms?","abs","glutes?","biceps?","triceps?","cardio","workouts?","work out","training","train","exercises?","gym","sets?","reps?","للصدر","صدر","للضهر","ضهر","للرجل","رجل","كتف","دراع","بطن","السكوات","سكوات","تمرين","التمرين","للتمرين","تمريني","الجيم","جيم","عضل"]),
  REACT=W(["rash","hives","itch\\S*","break out","reaction","swell\\S*","هرش","حكه","بتهرش","طفح","بيهيجني"]),
  CANT=W(["(?:i )?(?:cant|cannot|can not|am not allowed to|im not allowed to) (?:eat|have|digest)","(?:مقدرش|ما ?اقدرش|مش هقدر|لا استطيع) اكل","ما ?بقدرش اكل","مش قادره? اكل","ممنوع (?:من|عليا)"]);
var SMALLTYPO=[[/\b(?:chiken|chikn|chickn|cheken|chikin)\b/g,"chicken"],[/\b(?:choclate|chocolat|choclat)\b/g,"chocolate"],[/\b(?:brakfast|breakfst|brekfast|breackfast)\b/g,"breakfast"],[/\b(?:diner|dinnr)\b/g,"dinner"],[/\b(?:luch|lunsh)\b/g,"lunch"],[/\b(?:egs|eggz)\b/g,"eggs"],[/\b(?:tomatos|tomatoe)\b/g,"tomatoes"],[/\b(?:potatos)\b/g,"potatoes"]];
/* The day asked about: today, or one to come. "" for a day that has gone. */
var WD={sunday:0,monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6,"الاحد":0,"الحد":0,"الاتنين":1,"الاثنين":1,"التلات":2,"الثلاثاء":2,"الاربع":3,"الاربعاء":3,"الخميس":4,"الجمعه":5,"السبت":6};
function dayIn(q){
  if(/(^| )(yesterday|last (?:night|week)|امبارح|مبارح)( |$)/.test(q))return "";
  if(/(^| )(tomorrow|tomorrows|tmrw|بكره|بكرا|لبكره|غدا القادم)( |$)/.test(q))return addDays(today(),1);
  var m=/(?:^| )(?:on |next |this |يوم )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|الاحد|الحد|الاتنين|الاثنين|التلات|الثلاثاء|الاربع|الاربعاء|الخميس|الجمعه|السبت)(?= |$)/.exec(q);
  if(m)for(var i=1;i<=7;i++){var d=addDays(today(),i),x=new Date(d+"T12:00");if(x.getDay()===WD[m[1]])return d;}
  return today();}
/* Asking about a food, its numbers or its health: never read as asking for a meal of it. */
var ABOUT=W(["how (?:much|many)","calories?","kcal","macros?","protein in","healthy","unhealthy","good for","bad for","is it (?:ok|bad|good)","why","what is","whats","allerg(?:y|ic)","recipe","cook(?:ed)? it","raw","train(?:ing)?","work ?outs?","gym","lift(?:ing)?","exercises?","sore","lose","gain","اتمرن","تمرين","التمرين","تمريني","الجيم","مكسر","سعرات?","سعره","بروتين","كام","مفيد","مضر","ليه","حساسيه","عندي حساسيه","وصفه"]);
/* Already eaten: a log, not a wish. */
var ATE=W(["i (?:just )?(?:ate|had)","ive (?:just )?(?:eaten|had)","i have (?:just )?(?:eaten|had)","log","logged","skipped","اكلت","كلت","سجل","سجلي","فوت"]);
var OTHER=[W(["(?:change|swap|replace|switch) (?:my |the |todays |this )*(?:breakfast|lunch|dinner|supper|snacks?|meals?|food|menu)","(?:another|different|new|other|something else for) (?:meal|breakfast|lunch|dinner|supper|snacks?|food|menu|option|idea)s?",
    "(?:bored|sick|tired) (?:of|with) (?:my |this |the |these |eating )*(?:meals?|food|breakfast|lunch|dinner|menu|plan|diet|same)","something (?:different|else|new) (?:to eat|to cook|for (?:breakfast|lunch|dinner|a snack))","something (?:different|else)(?: today| tonight| instead)?(?=$)","(?:dont|do not) (?:like|want|feel like) (?:my |this |the |eating |having )*(?:breakfast|lunch|dinner|snacks?|meals?|meal plan|food)",
    "(?:meal|breakfast|lunch|dinner|snack|food) ideas?","what else (?:can|could|should) i (?:eat|have|make|cook)","what (?:can|could|should) i (?:make|cook)","what (?:can|could) i (?:eat|have) instead","surprise me"]),
  W(["(?:غير|غيري|بدل|بدلي|غيرلي|عايز اغير|عايزه اغير|عاوز اغير) (?:لي )?(?:الفطار|الغدا|العشا|السناك|الاكل|اكلي|الوجبه|فطاري|غدايا|عشايا|الوجبات|الفطور|الغداء|العشاء)","(?:زهقت|مليت|زهقان|زهقانه) (?:من )?\\S*(?: \\S+){0,2}(?:الاكل|الفطار|الغدا|العشا|الوجبات|اكل|النظام)","(?:حاجه|اكل|فطار|غدا|عشا|وجبه) (?:تانيه|تاني|مختلفه|مختلف|جديده|جديد)",
    "(?:مش عاجبني|مش عاجبني|مش عايز|مش عايزه|مش حابب|مش حابه) (?:الاكل|الفطار|الغدا|العشا|الوجبه|الوجبات|النظام)","(?:اقترح|اقترحي|اقتراح|افكار)(?: \\S+){0,2} ?(?:فطار|غدا|عشا|سناك|اكل|وجبه|وجبات)?"])];
var WISH=W(["i (?:want|wanna|need|fancy|crave|feel like|would like|would love|am craving)","id (?:like|love)","im craving","craving","feel like (?:having|eating)","can i (?:have|eat|get)","could i (?:have|eat)","let(?: ?s|s us) (?:have|eat)","give me","make (?:me|my)","make it","i(?:ll| will) have","(?:have|eat|having|eating) \\S+(?: \\S+)? (?:today|tonight|instead|for)","in the mood for","something with","meal with","(?:breakfast|lunch|dinner|snack) with",
  "عايز","عايزه","عاوز","عاوزه","نفسي","نفسي في","ممكن","ينفع","اعملي","اعمل لي","هاكل","هاتلي","خليها","خليه","خلي","اكل"]);
var HAVE=W(["i (?:only )?(?:have|got|have got)","ive got","i(?:ve)? only have","at home","in the fridge","in my fridge","in the house","whats? in my kitchen","what can i (?:make|cook|do) with","use up","using",
  "عندي","معايا","في التلاجه","في البيت","متوفر","اعمل ايه ب","اعمل ايه من"]);
var ALLERGY=/allerg|intoleran|coeliac|celiac|حساسي|سيلياك/,SWEET=W(["(?:something|some|anything) sweet","a sweet","dessert","sweet tooth","craving (?:sugar|sweets?|chocolate)","(?:حاجه|اي حاجه) حلوه","(?:نفسي في )?(?:حلو|الحلو|حلويات|شيكولاته)"]),
  NEG=/^(.*?)(?:^| )(without(?: any)?|with no|no|not|(?:i )?(?:dont|do not) (?:want|feel like|fancy)(?: to (?:eat|have))?(?: any)?|(?:i )?have no|من غير|بدون|مش عايزه?(?: اكل)?|مش عاوزه?(?: اكل)?|مش نفسي في|something other than|anything but|other than|حاجه غير|اي حاجه غير) (.+)$/;
var CAN=W(["(?:can|could|may|should) i (?:have|eat|get)"]);
var SKIPPED=W(["i (?:just )?(?:skipped|missed) (?:my |the )?(?:breakfast|lunch|dinner|meal|snack)","(?:didnt|did not|havent) (?:eat|have|had|eaten) (?:my |any )?(?:breakfast|lunch|dinner)","(?:فوت|فاتني|نسيت) (?:الفطار|الغدا|العشا|وجبه|الوجبه)","(?:مفطرتش|متغدتش|متعشتش|ما فطرتش|ما اتغدتش|ما اتعشتش)"]);
var TOOMUCH=W(["(?:ate|eaten|had) (?:way |a bit |far |so )?too much","i overate","i over ate","i(?: have|ve)? (?:went|gone|go) (?:way |a bit |far )?over","i(?: have|ve)? (?:exceeded|passed|blew|broke) (?:my )?(?:the )?(?:calories|calorie|macros|carbs|fat|target|goal|limit|lunch|breakfast|dinner|plan)","(?:my |the )?(?:lunch|breakfast|dinner|meal|calories|macros) (?:was|were|is|are|went) (?:too much|too big|over)","(?:عديت|تخطيت|تجاوزت|زودت) (?:ال)?(?:سعرات|سعرات|كالوريز|ماكروز|هدف|حد|اكل)","(?:كلت|اكلت) (?:كتير|كتير اوي|زياده)"]);
var FLIP=W(["swap","switch","exchange","flip","بدل","بدلي","اعكس"]),QUICK=W(["(?:quick|fast|easy|simple) (?:to (?:make|cook|prepare|eat)|meals?|breakfast|lunch|dinner|snacks?|food|recipe)","something (?:quick|fast|easy|simple)","no cooking","without cooking","no time to cook","dont (?:want|feel like) (?:to )?cook(?:ing)?","(?:حاجه|اكله|وجبه) (?:سريعه|سهله|خفيفه)","من غير طبخ","مش عايز اطبخ","مش عايزه اطبخ","مفيش وقت اطبخ"]);
/* The whole week: different meals from day to day, or one day for all of them. */
var SAMEDAY=/same (?:meals?|food|thing|breakfast|lunch|dinner)s? (?:every ?day|each day|all week|daily)|نفس (?:الاكل|الوجبات|الوجبه|اكل) كل يوم/,
  WEEKLY=/(?:different|new|other|varied|change (?:my |the )?)(?: ?(?:meals?|food|menu|plan))* (?:every ?day|each day|for each day|on different days|through(?:out)? the week|during the week|daily)|(?:more )?variety|vary my|(?:bored|tired|sick) of (?:eating )?(?:the )?same|same (?:meals?|food|thing) (?:every ?day|each day|all week|daily)|(?:اكل|وجبات|الوجبات) مختلفه?|مختلف كل يوم|تنويع|انوع|نوعلي|نوع لي|زهقت من نفس|نفس (?:الاكل|الوجبات|الوجبه|اكل) كل يوم/;
var COUNT=/(?:^| )(two|three|four|five|six|[2-6]|تلات|اربع|خمس|ست) (?:meals?|وجبات)(?: |$)|(?:^| )(وجبتين)(?: |$)/,MEALSWANT=W(["i want","make it","give me","i(?:d| would)? prefer","split","instead","can i (?:have|eat)","only","just","a day","per day","عايز","عايزه","عاوز","عاوزه","خليهم","خليها","بس","بدل","في اليوم"]);
/* Ready with no pan or oven, or a few minutes in one. */
var NOCOOK=/^(tuna_water|gebna_|cottage|greek_yog|skyr|labneh|halloumi|feta|laban|milk|soy_milk|egg_boiled|egg_scrambled|omelette|egg_fried|ful|lupini|baladi|pita|aish|bread|toast|bagel|tortilla|oats$|muesli|granola|bran_flakes|banana|apple|orange|mango|guava|strawberry|blueberries|dates|tomato$|cucumber|salad|salata|avocado|olive_oil|tahina|hummus|almonds|walnuts|peanut|pistachios|pumpkin_seeds|parmesan|turkey_breast|chickpea|black_beans|kidney_beans|whey|rice_cake|crackers|honey|cream_cheese)/;
var LOVE=W(["i (?:really )?(?:love|like|enjoy|prefer|adore)","my favou?rites? (?:food )?(?:is|are)","add \\S+(?: \\S+)? to my (?:favou?rites?|likes)(?: foods?)?","add \\S+(?: \\S+)? to (?:the )?foods i like",
  "بحب","احب","بعشق","باحب","اكلتي المفضله"]);
var HATE=W(["i (?:really )?(?:hate|dislike|cant stand|detest|never eat|dont eat|do not eat|dont like|do not like)","(?:no more|stop giving me|stop suggesting|never suggest|dont give me|dont suggest)","take \\S+(?: \\S+)? out of my (?:plan|meals)",
  "(?:انا )?بكره(?= \\S+$)","مبحبش","ما بحبش","مش بحب","مابحبش","مش باكل","مباكلش","ما باكلش","بلاش"]);
var OUT=W(["i (?:dont|do not) have(?: any)?","(?:im|i am|we are|were|ran|run) out of","there is no","theres no","no \\S+ (?:at home|left|in the house)","i cant find",
  "مش عندي","معنديش","ما عنديش","مفيش عندي","خلص عندي","خلصان","ملقتش","مش لاقي"]);
var MINE=W(["(?:foods?|things?|stuff|what) (?:that )?i (?:like|love|picked|chose|selected)","(?:my|with my|from my|use my) (?:favou?rites?|likes|preferences)(?: foods?)?","favou?rite foods?","اللي بحبه","اللي باحبه","اللي بحبها","المفضله","المفضل","اللي اخترته","اللي اخترتها"]);

function meals(f){var m="";MEALS.forEach(function(x){if(!m&&x[1].test(f))m=x[0];});return m;}
/* The foods in the words: kinds first, then a food by its name. */
function named(f){
  var groups=[],rest=" "+f+" ";
  var comp=/ (?:rice|peanut|egg|cheese|tomato|potato|fish|chicken|banana|apple|orange|oat|sweet|white|tuna|milk|date) (?:cakes?|pudding|milk|oil|powder|sandwich(?:es)?|soup|butter|salad|juice|curry|sauce|whites?|yolks?|fingers|nuggets|potatoe?s?|cheese|rolls?|pie|cookies?)(?= )/.exec(rest),cf=comp&&!/sweet potato|white cheese/.test(comp[0])?namedFood(comp[0].trim(),true):null;
  if(cf)rest=rest.replace(comp[0]," ");
  GROUPS.forEach(function(g){if(g.w.test(rest)){groups.push(g);g.src.forEach(function(w){rest=rest.replace(new RegExp(" (?:"+w+")(?= )","g")," ");});}});
  /* "Tuna" is fish, and only tuna; "chicken" said with "shish" is still chicken. */
  if(groups.length>1)groups=groups.filter(function(g){return !(g.k==="fish"&&groups.some(function(x){return /tuna|shrimp|salmon/.test(x.k);})||g.k==="vegetarian"&&groups.length>1);});
  var foods=cf?[cf.id]:[];
  rest.replace(STOPW," ").split(/ (?:and|with|or|و|مع|او|&|,) | و(?=\S{3})/).forEach(function(x){x=x.replace(/\s+/g," ").trim();if(x.length<3)return;var y=namedFood(x,true);if(y&&foods.indexOf(y.id)<0)foods.push(y.id);});
  return {groups:groups,foods:foods};}
var STOPW=/(?:^| )(?:i|cant|cannot|allergic|im|id|ive|want|wanna|like|love|hate|have|got|only|some|any|a|an|the|my|me|for|to|of|in|at|on|is|it|and then|today|tonight|now|please|can|could|eat|eating|having|make|cook|give|add|food|foods|meal|meals|plan|home|fridge|house|left|dont|do|not|really|enjoy|feel|instead|favou?rites?|out|ran|no|more|what|should|would|something|craving|breakfast|lunch|dinner|supper|snacks?|عايز|عايزه|عاوز|عاوزه|نفسي|في|النهارده|انهارده|دلوقتي|بحب|بكره|مبحبش|مش|عندي|معنديش|معايا|اكل|اكله|الاكل|اعمل|اعملي|ايه|ممكن|ينفع|البيت|التلاجه|الفطار|فطار|الغدا|غدا|العشا|عشا|سناك|علي|من|لي|انا|بس|خلص|بلاش|باكل|اللي)(?= )/g;
function mealAsk(text){
  var q=fold(text).replace(/[٠-٩]/g,function(c){return "٠١٢٣٤٥٦٧٨٩".indexOf(c);}).replace(/[?؟.!,،]/g," ").replace(/[’']/g,"").replace(/\s+/g," ").trim();
  SMALLTYPO.forEach(function(x){q=q.replace(x[0],x[1]);});
  if(!q||q.split(" ").length>16)return null;
  var x=named(q),any=x.groups.length+x.foods.length>0,m=meals(q);
  if(HURTS.test(q))return null;
  if(SPOIL.test(q))return any?{k:"spoil"}:null;
  /* An allergy, a reaction, a food they cannot have: never a wish for it, however it is said. */
  if(ALLERGY.test(q)||REACT.test(q)){
    if(/^(?:is|what|which|how|do|does|did|can|are|هل|ايه|ازاي|ينفع)(?= )/.test(q)||!any&&!/celiac|coeliac|lactose|سيلياك|لاكتوز/.test(q))return null;
    var only=/celiac|coeliac|سيلياك/.test(q)?"gluten":/lactose|لاكتوز/.test(q)?"dairy":"";
    return only?{k:"allergy",groups:GROUPS.filter(function(g){return g.k===only;}),foods:[]}:{k:"allergy",groups:x.groups,foods:x.foods};}
  /* Shaking with a meal missed: something to eat, before anything else. */
  if(SHAKES.test(q)&&SKIPPED.test(q))return {k:"skipped",shaky:1,d:today()};
  if(any&&COND.test(q)&&!OUT.test(q))return {k:"cond"};
  /* The week's way, before "every day" is read as a habit told. */
  if(WEEKLY.test(q)&&!any)return {k:"weekly",how:SAMEDAY.test(q)?"same":"vary",bored:/bored|tired|sick|dont|not |زهقت|مش /.test(q)?1:0};
  if(BODY.test(q)||HABIT.test(q))return null;
  if(any&&CANT.test(q))return {k:"hate",groups:x.groups,foods:x.foods};
  var d=dayIn(q);if(!d)return null;
  var out=function(o){o.d=d;return o;};
  /* "I don't feel like egg now": that one food changed for another in its place (agent.js meal.swap), the rest
     of the meal kept. "Something else", said bare after an answer, is about that answer. */
  if(any&&!m&&d===today()&&/(?:dont|not|no longer|didnt) (?:really |much )?feel(?:ing)? like|(?:مش عايز|مش عاوز|ماليش نفس|مليش نفس).* دلوقتي$/.test(q))return null;
  if((S.chat||[]).length&&/^(?:something else|anything else|another one|حاجه تانيه|حاجه غيرها|غيرها)$/.test(q))return null;
  /* A meal missed, or too much of one: what the day asks for now. */
  if(d===today()&&SKIPPED.test(q)&&!/ and (?:lunch|dinner|breakfast)|again/.test(q))return {k:"skipped",meal:m,d:d};
  if(TOOMUCH.test(q))return {k:"toomuch",meal:m,d:d};
  if(!any&&TRAIN.test(q))return null;
  /* A craving is answered as one (ans-food.js crave): what is left today and a fruit that fits, not a whole snack. */
  if(SWEET.test(q))return /crav|نفسي/.test(q)?null:out({k:"sweet",meal:"Snack"});
  var two=MEALS.filter(function(y){return y[1].test(q);}).map(function(y){return y[0];}),cnt=COUNT.exec(q);
  if(two.length===2&&FLIP.test(q))return out({k:"flip",a:two[0],b:two[1]});
  if(cnt&&MEALSWANT.test(q)){var cn={two:2,three:3,four:4,five:5,six:6,"وجبتين":2,"تلات":3,"اربع":4,"خمس":5,"ست":6}[cnt[1]||cnt[2]]||+cnt[1];if(cn>=2&&cn<=6)return {k:"count",n:cn};}
  if(QUICK.test(q))return out({k:"quick",meal:m});
  if(ATE.test(q)||ABOUT.test(q))return null;
  if(MINE.test(q)&&/plan|meals?|menu|which|how many|وجبات|اكل|نظام|خطه/.test(q))return {k:/which|how many|are in|انهي|كام/.test(q)?"which":"mine",meal:m,d:d};
  /* "Without", "no", "don't want", "other than": what follows is not wanted, what comes before may be. */
  var ng=NEG.exec(q);
  if(ng&&!HATE.test(q)&&!OUT.test(q)){var no=named(ng[3]||""),yes=named(ng[1]||"");
    /* Two or three words after an answer ("a good breakfast", "without eggs") are about that answer: the
       thread has them (chat.js). */
    if(!m&&!(yes.groups.length+yes.foods.length)&&(S.chat||[]).length&&/^ ?(?:without|no|بدون|من غير) /.test(q)&&q.trim().split(" ").length<=3)return null;
    if(no.groups.length+no.foods.length)return out(yes.groups.length+yes.foods.length?{k:"with",meal:m,groups:yes.groups,foods:yes.foods,not:no}:{k:"out",meal:m,groups:no.groups,foods:no.foods,soft:1});}
  if(any&&OUT.test(q)&&!/ energy/.test(q))return out({k:"out",meal:m,groups:x.groups,foods:x.foods});
  /* "No meat today", "no rice at dinner": that day or that meal, not for good. */
  if(any&&HATE.test(q))return out(m||/(^| )(today|tonight|now|this week|النهارده|انهارده|دلوقتي)( |$)/.test(q)||d!==today()?{k:"out",meal:m,groups:x.groups,foods:x.foods,soft:1}:{k:"hate",groups:x.groups,foods:x.foods});
  if(any&&LOVE.test(q)&&!/would|to (?:have|eat|know)|عايز/.test(q))return {k:"love",groups:x.groups,foods:x.foods};
  if(any&&(HAVE.test(q)||WISH.test(q)||m&&/ (?:for|on|at) | علي | في /.test(" "+q+" ")))return out({k:"with",meal:m,groups:x.groups,foods:x.foods,have:HAVE.test(q)&&!CAN.test(q)});
  if(!any&&(OTHER[0].test(q)||OTHER[1].test(q)))return out({k:"other",meal:m});
  return null;}

/* ---- answered ------------------------------------------------------------------------------ */
function byId(id){return (S.myFoods||[]).concat(FOODDB||[]).filter(function(x){return x.id===id;})[0];}
/* While pregnant: nothing raw or cured, no liver, no soft cheese that may not be pasteurised. */
function prefOf(){var pr=S.prefs||{};return Object.assign(offerTo(pr,who()),{style:pr.fstyle||"egy",likes:pr.likes||[],mine:S.myFoods||[]});}
/* The meal it is about: the one named, else the next one not eaten, else the last. fit: a food that has
   its own time of day (eggs for breakfast) goes there while it is still to come. */
function slotFor(name,kind,d0){
  var d=d0||today(),all=slotsOn(d),left=leftOn(d).filter(function(x){return (x.plan||[]).length;}),pick=null;
  /* No plan: the meals nothing is logged for, a main one before a snack. */
  if(!left.length&&!all.some(function(x){return (x.plan||[]).length;})){var r=S.days[d];left=all.filter(function(x){return !(((r&&r.meals||{})[x.id]||{}).items||[]).length;});if(!kind)kind="Main";}
  if(name)pick=slotNamed(name,all);
  if(!pick&&kind)pick=left.filter(function(x){return slotKind(x.id,all)===kind;})[0];
  return pick||left[0]||all[all.length-1];}
/* "Dinner" on a day whose meals are numbered: its last main meal; lunch the first, and so on. */
function slotNamed(name,all){
  var x=all.filter(function(s){return s.id===name;})[0];if(x)return x;
  var l=all.filter(function(s){return slotKind(s.id,all)===(name==="Breakfast"||name==="Snack"?name:"Main");});return (name==="Dinner"?l[l.length-1]:l[0])||null;}
function targetOf(sl,all,d){
  var pl=planFor(sl.id,d);
  if(pl.length){var s=sumNutrition(pl);return {kcal:s.kcal,p:s.p,c:s.c,f:s.f};}
  var g=S.goals||{},w=all.map(function(x){var k=slotKind(x.id,all);return k==="Snack"?.5:k==="Breakfast"?.9:1.2;}),i=all.indexOf(sl),u=w.reduce(function(a,b){return a+b;},0),sh=(w[i]||1)/u;
  return {kcal:num(g.kcal)*sh,p:num(g.p)*sh,c:num(g.c)*sh,f:num(g.f)*sh};}
/* What a meal in this one's place has to be: its kind, its numbers, what they eat, what is there now. */
function askFor(id,not,d0){
  var d=d0||today(),all=slotsOn(d),sl=all.filter(function(x){return x.id===id;})[0];if(!sl)return null;
  var tg=targetOf(sl,all,d),kid=kidneys(who())&&num((S.goals||{}).p)>0;if(!(tg.kcal>0))return null;
  /* Kidney disease: no one meal takes more than its share of the day's protein. */
  if(kid){var w=all.map(function(x){return slotKind(x.id,all)==="Snack"?.5:1;}),sm=w.reduce(function(a,b){return a+b;},0),cap=num(S.goals.p)*w[all.indexOf(sl)]/sm*1.15;tg=Object.assign({},tg,{p:Math.min(tg.p,cap),maxP:Math.min(tg.p*1.1,cap*1.1)});}
  var day={};all.forEach(function(x){if(x.id!==id)planFor(x.id,d).forEach(function(i){if(i.fid)day[i.fid]=1;});});
  var pr=prefOf();if(not)pr=Object.assign({},pr,{avoid:pr.avoid.concat(tokens(not)),likes:pr.likes});
  return {kind:slotKind(id,all),tg:tg,pr:pr,now:planFor(id,d).map(function(x){return x.fid;}),day:day,eaten:S.freq||{}};}
/* Meal after meal for one slot, for as long as there are (engine/mealmore.js): {next(n), done()}. */
function mealsFor(id,d,not,ok){
  var a=askFor(id,not,d);if(!a)return null;
  var g=moreMeals(a.kind,a.tg,a.pr,{now:a.now,day:a.day,eaten:a.eaten,ok:ok});if(ok||!g.done())return g;
  /* None that way: the plainest there are, as the plan is made. */
  var l=mealOptions(a.kind,a.tg,a.pr,{now:a.now,day:a.day,n:6});return {next:function(n){return l.splice(0,n||6);},done:function(){return !l.length;}};}
/* Whole meals for one slot of today. must: foods they have to hold. */
function ideasFor(id,must,n,not,d0){
  if(!(must||[]).length){var g=mealsFor(id,d0,not);return g?g.next(n||3):[];}
  var a=askFor(id,not,d0);if(!a)return [];
  return mealOptions(a.kind,a.tg,a.pr,{must:must,now:a.now,day:a.day,n:n||3});}
function pack(items){return items.map(function(x){return x.fid+":"+x.grams;}).join(",");}
function namesOf(items){return items.map(function(x){return foodName(x);});}
function optsOf(l){return l.map(function(x){var s=sumNutrition(x.items);
  return {v:pack(x.items),l:namesOf(x.items).join(" + "),sub:fill(t("{k} kcal · {p} g protein · {c} g carbs · {f} g fat"),{k:fmtN(Math.round(s.kcal)),p:Math.round(s.p),c:Math.round(s.c),f:Math.round(s.f)})};});}
/* The day as said: today, tomorrow, or its name. */
function dayWord(d){return !d||d===today()?t("today"):d===addDays(today(),1)?t("tomorrow"):fill(t("on {d}"),{d:wdName(isoWeekday(d),true)});}
function pickOf(lead,sl,l,d){return {s:"pick",what:"meal",lead:lead+" "+fill(t("Tap one to have it {d}:"),{d:dayWord(d)}),opts:optsOf(l),act:"meal.set",p:{meal:sl.id,d:d||today()},slot:"items",none:false};}
function sayOf(lead,acts){return {s:"say",lead:lead,acts:acts||[]};}
var OPENFOOD=function(){return [{l:t("Open Food"),a:{"data-tab":"food"}}];};
/* The foods a kind or a name stands for that this person may eat, the ones they like first. */
function idsOf(g,pr0){var pr=pr0||prefOf(),lk=pr.likes;return g.ids.filter(function(id){var f=byId(id);return f&&allowed(f,pr);}).sort(function(a,b){return (lk.indexOf(b)>=0?1:0)-(lk.indexOf(a)>=0?1:0);});}
/* When it is eaten: a sweet, a fruit or a drink is a snack's, wherever it was asked for. */
function kindOfFood(id){var f=byId(id);if(!f)return "";var a=eatenAs(f);return a==="Drink"||a==="Snack"?"Snack":a==="Breakfast"?"Breakfast":"";}
function hasNumbers(){return num((S.goals||{}).kcal)>0||slotsOn(today()).some(function(x){return (x.plan||[]).length;});}
function mealAnswer(r){
  var pr=prefOf(),liked=pr.likes.length;
  var D=r.d||today();
  if(/^(with|other|mine|quick|sweet)$/.test(r.k)&&!hasNumbers())return sayOf(t("There's no meal plan or calorie target to build from yet. The assessment makes both."),[{l:t("Take the assessment"),a:{"data-setup":"1"}}]);
  if(r.k==="sweet"){
    var ss=slotFor("Snack","",D),sw=(pr.likes.concat(["dates","greek_yog","mango","banana","strawberry"])).filter(function(id,i,a){var f=byId(id);return a.indexOf(id)===i&&f&&(f.cat==="Fruits"||f.cat==="Sweets"||/yog|dates/.test(id))&&allowed(f,pr);}).slice(0,4),so=[];
    sw.forEach(function(id){so=so.concat(ideasFor(ss.id,[id],1,null,D));});
    return so.length?pickOf(fill(t("Something sweet that fits {m}, for about the calories in your plan."),{m:mealName(ss.id)}),ss,so.slice(0,3),D):sayOf(t("Fruit with yogurt, or a few dates, is the sweet that fits most days."),OPENFOOD());}
  if(r.k==="which"){
    var have=[],no=[],pl={};slotsOn(today()).forEach(function(s){[].concat.apply([],s.week?plansOf(s):[s.plan||[]]).forEach(function(i){pl[i.fid]=1;});});
    pr.likes.forEach(function(id){var f=byId(id);if(f)(pl[id]?have:no).push(foodName(f));});
    if(!liked)return sayOf(t("You haven't picked any foods you like yet. Tell me, like “I love shrimp”, and I'll plan with them."));
    return sayOf((have.length?fill(t("In today's plan: {a}."),{a:have.join(", ")}):t("None of them is in today's plan."))+(no.length?" "+fill(t("Not today: {b}. Ask for any of them and I'll build a meal around it."),{b:no.slice(0,12).join(", ")}):""),OPENFOOD());}
  var groups=r.groups||[],foods=(r.foods||[]).filter(function(id){return byId(id);}),said=groups.map(function(g){return g.k;}).concat(foods);
  /* Diabetes medicine that lowers sugar: a meal missed is not nothing, and fewer meals is the doctor's call. */
  var sug=String(((S.profile||{}).medi||{}).sugar)==="1";
  if(sug&&(r.k==="skipped"||r.shaky))return sayOf(t("On medicine that lowers your sugar, don't leave a meal out: eat something now, even a small one. Shaking, sweating or confusion can be low sugar: check it if you can, and take something sweet straight away, like juice or three or four sugar cubes. Tell your doctor if this happens again."));
  if(sug&&r.k==="count"&&r.n<4)return sayOf(t("Your sugar medicine is set around when you eat, so ask your doctor before you change how many meals you have. I can keep the meals and make them smaller."));
  if(r.shaky)return sayOf(t("Eat or drink something now, sitting down: juice, a few dates or bread. If it doesn't pass in about fifteen minutes, or it keeps happening, see a doctor."));
  if(r.k==="spoil")return sayOf(t("If it's past its use-by date, smells off, or was cooked and left out for more than two hours, don't eat it. Tell me what else you have and I'll build a meal from that."));
  if(r.k==="cond")return sayOf(t("What's right to eat with that is for your doctor or a dietitian to say, and I won't guess. Tell me what they want you to leave out, and I'll plan every meal without it."));
  if(r.k==="weekly"){
    /* "Bored of the same food every day" asks for the other thing. */
    var wants=r.how==="same"&&!r.bored?"same":"vary";
    return wants==="same"?sayOf(t("Fine: one day's meals for every day, the simplest to shop and cook for. You'll see the plan first; nothing changes until you use it."),[{l:t("Same meals every day"),a:{"data-pgen":"same"}},{l:t("Only the same breakfast"),a:{"data-pgen":"mix"}}])
      :sayOf(t(isWeek()?"Your plan already changes from day to day. I can make you a new week, or tell me the day and the meal you want changed.":"Yes. Each day of the week with its own meals, the foods you like spread over it, and the same calories and protein. You'll see the plan first; nothing changes until you use it."),[{l:t(isWeek()?"Make a new week":"Different meals each day"),a:{"data-pgen":"vary"}},{l:t("Only the same breakfast"),a:{"data-pgen":"mix"}}]);}
  if(r.k==="count")return sayOf(fill(t("Yes. The same calories and protein in {n} meals a day, built from what you like. You'll see the whole plan first; nothing changes until you use it."),{n:r.n}),[{l:fill(t("Show me {n} meals a day"),{n:r.n}),a:{"data-pgen":"m"+r.n}}]);
  if(r.k==="flip"){var al=slotsOn(D),sa=slotNamed(r.a,al),sb=slotNamed(r.b,al);r=Object.assign({},r,{a:sa?sa.id:r.a,b:sb?sb.id:r.b});var fa=planFor(r.a,D),fb=planFor(r.b,D);
    if(!fa.length||!fb.length)return sayOf(t("One of those meals has nothing planned today, so there is nothing to swap."),OPENFOOD());
    return {s:"confirm",act:"meal.flip",p:{a:r.a,b:r.b,d:D},lead:"",run:true,done:fill(t("{a} and {b} have changed places {d}. The day's calories stay the same."),{d:dayWord(D),a:mealName(r.a),b:mealName(r.b)}),undone:t("Undone. Both meals are as they were.")};}
  if(r.k==="skipped"||r.k==="toomuch"){
    var g=S.goals||{},e=eatenToday(today()),kl=Math.round(num(g.kcal)-e.kcal),ord=leftOn(today()),at=ord.map(function(x){return x.id;}).indexOf(r.meal),nx=ord.filter(function(x,i){return (x.plan||[]).length&&i>at;})[0],kn=nx?Math.round(sumNutrition(nx.plan).kcal):0;
    if(r.k==="skipped")return sayOf(t("That's all right, one meal changes little. Have it now if you're hungry, or carry on.")+(nx?" "+fill(t("Next is {m}, about {k} kcal: no need to squeeze both into one."),{m:mealName(nx.id),k:fmtN(kn)}):""),OPENFOOD());
    /* What is still planned, made to fit in one tap (5.00). */
    var rf=refitToday();
    if(rf)return sayOf(fill(t("It happens. With what is still planned, today comes to {n} kcal over. I can make the rest of it a little smaller, protein last."),{n:fmtN(rf.over)})+(rf.short>=100?" "+t("The rest of it, let go: the week matters more than one day."):""),[{l:refitLabel(rf),a:{"data-refit":"1"}}].concat(OPENFOOD()));
    return sayOf(t("It happens, and one meal won't undo your work. Don't skip the next one to make up for it.")+(kl>0&&e.kcal>0?" "+fill(t("By what you've logged, {k} kcal are left today."),{k:fmtN(kl)}):" "+t("Eat normally from here; the week matters more than one meal."))+(nx&&e.kcal>0&&kl>0&&kn>kl+100?" "+fill(t("{m} is planned at {k} kcal, so a lighter one fits better: ask me for one."),{m:mealName(nx.id),k:fmtN(kn)}):""),OPENFOOD());}
  if(r.k==="quick"){
    var qs=slotFor(r.meal,"",D),qg=mealsFor(qs.id,D,null,function(id){return NOCOOK.test(id);}),ql=qg?qg.next(3):[];
    return ql.length?pickOf(fill(t("{m} with little or no cooking, for about the calories in your plan."),{m:mealName(qs.id)}),qs,ql,D):sayOf(t("I have nothing quick that fits that meal. Tuna, eggs, yogurt or areesh with bread and salad are the fastest: tell me what you have."));}
  if(r.k==="love"){
    /* Loving a food left out by its own name puts it back; one of a kind left out (an allergy, a diet) does not. */
    var lv0=leaves(groups,foods),mineToo=lv0.ids.map(function(id){return "x:"+id;}).concat(lv0.keys.filter(function(k){return k.slice(0,2)==="k:";}));pr=Object.assign({},pr,{avoid:pr.avoid.filter(function(x){return mineToo.indexOf(x)<0;})});
    var add=[];groups.forEach(function(g){add=add.concat(idsOf(g,pr).slice(0,g.k==="fish"||g.k==="meat"||g.k==="chicken"||g.k==="eggs"?3:2));});add=add.concat(foods.filter(function(id){return likeable(byId(id))&&allowed(byId(id),pr);}));
    add=add.filter(function(id,i){return add.indexOf(id)===i&&pr.likes.indexOf(id)<0;});
    if(!add.length)return sayOf(groups.concat(foods).length&&groups.every(function(g){return !idsOf(g,pr).length;})&&!foods.some(function(id){return allowed(byId(id),pr);})?t("That doesn't fit what you've told me you leave out, so I won't plan with it."):t("I have that one already. It comes first when I plan your meals."));
    var nm=add.map(function(id){return foodName(byId(id));}).join(", ");
    return {s:"confirm",act:"food.like",p:{ids:add,back:mineToo},lead:"",run:true,done:fill(t("Noted: you like {f}. It comes first when I plan or change a meal."),{f:nm}),undone:t("Undone. Your favourite foods are as they were.")};}
  if(r.k==="hate"||r.k==="allergy"){
    var lv=leaves(groups,foods),n2=(groups.map(function(g){return t(GNAME[g.k]);}).concat(foods.map(function(id){return foodName(byId(id));}))).join(", "),al2=r.k==="allergy";
    if(!lv.keys.length&&!lv.ids.length)return null;
    if(tokens(lv).every(function(x){return pr.avoid.indexOf(x)>=0;}))return sayOf(fill(t(al2?"{f} is already left out of your meals. Recipes and packets differ, so check the label too.":"{f} is already left out of your meals."),{f:n2}));
    return {s:"confirm",act:"food.leave",p:lv,lead:fill(t(al2?"An allergy to {f}: leave it out of every meal I plan?":"Leave {f} out of your meals from now on?"),{f:n2}),item:n2,
      detail:t(al2?"I go by how a dish is usually made. Recipes and packets differ, so check the label, and follow your doctor for a serious allergy.":"I'll stop offering it, and swap it where your plan has it."),
      cta:t("Leave it out"),done:fill(t("{f}: left out. I won't plan with it. You can change it in Settings, Food."),{f:n2}),undone:t("Undone. It can be in your meals again.")};}
  if(r.k==="out"){
    /* Out of it: the meal that has it today, without it. */
    var lo=leaves(groups,foods),bad=Object.assign({},pr,{avoid:tokens(lo),diet:"any",powder:true}),gone=function(id){var f=byId(id);return !!f&&!allowed(f,bad);};
    var hit=slotsOn(D).filter(function(s){return (s.plan||[]).some(function(i){return gone(i.fid);})&&(!r.meal||s.id===r.meal);})[0];
    if(!hit)return r.soft&&r.meal?mealAnswer({k:"other",meal:r.meal,not:lo,d:D}):sayOf(fill(t("It isn't in the plan {d}, so nothing has to change."),{d:dayWord(D)}),OPENFOOD());
    var alt=ideasFor(hit.id,[],3,lo,D);
    return alt.length?pickOf(fill(t("No problem. {m} without it, for about the same calories."),{m:mealName(hit.id)}),hit,alt,D):sayOf(t("I couldn't build a meal without it that fits. Open Food and tap it to swap it."),OPENFOOD());}
  if(r.k==="with"){
    /* Each kind as its everyday food; one kind alone is offered several ways. */
    var mn=r.not?leaves(r.not.groups,r.not.foods):null,may=groups.map(function(g){return idsOf(g);});
    var own={avoid:(S.prefs||{}).avoid||[],diet:(S.prefs||{}).diet,powder:true};
    if(isPreg(who())&&(groups.some(function(g,i){return !may[i].length&&g.ids.some(function(id){return allowed(byId(id),own);});})||foods.some(function(id){return allowed(byId(id),own)&&!allowed(byId(id),pr);})))return sayOf(t("Not while you're pregnant: raw or cured fish and meat, liver, and soft cheese that may not be pasteurised can harm the baby. Cooked fish, chicken or eggs are fine: ask me for one. Your doctor has the last word."));
    if(foods.length===1&&!groups.length&&num(byId(foods[0]).kcal)<10)return null;
    if(groups.length&&may.some(function(l){return !l.length;})||foods.some(function(id){return !allowed(byId(id),pr);}))return sayOf(t("That doesn't fit what you've told me you leave out, so I won't plan with it. Change it in Settings, Food, if it's no longer true."));
    var first=may.map(function(l){return l[0];}).concat(foods);
    if(first.length===1&&first[0]==="burger_bun"&&allowed(byId("mince_cooked"),pr))first.push("mince_cooked");
    var kd=first.map(kindOfFood),snk=kd.length&&kd.every(function(k){return k==="Snack";}),sl=slotFor(snk&&r.meal!=="Breakfast"?"Snack":r.meal,snk?"Snack":r.meal?"":kd.filter(function(k){return k!=="Snack";})[0]||"Main",D),l=[];
    if(may.length===1&&!foods.length&&may[0].length>1)may[0].slice(0,3).forEach(function(id){l=l.concat(ideasFor(sl.id,[id],1,mn,D));});
    else l=ideasFor(sl.id,first.slice(0,4),3,mn,D);
    if(!l.length&&first.length>1)l=ideasFor(sl.id,first.slice(0,1),3,mn,D);
    if(!l.length)return sayOf(fill(t("I couldn't fit that into {m} at your numbers. Open the meal and add it, and I'll count it."),{m:mealName(sl.id)}),OPENFOOD());
    return pickOf(fill(t(r.have?"With what you have, {m} could be one of these, for about the calories in your plan.":"Yes. {m} with it, for about the calories in your plan."),{m:mealName(sl.id)}),sl,l,D);}
  /* Another meal, or the plan from what they like. */
  var s2=slotFor(r.meal,"",D),l2=ideasFor(s2.id,[],3,r.not||null,D);
  if(!l2.length)return sayOf(t("There's no meal plan or calorie target to build from yet. The assessment makes both."),[{l:t("Take the assessment"),a:{"data-setup":"1"}}]);
  var some=l2.some(function(x){return x.liked;}),a=pickOf(fill(t(some?"{m}, another way, starting with foods you like. About the same calories.":"{m}, another way. About the same calories."),{m:mealName(s2.id)}),s2,l2,D);
  if(r.k==="mine")a.acts=[{l:t("Rebuild the whole plan"),a:{"data-pgen":"1"}}];
  return a;}
var GNAME={fish:"Fish",meat:"Red meat",chicken:"Chicken",eggs:"Eggs",pasta:"Pasta",rice:"Rice",potato:"Potato",bread:"Bread",tuna:"Tuna",shrimp:"Shrimp",salmon:"Salmon",beans:"Ful",lentils:"Lentils",mango:"Mango",banana:"Banana",apple:"Apple",orange:"Orange",dates:"Dates",strawberry:"Strawberries",dairy:"Dairy",nuts:"Tree nuts",peanuts:"Peanuts",gluten:"Gluten",sesame:"Sesame",soy:"Soy",cheese:"Cheese",yogurt:"Yogurt",oats:"Oats",tomato:"Tomato",burger:"Burger",vegetarian:"Meat"};
/* A meal chosen: today's, done at once, with Undo. */
function mealChosen(p){
  var nm=String(p.items||"").split(",").map(function(x){var f=byId(x.split(":")[0]);return f?foodName(f):"";}).filter(Boolean).join(" + "),m=mealName(p.meal);
  return {s:"confirm",act:"meal.set",p:{meal:p.meal,items:p.items,d:p.d},lead:"",run:true,done:fill(t("{m} {d}: {b}. Your plan for other days stays as it is."),{m:m,d:dayWord(p.d),b:nm}),undone:fill(t("Undone. {m} is as it was."),{m:m})};}

export {ideasFor, mealsFor, mealAnswer, mealAsk, mealChosen, pack};
