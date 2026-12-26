/* Bunyan — what a message most likely means (27 Dec; owner: "understanding multiple keywords and a
   sentence, be able to identify the question … with all the possible probabilities … train the chat bot model").

   The written rules read a message first: they are exact, and right when they fire. When they come to
   nothing, or only to a word in passing, the trained reader (js/engine/brain.js) says what the words point
   to and how sure it is, and that meaning is asked in a form the rules answer from the log, with
   what the message itself named (an exercise, a muscle, minutes, a number, "last month") put back in.
   So the model never writes an answer and never decides: the coach's own engines do.

     sure       it is answered
     two ways   the coach asks which, two buttons
     unsure     the honest "I'm not sure what you mean"

   What the person picks is remembered on this phone (S.said, theirs alone): the same way of saying it is
   read right the next time. Safety never comes here (route-ask.js askOne reads it before anything). */
import {t} from "../../i18n/dict.js";
import {uiLang} from "./kit.js";
import {S} from "../../state.js";
import {near, guess, isLoaded, load, loadRisk} from "../../engine/brain.js";
import {normalize} from "../../coach/understand.js";
import {ideas} from "../../engine/concepts.js";
import {faqById} from "../../engine/faq.js";
import {QUICK} from "../../data/quick.js";
import {today} from "../../util.js";

var SURE=.62,LEAD=.3,PAIR=.6,EACH=.18;
/* label: [the question as a person would read it on a button, the question as the rules answer it]. */
var M={
own_sleep:["How have I been sleeping?","how much do i sleep on average"],own_kcal:["How much do I eat?","how many calories do i eat on average"],
own_protein:["Do I get enough protein?","how much protein do i eat on average"],own_water:["Do I drink enough?","how much water do i drink on average"],
own_steps:["How much do I walk?","how many steps do i walk on average"],
own_whichday:["Which day is my best and worst?",function(s){return s.sleep?"which day do i sleep least":s.steps?"which day do i walk most":s.food?"which day do i eat most":"which day do i train most";}],
own_weekend:["Are my weekends different?",function(s){return s.sleep?"do i sleep more on weekends":s.steps?"do i walk more on weekends":"do i eat more on weekends";}],
weight_now:["What do I weigh now?","what is my weight now"],weight_change:["How much has my weight changed?","how much weight have i lost"],
weight_trend:["Is my weight going the right way?","@weight"],
eta:["When will I reach my goal?",function(s){return s.kg?"when will i reach "+s.kg+" kg":"when will i reach my goal weight";}],
workouts_count:["How often have I trained?",function(s){return s.mus?"how many times did i train "+s.mus:"how many workouts did i do";}],
duration:["How long are my workouts?","how long are my workouts on average"],
last_trained:["When did I last train?",function(s){return s.mus?"when did i last train "+s.mus:"when was my last workout";}],
consistency:["How consistent am I?","how consistent have i been"],streak:["How many weeks in a row?","what is my streak"],
stronger:["Am I getting stronger?","am i getting stronger"],best_lift:["What are my best lifts?",function(s){return s.ex?"how is my "+s.ex+" going":"@strong";}],
why_stuck:["Why aren't my lifts going up?",function(s){return s.ex?"why isnt my "+s.ex.toLowerCase()+" going up":"why am i not getting stronger";}],
why_scale:["Why isn't my weight moving?",function(s,r){return /gain|bulk|زياد|ازيد|اتخن|تضخيم/.test(r)?"why am i not gaining weight":"why am i not losing weight";}],
learned:["What have you learned about me?","what have you learned about me"],know_me:["What do you know about me?","what do you know about me"],
did_today:["Did I train today?","did i train today"],schedule:["Which days do I train?","which days do i train"],
usual_food:["What do I usually eat?",function(s){return s.meal?"what do i usually eat for "+s.meal.toLowerCase():"what do i eat the most";}],
meal_weak:["Which meal is my weakest?","which meal has the least protein"],
muscle_most:["Which muscle do I train most?","which muscle do i train most"],muscle_least:["Which muscle do I train least?","which muscle do i train least"],
effect:["Does it affect my lifts?",function(s){return (s.food?"does my protein":"does my sleep")+" affect my lifts";}],
week:["How was my week?","@week"],month:["How was my month?","@month"],track:["How am I doing?","@track"],
bodyfat:["What is my body fat?","what is my body fat"],bmi:["What is my BMI?","what is my bmi"],
today:["What do I train today?","@today"],tomorrow:["What do I train tomorrow?","@tomorrow"],
weights:["How much should I lift?",function(s){return s.ex?"how much should i lift on "+s.ex:"@weights";}],
eat:["What should I eat now?","@eat"],left_today:["What's left to eat today?","@rest"],protein_need:["How much protein do I need?","@protein"],
calories_why:["Why are my calories set like this?","@calories"],water_need:["How much water should I drink?","@water"],
short_time:["I'm short on time today",function(s){return s.min?"i only have "+s.min+" minutes today":"@missed";}],
kit_today:["I don't have my usual equipment",function(s){return s.kit?"i only have "+s.kit.toLowerCase()+" today":"i am training at home today";}],
missed:["I missed a workout","i missed a workout"],sore:["I'm sore or tired","@sore"],
pain:["Something hurts",function(s,r){return s.joint?"my "+s.joint+" hurts":null;}],
bad_sleep_train:["I slept badly. Should I train?","i slept badly should i train"],low_mood:["I have no motivation today","i have no motivation today"],
overate:["I ate too much","i ate too much today"],
ex_swap:["Swap an exercise",function(s){return s.ex&&s.ex2?"swap "+s.ex+" for "+s.ex2:s.ex?"swap "+s.ex:null;}],
ex_remove:["Take an exercise out",function(s){return s.ex?"remove "+s.ex:null;}],ex_add:["Add an exercise",function(s){return s.ex?"add "+s.ex:s.mus?"exercises for "+s.mus:null;}],
ex_how:["How to do an exercise",function(s){return s.ex?"how do i do "+s.ex:null;}],ex_suggest:["Exercises for a muscle",function(s){return s.mus?"exercises for "+s.mus:null;}],
change_days:["Change my training days",function(s){return s.n>=1&&s.n<=7?"change my plan to "+s.n+" days a week":"@days";}],
shorter:["Make my workouts shorter","make my workouts shorter"],
harder:["Make it harder","this is too easy"],easier:["Make it easier","this is too hard"],deload:["Take a lighter week",function(s,f){return /^(should|do|does|is|when|can|هل|المفروض|محتاج)/.test(f)?"do i need a lighter week":"i need a lighter week";}],
goal_change:["Change my goal","@goal"],new_plan:["Build me a new plan","@plan"],
food_swap:["Other foods with the same macros","@swap"],
food_fix:["Fix something I logged","i logged the wrong food"],weigh_log:["Log my weight",function(s){return s.kg?"i weigh "+s.kg+" kg":"log my weight";}],
travel:["I'm travelling","i am travelling"],what_do:["What should I work on first?","@focus"],
vent:["","this workout killed me"],insult:["","you are useless"],keep:["","never mind"],robot:["","are you a robot"],outside:["","write me a poem"],
thanks:["","@thanks"],hello:["","@hello"],help:["What can you answer?","@help"]};
/* Said before, and shown what was meant (S.said): the nearest of theirs, when it is close. */
var SAIDMAX=120,CLOSE=.95;
function taught(f){
  var s=(Array.isArray(S.said)?S.said:[]).filter(function(x){return x&&x.f&&x.l;});
  for(var i=s.length-1;i>=0;i--)if(s[i].f===f)return s[i].l;
  /* Near is not enough: "not enough protein" and "enough protein" are near. The words that turn a meaning round, and every
     figure, must be the same. */
  var tw=turns(f),b=null,bs=CLOSE;s.forEach(function(x){if(turns(x.f)!==tw)return;var c=near(f,x.f);if(c>=bs){bs=c;b=x.l;}});return b;}
var TURN=/^(not|no|dont|cant|without|never|up|down|more|less|most|least|best|worst|lose|gain|before|after|today|tomorrow|yesterday|last|next|this|week|month|مش|لا|من غير|اكتر|اقل|قبل|بعد|بكره|امبارح|النهارده|احسن|اوحش|فوق|تحت|\d+)$/;
function turns(f){return f.split(" ").filter(function(w){return TURN.test(w)||/\d/.test(w)||ideas(w).some(function(c){return /^(exercise|bodyp|foodname|wday)$/.test(c);});}).sort().join(" ");}
function teach(q,l){
  if(!known(l))return;var f=normalize(q).f;if(!f)return;
  S.said=(Array.isArray(S.said)?S.said:[]).filter(function(x){return x&&x.f!==f;}).concat([{f:f,l:l,d:today()}]).slice(-SAIDMAX);}
function known(l){return !!M[l]||/^q:/.test(l)&&!!QUICK[l.slice(2)]||/^faq:/.test(l)&&!!faqById(l.slice(4));}
/* What the message named, for the question it becomes. */
var MUSNAME={Quads:"quads",Hamstrings:"hamstrings",Glutes:"glutes",Calves:"calves",Chest:"chest",Back:"back",Shoulders:"shoulders",Biceps:"biceps",Triceps:"triceps",Core:"abs",Abs:"abs",Legs:"legs",Arms:"arms",Forearms:"forearms"};
var JOINTS=[["knee",/knee|ركب/],["shoulder",/shoulder|كتف/],["lower back",/back|ضهر|ظهر/],["elbow",/elbow|كوع/],["wrist",/wrist|رسغ|معصم/],["hip",/hip |hips|حوض|ورك/],["ankle",/ankle|كاحل/],["neck",/neck|رقب/]];
var SPAN=[[/last week|الاسبوع (اللي فات|الماضي)/,"last week"],[/this week|الاسبوع ده|هالاسبوع|هذا الاسبوع/,"this week"],[/last month|الشهر (اللي فات|الماضي)/,"last month"],[/this month|الشهر ده|هالشهر|هذا الشهر/,"this month"]];
var MONTHS="january february march april may june july august september october november december".split(" ");
var SPANS=/^(own_(sleep|kcal|protein|water|steps)|weight_change|workouts_count|duration)$/;
function slots(R,f){
  var E=R&&R.entities||{},ex=E.exercise||[],nums=(E.numbers||[]),s={ex:ex[0]&&ex[0].name,ex2:ex[1]&&ex[1].name,mus:MUSNAME[(E.muscle||[])[0]]||"",meal:E.meal||"",min:E.minutes||0,kit:(E.equipment||[])[0]||""};
  var m=/(\d{2,3})(?:\.\d)? ?(?:kgs?|kilos?|كيلو|كجم|lbs?)/.exec(f)||/(?:reach|hit|weigh|to|be|اوصل|ابقي|هبقي) (?:ل)?(\d{2,3})(?= |$)/.exec(f);s.kg=m?/lbs?$/.test(m[0])?Math.round(+m[1]/2.20462):+m[1]:0;
  m=/(^| )([1-7]) ?(days?|times|ايام|مرات|x|yom|ayam)/.exec(f);s.n=m?+m[2]:/يومين|مرتين/.test(f)?2:0;
  s.sleep=/sleep|slept|bed|نوم|انام|بنام|نمت|بسهر/.test(f);s.steps=/walk|steps|خطو|مشي|بمشي|بتحرك/.test(f);s.food=/eat|ate|food|calor|protein|diet|اكل|سعر|بروتين/.test(f);
  JOINTS.forEach(function(x){if(!s.joint&&x[1].test(f+" "))s.joint=x[0];});
  SPAN.forEach(function(x){if(!s.span&&x[0].test(f))s.span=x[1];});
  if(!s.span)MONTHS.forEach(function(x){if(x!=="may"&&new RegExp("(^| )"+x+"( |$)").test(f))s.span="in "+x;});
  return s;}
/* The question a meaning is asked as: {q} said to the rules, {id} an answer of its own, {faq}; null when it
   needs something the message did not name. */
function asked(l,q,R){
  if(/^faq:/.test(l)){var fq=faqById(l.slice(4));return fq?{faq:fq}:null;}
  if(/^q:/.test(l))return QUICK[l.slice(2)]?{quick:l.slice(2)}:null;
  var m=M[l];if(!m)return null;
  var f=normalize(q).f,s=slots(R,f),c=typeof m[1]==="function"?m[1](s,f):m[1];if(!c)return null;
  if(c.charAt(0)==="@")return {id:c.slice(1)};
  return {q:SPANS.test(l)&&s.span?c.replace(" on average","")+" "+s.span:c};}
function title(l){if(/^q:/.test(l)){var qk=QUICK[l.slice(2)];return qk?qk[uiLang()==="ar"?3:2]:"";}if(/^faq:/.test(l)){var f=faqById(l.slice(4));return f?t(f.title):"";}return M[l]&&M[l][0]?t(M[l][0]):"";}
/* A message with no idea in it of its own ("why not", "how much", "is that a lot") is about what was said
   before it: nothing to read a meaning from. */
var BARE=/^(good|bad|when|why|howmany|howmuch|most|least|should|neg|past|mine|will|next|new|change|add|stuck|best|today|knowme|suggest|bodyp|world|bot)$/;
/* Whether a short message names a subject other than the one being talked about (ans-next.js): then it is a new question. */
var ABOUT={sleep:"sleep rest",cardio:"steps exercise sess lift muscle duration",water:"water drink",method:"exercise lift sess muscle bodyp duration",sore:"sore pain muscle bodyp sess exercise rest",treat:"food foodname kcal carbfat mealname drink water protein",
  protein:"protein food foodname mealname muscle",food:"food foodname kcal carbfat mealname protein sess rest",scale:"weigh bodyw food kcal lose gain",lifts:"lift exercise strong muscle weigh bodyw sess",supp:"protein food foodname water drink",twice:"sess exercise rest lift steps",warm:"sess exercise lift muscle",around:"food foodname sess mealname protein drink",day:"sess exercise rest lift muscle bodyp duration",pain:"pain joint sore exercise lift sess rest bodyp",review:"sess",mood:"sess rest",move:"exercise lift weigh sess"},
  SUBJ="sleep steps water drink protein food foodname kcal carbfat mealname weigh bodyw exercise lift muscle bodyp sess pain joint sore travel kit lose gain strong rest";
function isAbout(g,tp){var ok=" "+(ABOUT[tp]||"")+" ";
  return g.split(" ").some(function(w){var I=ideas(w);if(I.some(function(c){return ok.indexOf(" "+c+" ")>=0;}))return false;
    return I.some(function(c){return (" "+SUBJ+" ").indexOf(" "+c+" ")>=0&&!/^(it|that|this|do|fix|have|less|weak\w*|nothing|normal|heavy|hard|weights?|gains|light|slow|fast|عشان|علشان)$/.test(w);});});}
function says(f){var on={},n=0;f.split(" ").forEach(function(w){ideas(w).forEach(function(c){if(!on[c]){on[c]=1;if(!BARE.test(c))n++;}});});
  return n>0||f.split(" ").length>=5&&Object.keys(on).length>1;}
/* Answers of the rules that already say it, by meaning. */
var SAYS={short_time:"fit missed",kit_today:"fit",missed:"situation missed",pain:"situation sore cando",sore:"sore situation",low_mood:"situation lowday faq",overate:"situation foodday",
  ex_swap:"exswap app cando",ex_remove:"exremove app",ex_add:"exadd app exsuggest",ex_how:"technique cando faq",ex_suggest:"exsuggest",change_days:"days app",deload:"app lighter",travel:"away app",
  food_fix:"app",weigh_log:"weighlog app",best_lift:"strong record",stronger:"strong record",why_stuck:"plateau",why_scale:"weight",week:"week weektrain",month:"month",track:"track",eta:"weight",last_trained:"last record",did_today:"last",usual_food:"foodday",muscle_most:"volume balance",muscle_least:"volume balance",
  weight_trend:"weight",weight_change:"weight",weights:"weights record app",eat:"eat rest crave",left_today:"rest eat",new_plan:"plan reassess app",goal_change:"goal app",what_do:"focus",learned:"know2",know_me:"know2",
  protein_need:"protein faq",calories_why:"calories",water_need:"water faq",tomorrow:"tomorrow",today:"today fit",food_swap:"swap foodinfo",help:"help"};
var LOGM={own_sleep:"sleep",own_kcal:"kcal",own_protein:"protein",own_water:"water",own_steps:"steps",duration:"mins",workouts_count:"workouts",consistency:"workouts",last_trained:"workouts",weight_change:"weight",weight_now:"weight",weight_trend:"weight"};
var SELFK={best:"best_lift",lift:"best_lift stronger why_stuck weights",stronger:"stronger why_stuck",change:"weight_change weight_trend why_scale",weighed:"weight_now weight_change",eta:"eta",bmi:"bmi",didtoday:"did_today",schedule:"schedule",rank:"stronger best_lift muscle_most muscle_least",stucksince:"stronger why_stuck best_lift last_trained",usual:"usual_food",mealof:"meal_weak",streak:"streak",kept:"consistency",most:"muscle_most muscle_least",weekday:"own_whichday own_weekend"};
function agrees(l,m){
  if(m.id==="self")return (SELFK[m.sk]||"").split(" ").indexOf(l)>=0;
  if(m.id==="log"&&m.lq){var s=m.lq.stat;
    if(l==="own_whichday")return s==="whichday"||s==="max"||s==="min";if(l==="own_weekend")return s==="weekend";if(l==="effect")return s==="effect";
    if(/^muscle_/.test(l))return !!m.lq.mus;
    return LOGM[l]===m.lq.m;}
  return (SAYS[l]||"").split(" ").indexOf(m.id)>=0;}
/* {sure:label} or {ask:[label,label]} or null. */
function mean(q){
  if(!isLoaded())return null;
  var f=normalize(q).f;if(!f||f.length<3)return null;
  var th=taught(f);if(th)return {sure:th,p:.93,own:1};
  var g=guess(f,12),a=g[0],b=g[1];if(!a)return null;
  if(!says(f)&&!(a.p>=.85&&f.split(" ").length>=4))return null;
  if(a.p>=SURE&&a.p-b.p>=LEAD)return {sure:a.l,p:a.p,all:g};
  if(a.p+b.p>=PAIR&&b.p>=EACH&&title(a.l)&&title(b.l))return {ask:[a.l,b.l],p:a.p,all:g};
  if(a.p>=.3&&title(a.l))return {ask:[a.l].concat(title(b.l)&&b.p>.06?[b.l]:[]),p:a.p,all:g};
  return {p:a.p,all:g};}
var coming=null;
function mindReady(){
  if(isLoaded())return Promise.resolve();
  if(!coming)coming=Promise.all([import("../../data/brain.js").then(function(m){load(m.default);}),import("../../data/risk.js").then(function(m){loadRisk(m.default);})]).catch(function(){coming=null;});
  return coming;}
function quick(id){var x=QUICK[id];return x?x[uiLang()==="ar"?1:0]:"";}
export {M, isAbout, quick, agrees, asked, mean, mindReady, teach, title};
