/* Bunyan — any question about their own log
   Owner, 26 Dec: "the same upgrades that we did for the coach engine could be done for the chat bot".
   The chat knew a fixed list of questions about the log; "which day do I eat most", "how much do I sleep on
   average", "do I walk more on weekends" were not on it. Here a question is not matched against a list: it
   is read as four parts, and any mix of them has an answer.

     m      what is measured     sleep kcal protein carbs fat water steps weight workouts mins volume sets
     stat   what is asked of it  avg max min whichday weekend compare trend count last hit effect sum
     span   over which days      n days back, this or last week or month, one weekday
     on     of what              a muscle, a weekday

   read(f) reads it from the folded text (js/coach/understand.js normalize), or null when it is not one; a
   short follow-up ("and protein?", "last month?") is read into the question before it (prev). work(q) looks
   it up. Only finished days count, a day of food only when it looks whole, and every answer says how many
   days it rests on: too few is said, never guessed. No words of an answer here, and no DOM. */
import {S} from "../state.js";
import {num, today} from "../util.js";
import {addDays, isoWeekday, weekStart, weekStartOf} from "./schedule.js";
import {isActivity} from "../data/activities.js";
import {muscleOfEntry} from "../data/exercises.js";
import {sessionVolume} from "./formulas.js";

/* ---- reading it --------------------------------------------------------------------------- */
var METRIC=[
  ["sleep",/(^| )(sleep\w*|slept|asleep|bedtime|(hours|h) (a|per) night|(short|bad|good) nights?)( |$)|(^| )(ال|ب|بال)?(نوم|نومي|انام|بنام|نمت|بنامهم)( |$)/],
  ["protein",/(^| )proteins?( |$)|بروتين/],
  ["carbs",/(^| )(carbs?|carbohydrates?)( |$)|كارب|كربوهيدرات|نشويات/],
  ["fat",/(^| )(fats|fat (intake|a day|per day)|(eat|ate|eating|get|getting) (much |more |less |enough )?fat|grams of fat)( |$)|(باكل|اكلت|جرام) دهون/],
  ["water",/(^| )(water|drink|drank|drinking|hydrat\w+)( |$)|(^| )(ال)?(مايه|ميه|مياه|بشرب|شربت|اشرب|الماء|ماء)( |$)/],
  ["steps",/(^| )(steps?|walk|walked|walking)( |$)|(^| )(ال)?(خطوه|خطوات|خطواتي|بمشي|مشيت|امشي|المشي)( |$)/],
  ["mins",/(how long|average (length|duration|time)|longest|shortest|minutes?|duration|time do i spend).*(workouts?|sessions?|training|gym)|(workouts?|sessions?) (length|duration|time|(last|lasting|get|got|getting|been) (long|short)\w*|take)|(مده|طول|وقت|بياخد|بتاخد|دقيقه).*(تمرين|التمرين|التمارين|الجيم)|(تمرين|التمرين).*(بياخد|بيقعد|مدته)/],
  ["volume",/(^| )(volume|tonnage|total (weight|kg|kilos)( i| lifted|)|(kg|kilos|weight) (have i |did i |do i |i )?(lift|lifted|moved?))( |$)|(^| )(فوليوم|الفوليوم|حجم التمرين|شيلت كام كيلو|رفعت كام كيلو)( |$)/],
  ["sets",/(^| )(hard )?sets( |$)|(^| )(مجموعه|مجموعات|المجموعات|سيتات)( |$)/],
  ["workouts",/(^| )(work ?outs?|worked out|sessions?|train|trained|training|gym|exercised?|work out)( |$)|(^| )(ب)?(اتمرن|بتمرن|اتمرنت|تمرنت|اتدرب|تدربت|تمرين|التمرين|تمارين|التمارين|تمرينه|تمرينات|الجيم)( |$)/],
  ["weight",/(^| )(weigh|weighed|weigh ins?|weight|body ?weight|scale|kilos|kgs?|heaviest|lightest)( |$)|(^| )(وزني|الوزن|وزنت|الميزان|بوزن)( |$)/],
  ["kcal",/(^| )(calories?|kcals?|cals|eat|eats|ate|eating|eaten|food|intake|overeat\w*)( |$)|(^| )(ال)?(سعرات|سعره|سعر حراري|باكل|اكلت|اكل|اكلي|الاكل|بأكل)( |$)/]];
/* What is asked for rather than looked up: "how much protein do I need", "what should I eat". */
var OUGHT=/(^| )(should|need|needs|needed|must|supposed|recommend\w*|ideal|enough for|minimum|maximum|safe|allowed|have to|good for|benefits?|required|left|remaining|still|before bed|before (a |my )?workout|after (a |my )?workout|calories (in|are in)|protein (in|is in)|can i|could i|if i|plan|goal|target is|want to|wanna|how do i|how to|better to|best time|best way|today s workout|add|log|set|change|remind)( |$)|(^| )(المفروض|محتاج|محتاجه|احتاج|لازم|ينفع|ممكن|عايز|فاضل|باقي|فاضلي|باقيلي|احسن وقت|سجل|ضيف|غير|هدفي|ازاي|لو)( |$)/;
/* "I can only train Monday…", "no gym this week", "explain why you raised it": said, or asked of the coach. In Arabic
   the verb without its ب ("اشرب قد ايه", "انام كام ساعه") asks what one should do, not what one does. */
var SAID=/(^| )(can only|only (train|work ?out)|(?:don ?t|do not) have (a |any )?(gym|equipment)|explain|too much|too many|a lot last|between sets|per muscle|you (increased|raised|lowered|changed|gave)|hotel|fit my)( |$)|اقدر اتمرن|كتير (امبارح|النهارده|اوي)|لكل عضله|بين المجموعات|التمرين ياخد|^ (و|طب )?(انا )?(اشرب|انام|امشي|اكل|ارتاح|اتمرن|اعمل|العب)( \S+){0,2} (كام|قد ايه)/;
/* The words that say it is a question of one's own habit. */
var STAT=[
  ["weekend",/(^| )(on |at |during )?(the )?week ?ends?( |$)|ويك ?اند|عطله|نهايه الاسبوع/],
  ["effect",/(^| )(affects?|affecting|effects?|impacts?|influences?|hurts?|hurting|help|helps|helping|difference|matter|matters|because of|related|link(ed)?|correlat\w+|(when|if|because) i (sleep|slept|eat|ate|drink|drank|walk))( |$)|(^| )(بياثر|بتاثر|ياثر|تاثير|بيفرق|بتفرق|بيفرق معايا|علاقه|بيساعد)( |$)/],
  ["whichday",/(which|what|whats|what is the|on what|on which) (\w+ )?(day|days|weekday)( |$)|day (do|did|of the week|that i|when|i) |(most|least|worst|best|hungriest|laziest) day|(انهي|اني|ايه|اي|انو|اكتر|اقل|احسن|اسوا) (يوم|ايام)|(يوم|ايام) (بيكون|باكل|بنام|بتمرن|ب)/],
  ["last",/(when (did|was|have) .*(last|recent)|last time|how long (ago|since)|how many days since|days since|most recent)|(اخر مره|امتي اخر|من امتي|بقالي قد ايه|اخر يوم)/],
  ["hit",/(^| )(hit|hitting|reach\w*|meet\w*|met|on target|under target|over target|miss|missed|missing|consisten\w+|enough)( |$)|(^| )(بوصل|وصلت|موصل|بحقق|حققت|كفايه|ملتزم)( |$)/],
  ["compare",/(^| )(compare\w*|vs|versus|than (last|the|before|usual)|against (last|the)|difference between (this|last))( |$)|(this|last) (week|month) (and|or|to|with) (this|last|the)|(^| )(قارن|مقارنه|مقابل|عن (الشهر|الاسبوع)|من (الشهر|الاسبوع) اللي فات)( |$)/],
  ["trend",/(^| )(trend\w*|going (up|down)|gone (up|down)|improv\w+|getting (better|worse|more|less|longer|shorter)|over time|chang(ed|ing)|progress(ed|ing)?|increas\w+|decreas\w+|longer|shorter|more or less|up or down|better lately|worse lately|better or worse)( |$)|(^| )(بيزيد|بيقل|بينزل|بيتحسن|اتحسن|اتغير|زاد|قل|بيعلي)( |$)/],
  ["count",/how (many|often)( |$)|number of|(كام مره|كم مره|كم يوم|كم تمرين|كام يوم|كام تمرين|كام مجموعه|كام مجموعات|عدد)/],
  ["sum",/(^| )(total|altogether|in all|all together)( |$)|(^| )(اجمالي|مجموع|كله على بعضه)( |$)/],
  ["avg",/(^| )(avg|average\w*|on average|usually|typical\w*|normally|generally|per (day|night|week)|a (day|night|week)|each (day|night)|every (day|night)|these days|lately)( |$)|how (much|long|many)( [a-z]+){0,2} (do|have|am|did|are|is|was) (i|my|the)|(^| )(متوسط|معدل|عاده|في اليوم|في الليله|كل يوم|يوميا|في الاسبوع|بقي|الايام دي)( |$)|(قد ايه|كام)( |$)/],
  ["max",/(^| )(most|highest|best|longest|biggest|max|maximum|heaviest|record|peak|worst night s? eating)( |$)|(^| )(اكتر|اعلي|اطول|اكبر|احسن|اتقل)( |$)/],
  ["min",/(^| )(least|lowest|worst|shortest|smallest|lightest|fewest)( |$)|(^| )(اقل|اقصر|اسوا|اوطي|اخف)( |$)/]];
var SELF=/(^| )(i|im|i m|my|me|ive|i ve|mine|do i|am i|did i|have i)( |$)|(^| )(انا|بتاعي|بتاعتي|عندي|معايا|ليا)( |$)|(^| )(ب|ا)[\u0600-\u06FF]{2,}( |$)|ي( |$)|ت( |$)/;
var WDS=[["monday|mondays|mon","الاتنين|الاثنين"],["tuesday|tuesdays|tue|tues","التلات|الثلاثاء"],["wednesday|wednesdays|wed","الاربع|الاربعاء"],["thursday|thursdays|thu|thurs","الخميس"],["friday|fridays|fri","الجمعه"],["saturday|saturdays|sat","السبت"],["sunday|sundays|sun","الحد|الاحد"]]
  .map(function(x){return new RegExp("(^| )("+x[0]+"|(يوم )?("+x[1]+"))( |$)");});
var MUS=[["Quads",/(^| )(quads?|thighs?|فخذ|كواد)( |$)/],["Hamstrings",/(^| )(hamstrings?|hams?|خلفيه الفخذ)( |$)/],["Glutes",/(^| )(glutes?|butt|booty|جلوتس|المؤخره|مؤخره)( |$)/],["Calves",/(^| )(calves|calf|سمانه|السمانه)( |$)/],
  ["Chest",/(^| )(chest|pecs?|(ال)?صدر)( |$)/],["Back",/(^| )(back|lats?|(ال)?ضهر|(ال)?ظهر)( |$)/],["Shoulders",/(^| )(shoulders?|delts?|(ال)?(كتف|اكتاف|كتاف))( |$)/],["Biceps",/(^| )(biceps?|باي|بايسبس|البايسبس)( |$)/],["Triceps",/(^| )(triceps?|تراي|ترايسبس|الترايسبس)( |$)/],
  ["Core",/(^| )(abs?|core|(ال)?بطن|كور)( |$)/],["Legs",/(^| )(legs?|leg day|lower body|(ال)?(رجل|رجلين|رجلي|ارجل))( |$)/],["Arms",/(^| )(arms?|(ال)?(دراع|دراعات|ذراع))( |$)/]];
var GROUP={Legs:["Quads","Hamstrings","Glutes","Calves"],Arms:["Biceps","Triceps"]};

function first(l,f){for(var i=0;i<l.length;i++)if(l[i][1].test(f))return l[i][0];return "";}
/* The days asked about, as {from, to, key, n}; key names them for the words. */
function spanOf(f){
  var now=today(),y=addDays(now,-1),m,ws=weekStartOf(now),ms=now.slice(0,8)+"01";
  if(/(^| )(today|النهارده|اليوم|tonight)( |$)/.test(f))return {from:now,to:now,key:"today"};
  if(/(^| )(last night|yesterday|امبارح|ليله امبارح)( |$)/.test(f))return {from:y,to:y,key:"yesterday"};
  if((m=f.match(/(?:last|past|previous|اخر) (\d+) (day|week|month|يوم|ايام|اسبوع|اسابيع|شهر|شهور)/))){var n=+m[1]*(/week|اس/.test(m[2])?7:/month|شه/.test(m[2])?30:1);if(n>0)return {from:addDays(now,-Math.min(n,730)),to:y,key:"n",n:Math.min(n,730)};}
  if(/(^| )(last week|الاسبوع اللي فات|الاسبوع الماضي|اسبوع فات)( |$)/.test(f)&&!/this week/.test(f))return {from:addDays(ws,-7),to:addDays(ws,-1),key:"lastweek"};
  if(/(^| )(this week|الاسبوع ده|الاسبوع دا|هذا الاسبوع|الاسبوع)( |$)/.test(f)&&!/في الاسبوع/.test(f))return {from:ws,to:now,key:"week"};
  if(/(^| )(last month|الشهر اللي فات|الشهر الماضي)( |$)/.test(f)&&!/this month/.test(f)){var e=addDays(ms,-1);return {from:e.slice(0,8)+"01",to:e,key:"lastmonth"};}
  if(/(^| )(this month|الشهر ده|الشهر دا|هذا الشهر)( |$)/.test(f))return {from:ms,to:now,key:"month"};
  if(/(^| )(so far|ever|all time|in total|since (i )?start\w*|overall|من الاول|من ساعه ما بدات|طول الوقت|خالص)( |$)/.test(f))return {from:"0000",to:now,key:"all"};
  if(/(^| )(the past week|past week|last seven days)( |$)/.test(f))return {from:addDays(now,-7),to:y,key:"n",n:7};
  if(/(^| )(the past month|past month|اخر شهر)( |$)/.test(f))return {from:addDays(now,-30),to:y,key:"n",n:30};
  return null;}
function weekend(){return weekStart()===1?[6,7]:[5,6];}
function dayIn(f){for(var i=0;i<7;i++)if(WDS[i].test(f))return i+1;return 0;}
/* Reads a question; prev: the one before it, for a short follow-up. */
function read(f,prev){
  f=" "+String(f||"").replace(/[?؟.,!]/g," ").replace(/\s+/g," ").trim()+" ";
  var m=first(METRIC,f),stat=first(STAT,f),span=spanOf(f),wd=dayIn(f),mus=first(MUS,f),words=f.trim().split(" ").length;
  /* "and protein?", "last month?", "on fridays?": the question before, with that changed. */
  if(prev&&words<=6&&!OUGHT.test(f)&&(m||span||wd||mus||/^(weekend|avg|max|min|trend|count)$/.test(stat))){
    var said=/^ (and|what about|how about|و|طب و|طيب و|وايه عن|for|on|in|last|this|the last|yesterday|اخر) ?/.test(f)||words<=3;
    if(said&&(!stat||stat==="avg"||!m||!SELF.test(f))){
      var q={m:m||prev.m,stat:stat&&!(stat==="avg"&&!/averag|متوسط/.test(f))?stat:prev.stat,span:span||prev.span||null,wd:wd||(m||span?prev.wd||0:0),mus:mus||(m?"":prev.mus||"")};
      if(q.m!==prev.m&&/^(effect)$/.test(q.stat))q.stat="avg";
      return fits(q);}}
  if(/(coffee|قهوه|missed|miss a|skipped|فاتني|فوت)/.test(f)&&stat!=="count")return null;
  if(SAID.test(f)&&!/^ (how|كام)/.test(f))return null;if(/لكل عضله|بين المجموعات|between sets|per muscle/.test(f))return null;
  /* What went in today is the day's own answer (protein, eat, water, steps), with its target. */
  if(span&&span.key==="today"&&/^(kcal|protein|water|steps)$/.test(m)&&!prev)return null;
  if(!m&&!mus)return null;
  if(!m)m=stat==="last"||stat==="count"?"workouts":"";
  if(!m)return null;
  if(/enough/.test(f)?/enough (for|to)|كفايه (ل|عشان)/.test(f):OUGHT.test(f)&&stat!=="whichday"&&stat!=="last")return null;
  /* "How many calories do I eat" asks for the amount; only workouts and sets are counted. */
  if(stat==="count"&&!/^(workouts|sets)$/.test(m)&&!/how many (days|times|nights)|how often|كام (يوم|مره|ليله)/.test(f))stat="avg";
  if(!span&&/(^| )(total|altogether|in all|ever)( |$)|(^| )(اجمالي|من الاول)( |$)/.test(f)&&/^(workouts|sets|volume)$/.test(m))span={from:"0000",to:today(),key:"all"};
  if(!stat)stat=wd||span&&span.key!=="today"?"avg":"";
  if(!stat)return null;
  /* A question with no "I" or "my" in it, and no day named, is about people, not about them. */
  if(!SELF.test(f)&&!span&&!wd&&!/^(whichday|last|weekend)$/.test(stat)&&!(words<=4&&/^ (avg|average|total|متوسط|اجمالي) /.test(f)))return null;
  return fits({m:m,stat:stat,span:span,wd:wd,mus:mus,x:stat==="effect"?effectOf(f,m):""});}
/* "Does my sleep affect my lifts": what is acted on. */
function effectOf(f,m){return /(^| )(lifts?|lifting|strength|stronger|gains?|performance|workouts?|training|weights|bench|squat|deadlift|تمرين|التمرين|تمريني|القوه|قوتي|الاوزان|اوزاني)( |$)/.test(f)?"lifts":/(^| )(weight|fat|losing|scale|وزني|الوزن)( |$)/.test(f)&&m!=="weight"?"weight":"";}
function fits(q){
  if(q.m==="weight"&&/^(hit|whichday|weekend|sum|count|effect)$/.test(q.stat))return q.stat==="count"?Object.assign(q,{stat:"count"}):null;
  if(q.stat==="hit"&&!/^(kcal|protein|carbs|fat|water|steps|sleep|workouts)$/.test(q.m))return null;
  if(q.stat==="effect"&&!(q.x&&/^(sleep|protein|kcal|water|steps)$/.test(q.m)))return null;
  if(q.mus&&/^(sleep|kcal|protein|carbs|fat|water|steps|weight|mins)$/.test(q.m))q.mus="";
  return q;}

/* ---- looking it up ------------------------------------------------------------------------ */
function r1(x){return Math.round(x*10)/10;}
function mean(l){return l.length?l.reduce(function(a,b){return a+b;},0)/l.length:0;}
function gap(a,b){return Math.round((Date.parse(b)-Date.parse(a))/864e5);}
function eaten(r){var o={kcal:0,protein:0,carbs:0,fat:0,n:0};Object.keys(r.meals||{}).forEach(function(q){var l=(r.meals[q]&&r.meals[q].items)||[];if(l.length)o.n++;l.forEach(function(i){o.kcal+=num(i.kcal);o.protein+=num(i.p);o.carbs+=num(i.c);o.fat+=num(i.f);});});return o;}
var FOOD={kcal:1,protein:1,carbs:1,fat:1};
function setsIn(s,mus){var want=mus?GROUP[mus]||[mus]:null,n=0;(s.entries||[]).forEach(function(e){if(isActivity(e.name)||want&&want.indexOf(muscleOfEntry(e))<0)return;(e.sets||[]).forEach(function(x){if(!x.wu)n++;});});return n;}
/* The days that have it: [{d, v}], oldest first. Food: whole days only; part: how many were left out. */
function series(m,from,to,mus){
  var out=[],part=0,now=today(),g=S.goals||{};
  if(/^(workouts|mins|volume|sets)$/.test(m)){
    var by={};(S.sessions||[]).forEach(function(s){if(s.date<from||s.date>to)return;var n=setsIn(s,mus);if(mus&&!n)return;
      var v=m==="workouts"?1:m==="mins"?Math.round(num(s.activeMs)/6e4):m==="volume"?sessionVolume(s):n;if(!v)return;
      if(m==="mins")out.push({d:s.date,v:v});else by[s.date]=(by[s.date]||0)+(m==="workouts"&&by[s.date]?0:v);});
    if(m!=="mins")Object.keys(by).forEach(function(d){out.push({d:d,v:by[d]});});}
  else if(m==="weight")(S.body||[]).forEach(function(b){if(num(b.weight)&&b.date>=from&&b.date<=to)out.push({d:b.date,v:num(b.weight)});});
  else Object.keys(S.days||{}).forEach(function(d){if(d<from||d>to)return;var r=S.days[d]||{};
    if(FOOD[m]){var e=eaten(r);if(!e.n)return;if(from!==to&&(d===now||e.n<2||e.kcal<num(g.kcal)*.6)){part++;return;}out.push({d:d,v:e[m]});}
    else if(num(r[m])&&(d!==now||m==="sleep"||from===to))out.push({d:d,v:num(r[m])});});
  out.sort(function(a,b){return a.d<b.d?-1:1;});out.part=part;return out;}
function goalFor(m){var g=S.goals||{};return m==="kcal"?num(g.kcal):m==="protein"?num(g.p):m==="carbs"?num(g.c):m==="fat"?num(g.f):m==="water"?num(g.water):m==="steps"?num(g.steps):m==="sleep"?7:m==="workouts"?num((S.profile||{}).days):0;}
/* A day that did what was wanted of it: food within a tenth, the rest at the target or over. */
function good(m,v,g){return m==="kcal"||m==="carbs"||m==="fat"?Math.abs(v-g)<=g*.1:v>=g*(m==="sleep"?1:.95);}
/* The first day of the log this has. */
function began(m,mus){var l=series(m,"0000",today(),mus);if(l.length||!FOOD[m])return l.length?l[0].d:"";
  /* Food on record, though no day of it whole: not the same as nothing (31 Dec: "nothing logged yet", after two weeks of logging). */
  return Object.keys(S.days||{}).filter(function(d){return eaten(S.days[d]||{}).n;}).sort()[0]||"";}
/* {q, kind, …what the words need}: kind "none" nothing logged; "few" too little to say; else the stat. */
function work(q){
  var now=today(),y=addDays(now,-1),m=q.m,ev=/^(workouts|mins|volume|sets)$/.test(m),sp=q.span,from=sp?sp.from:addDays(now,ev?-56:-28),to=sp?sp.to:ev?now:y,g=goalFor(m);
  var all=began(m,q.mus);if(!all)return {q:q,kind:"none"};
  if(from<all)from=all;
  var l=series(m,from,to,q.mus);if(q.wd)l=l.filter(function(x){return isoWeekday(x.d)===q.wd;});
  var o={q:q,kind:q.stat,from:from,to:to,n:l.length,part:l.part||0,goal:g,wd:q.wd,span:sp,list:l,latest:null};
  if(q.stat==="last"){
    var h=series(m,"0000",now,q.mus);if(q.wd)h=h.filter(function(x){return isoWeekday(x.d)===q.wd;});if(!h.length)return {q:q,kind:"none"};
    o.latest=h[h.length-1];o.ago=gap(o.latest.d,now);return o;}
  if(!l.length&&!(ev&&/^(count|avg|sum|hit)$/.test(q.stat)))return Object.assign(o,{kind:l.part?"partial":"few",have:series(m,"0000",now,q.mus).length});
  o.weeks=Math.max(1,(gap(from,to)+1)/7);
  if(q.stat==="count"||m==="workouts"&&/^(avg|sum|trend|max|min|hit)$/.test(q.stat)){
    o.kind="count";o.total=m==="sets"?l.reduce(function(a,x){return a+x.v;},0):l.length;o.perWk=r1(o.total/o.weeks);
    if(m!=="workouts"&&m!=="sets")o.kind=q.stat==="count"?"days":q.stat;
    if(m==="workouts"&&(!sp||gap(from,to)>=13)){var c=halves(m,from,to,q.mus);o.was=c&&c.a.length+c.b.length>=4?[c.a.length,c.b.length]:null;}
    return o;}
  if(m==="sets"&&q.stat==="avg"||m==="volume"&&q.stat==="avg"){o.total=l.reduce(function(a,x){return a+x.v;},0);o.perWk=o.total/o.weeks;o.kind="perweek";return o;}
  if(q.stat==="sum"){o.total=l.reduce(function(a,x){return a+x.v;},0);return o;}
  o.avg=mean(l.map(function(x){return x.v;}));if(g)o.hit=l.filter(function(x){return good(m,x.v,g);}).length;
  if(q.stat==="avg"||q.stat==="hit"){if(sp&&sp.from===sp.to)o.kind="day";return o;}
  if(q.stat==="max"||q.stat==="min"){o.at=l.slice().sort(function(a,b){return q.stat==="max"?b.v-a.v:a.v-b.v;})[0];if(l.length<2)o.kind="day";
    o.flat=Math.abs(l.reduce(function(a,x){return Math.max(a,x.v);},-1e9)-l.reduce(function(a,x){return Math.min(a,x.v);},1e9))<=Math.max(1e-6,o.avg*.02);return o;}
  if(q.stat==="whichday"||q.stat==="weekend"){
    if(!sp){l=series(m,addDays(now,-56)<all?all:addDays(now,-56),to,q.mus);o.n=l.length;o.from=l.length?l[0].d:from;}
    var by={};l.forEach(function(x){var w=isoWeekday(x.d);(by[w]=by[w]||[]).push(x.v);});
    if(q.stat==="weekend"){var we=weekend(),A=[],B=[];l.forEach(function(x){(we.indexOf(isoWeekday(x.d))>=0?A:B).push(x.v);});
      if(m==="workouts"){o.a=A.length;o.b=B.length;o.we=we;o.counted=true;return o;}
      if(A.length<3||B.length<4)return Object.assign(o,{kind:"few",have:l.length});o.a=mean(A);o.b=mean(B);o.we=we;return o;}
    if(ev&&m!=="mins"){o.days=Object.keys(by).map(function(w){return {w:+w,v:by[w].length};}).sort(function(a,b){return b.v-a.v;});o.counted=true;return o;}
    o.days=Object.keys(by).filter(function(w){return by[w].length>=2;}).map(function(w){return {w:+w,v:mean(by[w]),n:by[w].length};}).sort(function(a,b){return b.v-a.v;});
    if(o.days.length<4)return Object.assign(o,{kind:"few",have:l.length});
    o.flat=o.days[0].v-o.days[o.days.length-1].v<mean(o.days.map(function(x){return x.v;}))*.08;return o;}
  if(q.stat==="trend"||q.stat==="compare"){
    var h2=q.stat==="compare"&&(!sp||/week|month/.test(sp.key))?pairs(m,sp,q.mus,q.f):halves(m,sp?from:addDays(now,-56)<all?all:addDays(now,-56),to,q.mus);
    if(!h2||h2.a.length<2||h2.b.length<2)return Object.assign(o,{kind:"few",have:l.length});
    var A2=h2.a.map(function(x){return x.v;}),B2=h2.b.map(function(x){return x.v;});
    o.a=/^(volume|sets)$/.test(m)?A2.reduce(function(a,b){return a+b;},0):mean(A2);o.b=/^(volume|sets)$/.test(m)?B2.reduce(function(a,b){return a+b;},0):mean(B2);o.names=h2.names||null;o.na=A2.length;o.nb=B2.length;o.each=h2.each;
    o.flat=Math.abs(o.b-o.a)<Math.abs(o.a)*(m==="weight"?.004:.05);return o;}
  if(q.stat==="effect")return effect(o,q);
  return o;}
/* The span cut in two, older first. */
function halves(m,from,to,mus){var n=gap(from,to)+1;if(n<8)return null;var mid=addDays(from,Math.floor(n/2)),l=series(m,from,to,mus);
  return {a:l.filter(function(x){return x.d<mid;}),b:l.filter(function(x){return x.d>=mid;}),each:Math.floor(n/2)};}
/* This week or month beside the one before it, over as many days as this one has had. */
function pairs(m,sp,mus){
  var now=today(),mo=sp&&/month/.test(sp.key),s1=mo?now.slice(0,8)+"01":weekStartOf(now),k=gap(s1,now),s0=mo?addDays(s1,-1).slice(0,8)+"01":addDays(s1,-7);
  var e0=addDays(s0,k)<s1?addDays(s0,k):addDays(s1,-1),names=mo?["lastmonth","month"]:["lastweek","week"];
  /* A week or month that has hardly begun says little: the two finished ones before it instead. */
  if(k<3){var p1=s0,p0=mo?addDays(p1,-1).slice(0,8)+"01":addDays(p1,-7);return {a:series(m,p0,addDays(p1,-1),mus),b:series(m,p1,addDays(s1,-1),mus),names:mo?["monthbefore","lastmonth"]:["weekbefore","lastweek"]};}
  return {a:series(m,s0,e0,mus),b:series(m,s1,now,mus),names:names};}
/* What one thing does to the lifts, or to the scale. Only sleep has a tested reading (engine/learn.js,
   given by the caller); here, whether the log could show it at all: the same every day shows nothing. */
function effect(o,q){
  var v=o.list.map(function(x){return x.v;}),a=mean(v),sd=Math.sqrt(mean(v.map(function(x){return (x-a)*(x-a);})));
  o.same=o.n>=8&&sd<a*.08;o.enough=o.n>=14;return o;}

export {goalFor, GROUP, read, series, weekend, work};
