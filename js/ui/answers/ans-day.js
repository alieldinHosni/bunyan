/* Bunyan — asked plainly about today, and the short words that follow (27 Dec; two other models graded the chat on
   questions it had never seen: these are the ones it still missed).
   "What's a good breakfast", "without eggs", "something cheap", "should I train chest today", "I did it yesterday",
   "how heavy", "show me", "is my target too low". Read from the plan, the log and the food list; no figure of its own.
   dayAsk(g, log) → {k, …} or null; aDay2 answers it, or returns null and the chat goes on as before. */
import {leaveOut} from "../../engine/conditions.js";
import {t, tm} from "../../i18n/dict.js";
import {act, fill, l, n, p, uiLang} from "./kit.js";
import {S, split} from "../../state.js";
import {fmtN, num, pretty, today} from "../../util.js";
import {addDaysISO, planOn} from "../../engine/dayplan.js";
import {fmtW} from "../../units.js";
import {exName, planName} from "../../i18n/exnames.js";
import {muscleOf} from "../../data/exercises.js";
import {isActivity} from "../../data/activities.js";
import {foodName, FOODDB, gramsFor, nutritionFor} from "../../engine/nutrition.js";
import {allowed} from "../../engine/mealplan.js";
import {mealName} from "../../engine/meals.js";
import {eatenToday, lastWeight, recommend, tdee} from "../../engine/formulas.js";
import {goalOf} from "../../data/goals.js";
import {usesFood} from "../../engine/feat.js";
import {shownLabel} from "./kitfood.js";
import {MUSCLEOF, MUSCLEWORD} from "./route.js";
import {quick} from "./mean.js";
import {topicOf} from "./ans-next.js";

/* ---- something to eat: real foods, with their amounts, within the person's diet ------------------------- */
var MEALS2={
  breakfast:[["ful",1,"baladi",1],["egg_boiled",2,"baladi",1],["greek_yog_0",1,"oats",1,"banana",1],["gebna_areesh",1,"baladi",1,"cucumber",1],["ful_egg",1],["labneh",1,"toast_wholemeal",2],["peanut_butter",1,"toast_wholemeal",2,"banana",1]],
  main:[["chicken_breast_ck",1,"rice_ck",1],["fish_grilled_generic",1,"potato_baked",1],["lentils",1,"baladi",1],["tuna_water",1,"pasta_ck",1],["egg_boiled",3,"potato_baked",1]],
  snack:[["greek_yog_0",1,"banana",1],["egg_boiled",2],["gebna_areesh",1,"cucumber",1],["apple",1,"almonds",1],["dates",1,"milk",1]],
  cheap:[["egg_boiled",2],["ful",1],["lentils",1],["gebna_areesh",1],["yogurt",1],["tuna_water",1],["beans_white",1],["chicken_thigh_ck",1]]};
var NOFOOD=[["eggs",/eggs?|بيض/,/egg/],["dairy",/dairy|milk|yogh?urt|cheese|لبن|زبادي|جبن\S*/,/yog|milk|gebna|labneh|cottage/],["bread",/bread|toast|عيش|خبز/,/baladi|toast|pita/],["fish",/fish|tuna|سمك|تونه/,/fish|tuna|tilapia/],["chicken",/chicken|فراخ/,/chicken/],["beans",/beans?|foul|ful|lentils?|فول|عدس/,/^ful|beans|lentil/],["rice",/rice|رز/,/rice/],["nuts",/nuts?|peanuts?|almonds?|مكسرات|سوداني/,/almond|peanut/]];
function byId(id){return (FOODDB||[]).filter(function(y){return y.id===id;})[0];}
function ok(f){return !!f&&allowed(f,{diet:S.prefs.diet,avoid:leaveOut(S.prefs,S.profile),powder:true});}
function ideas2(kind,no){
  var out=[];MEALS2[kind].forEach(function(m){var ps=[],kc=0,pr=0,bad=false;
    for(var i=0;i<m.length;i+=2){var f=byId(m[i]);if(!ok(f)||(no||[]).some(function(k){var z=NOFOOD.filter(function(x){return x[0]===k;})[0];return z&&z[2].test(m[i]);})){bad=true;break;}
      var g=gramsFor(f,m[i+1],null),v=nutritionFor(f,g.g);kc+=v.kcal;pr+=v.p;ps.push(foodName(f)+" ("+shownLabel(g.label)+")");}
    if(!bad)out.push({s:ps.join(" + "),k:kc,p:pr});});
  return out;}
function meals(a,kind,no,off){
  if(!usesFood()||!FOODDB)return null;
  var L=ideas2(kind,no);if(!L.length)return null;
  L.sort(function(x,y){return y.p-x.p;});if(num(off)>=L.length)off=0;off=num(off);
  p(a,t(kind==="cheap"?"Protein that usually costs the least:":no&&no.length?"Then one of these:":kind==="breakfast"?"Any of these is a good start:":kind==="snack"?"A snack that does something for you:":"Any of these works:"));
  l(a,L.slice(off,off+(kind==="cheap"?6:4)).map(function(x){return x.s+": "+fill(t("{n} kcal"),{n:fmtN(Math.round(x.k/10)*10)})+" · "+fill(t("{n} g protein"),{n:Math.round(x.p)});}));
  var g=num((S.goals||{}).p),e=0;try{e=eatenToday(today()).p;}catch(z){}
  if(g-e>10)p(a,fill(t("You have {n} g of protein to go today. Tell me what you pick and I'll log it."),{n:Math.round(g-e)}));
  a.mf={k:kind,no:no||[],o:off};return a;}

/* ---- a muscle today ------------------------------------------------------------------------------------- */
function planToday(){var pl=null;try{pl=planOn(split(),today());}catch(e){}return pl;}
function musName(m){var s=tm(m).trim();return uiLang()==="ar"?s:s.toLowerCase();}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1);}
function musOf(m){return MUSCLEOF[m]||[m];}
function lastFor(m){var L=(S.sessions||[]).filter(function(s){return (s.entries||[]).some(function(e){return musOf(m).indexOf(muscleOf(e.name))>=0&&(e.sets||[]).length;});});return L.length?L.map(function(s){return s.date;}).sort().pop():"";}
function muscleToday(a,m){
  var pl=planToday(),nm=musName(m),lt=lastFor(m),yes=addDaysISO(today(),-1);a.mu=m;
  if(lt===today())return p(a,fill(t("You already did: {m} is in today's log. Give it a day or two now."),{m:nm}));
  var ex=pl&&pl.day&&!pl.rest?pl.day.ex.filter(function(e){return !isActivity(e.name)&&musOf(m).indexOf(muscleOf(e.name))>=0;}):[];
  if(ex.length){p(a,fill(t(lt===yes?"It is in today's plan, but you trained {m} yesterday. Keep it light, or move it a day.":"Yes: {m} is in today's plan, {d}."),{m:nm,d:planName(pl.day.name)}));l(a,ex.map(function(e){return exName(e.name);}));
    return act(a,t("Start my workout"),{"data-chatsay":t("start my workout")});}
  var next="";for(var i=1;i<8&&!next;i++){var q=null;try{q=planOn(split(),addDaysISO(today(),i));}catch(e){}if(q&&q.day&&!q.rest&&q.day.ex.some(function(e){return musOf(m).indexOf(muscleOf(e.name))>=0;}))next=addDaysISO(today(),i);}
  p(a,cap(fill(t(pl&&pl.rest?"Today is a rest day in your plan.":pl&&pl.kind==="done"?"Today's workout is done.":"{m} is not in today's plan."),{m:nm}))+(next?" "+cap(fill(t("{m} comes next on {d}."),{m:nm,d:pretty(next)})):""));
  p(a,t(lt===yes?"You trained it yesterday, so today it is still recovering.":"One extra day won't hurt if it feels fresh, but it won't do more than the plan does."));
  return a;}

/* ---- the reading ----------------------------------------------------------------------------------------- */
var LEAD="^(?:(?:so|and|but|ok|okay|well|then|hey|coach|طب|طيب|بس|يعني|هو|و) )*";
function R(s){return new RegExp(LEAD+"(?:"+s+")(?: (?:please|pls|then|coach|now|today|يا كوتش|بقي|دلوقتي|النهارده))*$");}
var BRK=R("(?:whats|what is|give me|tell me|suggest|any|some|i need|i want)? ?(?:a |an |some )?(?:good |healthy |easy |quick |high protein |nice )*(?:breakfasts?)(?: (?:ideas?|options?|for me|with protein|food))*|what (?:should|can|do) i (?:eat|have) (?:for|at) breakfast|(?:افطر|هفطر) ايه|(?:ايه )?(?:احسن |افضل )?فطار (?:كويس|حلو|صحي|سريع|بروتين)|(?:عايز|عاوز|عايزه|اقترح|اقترحلي) فطار(?: \\S+){0,2}|(?:ايه )?(?:احسن|افضل) فطار|(?:هو )?(?:اكل|هاكل) ايه (?:علي |في |ع ?)(?:ال)?فطار|(?:اكل|هاكل) ايه (?:عالفطار|الصبح)"),
  SNK=R("(?:whats|what is|give me|suggest|any|some|i need|i want)? ?(?:a |an |some )?(?:good |healthy |easy |quick |high protein )*snacks?(?: (?:ideas?|options?|for me|with protein))*|(?:سناك|حاجه خفيفه) (?:كويس|حلو|صحي|حلوه|صحيه)|(?:عايز|عاوز|عايزه|اقترح|اقترحلي) (?:سناك|حاجه خفيفه)(?: \\S+){0,2}"),
  MAI=R("(?:whats|what is|give me|suggest|any|some|i need|i want)? ?(?:a |an |some )?(?:good |healthy |easy |quick |high protein )*(?:lunch|dinner|meal)(?: (?:ideas?|options?|for me|with protein))+|(?:whats|give me|suggest) (?:a )?(?:good|healthy|easy|quick) (?:lunch|dinner|meal)|what (?:should|can) i (?:eat|have|cook|make) for (?:lunch|dinner)|(?:اتغدي|اتعشي|هتغدي|هتعشي) ايه|(?:غدا|عشا) (?:كويس|حلو|صحي|خفيف)"),
  CHP=/(^| )(cheap|cheapest|budget|broke|no money|low cost|affordable|رخيص|رخيصه|ارخص|علي قد ايدي|مفلس|غالي|غاليه)( |$)/,CHF=/(^| )(food|eat|eating|meals?|protein|something|diet|chicken|meat|اكل|اكله|بروتين|اكلات|حاجه|اللحمه|الفراخ)( |$)/,
  ENO=R("(?:did|have) i (?:eat|eaten|ate|had) enough(?: food| calories| protein|)|(?:انا )?(?:اكلت|كلت) كفايه"),
  LST=R("(?:what|how much|how heavy|which weights?) (?:did|have) i (?:lift\\w*|do|did|train|use|done) (?:the )?(?:last (?:time|workout|session)|in (?:my|the) last (?:workout|session))|what was my last workout|show me my last (?:workout|session)|how long (?:was|did) my last (?:workout|session)(?: take| last|)|(?:انا )?(?:شلت|شيلت|لعبت|عملت|رفعت|اتمرنت) (?:كام|ايه|قد ايه) (?:المره|التمرين|اخر) (?:اللي فاتت|اللي فات|مره|تمرين|الاخير)|(?:اخر|اخري) تمرين (?:كان|عملت|خد|اخد) (?:ايه|كام|قد ايه)(?: \\S+)?"),
  HVY=R("how heavy|how heavy should (?:i|it) (?:go|be|lift)|(?:with )?(?:what|which|how much) weight(?: should i (?:use|start with|lift)| do i use|)|(?:start|begin) (?:with|at) (?:what|how much)|(?:ابدا|اشيل|ارفع|العب) (?:ب)?كام|(?:ب)?كام كيلو|وزن كام|(?:ب)?وزن قد ايه"),
  SHW=R("show me|show me how|show it|let me see(?: it)?|can you show me|video|picture|وريني|وريهالي|ورينى|عايز اشوف(?:ها|ه)?"),
  DID=/^(?:(?:but|no|ok|well|اصل|بس|ما|مانا) )*(?:i |we |)(?:already |just )?(?:did|trained|hit|worked) (?:it|that|them|chest|legs|back|arms|shoulders) (?:yesterday|this morning|today|already)$|^(?:(?:ما|بس|اصل|طب) )*(?:انا )?(?:لسه )?(?:لعبته|لعبتها|عملته|عملتها|مرنته|لعبتهم) (?:امبارح|النهارده|الصبح)$/,
  LOW=R("(?:why (?:is it |so |that |)|isnt (?:that|it|this) |(?:thats|its|this is|is that|is it) |)(?:so |too |a bit |kinda |way |really |very |quite |pretty |)(?:low|little|few|high|much|many|a lot)|(?:مش |ليه |ده |دي |كده |)(?:قليل|قليله|كتير|كتيره|عالي|واطي)(?: اوي| كده| شويه| عليا|)|ليه (?:قليل|كتير|كده)"),
  WNO=/^(?:(?:and|but|ok|something|anything|one|طب|طيب|بس|حاجه) )*(?:without|no|with no|not|i dont (?:like|eat|have)|i hate|except|من غير|بلاش|مبحبش|مش بحب|معنديش|غير) (?:the |any |ال)?(.+?)$/;
var MOF=/(how (much|many)|what|kcal|calories|كام|قد ايه|ايه).*(protein|calories|kcal|carbs|did i (eat|have)|بروتين|سعر\S*|اكلت|كلت)/;
var TMUS=/^(?:(?:so|and|ok|طب|طيب|هو) )*(?:(?:should|can|could|do|shall) i (?:train|do|work|work out|hit|workout) (?:my |the |)(.+?)|(?:is it|is today) (.+?)(?: day|)|(?:ينفع |ممكن |المفروض |هو )?(?:العب|امرن|اتمرن) (?:ال)?(\S+))(?: (?:today|now|tonight|النهارده|دلوقتي))+$/;
/* Everyday questions a rule would answer with something else that shares a word with them ("squats", "tomorrow"). */
var QD=[["period-training",/(^| )(period|cramps|time of the month|دوره|الدوره|بريود|البريود)( |$)/,/(train|gym|work ?out|lift|exercise|اتمرن|تمرين|العب|الجيم)/,/(stopped|missed|late|no period|havent|اتاخرت|انقطعت|مجتش|وقفت)/],
  ["friend-progress-faster",/(everyone|everybody|all of them|others|people|كلهم|الناس كلها|كل الناس)/,/(bigger|stronger|better|fitter|اكبر|اقوي|احسن) .*(me|مني)/,null],
  ["creatine-steroid",/(creatine|whey|protein powder|كرياتين|الكرياتين|واي|بروتين باودر)/,/(steroids?|hormones?|drug|هرمون\S*|ستيرويد\S*|منشط\S*)/,/(take|dose|cycle|buy|test|tren)/],
  ["shaking-muscles",/(shak(e|es|ing|y)|trembl\w+|jelly|wobbl\w+|بترعش|بتترعش|بيرعش|بيترعش|ترعش|رعشه)/,/(squats?|legs?|leg day|bench|lift\w*|workout|gym|plank|training|arms?|muscles?|سكوات|السكوات|التمرين|الجيم|رجلي|ايدي|دراعي|عضل\S*)/,/(cold|sweat|sugar|eaten|dizzy|عرق|دايخ|سكر)/],
  ["diet-soda",/(diet|zero|دايت|زيرو|لايت)/,/(coke|pepsi|soda|cola|sprite|fizzy|بيبسي|كولا|كوكاكولا|سفن|غازيه)/,/(how many|calories|log|add|سجل|سعر|كام)/],
  ["week-off",/(week|اسبوع|10 days|few days|كام يوم)/,/(dont|without|no|stop\w*|skip|miss|off|away|من غير|بطلت|وقفت|سبت|مرحتش|غبت) .*(lose|loose|losing|gone|weak\w*|shrink|هخس|هخسر|هضيع|يروح|هيروح|هضعف)|(lose|losing) .*(muscle|gains|progress|everything|strength).*(off|stop|dont|skip|without)/,/(weight|kg|kilo|fat|دهون|وزن)/],
  ["sore-tomorrow",/(tomorrow|بكره)/,/(hurt|sore|soreness|ache|هيوجع\S*|مكسر|يوجعني|هتوجعني)/,/(knee|back|shoulder|train|gym|ركب|ضهر|كتف|اتمرن)/],
  ["doms",/(ليه|من ايه|why|whats|what is) /,/(doms|دومز|(بتوجعني|بيوجعني|واجعني|وجع|sore|hurts?|ache|aching) .*(بعد (ال)?(تمرين|جيم)|after (the |my |a )?(gym|workout|training|leg day|session)|next day|تاني يوم))/,/(knee|back|shoulder|elbow|wrist|ankle|hip|neck|joint|sharp|chest|head|stomach|ركب\S*|ضهر\S*|كتف\S*|كوع\S*|رقب\S*|مفصل|صدر\S*|دماغ\S*|راسي|بطن\S*|حاد)/],
  ["rep",/^(يعني )?(ايه )?(يعني )?(ال)?(عده|تكرار|عدات)( يعني)?( ايه)?$/,/ايه/,null]];
function quickOf(g){var h=QD.filter(function(x){return x[1].test(g)&&x[2].test(g)&&!(x[3]&&x[3].test(g));})[0];return h?h[0]:"";}
function muscleIn(s){
  if(/(^| )(ال)?(legs?|leg day|رجل|الرجل|رجلي)( |$)/.test(s))return "Legs";if(/(^| )(ال)?(arms?|arm day|دراع|دراعي|الدراع)( |$)/.test(s))return "Arms";var w=MUSCLEWORD.filter(function(x){return x[1].test(" "+s+" ")||x[1].test(s);})[0];return w?w[0]:"";}
/* The exercise the last answers were about: how to do it, how heavy, can I do it. */
function exOf(m){if(!m)return "";if(m.cx&&!isActivity(m.cx))return m.cx;var b=(m.acts||[]).map(function(x){return x&&x.a&&x.a["data-exdetail"];}).filter(Boolean);return b.length===1?b[0]:"";}
function dayAsk(g,log){
  g=String(g||"").replace(/[?؟.!,]/g," ").replace(/\s+/g," ").trim();if(!g||g.split(" ").length>12)return null;
  var last=log&&log[log.length-1],fresh=last&&num(last.at)>Date.now()-30*60000?last:null,m;
  if(LST.test(g))return {id:"last"};
  var qk=quickOf(g);if(qk)return {k:"q",q:qk};
  if(usesFood()){
    /* "How much protein did I have for lunch yesterday": one meal, not the day. */
    if(MOF.test(g)&&/(^| )(ال)?(breakfast|lunch|dinner|snacks?|فطار|فطور|غدا|عشا|سناك)( |$)/.test(g)&&/(did i|have i|i (had|ate|have)|was|in my|كان|اكلت|كلت|في ال|بتاع)/.test(g)&&!/(usually|average|week|month|every|should|need|عاده|اسبوع)/.test(g))
      return {k:"onemeal",m:/breakfast|فط/.test(g)?"Breakfast":/lunch|غدا/.test(g)?"Lunch":/dinner|عشا/.test(g)?"Dinner":"Snack",d:/yesterday|last night|امبارح/.test(g)?-1:0};
    if(BRK.test(g))return {k:"meal",m:"breakfast"};if(SNK.test(g))return {k:"meal",m:"snack"};if(MAI.test(g)&&!/^(log|add|سجل)/.test(g))return {k:"meal",m:"main"};
    if(CHP.test(g)&&CHF.test(g))return {k:"meal",m:"cheap"};if(ENO.test(g))return {k:"enough"};
    if(fresh&&fresh.mf&&(m=WNO.exec(g))){var no=NOFOOD.filter(function(x){return new RegExp("(^| |ال)(?:"+x[1].source+")( |$)").test(m[1]);}).map(function(x){return x[0];});if(no.length)return {k:"meal",m:fresh.mf.k,no:(fresh.mf.no||[]).concat(no)};}
    if(fresh&&fresh.mf&&fresh.id==="day2"&&/^(?:(?:and|or) )*(?:something else|anything else|another(?: one)?|other (?:ideas|options)|more|غيره|حاجه تانيه|تاني)$/.test(g))return {k:"meal",m:fresh.mf.k,no:fresh.mf.no,o:num(fresh.mf.o)+(fresh.mf.k==="cheap"?6:4)};}
  if(fresh){
    if(fresh.mu&&DID.test(g))return {k:"didit",m:fresh.mu};
    var x=exOf(fresh);
    if(x&&HVY.test(g))return {k:"heavy",x:x};if(x&&SHW.test(g))return {k:"show",x:x};
    if(LOW.test(g)&&/^(calories|eat|rest|food|simple)$/.test(fresh.id||"")&&(fresh.id!=="simple"||fresh.sk==="target"))return {k:"low"};}
  if((m=TMUS.exec(g))){var mu=muscleIn(m[1]||m[2]||m[3]||"");if(mu)return {k:"mus",m:mu};}
  return null;}
function aDay2(a,q,it){
  var x=it.dy;a.src=[t("From your log and plan")];
  if(x.k==="meal"){a.src=[t("From the food list")];return meals(a,x.m,x.no,x.o);}
  if(x.k==="q"){a.src=[t("Everyday knowledge")];a.tp=topicOf({id:"quick",qk:x.q});return p(a,quick(x.q));}
  if(x.k==="mus")return muscleToday(a,x.m);
  if(x.k==="onemeal"){
    var iso=addDaysISO(today(),x.d),R1=((S.days||{})[iso]||{}).meals||{},its=(R1[x.m]&&R1[x.m].items)||[],when=t(x.d?"yesterday":"today"),mn=mealName(x.m);
    if(!its.length)return act(p(a,fill(t("Nothing is logged in {meal} {d}."),{meal:mn,d:when})),t("Open Food"),{"data-tab":"food"});
    var sm=its.reduce(function(o,i){return {k:o.k+num(i.kcal),p:o.p+num(i.p)};},{k:0,p:0});
    p(a,fill(t("{meal} {d}: {p} g of protein and {k} kcal."),{meal:mn,d:when,p:Math.round(sm.p),k:fmtN(Math.round(sm.k))}));
    return l(a,its.slice(0,6).map(function(i){var f=i.fid&&byId(i.fid);return (f?foodName(f):i.n||"")+": "+fill(t("{n} g protein"),{n:Math.round(num(i.p))});}));}
  if(x.k==="enough"){
    var g=S.goals||{},e=eatenToday(today()),pl=Math.round(num(g.p)-e.p),kl=Math.round(num(g.kcal)-e.kcal);if(!num(g.kcal))return null;
    if(!e.kcal){p(a,t("I can't tell yet: nothing is logged today. Tell me what you ate, in your own words, and I'll add it up."));return p(a,fill(t("The day's aim is {k} kcal and {p} g of protein."),{k:fmtN(g.kcal),p:Math.round(num(g.p))}));}
    if(kl<=100&&pl<=10)return p(a,t("Yes, you are there for today, calories and protein both."));
    p(a,fill(t("Not yet: {k} kcal and {p} g of protein to go."),{k:fmtN(Math.max(0,kl)),p:Math.max(0,pl)}));return act(a,t("What should I eat now?"),{"data-chatq":"eat"});}
  if(x.k==="didit"){
    var pl2=planToday(),ex=pl2&&pl2.day&&!pl2.rest?pl2.day.ex.filter(function(e){return musOf(x.m).indexOf(muscleOf(e.name))>=0;}):[],nm=musName(x.m);
    if(ex.length){p(a,fill(t("Then leave it out today and do the rest: {m} wants about two days between hard sessions. That means skipping:"),{m:nm}));l(a,ex.map(function(e){return exName(e.name);}));}
    else p(a,fill(t("Then give {m} today off: it wants about two days between hard sessions."),{m:nm}));
    if(lastFor(x.m)<addDaysISO(today(),-1))n(a,t("It isn't in your log. Add that workout in Training and it counts toward your week."));
    return a;}
  if(x.k==="show"){p(a,t("Here is how it is done, step by step, with the mistakes to avoid."));a.cx=x.x;return act(a,t("How to do it"),{"data-exdetail":x.x});}
  if(x.k==="heavy"){
    var r=null;try{r=recommend(x.x);}catch(z){}
    a.cx=x.x;if(r&&num(r.w)>0){p(a,fill(t("{x}: {w}."),{x:exName(x.x),w:fmtW(r.w)+(r.reps?" × "+r.reps:"")}));return p(a,t("That is worked out from what you did last time. If the first set feels too heavy, take the smallest step down."));}
    p(a,fill(t("{x} isn't in your log yet, so start light: a weight you could lift 12 times, for 8 clean reps."),{x:exName(x.x)}));return p(a,t("Log that set, and from the next workout I choose the weight for you."));}
  if(x.k==="low"){
    var G=goalOf((S.profile||{}).goal),k=num((S.goals||{}).kcal),td=0;try{td=tdee();}catch(z){}if(!k||!td)return null;var d=Math.round((k-td)/10)*10;
    p(a,fill(t(d<-50?"It is {d} kcal under what your body uses in a day (about {m}), because your goal is {g}.":d>50?"It is {d} kcal over what your body uses in a day (about {m}), because your goal is {g}.":"It is about what your body uses in a day ({m}), because your goal is {g}."),{d:fmtN(Math.abs(d)),m:fmtN(Math.round(td/10)*10),g:t(G.label)}));
    p(a,t("The scale is the judge: if it doesn't move as planned in two to three weeks, I'll offer to change the number."));
    return act(a,t("Targets"),{"data-csec":"food","data-cfsub":"targets"});}
  return null;}
export {aDay2, dayAsk, ideas2};
