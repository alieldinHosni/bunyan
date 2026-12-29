/* Bunyan — the coach's answers: the questions people ask about themselves that no fixed answer had
   (owner, 26 Dec; found by other models talking to the chat): am I getting stronger, what did I weigh then,
   how much have I lost, when will I get there, did I train today, which days do I train, what do I usually
   eat, which meal is the weakest, how long is my streak, what do I do most.
   selfOf(f) → {k, …} or null; aSelf answers it from the log. */
import {noCut} from "../../data/goals.js";
import {t, tm} from "../../i18n/dict.js";
import {act, fill, l, list, n, p} from "./kit.js";
import {S, split} from "../../state.js";
import {fmtW} from "../../units.js";
import {fmtN, num, pretty, today} from "../../util.js";
import {exName, planName} from "../../i18n/exnames.js";
import {isActivity} from "../../data/activities.js";
import {muscleOfEntry} from "../../data/exercises.js";
import {addDays, isoWeekday, wdName} from "../../engine/schedule.js";
import {planOn} from "../../engine/dayplan.js";
import {dayMins} from "../../engine/blocks.js";
import {weekRun, weighIns, weightTrend} from "../../engine/stats.js";
import {lastWeight} from "../../engine/formulas.js";
import {e1rmTrend} from "../../coach/strength.js";
import {whyLifts} from "../../engine/reason.js";
import {INFO} from "../../engine/coachinfo.js";
import {mealName} from "../../engine/meals.js";
import {work} from "../../engine/logq.js";
import {aStrong} from "./ans-training.js";
import {foodName, FOODDB} from "../../engine/nutrition.js";

function gap(a,b){return Math.round((Date.parse(b)-Date.parse(a))/864e5);}
var AGO=/(?:(\d+|a|one|two|three|six|شهر|اسبوع|سنه) ?(day|week|month|year|days|weeks|months|years|ايام|يوم|اسابيع|شهور)? ago)|(?:من (\d+ )?(يوم|ايام|يومين|اسبوع|اسبوعين|اسابيع|شهر|شهرين|شهور|سنه))/;
/* How many days back "a month ago", "3 weeks ago", "من شهرين", "last month" is. */
function agoDays(f){
  if(/when i (start|began|join)|at the (start|beginning)|(^| )(starting|start) weight|to start with|لما بدات|في الاول|اول ما بدات/.test(f))return -1;
  if(/last month|الشهر اللي فات/.test(f))return 30;if(/last week|الاسبوع اللي فات/.test(f))return 7;if(/last year/.test(f))return 365;if(/yesterday|امبارح/.test(f))return 1;
  var m=f.match(/(\d+|a|one|two|three|six) (day|week|month|year)s? (ago|back)/);
  if(m)return (parseInt(m[1],10)||{a:1,one:1,two:2,three:3,six:6}[m[1]])*{day:1,week:7,month:30,year:365}[m[2]];
  m=f.match(/من (\d+ )?(يومين|يوم|ايام|اسبوعين|اسبوع|اسابيع|شهرين|شهر|شهور|سنه)( |$)/);
  if(m)return (parseInt(m[1],10)||1)*(/يومين/.test(m[2])?2:/يوم|ايام/.test(m[2])?1:/اسبوعين/.test(m[2])?14:/اس/.test(m[2])?7:/شهرين/.test(m[2])?60:/شه/.test(m[2])?30:365);
  return 0;}
var MEALQ=[["Breakfast",/breakfast|فطار|افطر|بفطر/],["Lunch",/lunch|غدا|اتغدي|بتغدي/],["Dinner",/dinner|supper|عشا|اتعشي|بتعشي/],["Snacks",/snack|سناك/]];
function selfOf(f,R){
  f=" "+String(f||"").replace(/[?؟.!,]/g," ").replace(/\s+/g," ").trim()+" ";
  var m;
  /* "Which lift improved the most", "my worst lift"; "how long has my bench been stuck". */
  var rk=/ (which|what|whats) (lift|lifts|exercise|exercises|one)( \S+){0,3} (improved|improving|progressed|grew|gone up|got better|up)( the)? (most|least|best)? | (which|what|whats) (is |are |was )?(my |the )?(most|least) improved | (which|what|whats) (lift|exercise|one)( is| are)?( the| my)? (worst|weakest|slowest|behind|lagging|stuck) | (whats|what is|which is) (my |the )(worst|weakest|slowest) (lift|exercise)|(انهي|ايه|اي) (اكتر |اقل )?(تمرين|تمارين) (اكتر |اقل )?(اتحسن|زاد|اتطور|واقف|ضعيف)|(اسوا|اضعف|اوحش|احسن|اقوي) تمرين (عندي|ليا|بتاعي)/.exec(f);
  if(rk)return {k:"rank",w:/least|worst|weakest|slowest|behind|lagging|stuck|اقل|واقف|ضعيف|اسوا|اضعف|اوحش/.test(rk[0])?"least":"most"};
  if(R&&R.entities&&R.entities.exercise[0]&&R.entities.exercise[0].name&&/(how long|since when|when did).*(stuck|plateau\w*|stop\w*|stall\w*|not moving|same weight)|(من امتي|بقاله قد ايه|بقالي قد ايه).*(ثابت|واقف|مش بيزيد)/.test(f))return {k:"stucksince",ex:R.entities.exercise[0].name};
  if(/since when (have|am|are) .*(stuck|plateau|not moving)|how long (have|am) i (been )?(stuck|plateau\w*)|(من امتي|بقالي قد ايه) .*(ثابت|واقف)/.test(f))return {k:"stronger"};
  if(/ (am i|have i|did i|are my lifts|is my strength|im i|i) (getting|got|gotten|become|became|going|any|been getting|getting any)? ?(any )?(stronger|weaker) | (my )?(strength|lifts?) (going|been going|getting|gone|are|is|still|really)? ?(up|down|better|stuck|improv\w+|progress\w*) | am i (progressing|improving|making progress)( in the gym| with my lifts| lifting|) $| (did|have) (my|i) .*(strength|lifts?) (improve\w*|increase\w*|go up|gone up) |(بقيت|انا|بقي) (اقوي|اضعف)|قوتي (بتزيد|زادت|بتقل|قلت)|اوزاني (بتزيد|زادت|واقفه)/.test(f)&&!/ (how (do|can|to)|want|goal|get stronger|should) /.test(f))return {k:"stronger",cmp:/last month|month ago|الشهر/.test(f)};
  if(/ (when|how long|how many (weeks|months|days)) .*(reach|hit|get to|be|weigh|until|till|to) .*\d{2,3}( ?kgs?| ?kilos?| ?lbs?|) |(امتي|قد ايه|كام) .*(اوصل|هوصل|ابقي|هبقي).*\d{2,3}|\d{2,3} .*(امتي|هوصل)/.test(f)&&(m=f.match(/(\d{2,3}(?:\.\d)?)(?: ?(kgs?|kilos?|lbs?|pounds|كيلو|ك))? /))&&!/(min|minute|days? a week|reps?|sets?|دقيقه)/.test(f)&&!(R&&R.entities&&R.entities.exercise.length))return {k:"eta",to:+m[1],lb:/lb|pound/.test(m[2]||"")};
  if(/ (how much (weight |kilos? |kg )?(have|did|do|had) i (\S+ )?(lost|lose|dropped|drop|gained|gain|put on|down|up)|how (many (kilos|kgs?|pounds|lbs)|much) (have|did) i (lost|lose|dropped|drop|gained|gain)|total weight (loss|lost|gain)|how much (lighter|heavier) am i|have i (lost|gained|dropped) (any |much |some )?(weight|kilos|kg|fat)|(did|have) i los[et] (any )?weight|weight (lost|loss) so far) |(خسيت|نزلت|زدت|خسيت كام|نزلت كام) .*(كام|قد ايه|وزن|كيلو)|(كام|قد ايه) .*(خسيت|نزلت|زدت)/.test(f))return {k:"change",ago:agoDays(f)};
  if(/ (what|how much|how heavy) (did|was|were) (i|my) .*(weigh\w*|weight) | what was my (starting |start |first )?weight |(وزني كان|كان وزني|كنت وازن|كنت كام)/.test(f)&&(m=agoDays(f)))return {k:"weighed",ago:m};
  if(/ (whats|what is|how much is|tell me|show me) my (current |latest |last |)(body ?)?weight( now| today|) $| how much do i weigh( now| today| right now|) $| (انا )?وزني (كام|ايه)( دلوقتي| النهارده|) $| (انا )?وازن كام |(عندي|وزني) (كام|كم) كيلو/.test(f))return {k:"weighed",ago:0};
  if(/ (whats|what is|calculate|tell me) my bmi | my bmi | bmi بتاعي|مؤشر كتله/.test(f))return {k:"bmi"};
  if(/ (did|have) i (train\w*|work\w* out|workout|done (my|a) workout|go to the gym|exercise\w*) (today|yet)( today|) | (اتمرنت|تمرنت) (انا )?النهارده /.test(f))return {k:"didtoday"};
  if(/ (which|what) days? (do|am|should|will) i (\S+ )?(train|work ?out|lift|go|training|working out|lifting|in the gym)|(what|whats|show me) (is )?my (training |workout |weekly |gym )?(schedule|split|week look)|when (is|are) my (next )?(workout|session|training day)s? |whens my next (workout|session)|next (workout|session|training day) (when|is when)|(what|which) (day|days) (is|are) (my )?(leg|push|pull|upper|lower|chest|back|arm)s? (day|workout)|(ايام|امتي) (التمرين|تمريني|التمرين الجاي)|بتمرن (انهي|اي) ايام|جدولي/.test(f))return {k:"schedule"};
  if((m=MEALQ.filter(function(x){return x[1].test(f);})[0])&&/ (usually|normally|typically|always|most|often) |عاده|دايما|غالبا/.test(f)&&/ (have|eat|do i|my|باكل|بفطر|بتغدي|بتعشي) |(باكل|بفطر|بتغدي|بتعشي)/.test(f))return {k:"usual",meal:m[0]};
  if(/ (what (do|food) (do )?i (eat|have) (the )?most|most eaten|(what|which) foods? (do )?i eat (the )?(most|usually|often)|what do i (usually|normally|mostly) eat) |اكتر (اكل|حاجه) (باكلها|باكله|بحبها)/.test(f))return {k:"usual",meal:""};
  if(/ (which|what|whats|whats my) (\S+ )?meal .*(least|lowest|low|worst|weak\w*|problem|less|most|highest|biggest|best)| (worst|weakest|biggest|best|lowest) meal | meal (has|have|is|with) (the )?(least|lowest|worst|most)|(انهي|اي|اني) وجبه|(اقل|اكتر|اسوا|اضعف) وجبه/.test(f))return {k:"mealof",m:/protein|بروتين/.test(f)?"p":/calor|kcal|biggest|سعر/.test(f)?"k":/worst|weak|problem|اسوا|اضعف/.test(f)?"p":"p",hi:/most|highest|biggest|best|اكتر/.test(f)};
  if(!/ (can|should|could|ok to|ينفع) /.test(f)&&/ streak| (in a row|weeks straight|weeks kept) |(كام|عدد) اسبوع (ورا بعض|ملتزم)|ستريك/.test(f)&&/ (my|i|whats|how|بقالي|ملتزم) |ستريك/.test(f))return {k:"streak"};
  if(/ how (consistent|committed|regular|disciplined) (have i been|am i|was i|i am|ive been)|am i (being )?(consistent|sticking)|did i miss (any|a|some)|have i (missed|skipped)|how many (workouts|sessions|days) (did|have) i (miss|missed|skip|skipped)|(which|what) day do i (usually |always |mostly )?(skip|miss)|(فوت|فاتني) (كام|تمارين)|انا ملتزم/.test(f))return {k:"kept",day:/which|what day/.test(f)};
  if(/ (what|which|whats) (\S+ )?(exercise|lift|movement)s? (do|did|have|ive|i) (i )?(do|done|did)?( the)? ?(most|the most|more)|most (done|trained|frequent) (exercise|lift)|اكتر تمرين (بعمله|عملته|بلعبه)/.test(f))return {k:"most",of:"ex"};
  if(/ (what|which|whats|whats my) (\S+ )?(muscles?|body ?part)s? .*(most|least|weakest|neglect\w*|ignor\w*|lagging|strongest|weak|behind)| (weakest|most trained|least trained|lagging|neglected|strongest) (muscles?|body ?part|point)| am i (neglecting|ignoring|skipping) any|(اكتر|اقل|اضعف) عضله|عضله (ضعيفه|مهمله)/.test(f))return {k:"most",of:/least|weak|neglect|ignor|lagging|behind|skipping|اقل|اضعف|ضعيفه|مهمله/.test(f)?"low":"mus"};
  if(/ (what|whats|which) (is |are )?(my )?(best|heaviest|strongest|biggest|top) (lifts?|set|exercise|weight (i )?ever lifted|weight (ive |i )?lifted|pr)| (heaviest|most) (weight )?(ive|i|i have) (ever )?(lifted|done)|my (prs|records|personal bests?|best lifts?) |اعلي وزن (شلته|رفعته)|اقوي (رفعه|تمرين) (عندي|ليا)/.test(f)&&!(R&&R.entities&&R.entities.exercise.some(function(z){return z.name;})))return {k:"best"};
  if(/ (whats|what is|my) (the )?(average |avg )?rpe |how hard (do|have|did) i (train|push|been)/.test(f)&&/ (my|i) /.test(f)&&!/should/.test(f))return {k:"rpe"};
  var ex1=R&&R.entities&&R.entities.exercise[0];
  if(ex1&&ex1.name&&/ (whats|what is|how much|how heavy|where is) (is |was )?(my|do i|did i|can i|am i|i) .*( at | at$|now|max|lift|press|bench|squat|pull|do|doing)|(انا )?(عامل|شايل|بشيل|برفع|بعمل) (ايه|كام|قد ايه)/.test(f)&&!/should|last (week|month)|today|need|sets|reps|warm/.test(f))return {k:"lift",name:ex1.name};
  if(!/ (اللي فات|last|yesterday) /.test(f)&&/ (whats|what|how) .*(happens?|goes|wrong|different|do i do|compare|like) .*(on|my) (mon|tues|wednes|thurs|fri|satur|sun)days?| (compare|look at) my (mon|tues|wednes|thurs|fri|satur|sun)days?|(ايه|ماله|مال) .*(يوم )(الجمعه|السبت|الحد|الاتنين|التلات|الاربع|الخميس)|المشكله في (يوم )?(الجمعه|السبت|الحد|الاتنين|التلات|الاربع|الخميس)/.test(f))return {k:"weekday",d:wdIn(f)};
  return null;}
var WDX=[/mon|الاتنين/,/tue|التلات/,/wed|الاربع/,/thu|الخميس/,/fri|الجمعه/,/sat|السبت/,/sun|الحد/];
function wdIn(f){for(var i=0;i<7;i++)if(WDX[i].test(f))return i+1;return 0;}

function weights(){return weighIns().map(function(x){return {d:x.date,w:num(x.weight)};});}
function near(l,iso){return l.slice().sort(function(a,b){return Math.abs(gap(a.d,iso))-Math.abs(gap(b.d,iso));})[0];}
function none(a,s,sheet){p(a,s);return sheet?act(a,t("Log weight"),{"data-sheet":"weigh"}):act(a,t("Open Training"),{"data-tab":"train"});}
/* The program's lifts, and how each has moved over ten weeks. */
function moves(){
  var by={};(S.sessions||[]).forEach(function(s){if(gap(s.date,today())>70)return;(s.entries||[]).forEach(function(e){if(!isActivity(e.name)&&(e.sets||[]).length)by[e.name]=(by[e.name]||0)+1;});});
  var o={up:[],flat:[],down:[],n:0};
  Object.keys(by).filter(function(x){return by[x]>=3;}).forEach(function(nm){var tr=e1rmTrend(S.sessions,nm,INFO,{today:today()});if(tr.direction==="insufficient"||!tr.weeks.length)return;o.n++;
    var w0=tr.weeks[0].best,x={n:nm,by:by[nm],a:w0,b:tr.latest,flat:tr.flatWeeks};(tr.fallingWeeks>=2?o.down:tr.flatWeeks>=3?o.flat:o.up).push(x);});
  ["up","flat","down"].forEach(function(k){o[k].sort(function(a,b){return b.by-a.by;});});return o;}
function aSelf(a,q,it){
  var x=it.self,now=today(),ws,d;
  switch(x.k){
    case "rank":
      var o2=moves(),A2=o2.up.concat(o2.flat,o2.down);if(!A2.length)return none(a,t("Not enough in your log yet: I need the same lift on three different weeks to see which way it goes."));
      var pct2=function(z){return z.a?Math.round((z.b/z.a-1)*100):0;};A2.sort(function(u,v){return x.w==="most"?pct2(v)-pct2(u):pct2(u)-pct2(v)||v.flat-u.flat;});
      var sg=function(z){var c=pct2(z);return c?(c>0?"+":"−")+Math.abs(c)+"%":t("the same");};
      p(a,fill(t(x.w==="most"?"{x}, by the most: {c} over the last ten weeks.":"{x} is the slowest: {c} over the last ten weeks."),{x:exName(A2[0].n),c:sg(A2[0])}));
      if(A2.length>1)p(a,t("After it:"));l(a,A2.slice(1,4).map(function(z){return exName(z.n)+": "+sg(z);}));
      n(a,t("By your estimated max on each lift, first week against latest."));return a;
    case "stucksince":
      var o3=moves(),z3=o3.up.concat(o3.flat,o3.down).filter(function(z){return z.n===x.ex;})[0];if(!z3){var kin=o3.up.concat(o3.flat,o3.down).filter(function(z){return z.n.split(" ").slice(-2).join(" ")===x.ex.split(" - ")[0].split(" ").slice(-2).join(" ");})[0];if(!kin)return p(a,fill(t("{x} isn't in your log for the last weeks, so I can't tell."),{x:exName(x.ex)}));z3=kin;x.ex=kin.n;}
      if(!(z3.flat>=3))return p(a,fill(t("{x} isn't stuck: your last new best on it is less than three weeks old."),{x:exName(x.ex)}));
      p(a,fill(t("{x}: no new best for about {w} weeks."),{x:exName(x.ex),w:Math.round(z3.flat)}));return act(a,t("Why?"),{"data-chatsay":t("why isn't it going up?")});
    case "stronger":
      var o=moves();if(!o.n)return none(a,t("Not enough in your log yet: I need the same lift on three different weeks to see which way it goes."));
      var pc=function(z){return z.a?Math.round((z.b/z.a-1)*100):0;},line=function(z){var c=pc(z);return exName(z.n)+": "+(c?(c>0?"+":"−")+Math.abs(c)+"%":t("the same"));};
      if(o.up.length>=o.flat.length+o.down.length){p(a,fill(t("Yes: {k} of your {n} lifts are going up over the last ten weeks."),{k:o.up.length,n:o.n}));l(a,o.up.slice(0,4).map(line));if(o.flat.length)p(a,fill(t("Not moving for three weeks or more: {l}."),{l:list(o.flat.slice(0,3).map(function(z){return exName(z.n);}))}));}
      else{var st=o.flat.concat(o.down),f0=o.flat.length?Math.round(o.flat.map(function(z){return z.flat;}).sort(function(a,b){return a-b;})[Math.floor(o.flat.length/2)]):0;
        p(a,o.down.length>o.flat.length?fill(t("Not lately: {k} of your {n} lifts have gone down."),{k:o.down.length,n:o.n}):fill(t("You did, and then it stopped: {k} of your {n} lifts have had no new best for about {w} weeks."),{k:st.length,n:o.n,w:f0}));
        l(a,st.slice(0,4).map(line));var r=null;try{r=whyLifts();}catch(e){}if(r&&r.top){a.rz={about:"lifts",name:r.main};act(a,t("Why?"),{"data-chatsay":t("why isn't it going up?")});}}
      n(a,t("By your estimated max on each lift, first week against latest."));return a;
    case "weighed":case "change":
      ws=weights();if(!ws.length)return none(a,t("No weigh-ins yet. Weigh in a few mornings a week, before eating, and in two weeks I can read your trend."),1);
      var last=ws[ws.length-1],first=ws[0];
      if(x.k==="weighed"&&x.ago===0){p(a,fill(t("{w}, weighed on {d}."),{w:fmtW(last.w),d:pretty(last.d)}));var tr0=weightTrend();if(tr0)p(a,Math.abs(tr0.perWk)<.1?t("It has been steady."):fill(t(tr0.perWk<0?"It is going down about {k} a week.":"It is going up about {k} a week."),{k:fmtW(Math.round(Math.abs(tr0.perWk)*10)/10)}));a.lq={m:"weight",stat:"trend"};return a;}
      d=x.ago>0?addDays(now,-x.ago):first.d;var at=x.ago>0?near(ws,d):first;
      if(ws.length<2){p(a,fill(t("One weigh-in so far: {w} on {d}. A few more and I can say how it moves."),{w:fmtW(last.w),d:pretty(last.d)}));return act(a,t("Log weight"),{"data-sheet":"weigh"});}
      if(x.ago>0&&Math.abs(gap(at.d,d))>14){p(a,fill(t("Your log does not go back that far. The first weigh-in is {w} on {d}."),{w:fmtW(first.w),d:pretty(first.d)}));at=first;}
      else p(a,fill(t("{w} on {d}."),{w:fmtW(at.w),d:pretty(at.d)}));
      var df=Math.round((last.w-at.w)*10)/10,wk=Math.max(1,Math.round(gap(at.d,last.d)/7));
      p(a,Math.abs(df)<.3?fill(t("Now {w}: the same, {n} weeks later."),{w:fmtW(last.w),n:wk}):fill(t(df<0?"Now {w}: {k} lighter, over {n} weeks.":"Now {w}: {k} heavier, over {n} weeks."),{w:fmtW(last.w),k:fmtW(Math.abs(df)),n:wk}));
      a.lq={m:"weight",stat:"trend"};return a;
    case "eta":
      var to=x.lb||S.prefs&&S.prefs.unit==="lb"?Math.round(x.to*.4536*10)/10:x.to,cw=lastWeight()||num(S.profile.weight),tr=weightTrend();
      if(!cw)return none(a,t("I need your weight first. Log it and ask me again."),1);
      if(Math.abs(cw-to)<.3){p(a,fill(t("You are there: {w}."),{w:fmtW(cw)}));return a;}
      var mw=num(S.profile.height)?18.5*Math.pow(S.profile.height/100,2):0;
      if(to<cw&&mw&&to<mw){p(a,fill(t("I won't plan for {w}: at your height that is under a healthy weight."),{w:fmtW(to)}));return a;}
      var need=to-cw,per=tr?tr.perWk:0;
      if(!tr){p(a,fill(t("You are {k} away, at {w} now. I can't give a date yet: it takes four weigh-ins over two weeks to know your pace."),{k:fmtW(Math.round(Math.abs(need)*10)/10),w:fmtW(cw)}));return act(a,t("Log weight"),{"data-sheet":"weigh"});}
      if(Math.abs(per)<.05||need*per<0){p(a,fill(t(Math.abs(per)<.05?"At this pace, not: your weight is not moving. You are at {w}, {k} away.":"At this pace, not: your weight is going the other way. You are at {w}, {k} away."),{w:fmtW(cw),k:fmtW(Math.round(Math.abs(need)*10)/10)}));
        p(a,fill(t("At a sensible pace it would take about {n} weeks once it starts to move."),{n:Math.round(Math.abs(need)/(need<0?cw*.006:cw*.0025))}));act(a,t("Why is it not moving?"),{"data-chatsay":t("why is my weight not moving?")});a.lq={m:"weight",stat:"trend"};return a;}
      var wks=Math.ceil(Math.abs(need/per));p(a,wks>104?t("At this pace it would take years: too slow to put a date on."):fill(t("At your pace of the last four weeks, about {n} weeks: around {d}."),{n:wks,d:pretty(addDays(now,wks*7))}));
      n(a,t("An estimate: weight slows down as you get closer."));act(a,t("Set a goal weight"),{"data-tab":"coach"});return a;
    case "bmi":
      var h=num(S.profile.height)/100,bw=lastWeight()||num(S.profile.weight);if(!h||!bw)return none(a,t("I need your weight first. Log it and ask me again."),1);
      p(a,fill(t("Your BMI is {b}. The healthy range for adults is 18.5 to 25."),{b:Math.round(bw/h/h*10)/10}));p(a,t("It can't tell muscle from fat, so I don't plan by it. Your waist, your trend and your lifts say more."));return a;
    case "didtoday":
      var td=(S.sessions||[]).filter(function(s){return s.date===now;}),pl=planOn(split(),now);
      if(S.active){p(a,t("You are in it now: the workout is still open."));return act(a,t("Resume workout"),{"data-tab":"train"});}
      if(td.length){p(a,fill(t("Yes: {d}, {n} exercises."),{d:planName(td[0].dayName||t("Workout")),n:td[0].entries.length}));return act(a,t("View session"),{"data-openday":now});}
      p(a,t("Not yet today.")+" "+(pl.rest||!pl.day?t("It is a rest day, so there is nothing to miss."):fill(t("{d} is planned, about {m} minutes."),{d:planName(pl.day.name),m:dayMins(pl.day)})));
      if(!pl.rest&&pl.day)act(a,t("Start workout"),{"data-startday":pl.day.id});return a;
    case "schedule":
      var sp=split(),li=[],nx=null;for(var i=0;i<7;i++){var iso=addDays(now,i),pn=planOn(sp,iso);if(pn.day&&!pn.rest&&pn.kind!=="done"){if(!nx&&pn.kind!=="past")nx={d:iso,n:pn.day.name,i:i};li.push(wdName(isoWeekday(iso),true)+": "+planName(pn.day.name));}}
      if(!li.length){p(a,t("Nothing is planned: your program has no training days on its schedule yet."));return act(a,t("Plan my training"),{"data-csec":"train","data-ctsub":"program"});}
      if(nx)p(a,fill(t("Next: {d}, {w}."),{d:planName(nx.n),w:nx.i===0?t("today"):nx.i===1?t("tomorrow"):wdName(isoWeekday(nx.d),true)}));p(a,t("The next seven days:"));l(a,li);return act(a,t("Open my program"),{"data-csec":"train","data-ctsub":"program"});
    case "usual":
      var c={},days=0;for(i=1;i<=42;i++){var r2=(S.days||{})[addDays(now,-i)]||{},seen=0;Object.keys(r2.meals||{}).forEach(function(k){if(x.meal&&k!==x.meal)return;((r2.meals[k]||{}).items||[]).forEach(function(z){seen=1;var key=z.fid||z.n;c[key]=c[key]||{n:z.n,f:z.fid,k:0};c[key].k++;});});days+=seen;}
      var top=Object.keys(c).map(function(k){return c[k];}).sort(function(a,b){return b.k-a.k;}).slice(0,x.meal?4:6);
      if(!top.length){p(a,x.meal?fill(t("Nothing logged for {m} yet."),{m:mealName(x.meal).toLowerCase()}):t("No food logged yet, so I can't say."));return act(a,t("Open Food"),{"data-tab":"food"});}
      var nmf=function(z){var g=FOODDB&&z.f?FOODDB.filter(function(y){return y.id===z.f;})[0]:null;return g?foodName(g):t(z.n);};
      p(a,fill(t(x.meal?"For {m}, in the last six weeks:":"What you eat most, in the last six weeks:"),{m:x.meal?mealName(x.meal).toLowerCase():""}));l(a,top.map(function(z){return nmf(z)+": "+fill(t(z.k===1?"once":"{n} times"),{n:z.k});}));return a;
    case "mealof":
      var by={},g=S.goals||{};for(i=1;i<=28;i++){var r3=(S.days||{})[addDays(now,-i)]||{};Object.keys(r3.meals||{}).forEach(function(k){var its=(r3.meals[k]||{}).items||[];if(!its.length)return;by[k]=by[k]||[];by[k].push(its.reduce(function(s,z){return s+num(x.m==="p"?z.p:z.kcal);},0));});}
      var ks=Object.keys(by).filter(function(k){return by[k].length>=5;}).map(function(k){return {k:k,v:by[k].reduce(function(s,z){return s+z;},0)/by[k].length};}).sort(function(a,b){return x.hi?b.v-a.v:a.v-b.v;});
      if(ks.length<2){p(a,t("Not enough meals logged to compare them yet."));return act(a,t("Open Food"),{"data-tab":"food"});}
      var sv=function(v){return x.m==="p"?fill(t("{n} g of protein"),{n:Math.round(v)}):fill(t("{n} kcal"),{n:fmtN(Math.round(v/10)*10)});};
      p(a,fill(t(x.hi?"{m}, with {v} on average.":"{m}: only {v} on average."),{m:mealName(ks[0].k),v:sv(ks[0].v)}));l(a,ks.map(function(z){return mealName(z.k)+": "+sv(z.v);}));
      if(!x.hi&&x.m==="p"&&num(g.p)&&ks.reduce(function(s,z){return s+z.v;},0)<num(g.p)*.9)p(a,t("You end the day short of protein, so that is the meal to fix first."));return a;
    case "streak":
      var wr=weekRun();p(a,wr.weeks?fill(t(wr.weeks===1?"1 week kept: you did all the workouts you planned.":"{n} weeks in a row with all the workouts you planned."),{n:wr.weeks}):t("No full week yet. One week with every planned workout starts it."));
      p(a,fill(t("This week: {a} of {b}."),{a:wr.now,b:wr.need}));return a;
    case "kept":
      var need=num(S.profile.days)||3,ds={};(S.sessions||[]).forEach(function(s){var z=gap(s.date,now);if(z>=1&&z<=56)ds[s.date]=1;});var fd=(S.sessions||[]).map(function(s){return s.date;}).sort()[0];
      if(!fd||gap(fd,now)<10)return none(a,t("Too early to say: ask me again after two weeks of workouts."));
      var w8=Math.min(8,Math.max(1,Math.floor(gap(fd,now)/7))),did=Object.keys(ds).filter(function(z){return gap(z,now)<=w8*7;}).length,plan=need*w8,rt=did/plan;
      p(a,fill(t("You did {a} of the {b} workouts planned over the last {n} weeks."),{a:Math.min(did,plan),b:plan,n:w8}));
      p(a,t(rt>=.95?"Nothing missed. That is the part most people never manage.":rt>=.8?"That is consistent: a missed one here and there changes nothing.":"That gap costs you more than any exercise choice. Fewer days that you keep would beat more that you miss."));
      if(rt<.8)act(a,t("Change my training days"),{"data-sheet":"planschedule"});return a;
    case "most":
      var c2={};(S.sessions||[]).forEach(function(s){if(gap(s.date,now)>56)return;(s.entries||[]).forEach(function(e){if(isActivity(e.name))return;var k=x.of==="ex"?e.name:muscleOfEntry(e),z=(e.sets||[]).filter(function(y){return !y.wu;}).length;if(k&&k!=="Other"&&z)c2[k]=(c2[k]||0)+z;});});
      var s2=Object.keys(c2).map(function(k){return {k:k,v:c2[k]};}).sort(function(a,b){return x.of==="low"?a.v-b.v:b.v-a.v;});
      if(!s2.length)return none(a,t("No workouts logged yet. The first one sets the starting point."));
      var w9=Math.max(1,Math.min(8,Math.ceil(gap((S.sessions||[]).map(function(s){return s.date;}).sort()[0],now)/7)));
      if(x.of==="low"){var miss=["Chest","Back","Quads","Hamstrings","Glutes","Shoulders","Biceps","Triceps"].filter(function(m){return !c2[m];});p(a,miss.length?fill(t("Not trained at all lately: {l}."),{l:list(miss.map(function(m){return tm(m).trim().toLowerCase();}))}):fill(t("{m} gets the least work: about {n} sets a week."),{m:tm(s2[0].k).trim(),n:Math.round(s2[0].v/w9*10)/10}));}
      else p(a,fill(t("{m}, the most: about {n} sets a week."),{m:x.of==="ex"?exName(s2[0].k):tm(s2[0].k).trim(),n:Math.round(s2[0].v/w9*10)/10}));
      l(a,s2.slice(0,5).map(function(z){return (x.of==="ex"?exName(z.k):tm(z.k).trim())+": "+fill(t("{n} sets a week"),{n:Math.round(z.v/w9*10)/10});}));n(a,t("Sets that train it first; it also works as a helper in others."));return a;
    case "best":return aStrong(a);
    case "lift":
      var tl=e1rmTrend(S.sessions,x.name,INFO,{today:now}),ls=null;(S.sessions||[]).slice().sort(function(z,y){return z.date<y.date?1:-1;}).some(function(s){var e=(s.entries||[]).filter(function(y){return y.name===x.name&&(y.sets||[]).length;})[0];if(e)ls={d:s.date,e:e};return !!e;});
      if(!ls)return none(a,fill(t("There's no {ex} in your log yet. Once you log it, I can tell you its best and how it's moving."),{ex:exName(x.name)}));
      var bs=ls.e.sets.filter(function(y){return !y.wu;}).sort(function(z,y){return num(y.w)*(1+num(y.r)/30)-num(z.w)*(1+num(z.r)/30);})[0]||ls.e.sets[0];
      p(a,fill(t("{ex}: {w} × {r} last time, on {d}."),{ex:exName(x.name),w:num(bs.w)?fmtW(bs.w):t("BW"),r:num(bs.r),d:pretty(ls.d)}));
      if(tl.latest)p(a,fill(t("That suggests about {m} for one rep."),{m:fmtW(Math.round(tl.latest))})+" "+t(tl.direction==="insufficient"?"Too early to say which way it goes.":tl.flatWeeks>=3?"No new best for three weeks or more.":tl.fallingWeeks>=2?"It has been going down.":"It is still going up."));
      a.rz=tl.flatWeeks>=3?{about:"lifts",name:x.name}:undefined;return a;
    case "weekday":
      var dn=wdName(x.d,true),kq=work({m:"kcal",stat:"whichday"}),tq=(S.sessions||[]).filter(function(s){return gap(s.date,now)<=56&&isoWeekday(s.date)===x.d;}).length,hit=(kq.days||[]).filter(function(z){return z.w===x.d;})[0];
      if(hit){var oth=kq.days.filter(function(z){return z.w!==x.d;}),ov=oth.reduce(function(s,z){return s+z.v;},0)/oth.length,df2=hit.v-ov;
        p(a,Math.abs(df2)<ov*.08?fill(t("On {d} you eat about the same as on other days: {k} kcal."),{d:dn,k:fmtN(Math.round(hit.v/10)*10)}):fill(t(df2>0?"On {d} you eat about {k} kcal, {x} more than on your other days.":"On {d} you eat about {k} kcal, {x} less than on your other days."),{d:dn,k:fmtN(Math.round(hit.v/10)*10),x:fmtN(Math.round(Math.abs(df2)/10)*10)}));
        if(df2>ov*.15&&!noCut(S.profile))p(a,t("Keep the meal you enjoy, and make the rest of that day light and high in protein: that alone can start the scale again."));}
      p(a,tq?fill(t("You trained on {n} of the last eight."),{n:tq}):t("It is a rest day for you."));a.lq={m:"kcal",stat:"whichday"};a.lk="whichday";return a;
    case "rpe":
      var rp=[];(S.sessions||[]).forEach(function(s){if(gap(s.date,now)<=28)(s.entries||[]).forEach(function(e){(e.sets||[]).forEach(function(z){if(!z.wu&&num(z.rpe))rp.push(num(z.rpe));});});});
      if(rp.length<6)return none(a,t("Too few sets with their effort logged to say. Rate your last set of each exercise and ask me again."));
      var av=Math.round(rp.reduce(function(s,z){return s+z;},0)/rp.length*10)/10;p(a,fill(t("RPE {r} on average over the last four weeks: about {n} reps left in the tank."),{r:av,n:Math.round(10-av)}));
      p(a,t(av>=9.2?"That is to the limit almost every time. Leave one or two more.":av<=6.8?"There is room: push the last set closer.":"That is about right for growing and recovering."));return a;}
  return null;}

export {aSelf, selfOf};
