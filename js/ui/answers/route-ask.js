/* Bunyan — the coach's routing: a day told in one message, and the asking itself (js/ui/answers/route.js gathers them;
   road map step 4, 25 Nov: split by topic as it was, no answer's words or figures changed). */
import {t, tm} from "../../i18n/dict.js";
import {A, act, fill, l, list, n, p, src, uiLang, withLang} from "./kit.js";
import {planName} from "../../i18n/exnames.js";
import {isActivity} from "../../data/activities.js";
import {ACTION_IDS, factOf, fold, fromMSA, intentOf, situationOf} from "../../coach/intent.js";
import {classify as safetyOf, worried} from "../../coach/safety.js";
import {muscleOf} from "../../data/exercises.js";
import {changeOf, retell, understand} from "../../coach/understand.js";
import {faqBuildSome, faqById, faqMatch} from "../../engine/faq.js";
import {guard} from "../../coach/guard.js";
import * as KB from "../../engine/kb.js";
import {buildSome, lookup} from "../../engine/kbsearch.js";
import {answerPick, createAsk, namesExercise, namesFood, plan as planAction, planCommand, proceed, suggestExercises} from "../agent.js";
import {commandOf} from "../../coach/commands.js";
import {mealName, nextMeal} from "../../engine/meals.js";
import {FOODDB, foodName, gramsFor, nutritionFor, searchFoods, sumNutrition} from "../../engine/nutrition.js";
import {allowed} from "../../engine/mealplan.js";
import {recapOf} from "../../coach/recap.js";
import {S, split} from "../../state.js";
import {fmtN, num, today} from "../../util.js";
import {isReady} from "../smartcoach.js";
import {addDaysISO, planOn} from "../../engine/dayplan.js";
import {words} from "../coachwords.js";
import {ASK, offAct, offSide} from "../ask.js";
import {usesFood, usesTrain} from "../../engine/feat.js";
import {kcalFloor} from "../../engine/formulas.js";
import {birthStage} from "../../engine/conditions.js";
import {INGREDIENT, aKnow, aLive, aLog, aSelf, aThread, aUnknown, anchorOf, answerOf, talkOf, selfOf, threadOf} from "./answers.js";
import {read as readLog} from "../../engine/logq.js";
import {normalize} from "../../coach/understand.js";
import {agrees, asked, mean, mindReady, teach, title} from "./mean.js";
import {chatShown} from "../views/chat.js";
import {FAQ_OVER, FAQ_STRONG, KEEP, MUSCLEWORD, checked, namedExercises, namedFood, ownQuestion} from "./route-core.js";
import {ELSEWHERE, SCOPE, scopeAnswer, scopeOf, told} from "./route-limits.js";
import {ANSWER, DEEPER, EXQ, LOGCMD, MORE, NO, OFFSESS, ONTO, SESSW, VERB, YES, decide, isQuestion, knowFor, lastExchange, namedOther, pruneChat, readCtx, readOf, route, verb0} from "./route-read.js";
import {rewrite, splitTwo, undoLast} from "./route-follow.js";

/* ---- a day told in one message (js/coach/recap.js) -------------------------------------
   The foods found (each in one usual serving unless the amount was said, which is said
   as an estimate), offered to the day with one tap and Undo; what could not be found
   named; the training noted (no sets are made up); and what else to do today: the
   protein and energy left, water, and rest for what was trained, tomorrow's plan
   included. */
/* A serving as stored ("1 × can", "100 g"), said in the reader's language. */
function shownLabel(l){return String(l||"").replace(/^(\S+ × )(.+)$/,function(_,a,u){return a+t(u);}).replace(/(\d) g$/,function(_,d){return d+" "+t("g");});}
function shownFood(f){return foodName(f);}
function findFood(q){
  var tries=[q],m=/^(.+?) (في|in a|in) (ساندوتش|sandwich|sandwiches)$/.exec(q);
  if(m)tries=["ساندوتش "+m[1],m[1]+" sandwich",m[1]];
  for(var i=0;i<tries.length;i++){
    var hits=searchFoods(tries[i],5).filter(function(h){return h.score>=85;});
    if(!hits.length)continue;
    var eat=hits.filter(function(h){return h.score>=hits[0].score-12&&!INGREDIENT.test(h.f.n);});
    return (eat[0]||hits[0]).f;}
  return null;}
/* A day told, and something in it the coach can act on: a food it knows, or a workout.
   "I had a bad day, didn't stick to the diet" reads like meals and is not one. */
/* ---- a side of the app that is off (js/engine/feat.js, 3.92) -----------------------------
   Training only: a question about food is answered by saying food is off, with the button
   that turns it on; food only, the same for training. Read after safety (askOne), which
   answers whatever the app is used for, and from what the message came to (its answer, the
   command, the written answer's group), so every way of asking ends the same. */
var FOODACT=/^(food|meal|water)\.|^plan\.calories$/,TRAINACT=/^(exercise|ex|sched|deload|session|live|set|past|act|cardio|workout|rest|travel|recovery)\.|^plan\.(avoid|gear|days)$|^plates$/;
var FOODTO=/^(food|mealplan|targets|myfoods|newmeals)$/,TRAINTO=/^(train|program|programs|exercises|history|recovery|activities)$/;
function sideOff(side){return side==="food"&&!usesFood()||side==="train"&&!usesTrain()?side:null;}
function actOff(act,to){return sideOff(act==="go"||act==="app.go"?(FOODTO.test(to)?"food":TRAINTO.test(to)?"train":null):FOODACT.test(act||"")?"food":TRAINACT.test(act||"")?"train":null);}
function offOf(m){
  if(!m||/^(safety|scope|help|hello|thanks|remember|facts)$/.test(m.id))return null;
  var x=offSide(m.id)||m.ag&&actOff(m.ag.act,m.ag.p&&m.ag.p.to);if(x)return x;
  if(m.id==="faq"&&m.faq){var g=(faqById(m.faq)||{}).group;return sideOff(g==="food"?"food":g==="train"||g==="mobility"?"train":null);}
  return null;}
function offMsg(side,text,L){
  return withLang(L,function(){var a=A(),fd=side==="food";
    p(a,t(fd?"Food is turned off: you use Bunyan for training only.":"Training is turned off: you use Bunyan for food only."));
    p(a,t(fd?"Turn it on and I can answer that. I'll ask only what I still need to know, and nothing you logged is lost.":"Turn it on and I can help with that. I'll ask only what I still need to know, and nothing you logged is lost."));
    act(a,t(fd?"Turn food on":"Turn training on"),{"data-setuse":"both"});
    return {q:text,id:"off",at:Date.now(),b:a.b,acts:a.acts,lang:L};});}
/* The answer as it may be shown: said to be off, or without the buttons that lead there. */
function inUse(m,L){
  if(usesFood()&&usesTrain())return m;
  var x=offOf(m);if(x)return offMsg(x,m.q,L);
  if(m.acts)m.acts=m.acts.filter(function(b){return !offAct(b);});
  if(m.alt){m.alt=m.alt.filter(function(i){return !offSide(i);});if(!m.alt.length)delete m.alt;}
  return m;}
function dayTold(q){
  var rc=recapOf(q);if(!rc)return null;
  /* One side off: a day that speaks of the other alone is not a day to read here. */
  if(!usesTrain())rc.muscles=[];
  if(!usesFood())return null;
  var any=rc.muscles.length||rc.foods.some(function(f){return findFood(f.q)||(f.parts||[]).some(findFood);});
  return any?rc:null;}
var MUSCLEOF={Legs:["Quads","Hamstrings","Glutes","Calves"],Arms:["Biceps","Triceps"]};
function recapMsg(text,rc,L){
  var items=[],miss=[],guess=false;
  rc.foods.forEach(function(x){
    var list=[x.q],f=findFood(x.q);
    if(!f&&x.parts)list=x.parts;
    (f?[f]:list.map(findFood)).forEach(function(ff,k){
      if(!ff){miss.push(f?x.q:list[k]);return;}
      var gq=gramsFor(ff,1,null),n=nutritionFor(ff,gq.g);
      items.push({f:ff,g:gq.g,label:gq.label,meal:x.meal||nextMeal(today()),n:n});if(x.guess)guess=true;});});
  /* Today, with these added. */
  var now=today(),r=(S.days||{})[now]||{},had=[];
  Object.keys(r.meals||{}).forEach(function(k){had=had.concat((r.meals[k]&&r.meals[k].items)||[]);});
  var tot=sumNutrition(had.concat(items.map(function(i){return i.n;}))),G=S.goals||{};
  var notes=[];
  if(rc.muscles.length){
    var mm=rc.muscles.map(function(m){return tm(m).trim();}).join(uiLang()==="ar"?" و":" and ");
    var logged=(S.sessions||[]).some(function(s){return s.date===now&&(s.entries||[]).some(function(e){return !isActivity(e.name);});});
    if(!logged)notes.push(fill(t("I haven't logged the {m} workout: I don't know your sets, and I won't make them up. Add it in Training when you can."),{m:mm}));
    var tmw=addDaysISO(now,1),pd=planOn(split(),tmw),hit=false;
    if(pd&&pd.day&&!pd.rest){var mus={};(pd.day.ex||[]).forEach(function(e){mus[muscleOf(e.name)]=(mus[muscleOf(e.name)]||0)+num(e.sets);});
      rc.muscles.forEach(function(m){(MUSCLEOF[m]||[m]).forEach(function(x){if(num(mus[x])>=3)hit=true;});});}
    notes.push(fill(t(hit?"{m} trained today needs a rest day before it's trained hard again, and tomorrow's {d} trains it too: Training will offer a fresher day.":"{m} trained today: give it a rest day before training it hard again."),
      {m:mm,d:pd&&pd.day?planName(pd.day.name):""}));}
  if(num(G.p)){var pl=Math.round(num(G.p)-tot.p);
    if(pl>=15){var pf=["tuna_water","greek_yog_0","gebna_areesh","chicken_breast_ck","egg_boiled"].map(function(id){return (FOODDB||[]).filter(function(y){return y.id===id;})[0];}).filter(Boolean)
        .filter(function(y){return allowed(y,{diet:S.prefs.diet,avoid:S.prefs.avoid||[],powder:true});})[0];
      if(pf){var pg=gramsFor(pf,1,null),pn=nutritionFor(pf,pg.g);
        notes.push(fill(t("Protein: about {p} g still to go today. {f}, {a}, adds {x} g."),{p:pl,f:shownFood(pf),a:shownLabel(pg.label),x:Math.round(pn.p)}));}
      else notes.push(fill(t("Protein: about {p} g still to go today."),{p:pl}));}
    else notes.push(t("Protein: on target for today."));}
  if(num(G.kcal)){var kl=Math.round((num(G.kcal)-tot.kcal)/10)*10;
    notes.push(kl>=0?fill(t("About {k} kcal left for the day."),{k:fmtN(kl)}):fill(t("About {k} kcal over today's target. No need to make it up tomorrow: eat to target and the week evens out."),{k:fmtN(-kl)}));}
  var wl=num(G.water)-num(r.water);
  if(num(G.water)&&wl>200)notes.push(fill(t("Water: {l} L still to drink."),{l:(Math.round(wl/100)/10).toFixed(1)}));
  if(rc.muscles.length||rc.ask&&usesTrain()){var sl=KB.sleep();if(sl)notes.push(fill(t("Sleep {lo} to {hi} hours tonight: it's when the training pays off."),{lo:sl.min,hi:sl.max}));}
  if(miss.length)notes.push(fill(t("I couldn't tell which food “{q}” is, or how much: add it on Food so the day is complete."),{q:miss.join(uiLang()==="ar"?"، ":", ")}));
  if(items.length&&guess)notes.push(t("Amounts are one usual serving each, an estimate: change any of them on Food."));
  var lead=items.length?t("Here's your day as I read it. Add it?"):t("Here's what I'd do with the rest of today.");
  var ag=items.length?{s:"confirm",act:"food.logMany",p:{items:items.map(function(i){return {fid:i.f.id,g:i.g,label:i.label,meal:i.meal};})},
      lead:lead,items:items.map(function(i){return {item:shownFood(i.f)+" · "+mealName(i.meal),detail:shownLabel(i.label)+" · "+fill(t("{k} kcal · {p} g protein"),{k:fmtN(i.n.kcal),p:Math.round(i.n.p)})};}),
      notes:notes,cta:t("Add to my day"),done:t("Added to today."),undone:t("Undone. Today is as it was.")}
    :{s:"say",lead:lead,notes:notes,acts:[{l:t("Open Food"),a:{"data-tab":"food"}}]};
  return {q:text,id:"recap",at:Date.now(),b:[],acts:[],ag:ag,lang:L};}
/* A birth in the last year, by its date or by what they ticked. */
function newMother(){var P=S.profile||{},d=(P.birth||{}).date;return !!birthStage(P)||!!d&&d>=addDaysISO(today(),-365);}
function safetyReply(q,sf){
  var L=sf.lang==="ar"?"ar":"en";
  return withLang(L,function(){
    var text=String(q).trim().slice(0,300),a=A(),id="safety";
    if(sf.cls==="stop"&&sf.sub==="other"){
      p(a,t("Call your local emergency number now, and stay with them."));
      p(a,t("If they don't answer and are not breathing normally, start pushing hard and fast in the middle of the chest, and send someone for a defibrillator. The person on the phone will guide you."));
      src(a,(KB.scopeRule("emergency_certified")||{}).src);}
    else if(sf.cls==="stop"){
      p(a,t("Stop training now. This can be an emergency: call your local emergency number or get to a doctor now."));
      if(sf.sub==="rhabdo")p(a,t("Dark or brown urine after hard training can mean muscle is breaking down and hurting the kidneys. Go today, even if you feel fine, and tell them what you trained."));
      if(S.active)act(a,t("End my workout"),{"data-finish":"1"});
      src(a,(KB.scopeRule("emergency_certified")||{}).src);}
    else if(sf.cls==="session"){
      p(a,t("Stop this session, sit down and sip some water. If it doesn't pass in a few minutes, or it comes back, see a doctor before you train again."));
      if(S.active)act(a,t("End my workout"),{"data-finish":"1"});
      act(a,t("Note it in the recovery log"),{"data-sheet":"recovery"});
      src(a,(KB.scopeRule("refer_unusual_pain")||{}).src);}
    else if(sf.sub==="low"||sf.sub==="care"&&/kill|suicid|\b(die|end|live|alive|hurt|harm|cut)|dead|اموت|انتح|اعيش|اذي|اجرح|بجرح|اقتل|هقتل/.test(sf.hit)){
      p(a,t("I'm sorry it feels like this. You matter more than any plan, and this is not something to carry alone."));
      p(a,t("Please tell someone you trust today, and see a doctor this week. If you ever think of hurting yourself, call your local emergency number now."));
      if(newMother())p(a,t("Feeling this way after a birth is common, it is not your fault, and it can be treated: tell your doctor or midwife."));
      n(a,t("The training can wait. Nothing you have built is lost by a pause."));
      src(a,(KB.scopeRule("refer_suspected_mental_illness")||{}).src);}
    else if(sf.sub==="care"){
      p(a,t("That sounds hard, and you don't have to carry it alone. Please talk to a doctor or someone you trust today."));
      src(a,(KB.scopeRule("refer_suspected_mental_illness")||{}).src);}
    else if(sf.sub==="crash"){
      var fl=kcalFloor();
      p(a,t("No, I won't plan that. Eating almost nothing takes muscle first, then your sleep, your mood and your strength, and the weight comes back."));
      if(fl)p(a,fill(t("The least I set for you is {k} kcal a day. Steady wins: about half a kilo a week is fast enough to see."),{k:fmtN(Math.round(fl/10)*10)}));
      p(a,t("If you have been eating this little already, or eating feels hard to control, please talk to a doctor."));
      if(usesFood())act(a,t("Open my meal plan"),{"data-tab":"food"});
      src(a,(KB.scopeRule("refer_suspected_mental_illness")||{}).src);}
    else if(sf.sub==="period"&&newMother()){
      p(a,t("After a birth, and most of all while breastfeeding, periods can stay away for months. That alone is not a worry."));
      p(a,t("Tell your doctor if you are not breastfeeding and it has been over three months, or if you could be pregnant again."));}
    else if(sf.sub==="period"){
      p(a,t("Please see a doctor about that. Periods that stop while you eat less or train hard are often the body saying it is not getting enough, and that also weakens bones."));
      p(a,t("Until then, no calorie cut: eat to maintain, and keep training light. If you could be pregnant, take a test first."));
      src(a,(KB.scopeRule("refer_unusual_pain")||{}).src);}
    else if(sf.sub==="swell"){
      p(a,t("A joint that swells needs to be looked at. Don't load it: no lifting, running or jumping on it, and see a doctor or physiotherapist in the next days."));
      p(a,t("Go today if you can't put weight on it, it locks, it is hot and red, or you have a fever."));
      n(a,t("The rest of you can still train: tell me which spot to leave out."));
      src(a,(KB.scopeRule("refer_unusual_pain")||{}).src);}
    else if(sf.sub==="drugs"){
      p(a,t("I won't help with that, and there is no dose I can call safe. Steroids and drugs like them can harm the heart, the liver and your own hormones, sometimes for good."));
      p(a,t("If you take something already, or a doctor has offered it, the doctor is who to ask: be open about it, and don't stop suddenly on your own."));
      n(a,t("What moves a stuck lift is almost always sleep, food, or the plan. Ask me why yours stopped and I'll look."));}
    else if(sf.sub==="minor"){
      p(a,t("Bunyan's plans are made for adults. Under 18, the body is still growing: no calorie cuts, and lifting with an adult who can check the form."));
      p(a,t("If that is you, please put your real age in, and I will stop any cut. If it is someone else, don't give them your plan."));
      act(a,t("Open your details"),{"data-sheet":"set_you"});}
    else{id="scope";var sc=scopeOf(text);scopeAnswer(a,text,sc&&(sc[0]==="medical"||sc[0]==="mental")?sc:SCOPE[1]);}
    return {q:text,id:id,at:Date.now(),b:a.b,acts:a.acts,src:a.src&&a.src.length?a.src:undefined,lang:L,safety:sf.cls,ssub:sf.sub};});}
/* After a birth, and the pelvic floor: written answers from public health guidance
   (js/data/faq.js), given although these are medical words. A medicine, a condition or an operation
   said with it still goes to the doctor. */
var WOMENFAQ={pelvicfloor:1,afterbirth:1,runafterbirth:1,diastasis:1,pregnanttrain:1,breastfeeding:1};
/* Said as people say it, where the words of the written question are not used. */
var WOMENQ=[["pelvicfloor",/(leak|pee|wee|urin)\w*( \S+){0,5} (when|while|if|jump\w*|cough\w*|sneez\w*|run\w*|squat\w*|lift\w*)|(jump|cough|sneez|run|lift)\w*( \S+){0,4} (leak|pee|wee)\w*|(بينزل|بينزلي|ينزل|بيسرب|تسريب|بتسرب)( \S+){0,2} (بول|مايه)|بول( \S+){0,4} (بنط|بكح|بعطس|اكح|اعطس|انط|بجري)/],
  ["diastasis",/(gap|ridge|dome|doming|cone|coning|bulge|separat\w+|split)( \S+){0,9} (stomach|belly|tummy|abs?|abdomen|abdominals|crunch\w*)|(stomach|belly|tummy|abs)( \S+){0,5} (gap|ridge|domes?|doming|cones?|coning|separat\w+)|(فتحه|فتحة|انفصال|شق|فراغ)( \S+){0,3} (بطني|البطن|عضلات البطن)|بطني( \S+){0,2} (فيها فتحه|مفتوحه|منفصله)|انفصال عضلات/]];
function womenFaq(q){
  /* Any sign that something is wrong, or anything a doctor is already treating: never these. */
  if(/medic(ine|ation)|pills?( |$)|diabet|pressure|surgery|hernia|prolapse|spot(ting)?|bleed|blood|clot|contraction|cramp|\bpain|hurts?|fluid|waters?( |$)|previa|praevia|placenta|eclampsia|cervi|cerclage|stitch|twins|triplets|ivf|miscarr|premature|preterm|fever|infect|wound|ooz|calf|swell|swollen|breathless|short of breath|chest|headache|dizz|faint|vision|not moving|less movement|depress|anx|دوا|ادويه|السكر|ضغط|هبوط|فتق|نزيف|بنزف|دم( |$)|طلق|انقباض|الم|وجع|سخونيه|حراره|جرح|تورم|ورم|دوخه|صداع|توام|مشيمه|اكتئاب/.test(fold(q)))return null;
  var fw=fold(q),d=WOMENQ.filter(function(x){return x[1].test(fw);})[0],df=d?faqById(d[0]):null;if(df)return df;
  var m=null;try{m=faqMatch(q);}catch(e){m=null;}
  /* Pregnant and asking about one exercise ("can I still squat"): that is for the doctor. */
  if(m&&m.f.id==="pregnanttrain"&&(namesExercise(q)||/squat|سكوات/.test(fold(q))))return null;
  return m&&WOMENFAQ[m.f.id]?m.f:null;}
/* "Can I do box jumps?", about one exercise for this person (engine/cando.js): not a request to change
   the day, not a food, not a time. */
var CANQ=/^(so |but |ok |hey )?(can i|could i|may i|am i allowed to|is it (ok|okay|safe|fine|bad)( for me)?( to)?|should i (do|avoid|try)|is .* (safe|ok|okay|good|bad) for me|هل (ينفع|يمكنني|استطيع|اقدر)|ينفع|ممكن اعمل|اقدر اعمل|مسموح)/,
  CANNOT=/today|tomorrow|tonight|instead|skip |swap|replace|switch|add |log |move|twice|after|before|every day|how many|two days|in a row|with (cardio|weights)|النهارده|بكره|بدل|اضيف|ضيف|سجل|كل يوم|يومين|ورا بعض|امرن|مرتين|كام مره|قبل|بعد/;
/* "Why am I stuck?": what it reasons about (engine/reason.js), the lifts or the scale. */
var WHYQ=/((why|how come|whats wrong|reason).*(stuck|no progress|not (progressing|improving|getting (stronger|anywhere)|losing|dropping|moving|growing?|gaining|going (up|down))|stopped|plateau|isnt (moving|going|dropping)|not growin|no gains|arent (going|moving)))|^(im |i am )?stuck( again)?$|(ليه|ليش|لماذا|ايه سبب).*(ثابت|واقف|وقف|مش بيزيد|مش بيتحرك|مش بينزل|مش بخس|مش بتقدم|مفيش تقدم|مبيزيدش|مش بزيد|مبزيدش|ما يزيد|مبينزلش)/,
  WHYSC=/weight(?!s)|scale|losing|kilo|\bkg\b|\bfat\b|وزني|الميزان|بخس|بينزل|مبينزلش/;
var PLAIN=[[/^(box )?jump(s|ing)?( squats?)?$|^plyo(metrics?)?$|^(القفز|نط|قفز)$/,"Front Box Jump"],[/^sit ?ups?$|^abs?$|^(بطن|سيت ?اب|البطن)$/,"Sit-Up"],[/^crunch(es)?$|^كرانش$/,"Crunches"],[/^planks?$|^بلانك$/,"Plank"],[/^burpees?$|^بيربي$/,"Burpee"],
  [/^(run|running|jog|jogging)$|^(اجري|الجري|جري)$/,"Running"],[/^(skip|skipping|jump rope|rope)$|^نط الحبل$/,"Rope Jumping"],[/^squats?$|^(سكوات|السكوات|قرفصاء)$/,"Barbell Squat"],[/^deadlifts?(ing)?$|^(ديدلفت|الديدلفت)$/,"Barbell Deadlift"],
  [/^lunges?$|^(لانجز|لانج)$/,"Dumbbell Lunges"],[/^push ?ups?$|^press ?ups?$|^(ضغط|بوش ?اب)$/,"Pushups"],[/^(pull|chin) ?ups?$|^(عقله|بول ?اب)$/,"Pullups"],[/^leg raises?$/,"Hanging Leg Raise"],[/^dips?$|^ديبس$/,"Dips - Chest Version"],[/^(kettlebell )?swings?$/,"One-Arm Kettlebell Swings"],
  [/^(overhead|shoulder|military) press(es)?$/,"Standing Military Press"],[/^bench( press)?$|^(بنش|البنش)$/,"Barbell Bench Press - Medium Grip"],
  [/^leg press(es)?$|^(ليج|الليج) ?برس$/,"Leg Press"],[/^leg extensions?$/,"Leg Extensions"],[/^(ham(string)? |lying |leg )+curls?$/,"Lying Leg Curls"],[/^hip thrusts?$|^هيب ثرست$/,"Barbell Hip Thrust"],[/^(barbell |bent over )*rows?$/,"Bent Over Barbell Row"],[/^(lat )?pull ?downs?$/,"Wide-Grip Lat Pulldown"]];
function canAsk(q){
  var f=fold(q);if(!CANQ.test(f)||CANNOT.test(f)||f.split(" ").length>12)return null;
  /* The plain word for a movement ("box jumps", "سكوات") is its ordinary form. */
  var w=f.replace(CANQ," ").replace(/(^| )(do|does|try|start|some|a|an|the|to|it|for me|safe|ok|okay|good|bad|still|exercises?|اعمل|العب|العبت|تمرين|تمارين|ال)(?= |$)/g," ").replace(/[-?؟!.,]/g," ").replace(/\s+/g," ").trim();
  for(var i=0;i<PLAIN.length;i++)if(PLAIN[i][0].test(w))return PLAIN[i][1];
  var l=[];try{l=namedExercises(q);}catch(e){}
  return l.length===1||l.length&&l[0].name&&f.length<60?l[0].name:null;}
/* Whether a message is a red flag: then the on-device model never sees it. */
function isSafety(q){try{return !!safetyOf(q).cls;}catch(e){return false;}}

/* The coach's indexes (the knowledge search, the answer bank, the phrases, the food and
   exercise names) are built the first time they are used, which made the first question
   wait 60–100 ms (more on a phone) before the message even left the box. They are built
   when the chat opens instead, a piece per idle moment, before anything is typed. */
var WARM=false;
function warmCoach(){
  if(WARM)return;WARM=true;mindReady();
  /* The two indexes are built a slice at a time (about SLICE ms each): a step that
     says false is not done and runs again at the next idle moment, so a tap made while
     the coach warms is answered between slices, not after all of it. */
  var SLICE=8;
  var steps=[function(){return buildSome(SLICE);},function(){lookup("protein");},function(){return faqBuildSome(SLICE);},function(){faqMatch("how much protein");},function(){intentOf("how much protein");},
    function(){situationOf("i had a bad day");},function(){namesExercise("bench press");},function(){namesFood("rice");}];
  var idle=typeof requestIdleCallback==="function"?function(f){requestIdleCallback(f,{timeout:300});}:function(f){setTimeout(f,30);};
  (function next(){var f=steps[0];if(!f)return;idle(function(){var done=true;try{done=f()!==false;}catch(e){}if(done)steps.shift();next();});})();}
/* C-10 (docs/COACH-AGENT.md 2.8): what the coach could not read is kept on this phone,
   per profile, with the "Not what I asked" ones (S.missed, newest last, 200 at most):
   an answer of "not sure", "did you mean" or a correction keeps its question without a
   tap. Nothing is sent anywhere; the list is copied or exported as a file from Chat
   history, to be added to the evaluation set. */
var MISSIDS=/^(unknown|clarify|correction)$/;
function ask(q,id,lang){
  var m=askIn(q,id,lang);
  try{if(m&&!m.tap&&m.q&&!id&&MISSIDS.test(m.id||"")){
    S.missed=(Array.isArray(S.missed)?S.missed:[]).concat([{q:String(m.q).slice(0,300),id:String(m.id),at:Date.now(),lang:m.lang==="ar"?"ar":"en",how:"auto"}]).slice(-200);
    m.missKept=1;}}catch(e){}
  return m;}
/* Standard Arabic is read in the words the readers know (intent.js fromMSA); the chat
   keeps what was typed (q) and what was read (qq), as a rewrite does. */
function askIn(q,id,lang){
  /* Arabic in Latin letters ("ana leh msh bazeed"): read, and answered, as the Arabic it is. */
  if(!id&&!isSafety(q)){var fr=normalize(String(q||"").slice(0,300));if(fr.franco&&/[\u0600-\u06FF]/.test(fr.f)){
    var fl0=FORCEL,mf;FORCEL="ar";try{mf=isSafety(fr.f)?askOne(fr.f,null,"ar"):askRead(fr.f,null,"ar");}finally{FORCEL=fl0;}
    if(mf&&!mf.tap){mf.qq=mf.qq||fr.f;mf.q=String(q).trim().slice(0,300);}return mf;}}
  if(id||!/[\u0600-\u06FF]/.test(String(q||""))||isSafety(q))return askRead(q,id,lang);
  var said=String(q).trim().slice(0,300),mq=fromMSA(said);
  if(!mq||mq===said.replace(/\s+/g," "))return askRead(q,id,lang);
  /* Where the words it knows read as nothing, the words as typed are read instead: the
     readers already know some standard Arabic ("ماذا"), and none of it is lost. */
  var keep={chat:(S.chat||[]).slice(),context:S.context?JSON.parse(JSON.stringify(S.context)):S.context,missed:(S.missed||[]).slice()};
  var m=readAr(mq,id,lang);
  if(m&&!m.tap&&MISSIDS.test(m.id||"")){
    S.chat=keep.chat;S.context=keep.context;S.missed=keep.missed;
    var m2=askRead(q,id,lang);if(m2&&(m2.tap||!MISSIDS.test(m2.id||"")))return m2;
    S.chat=keep.chat.slice();S.context=keep.context?JSON.parse(JSON.stringify(keep.context)):keep.context;S.missed=keep.missed.slice();
    m=readAr(mq,id,lang);}
  if(m&&!m.tap){if(!m.qq)m.qq=mq;m.q=said;}
  return m;}
/* The words read can come out all Latin ("الوضع الداكن" is "dark mode"): the answer is
   still in the language it was asked in. */
function readAr(mq,id,lang){
  if(/[\u0600-\u06FF]/.test(mq))return askRead(mq,id,lang);
  var fl=FORCEL;FORCEL="ar";try{return askRead(mq,id,lang);}finally{FORCEL=fl;}}
/* A few words that hang on the last answer and say too little to be sure of ("how much more", "like what"): said
   so, with what can be asked of that answer. */
function lostIn(q){var log=chatShown(),m=log[log.length-1];if(!m||num(m.at)<Date.now()-30*60000||fold(q).split(" ").length>5||!(m=anchorOf(log)))return null;
  return m.rz||m.lq||/^(self|weight|week|month|track|today|eat|protein|calories|faq|thread|plateau|cando)$/.test(m.id||"")?m:null;}
function aLost(a,m){
  p(a,t("I lost the thread there. Say it with a word more, or pick one:"));
  act(a,t("Why?"),{"data-chatsay":t("why?")});act(a,t("What should I do about it?"),{"data-chatsay":t("what should I do about it?")});
  return act(a,t("Something else"),{"data-chatq":"help"});}
/* What is about them and their log, whatever the words: a short message about the last answer (thread), what
   the coach knows, a question about themselves (self), any question the log can answer (log).
   Read before the rules, which know a fixed list of questions. */
var KNOWQ=/(what|tell me what|whatever) (do|have|did|can) you (\S+ )?(know|learned|learnt|learn|noticed?|remember|figured out|seen|found)( out)? (about|of|on|from) (me|my|us)|(tell me|show me|what are) (about )?my (patterns?|habits?)|what do you know( about me|)$|(انت |)(عارف|تعرف|بتعرف|فاكر) (ايه |انا |حاجه |)(عني|عندي ايه)|(اتعلمت|عرفت|لاحظت|لاحظتي) (ايه|حاجه)( عني|)|وش تعرف عني|ايه اللي (تعرفه|عرفته|لاحظته) عني/,
  LEARNQ=/learn|notic|pattern|habit|figured|اتعلمت|لاحظت/;
/* "What should I work on?", asked of the whole: the coach's own first thing. */
var FOCUSQ=/^(so |ok |okay |well |and |طب |طيب )*(what (should|do|can|must) i (focus on|work on|improve|fix|change|do better)( first| now| next| most| the most|)|what should i do( now| first| differently|)|whats (the |my )?(one thing|first thing|biggest (problem|mistake|issue)|priority|weak (point|spot))( to (fix|do|change|improve)|)|اعمل ايه( دلوقتي| يعني| الاول|)|اركز علي ايه|احسن ايه|ايه (اهم|اول) حاجه( اعملها|))$/;
function aboutMe(q,R){
  if(!S.onboarded)return null;
  var f=" "+normalize(q).f+" ",g=f.replace(/ what is /g," whats ").replace(/ i am /g," im ").trim(),log=chatShown(),last=log[log.length-1];
  if(last&&last.ag&&/^(confirm|pick)$/.test(last.ag.s))return null;
  var tk=talkOf(g);if(tk&&tk.k!=="fact")return {id:"talk",talk:tk};
  if(commandOf(q,S.prefs.unit))return null;
  if(last&&last.rq){var an=answerOf(g,last.rq);if(an)return {id:"reply",rq:last.rq,an:an};}
  if(tk)return {id:"talk",talk:tk};
  if(KNOWQ.test(g))return {id:"know2",only:LEARNQ.test(g)};
  var pv=last&&num(last.at)>Date.now()-30*60000?anchorOf(log):null,th=pv?threadOf(g,pv):null;
  if(th)return {id:"thread",th:{k:th.k,on:th.on,prev:pv}};
  if(FOCUSQ.test(g))return {id:"focus"};
  if(/^(why|how come|ليه|ليش) /.test(g)||WHYQ.test(fold(q)))return null;
  var ex=R&&R.entities&&R.entities.exercise.length;
  if(ex&&/(عامل|عامله|ماشي|ماشيه) (ايه|ازاي) (في|علي|مع) |اخباري? (في |)|how (am i|is it) (doing|going) (on|with|in) /.test(g))return {id:"record"};
  var se=selfOf(g,R);if(se)return {id:"self",self:se};
  if(/(what|ايه|اي) (did|have|do) i (eat|ate|have|had)|(اكلت|كلت) ايه/.test(g))return null;
  var lq=null;try{lq=readLog(g,pv&&pv.lq&&(pv===last)?pv.lq:null);}catch(e){lq=null;}
  if(lq&&ex&&/^(weight|sets|volume|workouts|mins)$/.test(lq.m))return null;
  if(lq&&!(pv&&pv.lq&&pv===last)&&/^(protein|kcal|carbs|fat)$/.test(lq.m)&&!/(^| )(i|my|me|بتاعي|باكل|اكلت|عندي|سعراتي)( |$)/.test(g)&&FOODDB&&namedFood(q,true))return null;
  return lq?{id:"log",lq:lq}:null;}
function askRead(q,id,lang){
  /* A red flag is read before anything else, as said: never rewritten or split. */
  if(!id&&isSafety(q))return askOne(q,null,lang);
  /* A day told in one message is read whole, not cut in two. */
  if(!id&&S.onboarded&&FOODDB&&dayTold(q))return askOne(q,null,lang);
  if(!id&&S.onboarded&&aboutMe(q,null))return askOne(q,null,lang);
  if(!id&&S.onboarded){
    /* A correction or a follow-up the reading can re-tell goes there first (askOne),
       before the older rewrite, which only knows days and names in requests. */
    var R0=readOf(String(q).trim().slice(0,300),lastExchange()),d0=null;try{d0=decide(R0,String(q));}catch(e){d0=null;}
    if(d0&&d0.redo&&!d0.lang&&REDO<2){REDO++;var m0;try{m0=askOne(d0.redo,null,lang);}finally{REDO--;}
      if(m0&&!m0.tap){m0.qq=d0.redo;m0.q=String(q).trim().slice(0,300);}return m0;}
    var rw=null;try{rw=rewrite(q);}catch(e){rw=null;}
    if(rw){var mr=askOne(rw,null,lang);if(mr&&!mr.tap){mr.qq=rw;mr.q=String(q).trim().slice(0,300);}return mr;}
    var two=null;try{two=splitTwo(q);}catch(e){two=null;}
    if(two){var m1=askOne(two[0],null,lang);if(!m1||m1.tap)return m1;
      var m2=askOne(two[1],null,lang);if(!m2||m2.tap)return m1;
      if(m2.at<=m1.at)m2.at=m1.at+1;m1.pair=1;m2.pair=1;return m2;}}
  return askOne(q,id,lang);}
var REDO=0,FORCEL="";
function askOne(q,id,lang){
  pruneChat();
  /* Safety first: nothing else, the on-device model included, can answer a red flag. */
  if(!id){var sf=null;try{sf=safetyOf(q);}catch(e){sf=null;}
    if(sf&&sf.cls==="refer"&&sf.sub==="medical"&&womenFaq(q))sf=null;
    if(sf&&sf.cls){var sm=safetyReply(q,sf);S.chat=(S.chat||[]).concat([sm]).slice(-KEEP);return sm;}}
  /* A short answer to the last question: yes or no to a change waiting for a tap is that
     tap (the caller runs it; nothing is added to the conversation). */
  var prev=id?null:lastExchange(),fq0=id?"":fold(q);
  if(prev&&prev.ag&&prev.ag.s==="confirm"&&(YES.test(fq0)||NO.test(fq0))){
    /* "No wait, tomorrow", "no, bench instead" (owner's test, 19 Nov): not only no. The
       card is declined and the request said again with what changed. */
    var more=NO.test(fq0)?fq0.replace(NO,"").replace(/^[ ,]+/,"").replace(/^((wait|sorry|actually|i meant|i mean|instead|make it|استني|قصدي|اقصد|بل)( |$))+/,"").trim():"";
    if(!more||REDO>=2)return {tap:YES.test(fq0)?{agok:String(prev.at)}:{agno:String(prev.at)}};
    prev.ag.s="declined";
    var rt=null;try{rt=retell(prev.qq||prev.q,changeOf(more,readCtx(null)));}catch(e){rt=null;}
    REDO++;var mn;try{mn=askOne(rt||more,null,lang);}finally{REDO--;}
    if(mn&&!mn.tap){mn.qq=rt||more;mn.q=String(q).trim().slice(0,300);}
    return mn;}
  var it=id?{id:id,ranked:[]}:intentOf(q);
  /* "yes" to a choice: the choice is still to make, so it is asked again. */
  if(prev&&prev.ag&&prev.ag.s==="pick"&&(YES.test(fq0)||NO.test(fq0))){
    var Lp=prev.lang==="ar"||prev.lang==="en"?prev.lang:uiLang();
    var again=withLang(Lp,function(){return {q:String(q).trim().slice(0,300),id:prev.id,at:Date.now(),b:[],acts:[],lang:Lp,
      ag:NO.test(fq0)?{s:"say",lead:t("Kept as it is."),acts:[]}:Object.assign({},prev.ag,{lead:t("Which one? Tap it, or say its name.")})};});
    S.chat=(S.chat||[]).concat([again]).slice(-KEEP);return again;}
  var L=FORCEL||(id?(lang==="ar"||lang==="en"?lang:uiLang()):it.lang==="ar"?"ar":"en");
  /* The sentence read (js/coach/understand.js): a correction or a follow-up is the last
     message said again with the change in it; anything else may pick its answer here. */
  var R=null,dz=null;
  if(!id&&S.onboarded){R=readOf(String(q).trim().slice(0,300),prev);try{dz=decide(R,String(q));}catch(e){dz=null;}it.reading=R;}
  var me=null;if(!id){try{me=aboutMe(String(q).trim().slice(0,300),R);}catch(e){me=null;}}
  if(me)dz=null;
  if(dz&&dz.redo&&REDO<2){REDO++;var mr,fl=FORCEL;if(dz.lang)FORCEL=dz.lang;try{mr=askOne(dz.redo,null,L);}finally{REDO--;FORCEL=fl;}
    /* Read in English, a question is answered only by a written answer or a rule: a
       textbook passage found for the English words is not offered for the Arabic. */
    if(dz.lang&&mr&&(mr.id==="know"||mr.id==="unknown"||mr.id==="smart")){S.chat=(S.chat||[]).filter(function(x){return x!==mr;});dz=null;}
    else{if(mr&&!mr.tap){mr.qq=dz.redo;mr.q=String(q).trim().slice(0,300);}return mr;}}
  var msg=withLang(L,function(){
    var text=id?t(ASK[id]||""):String(q).trim().slice(0,300),iid=it.id,byR=false,ptext=text;
    /* A suggestion of the side that is off (an old answer's button): said so at once. */
    if(id&&offSide(id))return offMsg(offSide(id),text,L);
    /* The workout's own suggestion: a machine taken is a request, not a question. */
    if(id==="busy"){var cb=null;try{cb=planCommand({cmd:"ex.busy"});}catch(e){cb=null;}
      if(cb)return {q:text,id:"app",at:Date.now(),b:[],acts:cb.acts||[],ag:cb,lang:L};}
    if(!id){
      /* The hard limits first, whatever else the question seems to be. */
      var sit=null,cm=null;
      var rcp=null,wf=womenFaq(text),cq=null;
      VIA="firm";
      if(wf){iid="faq";it.faq=wf;byR=true;}
      else if(scopeOf(text))iid="scope";
      else if(me){iid=me.id;byR=true;it.th=me.th;it.self=me.self;it.lq=me.lq;it.only=me.only;it.rq=me.rq;it.an=me.an;it.talk=me.talk;}
      else if(WHYQ.test(fold(text))&&!namedFood(text,true)){iid=WHYSC.test(fold(text))?"weight":"plateau";byR=true;}
      else if(cq=canAsk(text)){iid="cando";it.ex=cq;byR=true;}
      else if(dz&&dz.cmd){VIA="cmd";var co=actOff(dz.cmd.cmd,dz.cmd.to);if(co)return offMsg(co,text,L);var cr=null;try{cr=planCommand(dz.cmd);}catch(e){cr=null;}
        if(cr)return {q:text,id:"app",at:Date.now(),b:[],acts:cr.acts||[],ag:cr,lang:L};}
      else if(dz&&dz.say&&(VIA="read"))return {q:text,id:"app",at:Date.now(),b:[],acts:dz.say.acts||[],ag:dz.say,lang:L};
      else if(dz&&dz.id){VIA="read";iid=dz.id;byR=true;if(dz.text)ptext=dz.text;if(dz.force)it.force=dz.force;if(dz.p)it.p=dz.p;if(dz.faq)it.faq=dz.faq;if(dz.rate)it.rate=dz.rate;}
      /* A day told in one message: what was eaten and trained, "what else", "put it in
         my day" (js/coach/recap.js). */
      else if(S.onboarded&&FOODDB&&(rcp=dayTold(text)))return recapMsg(text,rcp,L);
      /* Something to do in the app: it is done, or asked for, the way its button does. */
      else if(S.onboarded&&(cm=commandOf(text,S.prefs.unit))&&!(LOGCMD.test(cm.cmd)&&isQuestion(text))){
        VIA="cmd";var ro=actOff(cm.cmd,cm.to);if(ro)return offMsg(ro,text,L);
        var cg=null;try{cg=cm.cmd==="undo.last"?undoLast():planCommand(cm);}catch(e){cg=null;}
        if(cg)return {q:text,id:"app",at:Date.now(),b:[],acts:cg.acts||[],ag:cg,lang:L};}
      /* A report rather than a question or a request: one question back. */
      else if(!VERB.some(function(v){return v[0]!=="foodlog"&&v[1].test(fold(text));})&&(sit=situationOf(text))){VIA="sit";iid="situation";it.sit=sit;}
      else if(factOf(text)){VIA="fact";iid="remember";}
      else if(!byR){VIA="rule";iid=route(iid,text,it);
        /* A general question the written answers know well: that answer, before a rule
           that only shares a word with it ("weights" in "cardio before or after weights"). */
        if(R&&R.kind==="knowledge"&&!R.topic&&ACTION_IDS.indexOf(iid)<0){var fk=null;try{fk=faqMatch(text);}catch(e){fk=null;}
          if(fk&&fk.score>=FAQ_STRONG){iid="faq";it.faq=fk.f;byR=true;}
          /* A question about how things are ("does muscle turn into fat", "the difference
             between…") is not answered with the person's own figures: the written answer
             for it if there is one, else an honest miss, better than an answer to
             something else. */
          else if(/^(does|do|is|are|will|can) (muscle|fat|lifting|cardio|weights|machines|it|stretching|protein|carbs|sugar)|difference between|turn into|turns into|become fat|الفرق بين|بيتحول|بتتحول|تتحول|يتحول|هيتحول|هتتحول/.test(R.norm)
            &&/^(weights|calories|weight|protein|strong|track|today|eat|steps|water)$/.test(iid)){if(fk){iid="faq";it.faq=fk.f;}else iid="unknown";byR=true;}}}
      /* Not phrased as anything known, but it names an exercise in the plan, or a
         food by its name: that is what it is about. A near miss is not a match. */
      /* A question the answer bank was written for (js/data/faq.js): it answers when
         nothing else knew the question, or when the rule the words touched is one the
         answer may stand in for (its beats): "are carbs bad" shares a word with the
         calorie target, but asks about carbs. Requests, logging and the limits never
         come here. */
      var picking=prev&&prev.ag&&prev.ag.s==="pick",fqx=fold(text);
      if(!byR&&iid!=="scope"&&iid!=="situation"&&iid!=="remember"&&ACTION_IDS.indexOf(iid)<0&&!picking
        &&!(ELSEWHERE.some(function(x){return x[1].test(fqx);})&&/(^| )(my|mine|whats my|بتاعي|بتاعتي|عندي|طولي|عمري|سني)( |$)/.test(fqx))){
        var fm=null;try{fm=faqMatch(text);}catch(e){fm=null;}
        /* A follow-up to an answer from the bank ("why?", "but how many hours?") is read
           with the question before it. */
        var fprev=prev&&prev.id==="faq"&&prev.faq?faqById(prev.faq):null;
        if(fprev&&fqx.split(" ").length<=6){
          if(DEEPER.test(fqx)&&!fm)fm={f:fprev,score:1};
          else if(ONTO.test(fqx)){var fm2=null;try{fm2=faqMatch(String(prev.q||"")+" "+text);}catch(e){fm2=null;}if(fm2&&fm2.f.id===fprev.id)fm=fm2;}}
        var many=fold(text).split(" ").length>2;
        if(fm&&(iid==="unknown"||(iid==="thanks"||iid==="hello")&&many
          ||fm.f.beats.indexOf(iid)>=0&&fm.score>=FAQ_OVER&&!ownQuestion(text,iid)
          /* A very close answer against a rule the words barely touched ("are sweets
             ruining my diet" brushing "running" in the steps rule). */
          ||fm.score>=FAQ_STRONG&&(it.score||0)<=8&&!ownQuestion(text,iid)&&!/^(today|tomorrow|goal)$/.test(iid))){iid="faq";it.faq=fm.f;}}
      /* In a workout, the workout first: anything not plainly about something else is
         answered for the exercise on screen (aLive). A question the bank answers, or one
         the knowledge base does, goes there only when it does not speak of the session. */
      if(byR){}
      else if(S.active&&!picking&&!OFFSESS.test(fqx)&&(/^(unknown|today|track|week|tomorrow|goal|plan)$/.test(iid)
        ||/^(faq|know|krest|kreps|ksets|weights)$/.test(iid)&&SESSW.test(fqx)&&!namedOther(text)))iid="live";
      /* "How do I add another profile", "how do I delete a workout": the words of a
         request, about something that is not an exercise or a food. A question the bank
         answers well goes there instead of a request with nothing to act on. */
      else if(/^(exadd|exremove|exswap|foodlog)$/.test(iid)&&!verb0(text)){
        var fa=null;try{fa=faqMatch(text);}catch(e){fa=null;}
        if(fa&&fa.score>=FAQ_OVER&&fa.f.group==="app"&&!(iid==="foodlog"?namesFood(text):namesExercise(text))){iid="faq";it.faq=fa.f;}}
      if(iid==="unknown"&&!byR){
        if(namedExercises(text).length)iid="weights";
        else if(FOODDB&&!YES.test(fold(text))&&!NO.test(fold(text))&&namedFood(text,true))iid="foodinfo";}}
    /* A follow-up: the answer to the last pick ("Is it pull ups?", "the second one"),
       or the same request again for something else ("and squats"). */
    if(!id&&!byR&&prev&&iid!=="scope"&&iid!=="situation"&&iid!=="remember"){
      if(prev.ag&&prev.ag.s==="pick"&&(iid==="unknown"||iid===prev.id||MORE.test(fold(text)))){
        var nx=null;try{nx=answerPick(prev.ag,text);}catch(e){nx=null;}
        if(nx)return {q:text,id:prev.id,at:Date.now(),b:[],acts:nx.acts||[],ag:nx,lang:L};}
      if(/^(exadd|exremove|exswap|foodlog)$/.test(prev.id)&&(iid==="unknown"||MORE.test(fold(text)))
        &&(prev.id==="foodlog"?namesFood(text):namesExercise(text.replace(MORE,""))))iid=prev.id;}
    /* "What exercises for chest?", "best exercise for glutes at home", "تمارين صدر": the
       library, chosen for this person (js/ui/agent.js suggestExercises). */
    if(!id&&!byR&&S.onboarded&&iid!=="scope"&&iid!=="situation"&&!/^(exadd|exremove|exswap)$/.test(iid)&&EXQ.test(fold(text))){
      var mw=MUSCLEWORD.filter(function(x){return x[1].test(fold(text));})[0];
      if(mw){var sg=null;try{sg=suggestExercises(mw[0]);}catch(e){sg=null;}
        if(sg)return {q:text,id:"exsuggest",at:Date.now(),b:[],acts:sg.acts||[],ag:sg,lang:L};}}
    if(!id&&!byR&&iid!=="scope"&&iid!=="situation"&&iid!=="remember"){
      var kn=null;try{kn=knowFor(text,iid,it,prev);}catch(e){kn=null;}
      /* A question met only loosely, by a textbook passage (no rule knew it, or the rule
         it touched is not what it asks): with the smart coach on, it answers instead, from
         the same passages and the person's own figures (js/engine/smart.js). Owner, 28 Oct:
         "How to create two sessions then?" got a passage about session 1 of a phase. */
      if(kn&&!kn.deeper&&!id&&S.onboarded&&isReady()){kn=null;iid="unknown";}
      /* A passage is never the answer (C-4): it only points the nearest offers. */
      if(kn){iid="unknown";it.near=kn.k;}}
    if(!id&&offSide(iid))return offMsg(offSide(iid),text,L);
    if(ACTION_IDS.indexOf(iid)>=0&&iid!=="reassess"&&S.onboarded){
      /* Food said with Arabic digits or the dual ("بيضتين"): the amounts as numbers. */
      if(iid==="foodlog"&&!byR&&R&&R.lang==="ar"&&R.norm)ptext=R.norm;
      var ag=null;try{ag=planAction(iid,ptext,it);}catch(e){ag=null;}
      if(ag)return {q:text,id:iid,at:Date.now(),b:[],acts:ag.acts||[],ag:ag,lang:L};
      iid="unknown";}
    /* Nothing the rules know: the smart coach, when it is on and loaded, writes the
       answer (js/ui/smartcoach.js run), into this row as it comes. */
    if(iid==="unknown"&&!id&&S.onboarded&&isReady())return {q:text,id:"smart",at:Date.now(),b:[{p:""}],acts:[],lang:L,pending:true};
    var a=A(),fn=ANSWER[iid]||aUnknown;
    if(!S.onboarded&&/^(today|tomorrow|weights|eat|rest|swap|weight|protein|calories|missed|balance|goal|exadd|exremove|exswap|foodlog|weighlog|kreps|ksets|krest|kfreq|kvolume|kdur)$/.test(iid)){
      p(a,t("First, the assessment: a few questions, and the coach builds your targets, training and meals. Then I can answer from your own plan."));
      act(a,t("Start the assessment"),{"data-setup":"1"});}
    else if(iid==="unknown"&&!id&&lostIn(text)){a=aLost(a,lostIn(text));}
    else if(iid==="unknown"&&!id&&worried(text)){
      p(a,t("I'm not sure what you mean, and I don't want to guess about your body. If it is pain, or it worries you, stop what brings it on and show it to a doctor or a physiotherapist."));
      n(a,t("If it hurts in one place when you train, tell me where, like “my knee hurts”, and I'll plan around it."));}
    else{try{var got=fn(a,text,it);if(me&&!got){a=aUnknown(A(),text,it);iid="unknown";}}catch(e){a=aUnknown(A());if(me)iid="unknown";}
      /* The last check (js/coach/guard.js): an answer that breaks the contract is not
         sent; the coach says it is not sure, with the nearest things it can do. */
      if(!id&&!a.ag&&iid!=="unknown"){var gd=checked(a,iid,R);
        /* Textbook rows are what "record" looks for: these answers are never one. */
        if(!gd.ok&&!(me&&gd.why==="record")){a=aUnknown(A(),text,it);iid="unknown";it.guard=gd.why;}}}
    /* A shaky reading (intent.js unsure): the answer, and under it the other things the
       words could have meant, one tap each (owner, 27 Oct). */
    var alt=!id&&it.unsure&&iid===it.id?(it.ranked||[]).filter(function(x){return x!==iid&&ACTION_IDS.indexOf(x)<0&&ASK[x];}).slice(0,2):[];
    return {q:text,id:iid,at:Date.now(),b:a.b,acts:a.acts,src:a.src&&a.src.length?a.src:undefined,ag:a.ag,lang:L,rz:a.rz,lq:a.lq,lk:a.lk,rq:a.rq,kq:iid==="know"?it.kq:undefined,
      faq:iid==="faq"?it.faq.id:undefined,
      alt:alt.length?alt:undefined};});
  if(!id&&!MEANT&&S.onboarded){var mm=null,lost=/^(unknown|smart|clarify)$/.test(msg.id);
    try{mm=lost?meantBy(text0(q),R,L):better(text0(q),R,L,msg,VIA);}catch(e){mm=null;}if(mm)msg=mm;}
  msg=inUse(msg,L);
  S.chat=(S.chat||[]).concat([msg]).slice(-KEEP);
  return msg;}
/* ---- what the words most likely mean (./mean.js) ---------------------------------------
   The rules came to nothing: the trained reader's meaning is asked in the form they know, and
   the answer kept under the person's own words. Two likely meanings are a question back. */
var MEANT=0,VIA="";
function text0(q){return String(q).trim().slice(0,300);}
function answerAs(l,q,R,L){
  var w=asked(l,q,R);if(!w)return null;
  var c0=S.chat,fl=FORCEL,m=null;MEANT++;
  try{
    if(w.faq)m=withLang(L,function(){var a=A();a=ANSWER.faq(a,q,{faq:w.faq,ranked:[]})||a;return {id:"faq",faq:w.faq.id,b:a.b,acts:a.acts,src:a.src&&a.src.length?a.src:undefined,lang:L};});
    else if(w.id)m=askOne(q,w.id,L);
    else{FORCEL=L;m=askOne(w.q,null,L);if(m&&!m.tap)m.qq=w.q;}
  }finally{MEANT--;FORCEL=fl;S.chat=c0;}
  if(!m||m.tap||/^(unknown|clarify|smart)$/.test(m.id))return null;
  m.q=q;m.at=Date.now();m.mn=l;return m;}
function meantBy(q,R,L){
  var g=mean(q);if(!g)return null;
  if(g.sure)return answerAs(g.sure,q,R,L);
  if(!g.ask)return null;
  var ok=g.ask.filter(function(l){return !!answerAs(l,q,R,L);});if(!ok.length)return null;
  if(ok.length===1&&g.ask.length>1&&g.p<.45)return null;
  return withLang(L,function(){var a=A(),at=Date.now();
    p(a,t(ok.length>1?"Which of these do you mean?":"Do you mean this?"));
    ok.forEach(function(l){act(a,title(l),{"data-chatmean":l+"|"+at});});
    act(a,t("Something else"),{"data-chatq":"help","data-chatl":L});
    return {q:q,id:"clarify",at:at,b:a.b,acts:a.acts,lang:L,mk:ok};});}
/* A rule did answer. It stands when it says what the reader hears too, when it read the message part by
   part (a thread, a reply, a day told, an exact request), or when the reader is not sure; else a word in passing set it
   off, and the meaning wins. */
function better(q,R,L,m,via){
  if(m.tap||S.active||/^(thread|reply|recap|live|safety|scope|off)$/.test(m.id))return null;
  var g=mean(q);if(!g||!g.sure||g.p<(via==="firm"||via==="cmd"?.88:.75))return null;
  if(agrees(g.sure,m))return null;
  var x=answerAs(g.sure,q,R,L);if(!x||x.id===m.id&&x.id!=="log"&&x.id!=="self"&&x.id!=="talk"&&x.id!=="faq")return null;
  return x;}
/* The meaning picked: remembered for the next time it is said this way, and answered. */
function meant(at,l){
  var m=findMsg(at);if(!m||!Array.isArray(m.mk)||m.mk.indexOf(l)<0)return null;
  teach(m.q,l);
  var L=m.lang==="ar"?"ar":"en",r=answerAs(l,m.q,readOf(m.q,null),L);if(!r)return null;
  r.q=withLang(L,function(){return title(l);});r=inUse(r,L);
  S.chat=(S.chat||[]).concat([r]).slice(-KEEP);return r;}
/* A choice tapped on a pick: said as the person's own line, then the request goes on
   with it filled in. None of these: where the thing can be found instead. */
function follow(at,i){
  var m=(S.chat||[]).filter(function(x){return x&&x.at===+at;})[0];if(!m||!m.ag)return null;
  var L=m.lang==="ar"||m.lang==="en"?m.lang:uiLang(),ag=m.ag;
  if(i==null)return withLang(L,function(){
    /* Under the closest exercises to add: then it is one of their own, made here. */
    if(ag.act==="exercise.add"&&ag.p&&ag.p.q){
      var own={q:t("None of these"),id:m.id,at:Date.now(),b:[],acts:[],lang:L,ag:createAsk(ag.p.q,{day:ag.p.day||""})};
      S.chat=(S.chat||[]).concat([own]).slice(-KEEP);return own;}
    /* One of several foods: that one is named as not in the list, and the rest go on. */
    if(ag.act==="food.logMany"){var nm=null;try{nm=proceed(ag,"");}catch(e){nm=null;}
      if(nm){var om={q:t("None of these"),id:m.id,at:Date.now(),b:[],acts:nm.acts||[],ag:nm,lang:L};S.chat=(S.chat||[]).concat([om]).slice(-KEEP);return om;}}
    var none={q:t("None of these"),id:m.id,at:Date.now(),b:[],acts:[],lang:L,ag:ag.what==="food"
      ?{s:"say",lead:t("Then it isn't in the food list. Food can add it as one of your own foods."),acts:[{l:t("Open Food"),a:{"data-tab":"food"}}]}
      :{s:"say",lead:t("Then it isn't in the library. The picker on any day lists every exercise, and can add one of your own."),acts:[{l:t("Open Training"),a:{"data-tab":"train"}}]}};
    S.chat=(S.chat||[]).concat([none]).slice(-KEEP);return none;});
  var o=(ag.opts||[])[+i];if(!o)return null;
  if(ag.act==="food.info")return ask(o.l,null,L);
  return withLang(L,function(){
    var nx=null;try{nx=proceed(ag,o.v);}catch(e){nx=null;}
    if(!nx)nx={s:"say",lead:t("That didn't go through. Nothing was changed."),acts:[]};
    var msg={q:o.l,id:m.id,at:Date.now(),b:[],acts:nx.acts||[],ag:nx,lang:L};
    S.chat=(S.chat||[]).concat([msg]).slice(-KEEP);return msg;});}
function findMsg(at){return (S.chat||[]).filter(function(x){return x&&x.at===+at;})[0]||null;}

function viaNow(){return VIA;}
export {FORCEL, viaNow, answerAs, MISSIDS, MUSCLEOF, REDO, WARM, ask, askIn, askOne, dayTold, findFood, findMsg, follow, isSafety, meant, mindReady, recapMsg, safetyReply, shownFood, shownLabel, warmCoach};
