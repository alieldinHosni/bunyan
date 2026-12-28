/* Bunyan — a short question about the last answer, whatever the last answer was (27 Dec)
   ans-thread.js follows a reasoned answer or a figure from the log. The other models that graded the chat found the
   rest of the short ones were lost: "why not", "how much", "how long on it", "is that a lot", "it clicks sometimes".
   Each means nothing alone and one thing after what was said: here it is read against what the last answer was
   about (subject), and answered from the plan, the log and the same rules the plan is built by.
   followOf(g, prev) → {k, s} or null; aFollow answers it, or returns null and the chat goes on as before. */
import {t} from "../../i18n/dict.js";
import {act, fill, l, n, p} from "./kit.js";
import {S, split} from "../../state.js";
import {fmtN, num, today} from "../../util.js";
import {fmtW} from "../../units.js";
import {exName} from "../../i18n/exnames.js";
import {birthDays} from "../../data/goals.js";
import {birthStage, leaveOut} from "../../engine/conditions.js";
import {canDo, canSay} from "../../engine/cando.js";
import {planOn} from "../../engine/dayplan.js";
import {dayMins} from "../../engine/blocks.js";
import {foodName, gramsFor, nutritionFor, FOODDB} from "../../engine/nutrition.js";
import {allowed} from "../../engine/mealplan.js";
import {lastWeight} from "../../engine/formulas.js";
import {weightTrend} from "../../engine/stats.js";
import {goalOf} from "../../data/goals.js";
import {isActivity} from "../../data/activities.js";
import {bigDaySay} from "./ans-training.js";
import {aFocus} from "./ans-log.js";
import {shownLabel} from "./kitfood.js";

var LEAD="^(?:(?:so|and|but|ok|okay|well|then|hey|طب|طيب|بس|يعني|و) )*";
function R(s){return new RegExp(LEAD+"(?:"+s+")(?: (?:then|though|exactly|please|coach|بقي|كده|يا كوتش))?$");}
var FRAG=[
  ["todo",R("what (?:do|should|can|could) i do(?: about (?:it|this|that)| for it| now|)|what now|(?:اعمل ايه|اعملها ايه|والحل)(?: يعني| دلوقتي|)")],
  ["skip",R("(?:should|can|could|do) i (?:just |have to |)(?:skip|leave|drop|avoid|miss) (?:the )?(?:legs?|leg day|the gym|it|training|the last one|the last exercise|last one)|(?:should i|can i) (?:still )?train(?: legs)?|(?:هو )?(?:العب|امرن|اتمرن) (?:رجل|عليها|رجلي)(?: تاني)?(?: النهارده|)(?: ولا لا|)|اتمرن ولا لا")],
  ["click",R("(?:it|my knee|the knee|my shoulder) (?:clicks?|cracks?|pops?)(?: \\S+){0,3}|(?:بيطقطق|بتطقطق|بيطرقع)(?: \\S+){0,3}")],
  ["brace",/(^| )(brace|knee sleeves?|knee wraps?|support for my knee|ركبه طبيه|دعامه)( |$)/],
  ["doctor",R("(?:should|do) i (?:need to |have to |)(?:see|go to|call) (?:a |the |my )?(?:doctor|physio|gp)|(?:اروح|لازم اروح|محتاج)(?: ل| لل| ال| )?(?:لدكتور|للدكتور|دكتور|الدكتور)")],
  ["since",/^(since|for (the last|about|a|two|three|\d)|it (started|began)|started|from) .{3,40}$|^(من|بقاله|بدا|بدات) (امبارح|يومين|اسبوع|\d|كام|لما|بعد).{0,30}$/],
  ["why",R("why|why not|why (?:that|this|it|so (?:much|many|little|few|long|high|low)|\\d+)(?: one)?|ليه|ليه (?:لا|كده|ده|دي|كل ده|\\d+)|اشمعنا")],
  ["much",R("how (?:much|many|heavy)(?: more| less| should i| do i need| of it| is that| would that be|)|(?:قد ايه|كام|كام كيلو|كام جرام|كميه قد ايه)")],
  ["long",R("(?:for )?how long(?: on it| should i(?: do it| go|)| for|)|how often|when|when can i(?: start| do it|)|(?:قد ايه وقت|كام دقيقه|امتي|كام مره)")],
  ["start",R("how (?:do|should|can) i (?:start|begin|do (?:it|that|this)|go about it)|(?:i|idk|i dont know) ?(?:dont know )?how to (?:do (?:it|that|this)|start)|where do i start|(?:ابدا ازاي|اعملها ازاي|اعمله ازاي)")],
  ["safe",R("(?:is|are) (?:it|that|this|they|you sure its|you sure it is) (?:safe|ok|okay|fine|bad|dangerous|risky|normal)(?: for me| though|)|(?:هو )?(?:ده|دي) (?:امان|خطر|عادي|طبيعي|ينفع)")],
  ["help",R("(?:will|does|would|is) (?:that|it|this) (?:really |gonna |going to |)(?:help|fix)(?: \\S+){0,4}|(?:ده|دي) (?:هيفيد|هيساعد|هيحل)(?: \\S+){0,3}")],
  ["what",R("like what|such as|for example|what for example|examples?|whats that in food|what is that in food|what does that look like(?: in food|)|(?:زي ايه|مثلا|يعني ايه مثلا)")],
  ["alot",R("(?:is|isnt) (?:that|it|this) (?:a ?lot|too much|too little|enough|good|normal|much)|(?:ده|كده) (?:كتير|قليل|كفايه)(?: ولا \\S+|)")],
  ["more",R("(?:should i |do i |i should |)(?:eat|have) more(?: food| calories|)|eat less|اكل اكتر|ازود الاكل")],
  ["know",R("how (?:would|will|do|can) i (?:know|tell|see it)(?: if \\S+(?: \\S+){0,4}|)|(?:اعرف ازاي|هعرف ازاي)")],
  ["best",R("(?:whats|what is) (?:the |my )?(?:best|good|strongest)(?: thing| part|)|(?:ايه )?احسن حاجه")],
  ["worst",R("(?:whats |what is |)(?:the |my )?(?:worst|bad|weakest)(?: thing| part|)|(?:و)?(?:ايه |مين |انهي )?(?:ال)?(?:اوحش|اسوا|اضعف) (?:حاجه|واحد|تمرين)")],
  ["bike",/(^| )(what about|how about|and) (the |a |some )?(bike|cycling|swimming|walking|rowing|elliptical)( |$)|(طب|و) ?(العجله|عجله|السباحه|المشي)/]];
var JOINT=[["knee",/knee|ركب/],["shoulder",/shoulder|كتف/],["back",/back|ضهر|ظهر/],["wrist",/wrist|رسغ|معصم/],["ankle",/ankle|كاحل/],["elbow",/elbow|كوع/],["hip",/hip|حوض|ورك/]];
function jointIn(s){var h=JOINT.filter(function(x){return x[1].test(String(s||"").toLowerCase());})[0];return h?h[0]:"";}
/* What an answer was about. */
function subject(m){
  if(!m)return "";var id=m.id||"",sk=m.sk||"",fq=m.faq||"";
  if(m.fo)return m.fo;
  if(id==="situation"&&sk==="pain")return "pain";
  if(id==="scope"||id==="safety"&&!m.ssub)return "medical";
  if(id==="cando")return "move";
  if(id==="faq"&&/run|c25k|jog/.test(fq))return "run";
  if(id==="faq"&&/cardio|steps|neat|metabol/.test(fq))return "scale";
  if(id==="faq"&&/protein/.test(fq)||id==="protein"||id==="log"&&m.lq&&m.lq.m==="protein")return "protein";
  if(id==="calories"||id==="eat"||id==="rest"||id==="log"&&m.lq&&m.lq.m==="kcal")return "food";
  if(id==="weight"||id==="self"&&/^(change|weighed|eta)$/.test(sk)||id==="log"&&m.lq&&m.lq.m==="weight"||m.rz&&m.rz.about==="scale"||m.mn==="why_scale")return "scale";
  if(/^(today|fit|days|tomorrow|kfreq|plan|weights)$/.test(id)||id==="self"&&sk==="schedule")return "plan";
  if(/^(week|month|track|strong|record|plateau)$/.test(id)||id==="self")return "review";
  return "";}
/* Of the answers not far back, the first this could be about. */
var CAN={medical:"todo safe long why much",pain:"todo skip click brace doctor since why much long safe help alot know bike start",move:"why much long safe help start know bike alot click brace doctor skip",run:"why much long start safe know help",
  scale:"what why much long help more know safe alot",food:"more what much why",protein:"why what much alot safe",plan:"why alot start safe skip much",review:"best worst more why know"};
function followOf(g,log){
  log=log||[];  g=String(g||"").replace(/[?؟.!,]/g," ").replace(/\b(whats)\b/g,"whats").replace(/\s+/g," ").trim();if(!g||g.split(" ").length>9)return null;
  var hits=FRAG.filter(function(x){return x[1].test(g);}).map(function(x){return x[0];});if(!hits.length)return null;
  for(var i=log.length-1,k=0;i>=0&&k<4;i--,k++){var m=log[i],s=subject(m);if(!s)continue;
    var h=hits.filter(function(x){return CAN[s].split(" ").indexOf(x)>=0;})[0];if(h)return {k:h,s:s,prev:m,g:g};
    if(!/^(unknown|clarify|thanks|thread|follow)$/.test(m.id||""))break;}
  if(/^(brace|click)$/.test(hits[0]))return {k:hits[0],s:"pain",prev:{q:g},g:g};
  if(hits.indexOf("skip")>=0&&/رجل|legs/.test(g)&&sore())return {k:"skip",s:"pain",prev:log[log.length-1]||{},g:g};
  if(hits.indexOf("more")>=0&&log.length)return {k:"more",s:"scale",prev:log[log.length-1],g:g};
  return null;}

function say(a){for(var i=1;i<arguments.length;i++)p(a,t(arguments[i]));return a;}
var REDFLAG="Sharp pain, swelling, a joint that locks or gives way, or pain that is still there in two weeks: show it to a physio or a doctor.";
function swapBtn(a,j){return j?act(a,fill(t("Swap what loads my {area} across my program"),{area:t(j==="back"?"lower back":j)}),{"data-chatsay":"swap exercises that load my "+(j==="back"?"lower back":j)}):a;}
function bike(a,j){a.cx="Cycling";say(a,"A bike is one of the kindest options: nothing lands, and you set the resistance.","Easy resistance, the seat high enough that the knee stays a little bent at the bottom. Start with 10 to 15 minutes and add a few each week.");
  if(j)n(a,t("It should stay comfortable the whole way. If it doesn't, stop there."));return act(a,t("Log cardio"),{"data-sheet":"cardio"});}
function pain(a,k,m){
  var j=jointIn(m.q)||((S.profile&&S.profile.limits)||[])[0]||"";
  if(k==="since"||k==="much"&&!m.cx)return n(say(a,"Thanks, that helps. For now leave out what brings it on, keep what does not hurt, and do not test it every day."),t(REDFLAG)),swapBtn(a,j);
  if(k==="todo")return n(say(a,"For the next days: leave out what brings it on, keep moving with what does not hurt, and go lighter for that muscle or joint.","When two workouts in a row leave it quiet, build back up a step at a time."),t(REDFLAG)),swapBtn(a,j);
  if(k==="skip")return n(say(a,"Skip what hurts, not the whole day: anything you can do without pain is good for it.","Leave out the exercises that bring it on today, and go lighter on the rest."),t(REDFLAG)),swapBtn(a,j);
  if(k==="click"||k==="safe"&&/click|crack|pop|طقطق/.test(m.q||""))return say(a,"A joint that clicks without pain or swelling is common, and usually harmless. With pain, swelling, locking or giving way, have it looked at.");
  if(k==="brace")return say(a,"Usually not. A sleeve can feel warm and steady, but it does not treat the cause. If the knee feels like it gives way, a physio should see it before you load it.");
  if(k==="doctor"||k==="know")return say(a,REDFLAG,"Without any of those, a week or two of leaving out what hurts is a fair try first.");
  if(k==="bike")return bike(a,j);
  if(k==="long")return say(a,"Most small strains settle in one to two weeks when you stop doing what brings them on.",REDFLAG);
  if(k==="why"||k==="safe"||k==="alot"||k==="help"||k==="start")return n(say(a,"I can't tell what it is from here, and I won't guess. What I can do is keep your plan off it while it settles."),t(REDFLAG)),swapBtn(a,j);
  return null;}
function sore(){var x=((S.profile&&S.profile.limits)||[]).filter(function(k){return JOINT.some(function(z){return z[0]===k;});})[0];return x||"";}
function runStart(a){
  var d=birthDays(S.profile||{}),bs=birthStage(S.profile||{});
  if(d!=null&&d<=365&&bs)return say(a,"Not yet. First 12 weeks and your doctor's yes, then a brisk 30-minute walk with no leaking, heaviness or pain.");
  say(a,"One minute easy jogging, two minutes walking, for 15 to 20 minutes, two or three times a week. Slow enough to talk.","When that is comfortable for a week, jog a little longer and walk a little less.");
  if(d!=null&&d<=365)n(a,t("Build up slowly, and stop at any leaking, heaviness below, pain at a scar, or a ridge down the middle of your stomach."));
  return act(a,t("Log cardio"),{"data-sheet":"cardio"});}
function move(a,k,m){
  var x=m.cx,r=x?canDo(x):null,run=/run|jog/i.test(x||""),j=sore();if(!r)return null;
  if(run&&/^(start|long|much|know)$/.test(k)&&r.ans!=="no")return runStart(a);
  if(k==="bike"||x==="Cycling"&&/^(long|much|start)$/.test(k))return bike(a,j);if(/^(click|brace|doctor|skip)$/.test(k))return pain(a,k,m);
  if(k==="why"||k==="safe"||k==="help"){p(a,canSay(r));l(a,r.chain);if(r.alt)p(a,fill(t("{y} trains the same another way."),{y:exName(r.alt)}));if(j&&r.ans!=="yes")n(a,t(REDFLAG));return a;}
  if(k==="much"||k==="start"||k==="long"||k==="alot"){
    if(j&&r.ans==="care")return say(a,"Clearly lighter than usual, and only as deep as it stays comfortable. Add weight when two workouts in a row leave it quiet.");
    if(r.ans==="no"||r.ans==="later")return null;
    say(a,"Start light: a weight you could lift 12 times, for 8 clean reps. Add a little each time until you could only do two or three more.");return act(a,t("How to do it"),{"data-exdetail":x});}
  return null;}
function scale(a,k,m){
  var g=goalOf((S.profile||{}).goal),tr=weightTrend(),kc=num((S.goals||{}).kcal),flat=!tr||Math.abs(tr.perWk)<.1,gain=g.train==="gain"||/gain|muscle/.test((S.profile||{}).goal||"");
  if(k==="what")return say(a,"A banana, a spoon of olive oil, or a few more spoons of rice is about 100 kcal. Yogurt, milk or an egg adds protein with it.");
  if((k==="more"||k==="much")&&!gain&&g.train!=="lose"&&tr&&tr.perWk<-.1&&kc)return say(p(a,fill(t("Yes: you are losing about {w} a week, and your goal is to hold. Add 200 kcal a day, so about {k}, and look again in two weeks."),{w:fmtW(Math.round(-tr.perWk*10)/10),k:fmtN(Math.round((kc+200)/10)*10)})));
  if(k==="help"&&/knee|ركب/.test(m&&m.fg||""))return say(a,"Yes: every kilo less is several kilos less on the knee at each step, and stronger legs carry the rest.");
  if(k==="more"||k==="much"){
    if(gain&&flat&&kc)return say(p(a,fill(t("Yes, a little: about {k} kcal a day, 100 more than now. Then look at the scale again in two weeks."),{k:fmtN(Math.round((kc+100)/10)*10)})),"A banana, a spoon of olive oil, or a few more spoons of rice is all that is."),act(a,t("Open my targets"),{"data-tab":"food"});
    if(gain&&kc)return p(a,fill(t("No need: your weight is moving. Stay at {k} kcal a day."),{k:fmtN(kc)}));
    if(kc)return say(p(a,fill(t("Stay at your {k} kcal a day. Eating to it every day of the week matters more than a smaller number."),{k:fmtN(kc)})));
    return null;}
  if(k==="why"){var bd=bigDaySay();if(bd)return say(p(a,bd),"One day like that can cancel what the other six did, so that is where I would start.");return say(a,"What moves the scale is the week as a whole: what you eat over seven days, against what you use. Everything else is small beside it.");}
  if(k==="long")return say(a,"The scale swings a kilo either way from water and salt, so give a change two to three weeks before you judge it. Compare weekly averages, not days.");
  if(k==="know")return say(a,"Measure your waist every two weeks, and watch how your clothes fit and whether your lifts hold. Those show fat coming off when the scale does not.");
  if(k==="help")return say(a,"It moves in the right direction, but the week as a whole decides: what you eat over seven days, against what you use.");
  if(k==="safe"||k==="alot"){if(!tr)return null;var pc=Math.abs(tr.perWk)/(lastWeight()||80)*100;return say(a,pc<=1?"That pace is safe: up to about 1% of your weight a week is the usual limit.":"That is faster than about 1% of your weight a week, the usual limit. Eat a little more.");}
  return null;}
function proteinFoods(){
  return ["chicken_breast_ck","egg_boiled","greek_yog_0","tuna_water","lentil_soup","ful","gebna_areesh"].map(function(id){return (FOODDB||[]).filter(function(y){return y.id===id;})[0];}).filter(Boolean)
    .filter(function(y){return allowed(y,{diet:S.prefs.diet,avoid:leaveOut(S.prefs,S.profile),powder:true});}).slice(0,4)
    .map(function(f){var g=gramsFor(f,1,null);return foodName(f)+", "+shownLabel(g.label)+": "+fill(t("{n} g of protein"),{n:Math.round(nutritionFor(f,g.g).p)});});}
function protein(a,k){
  var g=num((S.goals||{}).p),w=lastWeight()||num((S.profile||{}).weight);if(!g||!w)return null;
  if(k==="what"||k==="much"){p(a,fill(t("{g} g a day. What that looks like:"),{g:Math.round(g)}));l(a,proteinFoods());return say(a,"Three or four of these across the day gets you there.");}
  if(k==="why"||k==="alot"||k==="safe"){p(a,fill(t("It is {x} g for each kilo you weigh. Protein is what muscle is built and kept from, and it keeps you full."),{x:Math.round(g/w*10)/10}));
    if(g/w>2)return say(a,"That is the high end on purpose: while you lose fat, it protects the muscle. With kidney disease, ask your doctor first.");
    return say(a,"For healthy adults that is a normal amount for someone who trains. With kidney disease, ask your doctor first.");}
  return null;}
function plan(a,k,m){
  var pl=planOn(split(),today()),d=pl.day&&!pl.rest?pl.day:null,P=S.profile||{};
  if(k==="why"&&/^(can|should|could) .*last|اخر/.test(String(m.q||"").toLowerCase()))return say(a,"The big lifts come first because they do most of the work. The last one is a small extra for a muscle they already trained.");
  if(k==="skip"&&d){var last=d.ex.filter(function(e){return !isActivity(e.name);}).slice(-1)[0];if(!last)return null;
    p(a,fill(t("Yes. {x} is last because it matters least today: leaving it out once costs you very little."),{x:exName(last.name)}));return say(a,"Just finish the workout without it. If you skip it every time, tell me and we take it out.");}
  if(k==="alot"&&d)return p(a,fill(t("No: {n} exercises, about {m} minutes with the rests. That is a normal session."),{n:d.ex.length,m:dayMins(d)}));
  if(k==="why"){var n0=split().days.filter(function(x){return x.ex.length;}).length;if(!n0||!/\d|why$|ليه$|days|ايام/.test(m.fg||""))return null;
    p(a,fill(t("You told me {n} days fit your week. It trains each muscle often enough to grow, with time to recover between."),{n:num(P.days)||n0}));return act(a,t("Change my training days"),{"data-sheet":"planschedule"});}
  if(k==="start"||k==="much"&&(S.sessions||[]).length<3)return say(a,"Start light: a weight you could lift 12 times, for 8 clean reps. Add a little each time until you could only do two or three more.","Tap any exercise to see how it is done.");
  return null;}
function review(a,k){
  if(k==="worst")return aFocus(a);
  if(k==="more")return scale(a,k);if(k==="know")return scale(a,k);
  if(k==="best"){var c={},now=Date.parse(today());(S.sessions||[]).forEach(function(s){if((now-Date.parse(s.date))/864e5<=28)c[s.date]=1;});var nn=Object.keys(c).length,need=(num((S.profile||{}).days)||3)*4;
    if(!nn)return null;p(a,fill(t(nn>=need*.9?"That you keep showing up: {n} workouts in four weeks, about all you planned.":"The {n} workouts you did in the last four weeks: that is what everything else is built on."),{n:nn}));return a;}
  return null;}
function food(a,k){
  if(k==="more"||k==="much")return scale(a,k);
  if(k==="what"){p(a,t("Foods that fill you for what they cost, with their protein:"));l(a,proteinFoods());return a;}
  return null;}
function aFollow(a,q,it){
  var x=it.fo,m=Object.assign({},x.prev,{fg:x.g}),r=null;a.fo=x.s;a.cx=x.prev.cx;
  if(x.s==="medical"&&x.k!=="todo")r=say(a,"That one is for your doctor or a pharmacist: they know your history and what else you take.");
  else if(x.s==="medical"){say(a,"Ask your doctor first, and tell me what they say: I set the plan to it.","Until then, nothing hard: walking and easy movement that feels normal.");r=act(a,t("Open your details"),{"data-sheet":"set_you"});}
  else if(x.s==="pain")r=pain(a,x.k,m);else if(x.s==="move")r=move(a,x.k,m);else if(x.s==="run")r=x.k==="why"?null:runStart(a);
  else if(x.s==="scale")r=scale(a,x.k,m);else if(x.s==="protein")r=protein(a,x.k);else if(x.s==="plan")r=plan(a,x.k,m);else if(x.s==="review")r=review(a,x.k);else if(x.s==="food")r=food(a,x.k);
  return r;}
export {aFollow, followOf, jointIn, subject};
