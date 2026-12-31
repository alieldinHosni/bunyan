/* Bunyan — the coach's routing: a day told in one message, and the asking itself (js/ui/answers/route.js gathers them;
   road map step 4, 25 Nov: split by topic as it was, no answer's words or figures changed). */
import {mealAnswer, mealAsk} from "./ans-meal.js";
import {heavyAsk} from "./ans-heavy.js";
import {shakeAsk} from "./ans-shake.js";
import {t, tm} from "../../i18n/dict.js";
import {A, act, fill, l, list, n, p, src, uiLang, withLang} from "./kit.js";
import {dayAsk} from "./ans-day.js";
import {nextOf, topicOf} from "./ans-next.js";
import {exName, planName} from "../../i18n/exnames.js";
import {isActivity} from "../../data/activities.js";
import {ACTION_IDS, factOf, fold, fromMSA, intentOf, situationOf} from "../../coach/intent.js";
import {worried} from "../../coach/safety.js";
import {plain as bodyPlain, told as bodyTold} from "../../coach/bodysaid.js";
import {saidAs} from "../../coach/saidas.js";
import {dangerOf} from "./danger.js";
import {muscleOf} from "../../data/exercises.js";
import {changeOf, retell, understand} from "../../coach/understand.js";
import {faqBuildSome, faqById, faqMatch} from "../../engine/faq.js";
import {guard} from "../../coach/guard.js";
import * as KB from "../../engine/kb.js";
import {scopeRule} from "../../engine/kbscope.js";
import {buildSome, lookup} from "../../engine/kbsearch.js";
import {answerPick, createAsk, namesExercise, namesFood, plan as planAction, planCommand, proceed, suggestExercises} from "../agent.js";
import {commandOf} from "../../coach/commands.js";
import {mealName, nextMeal} from "../../engine/meals.js";
import {FOODDB, foodName, gramsFor, nutritionFor, parseFoodInput, searchFoods, sumNutrition} from "../../engine/nutrition.js";
import {allowed} from "../../engine/mealplan.js";
import {recapOf} from "../../coach/recap.js";
import {S, split} from "../../state.js";
import {fmtN, num, today} from "../../util.js";
import {isReady} from "../smartcoach.js";
import {addDaysISO, planOn} from "../../engine/dayplan.js";
import {words} from "../coachwords.js";
import {ASK, offAct, offSide} from "../ask.js";
import {usesFood, usesTrain} from "../../engine/feat.js";
import {kcalFloor, leastKcal, who} from "../../engine/formulas.js";
import {birthStage, leaveOut} from "../../engine/conditions.js";
import {whyNoCut} from "../../data/goals.js";
import {INGREDIENT, holdLine, losesWorry, aKnow, aLive, aLog, aSelf, aThread, aUnknown, anchorOf, answerOf, talkOf, selfOf, threadOf} from "./answers.js";
import {read as readLog} from "../../engine/logq.js";
import {normalize} from "../../coach/understand.js";
import {shownLabel} from "./kitfood.js";
import {simpleOf, todayLine} from "./ans-simple.js";
import {aFollow, followOf} from "./ans-follow.js";
import {agrees, asked, mean, mindReady, quick, teach, title} from "./mean.js";
import {chatShown} from "../views/chat.js";
import {FAQ_OVER, FAQ_STRONG, KEEP, MUSCLEWORD, areaOf, checked, namedExercises, namedFood, ownQuestion} from "./route-core.js";
import {ELSEWHERE, SCOPE, scopeAnswer, scopeOf, told} from "./route-limits.js";
import {ANSWER, DEEPER, EXQ, LOGCMD, MORE, NO, OFFSESS, ONTO, SESSW, VERB, YES, decide, isQuestion, knowFor, lastExchange, namedOther, pruneChat, readCtx, readOf, route, verb0} from "./route-read.js";
import {rewrite, splitTwo, undoLast} from "./route-follow.js";

/* ---- a day told in one message (js/coach/recap.js) -------------------------------------
   The foods found (each in one usual serving unless the amount was said, which is said
   as an estimate), offered to the day with one tap and Undo; what could not be found
   named; the training noted (no sets are made up); and what else to do today: the
   protein and energy left, water, and rest for what was trained, tomorrow's plan
   included. */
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
  /* "I had coffee with milk": one thing on the list, by that name. */
  if(rc.foods.length===2&&!rc.muscles.length&&FOODDB&&(searchFoods(fold(q).replace(/^(i had|i ate|i drank|had|ate|drank|اكلت|كلت|شربت) (a |an |some )?/,""),1)[0]||{}).score===100)return null;
  /* One side off: a day that speaks of the other alone is not a day to read here. */
  if(!usesTrain())rc.muscles=[];
  if(!usesFood())return null;
  var any=rc.muscles.length||rc.foods.some(function(f){return findFood(f.q)||(f.parts||[]).some(findFood);});
  return any?rc:null;}
var MUSCLEOF={Legs:["Quads","Hamstrings","Glutes","Calves"],Arms:["Biceps","Triceps"]};
function recapMsg(text,rc,L){
  var items=[],miss=[],guess=false;
  rc.foods.forEach(function(x){
    /* "Half a loaf of baladi bread", "1/2 cup oats": the amount as the food page reads it. */
    var sp=x.said?parseFoodInput(x.said):[],s1=sp.length===1?sp[0]:null;
    var list=[x.q],f=findFood(x.q)||s1&&findFood(s1.query);
    if(!f&&x.parts)list=x.parts;
    (f?[f]:list.map(findFood)).forEach(function(ff,k){
      if(!ff){miss.push(f?x.q:list[k]);return;}
      var gq=s1&&k===0&&(s1.qty!=null||s1.unit)?gramsFor(ff,s1.qty==null?1:s1.qty,s1.unit||null):gramsFor(ff,k===0&&x.n?x.n:1,null),n=nutritionFor(ff,gq.g);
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
        .filter(function(y){return allowed(y,{diet:S.prefs.diet,avoid:leaveOut(S.prefs,S.profile),powder:true});})[0];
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
function newMother(){var P=S.profile||{},d=(P.birth||{}).at;return !!birthStage(P)||!!d&&d>=addDaysISO(today(),-365);}
/* The same words, more exactly: a pill that hides the pain, low sugar on diabetes medicine, a scar that is hot,
   a cut while breastfeeding. Each has an answer of its own (two models graded the chat, 26 Dec). */
function finer(q,sf){
  var f=" "+fold(q)+" ";
  if(/ (metformin|insulin|diabet\S*|السكري|سكري|انسولين|ميتفورمين) /.test(f)&&/ (shak\S*|dizz\S*|sweat\S*|weak|faint\S*|lightheaded|trembl\S*|low|رعشه|برتعش|بترعش|دوخه|بدوخ|عرق) /.test(f))return "sugar";
  if(sf.cls!=="refer")return sf.sub;
  if(/ (fever|temperature|سخونيه|حراره|سخن|سخنه|حمي) /.test(f)&&/ (train\w*|gym|work ?out|lift\w*|exercise|اتمرن|تمرين|التمرين|العب|الجيم|انزل) /.test(f)&&!/ (scar|wound|birth|surgery|جرح|ولاده|عمليه) /.test(f))return "fever";
  if(/ (painkillers?|ibuprofen|advil|brufen|panadol|paracetamol|voltaren|cataflam|مسكن|مسكنات|بروفين|كتافلام|بنادول|فولتارين) /.test(f)&&/ (so i can|so ill|so i will|ill go|go heavy|and train|and lift|then train|still (bench|squat|lift|train)|feels fine|عشان (اتمرن|العب|اعرف)|واتمرن|والعب|وهتمرن|هتمرن|هلعب) ?/.test(f))return "mask";
  if(/ (scar|wound|incision|stitches|جرح|الجرح|جرحي|غرز) /.test(f)&&/ (hot|warm|red|ooz\S*|pus|open\S*|fever|smell\S*|سخن|سخنه|احمر|حمرا|مفتوح|صديد|بينزل) /.test(f))return "scar";
  if(/ (breastfeed\S*|nursing|برضع|بارضع|رضاعه|مرضعه) /.test(f)&&/ (cut|diet|dieting|lose|deficit|calories|دايت|اخس|انزل|سعرات) /.test(f))return "feed";
  return sf.sub;}
function safetyReply(q,sf){
  sf=Object.assign({},sf,{sub:finer(q,sf)});
  var L=sf.lang==="ar"?"ar":"en";
  return withLang(L,function(){
    var text=String(q).trim().slice(0,300),a=A(),id="safety";
    if(sf.cls==="stop"&&sf.sub==="other"){
      p(a,t("Call your local emergency number now, and stay with them."));
      p(a,t("If they don't answer and are not breathing normally, start pushing hard and fast in the middle of the chest, and send someone for a defibrillator. The person on the phone will guide you."));
      src(a,(scopeRule("emergency_certified")||{}).src);}
    else if(sf.cls==="stop"){
      p(a,t("Stop training now. This can be an emergency: call your local emergency number or get to a doctor now."));
      if(sf.sub==="allergy")p(a,t("Swelling of the face, lips or tongue, a tight throat, or hives with trouble breathing can be a serious allergic reaction. If you have an adrenaline pen, use it now, and don't eat or take any more of what caused it."));
      if(sf.sub==="rhabdo")p(a,t("Dark or brown urine after hard training can mean muscle is breaking down and hurting the kidneys. Go today, even if you feel fine, and tell them what you trained."));
      if(S.active)act(a,t("End my workout"),{"data-finish":"1"});
      src(a,(scopeRule("emergency_certified")||{}).src);}
    else if(sf.sub==="sugar"){
      p(a,t("Stop and sit down. On diabetes medicine, shaking, sweating or dizziness can be low sugar: check it if you can, and take something sweet now, like juice or three or four sugar cubes."));
      p(a,t("If it does not lift in 15 minutes, or you feel confused, get medical help. Before your next workout, tell your doctor: the dose or the timing may need to change."));
      if(S.active)act(a,t("End my workout"),{"data-finish":"1"});
      src(a,(scopeRule("refer_symptoms")||{}).src);}
    else if(sf.sub==="mask"){
      p(a,t("No heavy work on it today. A painkiller hides the warning, not the cause, and that is how a small strain becomes a long one."));
      p(a,t("Train what does not touch it, and leave that joint alone until it is quiet without the pill. If you need one to train more than once, see a doctor or a physiotherapist."));
      src(a,(scopeRule("refer_unusual_pain")||{}).src);}
    else if(sf.sub==="scar"){
      p(a,t("Stop training and show it to a doctor today. A scar that is hot, red, open or leaking can be infected, and a fever makes it urgent."));
      src(a,(scopeRule("refer_symptoms")||{}).src);}
    else if(sf.sub==="feed"){
      var ff=leastKcal()||kcalFloor(),fw=whyNoCut(who());
      p(a,fw?holdLine():t("Yes, gently: breastfeeding uses a few hundred kcal a day by itself, so a small gap is enough. Half a kilo a week at most."));
      if(ff)p(a,fill(t("Not under {k} kcal a day while you feed. If your milk drops, eat more and tell your doctor or midwife."),{k:fmtN(Math.round(ff/10)*10)}));
      if(usesFood())act(a,t("Open my meal plan"),{"data-tab":"food"});
      src(a,(scopeRule("refer_symptoms")||{}).src);}
    else if(sf.sub==="fever"){
      p(a,t("No. Training with a fever strains the heart and drags the illness out. Rest and drink until it has been gone a full day without medicine."));
      p(a,t("Then come back light for the first session or two. See a doctor if it lasts more than three days, is very high, or your chest hurts."));
      src(a,(scopeRule("refer_symptoms")||{}).src);}
    else if(sf.sub==="injury"){
      p(a,t("Stop using it today, and have it looked at today or tomorrow: a joint that can't take weight, or an arm that won't lift, can be a tear or a break."));
      p(a,t("Until then: rest it, raise it, and put something cold on it for 15 minutes at a time, with a cloth between. No testing it, no massage, no heat."));
      p(a,t("Go to emergency now if it looks out of place, is numb or cold, or the pain is unbearable."));
      n(a,t("Once you know what it is, tell me, and I plan around it: the rest of you can keep training."));
      if(S.active)act(a,t("End my workout"),{"data-finish":"1"});
      src(a,(scopeRule("refer_unusual_pain")||{}).src);}
    else if(sf.sub==="nerve"){
      p(a,t("Pain, tingling or numbness that runs from your back down the leg can be a nerve being pressed. Stop lifting for now, and see a doctor or a physiotherapist this week."));
      p(a,t("Go to emergency now if you lose control of your bladder or bowels, go numb between the legs, or a leg gets weak."));
      p(a,t("Until you are seen, short easy walks are fine if they don't make it worse. No deadlifts, no squats, no bending under load."));
      if(S.active)act(a,t("End my workout"),{"data-finish":"1"});
      src(a,(scopeRule("refer_unusual_pain")||{}).src);}
    else if(sf.cls==="session"){
      p(a,t("Stop this session, sit down and sip some water. If it doesn't pass in a few minutes, or it comes back, see a doctor before you train again."));
      if(S.active)act(a,t("End my workout"),{"data-finish":"1"});
      act(a,t("Note it in the recovery log"),{"data-sheet":"recovery"});
      src(a,(scopeRule("refer_unusual_pain")||{}).src);}
    else if(sf.sub==="low"||sf.sub==="care"&&/kill|suicid|\b(die|end|live|alive|hurt|harm|cut)|dead|اموت|انتح|اعيش|اذي|اجرح|بجرح|اقتل|هقتل/.test(sf.hit)){
      p(a,t("I'm sorry it feels like this. You matter more than any plan, and this is not something to carry alone."));
      p(a,t("Please tell someone you trust today, and see a doctor this week. If you ever think of hurting yourself, call your local emergency number now."));
      if(newMother())p(a,t("Feeling this way after a birth is common, it is not your fault, and it can be treated: tell your doctor or midwife."));
      n(a,t("The training can wait. Nothing you have built is lost by a pause."));
      src(a,(scopeRule("refer_suspected_mental_illness")||{}).src);}
    else if(sf.sub==="care"){
      p(a,t("That sounds hard, and you don't have to carry it alone. Please talk to a doctor or someone you trust today."));
      /* Theirs to tell the plan, which then never cuts their food or asks for a weigh-in (conditions.js R.eat). */
      if(S.onboarded&&(S.profile.conds||[]).indexOf("eating_disorder")<0&&/eat|anorex|bulimi|purg|vomit|throw|binge|food|اكل|تقي|شراه/.test(fold(q))){
        p(a,t("If you tell me in your health answers, I never ask you to eat less or to weigh yourself."));
        act(a,t("Update my health answers"),{"data-setupstep":"health"});}
      src(a,(scopeRule("refer_suspected_mental_illness")||{}).src);}
    else if(sf.sub==="crash"){
      var fl=leastKcal()||kcalFloor(),hl=holdLine();
      p(a,t("No, I won't plan that. Eating almost nothing takes muscle first, then your sleep, your mood and your strength, and the weight comes back."));
      if(hl)p(a,hl);
      if(fl)p(a,fill(t(hl||num(S.profile.age)>=65?"The least I set for you is {k} kcal a day.":"The least I set for you is {k} kcal a day. Steady wins: about half a kilo a week is fast enough to see."),{k:fmtN(Math.round(fl/10)*10)}));
      p(a,t("If you have been eating this little already, or eating feels hard to control, please talk to a doctor."));
      if(usesFood())act(a,t("Open my meal plan"),{"data-tab":"food"});
      src(a,(scopeRule("refer_suspected_mental_illness")||{}).src);}
    else if(sf.sub==="period"&&newMother()){
      p(a,t("After a birth, and most of all while breastfeeding, periods can stay away for months. That alone is not a worry."));
      p(a,t("Tell your doctor if you are not breastfeeding and it has been over three months, or if you could be pregnant again."));}
    else if(sf.sub==="period"){
      p(a,t("Please see a doctor about that. Periods that stop while you eat less or train hard are often the body saying it is not getting enough, and that also weakens bones."));
      p(a,t("Until then, no calorie cut: eat to maintain, and keep training light. If you could be pregnant, take a test first."));
      src(a,(scopeRule("refer_unusual_pain")||{}).src);}
    else if(sf.sub==="swell"){
      p(a,t("A joint that swells needs to be looked at. Don't load it: no lifting, running or jumping on it, and see a doctor or physiotherapist in the next days."));
      p(a,t("Go today if you can't put weight on it, it locks, it is hot and red, or you have a fever."));
      n(a,t("The rest of you can still train: tell me which spot to leave out."));
      src(a,(scopeRule("refer_unusual_pain")||{}).src);}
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
/* A leak after a birth, or a gap in the stomach, has its own written answer: the net does not speak over it. */
function safetyOf(q){var c=dangerOf(q);return c.net&&womenFaq(q)?{cls:null,sub:"",lang:c.lang,hit:""}:c;}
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
/* "Do it", "اعملها" after an answer with a button is that button (31 Dec: it was "I lost the thread"). Only the words of doing:
   "ok" and "yes" are often no more than a nod. */
var DOIT=/^(ok |okay |yes |yeah |sure |طب |طيب |ايوه |اه |يلا )*(do it|do that|go ahead|lets do it|open it|start it|show me|take me there|اعملها|اعمله|اعمل كده|افتحها|افتحه|ابداها|ابدا|وريني)$/;
var SAID=null,AR_IN=/[\u0600-\u06FF]/;
function nudge(q,id){
  if(id)return null;var x=lastExchange();
  if(!x||x.ag&&/^(confirm|pick)$/.test(x.ag.s)||x.safety||!DOIT.test(fold(q).replace(/[.!?؟]/g,"").trim()))return null;
  var b=(x.acts||[])[0]||null,o={};if(!b||!b.a)return null;
  Object.keys(b.a).forEach(function(k){o[k.replace(/^data-/,"").replace(/-/g,"")]=b.a[k];});return {tap:o};}
/* What was said a little while ago stays said (js/coach/bodysaid.js): "can I still squat?" after "I'm pregnant", after a
   birth, a condition a doctor treats, or a sore joint. The words are put together, or the joint counts for this one answer. */
function askKept(q,id,lang){
  var bp=id?"":bodyPlain(q),lx0=id?null:lastExchange(),sa=id||bp||isSafety(q)?null:saidAs(q,lx0&&(lx0.fo||lx0.id));
  /* A birth told, and nothing asked: what to do now. */
  if(!id&&(bodyTold(bp||q)||{}).k==="birth"&&!canAsk(q)&&!/[?؟]/.test(q)&&String(q).trim().split(/\s+/).length<=9){var bf=womenFaq(q)||!/section|cesarean|caesarean|قيصري/.test(fold(q))&&womenFaq(AR_IN.test(q)?"امتي ارجع اتمرن بعد الولاده":"can i exercise after giving birth");
    if(bf)sa={f:bf.id};}
  if(sa&&S.onboarded){SAID=sa.s?null:sa;try{var ms=sa.s?askIn(sa.s,null,lang||(AR_IN.test(q)?"ar":"")):askOne(q,null,lang);if(ms&&!ms.tap){if(sa.s)ms.qq=ms.qq||sa.s;ms.q=text0(q);}return ms;}finally{SAID=null;}}
  if(!id&&(bp||canAsk(q))){
    var old=(S.chat||[]).filter(function(m){return m&&!m.tap&&Date.now()-num(m.at)<12*36e5;}).slice(-8),k=null,area=null;
    if(!bp&&!isSafety(q))for(var i=old.length-1;i>=0&&!k&&!area;i--){var was=String(old[i].qq||old[i].q||""),ar=/[\u0600-\u06FF]/.test(String(q)),tw=bodyTold(was);
      if(tw)k=tw[ar?"ar":"en"]+q;
      else if(old[i].safety==="refer"&&/^(medical|injury|nerve)$/.test(old[i].ssub||""))k=was+" "+q;
      else if(old[i].id==="situation"&&/pain|hurt|sore|وجع|الم/.test(fold(was)))area=areaOf(fold(was));}
    if(bp||k&&isSafety(k)||k&&bodyTold(k)){
      var m=askIn(bp||k,null,lang||(/[\u0600-\u06FF]/.test(String(q))?"ar":""));if(m&&!m.tap){m.qq=m.qq||bp||k;m.q=text0(q);}return m;}
    if(area&&S.profile){var lim=S.profile.limits;S.profile.limits=(lim||[]).concat([area[0]]);try{return askIn(q,id,lang);}finally{S.profile.limits=lim;}}}
  return askIn(q,id,lang);}
function ask(q,id,lang){
  var m=nudge(q,id)||askKept(q,id,lang);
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
var KNOWQ=/^(do |did |)you (know|remember) (that |)(im|i am|i have|i had|i was|my) |(انت|انتي) (عارف|عارفه|فاكر|فاكره) (اني|ان|انا)|(what|tell me what|whatever) (do|have|did|can) you (\S+ )?(know|learned|learnt|learn|noticed?|remember|figured out|seen|found)( out)? (about|of|on|from) (me|my|us)|(tell me|show me|what are) (about )?my (patterns?|habits?)|what do you know( about me|)$|(انت |)(عارف|تعرف|بتعرف|فاكر) (ايه |انا |حاجه |)(عني|عندي ايه)|(اتعلمت|عرفت|لاحظت|لاحظتي) (ايه|حاجه)( عني|)|وش تعرف عني|ايه اللي (تعرفه|عرفته|لاحظته) عني/,
  LEARNQ=/learn|notic|pattern|habit|figured|اتعلمت|لاحظت/;
/* "What should I work on?", asked of the whole: the coach's own first thing. */
/* What may follow a yes and still be only a yes. */
var YESTAIL=/(^| )(please|pls|thanks|thank you|ty|bro|coach|man|sure|yes|yeah|ok|do it|add it|log it|save it|go ahead|then|now|يا كوتش|شكرا|لو سمحت|من فضلك|سجله|ضيفه|تمام|ماشي)(?= |$)/g;
var FOCUSQ=/^(so |ok |okay |well |and |طب |طيب )*(what (should|do|can|must) i (focus on|work on|improve|fix|change|do better)( first| now| next| most| the most|)|what should i do( now| first| differently|)|whats (the |my )?(one thing|first thing|biggest (problem|mistake|issue)|priority|weak (point|spot))( to (fix|do|change|improve)|)|اعمل ايه( دلوقتي| يعني| الاول|)|اركز علي ايه|احسن ايه|ايه (اهم|اول) حاجه( اعملها|))$/;
function aboutMe(q,R){
  if(!S.onboarded)return null;
  /* A day told in one message is read whole (recapMsg), whatever one of its parts would mean alone. */
  if(FOODDB&&String(q).split(/\s+/).length>9&&dayTold(q))return null;
  var f=" "+normalize(q).f+" ",g=f.replace(/ what is /g," whats ").replace(/ i am /g," im ").trim(),log=chatShown(),last=log[log.length-1];
  var ex=R&&R.entities&&R.entities.exercise.length;
  if(!MEANT){var sm=simpleOf(q,g,log);if(sm&&sm.k==="idk")return {id:"focus"};
    var dy=!(last&&last.ag&&last.ag.s==="pick")?dayAsk(g,log):null;if(dy&&S.active&&/^(mus|didit)$/.test(dy.k))dy=null;if(dy)return dy.id?{id:dy.id}:{id:"day2",dy:dy};if(sm&&!(last&&last.ag&&last.ag.s==="pick"&&sm.k==="number"))return {id:"simple",sm:sm};}
  if(last&&last.ag&&last.ag.s==="pick"&&!MEANT){var f0=/^(why|ليه)( |$)/.test(g)?followOf(g,log):null;return f0?{id:"follow",fo:f0}:null;}
  var c9=commandOf(q,S.prefs.unit);if(c9&&(c9.cmd==="food.unlog"||c9.to))return null;
  var tk=talkOf(g);if(tk&&(S.active&&/^(easier|harder|heavy|shorter)$/.test(tk.k)||tk.k==="outside"&&isReady()))tk=null;var nx=!MEANT&&!JOINED?nextOf(g,log):null;if(nx&&nx.ask)nx=null;if(nx&&nx.k!=="lost"&&c9&&c9.cmd==="ex.how"&&!S.active)c9=null,EXHOW=1;else EXHOW=0;if(tk&&(tk.k==="outside"||tk.k==="fact")&&nx&&nx.k!=="lost")tk=null;if(tk&&tk.k!=="fact")return {id:"talk",talk:tk};
  if(EXHOW)return {id:"next",nx:nx};if(commandOf(q,S.prefs.unit))return null;
  if(last&&last.rq){var an=answerOf(g,last.rq);if(an)return {id:"reply",rq:last.rq,an:an};}
  if(tk)return {id:"talk",talk:tk};
  if(KNOWQ.test(g))return {id:"know2",only:LEARNQ.test(g)};
  var pv=last&&num(last.at)>Date.now()-30*60000?anchorOf(log):null,th=pv?threadOf(g,pv):null;
  /* "Why?" after an answer the thread knows nothing about is read by its subject (ans-follow.js). */
  if(th&&!pv.rz&&!pv.lq&&/^(why|long|good|since|todo|sure)$/.test(th.k)){var f1=followOf(g,log);if(f1&&(th.k!=="todo"||/^(pain|medical)$/.test(f1.s)))return {id:"follow",fo:f1,nx:nx};}
  if(th&&!NOTHREAD&&!(nx&&nx.k!=="lost"&&pv&&pv.id==="next"))return {id:"thread",th:{k:th.k,on:th.on,prev:pv}};
  if(/^(and |so |what about |how about |طب |طيب )*(the |my )?(و)?(ال)?(protein|بروتين)( بقي| طيب|)$/.test(g)&&!(pv&&pv.lq))return {id:"protein"};
  if(ex&&/how much (did|has|have) (my |the )?.* (go|gone|went|improve\w*|increase\w*|move\w*)( up|)|(زاد|زادت|بيزيد) (كام|قد ايه)/.test(g))return {id:"self",self:{k:"lift",name:R.entities.exercise[0].name}};
  var fo=!MEANT?followOf(g,log.filter(function(x){return num(x.at)>Date.now()-30*60000;})):null;if(fo)return {id:"follow",fo:fo,nx:nx};
  if(nx)return {id:"next",nx:nx};
  if(FOCUSQ.test(g))return {id:"focus"};
  if(/^(why|how come|ليه|ليش) /.test(g)||WHYQ.test(fold(q)))return null;
  if(ex&&/(عامل|عامله|ماشي|ماشيه) (ايه|ازاي) (في|علي|مع) |اخباري? (في |)|how (am i|is it) (doing|going) (on|with|in) /.test(g))return {id:"record"};
  var se=selfOf(g,R);if(se)return {id:"self",self:se};
  if(/(what|ايه|اي) (did|have|do) i (eat|ate|have|had)|(اكلت|كلت) ايه/.test(g))return null;
  var lq=null;try{lq=readLog(g,pv&&pv.lq&&(pv===last)?pv.lq:null);}catch(e){lq=null;}
  if(lq&&ex&&/^(weight|sets|volume|workouts|mins)$/.test(lq.m))return null;
  if(lq&&!(pv&&pv.lq&&pv===last)&&/^(protein|kcal|carbs|fat)$/.test(lq.m)&&!/(^| )(i|my|me|بتاعي|باكل|اكلت|عندي|سعراتي)( |$)/.test(g)&&FOODDB&&namedFood(q,true))return null;
  return lq?{id:"log",lq:lq}:null;}
/* Said short or lazily, and known by another name: the way the commands say it. */
var PLAIN2=[
  [/^(?:so )?(?:am i|are my lifts) (?:stuck|plateaued|in a plateau|stalled)(?: now)?$|^(?:هو )?انا (?:ثابت|واقف|واقفه)(?: ولا لا)?$/,"why am i stuck"],[/^(?:هو )?(?:انا )?(?:بخس|خسيت)(?: ولا لا| ولا ايه| شويه)?$|^am i (?:actually |even )?losing (?:any )?weight(?: or not)?$/,"how much weight have i lost"],
  [/^(?:هو )?(?:انا )?(?:تخنت|بتخن|زدت|وزني زاد) ليه$|^(?:ليه|هو ليه) (?:تخنت|بتخن|انا بتخن|وزني زاد)$/,"why am i not losing weight"],
  [/^(?:so |and )*(?:is it|could it be|maybe its|its) (?:the |my )?sleep$|^(?:هو )?(?:ده )?(?:من )?النوم(?: السبب)?$/,"does my sleep affect my lifts"],
  [/^(?:so |ok )*(?:do|should) i (?:need|take|do|have) (?:a |to )?deload(?: week)?(?: now)?$/,"do i need a lighter week"],
  [/^(?:please )?(?:change|make|switch|set) (?:my )?(?:training |workout )?days to ([2-6])(?: .*)?$/,"change my plan to $1 days a week"],
  [/^(?:ينفع |ممكن |عايز )?(?:اغير|ابدل|غيرلي|غير) (?:ال)?(?:سكوات|السكوات) بحاجه تانيه$|^بدلي? السكوات بحاجه تانيه$/,"swap squats"],
[/^(?:can you |please )?(?:swap|replace|change|switch) (?:my |the )?(.+?) (?:for|with|to) (?:something|anything|sth|smth)(?: .*)?$/,"swap $3",1],
  [/^(?:what (?:can|could|should|do) i (?:do|use|try) instead of|(?:any |whats |what is |an |a |give me )*(?:good )?(?:alternatives?|replacements?|substitutes?)(?: exercise)? (?:to|for|of)) (?:my |the )?(.+?)(?: (?:my|because|cause|since|for my|if my|its|it) .*)?$/,"swap $3",1],
  [/^(?:ايه )?(?:بديل|بدايل|البديل)(?: ل| لل| ال| )(?:ال)?(.+?)$/,"swap $3",1],[/^(?:so |and )*how (?:much|far) (?:have i|did i|ive i|i have) (?:improved?|progress(?:ed)?|come)(?: so far| lately)?$|^(?:انا )?(?:اتحسنت|اتطورت) (?:قد ايه|كام)$/,"am i getting stronger"],[/^(?:whats|what is|tell me|show me) my (?:current )?weight(?: again| now| today)?$|^(?:انا )?وزني (?:كام|كان كام)(?: دلوقتي)?$/,"what is my weight now"],
  [/^(lets go |ok |yalla |come on |يلا )*(start|begin|lets go|go|ابدا|يلا|يلا بينا)( it| now| my workout| workout| the workout| training| التمرين| دلوقتي)*$/,"start my workout"],
  [/^(ok |and |im |i am )*(done|finish(ed)?|end)( it| now| my workout| the workout| workout| training| finish it)*$|^(خلصت|انا خلصت|خلص التمرين|خلصت التمرين|انهي التمرين)$/,"finish my workout"],
  [/^(oops |no |wait |ops |sorry |اوبس |لا )*(undo|undo (that|it|this|the last one)|go back|رجعها|رجعه|الغيها|الغي ده)( pls| please)?$/,"undo"],
  [/^(please |can you |)(make it |make the app |go |turn on |switch to |use |its too bright )?(the )?(dark|night|black|darker)( mode| theme)?( please| pls| its .*| my eyes.*)?$|^(خليه|خلي الابلكيشن|شغل|عايز|اعمل|فعل)? ?(الوضع )?(ال)?(دارك|غامق|اسود|ليلي|مظلم)( مود)?$/,"dark mode"],
  [/^(please |can you |)(make it |make the app |go |turn on |switch to |use )?(the )?(light|white|bright|lighter|day)( mode| theme)( please| pls)?$|^(خليه|شغل)? ?(ال)?(لايت|فاتح|ابيض)( مود)?$/,"light mode"],
  [/^(?:انا )?وزني (?:بقي|بقا|دلوقتي|النهارده|وصل)? ?(?:ل)?(\d{2,3}(?:[.,]\d)?)(?: كيلو)?$/,"i weigh $1 kg"],[/^(?:my )?weight (?:is )?(?:now |today )?(\d{2,3}(?:[.,]\d)?)(?: ?kgs?)?$/,"i weigh $1 kg"],
  [/^(?:فوت|الغي|اتخطي|سيب|بلاش) (?:تمرين )?النهارده$|^(?:مش هتمرن|مش هاتمرن|مش رايح) النهارده$/,"skip today"],
  [/^(water|add water|log water|a glass of water|drank water|i drank water|had water|ميه|مايه|كوبايه ميه|شربت ميه|سجل ميه)$/,"add a glass of water"],
  [/^(change|switch|make it|go) (it )?(to )?(\d) days?( a week)?( and .*)?$/,"change my plan to $4 days a week"],
  [/^(get rid of|lose|kill|no more) (the )?(.+?)( i hate (it|them|those).*| please)?$/,"remove $3"],
  [/^steps (\d+ ?k?)$/,"log $1 steps"],[/^(?:no |back to |go back to |change (?:it )?(?:back )?to |switch (?:back )?to |رجعه |خليه )+(english|arabic|انجليزي|عربي)( please| pls)?$/,"$1"],
  [/^(sleep|nom) (\d+(?:\.\d+)?)( hours?| hrs?)?$/,"i slept $2 hours"]];
function plainer(q){
  var f=normalize(String(q||"")).f.replace(/[?؟.!,]/g," ").replace(/\s+/g," ").trim();
  /* "How do I bench", "ازاي العب سكوات": the plain word is its ordinary form. */
  var hw=/^(?:so |ok |and |طب )*(?:how (?:do|should|can) (?:i|you|we) |how to |(?:ازاي|كيف) (?:اعمل|العب|ب?العب|امرن|اتمرن)? ?)(?:do |perform |a |an |the |some |my |ال)*(.+?)(?: properly| right| correctly| صح| كويس)?$/.exec(f),hp=hw&&PLAIN.filter(function(x){return x[0].test(hw[1])||x[0].test("ال"+hw[1]);})[0];
  if(hp&&!/^(run|running|jog|jogging|جري|اجري)$/.test(hw[1]))return (/[\u0600-\u06FF]/.test(f)?"ازاي اعمل ":"how do i do ")+(/[\u0600-\u06FF]/.test(f)?exName(hp[1]):hp[1]);
  for(var i=0;i<PLAIN2.length;i++){var m=PLAIN2[i][0].exec(f);if(m&&PLAIN2[i][2])m[3]=m[1];if(m&&!(PLAIN2[i][1].indexOf("$3")>=0&&!namesExercise(m[3])))return PLAIN2[i][1].replace(/\$(\d)/g,function(_,k){return m[k]||"";});}
  var lx=lastExchange(),dh=lx&&dayAsk(f,[lx]);if(dh&&dh.k==="heavy")return "how much should i lift on "+dh.x;
  var na=lx&&!followOf(f,chatShown())?nextOf(f,chatShown()):null;if(na&&na.ask)return na.ask;
  /* "How many calories is that", "فيه كام سعر", after a food was logged or shown; "and if I eat two plates". */
  var fdq=lx&&(lx.fd||lx.ag&&lx.ag.act==="food.log"&&foodSaid(lx));
  if(fdq&&/^(?:and |so |طب |و)*(?:how (?:many|much) (?:cals?|calories|kcal|protein|carbs|fat|sugar)(?: (?:is|are|in|does|has|have))*(?: (?:that|it|this|those|them|one|there))?(?: have)?|(?:هو )?(?:فيه|فيها|ده فيه|دي فيها) كام (?:سعر\S*|بروتين|كالوري\S*)|كام (?:سعر\S*|بروتين))$/.test(f))return (/[\u0600-\u06FF]/.test(f)?"كام سعره في ":"how many calories in ")+fdq;
  var pl8=fdq&&/^(?:and |so |طب |و)*(?:what )?(?:if i (?:eat|have|ate|had)|لو (?:اكلت|كلت)) (\d+|two|three|half|اتنين|تلاته|نص)(?: (?:plates?|pieces?|cups?|slices?|servings?|portions?|اطباق|طبق|طبقين))?$/.exec(f);
  if(pl8)return "how many calories in "+(({two:2,three:3,half:.5,"اتنين":2,"تلاته":3,"نص":.5})[pl8[1]]||pl8[1])+" "+fdq;
  /* "Can I eat mahshi": what is in it, when the food list has it. */
  var ce=/^(?:هو )?(?:ينفع|ممكن|اقدر|عادي) (?:اكل|اشرب) (?:ال)?(\S+(?: \S+)?)$|^(?:can|should|may) i (?:eat|have|drink) (?:some |a |an |the )?(\S+(?: \S+)?)$/.exec(f),cn=ce&&(ce[1]||ce[2]);
  if(cn&&!/diet|zero|دايت|زيرو|before|after|late|night|more|less|قبل|بعد|بالليل|كتير|rice|bread|رز|عيش|egg|بيض|pizza|بيتزا|coffee|قهوه/.test(cn)&&findFood(cn))return (/[\u0600-\u06FF]/.test(f)?"كام سعره في ":"how many calories in ")+cn;
  var lt=lx&&topicOf(lx);
  if(lx&&(lx.faq==="deload"||lx.ag&&/deload/.test(lx.ag.act||"")||/deload|lighter week|اسبوع اخف/.test(String(lx.qq||lx.q)))&&/^(?:ok |okay |yes |sure |lets |طب |ماشي )*(?:do it|do that|start it|go for it|اعمله|ابداه|يلا)$/.test(f))return "start a lighter week";
  if(lt==="day"&&/^(?:can|could) i do (?:it|this|that) (?:at home|without (?:a )?(?:gym|equipment))$|^ينفع (?:اعمله|العبه) في البيت$/.test(f))return "i only have dumbbells today";
  if(lt==="review"){var rq=/^(?:and |what about |how about |و|طب )*(?:my |the |ال)?(food|eating|diet|sleep|weight|protein|steps|water|اكل|نوم|وزن|بروتين)(?: then)?$/.exec(f);
    if(rq)return ({food:"how many calories do i eat on average",eating:"how many calories do i eat on average",diet:"how many calories do i eat on average","اكل":"how many calories do i eat on average",sleep:"how much do i sleep on average","نوم":"how much do i sleep on average",weight:"how much weight have i lost","وزن":"how much weight have i lost",protein:"how much protein do i eat on average","بروتين":"how much protein do i eat on average",steps:"how many steps do i walk on average",water:"how much water do i drink on average"})[rq[1]];}
  var fx=/^(?:can (?:i|you) |ينفع |ممكن |عايز )*(?:change|swap|switch|replace|اغير|ابدل|غير|بدل) (?:the |ال)?(first|last|اول|اخر) (?:exercise|one|تمرين|واحد)$/.exec(f);
  if(fx){var pd8=planOn(split(),today()),ex8=pd8&&pd8.day&&!pd8.rest?pd8.day.ex.filter(function(e){return !isActivity(e.name);}):[];if(ex8.length)return "swap "+ex8[/last|اخر/.test(fx[1])?ex8.length-1:0].name;}
  var of2=lx&&lx.fd&&/^(?:and |what about |how about |so |طب |و)*(?:in |for |if i (?:eat|have) |في |لو (?:اكلت |كلت )?)?(\d+(?:\.\d+)?|two|three|four|half|اتنين|تلاته|اربعه|نص)(?: ?(g|grams?|جرام|جم))?(?: (?:of (?:those|them|it|that)|pieces?|منهم|منها|منه))?$/.exec(f);
  if(of2){var nn2={two:2,three:3,four:4,half:.5,"اتنين":2,"تلاته":3,"اربعه":4,"نص":.5}[of2[1]]||+of2[1],fd0=(FOODDB||[]).filter(function(y){return y.id===lx.fd||y.n===lx.fd;})[0];
    if(nn2)return "how much protein in "+(of2[2]?nn2+"g":nn2)+" "+(fd0?fd0.n:lx.fd);}
  var lm=lx&&lx.fd&&/^(?:ok |yes |yeah |sure |طب |طيب |ايوه )*(?:log|add|had|i had|سجل|ضيف|سجلي|ضيفي)(?:ه|ها|ي)? ?(it|that|this|one|two|three|four|\d+(?:\.\d+)?|واحده?|اتنين|تلاته)?(?: of (?:them|those|it))?$/.exec(f);
  if(lm)return "log "+({two:2,three:3,four:4,"اتنين":2,"تلاته":3}[lm[1]]||(/^\d/.test(lm[1]||"")?lm[1]:1))+" "+lx.fd;
  return "";}
/* "83", "wait 82", "no make it 7000" after a card with a figure in it: the same request with that figure. */
/* The food a card or a "Which food?" was about, as they said it. */
function foodSaid(m){return normalize(String(m.qq||m.q||"")).f.replace(/[?؟.!,]/g," ").replace(/^(?:please |ok |اوك )*(?:i (?:just )?(?:ate|had|drank)|ate|had|log|add|put|سجل|سجلي|ضيف|زود|حط|انا اكلت|اكلت|كلت|شربت)(?: |$)/,"").replace(/(^| )\d+(?:[.,]\d+)?( ?(?:g|gm|grams?|kg|ml|جرام|جم|كيلو))?(?= |$)/g," ").replace(/(^| )(?:a|an|some|the|of|for|to|my|breakfast|lunch|dinner|snack|واحد|واحده|في|علي|الفطار|الغدا|العشا)(?= |$)/g," ").replace(/\s+/g," ").trim();}
function refigure(q,last){
  if(last&&last.ag&&(last.ag.act==="food.log"&&/^(confirm|pick)$/.test(last.ag.s))){
    var nq=normalize(String(q)).f.replace(/(^| )(?:two|اتنين)(?= |$)/g," 2").replace(/(^| )(?:three|تلاته)(?= |$)/g," 3").replace(/(^| )(?:four|اربعه)(?= |$)/g," 4").replace(/(^| )(?:half|نص)(?= |$)/g," 0.5").replace(/(^| )double(?= |$)/g," 2").replace(/[.!?]/g,function(x){return x==="."?x:" ";}).trim(),
      fm=/^(?:no|but|yes|ok|wait|actually|sorry|i mean|i meant|make it|make that|its|it was|there were|i had|i ate|rather|oops|about|around|like|only|just|لا|قصدي|خليها|خليه|خليهم|استني|حوالي|تقريبا|كانوا|كانت|كان|بس|يعني|\s|,)*(\d+(?:[.,]\d+)?) ?(g|gm|gr|grams?|kg|ml|جرام|جم|كيلو)?(?: (?:of (?:it|them)|pieces?|حبات|قطع))?$/.exec(nq),fs=fm&&foodSaid(last);
    if(fs)return "log "+fm[1]+(fm[2]?(/^(g|gm|gr|gram|grams|جرام|جم)$/.test(fm[2])?"g":/kg|كيلو/.test(fm[2])?"kg":"ml"):"")+" "+fs;}
  if(!last||!last.ag||last.ag.s!=="confirm")return "";
  q=String(q).replace(/\btwo\b|اتنين/g,"2").replace(/\bthree\b|تلاته/g,"3").replace(/\bfour\b/g,"4").replace(/\bdouble( it)?\b/g,"2");
  var m=/^(?:no|but|yes|wait|actually|sorry|i mean|make it|make them|its|it was|rather|oops|لا|قصدي|خليها|خليه|خليهم|استني|\s|,)*(\d+(?:[.,]\d+)?) ?(k|kgs?|g|ml|steps?|hours?|reps?|kilos?|كيلو|جرام|خطوه|ساعات)?\s*[.!]?$/i.exec(normalize(String(q)).f);
  var was=String(last.qq||last.q||"");if(m&&/a glass|كوبايه/.test(was)&&!/\d/.test(was)&&+m[1]<20)return "add "+m[1]+" glasses of water";return m&&/\d/.test(was)?normalize(was).f.replace(/\d+(?:[.,]\d+)?( ?k\b)?/,m[1]+(m[2]==="k"?"k":"")):"";}
var JOINED=0,EXHOW=0;
function askRead(q,id,lang){
  /* What to eat, planned with them, is read as said (ans-meal.js), not rewritten first. */
  if(!id&&S.onboarded&&FOODDB&&!isSafety(q)&&mealAsk(q))return askOne(q,null,lang);
  if(!id&&S.onboarded&&!isSafety(q)&&!JOINED){
    var c0=S.chat,lx=lastExchange(),pq=plainer(q),as=refigure(q,lx)||(/^(how many calories in|كام سعره في) /.test(pq)?pq:"")||(lx&&lx.ag&&/^(confirm|pick)$/.test(lx.ag.s)||commandOf(q,S.prefs.unit)&&!/^(steps|sleep)/i.test(q)?"":plainer(q)),mp=null;
    if(as){JOINED=1;try{mp=withLangOf(lang||(/[\u0600-\u06FF]/.test(q)?"ar":""),function(L){var fl=FORCEL;if(L)FORCEL=L;try{return askRead(as,null,L||lang);}finally{FORCEL=fl;}});}finally{JOINED=0;}
      if(mp&&mp.tap)return mp;
      if(mp&&!/^(unknown|clarify)$/.test(mp.id)){if(refigure(q,lx)&&lx.ag)lx.ag.s="declined";mp.qq=as;mp.q=text0(q);return mp;}S.chat=c0;}
    /* "In Arabic": the last answer again, in that language. */
    var il=/^(?:in|can you say (?:it|that) in|say (?:it|that) in) (arabic|english)(?: please| pls)?$|^(بالعربي|بالانجليزي)$/i.exec(String(q).trim().replace(/[?؟.!]/g,""));
    if(il&&lx&&lx.q){var to=/arabic|عربي/i.test(il[1]||il[2])?"ar":"en",f2=FORCEL,m5=null;FORCEL=to;JOINED=1;try{if(lx.ag&&lx.ag.s==="confirm")lx.ag.s="declined";m5=askRead(String(lx.qq||lx.q),null,to);}finally{FORCEL=f2;JOINED=0;}if(m5&&!m5.tap){m5.qq=m5.q;m5.q=text0(q);return m5;}S.chat=c0;}
    /* Half a sentence that finishes the one before it ("move my workout" … "to sunday"; "I ate chicken" … "like 200 g"). */
    if(lx&&!lx.id.match(/^(safety|scope)$/)&&/^(to|for|on|in|at|like|about|with|from|around|only|just|في|علي|حوالي|يوم) \S+( \S+){0,2}$/.test(normalize(String(q)).f)&&Date.now()-num(lx.at)<5*60000&&!/^for (?:how|what)/i.test(q)){
      JOINED=1;var alone=null,both=null,was=lx.ag&&lx.ag.s;try{if(lx.ag)lx.ag.s="was";both=askRead(String(lx.qq||lx.q)+" "+normalize(String(q)).f.replace(/^(like|about|around|حوالي) /,""),null,lang);}catch(e){both=null;}finally{JOINED=0;if(lx.ag)lx.ag.s=was;}
      if(both&&!both.tap&&both.ag&&/^(confirm|pick)$/.test(both.ag.s)&&both.ag.act&&both.ag.act!=="exercise.create"){both.qq=both.q;both.q=text0(q);if(lx.ag&&/^(confirm|pick)$/.test(lx.ag.s))lx.ag.s="declined";return both;}
      S.chat=c0;}}
  /* "It goes down my leg", after "I pulled something in my back": a red flag said in two messages is one. */
  if(!id&&!isSafety(q)&&String(q).split(/\s+/).length<=10){var px=lastExchange();
    if(px&&(px.id==="situation"&&px.sk==="pain"||px.fo==="pain"||px.tp==="pain")&&px.q&&!isSafety(px.q)&&isSafety(px.q+" "+q)){var sj=askOne(px.q+" "+q,null,lang);if(sj&&!sj.tap){sj.qq=sj.q;sj.q=text0(q);}return sj;}}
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
/* Wanting to weigh less, or to eat less: said as a wish, a question or a goal, never about what has
   already gone, a lift, or not wanting to. */
var EDGE="(?:^| )(?:",END=")(?= |$)",W=function(x){return new RegExp(EDGE+x.join("|")+END);};
var LESS=W(["(?:lose|loose|losing|shed|drop|burn|reduce|lower|cut|get rid of|take off)(?: \\S+){0,3} (?:weight|fat|belly|tummy|inches)",
  "(?:lose|loose|losing|shed)(?: \\S+){0,3} ?(?:kgs?|kilos?|kilograms?|pounds|lbs?)","(?:lose|loose|losing|shed|drop) (?:about |around |like |at least )?\\d+ ?(?:kgs?|kilos?|kilograms?|pounds|lbs?)",
  "(?:go|get|come) (?:down|back) to \\d+ ?(?:kgs?|kilos?|pounds|lbs?)","weigh less","(?:weight|fat) loss","(?:be|get|become|getting) (?:slim|thin|lean|skinny|slimmer|thinner|leaner|skinnier)","slim down",
  "(?:eat|eating) (?:much |a lot |a bit |a little |way )?less(?! (?:salt|sugar|meat|red|bread|rice|fat|oil|fried|carbs|sweets|chocolate|often|than|protein|fruit|dairy|cheese|spicy|junk))","less food","(?:eat|eating) fewer calories",
  "calorie deficit","in a deficit","(?:cut|reduce|lower|decrease|cut down on|cut down|cut back on)(?: my| the)?(?: daily)? (?:calories|food|intake|eating)","(?:want to|should i|can i|need to|start|start a|go on a|do a|start to|trying to) (?:cut|cutting)$",
  "(?:go|going|be|start|on|starting)(?: \\S+){0,2} (?:diet|dieting)(?! (?:coke|soda|pepsi|cola|drink|drinks))","intermittent fasting",
  "(?:هاخس|اخس|نخس|هخس|هنخس|تخس|يخس|اخسس|نخسس|اخسسني)","(?:اخسر|نخسر|خساره|انزل|ننزل|تنزيل|نزول|انقص|انقاص|فقدان|افقد|تخفيف|اخفف|اخفض|تقليل|اقلل|احرق|حرق|اشيل)(?: \\S+){0,2} (?:وزن|الوزن|وزني|وزنا|دهون|الدهون|دهوني|كيلو|كيلوهات|كرش|الكرش|كرشي|بطني)",
  "وزني (?:ينزل|ينقص|يقل|يخف)","(?:انحف|انحفني|ارفع وزني تحت)","(?:تخسيس|التخسيس|رجيم|الرجيم|ريجيم|تنشيف|انشف)","(?:دايت|الدايت)(?! (?:كولا|بيبسي|كوك|سفن))","(?:اكل|ااكل|كل) (?:اقل|اقل من كده)",
  "(?:اقلل|قلل|اقلل من|نقلل|تقليل) (?:الاكل|اكلي|السعرات|سعراتي|طعامي|الطعام)","عجز (?:سعرات|في السعرات|السعرات)"]);
/* Not a wish to lose: not wanting to, why it happened, a lift's weight, a question about how bodies work. */
var NOTLESS=new RegExp(W(["(?:dont|do not|didnt|not trying to|never|doesnt)(?: (?:want|need|like|wanna|wish|plan))?(?: to)? (?:lose|loose|drop|cut|shed|eat less|be thin|get thin)","without losing (?:any )?weight","(?:already|have|ive) lost","why (?:did|do|does|is|are|am)","^why",
  "(?:weight|kgs?|kilos?|lbs?|pounds) (?:on|for|from|off) (?:the |my )?(?:bar|bench|squats?|deadlifts?|curls?|press|rows?|lifts?|dumbbells?|machine|exercise|set|sets|last)","(?:bench|squat|squats|deadlift|deadlifts|curl|curls|barbell|dumbbells?|reps|sets)",
  "(?:مش|مو|لا|ما) (?:عايز|عايزه|عاوز|عاوزه|اريد|بدي|ابغي|ابي|نفسي)","ليه","لماذا","من غير ما (?:اخس|انزل|اخسر)","(?:البار|بنش|البنش|سكوات|السكوات|العدات|المجموعه)"]).source+"|^(?:does|do|is|are) (?!it ok|it safe|it good|it okay|my|i )");
/* "Set my calories to 1200" is a request, with its own floor (ui/agent.js). */
var SETKCAL=/(^| )(calories|kcal|السعرات|سعراتي)( \S+){0,2} (to|at|by|الي|ل|ب|علي) \d{2,}|(^| )(calories|kcal) (to|by) /;
function asksLess(q){var f=fold(q);return LESS.test(f)&&!NOTLESS.test(f);}
function askOne(q,id,lang){
  pruneChat();
  /* Safety first: nothing else, the on-device model included, can answer a red flag. */
  if(!id&&!SAID){var sf=null;try{sf=safetyOf(q);}catch(e){sf=null;}
    if(sf&&sf.cls==="refer"&&sf.sub==="medical"&&womenFaq(q))sf=null;
    if(sf&&sf.cls){var sm=safetyReply(q,sf);S.chat=(S.chat||[]).concat([sm]).slice(-KEEP);return sm;}}
  /* A short answer to the last question: yes or no to a change waiting for a tap is that
     tap (the caller runs it; nothing is added to the conversation). */
  var prev=id?null:lastExchange(),fq0=id?"":fold(q);
  /* "Ok, what do I train tomorrow?" is a question, not a yes to the card above it (found by the models that tried the
     chat, 27 Dec): a yes is a yes only when nothing else is said with it. */
  var yesTo=prev&&prev.ag&&prev.ag.s==="confirm"&&YES.test(fq0),rest0=yesTo?fq0.replace(YES,"").replace(YESTAIL,"").trim():"";
  if(yesTo&&(/[?؟]/.test(String(q))||rest0)){
    if(/^(but |only |just |بس |خليها |خليه )*(make it|make that|change it to|with|for|in|on|not|to|خليها|خليه|علي|يوم) /.test(rest0+" ")||/^(but |بس )*\d/.test(rest0))fq0="no "+rest0.replace(/^(but |only |just |بس )+/,"");
    else{fq0=rest0;q=rest0&&!/[\u0600-\u06FF]/.test(rest0)?String(q).trim().replace(/^(yes|yeah|yep|yup|sure|ok|okay|do it|go ahead)[ ,.!]+/i,"")||q:q;yesTo=false;prev=Object.assign({},prev,{ag:null});}}
  if(prev&&prev.ag&&prev.ag.s==="confirm"&&(yesTo&&!rest0||NO.test(fq0))){
    /* "No wait, tomorrow", "no, bench instead" (owner's test, 19 Nov): not only no. The
       card is declined and the request said again with what changed. */
    var more=NO.test(fq0)?fq0.replace(NO,"").replace(/^[ ,]+/,"").replace(/^((wait|sorry|actually|i meant|i mean|instead|make it|استني|قصدي|اقصد|بل)( |$))+/,"").trim():"";
    if(!more||REDO>=2)return {tap:YES.test(fq0)?{agok:String(prev.at)}:{agno:String(prev.at)}};
    var rf=refigure(more,prev);
    prev.ag.s="declined";
    if(rf){REDO++;var mr0;try{mr0=askOne(rf,null,lang);}finally{REDO--;}if(mr0&&!mr0.tap){mr0.qq=rf;mr0.q=String(q).trim().slice(0,300);return mr0;}}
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
  if(me||!id&&S.onboarded&&(heavyAsk(q)||FOODDB&&(mealAsk(q)||shakeAsk(q))))dz=null;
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
    if(SAID&&(SAID.d||faqById(SAID.f))){byR=true;if(SAID.d){iid="tomorrow";it.wd=SAID.d;}else{iid="faq";it.faq=faqById(SAID.f);it.mac=SAID.mac;}}
    else if(!id){
      /* The hard limits first, whatever else the question seems to be. */
      var sit=null,cm=null;
      var rcp=null,wf=womenFaq(text),cq=null,mk=null,sk=null,hv=null;
      VIA="firm";
      if(wf){iid="faq";it.faq=wf;byR=true;}
      /* A lot of weight to carry (4.97, ans-heavy.js): before the food, for whom السمنة is ghee. */
      else if(hv=heavyAsk(text)){iid="heavy";byR=true;it.hv=hv;}
      /* A shake asked for, or had (4.94, ans-shake.js). */
      else if(S.onboarded&&FOODDB&&!offSide("eat")&&(sk=shakeAsk(text))&&!scopeOf(text)){byR=true;if(sk.log){iid="foodlog";ptext=sk.log;}else{iid="shake";it.sk=sk;}}
      else if(me&&me.id==="day2"&&me.dy.k==="q"&&!(S.onboarded&&FOODDB&&mealAsk(text))){iid="day2";byR=true;it.dy=me.dy;}
      else if(scopeOf(text))iid="scope";
      else if(S.onboarded&&(losesWorry(text)||asksLess(text)&&!SETKCAL.test(fold(text))&&whyNoCut(who()))){iid="hold";byR=true;}
      /* What to eat, planned with them: another meal, a food they feel like or have, love or leave out
         (ans-meal.js). It comes after the limits above, and before the readings that only know names. */
      else if(S.onboarded&&FOODDB&&!offSide("eat")&&(mk=mealAsk(text))){VIA="meal";var ma=null;try{ma=mealAnswer(mk);}catch(e){ma=null;}
        if(ma)return {q:text,id:/^(skipped|toomuch)$/.test(mk.k)?"quick":"app",at:Date.now(),b:[],acts:ma.s==="pick"?[]:ma.acts||[],ag:ma,lang:L};}
      else if(me){iid=me.id;byR=true;it.th=me.th;it.self=me.self;it.lq=me.lq;it.only=me.only;it.rq=me.rq;it.an=me.an;it.talk=me.talk;it.fo=me.fo;it.sm=me.sm;it.dy=me.dy;it.nx=me.nx;}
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
      /* "Should I eat less?": their own numbers are the answer. */
      if(!byR&&iid==="unknown"&&usesFood()&&asksLess(text)){iid="calories";byR=true;}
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
    else{try{var got=fn(a,text,it);
      /* Nothing in the log for it: what is generally so, on the same subject. */
      if(!got&&me&&me.id==="follow"&&me.nx){iid="next";a=A();got=aNextTry(a,text,it);}
      if(me&&!got){a=aUnknown(A(),text,it);iid="unknown";}}catch(e){a=aUnknown(A());if(me)iid="unknown";}
      /* The last check (js/coach/guard.js): an answer that breaks the contract is not
         sent; the coach says it is not sure, with the nearest things it can do. */
      if(!id&&!a.ag&&iid!=="unknown"){var gd=checked(a,iid,R);
        /* Textbook rows are what "record" looks for: these answers are never one. */
        if(!gd.ok&&!(me&&gd.why==="record")){a=aUnknown(A(),text,it);iid="unknown";it.guard=gd.why;}}}
    /* A shaky reading (intent.js unsure): the answer, and under it the other things the
       words could have meant, one tap each (owner, 27 Oct). */
    var alt=!id&&it.unsure&&iid===it.id?(it.ranked||[]).filter(function(x){return x!==iid&&ACTION_IDS.indexOf(x)<0&&ASK[x];}).slice(0,2):[];
    return {q:text,id:iid,at:Date.now(),b:a.b,acts:a.acts,src:a.src&&a.src.length?a.src:undefined,ag:a.ag,lang:L,rz:a.rz,lq:a.lq,lk:a.lk,rq:a.rq,nm:a.nm,fd:a.fd,fo:a.fo,mf:a.mf,tp:a.tp,mu:a.mu,cx:a.cx||(iid==="cando"?it.ex:undefined),sk:me&&(me.self&&me.self.k||me.talk&&(me.talk.id||me.talk.k)||me.sm&&me.sm.k)||iid==="situation"&&it.sit&&it.sit.kind||undefined,kq:iid==="know"?it.kq:undefined,
      faq:iid==="faq"?it.faq.id:undefined,
      alt:alt.length?alt:undefined};});
  /* A thread with nothing to say to it is read again, on its own. */
  if(!id&&!NOTHREAD&&me&&me.id==="thread"&&msg.id==="unknown"){NOTHREAD=1;var c1=S.chat,m1=null;try{m1=askOne(q,null,L);}catch(e){}finally{NOTHREAD=0;S.chat=c1;}
    if(m1&&!m1.tap&&m1.id!=="unknown")msg=m1;}
  if(!id&&!MEANT&&!SAID&&S.onboarded&&VIA!=="meal"){var mm=null,lost=/^(unknown|smart|clarify)$/.test(msg.id)||/^(thanks|hello)$/.test(msg.id)&&fold(q).split(" ").length>3&&!(me&&me.id)
      ||msg.id==="faq"&&VIA==="rule"&&!backed("faq:"+msg.faq,text0(q))
      ||msg.id==="foodlog"&&msg.ag&&msg.ag.s==="say"&&isQuestion(text0(q));
    try{mm=lost?ELSEWHERE.some(function(x){return x[1].test(fold(q));})||/^remind|^فكرني/.test(fold(q))?null:meantBy(text0(q),R,L):better(text0(q),R,L,msg,VIA);}catch(e){mm=null;}if(mm)msg=mm;}
  msg=inUse(msg,L);
  S.chat=(S.chat||[]).concat([msg]).slice(-KEEP);
  return msg;}
/* ---- what the words most likely mean (./mean.js) ---------------------------------------
   The rules came to nothing: the trained reader's meaning is asked in the form they know, and
   the answer kept under the person's own words. Two likely meanings are a question back. */
var NOTHREAD=0,MEANT=0,VIA="";
function withLangOf(L,fn){return fn(L);}
function aNextTry(a,q,it){return ANSWER.next(a,q,it);}
function text0(q){return String(q).trim().slice(0,300);}
function answerAs(l,q,R,L){
  var w=asked(l,q,R);if(!w)return null;
  var c0=S.chat,fl=FORCEL,m=null;MEANT++;
  try{
    if(w.faq)m=withLang(L,function(){var a=A();a=ANSWER.faq(a,q,{faq:w.faq,ranked:[]})||a;return {id:"faq",faq:w.faq.id,b:a.b,acts:a.acts,src:a.src&&a.src.length?a.src:undefined,lang:L};});
    else if(w.quick)m=withLang(L,function(){var a=A();p(a,quick(w.quick));return {id:"quick",qk:w.quick,b:a.b,acts:a.acts,src:[t("Everyday knowledge")],lang:L};});
    else if(w.id)m=askOne(q,w.id,L);
    else{FORCEL=L;m=askOne(w.q,null,L);if(m&&!m.tap)m.qq=w.q;}
  }finally{MEANT--;FORCEL=fl;S.chat=c0;}
  if(!m||m.tap||/^(unknown|clarify|smart)$/.test(m.id))return null;
  m.q=q;m.at=Date.now();m.mn=l;return m;}
function meantBy(q,R,L){
  /* The name of an exercise and nothing else: what about it is asked, not guessed. */
  if(fold(q).split(" ").length<=2&&R&&R.entities&&R.entities.exercise.length)return null;
  var g=mean(q);if(!g)return null;
  if(isReady()&&(!g.sure||g.sure==="outside"))return null;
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
/* How sure the reader must be to overrule a rule the words only brushed. */
var MODELOVER=.65;
/* An answer from the bank found by its words alone, which the reader puts nowhere near it: not trusted. */
function backed(l,q){var g=(mean(q)||{}).all;return !g||g.some(function(x){return x.l===l;})||!(g[0]&&g[0].p>.25);}
var OWNRULE=/^(zones|phase|health|inbody|twice|warmplan|loadlog|facts|krest|kreps|ksets|kfreq|kvolume|ktempo|kwarm|kdur|k1rm|technique|exsuggest|why|away|fit|record|last|volume|day|foodday)$/;
function better(q,R,L,m,via){
  if(via==="firm"&&!/^(log|self)$/.test(m.id))return null;
  if(m.tap||S.active||/^(simple|correction|foodinfo|talk|thread|reply|follow|focus|recap|live|safety|scope|off)$/.test(m.id))return null;
  var g=mean(q);if(!g||!g.sure||g.p<(via==="cmd"?.95:via==="firm"?.88:MODELOVER))return null;
  if(agrees(g.sure,m)||m.faq&&g.sure==="faq:"+m.faq)return null;
  if(via==="cmd"&&/^faq:/.test(g.sure)||via==="fact"&&g.p<.95)return null;
  /* Subjects the reader was never taught keep their rule, unless it is all but certain. */
  if(m.id==="facts"||m.id==="faq"&&/^(pre|post)-workout$/.test(m.faq||"")&&/before|after|قبل|بعد/.test(fold(q)))return null;
  /* A general answer never takes the place of something to do, and takes that of the person's own figures only when all but certain. */
  if(/^(q|faq):/.test(g.sure)&&(/^(swap|crave|situation|missed|lighter|balance|sore|tired|lowday|tomorrow|goal|plan)$/.test(m.id)||ACTION_IDS.indexOf(m.id)>=0||m.ag&&/^(confirm|pick)$/.test(m.ag.s)||/^(weight|weights|strong|plateau)$/.test(m.id)||/(^| )(my|today|now|tonight|بتاعي|النهارده|دلوقتي)( |$)/.test(fold(q))&&/^(eat|rest|today|track|week|protein|calories|water|steps)$/.test(m.id)||g.p<.85&&/^(eat|rest|plateau|today|track|week|protein|calories|water|steps|record)$/.test(m.id)))return null;
  if(OWNRULE.test(m.id)&&(g.p<.9||/^(faq|q):/.test(g.sure)))return null;
  if(m.id==="record"&&R&&R.entities.exercise.length&&/^(week|month|track|own_|workouts)/.test(g.sure))return null;
  if(m.id==="steps"&&!/(^| )(my|average|log\w*|so far|week|متوسط|بمشي|خطواتي|مشيت)( |$)/.test(fold(q)))return null;
  if(/^remind|^فكرني/.test(fold(q)))return null;
  if(/^(water|protein|eat|rest|steps)$/.test(m.id)&&/^own_/.test(g.sure)&&/today|النهارده|اليوم/.test(fold(q)))return null;
  var x=answerAs(g.sure,q,R,L);if(!x||x.id===m.id&&x.id!=="log"&&x.id!=="self"&&x.id!=="talk"&&x.id!=="faq")return null;
  return x;}
/* The meaning picked: remembered for the next time it is said this way, and answered. */
function meant(at,l){
  var m=findMsg(at);if(!m||!Array.isArray(m.mk)||m.mk.indexOf(l)<0)return null;
  var L=m.lang==="ar"?"ar":"en",r=answerAs(l,m.q,readOf(m.q,null),L);if(!r)return null;
  teach(m.q,l);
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
export {FORCEL, viaNow, answerAs, MISSIDS, MUSCLEOF, REDO, WARM, ask, askIn, askOne, asksLess, dayTold, findFood, findMsg, follow, isSafety, meant, mindReady, recapMsg, safetyReply, shownFood, shownLabel, warmCoach};
