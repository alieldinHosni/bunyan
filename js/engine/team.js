/* Bunyan — someone who helps you, and the people you help (4.80)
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
import {S, curProfile, split} from "../state.js";
import {num, today} from "../util.js";
import {addDays} from "./schedule.js";
import {leastKcal, lastWeight, who} from "./formulas.js";
import {goalOf, GOALS, kidneys, setProtein, whyNoCut} from "../data/goals.js";
import {plannedWeek} from "./checkin.js";
import {cleanPlan, packPlan} from "./planshare.js";
import {sumNutrition, FOODDB} from "./nutrition.js";
import {mealSlots} from "./meals.js";
import {allowed, unsure} from "./mealplan.js";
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
function packUpdate(see,may){
  var now=today(),g=S.goals||{},p=S.profile||{},o={k:"up",v:1,name:String(curProfile().name||"").slice(0,40),at:Date.now(),day:now,see:see.slice(),may:!!may,ar:S.prefs&&S.prefs.lang==="ar"?1:0,lb:S.prefs&&S.prefs.unit==="lb"?1:0,goal:p.goal};
  if(see.indexOf("train")>=0){
    var from=addDays(now,-27),sp=split();
    o.week=plannedWeek(sp);
    o.sess=(S.sessions||[]).filter(function(s){return s.date>=from&&s.date<=now;}).slice(0,40).map(function(s){
      return {d:s.date,n:s.dayName||"",m:Math.round((+s.activeMs||0)/6e4),e:(s.entries||[]).filter(function(e){return (e.sets||[]).length;}).map(function(e){
        return [e.name,e.sets.map(function(x){return [num(x.w),num(x.r)];})];})};});
    if(sp)o.prog=packPlan({program:sp,own:S.myEx||[]});
    o.steps=num(g.steps);o.walk=[];for(var w=6;w>=0;w--){var sd=addDays(now,-w),sv=num((S.days[sd]||{}).steps);if(sv)o.walk.push([sd,sv]);}}
  if(see.indexOf("food")>=0){
    o.t={kcal:num(g.kcal),p:num(g.p),c:num(g.c),f:num(g.f),water:num(g.water)};
    /* The least their own Bunyan would set, so nothing under it is suggested. The reason stays here. */
    var lk=leastKcal();if(lk)o.least=Math.round(lk/10)*10;
    o.food=[];for(var i=13;i>=0;i--){var d=addDays(now,-i),it=itemsOn(d);if(it.length){var x=sumNutrition(it),r=[d,Math.round(x.kcal),Math.round(x.p)];if(i<5)r.push(it.slice(0,25).map(function(y){return String(y.n||"").slice(0,40);}));o.food.push(r);}}
    var ml=packPlan({slots:mealSlots()});if(ml.meals)o.meals=ml;}
  if(see.indexOf("weight")>=0){
    var back=addDays(now,-89);o.body=(S.body||[]).filter(function(b){return num(b.weight)>0&&b.date>=back;}).map(function(b){return [b.date,num(b.weight)];}).slice(-60);
    if(num(p.goalW))o.goalW=num(p.goalW);}
  return o;}

/* ---- what is accepted from outside, field by field ------------------------------------------ */
function str(x,n){return typeof x==="string"?x.slice(0,n||80):"";}
function nn(x,lo,hi){x=+x;return isFinite(x)?Math.max(lo,Math.min(hi,x)):0;}
function dayOk(x){return /^\d{4}-\d\d-\d\d$/.test(x)?x:"";}
function arr(x,n){return Array.isArray(x)?x.slice(0,n):[];}
function cleanUpdate(o){
  if(!o||o.k!=="up"||o.v!==1||!dayOk(o.day))return null;
  var u={name:str(o.name,40),at:nn(o.at,0,4e12),day:o.day,see:arr(o.see,3).filter(function(x){return SEE.indexOf(x)>=0;}),may:o.may===true,ar:o.ar?1:0,goal:GOALS[o.goal]?o.goal:""};
  if(u.see.indexOf("train")>=0){
    u.week=Math.round(nn(o.week,0,14));
    u.sess=arr(o.sess,40).filter(function(s){return s&&dayOk(s.d);}).map(function(s){return {d:s.d,n:str(s.n,60),m:Math.round(nn(s.m,0,600)),e:arr(s.e,30).filter(function(e){return Array.isArray(e)&&str(e[0]);}).map(function(e){
      return [str(e[0],120),arr(e[1],30).filter(Array.isArray).map(function(x){return [nn(x[0],0,1000),Math.round(nn(x[1],0,3600))];})];})};});
    var pg=o.prog&&cleanPlan(o.prog);if(pg&&pg.program)u.prog=pg;
    u.steps=Math.round(nn(o.steps,0,60000));u.walk=arr(o.walk,7).filter(function(x){return Array.isArray(x)&&dayOk(x[0]);}).map(function(x){return [x[0],Math.round(nn(x[1],0,2e5))];});}
  if(u.see.indexOf("food")>=0){
    var g=o.t||{};u.t={kcal:Math.round(nn(g.kcal,0,9000)),p:Math.round(nn(g.p,0,500)),c:Math.round(nn(g.c,0,1200)),f:Math.round(nn(g.f,0,400)),water:Math.round(nn(g.water,0,8000))};
    u.least=Math.round(nn(o.least,0,6000));
    u.food=arr(o.food,14).filter(function(x){return Array.isArray(x)&&dayOk(x[0]);}).map(function(x){return [x[0],Math.round(nn(x[1],0,20000)),Math.round(nn(x[2],0,1500)),arr(x[3],25).map(function(y){return str(y,40);}).filter(Boolean)];});
    var ml=o.meals&&cleanPlan(o.meals);if(ml&&ml.meals)u.meals=ml;}
  if(u.see.indexOf("weight")>=0){
    u.body=arr(o.body,60).filter(function(x){return Array.isArray(x)&&dayOk(x[0])&&nn(x[1],0,500)>20;}).map(function(x){return [x[0],nn(x[1],20,500)];});u.goalW=nn(o.goalW,0,500);}
  return u;}

/* ---- their week, as whoever helps them reads it ---------------------------------------------- */
function daysApart(a,b){return Math.round((Date.parse(b)-Date.parse(a))/864e5);}
function weekOf(u,now){
  now=now||today();
  var o={old:daysApart(u.day,now),flags:[]},f=function(k,sev,v){o.flags.push({k:k,sev:sev,v:v||{}});},last=function(x){var n=daysApart(x,u.day);return n>=0&&n<7;};
  if(u.sess){
    o.done=u.sess.filter(function(s){return last(s.d);}).length;o.plan=u.week;
    var ls=u.sess.map(function(s){return s.d;}).sort().pop();o.lastSess=ls||"";
    if(u.week&&!u.sess.length)f("none",2);else if(ls&&daysApart(ls,u.day)>=7)f("gap",2,{n:daysApart(ls,u.day)});else if(u.week&&u.week-o.done>=2)f("missed",1,{n:u.week-o.done});}
  if(u.food){
    /* Today is not over: averages are of the days before it. */
    var w=u.food.filter(function(x){var n=daysApart(x[0],u.day);return n>=1&&n<=7;});
    o.logged=u.food.filter(function(x){return last(x[0]);}).length;
    if(w.length){o.kcal=Math.round(w.reduce(function(a,x){return a+x[1];},0)/w.length);o.p=Math.round(w.reduce(function(a,x){return a+x[2];},0)/w.length);}
    if(o.logged<3)f("nolog",1,{n:o.logged});
    else if(w.length>=3&&u.t.kcal){
      if(u.least&&o.kcal<u.least*.8)f("low",3,{n:o.kcal,k:u.least});
      else if(o.kcal>u.t.kcal*1.15)f("over",1,{n:o.kcal-u.t.kcal});else if(o.kcal<u.t.kcal*.8)f("under",1,{n:u.t.kcal-o.kcal});
      if(u.t.p&&o.p<u.t.p*.75)f("protein",1,{n:o.p,k:u.t.p});}}
  if(u.body){
    var b=u.body;o.w=b.length?b[b.length-1][1]:0;
    var bk=b.filter(function(x){var n=daysApart(x[0],u.day);return n>=21&&n<=42;}),fr=b.filter(function(x){return daysApart(x[0],u.day)<=7;}),av=function(l){return l.reduce(function(a,x){return a+x[1];},0)/l.length;};
    if(bk.length&&fr.length){var wk=(daysApart(bk[0][0],fr[fr.length-1][0])+daysApart(bk[bk.length-1][0],fr[0][0]))/14;if(wk>1){o.rate=(av(fr)-av(bk))/wk;if(o.rate<-.01*av(bk))f("fast",3,{w:-o.rate});}}
    if(b.length&&daysApart(b[b.length-1][0],u.day)>21)f("noweigh",1,{n:daysApart(b[b.length-1][0],u.day)});}
  o.flags.sort(function(a,b){return b.sev-a.sev;});
  return o;}

/* ---- what is suggested -------------------------------------------------------------------------
   One change: {f, was, now}. f: kcal, p, water, steps, goal (values), program, meals (plans). */
var FIELDS={kcal:[800,6000],p:[20,350],water:[500,6000],steps:[500,30000]};
function packChanges(list,note,from){return {k:"ch",v:1,at:Date.now(),from:String(from||"").slice(0,40),note:String(note||"").slice(0,400),ch:list.map(function(c){return {f:c.f,was:c.was,now:c.now};})};}
function cleanChanges(o){
  if(!o||o.k!=="ch"||o.v!==1)return null;
  var ch=arr(o.ch,10).map(function(c){
    if(!c)return null;
    if(FIELDS[c.f]){var v=Math.round(+c.now);return v>=FIELDS[c.f][0]&&v<=FIELDS[c.f][1]?{f:c.f,was:Math.round(nn(c.was,0,60000)),now:v}:null;}
    if(c.f==="goal")return GOALS[c.now]?{f:"goal",was:GOALS[c.was]?c.was:"",now:c.now}:null;
    if(c.f==="program"||c.f==="meals"){var pl=cleanPlan(c.now);return pl&&pl[c.f]?{f:c.f,was:str(c.was,80),now:pl}:null;}
    return null;}).filter(Boolean),seen={};
  ch=ch.filter(function(c){if(seen[c.f])return false;seen[c.f]=1;return true;});
  return {at:nn(o.at,0,4e12),from:str(o.from,40),note:str(o.note,400),ch:ch};}
/* What it is on this phone now. */
function nowOf(f){var g=S.goals||{};return f==="goal"?(S.profile||{}).goal:f==="program"?((split()||{}).name||""):f==="meals"?"":num(g[f]);}
/* One suggestion against the person it is for. → {ok, why, args, moved}: why, where it is refused,
   is said in their words (ui/team.js); moved: they have changed it themselves since. */
function judge(c){
  var me=who(),kg=lastWeight()||num((S.profile||{}).weight),o={ok:true},no=function(w,a){o.ok=false;o.why=w;o.args=a||{};};
  if(c.f==="kcal"){var lk=leastKcal();if(!lk)no("noweight");else if(c.now<Math.floor(lk/10)*10)no(whyNoCut(me)?"hold":"least",{k:Math.round(lk/10)*10});}
  else if(c.f==="p"){var sp=setProtein(me);
    if(kidneys(me)&&c.now>(sp||kg*.8)*1.05)no("kidney",{k:sp||Math.round(kg*.8)});
    else if(kg&&c.now>kg*3)no("protein",{k:Math.round(kg*2.4)});}
  else if(c.f==="goal"&&goalOf(c.now).kcal<0&&whyNoCut(me))no("hold",{});
  else if(c.f==="meals"){
    /* What they leave out is often an allergy: a meal with it is not taken in, whoever sent it. */
    var pr=S.prefs||{},pref={diet:pr.diet,avoid:pr.avoid||[]},by={};(FOODDB||[]).forEach(function(f){by[f.id]=f;});
    var bad=[];c.now.meals.forEach(function(m){m.plan.forEach(function(i){var f=by[i.fid]||{id:i.fid||"x",n:i.n};if((!allowed(f,pref)||unsure(f,pref))&&bad.indexOf(i.n)<0)bad.push(i.n);});});
    if(bad.length)no("avoid",{l:bad.slice(0,4)});}
  else if(c.f==="program"){var L=limitsOf(me),n=0;c.now.program.days.forEach(function(d){d.ex.forEach(function(e){if(avoids(e.name,L))n++;});});if(n)o.warn=n;}
  if(c.f!=="program"&&c.f!=="meals"&&c.was&&String(nowOf(c.f))!==String(c.was))o.moved=true;
  if(FIELDS[c.f]&&num(nowOf(c.f))===c.now||c.f==="goal"&&nowOf("goal")===c.now)o.same=true;
  return o;}

export {cleanChanges, cleanUpdate, daysApart, FIELDS, isTeam, judge, newPair, nowOf, packChanges, packUpdate, seal, SEE, unseal, weekOf};
