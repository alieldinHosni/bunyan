/* Bunyan — a trainee's training and food, for who trains them (5.35)
   Owner, 30 Dec, of the page before: "This page looks like AI forms, no really options to do anything useful … doesn't look
   tailored and customized to be useful for a trainer". The Plan tab was a list of settings, and what it opened were the
   app's own pages with a name on them.

   Here a trainer sees the plan with what was done of it, and changes it where it stands: their workouts with a photo and
   when each was last done; a workout with what was lifted last time in every exercise; an exercise with its last times,
   its sets, reps and rest, one to take its place; what they eat against the target; their meals and foods the same way.
   Nothing here touches the trainer's own plan. A change is kept with the person (S.people[].dr: team.js draftOf), so it is
   still there tomorrow, and nothing reaches them until it is sent.

   dr.prog, dr.food: their program and meals as changed here, packed as they are sent (engine/planshare.js). What of the
   team pages is used here comes in through register(): this module knows no page. */
import {t, tl, tm} from "../i18n/dict.js";
import {S, saveDB} from "../state.js";
import {dfmt, esc, fmtN, num, shortd} from "../util.js";
import {isoWeekday, wdName, weekOrder} from "../engine/schedule.js";
import {exName, planName} from "../i18n/exnames.js";
import {exImg, EXDB, exRec, isUnilateral, kindOf, LIB, muscleOf, MUSCLES, thumb} from "../data/exercises.js";
import {avoids, busyAlts} from "../engine/plan.js";
import {allowed, itemOf, similarFoods} from "../engine/mealplan.js";
import {findFoods, foodById, foodName, nutritionFor, sumNutrition} from "../engine/nutrition.js";
import {packPlan} from "../engine/planshare.js";
import {foodPic} from "../data/foodicons.js";
import {daysApart, weekOf} from "../engine/team.js";
import {diffMeals, diffProg} from "../engine/plandiff.js";
import {findEx} from "./exfind.js";
import {dayWords} from "./planfig.js";
import {dayCover} from "./views/train.js";
import {mealPics} from "./views/food.js";
import {glyph} from "./glyphs.js";
import {fi, goBtn} from "./plate.js";
import {hb} from "./haptic.js";
import {tidyGroups} from "./handlers/common.js";
import {patch} from "./patch.js";
import {SHEETS, toast, V} from "./view.js";
import {render} from "./render.js";
import {closeSheet, openSheet} from "./actions.js";
import {key} from "./handlers/registry.js";

var A=null;   /* the team page's own: byId, draftOf, changesOf, top, setsOf, wt, ago, mine */
function fill(s,o){Object.keys(o||{}).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
function n(x){return '<span class="num">'+esc(x)+'</span>';}
function copy(x){return JSON.parse(JSON.stringify(x));}
function person(){return A.byId(S.people||[],(V.team||{}).id);}
function may(x){return !!x.up.may&&!x.gone;}
function packed(o){return Object.assign({k:"bunyan-plan",v:1},o);}

/* ---- the plan as it will be: theirs, with what was changed here --------------------------------- */
function progOf(x){
  var d=may(x)?A.draftOf(x):{};if(d.prog)return d.prog;
  var p=d.program&&(S.programs||[]).filter(function(y){return y.id===d.program;})[0];
  return p?packPlan({program:p,own:S.myEx||[]}):x.up.prog||null;}
function mealsOf(x){
  var d=may(x)?A.draftOf(x):{};if(d.food)return d.food.meals;
  return d.meals?packPlan({slots:A.mine()}).meals||[]:(x.up.meals||{}).meals||[];}
function same(a,b){return JSON.stringify(a)===JSON.stringify(b);}
/* fn changes the program; put back as it was, nothing is left to send. */
function editProg(x,fn){
  if(!x||!may(x))return;
  var d=A.draftOf(x),p=packed(copy(progOf(x)||{program:{name:t("New program"),schedule:"week",days:[]}}));
  fn(p.program,p);d.program="";p.program.days.forEach(function(y){tidyGroups(y.ex);});d.prog=p;
  if(x.up.prog&&same(p.program,x.up.prog.program))delete d.prog;
  settle(x,d);saveDB();}
function editMeals(x,fn){
  if(!x||!may(x))return;
  var d=A.draftOf(x),m=copy(mealsOf(x));fn(m);
  d.meals=false;d.food=packed({meals:m.filter(function(s){return s.plan.length||s.week;})});
  if(x.up.meals&&same(d.food.meals,x.up.meals.meals))delete d.food;
  settle(x,d);saveDB();}

/* The workout that is open, by its name as well as its place: an update of theirs may put another there meanwhile. → its
   place, or -1 when it is gone. */
function dayIs(x,i){var p=progOf(x),d=p&&p.program.days[i];return {wo:i,wn:d?d.name:"",ml:null};}
function dayIx(x){
  var p=progOf(x),i=V.team.wo,l=p?p.program.days:[];if(i==null)return -1;
  if(l[i]&&l[i].name===V.team.wn)return i;
  var j=l.findIndex(function(d){return d.name===V.team.wn;});V.team.wo=j<0?null:j;return j;}
/* The same for one line of a list, for the sheet over it. */
function rowIx(l,nm){
  var i=V.sd.i;if(l[i]&&nm(l[i])===V.sd.nm)return i;
  i=l.findIndex(function(y){return nm(y)===V.sd.nm;});if(i>=0)V.sd.i=i;return i;}
function byName(e){return e.name;}
function byN(it){return it.n;}

/* ---- theirs changed since it was edited here ----------------------------------------------------- */
function mark(o){var j=JSON.stringify(o||0),h=5381;for(var i=0;i<j.length;i++)h=(h*33^j.charCodeAt(i))>>>0;return j.length+"."+h.toString(36);}
function theirs(x,f){var u=x.up;return f==="prog"?u.prog&&u.prog.program:u.meals&&u.meals.meals;}
/* From the draft (team.js draftOf), when an update of theirs has come: what is theirs by now is let go of, and what they
   changed themselves meanwhile is said before anything of here goes over it. */
function settle(x,d){
  ["prog","food"].forEach(function(f){
    if(!d[f]){delete d[f+"B"];return;}
    var now=theirs(x,f);
    if(same(f==="prog"?d.prog.program:d.food.meals,now)){delete d[f];delete d[f+"B"];}
    else if(!d[f+"B"])d[f+"B"]=mark(now);});}
function clashOf(x,f){var d=may(x)&&x.dr;return !!(d&&d[f]&&d[f+"B"]&&d[f+"B"]!==mark(theirs(x,f)));}
function clashCard(x,f){
  if(!clashOf(x,f))return "";
  return '<section class="tm-k tp-cl" data-k="tpcl:'+f+'"><p class="tm-kt"><b>'+esc(fill(t(f==="prog"?"{x} changed the program after you edited it.":"{x} changed the meals after you edited them."),{x:x.name||t("They")}))+'</b></p><p class="tm-n">'+esc(t("Yours would replace it."))+'</p><div class="tm-two"><button class="btn g" data-tpclash="'+f+'|mine">'+esc(t("Keep mine"))+'</button><button class="btn" data-tpclash="'+f+'|theirs">'+esc(t("Use theirs"))+'</button></div></section>';}

/* ---- what they did ------------------------------------------------------------------------------ */
/* An exercise's last times, newest first: [{d, l: [[kg, reps]…]}]. */
function timesOf(u,name){
  var out=[];(u.sess||[]).slice().sort(function(a,b){return a.d<b.d?1:-1;}).forEach(function(s){
    s.e.forEach(function(e){if(e[0]===name&&e[1].length)out.push({d:s.d,l:e[1]});});});
  return out;}
function topOf(l){return l.reduce(function(m,y){return Math.max(m,y[0]);},0);}
/* The heaviest set against the time before: up, down or level; only for what has a weight. */
function trend(h){
  if(h.length<2)return "";var a=topOf(h[0].l),b=topOf(h[1].l);if(!a||!b)return "";
  var d=Math.round((a-b)*100)/100;
  return d>0?'<em class="up"><bdi>+'+A.wt(d)+'</bdi></em>':d<0?'<em class="dn"><bdi>−'+A.wt(-d)+'</bdi></em>':"";}
function lastDone(u,d){return (u.sess||[]).filter(function(s){return s.n===d.name;}).map(function(s){return s.d;}).sort().pop()||"";}
function hurtOf(u,name){return (u.ache||[]).filter(function(a){return a[1]===name;}).pop()||null;}
function dose(e){var k=kindOf(e.name),r=e.lo+(e.hi!==e.lo?"–"+e.hi:"");return '<bdi class="num" dir="ltr">'+e.sets+" × "+r+(k==="timed"?" s":"")+'</bdi>';}
function sheetCard(inner){return '<section class="tm-k tp-c">'+inner+'</section>';}

/* ---- training ------------------------------------------------------------------------------------- */
/* Days get a name of their own here, for their photos (gearart.js dayPicsOf). */
function named(p){return Object.assign({},p,{id:"tp",days:p.days.map(function(d,i){return Object.assign({id:"tp"+i},d);})});}
function dots(p,u){
  var on={},did={};p.days.forEach(function(d){if(d.ex.length)(d.wd||[]).forEach(function(w){on[w]=1;});});
  /* The same seven days the count above is of (engine/team.js weekOf). */
  var t0=(u.sess||[]).some(function(s){return s.d===u.day;})?0:1;(u.sess||[]).forEach(function(s){var a=daysApart(s.d,u.day);if(a>=t0&&a<t0+7)did[isoWeekday(s.d)]=1;});
  return '<span class="tp-w" aria-hidden="true">'+weekOrder().map(function(w){return '<i class="'+(did[w]?"did":on[w]?"on":"")+'">'+(did[w]?fi("check"):esc(dfmt(new Date(2024,0,w),{weekday:"narrow"})))+'</i>';}).join("")+'</span>';}
function vTraining(x){
  var u=x.up,pk=progOf(x),ed=may(x);
  if(!u.sess)return '<p class="tm-n tp-0">'+esc(t("They do not share their workouts."))+'</p>';
  if(!pk)return '<div class="tp-0"><h2>'+esc(t("No program yet"))+'</h2>'+(ed?goBtn('data-tmed="'+esc(x.id)+'|program"',esc(t("Choose a program")),"right")+'<button class="btn g tm-b" data-tmopen="'+esc(x.id)+'">'+esc(t("Build one"))+'</button>':'')+'</div>';
  var p=named(pk.program),w=weekOf(u);
  var h=clashCard(x,"prog")+'<section class="tm-k tp-h"><h2>'+esc(planName(p.name))+'</h2><p>'+esc(fill(t(w.plan?"{a} of {b} workouts in the last seven days":"{a} workouts in the last seven days"),{a:w.done||0,b:w.plan||0}))+'</p>'+(p.schedule==="week"?dots(p,u):'')
    +(ed?'<button class="tlink" data-tmed="'+esc(x.id)+'|program">'+esc(t("Change program"))+'</button>':'')+'</section>';
  h+='<div class="tp-ds" data-k="tpds">'+p.days.map(function(d,i){
    if(!d.ex.length&&!ed)return "";
    var l=lastDone(u,d),wd=p.schedule==="week"&&d.wd&&d.wd.length?d.wd.map(function(q){return wdName(q);}).join(" · "):"";
    return '<button class="tp-d" data-k="tpd:'+i+'" data-tpday="'+i+'">'+dayCover(p,d,"")+'<span class="tp-t">'+(wd?'<small>'+esc(wd)+'</small>':'')+'<b>'+esc(planName(d.name))+'</b><small>'+esc(d.ex.length?dayWords(d,3):t("Empty"))+'</small>'
      +'<small class="'+(l?"ok":"")+'">'+esc(l?fill(t("Last done {d}"),{d:A.ago(l)}):d.ex.length?t("Not done yet"):"")+'</small></span><span class="ico ico-chev" aria-hidden="true"></span></button>';}).join("")
    +(ed?'<button class="tp-add" data-tpnew="1">'+fi("plus")+'<span>'+esc(t("Add a workout"))+'</span></button>':'')+'</div>';
  if(u.steps)h+='<h2 class="fs-ih">'+esc(t("Every day"))+'</h2>'+sheetCard(line(x,"steps",t("Steps"),walked(u)));
  return h;}
function walked(u){var l=(u.walk||[]).filter(function(y){return y[1]>0;});if(!l.length)return "";
  return fill(t("They walk about {n}"),{n:fmtN(Math.round(l.reduce(function(s,y){return s+y[1];},0)/l.length/100)*100)});}
/* A figure of theirs with less and more beside it. */
function line(x,f,label,sub){
  var u=x.up,base=f==="steps"?u.steps:u.t[f],v=may(x)?A.draftOf(x)[f]:base,unit=f==="kcal"?t("kcal"):f==="p"?t("g"):f==="water"?t("ml"):"",
      b=function(s,k){return hb('<button class="tp-b" data-tmstep="'+f+"|"+s+'" aria-label="'+esc(t(s<0?"Less":"More")+": "+label)+'">'+fi(k)+'</button>');};
  return '<div class="tp-l" data-k="tl:'+f+'"><span><b>'+esc(label)+'</b><small>'+esc(sub||"")+'</small></span>'
    +(may(x)?b(-1,"minus"):'')+'<span class="tp-v"><b class="num'+(v!==base?" ch":"")+'" id="tm_v_'+f+'">'+fmtN(v)+'</b>'+(unit?'<small>'+esc(unit)+'</small>':'')+'</span>'+(may(x)?b(1,"plus"):'')+'</div>';}

/* One workout: every exercise with what it asks and what was lifted. */
function vWorkout(x){
  var u=x.up,pk=progOf(x),i=dayIx(x),d=pk&&pk.program.days[i];if(!d){V.team.wo=null;return "";}
  var p=pk.program,ed=may(x),l=lastDone(u,d),was=(x.up.prog&&x.up.prog.program.days[i]||{ex:[]}).ex;
  var h='<div class="fs tm" data-k="tpw">'+A.top(planName(d.name),(x.name||"")+(l?" · "+fill(t("Last done {d}"),{d:A.ago(l)}):""),ed?'<button class="icobtn fs-dots" data-sheet="tpdaym" aria-label="'+esc(t("More"))+'">'+fi("dots")+'</button>':'');
  if(ed&&p.schedule==="week")h+='<div class="tp-wd" role="group" aria-label="'+esc(t("On which days"))+'">'+weekOrder().map(function(w){var on=(d.wd||[]).indexOf(w)>=0;
    return '<button data-tpwd="'+w+'" aria-pressed="'+on+'" class="'+(on?"on":"")+'" aria-label="'+esc(wdName(w,true))+'">'+esc(dfmt(new Date(2024,0,w),{weekday:"narrow"}))+'</button>';}).join("")+'</div>';
  h+='<div class="tp-es">'+d.ex.map(function(e,j){
    var H=timesOf(u,e.name),hz=hurtOf(u,e.name),w0=was.filter(function(q){return q.name===e.name;})[0],ch=!w0||!same(w0,e);
    return '<'+(ed?'button data-tpex="'+j+'"':'div')+' class="tp-e'+(ch?" ch":"")+'" data-k="tpe:'+j+":"+esc(e.name)+'">'+thumb(e.name,64,true)+'<span class="tp-t"><b>'+esc(exName(e.name))+'</b><small class="q">'+dose(e)+(e.rest?' · '+n(e.rest)+' '+esc(t("s rest")):'')+'</small>'
      +'<small>'+(H.length?esc(t("Last:"))+' '+A.setsOf(H[0].l)+' '+trend(H):esc(t("Not done yet")))+'</small>'+(hz?'<small class="bad">'+esc(fill(t("It hurt {d}"),{d:A.ago(hz[0])}))+'</small>':'')+'</span>'+(ed?'<span class="ico ico-chev" aria-hidden="true"></span>':'')+'</'+(ed?'button':'div')+'>';}).join("")+'</div>'
    +(d.ex.length?'':'<p class="tm-n tp-0">'+esc(t("Nothing in it yet."))+'</p>')
    +(ed?'<button class="tp-add" data-tpadd="1">'+fi("plus")+'<span>'+esc(t("Add an exercise"))+'</span></button>':'');
  return h+bar(x)+'</div>';}

/* ---- food ------------------------------------------------------------------------------------------ */
function vEating(x){
  var u=x.up,ed=may(x);if(!u.food||!u.t)return '<p class="tm-n tp-0">'+esc(t("They do not share their food."))+'</p>';
  var l=u.food.filter(function(y){return daysApart(y[0],u.day)<=7&&(y[0]!==u.day||u.food.length===1);}),av=function(k){return l.length?Math.round(l.reduce(function(s,y){return s+y[k];},0)/l.length):0;},kc=av(1),pr=av(2),C=2*Math.PI*52,pc=Math.min(1,u.t.kcal?kc/u.t.kcal:0),over=kc>u.t.kcal*1.1;
  var h=clashCard(x,"food")+'<section class="tm-k tp-f"><div class="tp-r"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/>'+(pc>.01?'<circle class="v'+(over?' ov':'')+'" cx="60" cy="60" r="52" stroke-dasharray="'+(C*pc).toFixed(1)+' '+C.toFixed(1)+'"/>':'')+'</svg><span><b class="num">'+(l.length?fmtN(kc):"–")+'</b><small>'+esc(t("kcal a day"))+'</small></span></div>'
    +'<ul>'+[[t("Target"),n(fmtN(u.t.kcal))+" "+esc(t("kcal"))],[t("Protein"),n(l.length?fmtN(pr):"–")+'<i>/'+n(u.t.p)+'</i> '+esc(t("g"))],[t("Days logged"),n(l.length)+'<i>/'+n(7)+'</i>']].map(function(r){return '<li><span>'+esc(r[0])+'</span><b dir="auto">'+r[1]+'</b></li>';}).join("")+'</ul></section>'
    +'<h2 class="fs-ih">'+esc(t("Daily targets"))+'</h2>'+sheetCard(line(x,"kcal",t("Calories"))+line(x,"p",t("Protein"))+(u.t.water?line(x,"water",t("Water")):'')+(ed&&A.draftOf(x).more||[]).map(function(c){return '<div class="tp-l" data-k="tl:'+c.f+'"><span><b>'+esc(t(c.f==="c"?"Carbs":"Fat"))+'</b></span><span class="tp-v"><b class="num ch">'+fmtN(c.now)+'</b><small>'+esc(t("g"))+'</small></span></div>';}).join("")
    +(u.goal&&ed?'<button class="tp-l" data-tmed="'+esc(x.id)+'|goal"><span><b>'+esc(t("Goal"))+'</b></span><span class="tp-g">'+A.goal(A.draftOf(x).goal||u.goal)+'</span><span class="ico ico-chev" aria-hidden="true"></span></button>':''));
  var M=mealsOf(x);
  h+='<h2 class="fs-ih">'+esc(t("Meals"))+'</h2>';
  if(M.some(function(m){return m.week;}))h+=sheetCard('<p class="tm-kt">'+esc(t("Different meals each day."))+'</p>'+(ed?'<button class="btn g tm-b" data-tmopen="'+esc(x.id)+'">'+esc(t("Open the week"))+'</button>':''));
  else if(M.length)h+='<div class="tp-ds">'+M.map(function(m,i){var s=sumNutrition(m.plan);
    return '<'+(ed?'button data-tpmeal="'+i+'"':'div')+' class="tp-m" data-k="tpm:'+esc(m.id)+'"><span class="tp-t"><b>'+esc(m.name||t(m.id))+'</b>'+mealPics(m.plan)+'</span><span class="tp-k">'+n(fmtN(Math.round(s.kcal)))+'<small>'+esc(t("kcal"))+'</small></span>'+(ed?'<span class="ico ico-chev" aria-hidden="true"></span>':'')+'</'+(ed?'button':'div')+'>';}).join("")+total(M,x)+'</div>';
  else h+='<p class="tm-n">'+esc(t("No meal plan yet."))+'</p>'+(ed?'<button class="btn g tm-b" data-tmopen="'+esc(x.id)+'">'+esc(t("Make a meal plan"))+'</button>'+(A.mine().some(function(s){return (s.plan||[]).length;})?'<button class="btn g tm-b" data-tmpick="meals|1">'+esc(t("Send my meal plan"))+'</button>':''):'');
  return h;}
function total(M,x){
  var s=M.reduce(function(a,m){var q=sumNutrition(m.plan);return {kcal:a.kcal+q.kcal,p:a.p+q.p};},{kcal:0,p:0}),d=may(x)?A.draftOf(x):x.up.t,off=Math.round(s.kcal)-d.kcal;
  return '<p class="tp-sum">'+esc(t("All of it"))+' <b>'+n(fmtN(Math.round(s.kcal)))+' '+esc(t("kcal"))+' · '+n(Math.round(s.p))+' '+esc(t("g protein"))+'</b>'+(Math.abs(off)>100?'<small>'+esc(fill(t(off<0?"{n} kcal under the target":"{n} kcal over the target"),{n:fmtN(Math.abs(off))}))+'</small>':'')+'</p>';}
function vMealEd(x){
  var M=mealsOf(x),i=V.team.ml,m=M[i];if(!m){V.team.ml=null;return "";}
  var s=sumNutrition(m.plan),ed=may(x);
  return '<div class="fs tm" data-k="tpml">'+A.top(m.name||t(m.id),x.name||"")
    +'<section class="tm-k tt-f">'+[[n(fmtN(Math.round(s.kcal))),t("kcal")],[n(Math.round(s.p))+" "+esc(t("g")),t("Protein")],[n(Math.round(s.c))+" "+esc(t("g")),t("Carbs")],[n(Math.round(s.f))+" "+esc(t("g")),t("Fat")]].map(function(y){return '<div><b>'+y[0]+'</b><small>'+esc(y[1])+'</small></div>';}).join("")+'</section>'
    +'<div class="tp-es">'+m.plan.map(function(it,j){return '<'+(ed?'button data-tpfood="'+j+'"':'div')+' class="tp-e" data-k="tpf:'+j+":"+esc(it.n)+'">'+foodPic(it.fid&&foodById(it.fid)||{id:it.fid,n:it.n})+'<span class="tp-t"><b>'+esc(foodName(it))+'</b><small>'+esc(tl(it.label||(it.grams+" g")))+'</small></span><span class="tp-k">'+n(fmtN(it.kcal))+'</span>'+(ed?'<span class="ico ico-chev" aria-hidden="true"></span>':'')+'</'+(ed?'button':'div')+'>';}).join("")+'</div>'
    +(ed?'<button class="tp-add" data-tpfadd="1">'+fi("plus")+'<span>'+esc(t("Add a food"))+'</span></button>':'')+bar(x)+'</div>';}

/* What is different, in words, a line each (engine/plandiff.js). food: meals and foods, else workouts and exercises. */
function sayDiff(l,food){
  var nm=function(x){return esc(food?foodName({n:x}):exName(x));},ar=S.prefs.lang==="ar"?" ← ":" → ",of=function(d){return d?'<small>'+esc(food?t(d):planName(d))+'</small>':"";},ds=function(a){return '<bdi class="num" dir="ltr">'+a[0]+" × "+a[1]+(a[2]!==a[1]?"–"+a[2]:"")+'</bdi>';},g=function(v){return n(fmtN(v))+" "+esc(t("g"));};
  return l.map(function(y){
    var s=y.k==="swap"?nm(y.a)+ar+'<b>'+nm(y.b)+'</b>'+(y.da?' · '+ds(y.db):''):y.k==="add"?esc(t("Added:"))+' <b>'+nm(y.n)+'</b>':y.k==="rm"?esc(t("Removed:"))+' '+nm(y.n):y.k==="dose"?nm(y.n)+': '+ds(y.a)+ar+'<b>'+ds(y.b)+'</b>'
      :y.k==="rest"?nm(y.n)+': '+esc(t("Rest").toLowerCase())+' '+n(y.a)+ar+'<b>'+n(y.b)+' '+esc(t("s"))+'</b>':y.k==="amt"?nm(y.n)+': '+g(y.a)+ar+'<b>'+g(y.b)+'</b>'
      :y.k==="day+"?esc(t("Added:"))+' <b>'+esc(food?t(y.n):planName(y.n))+'</b>':y.k==="day-"?esc(t("Removed:"))+' '+esc(food?t(y.n):planName(y.n)):y.k==="ord"?'<b>'+esc(t("In a new order"))+'</b>':y.k==="wd"?'<b>'+esc((y.b||[]).map(function(w){return wdName(w,true);}).join(S.prefs.lang==="ar"?"، ":", ")||t("No day of its own"))+'</b>':esc(planName(y.a))+ar+'<b>'+esc(planName(y.b))+'</b>';
    return s+of(y.d);});}
/* Of what is not sent yet: → [line], for the program and the meals when they are theirs with things changed in them. */
function diffOf(x,f){
  var u=x.up;
  if(f==="program"){var p=progOf(x);return u.prog&&p&&p.program.name===u.prog.program.name?sayDiff(diffProg(u.prog.program,p.program)):[];}
  return f==="meals"&&u.meals?sayDiff(diffMeals(u.meals.meals,mealsOf(x)),1):[];}
function countOf(x){return A.changesOf(x).reduce(function(s,c){return s+(diffOf(x,c.f).length||1);},0);}
/* What is changed and not sent, always at the foot: how many, and the way to send them. */
function barIn(x){var c=may(x)?countOf(x):0;return c?goBtn('data-tmout="'+esc(x.id)+'"',esc(fill(t(c===1?"Send 1 change":"Send {n} changes"),{n:c})),"up"):"";}
function bar(x){var b=barIn(x);return '<div class="tp-bar'+(b?" on":"")+'" id="tp_bar" data-k="tpbar">'+b+'</div>';}
/* After a tap that changes one number: the number and the bar, and nothing else is drawn. */
function syncBar(x){var e=document.getElementById("tp_bar");if(!e)return;var b=barIn(x);e.innerHTML=b;e.classList.toggle("on",!!b);}

/* ---- the sheets ------------------------------------------------------------------------------------- */
function exNow(){var x=person(),pk=x&&may(x)&&progOf(x),d=pk&&pk.program.days[dayIx(x)],i=d&&V.sd?rowIx(d.ex,byName):-1;return i>=0?{x:x,d:d,e:d.ex[i],i:i}:null;}
function step(k,label,v,unit){
  var b=function(s,g){return hb('<button class="tp-b" data-tpset="'+k+"|"+s+'" aria-label="'+esc(t(s<0?"Less":"More")+": "+label)+'">'+fi(g)+'</button>');};
  return '<div class="tp-l"><span><b>'+esc(label)+'</b></span>'+b(-1,"minus")+'<span class="tp-v"><b class="num" id="tp_'+k+'">'+v+'</b>'+(unit?'<small>'+esc(unit)+'</small>':'')+'</span>'+b(1,"plus")+'</div>';}
SHEETS.tpex=function(){
  var q=exNow();if(!q)return "";var e=q.e,H=timesOf(q.x.up,e.name).slice(0,3),td=kindOf(e.name)==="timed";
  return '<div class="tp-sh">'+thumb(e.name,72,true)+'<div><h2>'+esc(exName(e.name))+'</h2><p class="tm-n">'+esc(tm(muscleOf(e.name)).trim())+(isUnilateral(e.name)?' · '+esc(t("each side")):'')+'</p></div></div>'
    +(H.length?'<section class="tm-k tp-his">'+H.map(function(y){return '<div class="tm-ln"><span>'+esc(shortd(y.d))+'</span><span>'+A.setsOf(y.l)+'</span></div>';}).join("")+'</section>':'<p class="tm-n">'+esc(t("Not done yet"))+'</p>')
    +'<section class="tm-k tp-c">'+step("sets",t("Sets"),e.sets)+step("lo",t(td?"Seconds, from":"Reps, from"),e.lo)+step("hi",t("to"),e.hi)+step("rest",t("Rest"),e.rest||0,t("s"))+'</section>'
    +'<div class="tp-three"><button class="btn g" data-tpswap="1">'+glyph("swap")+'<span>'+esc(t("Swap"))+'</span></button><button class="btn g" data-tpmove="-1"'+(q.i?'':' disabled')+'>'+esc(t("Move up"))+'</button><button class="btn g danger" data-tprm="1">'+esc(t("Remove"))+'</button></div>';};
/* A search over the library, or what suits best before anything is typed. For a swap: what does the same, fitting what they
   have at hand and what hurts. */
function fits(u,nm){var g=(u.asm||{}).gear,e=(exRec(nm)||{}).e;return g==="bw"?e==="Bodyweight":g==="home"?/^(Bodyweight|Dumbbell|Bands?)$/.test(e||""):true;}
function pickRows(l){return l.map(function(nm){return '<button class="fs-row tp-p" data-tppick="'+esc(nm)+'">'+thumb(nm,52,true)+'<span class="fs-rt"><b>'+esc(exName(nm))+'</b><small>'+esc(tm(muscleOf(nm)).trim())+'</small></span></button>';}).join("");}
function pickList(){
  var x=person(),q=String((V.sd||{}).q||"").trim(),sore=(x.up.sore||[]),pk=progOf(x),d=pk.program.days[dayIx(x)],has={};d.ex.forEach(function(e){has[e.name]=1;});
  var ok=function(nm){return !has[nm]&&!avoids(nm,sore)&&fits(x.up,nm);};
  if(q)return findEx(q,{}).list.map(function(l){return l[0];}).filter(function(nm){return !has[nm];}).slice(0,30);
  if(V.sd.swap)return busyAlts(V.sd.swap,{limits:sore,taken:has,n:18}).map(function(y){return y.name;}).filter(function(nm){return fits(x.up,nm);}).slice(0,6);
  var m=V.sd.m;if(!m)return [];
  return LIB.filter(function(l){return l[1]===m&&ok(l[0])&&exImg(l[0],0);}).sort(function(a,b){return (b[3]?1:0)-(a[3]?1:0)||a[0].length-b[0].length;}).slice(0,30).map(function(l){return l[0];});}
SHEETS.tpadd=function(){
  var s=V.sd||{},x=person();if(!x)return "";
  return '<h2>'+esc(s.swap?fill(t("Instead of {x}"),{x:exName(s.swap)}):t("Add an exercise"))+'</h2><input id="tp_q" class="tp-q" type="search" autocomplete="off" enterkeyhint="search" value="'+esc(s.q||"")+'" placeholder="'+esc(t("Search exercises"))+'" aria-label="'+esc(t("Search exercises"))+'">'
    +(s.swap?'':'<div class="tm-f2" id="tp_ms">'+MUSCLES.filter(function(m){return m!=="Other";}).map(function(m){return '<button class="'+(s.m===m?"on":"")+'" data-tpm="'+esc(m)+'">'+esc(tm(m).trim())+'</button>';}).join("")+'</div>')
    +'<div class="tp-res" id="tp_res">'+pickRows(pickList())+'</div>';};
SHEETS.tpdaym=function(){
  var x=person(),pk=x&&progOf(x),d=pk&&pk.program.days[dayIx(x)];if(!d)return "";
  return '<h2>'+esc(planName(d.name))+'</h2><label class="tm-in"><span>'+esc(t("Name"))+'</span><input id="tp_nm" type="text" maxlength="40" autocomplete="off" value="'+esc(d.name)+'"></label><button class="btn" data-tpname="1">'+esc(t("Save"))+'</button>'+(pk.program.days.length>1?'<button class="tlink d fs-alt" data-tpdayrm="1">'+esc(t("Remove this workout"))+'</button>':'');};
function foodNow(){var x=person(),m=x&&may(x)&&mealsOf(x)[V.team.ml],i=m&&V.sd?rowIx(m.plan,byN):-1;return i>=0?{x:x,m:m,it:m.plan[i],i:i}:null;}
function prefOf(u){var a=u.asm||{};return {diet:a.diet,avoid:(a.avoid||[]).slice()};}
SHEETS.tpfood=function(){
  var q=foodNow();if(!q)return "";var it=q.it;
  var L=similarFoods(it,prefOf(q.x.up),5);
  return '<div class="tp-sh">'+foodPic(it.fid&&foodById(it.fid)||{id:it.fid,n:it.n},"",true)+'<div><h2>'+esc(foodName(it))+'</h2><p class="tm-n" id="tp_fk">'+foodSays(it)+'</p></div></div>'
    +'<section class="tm-k tp-c">'+step("g",t("Amount"),fmtN(Math.round(it.grams||0)),t("g"))+'</section>'
    +(L.length?'<h3 class="fs-ih">'+esc(t("Instead of it, about the same calories"))+'</h3><div class="tp-res">'+L.map(function(y,j){return '<button class="fs-row tp-p" data-tpfswap="'+j+'">'+foodPic(y.food)+'<span class="fs-rt"><b>'+esc(foodName(y.item))+'</b><small>'+esc(tl(y.item.label||""))+' · '+n(Math.round(y.item.p))+' '+esc(t("g protein"))+'</small></span></button>';}).join("")+'</div>':'')
    /* A plan of no meals is no plan: the last food is changed, not taken out. */
    +(q.m.plan.length>1||mealsOf(q.x).length>1?'<button class="tlink d fs-alt" data-tpfrm="1">'+esc(t("Remove"))+'</button>':'');};
function foodSays(it){return n(fmtN(Math.round(it.kcal)))+' '+esc(t("kcal"))+' · '+n(Math.round(it.p))+' '+esc(t("g protein"));}
function foodRows(){
  var q=String((V.sd||{}).q||"").trim(),x=person(),pf=prefOf(x.up);if(!q)return '<p class="tm-n">'+esc(t("Type a food, in English or Arabic."))+'</p>';
  return findFoods(q,24).map(function(r){var f=r.f||r;return '<button class="fs-row tp-p" data-tpfpick="'+esc(f.id)+'">'+foodPic(f)+'<span class="fs-rt"><b>'+esc(foodName(f))+'</b><small'+(allowed(f,pf)?'':' class="bad"')+'>'+(allowed(f,pf)?n(fmtN(Math.round(f.kcal*100/(f.per||100))))+' '+esc(t("kcal in 100 g")):esc(t("They leave this out")))+'</small></span></button>';}).join("");}
SHEETS.tpfadd=function(){
  return '<h2>'+esc(t("Add a food"))+'</h2><input id="tp_fq" class="tp-q" type="search" autocomplete="off" enterkeyhint="search" value="'+esc((V.sd||{}).q||"")+'" placeholder="'+esc(t("Search foods"))+'" aria-label="'+esc(t("Search foods"))+'"><div class="tp-res" id="tp_fres">'+foodRows()+'</div>';};
/* A food at another weight: from the library's figures, else in proportion to what it was. */
function atGrams(it,g){
  var f=it.fid&&foodById(it.fid);
  if(f){return itemOf({f:f,g:g});}
  var k=it.grams?g/it.grams:1,o=copy(it);o.grams=g;o.label=g+" g";["kcal","p","c","f","fib"].forEach(function(y){o[y]=Math.round(num(it[y])*k*10)/10;});o.kcal=Math.round(o.kcal);return o;}

/* ---- the page ---------------------------------------------------------------------------------------- */
/* → the whole page while one workout or meal is open, else "" */
function inside(x){return V.team.wo!=null?vWorkout(x):V.team.ml!=null?vMealEd(x):"";}

var LIM={sets:[1,12,1],lo:[1,600,1],hi:[1,600,1],rest:[0,600,15]},ON=false;
function register(api){
  if(ON)return;ON=true;A=api;
  var here=function(o){V.team=Object.assign({},V.team,o);render();window.scrollTo(0,0);};
  key("tpday",function(D){api.push();here(dayIs(person(),+D.tpday));return;});
  key("tpmeal",function(D){api.push();here({ml:+D.tpmeal,wo:null});return;});
  key("tpnew",function(){var x=person(),i=0;editProg(x,function(p){p.days.push({name:t("Workout")+" "+(p.days.length+1),wd:[],ex:[]});i=p.days.length-1;});api.push();here(dayIs(x,i));return;});
  key("tpex",function(D){var x=person(),d=progOf(x).program.days[dayIx(x)];openSheet("tpex",{i:+D.tpex,nm:(d.ex[+D.tpex]||{}).name});return;});
  key("tpadd",function(){openSheet("tpadd",{});return;});
  key("tpswap",function(){var q=exNow();if(q)openSheet("tpadd",{swap:q.e.name,i:q.i,nm:q.e.name});return;});
  key("tpset",function(D){
    var a=D.tpset.split("|"),k=a[0],s=+a[1];
    if(k==="g"){var f=foodNow();if(!f)return;var g=Math.max(5,Math.round((num(f.it.grams)+s*10)/5)*5),i=f.i,mi=V.team.ml;
      editMeals(f.x,function(M){M[mi].plan[i]=atGrams(M[mi].plan[i],g);});
      f=foodNow();var v=document.getElementById("tp_g"),w=document.getElementById("tp_fk");if(v)v.textContent=fmtN(Math.round(f.it.grams));if(w)w.innerHTML=foodSays(f.it);syncBar(f.x);return;}
    var q=exNow();if(!q)return;var L=LIM[k],td=kindOf(q.e.name)==="timed"&&(k==="lo"||k==="hi")?5:L[2],di=dayIx(person()),ei=q.i;
    editProg(q.x,function(p){var e=p.days[di].ex[ei];e[k]=Math.max(L[0],Math.min(L[1],num(e[k])+s*td));if(k==="lo"&&e.hi<e.lo)e.hi=e.lo;if(k==="hi"&&e.lo>e.hi)e.lo=e.hi;});
    q=exNow();["sets","lo","hi","rest"].forEach(function(y){var o=document.getElementById("tp_"+y);if(o)o.textContent=q.e[y]||0;});syncBar(q.x);return;});
  key("tpmove",function(){var q=exNow();if(!q||!q.i)return;var di=dayIx(person()),i=q.i;editProg(q.x,function(p){var l=p.days[di].ex;l.splice(i-1,0,l.splice(i,1)[0]);});V.sd.i=i-1;render();return;});
  key("tprm",function(){var q=exNow();if(!q)return;var di=dayIx(person()),i=q.i;editProg(q.x,function(p){p.days[di].ex.splice(i,1);});closeSheet();render();return;});
  key("tpm",function(D){V.sd.m=V.sd.m===D.tpm?"":D.tpm;V.sd.q="";render();return;});
  key("tppick",function(D){
    var x=person(),di=dayIx(x),s=V.sd||{},nm=D.tppick,own=(S.myEx||[]).filter(function(m){return m.n===nm;})[0];
    editProg(x,function(p,pk){
      var l=p.days[di].ex,at=s.swap?rowIx(l,byName):-1,td=kindOf(nm)==="timed",o=at>=0?l[at]:l[l.length-1],e={name:nm,sets:o?o.sets:3,lo:o&&kindOf(o.name)==="timed"===td?o.lo:td?30:8,hi:o&&kindOf(o.name)==="timed"===td?o.hi:td?45:12,rest:o&&o.rest||90};
      if(at>=0){if(o.grp)e.grp=o.grp;l[at]=e;}else l.push(e);
      /* One of the trainer's own goes with it, or their phone would not know it. */
      if(own&&!(EXDB&&EXDB[nm])){pk.ex=(pk.ex||[]).filter(function(m){return m.n!==nm;});var r={n:own.n,m:own.m||"Other"};["k","e","x"].forEach(function(k){if(own[k])r[k]=own[k];});pk.ex.push(r);}});
    closeSheet();render();return;});
  key("tpwd",function(D){var w=+D.tpwd,di=dayIx(person());editProg(person(),function(p){var d=p.days[di],l=d.wd||[],i=l.indexOf(w);d.wd=i>=0?l.filter(function(q){return q!==w;}):l.concat(w).sort();});render();return;});
  key("tpname",function(){var v=(document.getElementById("tp_nm")||{}).value,di=dayIx(person());v=String(v||"").trim();if(!v)return;editProg(person(),function(p){p.days[di].name=v.slice(0,40);});V.team.wn=v.slice(0,40);closeSheet();render();return;});
  key("tpdayrm",function(){var di=dayIx(person());editProg(person(),function(p){p.days.splice(di,1);});closeSheet();here({wo:null});return;});
  key("tpfood",function(D){openSheet("tpfood",{i:+D.tpfood,nm:(mealsOf(person())[V.team.ml].plan[+D.tpfood]||{}).n});return;});
  key("tpfadd",function(){openSheet("tpfadd",{});return;});
  key("tpfswap",function(D){var q=foodNow();if(!q)return;var y=similarFoods(q.it,prefOf(q.x.up),5)[+D.tpfswap],mi=V.team.ml,i=q.i;if(!y)return;editMeals(q.x,function(M){M[mi].plan[i]=y.item;});closeSheet();render();return;});
  key("tpfrm",function(){var q=foodNow();if(!q)return;var mi=V.team.ml,i=q.i,last=q.m.plan.length===1;editMeals(q.x,function(M){M[mi].plan.splice(i,1);});closeSheet();if(last)here({ml:null});else render();return;});
  key("tpfpick",function(D){var f=foodById(D.tpfpick),mi=V.team.ml;if(!f)return;var u=(f.s||[]).filter(function(y){return y[1]>0;})[0];editMeals(person(),function(M){M[mi].plan.push(itemOf({f:f,g:u?u[1]:100}));});closeSheet();render();return;});
  key("tpclash",function(D){var a=D.tpclash.split("|"),x=person(),d=x&&x.dr;if(!d)return;if(a[1]==="theirs")delete d[a[0]];delete d[a[0]+"B"];settle(x,d);saveDB();render();return;});
  key("tpundo",function(){if(V.sheet)closeSheet();var x=person(),was=copy(x.dr||{});delete x.dr;V.team.d=null;saveDB();render();toast(t("As it was."),function(){x.dr=was;V.team.d=null;saveDB();render();});return;});
  /* Typing: only the list under the field is drawn again. */
  if(typeof document!=="undefined")document.addEventListener("input",function(ev){var id=ev.target&&ev.target.id;
    if(id!=="tp_q"&&id!=="tp_fq"||!V.sd)return;V.sd.q=ev.target.value;
    var e=document.getElementById(id==="tp_q"?"tp_res":"tp_fres");if(e)patch(e,id==="tp_q"?pickRows(pickList())||'<p class="tm-n">'+esc(t("Nothing found."))+'</p>':foodRows()||'<p class="tm-n">'+esc(t("Nothing found."))+'</p>');});}
export {bar, clashCard, diffOf, inside, register, sayDiff, settle, syncBar, vEating, vTraining};
