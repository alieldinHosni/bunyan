/* Bunyan — someone who helps you, and the people you help (4.81)
   Owner, 27 Dec: "an option to share my account with a coach ... track progress, see what's
   happening ... also be able to amend and adjust goals, plans or anything if needed", free.

   There is no server. Each person's phone holds the only copy of their log. What they choose to
   show travels as a code inside an ordinary message (WhatsApp, as a plan does: planshare.js), and
   what their coach suggests travels back the same way. Nothing changes on their phone until they
   say yes, and what is unsafe for them is refused there, by the same rules as their own targets.

   The code:  BNT0.<id>.<key>.<sealed>   the first message, which also makes the pair
              BNT1.<id>.<sealed>         every one after it
   sealed is the message as JSON, deflated where the phone can, under AES-GCM with the pair's own
   128-bit key. A suggestion that does not come from the person chosen does not open at all. The first
   message carries the key, so it is as private as the chat it is sent in, and no more is promised.

   Kept on the profile: S.helpers, those who may see mine ({id,key,to,see,may,at,sentAt,hist});
   S.people, those I help ({id,key,name,at,up,sent}). Loaded only when their pages open. */
import {leaveOut} from "./conditions.js";
import {S, curProfile, programSince, split} from "../state.js";
import {num, today} from "../util.js";
import {addDays, isoWeekday} from "./schedule.js";
import {lastWeight, who} from "./formulas.js";
import {leastKcalOf, macroTargetsOf, proteinFor} from "./body.js";
import {energyExtra, goalOf, GOALS, isPreg, kidneys, stepsOf, whyNoCut} from "../data/goals.js";
import {plannedWeek} from "./checkin.js";
import {cleanPlan, packPlan} from "./planshare.js";
import {sumNutrition, FOODDB} from "./nutrition.js";
import {mealSlots, plansOf} from "./meals.js";
import {allowed, itemOf} from "./mealplan.js";
import {avoids, limitsOf} from "./plan.js";

var TAG=/BNT([01])\.([A-Za-z0-9_-]{8,24})\.(?:([A-Za-z0-9_-]{22})\.)?([A-Za-z0-9_-]{24,})/,MAXLEN=60000;
/* What may be shown, each its own switch. Never sent, and said so: photos, notes, the chat, health
   answers, measurements, a sore spot. */
var SEE=["train","food","weight"];

/* ---- the envelope ------------------------------------------------------------------------ */
function b64u(b){var s="";for(var i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
function unb64u(x){var s=atob(x.replace(/-/g,"+").replace(/_/g,"/")),b=new Uint8Array(s.length);for(var i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b;}
function rnd(n){var b=new Uint8Array(n);crypto.getRandomValues(b);return b64u(b);}
function newPair(){return {id:rnd(9),key:rnd(16)};}
function through(b,st){return new Response(new Blob([b]).stream().pipeThrough(st)).arrayBuffer().then(function(a){return new Uint8Array(a);});}
function keyOf(k){return crypto.subtle.importKey("raw",unb64u(k),"AES-GCM",false,["encrypt","decrypt"]);}
/* pair: {id,key}. first: the key goes with it. → Promise of the code. */
function seal(msg,pair,first){
  var raw=new TextEncoder().encode(JSON.stringify(msg)),z=typeof CompressionStream==="function"?through(raw,new CompressionStream("deflate-raw")).then(function(x){return [1,x];},function(){return [0,raw];}):Promise.resolve([0,raw]);
  return Promise.all([z,keyOf(pair.key)]).then(function(r){
    var b=new Uint8Array(r[0][1].length+1);b[0]=r[0][0];b.set(r[0][1],1);var iv=crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({name:"AES-GCM",iv:iv,additionalData:new TextEncoder().encode(pair.id)},r[1],b).then(function(c){
      c=new Uint8Array(c);var o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);
      return (first?"BNT0."+pair.id+"."+pair.key:"BNT1."+pair.id)+"."+b64u(o);});});}
function isTeam(text){return /BNT[01]\./.test(String(text||""));}
/* text: a whole message with a code in it. find(id): the key kept for that pair, or "".
   → Promise of {id,key,first,msg} or {err:"no"|"cut"|"stranger"}. */
function unseal(text,find){
  var m=String(text||"").replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,"").match(TAG);
  if(!m||m[4].length>MAXLEN||(m[1]==="0")!==!!m[3])return Promise.resolve({err:isTeam(text)?"cut":"no"});
  var key=find(m[2])||(m[1]==="0"?m[3]:"");if(!key)return Promise.resolve({err:"stranger"});
  var b;try{b=unb64u(m[4]);}catch(e){return Promise.resolve({err:"cut"});}
  return keyOf(key).then(function(k){return crypto.subtle.decrypt({name:"AES-GCM",iv:b.slice(0,12),additionalData:new TextEncoder().encode(m[2])},k,b.slice(12));}).then(function(p){
    p=new Uint8Array(p);var body=p.slice(1);
    return p[0]===1?through(body,new DecompressionStream("deflate-raw")):body;}).then(function(x){
      if(x.length>2e6)throw 1;return {id:m[2],key:key,first:m[1]==="0",msg:JSON.parse(new TextDecoder().decode(x))};}).catch(function(){return {err:"cut"};});}

/* ---- what is shown ------------------------------------------------------------------------ */
function itemsOn(d){var r=S.days[d]||{},o=[];Object.keys(r.meals||{}).forEach(function(k){((r.meals[k]||{}).items||[]).forEach(function(i){o.push(i);});});return o;}
/* Notes are the person's own, on a program, a day or an exercise: never sent. */
function quiet(p){if(!p)return p;delete p.notes;(p.days||[]).forEach(function(d){delete d.notes;(d.ex||[]).forEach(function(e){delete e.note;});});return p;}
/* A program with nothing in it of the person it was made for. */
function bare(p){quiet(p);(p.days||[]).forEach(function(d){(d.ex||[]).forEach(function(e){delete e.w0;});});return p;}
/* ans: what was said to the last thing suggested: {at, f: what was taken}. */
function packUpdate(see,may,ans,more){
  var now=today(),g=S.goals||{},p=S.profile||{},o={k:"up",v:1,name:String(curProfile().name||"").slice(0,40),at:Date.now(),day:now,see:see.slice(),may:!!may,ar:S.prefs&&S.prefs.lang==="ar"?1:0,goal:see.indexOf("train")>=0||see.indexOf("food")>=0?p.goal:""};
  if(see.indexOf("train")>=0){
    var from=addDays(now,-27),sp=split();
    o.week=plannedWeek(sp);
    o.sess=(S.sessions||[]).filter(function(s){return s.date>=from&&s.date<=now;}).slice(0,40).map(function(s){
      return {d:s.date,n:s.dayName||"",m:Math.round((+s.activeMs||0)/6e4),e:(s.entries||[]).filter(function(e){return (e.sets||[]).length;}).map(function(e){
        return [e.name,e.sets.map(function(x){return [num(x.w),num(x.r)];})];})};});
    if(sp){o.prog=packPlan({program:sp,own:S.myEx||[]});quiet(o.prog.program);}
    var since=programSince&&programSince();if(typeof since==="string"&&/^\d{4}-/.test(since))o.since=since.slice(0,10);
    o.steps=num(g.steps);o.walk=[];for(var w=6;w>=0;w--){var sd=addDays(now,-w),sv=num((S.days[sd]||{}).steps);if(sv)o.walk.push([sd,sv]);}}
  if(see.indexOf("food")>=0){
    o.t={kcal:num(g.kcal),p:num(g.p),c:num(g.c),f:num(g.f),water:num(g.water)};
    o.food=[];for(var i=13;i>=0;i--){var d=addDays(now,-i),it=itemsOn(d);if(it.length){var x=sumNutrition(it),r=[d,Math.round(x.kcal),Math.round(x.p)];if(i<5)r.push(it.slice(0,25).map(function(y){return String(y.n||"").slice(0,40);}));o.food.push(r);}}
    var ml=packPlan({slots:mealSlots()});if(ml.meals)o.meals=ml;}
  if(ans&&ans.at)o.ans={at:[].concat(ans.at),f:ans.f.slice(),l:(ans.l||[]).slice(-12)};
  /* dir: this coach's changes go straight in (5.30). With it, what hurts, so that nobody plans over it: the parts set as
     sore, and where an exercise hurt in the last two weeks. No illness, no medicine. */
  if(more&&more.dir){if(!more.app)o.dir=1;if(more.wait)o.asks=(more.wait.ats||[more.wait.at]).slice(-10);
    if(see.indexOf("train")>=0){var pf=addDays(now,-14);o.sore=((p.limits)||[]).slice(0,10);
      o.ache=[].concat.apply([],(S.sessions||[]).filter(function(s){return s.date>=pf&&s.date<=now;}).map(function(s){return (s.entries||[]).filter(function(e){return e.pain;}).map(function(e){return [s.date,e.name,e.painArea||""];});})).slice(-8);}}
  /* What they wrote in the chat, the last of it each time, so one that was missed is not lost; and how far they have read. */
  var tk=sayOut(more);if(tk.length)o.say=tk;if(more&&more.rdTo)o.rd=more.rdTo;
  /* Their answers in the assessment (5.32), for their trainer to review. Never what they said of their health. */
  if(more&&more.dir&&p.assessedAt)o.asm=answers(p);
  if(see.indexOf("weight")>=0){
    var back=addDays(now,-89);o.body=(S.body||[]).filter(function(b){return num(b.weight)>0&&b.date>=back;}).map(function(b){return [b.date,num(b.weight)];}).slice(-60);
    if(num(p.goalW))o.goalW=num(p.goalW);}
  return o;}

/* ---- what is accepted from outside, field by field ------------------------------------------ */
function str(x,n){return typeof x==="string"?x.slice(0,n||80):"";}
function nn(x,lo,hi){x=+x;return isFinite(x)?Math.max(lo,Math.min(hi,x)):0;}
function dayOk(x){return /^\d{4}-\d\d-\d\d$/.test(x)?x:"";}
function arr(x,n){return Array.isArray(x)?x.slice(0,n):[];}
/* A goal by its own name: "constructor" is in every object, and no goal. */
function goalKey(x){return typeof x==="string"&&Object.prototype.hasOwnProperty.call(GOALS,x)?x:"";}
function cleanUpdate(o){
  if(!o||o.k!=="up"||o.v!==1||!dayOk(o.day))return null;
  var u={name:str(o.name,40),at:nn(o.at,0,4e12),day:o.day,see:arr(o.see,3).filter(function(x){return SEE.indexOf(x)>=0;}),may:o.may===true,ar:o.ar?1:0,goal:goalKey(o.goal)};
  if(o.ans&&typeof o.ans==="object")u.ans={at:arr([].concat(o.ans.at),10).map(function(x){return nn(x,0,4e12);}),f:arr(o.ans.f,10).map(function(x){return str(x,10);}).filter(Boolean),l:arr(o.ans.l,12).map(function(y){return y&&typeof y==="object"?{at:nn(y.at,0,4e12),f:arr(y.f,10).map(function(x){return str(x,10);}),no:arr(y.no,10).map(function(x){return str(x,10);}),un:y.un?1:0}:null;}).filter(Boolean)};
  if(o.dir)u.dir=1;
  u.asks=arr(o.asks,10).map(function(x){return nn(x,0,4e12);});
  u.say=words(o.say);u.rd=nn(o.rd,0,4e12);var as=cleanAnswers(o.asm);if(as)u.asm=as;
  if(u.see.indexOf("train")>=0){u.sore=arr(o.sore,10).filter(function(x){return /^(knee|back|shoulder|wrist|ankle|arm1|leg1|legs0)$/.test(x);});
    u.ache=arr(o.ache,8).filter(function(x){return Array.isArray(x)&&dayOk(x[0])&&str(x[1]);}).map(function(x){return [x[0],str(x[1],120),str(x[2],20)];});
    u.week=Math.round(nn(o.week,0,14));
    u.sess=arr(o.sess,40).filter(function(s){return s&&dayOk(s.d);}).map(function(s){return {d:s.d,n:str(s.n,60),m:Math.round(nn(s.m,0,600)),e:arr(s.e,30).filter(function(e){return Array.isArray(e)&&str(e[0]);}).map(function(e){
      return [str(e[0],120),arr(e[1],30).filter(Array.isArray).map(function(x){return [nn(x[0],0,1000),Math.round(nn(x[1],0,3600))];})];})};});
    var pg=o.prog&&cleanPlan(o.prog);if(pg&&pg.program){quiet(pg.program);u.prog=pg;}
    u.since=dayOk(o.since);
    u.steps=Math.round(nn(o.steps,0,60000));u.walk=arr(o.walk,7).filter(function(x){return Array.isArray(x)&&dayOk(x[0]);}).map(function(x){return [x[0],Math.round(nn(x[1],0,2e5))];});}
  if(u.see.indexOf("food")>=0){
    var g=o.t||{};u.t={kcal:Math.round(nn(g.kcal,0,9000)),p:Math.round(nn(g.p,0,500)),c:Math.round(nn(g.c,0,1200)),f:Math.round(nn(g.f,0,400)),water:Math.round(nn(g.water,0,8000))};
    u.food=arr(o.food,14).filter(function(x){return Array.isArray(x)&&dayOk(x[0]);}).map(function(x){return [x[0],Math.round(nn(x[1],0,20000)),Math.round(nn(x[2],0,1500)),arr(x[3],25).map(function(y){return str(y,40);}).filter(Boolean)];});
    var ml=o.meals&&cleanPlan(o.meals);if(ml&&ml.meals)u.meals=ml;}
  if(u.see.indexOf("weight")>=0){
    u.body=arr(o.body,60).filter(function(x){return Array.isArray(x)&&dayOk(x[0])&&nn(x[1],0,500)>20;}).map(function(x){return [x[0],nn(x[1],20,500)];});u.goalW=nn(o.goalW,0,500);}
  return u;}

/* ---- their week, as whoever helps them reads it ---------------------------------------------- */
function daysApart(a,b){return Math.round((Date.parse(b)-Date.parse(a))/864e5);}
function weekOf(u,now){
  now=now||today();
  var o={old:daysApart(u.day,now),flags:[]},f=function(k,sev,v){o.flags.push({k:k,sev:sev,v:v||{}});},sees=0,
    /* Seven days: today with them once something is logged in it, else the seven before it. */
    week=function(l){var t0=l.some(function(x){return x===u.day;})?0:1;return function(x){var n=daysApart(x,u.day);return n>=t0&&n<t0+7;};};
  /* It hurt: before anything about how much. */
  if(u.ache&&u.ache.length){var hz=u.ache[u.ache.length-1];if(daysApart(hz[0],u.day)<=7)f("hurt",2,{e:hz[1]});}
  if(u.sess){
    var ds=u.sess.map(function(s){return s.d;}),inw=week(ds);o.done=ds.filter(inw).length;o.plan=u.week;if(u.week&&!(u.since&&daysApart(u.since,u.day)<7))sees++;
    var ls=ds.slice().sort().pop(),young=u.since&&daysApart(u.since,u.day)<7;o.lastSess=ls||"";
    if(young){}else if(u.week&&!u.sess.length)f("none",2);else if(ls&&daysApart(ls,u.day)>=7)f("gap",2,{n:daysApart(ls,u.day)});else if(u.week&&u.week-o.done>=2)f("missed",1,{n:u.week-o.done});}
  if(u.food){
    /* Today is not over: averages are of the days before it. */
    var w=u.food.filter(function(x){var n=daysApart(x[0],u.day);return n>=1&&n<=7;});
    var inf=week(u.food.map(function(x){return x[0];}));o.logged=u.food.filter(function(x){return inf(x[0]);}).length;if(o.logged>=3)sees++;
    if(w.length){o.kcal=Math.round(w.reduce(function(a,x){return a+x[1];},0)/w.length);o.p=Math.round(w.reduce(function(a,x){return a+x[2];},0)/w.length);}
    /* Someone who has only just begun has not left anything out yet. */
    var begun=!u.since||daysApart(u.since,u.day)>=4;
    if(o.logged<3){if(begun)f("nolog",1,{n:o.logged});}
    else if(w.length>=3&&u.t.kcal){
      if(o.kcal<Math.max(900,u.t.kcal*.6))f("low",3,{n:o.kcal,k:u.t.kcal});
      else if(o.kcal>u.t.kcal*1.15)f("over",1,{n:o.kcal-u.t.kcal});else if(o.kcal<u.t.kcal*.8)f("under",1,{n:u.t.kcal-o.kcal});
      if(u.t.p&&o.p<u.t.p*.75)f("protein",1,{n:o.p,k:u.t.p});}}
  if(u.body){
    var b=u.body;o.w=b.length?b[b.length-1][1]:0;
    /* Against four weeks ago, or as far back as there is, ten days at the least. */
    var bk=b.filter(function(x){var n=daysApart(x[0],u.day);return n>=21&&n<=42;});if(!bk.length)bk=b.filter(function(x){var n=daysApart(x[0],u.day);return n>=10&&n<21;}).slice(0,3);if(bk.length&&b.length>2)sees++;
    var fr=b.filter(function(x){return daysApart(x[0],u.day)<=7;}),av=function(l){return l.reduce(function(a,x){return a+x[1];},0)/l.length;};
    if(bk.length&&fr.length){var wk=(daysApart(bk[0][0],fr[fr.length-1][0])+daysApart(bk[bk.length-1][0],fr[0][0]))/14;if(wk>=1){o.rate=(av(fr)-av(bk))/wk;if(o.rate<-.01*av(bk))f("fast",3,{w:-o.rate});}}
    if(b.length&&daysApart(b[b.length-1][0],u.day)>21)f("noweigh",1,{n:daysApart(b[b.length-1][0],u.day)});}
  /* Enough to say all is well, and not only that nothing was seen. */
  o.sees=sees;
  o.flags.sort(function(a,b){return b.sev-a.sev;});
  return o;}

/* The seven days to their last update, oldest first: trained, missed (only where the program names its
   weekdays and was already theirs), or neither. */
function stripOf(u){
  var out=[],pg=u.prog&&u.prog.program,wd=pg&&pg.schedule==="week"?[].concat.apply([],pg.days.filter(function(d){return d.ex.length;}).map(function(d){return d.wd||[];})):[];
  for(var i=6;i>=0;i--){var d=addDays(u.day,-i),s=(u.sess||[]).filter(function(x){return x.d===d;}),f=(u.food||[]).filter(function(x){return x[0]===d;})[0]||null;
    out.push({d:d,sess:s,food:f,st:s.length?"t":u.sess&&i&&u.since&&u.since<=d&&wd.indexOf(isoWeekday(d))>=0?"m":""});}
  /* A workout done on another day of the week is not one missed: no more are said than are owed. */
  var owed=(u.week||0)-out.filter(function(x){return x.st==="t";}).length;
  for(i=6;i>=0;i--)if(out[i].st==="m"&&owed--<=0)out[i].st="";
  return out;}

/* A meal plan in a few letters, to see that it is still the one that was read. */
function mealSig(p){
  var s=((p||{}).meals||[]).map(function(m){return m.id+":"+plansOf(m).map(function(l){return l.map(function(i){return i.n+i.grams;}).join();}).join(";");}).join("|"),h=5381;
  for(var i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return s?h.toString(36):"";}

/* ---- what may be done about it -----------------------------------------------------------------
   For one thing worth a look, one to three ways, the likeliest first; each is a message, or one change
   with it. n: the words that go with it, in either language, for whoever sends it to edit. Every change
   is still judged on their phone. */
var ASK={
  hurt:["You marked that something hurt. How is it now? I can change the exercise.","ذكرت أن شيئًا يؤلمك. كيف حاله الآن؟ يمكنني تغيير التمرين."],
  none:["Hi! I haven't seen a workout for a while. Is something in the way? We can make the plan easier.","أهلًا! لم أرَ تمرينًا منذ فترة. هل هناك ما يمنعك؟ يمكننا تسهيل الخطة."],
  gap:["Hi! No workout for a few days. Does anything hurt, or do the days not suit you?","أهلًا! لا تمرين منذ أيام. هل يؤلمك شيء، أو الأيام غير مناسبة لك؟"],
  missed:["You missed a few workouts this week. Are the days or the length too much?","فاتتك بعض التمارين هذا الأسبوع. هل الأيام كثيرة أو التمرين طويل؟"],
  nolog:["Could you log what you eat for the next three days? Then I can help better.","هل يمكنك تسجيل أكلك في الأيام الثلاثة القادمة؟ هكذا أساعدك أفضل."],
  low:["You seem to be eating very little. How do you feel? Was everything logged?","يبدو أن أكلك قليل جدًا. كيف تشعر؟ وهل سجّلت كل شيء؟"],
  over:["You are a little over your calories. Which meal is the hardest to keep?","أكلك أعلى قليلًا من سعراتك. أي وجبة هي الأصعب؟"],
  under:["You are eating less than your target. Was everything logged?","أكلك أقل من هدفك. هل سجّلت كل شيء؟"],
  protein:["Your protein is a little low. Which protein foods do you like for breakfast?","البروتين أقل من المطلوب. ما مصادر البروتين التي تحبها في الفطور؟"],
  fast:["Your weight is dropping too fast. Was that on purpose? How do you feel?","وزنك ينزل بسرعة زائدة. هل هذا مقصود؟ وكيف تشعر؟"],
  noweigh:["Could you weigh yourself tomorrow morning, before breakfast?","هل يمكنك قياس وزنك غدًا صباحًا قبل الفطور؟"]};
var WITH={kcal:["You are losing weight too fast, so eat a little more.","وزنك ينزل بسرعة زائدة، لذلك كُل أكثر قليلًا."],p:["Let's make the protein easier to reach.","لنجعل هدف البروتين أسهل."],
  steps:["A little more walking, and no change to your food.","مشي أكثر قليلًا، بدون تغيير في الأكل."],meals:["I added yogurt to your breakfast, for the protein.","أضفت الزبادي إلى فطورك لزيادة البروتين."],
  program:["This program should suit you better now.","هذا البرنامج أنسب لك الآن."],ok:["Great week. Keep going!","أسبوع ممتاز. استمر!"]};
var YOG=200;
/* Their own meal plan with a pot of yogurt more at breakfast, every day of it; null where there is no such
   meal, or yogurt is in it already. */
function withYogurt(u){
  var f=(FOODDB||[]).filter(function(x){return x.id==="greek_yogurt_2";})[0],m=u.meals&&JSON.parse(JSON.stringify(u.meals.meals)),b=m&&m.filter(function(x){return x.id==="Breakfast";})[0];
  if(!f||!b||plansOf(b).some(function(l){return l.some(function(i){return /yogurt|zabadi/i.test(i.n+" "+(i.fid||""));});}))return null;
  var it=itemOf({f:f,g:YOG});b.plan.push(Object.assign({},it));if(b.week)Object.keys(b.week).forEach(function(k){b.week[k].push(Object.assign({},it));});
  return {f:"meals",was:mealSig(u.meals),now:packPlan({slots:m}),kcal:Math.round(it.kcal),p:Math.round(it.p)};}
function fixesOf(k,u,w){
  var say={k:"say",n:ASK[k]||WITH.ok},o=[],ch=function(f,was,now){now=Math.min(FIELDS[f][1],now);if(was&&now!==was)o.push({k:f,n:WITH[f],c:{f:f,was:was,now:now}});};
  if(!u.may||k==="ok")return [say];
  if(k==="fast"&&u.t){
    /* What brings it down to about 0.7% of their weight a week, at the 7,700 kcal a kilo the coach counts by. */
    ch("kcal",u.t.kcal,u.t.kcal+Math.max(100,Math.min(500,Math.round((-w.rate-.007*w.w)*7700/7/50)*50)));}
  if(k==="protein"){var y=withYogurt(u);if(y)o.push({k:"meals",n:WITH.meals,c:y});ch("p",u.t.p,Math.round((u.t.p+w.p)/10)*5);}
  if(k==="over"&&u.steps)ch("steps",u.steps,u.steps+1000);
  if(/^(none|gap|missed|hurt)$/.test(k))o.push({k:"program",n:WITH.program});
  return /^(fast|protein)$/.test(k)&&o.length?o.concat(say):[say].concat(o);}

/* ---- what is suggested -------------------------------------------------------------------------
   One change: {f, was, now}. f: kcal, p, water, steps, goal (values), program, meals (plans). */
var FIELDS={kcal:[800,6000],p:[20,350],c:[50,900],f:[25,300],water:[500,6000],steps:[500,30000]};
/* ---- the chat (5.32, js/ui/teamtalk.js) ------------------------------------------------------- */
function words(l){return arr(l,30).map(function(y){return y&&str(y.x,400).trim()?{at:nn(y.at,0,4e12),x:str(y.x,400)}:null;}).filter(Boolean);}
/* What I wrote, as it goes: the last thirty. */
function sayOut(x){return ((x||{}).log||[]).filter(function(y){return y.m&&!y.n;}).slice(-30).map(function(y){return {at:y.a,x:y.x};});}
/* Into the chat, once each, in order. mine: written here. note: it came with a change, whose own card says it is new. → how many were new */
function addLog(x,l,mine,note){
  var had=x.log||[],n=0,out=had.slice();
  l.forEach(function(y){if(!y.x||out.some(function(z){return z.a===y.at&&!!z.m===!!mine;}))return;var o={a:y.at,m:mine?1:0,x:y.x};if(note)o.n=1;out.push(o);n++;});
  if(n)x.log=out.sort(function(a,b){return a.a-b.a;}).slice(-200);return n;}
/* The last thing they wrote that was not read here, or null. */
function freshOf(x){var l=(x.log||[]).filter(function(y){return !y.m&&!y.n&&y.a>(x.rdTo||0);});return l.length?l[l.length-1]:null;}

/* ---- the answers of an assessment -------------------------------------------------------------- */
var KEYS={goal:0,level:0,sex:0,job:0,stress:0,gear:0,diet:0},NUMS={age:[0,120],height:[0,260],weight:[0,500],days:[0,7],mins:[0,300],sleep:[0,16],meals:[0,8]},LISTS={wd:7,focus:14,kit:60,avoid:60,likes:40,skip:30};
function answers(p){
  var pr=S.prefs||{},g=S.gear||[],o={at:num(p.asmAt)||Date.parse(p.assessedAt)||1,goal:p.goal,level:p.level,sex:p.sex,job:p.job,stress:p.stress,age:num(p.age),height:num(p.height),weight:num(p.weight),days:num(p.days),mins:num(p.mins),sleep:num(p.sleep),
    wd:(p.wd||[]).slice(),focus:(p.focus||[]).slice(),skip:(S.skip||[]).slice(),meals:num(pr.meals),diet:pr.diet,avoid:(pr.avoid||[]).slice(),likes:(pr.likes||[]).slice()};
  if(S.kit&&S.kit.length)o.kit=S.kit.slice();else o.gear=!g.length?"gym":g.length===1&&g[0]==="Bodyweight"?"bw":"home";
  return o;}
function cleanAnswers(o){
  if(!o||typeof o!=="object"||!nn(o.at,0,4e12))return null;var u={at:nn(o.at,0,4e12)};
  Object.keys(KEYS).forEach(function(k){var v=str(o[k],20);if(/^[a-z0-9]+$/i.test(v))u[k]=v;});
  Object.keys(NUMS).forEach(function(k){u[k]=Math.round(nn(o[k],NUMS[k][0],NUMS[k][1])*10)/10;});
  Object.keys(LISTS).forEach(function(k){u[k]=arr(o[k],LISTS[k]).map(function(x){return typeof x==="number"?nn(x,0,7):str(x,60);}).filter(function(x){return x!=="";});});
  u.goal=goalKey(u.goal);if(!/^(new|some|experienced|advanced)$/.test(u.level||""))delete u.level;
  return u;}

function packChanges(list,note,from,direct){return {do:direct&&list.length?1:0,k:"ch",v:1,at:Date.now(),from:String(from||"").slice(0,40),note:String(note||"").slice(0,400),ch:list.map(function(c){return {f:c.f,was:c.was,now:c.now};})};}
function cleanChanges(o){
  if(!o||o.k!=="ch"||o.v!==1)return null;
  var ch=arr(o.ch,10).map(function(c){
    if(!c||typeof c.f!=="string")return null;
    if(Object.prototype.hasOwnProperty.call(FIELDS,c.f)){var v=Math.round(+c.now);return v>=FIELDS[c.f][0]&&v<=FIELDS[c.f][1]?{f:c.f,was:Math.round(nn(c.was,0,60000)),now:v}:null;}
    if(c.f==="goal")return goalKey(c.now)?{f:"goal",was:goalKey(c.was),now:c.now}:null;
    if(c.f==="program"||c.f==="meals"){var pl=cleanPlan(c.now);return pl&&pl[c.f]?{f:c.f,was:str(c.was,80),now:pl}:null;}
    return null;}).filter(Boolean),seen={};
  ch=ch.filter(function(c){if(seen[c.f])return false;seen[c.f]=1;return true;});
  return {at:nn(o.at,0,4e12),from:str(o.from,40),note:str(o.note,400),ch:ch,do:o.do===1&&ch.length?1:0};}
/* An invitation from a coach (5.27): who they are to this person, what they would see, what they already know of
   them for the assessment to begin from, and the plan they built, if any, as changes like any other. Never a word
   about health in it: that is asked on their own phone, and everything in the plan is judged by the answers. */
var KNOW={sex:/^[mf]$/,goal:0,level:/^(new|some|experienced|advanced)$/,job:/^(desk|some|feet|physical)$/,diet:/^(any|veg|vegan|pesc)$/,style:/^(egy|lev|gulf|med|intl|mixed)(,(egy|lev|gulf|med|intl))*$/,gear:/^(gym|home|bw|custom)$/},KNOWN={age:[13,100],height:[90,250],weight:[25,350],days:[1,7],mins:[10,180],meals:[1,8]},KNOWL=["avoid","focus","kit"];
function packInvite(o){return {k:"inv",v:1,at:Date.now(),from:String(o.from||"").slice(0,40),name:String(o.name||"").slice(0,40),ar:o.ar?1:0,note:String(o.note||"").slice(0,400),who:o.who||null,ch:(o.ch||[]).map(function(c){return {f:c.f,was:c.was,now:c.now};})};}
function cleanInvite(o){
  if(!o||o.k!=="inv"||o.v!==1)return null;
  var c=cleanChanges({k:"ch",v:1,at:o.at,from:o.from,note:o.note,ch:o.ch}),w=null,s=o.who;
  if(s&&typeof s==="object"){w={};
    Object.keys(KNOW).forEach(function(k){if(k==="goal"){if(goalKey(s.goal))w.goal=s.goal;}else if(typeof s[k]==="string"&&KNOW[k].test(s[k]))w[k]=s[k];});
    Object.keys(KNOWN).forEach(function(k){var v=+s[k];if(v>=KNOWN[k][0]&&v<=KNOWN[k][1])w[k]=v;});
    KNOWL.forEach(function(k){if(Array.isArray(s[k]))w[k]=s[k].filter(function(x){return typeof x==="string"&&/^[A-Za-z0-9_:. -]{1,40}$/.test(x);}).slice(0,40);});
    if(Array.isArray(s.wd))w.wd=s.wd.map(Number).filter(function(x){return x>=1&&x<=7&&x%1===0;}).slice(0,7);
    if(s.powder===true)w.powder=true;}
  return {at:c.at,from:c.from,name:str(o.name,40),note:c.note,ch:c.ch,who:w};}
/* What it is on this phone now. */
function nowOf(f){var g=S.goals||{};return f==="goal"?(S.profile||{}).goal:f==="program"?((split()||{}).name||""):f==="meals"?"":num(g[f]);}
/* One suggestion against the person it is for. goal: the goal that will be in force with it, when it
   comes with another. → {ok, why, args, moved}: why, where it is refused, is said in their words
   (ui/team.js); moved: they have changed it themselves since. The limits are their own Bunyan's: who may
   not eat less and the least (goals.js, body.js), protein by age, lifting and kidneys (proteinRule). */
function judge(c,goal,all){
  var me=Object.assign({},who(),goal?{goal:goal}:{}),kg=lastWeight()||num((S.profile||{}).weight),age=num(me.age),sick=kidneys(me),o={ok:true},no=function(w,a){o.ok=false;o.why=w;o.args=a||{};};
  var least=function(){return leastKcalOf(me,S.body,S.energy);},prot=function(v){
    var b=proteinFor(me,kg),hi=sick?b*1.05:age<18||age>=65?b*1.3:Math.max(b*1.3,Math.min(kg*2.6,260)),lo=b*.6;
    if(v>hi)no(sick?"kidney":"protein",{k:sick?b:Math.round(hi/5)*5});else if(v<lo)no("little",{k:Math.round(lo/5)*5});};
  if(c.f==="kcal"){var lk=least();if(!lk)no("noweight");else if(c.now<Math.floor(lk/10)*10)no(whyNoCut(me)?"hold":"least",{k:Math.round(lk/10)*10});}
  else if(c.f==="p"){if(!kg)no("noweight");else prot(c.now);}
  else if(c.f==="water"){var wl=isPreg(me)||energyExtra(me)>0?2000:1500,wh=sick?Math.max(num((S.goals||{}).water),1500):5000;if(c.now<wl)no("waterlow",{k:wl});else if(c.now>wh)no(sick?"kidneywater":"waterhigh",{k:wh});}
  /* Carbs and fat against the day they are part of: with the calories and protein that would be theirs, they may not come
     to more than the day, and fat is not under half the share the goal gives it (goals.js fat). */
  else if(c.f==="c"||c.f==="f"){
    var G=S.goals||{},v=function(f){var x=(all||[]).filter(function(y){return y.f===f;})[0];return x?x.now:num(G[f]);},K=v("kcal"),room=K*1.1-v("p")*4,gf=goalOf(goal||me.goal).fat||.28;
    if(!K)no("noweight");
    else if(c.f==="c"&&c.now*4>room-K*gf/2)no("carbs",{k:Math.max(0,Math.round((room-K*gf/2)/20)*5)});
    else if(c.f==="f"&&c.now*9>room*.7)no("fat",{k:Math.round(room*.7/45)*5});
    else if(c.f==="f"&&c.now*9<K*gf/2)no("fatlow",{k:Math.ceil(K*gf/2/45)*5});}
  else if(c.f==="steps"){var was=num((S.goals||{}).steps),sh=isPreg(me)||age>=60||age<18?Math.max(was,stepsOf(me)||6000)*1.3:20000;if(c.now>sh)no("steps",{k:Math.round(sh/500)*500});}
  else if(c.f==="goal"&&goalOf(c.now).kcal<0&&whyNoCut(me))no("hold",{});
  else if(c.f==="meals"){
    /* What they leave out is often an allergy: a meal with it is not taken in, whoever sent it. A food is
       the list's own only when its name is too; one the list does not know is not taken on trust. */
    var pr=S.prefs||{},pref={diet:pr.diet,avoid:leaveOut(pr,me)},strict=pref.avoid.some(function(x){return x.charAt(1)!==":";})||pref.diet&&pref.diet!=="any",by=Object.create(null),nm=Object.create(null);(FOODDB||[]).forEach(function(f){by[f.id]=f;nm[f.n.toLowerCase()]=f;});
    /* Every day of it: the one with the least energy, and the one with the most protein. */
    var bad=[],odd=[],kd=[0,0,0,0,0,0,0],pd=[0,0,0,0,0,0,0];c.now.meals.forEach(function(m){var l=plansOf(m);kd.forEach(function(_,n){(l[n]||l[0]).forEach(function(i){kd[n]+=num(i.kcal);pd[n]+=num(i.p);});});[].concat.apply([],l).forEach(function(i){
      var d=by[i.fid];if(!d||d.n!==i.n)d=nm[String(i.n).toLowerCase()];var f=d||{id:"x",n:i.n};
      if(!allowed(f,pref)){if(bad.indexOf(i.n)<0)bad.push(i.n);}else if(strict&&f!==d&&odd.indexOf(i.n)<0)odd.push(i.n);});});
    var ml=least(),k=Math.min.apply(null,kd),p=Math.max.apply(null,pd);
    if(bad.length)no("avoid",{l:bad.slice(0,4)});else if(odd.length)no("unknown",{l:odd.slice(0,4)});
    else if(ml&&k<ml*.9)no("mealslow",{k:Math.round(ml/10)*10,n:Math.round(k)});else if(kg&&sick)prot(p);}
  else if(c.f==="program"){var L=limitsOf(me),n=0;c.now.program.days.forEach(function(d){d.ex.forEach(function(e){if(avoids(e.name,L))n++;});});if(n)o.warn=n;}
  if(c.f!=="program"&&c.f!=="meals"&&c.was&&String(nowOf(c.f))!==String(c.was))o.moved=true;
  if(c.f==="meals"&&c.was&&c.was!==mealSig(cleanPlan(JSON.parse(JSON.stringify(packPlan({slots:mealSlots()}))))))o.moved=true;
  if(FIELDS[c.f]&&num(nowOf(c.f))===c.now||c.f==="goal"&&nowOf("goal")===c.now)o.same=true;
  return o;}
/* The changes that would be taken with these ticks, each judged with the goal that would then be theirs;
   and what a new goal brings to the day's food where no number came with it. */
function weigh(ch,off){
  var g=ch.filter(function(c,i){return c.f==="goal"&&!off[i]&&judge(c).ok;})[0],goal=g?g.now:"",r=ch.map(function(c,i){var j=judge(c,goal,ch.filter(function(y,n){return !off[n];}));return {c:c,j:j,on:j.ok&&!j.same&&!off[i]};}),
    has=function(f){return r.some(function(x){return x.on&&x.c.f===f;});};
  var m=has("goal")?macroTargetsOf(Object.assign({},who(),{goal:goal}),S.body,S.energy):null;
  return {list:r,food:m?{kcal:has("kcal")?0:m.kcal,p:has("p")?0:m.p}:null};}

/* What they changed themselves between two updates (5.30): not what a coach sent meanwhile. mine: {f: when it was sent}. */
function ownChanges(a,b,mine){
  var l=[],say=function(f,was,now){if(!mine[f]||mine[f]<a.at)l.push({f:f,was:was,now:now});};
  if(a.goal&&b.goal&&a.goal!==b.goal)say("goal",a.goal,b.goal);
  if(a.t&&b.t)["kcal","p","water"].forEach(function(f){if(a.t[f]&&b.t[f]&&Math.abs(a.t[f]-b.t[f])>a.t[f]*.03&&!mine.goal)say(f,a.t[f],b.t[f]);});
  if(a.steps&&b.steps&&a.steps!==b.steps)say("steps",a.steps,b.steps);
  var sg=function(u){return u.prog?JSON.stringify(u.prog.program.days.map(function(d){return [d.name,d.ex.map(function(e){return [e.name,e.sets,e.lo,e.hi];})];})):"";};
  if(a.prog&&b.prog&&sg(a)!==sg(b))say("program",a.prog.program.name,b.prog.program.name);
  if(a.meals&&b.meals&&mealSig(a.meals)!==mealSig(b.meals))say("meals","","");
  return l;}
/* What they train now, set by set (5.29, js/ui/live.js). */
function cleanNow(o){return o&&typeof o==="object"&&str(o.e)?{n:str(o.n,60),e:str(o.e,120),i:Math.round(nn(o.i,0,99)),of:Math.round(nn(o.of,0,99)),d:Math.round(nn(o.d,0,999)),t:Math.round(nn(o.t,0,999)),s:nn(o.s,0,4e12)}:null;}
/* Two that wait are one: the later figure for the same thing, the rest of both, and the latest words. ats: every
   message in it, so each is known to be answered. */
function joined(a,b){
  if(!a)return Object.assign(b,{ats:[b.at]});
  return {at:b.at,ats:(a.ats||[a.at]).concat(b.at).slice(-10),from:b.from||a.from,note:b.note||a.note,ch:a.ch.filter(function(x){return !b.ch.some(function(y){return y.f===x.f;});}).concat(b.ch)};}

export {addLog, freshOf, sayOut, words, ownChanges, cleanNow, joined, bare, cleanInvite, packInvite, mealSig, fixesOf, stripOf, weigh, cleanChanges, cleanUpdate, daysApart, FIELDS, isTeam, judge, newPair, nowOf, packChanges, packUpdate, seal, SEE, unseal, weekOf};
