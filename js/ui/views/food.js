/* Bunyan — food
   Food tab, in three sections behind one control, as Train is: Today (the day's
   dashboard, node 13:12, and one meal's detail, node 13:118), My Foods (the meals you
   saved and the foods you made, kept and edited here) and Targets (what the day is
   measured against, with the evidence for whether it is working beside it). */
import {coachPart, urgentPart} from "./pcheck.js";
import {drinksOut, offerTo} from "../../engine/conditions.js";
import {shown as shownOf} from "../more.js";
import {featOn, usesTrain} from "../../engine/feat.js";
import {bodyTiles, houseCard, topBell, setupCard} from "./home.js";
import {arcPlate, fi, goBtn, macroLeft, macros, pastOf, plateSvg, redOf, shares, TUMBLER} from "../plate.js";
import {hb} from "../haptic.js";
import {ledNote} from "../ledby.js";
import {ledBy} from "../../engine/role.js";
import {simple} from "../../engine/feat.js";
import {t, tl, tu} from "../../i18n/dict.js";
import {learnedGoal, eatenToday, frequentFoods, energyMissing, macroKcal, macroTargets, tdee, tdeeFormula} from "../../engine/formulas.js";
import {learnedDiffers, learnedNow, maintenanceInUse} from "../../engine/energy.js";
import {headNow, headOn, todayPlan} from "../../engine/head.js";
import {foodById, sumNutrition, foodName, UNIT_STEP} from "../../engine/nutrition.js";
import {foodPhoto, foodPic} from "../../data/foodicons.js";
import {CUR, dayRec, S} from "../../state.js";
import {dfmt, esc, fmtN, num, r1, today} from "../../util.js";
import {curDate, GRIPSVG, mealNow, reorderBtn, seg, V} from "../view.js";
import {wdName, weekOrder} from "../../engine/schedule.js";
import {hasPlan, isWeek, planOf, wdOf, dayMeals, importName, mealName, mealSlots, eatenAt, leftFor, nextMeal, planChanged, planFor, slotOf} from "../../engine/meals.js";
import {dayBar} from "../datebar.js";
import {backArrow} from "../nav.js";
import {art} from "../art.js";
import {bodyNeeds} from "../bodyneeds.js";
import {insteadGroups, similarFoods, stylesOf} from "../../engine/mealplan.js";
import {glyph} from "../glyphs.js";
import {fitCh, afTile} from "./addfood.js";

/* ============================================================ FOOD */
/* Water is stored in millilitres and the goal is the user's, so the number of glasses
   is derived rather than fixed at the frame's eight. A glass is 250 ml until that
   would need more than sixteen of them, at which point the glass grows instead — the
   litres beside the row stay exact either way. */
/* A glass, the water in it at frac of the goal (0–1), a wave on top that drifts. */
function waterGlass(frac){
  var f=Math.max(0,Math.min(1,frac||0)),y=(86-f*78).toFixed(1),w="";
  for(var x=-60;x<120;x+=15)w+="q3.75 -3 7.5 0t7.5 0";
  return '<span class="fwg" aria-hidden="true">'+(f>0?'<svg class="fwg-in" viewBox="0 0 60 92"><g class="fwg-lvl" style="transform:translateY('+y+'px)">'
   +'<path class="fwg-w" d="M-60 0'+w+'V120H-60z"/></g></svg>':'')
   +'<svg viewBox="0 0 60 92"><path class="fwg-rim" d="M8.5 6h43l-5.2 78.4a4 4 0 0 1-4 3.6H17.7a4 4 0 0 1-4-3.6z"/></svg></span>';}
function glassUnit(goal){
  var u=250;
  if(goal/u>16)u=Math.ceil(goal/16/50)*50;
  return u;}

/* The Food page is for the day: log what you eat and see where you are. Planning it
   (the meal plan, the targets, foods of your own, imports) is Coach → Nutrition
   (js/ui/views/coach.js), which draws the pieces exported at the foot. */
function vFood(){
  var dsel=curDate();
  /* Planning, one step in from here (owner, 3 Nov): a meal's plan, a saved meal, an
     import, and the plan page itself. */
  var sub=foodSub();if(sub!=null)return sub;
  if(V.fplan)return vFoodPlan();
  if(V.meal&&V.pitem&&V.pitem.id===V.meal){var one=vPlanned(dsel);if(one)return one;}
  /* A meal since taken off the day, with nothing eaten at it, is no page to come back to. */
  if(V.meal&&dayMeals(dsel).indexOf(V.meal)<0)V.meal=null;
  if(V.meal)return vMeal(dsel,V.meal);
  return vFoodToday(dsel);}
/* ---- Food's plan page ---------------------------------------------------------------
   Where eating is planned: the day's meal plan and the daily targets, two tabs swiped
   between (owner, 3 Nov: "some of the tabs logically don't make sense" — My foods is a
   library you log from, not a plan, so it is a page of its own, reached from the meal
   plan's list and from adding food). Back returns to Food. */
/* One page (owner, 4 Nov, 25 Dec): what the plan comes to, its meals and one button to log
   it. Everything that changes it is behind the three dots (planMenu). */
function vFoodPlan(){
  /* A way to the targets from elsewhere (Profile, an answer) opens the goal to edit. */
  if(V.fplan==="targets"){V.fplan="plan";V.tgedit=true;}
  if(V.fplan==="foods")return vMyFoodsPage();
  return fsTop(t("Meal plan"),{menu:"fplanm",sub:daySub(planKey())})+'<div class="psec fs-pl" data-k="psec-plan">'+vPlan()+'</div>';}
/* The words the three macros are said with. */
/* In Arabic a label under a figure goes without its article (بروتين, not البروتين): as it is said, and shorter. */
function noAl(x){return S.prefs.lang==="ar"?x.replace(/^ال/,""):x;}
function mw(){return {p:esc(noAl(t("Protein"))),c:esc(noAl(t("Carbs"))),f:esc(noAl(t("Fat"))),g:esc(tu("g"))};}
/* A page's top row: back, its name in the middle, and what else it can do behind the dots. */
function fsTop(title,o){
  o=o||{};
  return '<div class="dhead fs-top">'+backArrow()+'<div class="fs-top-t"><h1 class="dhead-t">'+esc(title)+'</h1>'+(o.sub?'<small>'+esc(o.sub)+'</small>':'')+'</div>'
   +(o.menu?'<button class="icobtn fs-dots" data-sheet="'+o.menu+'" aria-label="'+esc(t("More"))+'">'+fi("dots")+'</button>':'<i></i>')+'</div>';}
/* A meal as its own food on a plate (4.66): the photograph of what most of it is, by calories; its
   three macros where nothing in it has one. */
function mealPic(items){
  var top=items.map(function(it){return {ph:foodPhoto(foodOfItem(it)),k:+it.kcal||0};}).filter(function(x){return x.ph;}).sort(function(a,b){return b.k-a.k;})[0];
  return top?'<span class="fs-mph"><img src="'+top.ph+'" alt="" decoding="sync"></span>':plateSvg(sumNutrition(items)).svg;}
/* A food's name as said at the table: "Egg Whites", not "Egg Whites, Cooked". The amount's own page has it whole. */
function dishName(it){return foodName(it).replace(/, Cooked\b/,"").replace(/ \([^)]*\)/,"").replace(/^(\S+ \S.*?) (خالي الدسم|\S+٪ دسم)$/,"$1");}
/* A meal as the photographs of its foods, side by side (4.87, owner: "let the design speak by itself"): the
   largest first, which is the one that opens into the meal's plate. */
function mealPics(pl){
  var l=pl.map(function(it){return {ph:foodPhoto(foodOfItem(it)),k:+it.kcal||0};}).filter(function(x){return x.ph;}).sort(function(a,b){return b.k-a.k;}),ex=pl.length-Math.min(5,l.length);
  if(!l.length)return '<span class="fs-pics" aria-hidden="true"><span class="fs-mp">'+mealPic(pl)+'</span></span>';
  return '<span class="fs-pics" aria-hidden="true">'+l.slice(0,5).map(function(x,i){var im='<img src="'+x.ph+'" alt="" decoding="sync">';return i?im:'<span class="fs-mp"><span class="fs-mph">'+im+'</span></span>';}).join("")+(ex>0?'<em class="num">+'+ex+'</em>':'')+'</span>';}
/* The circle (5.23): one number on it at a time, with a word under it, and what goes with it. A tap or a swipe goes on
   to the next of four, the dots say which; an arc is its own macro. The day's, a meal's and a planned meal's are this.
   m: {n, s: the number, as counted and as written, w: its word, x: the line under, red}. says(k): a macro in words. */
function ring(m,o){
  var pk=o.pick;
  return '<div class="dp-p'+(pk?' pick':'')+'" data-k="dayplate" data-ate="'+esc((o.ate||[]).join("|"))+'"><div class="fs-plate" data-k="plate">'+arcPlate(o.a,o)+'</div>'
   +["p","c","f"].filter(function(k){return !o.has||o.has[k]>0;}).map(function(k){return '<button class="dp-h '+k+'" data-mpick="'+k+'" aria-pressed="'+(pk===k)+'" aria-label="'+esc(o.says(k)+". "+t("Show it on the plate"))+'"></button>';}).join("")
   +'<button class="dp-m" data-swipe="plate" data-mpick="next" aria-label="'+esc((pk?o.says(pk):o.all)+". "+t("Tap for the next number"))+'"><span class="fs-left'+(m.red?' over':'')+'"><b class="num" data-k="kcal" data-count-to="'+m.n+'" data-now="'+m.s+'">'+m.s+'</b><small>'+m.w+'</small>'
   +(m.x?'<em'+(m.xred?' class="past"':'')+'>'+m.x+'</em>':'')
   +'<i class="dp-d" aria-hidden="true">'+["",'p','c','f'].map(function(k){return '<u'+(k===(pk||"")?' class="on"':'')+'></u>';}).join("")+'</i></span></button></div>';}
function photosOf(l){return l.map(function(it){return foodPhoto(foodOfItem(it));}).filter(Boolean);}
/* One rule for every circle (owner, 29 Dec: "easy to understand … have a clear rule"): the big number is what is left,
   and goes down when something is eaten; the small line is what has been eaten; red is for what was really eaten
   past the plan, never for food not eaten yet. So a food added beside the plan ("it glitches when I see the planned but
   not eating it and add another food") leaves the big number alone and is counted under it. All of a meal eaten, or
   no plan: what was eaten. v: eaten; rest: still to eat; pt: the plan, or null; plan: the plan's own page; gone: a
   day gone by, when nothing is left to eat any more. */
var MACW={p:["g protein left","g protein eaten","g protein"],c:["g carbs left","g carbs eaten","g carbs"],f:["g fat left","g fat eaten","g fat"]};
function mealRing(v,rest,pt,items,plan,gone){
  var pk=V.fpick||null,key=pk||"kcal",some=rest.kcal>0,i=plan||some&&gone?2:some?0:1,num1=Math.round((plan?v:some?rest:v)[key]||0),ate=Math.round(v[key]||0),
    over=pt&&pt.kcal&&!plan?Math.round(v.kcal-pt.kcal):0,past=over>0&&pastOf(v.kcal/pt.kcal)>0,
    say=function(k,j){return t(k?MACW[k][j]:["kcal left","kcal eaten","kcal"][j]);},all={p:v.p+rest.p,c:v.c+rest.c,f:v.f+rest.f},
    says=function(k){var q=plan?v:some?rest:v;return Math.round(q[k]||0)+" "+say(k,i)+(some&&v[k]>=.5?", "+t("{n} eaten").replace("{n}",Math.round(v[k])):"");};
  return '<div class="fs-mt">'+ring({n:num1,s:fmtN(num1),w:esc(say(pk,i)),x:plan?"":past&&!pk?nums(t("{n} over plan").replace("{n}",fmtN(over))):some&&ate>0?nums(t("{n} eaten").replace("{n}",fmtN(ate))):some&&gone?esc(t("Planned")):"",xred:past&&!pk},
    {pick:pk,a:plan?{}:shares(v,all),k:plan?null:v.kcal+rest.kcal>0?v.kcal/(v.kcal+rest.kcal)*100:0,red:past?redOf(v.kcal/pt.kcal):0,ate:plan?[]:photosOf(items),says:says,
     all:fmtN(Math.round((plan||!some?v:rest).kcal))+" "+say(null,i)+(past?", "+t("{n} over plan").replace("{n}",fmtN(over)):"")+(some&&v.kcal>0?", "+t("{n} eaten").replace("{n}",fmtN(Math.round(v.kcal))):"")})+'</div>';}
/* What a meal being built comes to: its calories, then its macros. */
function sumHead(tot){return '<div class="fs-kcal"><b class="num">'+fmtN(tot.kcal)+'</b><small>'+esc(t("kcal"))+'</small></div>'+macros({p:r1(tot.p),c:r1(tot.c),f:r1(tot.f)},null,mw());}
/* A plan's day in numbers (4.87, owner, of "1,986/1,970 kcal" over "139/140 g": "too much font and words in a very
   small space"): one ring, whole when the day meets the goal, in the shares of its protein, carbs and fat, the
   calories in it; the three beside it, a line each. The goal itself is a tap on the ring. */
function daySum(tot,g,edit){
  var e=[["p",4],["c",4],["f",9]].map(function(x){return Math.max(0,num(tot[x[0]]))*x[1];}),all=e[0]+e[1]+e[2]||1,full=num(g.kcal)>0?Math.min(1,num(tot.kcal)/num(g.kcal)):1,at=0,w=mw();
  if(full>0.97)full=1;
  var arcs=["p","c","f"].map(function(k,i){var n=e[i]/all*full*100,o='<circle class="'+k+'" cx="60" cy="60" r="53" pathLength="100" stroke-dasharray="'+Math.max(0,n-1.4).toFixed(2)+' 100" stroke-dashoffset="'+(-at).toFixed(2)+'"/>';at+=n;return o;}).join("");
  var ring='<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="53"/>'+arcs+'</svg><span class="fs-ring-t"><b class="num">'+fmtN(Math.round(tot.kcal))+'</b><small>'+esc(t("kcal"))+(edit?'<span class="ico ico-edit" aria-hidden="true"></span>':'')+'</small></span>';
  return '<div class="fs-sum">'+(edit?'<button class="fs-ring" data-tgedit="1" aria-label="'+esc(fmtN(Math.round(tot.kcal))+tu(" kcal")+". "+t("Edit my daily goal")+", "+fmtN(num(g.kcal))+tu(" kcal"))+'">'+ring+'</button>':'<div class="fs-ring">'+ring+'</div>')
   +'<ul class="fs-ring-l">'+["p","c","f"].map(function(k){return '<li class="'+k+'"><i aria-hidden="true"></i><span>'+w[k]+'</span><b class="num">'+Math.round(tot[k])+'</b><small>'+esc(t("g"))+'</small></li>';}).join("")+'</ul></div>';}
/* The top row of a meal of their own: its name, which a tap changes. */
function nameTop(attr,name,sub){
  return '<div class="dhead fs-top">'+backArrow()+'<div class="fs-top-t"><button class="dname" '+attr+' aria-label="'+esc(t("Rename meal")+": "+name)+'">'
   +'<h1 class="dhead-t">'+esc(name)+'</h1><span class="ico ico-edit" aria-hidden="true"></span></button><small>'+esc(sub)+'</small></div><i></i></div>';}
function mitem(a,g,l,cls){return '<button class="item'+(cls||'')+'" '+a+'>'+glyph(g)+'<span>'+esc(l)+'</span></button>';}
/* What the plan page's dots open: what is seldom wanted. The rest is on the page, where it is about. */
function planMenu(){
  return '<h2>'+esc(t("Meal plan"))+'</h2><div class="list icl">'
   +(mealSlots().length>1?mitem('data-reorder="ms"',"sliders",t("Move or remove meals")):'')
   +(hasPlan()?mitem('data-shareplan="meals"',"share",t("Share my meal plan")):'')
   +(isWeek()?mitem('data-psame="all"',"copy",t("Eat {d}'s meals every day").replace("{d}",wdName(planKey(),true))):'')
   +mitem('data-pimport="1"',"download",t("Copy in a plan"))
   +mitem('data-myfoods="1"',"star",t("My foods"))+'</div>';}
/* What the dots of a meal of the plan open. */
function slotMenu(){
  var id=V.pslot;if(!slotOf(id))return "";
  return '<h2>'+esc(mealName(id))+'</h2><div class="list icl">'
   +(isWeek()?mitem('data-psame="'+esc(id)+'"',"copy",t("Have this every day")):'')
   +mitem('data-prename="'+esc(id)+'"',"pen",t("Rename meal"))
   +mitem('data-rmslot="'+esc(id)+'"',"trash",t("Remove this meal")," danger")+'</div>';}
/* What a meal's dots open. */
function mealMenu(){
  var id=V.meal,d=curDate(),pl=id?planFor(id,d):[],it=((dayRec(d).meals[id]||{}).items)||[];
  return '<h2>'+esc(id?mealName(id):"")+'</h2><div class="list icl">'
   +(pl.length?mitem('data-logplan="'+esc(id)+'"',"check",t(!it.length?"I ate this":leftFor(id,d).length?"I ate the rest too":"Add the plan again")):'')
   +(slotOf(id)?mitem('data-pslot="'+esc(id)+'"',"clipboard",isWeek()?t("Change it for every {d}").replace("{d}",wdName(wdOf(d),true)):t("Change it for every day")):'')
   +mitem('data-openday="'+d+'"',"info",t("Day details"))+'</div>';}
/* The day's water, glass by glass: tap one to set the day to it. */
function waterSheet(){
  var g=S.goals,r=dayRec(curDate()),unit=glassUnit(g.water),ng=Math.max(1,Math.round(g.water/unit)),done=Math.min(ng,Math.floor(r.water/unit)),h='';
  for(var i=1;i<=ng;i++){
    var full=i<=done;
    h+=hb('<button class="fglass'+(full?' full':'')+'" data-wset="'+((full&&i===done?i-1:i)*unit)+'"'
     +' aria-label="'+esc(i+" "+t("glasses"))+'"'+(full?' aria-pressed="true"':'')+'><i><svg viewBox="0 0 30 34" aria-hidden="true"><path d="'+TUMBLER+'"/></svg></i></button>');}
  return '<h2>'+esc(t("Water"))+'</h2><p class="fs-ws"><b class="num">'+r1(num(r.water)/1000)+'</b> <span>'+esc(ofL(g.water))+'</span></p><div class="fglasses fs-wg">'+h+'</div>'
   +'<button class="btn" data-close="1">'+esc(t("Done"))+'</button>';}
function ofL(ml){return t("of {n} L").replace("{n}",r1(ml/1000));}
/* The foods you created and the meals you saved, one step in from the plan's star: to
   look at, change, remove, or log in one tap. A new food is made here or from Add Food. */
function vMyFoodsPage(){
  return fsTop(t("My foods"))+'<div class="psec fs-pl fs-mf" data-k="psec-foods">'+vMyFoods()+goBtn('data-myfood="new"',esc(t("Create a food")))+'</div>';}
/* The planning screens: null when none is open. */
function foodSub(){
  if(V.smeal){var a=vSavedMeal(V.smeal);if(a!=null)return a;}
  if(V.pslot){var b=vPlanSlot(V.pslot);if(b!=null)return b;}
  if(V.pimport)return vImport();
  return null;}

/* The ring never looks fine while the plan is wrong for the goal (WP-5, F-C3): when the
   head keeps a calorie signal worth leading with (pri >= 60), the ring's caption says it
   in five words, with the finding's own one-tap fix. */
var RINGSIG={"kcal-up":"Too much to lose fat","kcal-down":"Too little to build muscle","kcal-steep":"Too steep a deficit",
  "kcal-off":"Far from your maintenance","deficit-volume":"Eat a little more for this much training","phase":"Goal and program disagree",
  "surplus-low":"Surplus, but too little training"};
function ringOne(){return headNow().queue.filter(function(x){return RINGSIG[x.id]&&x.pri>=60&&x.source==="plancheck"&&x.src&&x.src.fix;})[0]||null;}
function ringId(){var s=simple()?null:ringOne();return s&&s.id;}
function ringSig(){
  /* Simple mode: the day's numbers, no advice on them. */
  if(simple())return "";
  var s=ringOne();if(!s)return "";
  return '<p class="fring-sig" data-k="ring:'+esc(s.id)+'"><span class="fring-sig-t">'+esc(t(RINGSIG[s.id]))+'</span>'
   +'<button class="fring-sig-b" data-pcfix="'+esc(s.id)+'">'+numsIn(s.src.fix.label)+'</button></p>';}
/* A meal went over: a card under the day, with the others that come and go there (5.00; owner: "this could be in the
   disappearing part of this page"). Its module comes the first time a day is over, not at the start. */
var RF=null;
function refitCard(e){
  var g=num((S.goals||{}).kcal),d=today(),left=0;if(!g||!e.kcal||S.refitHide===d)return "";
  mealSlots().forEach(function(x){leftFor(x.id,d).forEach(function(i){left+=num(i.kcal);});});
  if(!left||e.kcal+left<g+100)return "";
  if(RF)return RF.refitCard();
  import("../refitday.js").then(function(m){RF=m;return import("../render.js");}).then(function(r){if(V.tab==="food"&&!V.meal)r.render();}).catch(function(){});
  return "";}
function numsIn(x){return esc(x).replace(/&#?\w+;|[0-9][0-9.,]*/g,function(m){return m.charAt(0)==="&"?m:'<span class="num">'+m+'</span>';});}
/* The day (owner, 25 Dec; Figma "Food · simpler"): one plate with what is left of the day
   on it, the three macros, the meals as plates, the water, and one button. The plate
   opens the day's details, the page at the top right the meal plan. */
function vFoodToday(dsel){
  var g=S.goals,e=eatenToday(dsel),r=dayRec(dsel),plain=simple(),now=dsel===today();
  var lk=Math.round(num(g.kcal))-Math.round(num(e.kcal)),over=lk<0,left=fmtN(Math.abs(lk)),word=t(over?"kcal over":"kcal left");
  /* One of the macros, tapped: the plate and the meals show it until it is tapped again. */
  var pk=V.fpick&&num(g[V.fpick])>0?V.fpick:null,x=pk&&macroLeft(pk,e,g),ids=dayMeals(dsel),lf={};
  ids.forEach(function(id){lf[id]=dsel<today()?[]:leftFor(id,dsel);});
  var soon=pk?ids.reduce(function(a,id){return a+sumNutrition(lf[id])[pk];},0):0;
  var w=mw();w.t=function(s){return esc(t(s));};
  var h='<div class="fs fs-home'+(pk?' pick':'')+'" data-day="'+esc(CUR)+" "+dsel+'">'+dayBar({date:dsel,open:V.fcal,monthOffset:V.cal,lead:topBell(),
    end:'<button class="icobtn fs-planb" data-fplan="plan" aria-label="'+esc(t("Meal plan"))+'">'+fi("plan")+'</button>'});
  if(now)h+=urgentPart("food");
  /* The photographs of what was eaten today: a new one is seen going onto the plate (plate.js fly). */
  var ate=[];ids.forEach(function(id){ate=ate.concat(photosOf(((r.meals[id]||{}).items)||[]));});
  /* A macro reached has nothing left to say: what was eaten, of how much. */
  var mid=pk?{n:x.done?x.a:x.n,s:String(x.done?x.a:x.n),w:x.done?nums(t("of {n} g").replace("{n}",x.of)):w.g+' '+w.t(x.w).toLowerCase()}:{n:Math.abs(lk),s:left,w:esc(word)};
  var had=Math.round(num(e[pk||"kcal"]));if(had>0&&!(x&&x.done))mid.x=nums(t("{n} eaten").replace("{n}",fmtN(had)));
  /* The middle goes on to the next with each tap, calories, protein, carbs, fat; a tap on an arc is that one. */
  var says=function(k){var y=macroLeft(k,e,g);return t(y.w)+": "+(y.of&&!y.done?y.n:y.a)+" "+tu("g");};
  h+=ring(Object.assign(mid,{red:!pk&&g.kcal&&pastOf(e.kcal/g.kcal)>0}),{pick:pk,a:shares(e,g),k:num(g.kcal)>0?num(e.kcal)/num(g.kcal)*100:null,soon:pk?(x.a+soon)/x.of*100:0,red:g.kcal?redOf(e.kcal/g.kcal):0,ate:ate,says:says,has:{p:num(g.p),c:num(g.c),f:num(g.f)},
    all:left+" "+word+". "+fmtN(e.kcal)+" "+t("of")+" "+fmtN(g.kcal)+tu(" kcal")})+ringSig();
  /* A meal with food opens it, one with a plan too, so the plan is one tap away; an empty
     one adds to it. */
  var n=ids.length;
  h+='<div class="fs-meals fmt" style="--cols:'+(n<=4?n:n<=6?3:4)+'">';
  ids.forEach(function(id){
    var items=((r.meals[id]||{}).items)||[],tot=sumNutrition(items),done=items.length>0,pl=planFor(id,dsel),plan=pl.length>0;
    /* Its rim fills as it is eaten; with some of it still to eat, how much. */
    var rest=done?Math.round(sumNutrition(lf[id]).kcal):0,full=done?tot.kcal/(tot.kcal+rest||1)*100:0,
      own=pk&&(done||plan)?Math.round((rest?sumNutrition(lf[id]):done?tot:sumNutrition(pl))[pk]):null;
    h+='<button class="fmt-c'+(done?' done':plan?' planned':'')+'" data-k="m:'+esc(id)+'" '
     +(done||plan?'data-meal="'+esc(id)+'"':'data-addfood="'+esc(id)+'"')
     +' aria-label="'+esc(mealName(id)+", "+fmtN(tot.kcal)+tu(" kcal")+(done?"":plan?", "+t("planned"):", "+t("Add"))+(rest?", "+t("{n} left").replace("{n}",fmtN(rest)):"")+(own!=null?", "+own+" "+tu("g")+" "+t({p:"Protein",c:"Carbs",f:"Fat"}[pk]):""))+'">'
     +'<span class="fs-mp" aria-hidden="true">'+(done||plan?mealPic(done?items:pl)+'<svg class="fmt-r" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30.6"/><circle class="fmt-a" data-k="rim:'+esc(id)+'" cx="32" cy="32" r="30.6" pathLength="100" stroke-dasharray="'+full.toFixed(1)+' 200" transform="rotate(-90 32 32)"/></svg>':'<i>'+fi("plus")+'</i>')+'</span>'
     +'<span class="fmt-n">'+esc(mealName(id))+'</span>'
     +'<span class="fmt-k">'+(own!=null?(done&&!rest?'<span class="fmt-ok">'+fi("check")+'</span>':'')+(rest?nums(t("{n} left").replace("{n}",own+" "+tu("g"))):'<span class="num">'+own+'</span> '+w.g):rest?nums(t("{n} left").replace("{n}",fmtN(rest))):done?'<span class="fmt-ok">'+fi("check")+'</span><span class="num">'+fmtN(tot.kcal)+'</span>':plan?esc(t("Planned")):'&nbsp;')+'</span></button>';});
  h+='</div>';
  var unit=glassUnit(g.water);
  h+='<div class="fwater fs-water"><button class="fs-wb" data-sheet="fwater" aria-label="'+esc(t("Water")+" "+r1(num(r.water)/1000)+" "+ofL(g.water))+'">'
   +waterGlass(g.water?num(r.water)/g.water:0)+'<span><b class="num">'+r1(num(r.water)/1000)+'</b><small>'+esc(ofL(g.water))+'</small></span></button>'
   +hb('<button class="fwater-add" data-water="'+unit+'" aria-label="'+esc(t("Add")+" "+unit+tu(" ml")+" "+t("Water"))+'">'+fi("plus")+'<span>'+esc(t("Glass"))+'</span></button>')+'</div>'
   +goBtn('data-addfood="'+esc(nextMeal(dsel))+'"',esc(t("Add food")),"plus","fadd")+'</div>';
  /* What is only sometimes there comes after the day itself: what is behind for the hour,
     and for a person using Food alone, weight, steps and the day's reminder. */
  if(now&&!plain)h+=refitCard(e)+bodyNeeds(e);
  /* What the coach asks about food, all but what the ring above already says with its fix. */
  if(now)h+=coachPart("food",ringId()?[ringId()]:[]);
  /* Food only, not set up yet: the way to it (Training has it on its card). */
  if(!usesTrain()&&now&&!S.onboarded)h+=setupCard();
  if(!usesTrain()&&now)h+=bodyTiles();
  if(!usesTrain()&&now&&!plain)h+=houseCard(todayPlan().house);
  return h;}

/* ---- one meal (node 13:118). Reached from a logged row above; back returns here. */
/* What a logged item was, for its picture: the food it came from when there is one,
   else just its name (a quick add, or a food since deleted). */
function foodOfItem(it){
  return it.fid&&foodById(it.fid)||{id:it.fid,n:it.n,pk:it.pk};}
/* Where a food's figures come from, said only where it matters. A product is one found by its
   barcode or on Open Food Facts ("off"), and nothing else: the plan's own foods ("plan") were
   all called branded, a tomato too (owner, 26 Dec: "why is it saying Branded here?"). Those
   say what the food itself does. */
var SRCW={est:"Estimated",you:"Yours",off:"Branded"};
function vMeal(dsel,name){
  var r=dayRec(dsel),items=(r.meals[name]||{}).items||[],tot=sumNutrition(items),plan=planFor(name,dsel),pt=plan.length?sumNutrition(plan):null;
  var h='<div class="fs fs-meal">'+fsTop(mealName(name),{menu:"fmealm",sub:dsel===today()?"":dfmt(new Date(dsel+"T00:00"),{weekday:"long",day:"numeric",month:"short"})});
  var at0=eatenAt(plan,items),took=at0.filter(function(j){return j>=0;}),left=leftFor(name,dsel),show=dsel===today()||!items.length||took.length>0,rows=plan.length+items.length-took.length;
  if(rows>4)h=h.replace("fs-meal","fs-meal fs-many");
  h=h.replace('class="fs fs-meal','data-day="'+esc(CUR+" "+dsel+" "+name)+'" class="fs fs-meal')+mealRing(tot,sumNutrition(show?left:[]),pt,items,false,dsel<today());
  /* What was planned, in the plan's order, then what else was eaten. Each has a circle: a tap when it is
     eaten, a tap again if it was not. */
  var tick=function(it,k,on){return hb('<button class="fs-tick'+(on?' on':'')+'" data-eat="'+esc(name+"|"+k)+'" aria-pressed="'+on+'" aria-label="'+esc((on?t("Eaten. Tap to take it back"):t("Tap when eaten"))+": "+foodName(it))+'"><i>'+(on?fi("check"):'')+'</i></button>');};
  /* A food: its amount, changed or removed with a tap on it. An estimate says it is one. */
  /* Something else was eaten in the plan's place (engine/meals.js leftFor): the plan's foods stay to be ticked, faint,
     for they are not counted as still to eat. */
  var aside=!left.length&&items.length>0;
  var row=function(it,at,i,k){
    var from=SRCW[it.src==="plan"?foodOfItem(it).src:it.src],s=(it.label?tl(it.label):"")+(from?(it.label?' · ':'')+t(from):'');
    var b=foodPic(foodOfItem(it))+'<span class="fs-rt"><b>'+esc(dishName(it))+'</b><small>'+nums(s)+(it.note?' · '+esc(it.note):'')+'</small></span><span class="fs-rk num">'+fmtN(it.kcal)+'</span>';
    return '<div class="fs-rw'+(!at&&aside?' off':'')+'" data-k="rw:'+k+'">'+(at?'<button class="fs-row" data-k="it:'+i+'" data-editfood="'+esc(at+i)+'" aria-label="'+esc(t("Change the amount of")+" "+foodName(it)+", "+fmtN(it.kcal)+tu(" kcal"))+'">'+b+'</button>'
      :'<button class="fs-row plan" data-k="pl:'+i+'" data-pitem="'+esc(name+"|"+i)+'" aria-label="'+esc(foodName(it)+", "+fmtN(it.kcal)+tu(" kcal")+", "+t("Change or swap it"))+'">'+b+'</button>')+tick(it,k,!!at)+'</div>';};
  h+='<div class="fs-rows">'+(plan.map(function(it,i){return at0[i]>=0?row(items[at0[i]],"day|"+name+"|",at0[i],"p|"+i):show?row(it,"",i,"p|"+i):"";}).join("")+items.map(function(it,j){return took.indexOf(j)<0?row(it,"day|"+name+"|",j,"x|"+j):"";}).join(""))+'</div>';
  /* Not the plan's meal today: said, and how to keep it or go back. */
  var chg='';
  if(!items.length&&planChanged(name,dsel))
chg='<div class="fs-cc"><p>'+fi("swap")+'<span>'+esc(t(dsel===today()?"Changed for today only":"Changed for this day only"))+'</span></p><div><button data-pback="'+esc(name)+'">'+esc(t("Back to my plan"))+'</button><button data-pkeep="'+esc(name)+'">'+esc(isWeek()?t("Do this every {d}").replace("{d}",wdName(wdOf(dsel),true)):t("Do this every day"))+'</button></div></div>';
  /* Planned and not eaten yet: the button ticks the rest at once, and food can still be added. */
  if(left.length&&show)
    h+=goBtn('data-logplan="'+esc(name)+'"',esc(t(items.length?"I ate the rest too":"I ate this")),"check");
  else h+=goBtn('data-addfood="'+esc(name)+'"',esc(t("Add food")));
  /* Side by side, above the dock: something else eaten too, and the whole meal taken back when it was
     logged by mistake. */
  var links=(left.length&&show?'<button class="tlink" data-addfood="'+esc(name)+'">'+esc(t("Add food"))+'</button>':'')
    /* The whole meal another way, before anything is eaten (4.85). */
    +(!items.length&&plan.length?'<button class="tlink fs-undo" data-mealideas="'+esc(name)+'">'+fi("swap")+'<span>'+esc(t("Swap meal"))+'</span></button>':'')
    +(items.length?'<button class="tlink fs-undo" data-unmeal="'+esc(name)+'">'+fi("back")+'<span>'+esc(t("I didn't eat this meal"))+'</span></button>':'');
  h+=chg;
  if(links)h+='<div class="fs-chga fs-links">'+links+'</div>';
  return h+'</div>';}
/* The whole meal, another way: the coach's own (ui/answers/ans-meal.js mealsFor), those with what they like
   first, six at a time for as long as there are any (4.88, owner: "I can click generate more and the coach
   generates other combinations"). One tap is that day's meal, with Undo. */
function plainName(it){return dishName(it).split(/[,،]/)[0].trim();}
function mealIdeasSheet(){
  var d=V.sd||{},l=d.l||[],more=!!d.g&&!d.g.done();
  return '<h2>'+esc(t("Swap {m}").replace("{m}",mealName(d.meal).toLowerCase()))+'</h2>'+(l.length?'':'<p class="fs-ns">'+esc(t("Nothing else fits this meal's numbers. Tap a food to change it."))+'</p>')+'<div class="fs-mi">'
   +l.map(function(x,i){var s=sumNutrition(x.items),ph=x.items.map(function(it){return foodPhoto(foodOfItem(it));}).filter(Boolean).slice(0,5);
     return '<button class="fs-mic" data-k="mi:'+i+'" data-mealpick="'+i+'"><span class="fs-mip" aria-hidden="true">'+ph.map(function(p){return '<img src="'+p+'" alt="" decoding="async">';}).join("")+'</span><b>'+esc(x.items.map(plainName).join(S.prefs.lang==="ar"?"، ":", "))+'</b>'
      +'<small>'+nums(fmtN(Math.round(s.kcal))+" "+t("kcal"))+' · '+nums(Math.round(s.p)+" "+t("g protein"))+(x.liked?' · <i>'+fi("star")+'<span class="num">'+x.liked+'</span></i>':'')+'</small></button>';}).join("")+'</div>'
   +(more?'<button class="fs-new" data-mealmore="1">'+fi("plus")+'<span>'+esc(t("More meals"))+'</span></button>':l.length?'<p class="fs-none">'+esc(t("That is every meal that fits."))+'</p>':'')
   +(featOn("coach")&&!ledBy()?'<button class="tlink fs-alt" data-coachopen="1">'+esc(t("Ask the coach for a food you feel like"))+'</button>':'');}
/* ---- one planned food (4.78; owner, 27 Dec: "a page where I can either amend the quantity ... what if
   I am not feeling like eating Omelette now ... an alternative within the same nutrition facts") ----
   The food and its amount, then what could be eaten instead (engine/mealplan.js insteadOf), one tap
   each. All of it for this day alone; the meal's page offers to keep it for every day. */
function pswaps(it,id,d){
  var ids=function(l){return l.reduce(function(o,x){o[x]=1;return o;},{});},pr=S.prefs||{},not={};
  planFor(id,d).forEach(function(x){if(x.fid)not[x.fid]=1;});
  return insteadGroups(it,{pref:offerTo(pr,S.profile),home:stylesOf(pr.fstyle).indexOf("egy")>=0,mine:S.myFoods||[],liked:ids(pr.likes||[]),eaten:ids(frequentFoods(30).map(function(f){return f.id;})),not:not});}
function swapKey(x){return x.items.map(function(y){return y.fid;}).join("+");}
/* What it is over or short by, in the words of whoever eats it; nothing where it is as good as the same. */
function nearSays(x){
  var w=[["p","{n} g more protein","{n} g less protein",3],["c","{n} g more carbs","{n} g less carbs",x.near?6:99],["f","{n} g more fat","{n} g less fat",x.near?3:99]]
    .filter(function(k){return Math.round(Math.abs(x.d[k[0]]))>k[3];}).sort(function(a,b){return Math.abs(x.d[b[0]])*(b[0]==="f"?9:4)-Math.abs(x.d[a[0]])*(a[0]==="f"?9:4);})[0];
  return w?t(x.d[w[0]]>0?w[1]:w[2]).replace("{n}",Math.round(Math.abs(x.d[w[0]]))):"";}
/* The plan itself, asked for as a date is (engine/meals.js planOf): its one day, or the weekday it is open
   at where each has its own (V.pday). onPlan: not a date. everyWord: which day that is, said. */
var EVERY="every";
function planKey(){return isWeek()?V.pday||wdOf(today()):EVERY;}
function onPlan(d){return d===EVERY||typeof d==="number";}
function everyWord(k){return k===EVERY?t("Every day"):t("Every {d}").replace("{d}",wdName(k,true));}
/* The seven days, the week's own order: the one shown filled, today with a dot. Arabic has no short day names, so
   there each is its letter, as on the training plan, and the day itself is said under the title (daySub). */
function daySub(k){return S.prefs.lang==="ar"&&typeof k==="number"?wdName(k,true):"";}
function dayStrip(at,attr){
  var now=wdOf(today());
  return '<div class="fs-days" role="group" aria-label="'+esc(t("Day of the week"))+'">'+weekOrder().map(function(n){
    return '<button data-'+attr+'="'+n+'" aria-pressed="'+(n===at)+'" aria-label="'+esc(wdName(n,true)+(n===now?", "+t("today"):""))+'"'+(n===now?' class="now"':'')+'><span>'+esc(S.prefs.lang==="ar"?dfmt(new Date(2024,0,n),{weekday:"narrow"}):wdName(n))+'</span></button>';}).join("")+'</div>';}
/* How a plan goes through the week (S.prefs.mweek), as asked in the assessment too. */
var MWEEK=[["vary","Different"],["mix","Same breakfast"],["same","Same"]];
function vPlanned(d){
  var o=V.pitem,it=planFor(o.id,d)[o.i];if(!it){V.pitem=null;return "";}
  var f=foodOfItem(it),pk=o.pk,n=it,ph=foodPhoto(f,true);
  var step=function(k,off){return hb('<button data-pstep="'+k+'" aria-label="'+esc(t(k<0?"Less":"More"))+'"'+(off?' disabled':'')+'>'+fi(k<0?"minus":"plus")+'</button>');};
  var h='<div class="fs fs-pone">'+fsTop(foodName(it),{sub:mealName(o.id)+" · "+(onPlan(d)?everyWord(d):t(d===today()?"Today only":"This day only"))})
   +'<div class="fs-hero" aria-hidden="true">'+(ph?'<img src="'+ph+'" alt="" decoding="sync">':foodPic(f,"",true))+'</div>'
   +'<div class="fs-one">'+(pk?step(-1,pk.u?pk.amt<=UNIT_STEP[pk.u]:pk.n<=0.5):'')
   +'<button class="fs-one-a" data-editfood="'+esc((onPlan(d)?"plan|":"pday|")+o.id+"|"+o.i)+'" aria-label="'+esc(t("Change the amount of")+" "+foodName(it))+'"><b id="po_a">'+nums(tl(it.label||""))+'</b><small id="po_n">'+oneSays(n)+'</small></button>'
   +(pk?step(1):'')+'</div>';
  h+='<div class="fs-two"><button class="fs-skip" data-pskip="1">'+fi("skip")+'<span>'+esc(t(onPlan(d)?"Take it out of my plan":d===today()?"Skip it today":"Skip it this day"))+'</span></button>'
   +(f.r?'<button class="fs-skip" data-pmake="1"><span>'+esc(t("How to make it"))+'</span></button>':'')+'</div>';
  /* Sized to the food as it was when the page opened: they stay put while the amount is changed. What
     they like first, then the closest, then the rest of the library a few at a time (4.83). */
  var l=pswaps(o.base||it,o.id,d),shown=shownOf("swaps",o.id+o.i+d+(o.base||it).fid,12),any=l.yours.length+l.close.length+l.more.length;
  var rows=function(a){return '<div class="fs-rows">'+a.map(function(x){
    var kc=x.items.reduce(function(s,y){return s+num(y.kcal);},0),nm=x.items.map(foodName).join(" + "),say=nearSays(x);
    return '<button class="fs-row" data-k="in:'+esc(swapKey(x))+'" data-pinst="'+esc(swapKey(x))+'" aria-label="'+esc(t("Have {x} instead").replace("{x}",nm))+'">'+foodPic(foodOfItem(x.items[0]))
     +'<span class="fs-rt"><b>'+esc(nm)+'</b><small>'+nums(x.items.map(function(y){return tl(y.label);}).join(" + "))+(say?' · '+nums(say):'')+'</small></span><span class="fs-rk num">'+fmtN(kc)+'</span></button>';}).join("")+'</div>';};
  var sec=function(ttl,a){return a.length?'<h3 class="fs-sh">'+esc(t(ttl))+'</h3>'+rows(a):'';};
  h+='<h2 class="fs-ih">'+esc(t(onPlan(d)?"Swap it for":"Have something else"))+'</h2>'
   +'<button class="fs-srch" data-pfindone="1">'+fi("search")+'<span>'+esc(t("Search all foods"))+'</span></button>'
   +(any?'':'<p class="fs-chg">'+esc(t("Nothing in the food list is close enough."))+'</p>')
   +sec("Foods you like",l.yours)+sec(onPlan(d)?"Similar foods":"Closest to your plan",l.close)+(l.more.length?'<section class="fs-lib">'+sec("More ideas",l.more.slice(0,shown))
     /* More arrive as the list is scrolled, as in the food library (js/ui/more.js). */
     +(l.more.length>shown?'<i class="fs-more" data-more="swaps" data-step="16" data-k="swmore:'+shown+'" aria-hidden="true"></i>':'')+'</section>':'');
  return h+'</div>';}
function oneSays(n){return '<span class="num">'+fmtN(n.kcal)+'</span> '+esc(t("kcal"))+' · <span class="num">'+r1(n.p)+'</span> '+esc(t("g protein"));}
function nums(x){return numsIn(x);}

/* ---- My Foods: the meals you saved and the foods you made ------------------------
   Each row is the builder's: ✕ on the leading edge removes it (with Undo), the row
   opens it, and a saved meal carries a + to log the whole thing into the meal of the
   moment. A new meal is built the way a training day is: name it, then add to it. */
var XSVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
var PLUS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
var SPARK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/></svg>';
var DOC='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/></svg>';
/* My foods: the foods and meals of your own, kept to be logged in one tap. Its own page
   now, one step in from the meal plan. Two ways to add, side by side; the lists; Edit
   for the ✕, as everywhere else. A list with nothing in it is not shown at all. */
function vMyFoods(){
  var sm=S.savedMeals||[],mf=S.myFoods||[],now=mealNow(today()),ed=V.reorder==="mf",h='';
  if(!sm.length&&!mf.length){
    return h+'<div class="fs-start"><div class="fs-pa" aria-hidden="true">'+art("idra",{still:true})+'</div><h2>'+esc(t("Nothing saved yet"))+'</h2>'
     +'<p>'+esc(t("What you keep here is one tap away when you log."))+'</p></div>';}
  var drm=function(attr,id,name){return ed?'<button class="drm" '+attr+'="'+esc(id)+'" aria-label="'+esc(t("Remove")+" "+name)+'"><i>'+XSVG+'</i></button>':'';};
  if(sm.length){
    h+='<div class="tsec droutine"><h2 class="tsec-h">'+t("Your meals")+'</h2>'+reorderBtn("mf",ed,true)+'</div><div class="drows'+(ed?' ro ed':'')+'">';
    sm.forEach(function(m){
      var tot=sumNutrition(m.items||[]),n=(m.items||[]).length;
      h+='<div class="drow" data-k="sm:'+m.id+'">'+drm("data-rmsaved",m.id,m.name)
       +'<button class="dmain" data-smeal="'+m.id+'"><span class="fs-mp" aria-hidden="true">'+(n?mealPic(m.items):'<i>'+fi("plus")+'</i>')+'</span><span class="dtext"><span class="drow-n">'+esc(m.name)+'</span>'
       +'<span class="drow-s">'+n+' '+t(n===1?"item":"items")+'<i class="ddot"></i>'+fmtN(tot.kcal)+tu(" kcal")+'<i class="ddot"></i>'
       +esc(t("P:"))+' '+r1(tot.p)+tu("g")+'</span></span></button>'
       +(n&&!ed?'<button class="dquick" data-addsaved="'+m.id+'" aria-label="'+esc(t("Add")+" "+m.name+" "+t("to")+" "+mealName(now))+'">'+PLUS+'</button>':'')
       +'</div>';});
    h+='</div>';}
  if(mf.length){
    h+='<div class="tsec droutine"><h2 class="tsec-h">'+t("Your foods")+'</h2>'+(sm.length?'':reorderBtn("mf",ed,true))+'</div><div class="drows'+(ed?' ro ed':'')+'">';
    mf.slice().reverse().forEach(function(f){
      var sv=(f.s&&f.s[0]&&f.s[0][0])||"100 g";
      h+='<div class="drow" data-k="mf:'+esc(f.id)+'">'+drm("data-rmmyfood",f.id,f.n)
       +'<button class="dmain" data-myfood="'+esc(f.id)+'">'+foodPic(f)+'<span class="dtext"><span class="drow-n" dir="auto">'+esc(f.n)+'</span>'
       +'<span class="drow-s">'+esc(sv)+'<i class="ddot"></i>'+fmtN(f.kcal)+tu(" kcal")+'<i class="ddot"></i>'
       +esc(t("P:"))+' '+r1(f.p)+tu("g")+'</span></span><span class="ico ico-chev" aria-hidden="true"></span></button></div>';});
    h+='</div>';}
  return h;}

/* A food in a meal being built: tap it to change its amount (the servings screen
   opens on what it is now), ✕ beside it to take it out. */
function amountRow(where,it){
  return '<button class="dmain dedit" data-editfood="'+esc(where)+'" aria-label="'+esc(t("Change the amount of")+" "+foodName(it))+'">'+foodPic(foodOfItem(it))
   +'<span class="dtext"><span class="drow-n">'+esc(foodName(it))+'</span>'
   +'<span class="drow-s">'+(it.label?esc(tl(it.label))+'<i class="ddot"></i>':'')+fmtN(it.kcal)+tu(" kcal")+'<i class="ddot"></i>'
   +esc(t("P:"))+' '+r1(it.p)+tu("g")+'</span></span>'
   +'<span class="ico ico-edit" aria-hidden="true"></span></button>';}
/* One saved meal, built in place: the title renames it, ✕ takes an item out, a tap
   on an item changes its amount, the dashed + adds from the same search as logging.
   Level two of the Food tab. */
function savedById(id){return (S.savedMeals||[]).filter(function(m){return m.id===id;})[0]||null;}
function vSavedMeal(id){
  var m=savedById(id);if(!m){V.smeal=null;return null;}
  var items=m.items||[],tot=sumNutrition(items),now=mealNow(today());
  var h=nameTop('data-renamemeal="'+m.id+'"',m.name,t("Your own meal"))+'<div class="fs-pl">'+sumHead(tot);
  h+='<div class="drows">';
  items.forEach(function(it,i){
    h+='<div class="drow" data-k="si:'+i+':'+esc(foodName(it))+'">'
     +'<button class="drm" data-rmsmitem="'+m.id+'|'+i+'" aria-label="'+esc(t("Remove")+" "+foodName(it))+'"><i>'+XSVG+'</i></button>'
     +amountRow("saved|"+m.id+"|"+i,it)+'</div>';});
  h+='</div>';
  if(!items.length)h+='<p class="dempty">'+esc(t("Add the foods that go in it. They are logged together, in these amounts."))+'</p>';
  h+='<button class="dadd" data-smadd="'+m.id+'"><span aria-hidden="true">+</span>'+t("Add food")+'</button>';
  h+='<div class="dcta">'
   +goBtn('data-addsaved="'+m.id+'"'+(items.length?'':' disabled'),esc(t("Add to")+" "+mealName(now)),"check")
   /* Into the meal plan as it is, at a meal of their choosing (owner, 4 Nov: My foods and
      the plan should work together). */
   +(items.length?'<button class="btn g dput" data-putmeal="'+m.id+'">'+esc(t("Put in my meal plan"))+'</button>':'')
   +'<button class="ddel" data-delsaved="'+m.id+'">'+t("Delete this meal")+'</button></div></div>';
  return h;}
/* Which meal of the plan a built meal goes into: each meal with what it holds now. */
function vPutMeal(){
  var m=savedById((V.sd||{}).id);if(!m)return "";
  return '<h2>'+esc(t("Put in my meal plan"))+'</h2>'
   +'<p class="pf-n">'+esc(t("{x} takes the place of what that meal holds now. Undo puts it back.").replace("{x}",m.name))+'</p>'
   +'<div class="sg-list">'+mealSlots().map(function(x){var pl=planOf(x.id,today()),tt=sumNutrition(pl);
      return '<button class="srow" data-putin="'+esc(m.id)+'|'+esc(x.id)+'"><span class="srow-t"><span class="srow-n">'+esc(mealName(x.id))+'</span>'
       +'<span class="srow-s">'+esc(pl.length?pl.length+" "+t(pl.length===1?"food":"foods")+" · "+fmtN(tt.kcal)+tu(" kcal")+"":t("Nothing planned"))+'</span></span>'
       +'<span class="ico ico-chev" aria-hidden="true"></span></button>';}).join("")+'</div>';}

/* ---- Targets: what the day is measured against, and whether it is working ------
   The gauge's sword stands upright on a day that meets the calorie target. Every
   figure below it is its own input, as the old Nutrition Goals sheet had them; the
   suggestion from your profile, the weight trend against your goal and how you have
   actually been eating sit under them, so a target is changed where its evidence is. */
/* null without an age, a height or a weight: nothing is worked out from a guess. */
function suggested(){
  var m=macroTargets();
  if(!m)return null;
  return {tdee:tdee(),kcal:m.kcal,p:m.p,f:m.f,c:m.c};}
/* The plan check's offer to build the targets on what the log measures, while the head
   (js/engine/head.js) keeps it: it is a calorie voice, and only one is heard at a time. */
function learnedKept(){return headNow().queue.some(function(s){return s.id==="maint-learned";});}
/* The Nutrition plan's own prompts, when the head keeps them (tg-suggest, macro-gap). */
function foodSig(id){return headOn("food").some(function(s){return s.id===id;});}
/* Where the maintenance figure comes from, and what the log measures. */
function maintSource(){
  var use=maintenanceInUse(),L=learnedNow(),h='<p class="pgnote tgsrc">';
  /* Simple mode: how the target was worked out, and nothing the app checks or offers on
     its own. */
  var plain=simple(),ld=!plain&&learnedKept()?learnedDiffers():null;
  if(use.source==="learned")h+=esc(t("Maintenance measured from your own log (the formula says {f}).").replace("{f}",fmtN(tdeeFormula())));
  else if(L.kind==="ok")h+=esc(t("Maintenance by formula. Your own log measures about {k} ({lo}–{hi}).")
    .replace("{k}",fmtN(L.kcal)).replace("{lo}",fmtN(L.low)).replace("{hi}",fmtN(L.high)));
  /* An estimate, said as one, in four words (3.46, owner 21 Dec: no form-like sentences). */
  else h+=esc(t(plain?"Estimated from your profile.":"Estimated from your profile. Checked against your log after two weeks."));
  h+='</p>';
  if(ld)h+='<button class="btn g sm tgsrc-b" data-pcfix="maint-learned">'+esc(t("Set my target to {k} kcal").replace("{k}",fmtN(learnedGoal(ld.learned.kcal))))+'</button>';
  return h;}
/* Where the goal comes from, under the goal's card, with Got it (owner, 4 Nov: "this
   shouldn't appear all the time"). Put away, it stays away (per profile) until what it
   says changes: the coach's suggestion matching or not, maintenance by formula or
   measured from the log, or an offer to build the targets on what the log measures. */
function srcKey(same){
  var use=maintenanceInUse(),L=learnedNow(),
      ld=!simple()&&learnedKept();
  return [same?"same":"diff",use.source||"",L.kind||"",ld?"offer":""].join("|");}
function srcNote(same){
  var k=srcKey(same);
  if((S.prefs||{}).tgsrcSeen===k)return '';
  return '<div class="tgsrc-w">'+(same&&!simple()?'<p class="pgnote tgsame">'+esc(t("Matches the coach's suggestion."))+'</p>':'')+maintSource()
   +'<button class="tlink tgsrc-ok" data-tgsrcok="'+esc(k)+'">'+esc(t("Got it"))+'</button></div>';}
/* Targets (owner, 3 Nov: "looks like a PDF", too much at once). One card says the
   target: the calories, what they are made of, water and steps, and where maintenance
   comes from. Edit opens the same card as fields; Save or Cancel closes it. The coach's
   suggestion shows only when it differs, with Use. Then whether it is working; the
   eating history folds away under one row. */
/* The day's goal: what is to be said about it (a figure missing, the coach's suggestion, the
   macros not making the calories, where it comes from), and its fields while it is edited. */
function goalCard(){
  var g=S.goals,h='',sg=suggested(),ed=!!V.tgedit;
  var mk=macroKcal(g.p,g.c,g.f),gap=Math.round(num(g.kcal)-mk),fig=function(x){return '<span class="num">'+x+'</span>';};
  /* Where the goal comes from is said where it is changed, not under the plan. */
  if(ed&&sg)h+=srcNote(sg.kcal===g.kcal&&sg.p===g.p&&sg.c===g.c&&sg.f===g.f);
  if(!sg)h+=energyMissing()==="no_weight"
    ?'<div class="pgcard tgneed"><p class="pgnote" style="margin:0 0 12px">'+esc(t("Log your weight to get your target."))+'</p>'
      +'<button class="btn g" data-sheet="weigh">'+esc(t("Log weight"))+'</button></div>'
    :'<div class="pgcard tgneed"><p class="pgnote" style="margin:0 0 12px">'+esc(t("Add your age, height and weight to get your target."))+'</p>'
      +'<button class="btn g" data-sheet="set_you">'+esc(t("Add your details"))+'</button></div>';
  var same=!!sg&&sg.kcal===g.kcal&&sg.p===g.p&&sg.c===g.c&&sg.f===g.f;
  /* Simple mode: no offers from the coach on the target, no "fix it for me". */
  var plain=simple();
  if(sg&&!same&&!ed&&!plain&&foodSig("tg-suggest"))h+='<div class="tgoffer" data-k="tg-suggest"><div><span class="klabel">'+esc(t("The coach suggests"))+'</span>'
    +'<b>'+fig(fmtN(sg.kcal)+tu(" kcal")+'')+' · '+fig(sg.p+tu(" g")+'')+' '+esc(t("protein"))+'</b>'
    +'<span class="tgoffer-s">'+esc(t("Maintenance {m} kcal, adjusted for your goal.")).replace("{m}",fig(fmtN(sg.tdee)))+'</span></div>'
    +hb('<button class="btn sm" data-usesug="1">'+esc(t("Use"))+'</button>')+'</div>';
  if(!ed)h+=(Math.abs(gap)>40&&!plain&&foodSig("macro-gap")?'<div class="tgwarn" data-k="macro-gap"><p>'+esc(t(gap>0?"Your macros add up to {m} kcal, {d} under your target.":"Your macros add up to {m} kcal, {d} over your target."))
        .replace("{m}",fig(fmtN(mk))).replace("{d}",fig(fmtN(Math.abs(gap))))+'</p><button class="btn g sm" data-fitmacros="1">'+esc(t("Fix it for me"))+'</button></div>':'')
     +'';
  else{
    h+='<section class="tgcard tgedit glass"><div class="tgcard-h"><span class="klabel">'+esc(t("Your daily goal"))+'</span></div>'
     +'<label class="ngenergy" for="g_kcal"><span class="ngbig"><input id="g_kcal" type="number" inputmode="numeric" style="width:'+fitCh(g.kcal,"")+'ch" value="'+g.kcal+'"><i>'+esc(t("kcal"))+'</i></span></label>'
     +'<div class="aftiles ng3">'+afTile("g_p",t("Protein"),t("g"),g.p,"0","numeric")+afTile("g_c",t("Carbs"),t("g"),g.c,"0","numeric")+afTile("g_f",t("Fat"),t("g"),g.f,"0","numeric")+'</div>'
     +'<p class="afnote">'+esc(t("Your macros add up to {m} kcal.")).replace("{m}",fig(fmtN(mk)))+'</p>'
     +(Math.abs(gap)>40?'<button class="btn g sm afit" data-fitmacros="1">'+esc(t("Fix it for me"))+'</button>':'')
     +'<div class="aftiles">'+afTile("g_water",t("Water"),t("ml"),g.water,"0","numeric")+afTile("g_steps",t("Steps"),"",g.steps,"0","numeric")+'</div>'
     +'<div class="tgacts">'+hb('<button class="btn" data-savegoals="1">'+esc(t("Save"))+'</button>')
     +'<button class="btn g" data-tgedit="0">'+esc(t("Cancel"))+'</button></div></section>';}
  return h;}

/* The meal plan (owner, 28 Dec: "why would I log this whole plan from here … redesign this better, to be
   more making sense, more familiar and easy to predict"): what a normal day is made of. Its goal, changed
   by a tap on it; its meals, each opening; one more meal at their foot; then a new plan. Eating is logged on Food, where the day is. */
function vPlan(){
  var k=planKey(),wk=k!==EVERY,sl=mealSlots(),g=S.goals,all=[],ro=sl.length>0&&V.reorder==="ms",names=S.prefs.lang==="ar"?"، ":", ";
  sl.forEach(function(x){all=all.concat(planOf(x.id,k));});
  var tot=sumNutrition(all),h=V.tgedit?goalCard():wk?dayStrip(k,"pday"):'';
  /* A plan their trainer makes, and has not made: what they eat towards, and one way to ask. */
  var lb=ledBy();
  if(lb&&!all.length&&!wk&&!V.tgedit){var nm=lb.to||t("Your trainer");
    return '<div class="fs-start"><h2>'+esc(t("No meal plan yet"))+'</h2><p class="fs-none">'+esc(t("{x} can make one for you. Until then, eat towards your daily goal.").replace("{x}",nm))+'</p>'
      +goBtn('data-team="chat:'+esc(lb.id)+'"',esc(t("Ask {x} for one").replace("{x}",nm)),"right")+'</div><section class="fs-card tt-f">'+[["kcal","kcal",""],["p","Protein"," g"],["c","Carbs"," g"],["f","Fat"," g"]].map(function(y){return '<div><b>'+'<span class="num">'+fmtN(num(g[y[0]]))+(y[2]?tu(y[2]):"")+'</span>'+'</b><small>'+esc(t(y[1]))+'</small></div>';}).join("")+'</section>';}
  h=ledNote()+h;
  var goal=function(){return '<button class="fs-goal" data-tgedit="1" aria-label="'+esc(t("Edit my daily goal")+", "+fmtN(num(g.kcal))+tu(" kcal"))+'"><span class="num">'+fmtN(num(g.kcal))+'</span> '+esc(t("kcal"))+'<span class="ico ico-edit" aria-hidden="true"></span></button>';};
  if(all.length&&!V.tgedit)h+=daySum(tot,g,true);
  /* Nothing planned: how to start. */
  else if(!all.length&&!wk)h+='<div class="fs-start"><h2>'+esc(t("No meal plan yet"))+'</h2>'+goal()
    +goBtn('data-pgen="1"',esc(t("Make it from my goals")),"right")+'<button class="tlink fs-alt" data-pimport="1">'+esc(t("Copy in a plan"))+'</button></div>';
  h+='<section class="fs-card">'+(ro?'<div class="tsec droutine fs-mh"><h2 class="tsec-h">'+esc(t("Meals"))+'</h2>'+reorderBtn("ms",ro,true)+'</div>':'');
  h+='<div class="drows'+(ro?' ro ed':'')+'">';
  sl.forEach(function(x){
    var pl=planOf(x.id,k),pt=sumNutrition(pl),td=(x.todo||[]).length;
    h+='<div class="drow" data-k="ms:'+esc(x.id)+'" data-rowid="'+esc(x.id)+'">'
     +(ro?'<button class="drm" data-rmslot="'+esc(x.id)+'" aria-label="'+esc(t("Remove")+" "+mealName(x.id))+'"><i>'+XSVG+'</i></button>':'')
     +'<button class="dmain" '+(ro?'data-row':'data-pslot')+'="'+esc(x.id)+'" aria-label="'+esc(mealName(x.id)+", "+(pl.length?fmtN(pt.kcal)+tu(" kcal")+", "+pl.map(foodName).join(names):t("Add food")))+'">'
     +'<span class="dtext"><span class="drow-n">'+esc(mealName(x.id))+(td?'<small> · '+td+' '+esc(t("to find"))+'</small>':'')+'</span>'
     +(pl.length?mealPics(pl):'<span class="fs-pics" aria-hidden="true"><span class="fs-mp"><i>'+fi("plus")+'</i></span></span>')+'</span>'
     +(pl.length&&!ro?'<span class="fs-rk num">'+fmtN(pt.kcal)+'</span>':'')+(ro?'':'<span class="ico ico-chev" aria-hidden="true"></span>')+'</button>'
     +(ro?'<button class="dgrip" data-grip="'+esc(x.id)+'" aria-label="'+esc(t("Move")+" "+mealName(x.id))+'">'+GRIPSVG+'</button>':'')
     +'</div>';});
  h+='</div>'+(ro?'':'<div class="fs-cft"><button class="fs-addm" data-paddslot="1">'+fi("plus")+'<span>'+esc(t("Add a meal"))+'</span></button>'
   +(all.length?'<button class="fs-addm" data-pgen="1">'+fi("swap")+'<span>'+esc(t("New plan"))+'</span></button>':'')+'</div>')+'</section>';
  if(all.length&&!ro&&!wk)h+='<button class="fs-new" data-pgen="vary">'+fi("plan")+'<span>'+esc(t("Different meals each day"))+'</span></button>';
  if(!V.tgedit&&!ro)h+=goalCard();
  return h;}

/* One meal of the plan: the day's own meal page (vMeal), for every day. A tap on a food changes it, swaps
   it or takes it out, as there. Lines an import could not match wait under the list, each with Find,
   which opens the search already typed. */
function vPlanSlot(id){
  var x=slotOf(id),k=planKey();if(!x){V.pslot=null;return null;}
  if(V.pitem&&V.pitem.every&&V.pitem.id===id){var one=vPlanned(k);if(one)return one;}
  var pl=planOf(id,k),todo=x.todo||[],tot=sumNutrition(pl);
  var h='<div class="fs fs-meal">'+fsTop(mealName(id),{menu:"pslotm",sub:k===EVERY?t("Your plan, every day"):everyWord(k)})
   +mealRing(tot,sumNutrition([]),null,[],true);
  h+='<div class="fs-rows">'+pl.map(function(it,i){
    return '<div class="fs-rw" data-k="pi:'+i+':'+esc(foodName(it))+'"><button class="fs-row" data-pitem="'+esc(id+"|"+i)+'" aria-label="'+esc(foodName(it)+", "+fmtN(it.kcal)+tu(" kcal")+", "+t("Change or swap it"))+'">'+foodPic(foodOfItem(it))
     +'<span class="fs-rt"><b>'+esc(dishName(it))+'</b><small>'+nums(tl(it.label||""))+'</small></span><span class="fs-rk num">'+fmtN(it.kcal)+'</span><span class="ico ico-chev" aria-hidden="true"></span></button></div>';}).join("")+'</div>';
  if(!pl.length&&!todo.length)h+='<p class="fs-none">'+esc(t("Add what you usually eat at this meal."))+'</p>';
  if(todo.length){
    h+='<div class="fs-pl fs-card"><div class="tsec"><h2 class="tsec-h">'+t("Still to find")+'</h2><span class="dhint">'+todo.length+'</span></div>'
     +'<p class="dempty">'+esc(t("These lines of your plan matched no food. Find each one, or drop it."))+'</p><div class="drows">';
    todo.forEach(function(raw,i){
      h+='<div class="drow ptodo" data-k="pt:'+i+':'+esc(raw)+'">'
       +'<button class="drm" data-pdrop="'+esc(id)+'|'+i+'" aria-label="'+esc(t("Remove")+" "+raw)+'"><i>'+XSVG+'</i></button>'
       +'<div class="dmain"><span class="dtext"><span class="drow-n">'+esc(raw)+'</span></span></div>'
       +'<button class="btn sm g ptodo-b" data-pfind="'+esc(id)+'|'+i+'">'+esc(t("Find"))+'</button></div>';});
    h+='</div></div>';}
  h+=goBtn('data-padd="'+esc(id)+'"',esc(t("Add food")));
  return h+'<div class="fs-chga fs-links"><button class="tlink fs-undo" data-mealideas="'+esc(id)+'">'+fi("swap")+'<span>'+esc(t(pl.length?"Swap meal":"Give me ideas"))+'</span></button></div></div>';}

/* Import: the plan as text, read into meals before anything changes. What it found is
   shown meal by meal — matched foods with their amounts, and what matched nothing —
   and only "Use this plan" replaces the day's meals. */
function vImport(){
  var pp=V.pparse,h;
  /* A plan Bunyan built from the targets: the same review, without the paste box. */
  /* Built from the goals (owner, 3 Nov: "more streamlined, not like a PDF … flexible with
     amendments, easy to find alternatives"): the title, one line, then the plan itself. */
  /* The plan as its own page shows it (4.87): the days, the day's numbers, each meal its foods' photographs. */
  if(V.pgen)h='<div class="dhead fs-top">'+backArrow()+'<div class="fs-top-t"><h1 class="dhead-t">'+esc(t("Your new plan"))+'</h1>'+(V.pweek&&daySub(V.pwd)?'<small>'+esc(daySub(V.pwd))+'</small>':'')+'</div><button class="icobtn fs-dots" data-pgenmore="1" aria-label="'+esc(t("Another version"))+'">'+fi("swap")+'</button></div>';
  /* Copied in: the paste box is a sheet now (vImportSheet); this page is the review. */
  else h='<div class="dhead">'+backArrow()+'<h1 class="dhead-t">'+esc(t("Check the plan"))+'</h1></div>'
   +'<p class="dsub">'+esc(t("Read from what you copied in. Tap any food to change it or swap it."))+'</p>';
  if(V.pgen&&pp){
    var how=V.pgen.how||"same";
    h+=seg({attr:"phow",label:t("Through the week"),value:how,cls:"fs-how",items:MWEEK.map(function(x){return [x[0],t(x[1])];})})
     +(V.pweek?dayStrip(V.pwd,"pwd"):'');}
  if(pp){
    /* What the PDF sets for the day, beside what the app uses now. Applied with the plan
       unless switched off. */
    var tg=V.ptargets,tk=tg?["kcal","p","c","f","water","steps"].filter(function(k){return tg[k]>0;}):[];
    if(tk.length){
      var TL={kcal:["Calories","kcal"],p:["Protein","g"],c:["Carbs","g"],f:["Fat","g"],water:["Water","L"],steps:["Steps",""]};
      var fv=function(k,v){return k==="water"?String(Math.round(v/50)*50/1000)+" L":fmtN(v)+(TL[k][1]?" "+TL[k][1]:"");};
      /* Each figure is a field: what the PDF said, to keep or to change. Water is
         typed in litres and kept in millilitres. */
      h+='<div class="tsec"><h2 class="tsec-h">'+t("Daily targets in the PDF")+'</h2></div><div class="pitg">'
       +tk.map(function(k){var cur=S.goals&&S.goals[k],same=cur===tg[k];
          var v=k==="water"?String(Math.round(tg[k]/50)*50/1000):String(tg[k]);
          return '<label class="pitg-r"><span>'+esc(t(TL[k][0]))+'</span>'
           +'<span class="pitg-v"><input id="pt_'+k+'" type="number" inputmode="decimal" step="'+(k==="water"?"0.05":"1")+'" value="'+v+'">'
           +'<em>'+esc(k==="water"?"L":TL[k][1])+'</em></span>'
           +'<i>'+(same?esc(t("as now")):cur?esc(t("now"))+' '+esc(fv(k,cur)):'')+'</i></label>';}).join("")
       +'<button class="pitg-use" role="switch" aria-checked="'+(V.papplyT!==false)+'" data-papplyt="1">'
       +'<span>'+esc(t("Use these as my daily targets"))+'</span><span class="tgl'+(V.papplyT!==false?' on':'')+'" aria-hidden="true"><i></i></span></button></div>';}
    if(!pp.length)h+='<div class="empty"><p>'+esc(t("No meals or foods were found in that text."))+'</p></div>';
    else h+=planReview(pp);}
  return h;}
/* Copy in a plan, as a sheet over the meal plan (owner, 4 Nov: a pop-up from the icon,
   not a page of its own): paste, or open a file; once read, the plan opens for review. */
function vImportSheet(){
  return '<h2>'+esc(t("Copy in a plan"))+'</h2>'
   +'<p class="pf-n">'+esc(t("Paste it from WhatsApp or Notes, open the PDF it came in, or paste the message another Bunyan user sent you. Everything is read on this phone."))+'</p>'
   +'<textarea id="pi_text" class="pitext" rows="7" spellcheck="false" placeholder="'
   +esc(t("Meal 1: 3 eggs, 2 slices toast\nMeal 2: 150g chicken, 200g rice\nMeal 3: 200g yogurt, 30g almonds"))+'">'+esc(V.pitext||"")+'</textarea>'
   +(V.pibusy?'<p class="pibusy" role="status"><span class="pispin" aria-hidden="true"></span>'+esc(t("Reading the PDF…"))+'</p>':'')
   +'<div class="piacts"><label class="btn g pifile"><input id="pi_file" type="file" accept=".pdf,application/pdf,.txt,.csv,.md,text/plain,text/csv">'
   +esc(t("Open a file"))+'</label>'
   +'<button class="btn" data-pread="1">'+esc(t("Read the plan"))+'</button></div>';}
/* The plan under review, as cards (a built plan, or one copied in): what the day comes to
   against the goals, with Another version for a built one; each meal a card of its foods,
   one tap on a food for everything that can be done to it (vPlanFood: the amount, a swap
   for something similar, removing it); lines that matched nothing, each with Find; and
   Use this plan, at the end of the plan. */
function planReview(pp){
  var g=S.goals||{},all=[],nTodo=0;
  pp.forEach(function(m){all=all.concat(m.items);nTodo+=m.todo.length;});
  var tot=sumNutrition(all);
  var h='<section class="prsum">'+daySum(tot,g)
   +(nTodo?'<p class="prtodo">'+esc(t(nTodo===1?"1 line matched no food: find it in its meal.":"{n} lines matched no food: find them in their meals.").replace("{n}",nTodo))+'</p>':'')
   +'</section>';
  pp.forEach(function(m,i){
    var mt=sumNutrition(m.items),own=m.saved?t("Your meal: {x}").replace("{x}",m.saved):m.usual?t("Your usual: {n} days in the last 4 weeks").replace("{n}",m.usual):"";
    h+='<section class="pmeal"><div class="pmeal-h">'
     +'<input id="pm_n_'+i+'" class="pmeal-n" type="text" value="'+esc(importName(m,i))+'" aria-label="'+esc(t("Meal name"))+'" autocomplete="off" spellcheck="false">'
     +(own?'<span class="pmeal-own" role="img" aria-label="'+esc(own)+'">'+fi("star")+'</span>':'')
     +'<span class="pmeal-k num">'+fmtN(mt.kcal)+'</span>'
     +'<button class="pmeal-x" data-piadd="'+i+'" aria-label="'+esc(t("Add food")+", "+importName(m,i))+'">'+PLUS+'</button>'
     +'<button class="pmeal-x" data-pmrm="'+i+'" aria-label="'+esc(t("Remove")+" "+importName(m,i))+'">'+XSVG+'</button></div>'
     /* Each food its photograph, a tap on it changes it. */
     +'<div class="pmfs">'+m.items.map(function(it,j){return '<button class="pmrow" data-pfood="'+i+'|'+j+'" aria-label="'+esc(foodName(it)+", "+tl(it.label||"")+", "+fmtN(it.kcal)+tu(" kcal"))+'">'+foodPic(foodOfItem(it))
       +'<b>'+esc(dishName(it))+'</b><small>'+nums(tl(it.label||""))+(it.note?' <span class="plist-note">'+esc(it.note)+'</span>':'')+'</small></button>';}).join("")
     +'</div>'
     +m.todo.map(function(raw,j){return '<div class="pmrow miss"><span class="pmrow-t"><b>'+esc(raw)+'</b><span>'+esc(t("Not matched yet"))+'</span></span>'
       +'<button class="btn sm g" data-pifind="'+i+'|'+j+'">'+esc(t("Find"))+'</button>'
       +'<button class="pmeal-x" data-pidrop="'+i+'|'+j+'" aria-label="'+esc(t("Remove")+" "+raw)+'">'+XSVG+'</button></div>';}).join("")+'</section>';});
  /* A plan with no food in it is not one to use: it would take the place of theirs. */
  return h+(all.length||nTodo?'<div class="prcta">'+goBtn('data-puse="1"',esc(t("Use this plan")),"check")+'</div>':'');}
/* One food of the plan under review, in a sheet: its numbers; change the amount or take
   it out; and foods that could take its place — the same calories, closest in protein,
   carbs and fat, within the diet and the foods left out (engine/mealplan.js
   similarFoods) — one tap each. */
function vPlanFood(){
  var a=V.sd||{},m=V.pparse&&V.pparse[a.i],it=m&&m.items[a.j];
  if(!it)return '<p class="tiny">'+esc(t("This food is no longer in the plan."))+'</p>';
  var fig=function(x){return '<span class="num">'+x+'</span>';};
  var pref=Object.assign({},V.pgen||offerTo(S.prefs,S.profile),{mine:S.myFoods||[]});if(V.pgen)pref.avoid=(pref.avoid||[]).concat(drinksOut(S.profile));
  var alts=similarFoods(it,pref,6);
  var h='<h2>'+esc(foodName(it))+'</h2>'
   +'<p class="pf-n">'+esc(tl(it.label||""))+' · '+fig(fmtN(it.kcal)+tu(" kcal")+'')+' · '+esc(t("P"))+' '+fig(r1(it.p)+tu("g")+'')+' · '+esc(t("C"))+' '+fig(r1(it.c)+tu("g")+'')+' · '+esc(t("F"))+' '+fig(r1(it.f)+tu("g")+'')+'</p>'
   +'<div class="pf-acts"><button class="btn g" data-editfood="imp|'+a.i+'|'+a.j+'"'+(it.grams?'':' disabled')+'>'+esc(t("Change amount"))+'</button>'
   +'<button class="btn g" data-pfoodrm="1">'+esc(t("Remove"))+'</button></div>'
   +'<div class="tsec"><h3 class="tsec-h">'+esc(t("Swap for something similar"))+'</h3></div>'
   +'<p class="pf-s">'+esc(t("Same calories, closest in protein, carbs and fat."))+'</p>';
  if(!alts.length)return h+'<p class="tiny">'+esc(t("Nothing in the food list is close enough."))+'</p>';
  return h+'<div class="pf-alts">'+alts.map(function(x){var n=x.item,dp=Math.round(n.p-it.p);
    return '<button class="pf-alt" data-pswapto="'+a.i+'|'+a.j+'|'+esc(x.food.id)+'|'+x.grams+'">'
     +'<span class="pmrow-t"><b>'+esc(foodName(n))+'</b><span>'+esc(tl(n.label))+' · '+fig(fmtN(n.kcal)+tu(" kcal")+'')+'</span></span>'
     +'<span class="pf-p">'+fig(r1(n.p)+tu(" g")+'')+'<small>'+esc(t("protein"))+(dp?' '+fig((dp>0?"+":"−")+Math.abs(dp)):'')+'</small></span></button>';}).join("")+'</div>';}
/* What an imported meal will be called in the app: one of the four named meals in
   the language of the app, a numbered meal by its place, otherwise its own heading. */
/* A meal the plan numbered keeps its number: a plan's Meal 3 after its snack is still
   Meal 3, not the fourth meal of the day. */

export {mealPics, EVERY, MWEEK, onPlan, planKey, oneSays, slotMenu, pswaps, mealIdeasSheet, swapKey, foodSub, glassUnit, mealMenu, planMenu, waterSheet, savedById, vFood, vImportSheet, vPutMeal, vMyFoods, vPlan, vPlanFood};
