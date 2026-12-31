/* Bunyan — food
   Food: the day, its meals and water, adding food every way (search, scan, typing a
   meal, by hand), the meal plan and a plan brought in, saved meals and your own foods,
   and the targets. */
import {loadChat} from "../chatload.js";
import {foodCam} from "../newex.js";
import {day} from "../../data/splits.js";
import {addItems, macroKcal, macroTargets} from "../../engine/formulas.js";
import {wdName} from "../../engine/schedule.js";
import {daysKept, isWeek, ownPlanOf, sameDaily, wdOf, importName, mealName, mealSlots, mealStyle, eatenAt, leftFor, leftOn, newSlot, ownPlanFor, ownSlot, ownSlots, planFor, planOf, setStyle, slotOf} from "../../engine/meals.js";
import {FOODDB, foodById, foodName, gramsFor, isMeasure, loadFoods, lookupBarcode, normBarcode, nutritionFor, offSearch, parseFoodInput, recalcItem, rememberBarcode, resolveItem, roundUnit, toLogItem, UNIT_STEP, unitKey, unitLabel} from "../../engine/nutrition.js";
import {parsePlan} from "../../engine/planparse.js";
import {t, tl} from "../../i18n/dict.js";
import {startScan} from "../../scan.js";
import {dayRec, S, saveDB} from "../../state.js";
import {toDisp, toKg} from "../../units.js";
import {num, r1, today, uid} from "../../util.js";
import {ACT, askConfirm, askText, closeSheet, openSheet, scaleItem, val} from "../actions.js";
import {isReduced, leave} from "../motion.js";
import {slideMid} from "../plate.js";
import {goBack, pushNav} from "../nav.js";
import {render} from "../render.js";
import {curDate, mealNow, play, tap, toast, V} from "../view.js";
import {itemOf, matching} from "../../engine/mealplan.js";
import {fitCh, pickAmount, servs} from "../views/addfood.js";
import {onPlan, planKey, oneSays, pswaps, savedById, swapKey} from "../views/food.js";
import {isShared, LENT, pcAfter, readPlan, slotsFrom, slotsFromWeek, toReview, topOfResults, withNotes} from "./common.js";
import {has, key, on} from "./registry.js";

/* Logs one food to the add-food sheet's meal and closes it. The single path for the
   servings screen, the + beside a result, an Open Food Facts result and the
   frequent-food pills — which all had, or would have had, their own copy. With no
   sheet open (the dashboard's pills) the meal is the time of day's. */
function logFood(food,grams,label,stay){
  var meal=(V.sheet==="addfood"&&V.sd&&V.sd.meal)||mealNow(),n=nutritionFor(food,grams);
  if(food.pk&&food.bc)rememberBarcode(food.bc,food);
  var dd=curDate(),put=Object.assign({fid:food.id,n:food.n,label:label,grams:grams,src:food.src||"db",
    kcal:n.kcal,p:n.p,c:n.c,f:n.f,fib:n.fib},food.pk?{pk:food.pk}:null),day=!intoPlan(),sd=V.sd||{},un=day?null:sd.pone?putBack(sd.pone.id,sd.pone.d):sd.plan?putBack(sd.plan,planKey()):null,where=addTo(meal,[put]);
  /* From the list's +, the list stays open with a tick on the food, so several take one
     tap each; the tick takes it back (key "unadd"). */
  if(stay&&day&&V.sheet==="addfood"){V.food=V.food||{mode:"search",tab:"search",sq:"",q:"",items:null,edit:-1};(V.food.added=V.food.added||{})[food.id]=meal;V.tab="food";render();play("set");return;}
  if(V.sheet)closeSheet();
  if(day)V.tab="food";render();play("set");
  toast(foodName(food)+" "+t("added to")+" "+where+".",day?function(){
    var l=((S.days[dd]||{}).meals||{})[meal],i=l?l.items.lastIndexOf(put):-1;if(i<0&&l)l.items.forEach(function(x,k){if(x.at===put.at&&x.fid===put.fid)i=k;});
    if(i>=0){l.items.splice(i,1);if(!l.items.length)l.done=false;saveDB();render();}}:un);}
/* Where an add from the sheet lands: the day's meal, or — when the sheet was opened
   from a saved meal in My Foods — that saved meal, in the same amounts. Returns the
   name the toast should say. */
/* A planned food's page is for one date, or for the plan itself (V.pitem.every): what is planned there,
   the same made real for a change, and what puts it back. */
function whenOf(o){return o&&o.every?planKey():curDate();}
function heldAt(id,d){return onPlan(d)?ownPlanOf(id,d):ownPlanFor(id,d,dayRec(d)).items;}
function holdAt(id,d,items){var l=heldAt(id,d);l.length=0;items.forEach(function(x){l.push(x);});}
/* One change to what is planned, kept: for every day, a day already changed keeps its own (engine/meals.js). */
function change(id,d,fn){var kept=onPlan(d)?daysKept(id,today()):null;fn();if(kept)kept();saveDB();}
function putBack(id,d){
  var j=function(x){return x?JSON.parse(JSON.stringify(x)):null;},ev=onPlan(d),o0=ev?ownSlot(id)||{}:dayRec(d),w=j(o0.plan),wk=ev?j(o0.week):null;
  return function(){
    var to=ev?ownSlot(id):dayRec(d);if(!to)return;
    change(id,d,function(){if(w)to.plan=w;else delete to.plan;if(ev){if(wk)to.week=wk;else delete to.week;}});
    /* On the food's own page still: its amount is counted from what is there now. */
    var o=V.pitem,it=o&&o.id===id&&o.pk?planFor(id,d)[o.i]:null;if(it)o.pk=pickFor(o.pk.food,it);
    render();};}
/* The add-food sheet is filling a plan (a saved meal, a meal's plan, an import under
   review) rather than the day: those live in Coach, and the sheet closes back onto them. */
function intoPlan(){
  return !!(V.sheet==="addfood"&&V.sd&&(V.sd.into||V.sd.plan||V.sd.pone||(V.sd.pimp!=null&&V.pparse)));}
function addTo(meal,items,d){
  /* Into a meal of a plan still being imported (the review screen's draft). Found from
     a line that matched nothing, the line is crossed off as it is found. */
  if(V.sheet==="addfood"&&V.sd&&V.sd.pimp!=null&&V.pparse){
    var pm=V.pparse[+V.sd.pimp];
    if(pm){pm.items=pm.items.concat(items);
      if(V.sd.ptodo!=null){pm.todo.splice(+V.sd.ptodo,1);V.sd.ptodo=null;}
      return importName(pm,+V.sd.pimp);}}
  /* In place of one planned food, that day (key "pfindone"). */
  var po=V.sheet==="addfood"&&V.sd&&V.sd.pone;
  if(po){change(po.id,po.d,function(){var pc=heldAt(po.id,po.d);pc.splice.apply(pc,[po.i,1].concat(items));});
    /* Its page is done with: back to the meal, as after any swap, or the first Back would show the meal again. */
    if(V.pitem){V.pitem=null;setTimeout(function(){if(!V.sheet)goBack();},0);}
    V.sd.pone={id:po.id,i:po.i+items.length-1,d:po.d};saveDB();return mealName(po.id);}
  var into=V.sheet==="addfood"&&V.sd&&V.sd.into?savedById(V.sd.into):null;
  if(into){items.forEach(function(i){into.items.push(i);});saveDB();return into.name;}
  /* Into a meal's plan, from Food → Plan. Found from a line an import could not match,
     the line is crossed off as it is found. */
  var plan=V.sheet==="addfood"&&V.sd&&V.sd.plan?ownSlot(V.sd.plan):null;
  if(plan){
    change(plan.id,planKey(),function(){var l=heldAt(plan.id,planKey());items.forEach(function(x){l.push(x);});});
    if(V.sd.todo!=null&&plan.todo){plan.todo.splice(+V.sd.todo,1);if(!plan.todo.length)delete plan.todo;V.sd.todo=null;}
    saveDB();return t("the plan for")+" "+mealName(plan.id);}
  addItems(meal,items,d||curDate());return mealName(meal);}
/* ---- a food already in a list, its amount changed -----------------------------
   A saved meal being built, a meal's plan, a logged meal, a plan under import review:
   tapping a food in any of them opens it again on the servings screen, in the amount
   it has, and Update puts the new amount in its place. No delete and add again.

   Where it is: {k:"saved"|"plan"|"day"|"imp", id, i, d}. "day" carries the date it was
   tapped on; "imp" is the review draft, which is saved only when the plan is used. */
function itemAt(w){
  if(!w)return null;
  if(w.k==="saved"){var sm=savedById(w.id);return sm&&(sm.items||[])[w.i]||null;}
  if(w.k==="plan")return ownPlanOf(w.id,planKey())[w.i]||null;
  if(w.k==="pday")return planFor(w.id,w.d)[w.i]||null;
  if(w.k==="day"){var dm=dayRec(w.d).meals[w.id];return dm&&(dm.items||[])[w.i]||null;}
  if(w.k==="imp"){var pm=V.pparse&&V.pparse[+w.id];return pm&&pm.items[w.i]||null;}
  return null;}
function whereOf(D){
  var p=String(D||"").split("|"),k=p[0],i=+p[p.length-1],id=p.slice(1,-1).join("|");
  return {k:k,id:k==="imp"?+id:id,i:i,d:curDate()};}
/* The servings screen as it was when the food was added: a count of one of its
   servings ("2 × slice"), an amount in a unit ("330 ml"), or else its grams. */
function pickFor(food,it){
  var lb=String(it.label||""),sv=servs(food),m=/^(\d+(?:\.\d+)?) × (.+)$/.exec(lb);
  /* As typed when it was made: "1 plate". */
  for(var s0=0;s0<sv.length;s0++)if(sv[s0][0]===lb)return {food:food,si:s0,n:1,u:null,amt:null};
  if(m){for(var si=0;si<sv.length;si++)if(sv[si][0]===m[2])return {food:food,si:si,n:+m[1],u:null,amt:null};}
  var mu=/^(\d+(?:\.\d+)?) (.+)$/.exec(lb);
  if(mu)for(var uk in UNIT_STEP)if(unitLabel(uk,+mu[1])===mu[2]&&(uk!=="g"||true))return {food:food,si:0,n:1,u:uk,amt:+mu[1]};
  return {food:food,si:0,n:1,u:"g",amt:Math.round(it.grams||100)};}
function editAmount(w){
  var it=itemAt(w);if(!it)return;
  loadFoods(function(){
    var f=it.fid?foodById(it.fid):null;
    /* Nothing to measure it through (a food typed in by hand, or one no longer in the
       database): the amount in grams, scaled from what was stored. */
    if(!f){
      /* No weight was given with it either: grams would change the words and not the figures (31 Dec). Its calories are asked. */
      if(!(it.grams>0)){askText({title:it.n,label:t("Calories"),numeric:true,value:Math.round(it.kcal||0)||"",cta:t("Save"),act:"editkcalw",data:w});return;}
      askText({title:it.n,label:t("Grams"),numeric:true,value:Math.round(it.grams||0)||"",
        body:t("Everything recalculates from the amount."),cta:t("Save"),act:"editgramsw",data:w});
      return;}
    var pk=pickFor(f,it);pk.more=false;pk.from=null;pk.edit=w;
    V.food={mode:"detail",tab:"search",sq:"",q:"",items:null,edit:-1,pick:pk};
    openSheet("addfood",{meal:w.k==="day"?w.id:mealNow(),editing:1});});}
function setAmount(it,food,g,label){
  var n=nutritionFor(food,g);
  it.grams=g;it.label=label;it.kcal=n.kcal;it.p=n.p;it.c=n.c;it.f=n.f;it.fib=n.fib;}

/* ---- barcodes ----------------------------------------------------------- */
/* Scanning and typing converge here, so both behave identically from this point on.
   Order matters: anything scanned before resolves with no network at all. */
function onBarcode(code){
  code=normBarcode(code);
  if(!code){toast(t("That barcode could not be read."));return;}
  if(V.sheet!=="addfood")openSheet("addfood",{meal:(V.sd&&V.sd.meal)||mealNow()});
  if(!V.food)V.food={mode:"search",tab:"search",sq:"",q:"",items:null,edit:-1};
  /* The camera is in the search field now, so a lookup runs on the search screen and
     its busy and failed states show there. */
  V.food.mode="search";V.food.busy=true;V.food.bcFail=false;render();
  lookupBarcode(code,function(food,failed,local){
    V.food.busy=false;
    if(failed){
      V.food.bcFail=code;render();
      toast(t("Could not reach the food database."));return;}
    if(!food){
      /* Not a failure of the scan: the product simply is not in the database. Hand
         the barcode to manual entry so saving it teaches this device. */
      render();
      toast(t("That product is not in the database yet."));
      openSheet("manual",{name:"",bc:code,meal:(V.sd&&V.sd.meal)||mealNow()});return;}
    /* A scanned packet is one product, which is exactly what the servings screen is
       for. It used to be pushed into the Quick Add list with grams set to the whole
       object gramsFor() returns — {g:100,label:"100 g"} rather than 100 — so the card
       read "NaN g" and the log stored an object as the weight. */
    V.food.pick={food:food,si:0,n:1,u:null,amt:null,more:false,from:"search"};
    V.food.mode="detail";
    saveDB();render();
    play("set");
    toast(food.n+(local?" · "+t("remembered on this device"):""));
  });
}

function openBarcodePrompt(){
  askText({title:t("Enter barcode"),label:t("Barcode"),
    body:t("The digits printed under the bars on the packet."),
    ph:"5000112637922",numeric:true,cta:t("Look it up"),act:"barcode"});
}

/* What this module answers. app.js calls register() once, at boot, in the order
   the branches are tried in (see registry.js). */
function register(){
  /* The timed food note, hidden for today on Training and Food (owner, 24 Nov), with
     Undo; it is back tomorrow (js/engine/head.js fuelOn). */
  key("noteoff",function(D){var id=D.noteoff,w=/^w:/.test(id),f=w?"weekHide":"fuelHide",was=S[f];S[f]=w?{k:id.slice(2),d:today()}:today();saveDB();render();
    toast(t("Dismissed."),function(){if(was)S[f]=was;else delete S[f];saveDB();render();});return;});
  key("fuelhide",function(){var was=S.fuelHide||null;S.fuelHide=today();saveDB();render();
    toast(t("Hidden for today. It's back tomorrow."),function(){if(was)S.fuelHide=was;else delete S.fuelHide;saveDB();render();});return;});
  LENT.logFood=logFood;
  /* Deleting a progress photo. Asked first: the photo is on this phone only, so there
     is nothing to undo from. */
  /* A meal of the day, added or renamed from Food → Plan. A blank name numbers it by its
     place; a name that is just what it would be called anyway is not stored, so a
     numbered meal keeps renumbering itself when the meals around it move. */
  /* Create a meal (owner, 4 Nov: one way to make a meal, in place of Build your own meal):
     named, then straight into it to add its foods. */
  ACT.addslot=function(name){var ns=newSlot(name);saveDB();pushNav();V.tab="food";V.pslot=ns.id;render();window.scrollTo(0,0);};
  ACT.renameslot=function(name,id){
    var x=ownSlot(id);if(!x)return;
    name=String(name||"").trim();delete x.name;
    if(name&&name!==mealName(id))x.name=name;
    saveDB();render();};
  ACT.barcode=function(v){ onBarcode(v); };
  ACT.editkcalw=function(v,w){
    var k=num(v,0),it=itemAt(w);if(!it||k<=0)return;
    var by=it.kcal>0?k/it.kcal:1;["p","c","f","fib"].forEach(function(m){it[m]=r1((it[m]||0)*by);});it.kcal=Math.round(k);
    if(w.k!=="imp")saveDB();render();};
  ACT.editgramsw=function(v,w){
    var g=num(v,0);
    if(g<=0){toast(t("Enter a number of grams."));return;}
    var it=itemAt(w);if(!it)return;
    scaleItem(it,g);if(w.k!=="imp")saveDB();render();};
  key("frange",function(D){V.frange=+D.frange;render();return;});
  key("clearfq",function(){if(V.food)V.food.sq="";render();topOfResults();var fq0=document.getElementById("fq");if(fq0)fq0.focus();return;});
  /* One meal of the day, on its own screen. */
  /* One planned food's page (views/food.js vPlanned), and what is done there: all of it to that day's
     own copy of the meal (engine/meals.js ownPlanFor), with Undo. */
  key("pitem",function(D){var p=D.pitem.split("|"),i=+p.pop(),id=p.join("|");
    loadFoods(function(){var ev=!!V.pslot,it=planFor(id,ev?planKey():curDate())[i];if(!it)return;
      var f=it.fid?foodById(it.fid):null;
      pushNav();V.pitem={id:id,i:i,every:ev,base:Object.assign({},it),pk:f&&num(it.grams)>0?pickFor(f,it):null};render();window.scrollTo(0,0);});return;});
  function dayPlanDo(fn,msg){
    var o=V.pitem,d=whenOf(o),un=putBack(o.id,d);
    change(o.id,d,function(){fn(heldAt(o.id,d),o.i);});goBack();play("set");toast(msg,un);}
  /* A step on the amount touches the amount's own line, nothing else. */
  key("pstep",function(D){var o=V.pitem,k=+D.pstep,pk=o&&o.pk;if(!pk)return;
    if(pk.u){var st=UNIT_STEP[pk.u];pk.amt=Math.max(st,Math.round((pk.amt+k*st)*100)/100);}
    else{var s1=k<0?(pk.n>1?1:.5):(pk.n<1?.5:1);pk.n=Math.max(.5,Math.round((pk.n+k*s1)*2)/2);}
    var am=pickAmount(pk),d=whenOf(o),it=heldAt(o.id,d)[o.i],a=document.getElementById("po_a"),b=document.getElementById("po_n");if(!it)return;
    if(o.every&&!o.un)o.un=putBack(o.id,d);
    /* Kept as it is tapped: no Save to look for, and "Back to my plan" on the meal undoes the day. */
    change(o.id,d,function(){setAmount(it,pk.food,am.g,am.label);});
    /* Every day has no "Back to my plan": one Undo for all the taps of this visit. */
    if(o.every)toast(t(isWeek()?"{f}: now {a}.":"{f}: now {a}, every day.").replace("{f}",foodName(it)).replace("{a}",tl(am.label)),function(){var u=o.un;o.un=null;if(u)u();});
    if(!a||!b){render();return;}
    a.textContent=tl(am.label);b.innerHTML=oneSays(it);
    var m=document.querySelector('[data-pstep="-1"]');if(m)m.disabled=pk.u?pk.amt<=UNIT_STEP[pk.u]:pk.n<=.5;return;});
  key("pinst",function(D){var o=V.pitem,d=whenOf(o),it=o&&planFor(o.id,d)[o.i];if(!it)return;var g=pswaps(o.base||it,o.id,d),x=g.yours.concat(g.close,g.more).filter(function(y){return swapKey(y)===D.pinst;})[0];if(!x)return;
    dayPlanDo(function(l,i){l.splice.apply(l,[i,1].concat(x.items));},t("{b} instead of {a}.").replace("{b}",x.items.map(foodName).join(" + ")).replace("{a}",foodName(it)));return;});
  key("mealideas",function(D){var id=D.mealideas,d=V.pslot===id?planKey():curDate();
    /* With the food list in: opened first thing, there was none, and nothing to swap with (4.88, owner). */
    /* The chat first: its parts lean on each other, and one of them fetched on its own set them up in the wrong
       order, which left the swap and the chat itself broken until the app was closed. */
    loadChat().then(function(){return import("../answers/ans-meal.js");}).then(function(m){loadFoods(function(){if((onPlan(d)?V.pslot:V.meal)!==id||V.sheet)return;if(!FOODDB||!FOODDB.length){toast(t("The food list did not open. Check the connection and try again."));return;}var g=m.mealsFor(id,d);openSheet("mealideas",{meal:id,d:d,g:g,l:g?g.next(6):[]});});}).catch(function(){});return;});
  /* The next six under them, for as long as there are any. */
  key("mealmore",function(){var q=V.sd||{};if(!q.g)return;q.l=(q.l||[]).concat(q.g.next(6));render();return;});
  key("mealpick",function(D){var q=V.sd||{},x=(q.l||[])[+D.mealpick];if(!x)return;
    var un=putBack(q.meal,q.d);change(q.meal,q.d,function(){holdAt(q.meal,q.d,x.items);});closeSheet();render();play("set");
    toast(t(onPlan(q.d)?"{m} changed in your plan.":"{m} changed for this day.").replace("{m}",mealName(q.meal)),un);return;});
  key("pskip",function(){var o=V.pitem,it=o&&planFor(o.id,whenOf(o))[o.i];if(!it)return;
    dayPlanDo(function(l,i){l.splice(i,1);},t(o.every?"{f} taken out of your plan.":"{f} skipped.").replace("{f}",foodName(it)));return;});
  /* Any food at all, from the search every add uses: it takes this one's place (addTo). */
  key("pfindone",function(){var o=V.pitem;if(!o)return;
    V.food={mode:"search",tab:"search",sq:"",q:"",items:null,edit:-1};openSheet("addfood",{meal:o.id,pone:{id:o.id,i:o.i,d:whenOf(o),it:o.base||planFor(o.id,whenOf(o))[o.i]}});return;});
  /* The day's meal made the plan's, or let go. */
  key("pkeep",function(D){var d=curDate(),r=dayRec(d),sl=ownSlot(D.pkeep);if(!sl)return;
    /* The plan's one day, or that weekday where each has its own. */
    var wp=JSON.parse(JSON.stringify(r.plan||{})),un=putBack(D.pkeep,planKey()),was=isWeek()?wdOf(d):0,mine=JSON.parse(JSON.stringify(planFor(D.pkeep,d)));
    if(was){V.pday=was;un=putBack(D.pkeep,was);}
    delete r.plan[D.pkeep];change(D.pkeep,was||"every",function(){holdAt(D.pkeep,was||"every",mine);});render();
    toast(was?t("Your plan has it every {d} now.").replace("{d}",wdName(was,true)):t("Your plan has it every day now."),function(){un();dayRec(d).plan=wp;saveDB();render();});return;});
  /* The day of the plan on show, and one day's meals (or one meal) made every day's. */
  key("pday",function(D){V.pday=+D.pday;render();return;});
  key("psame",function(D){if(V.sheet)closeSheet();
    var all=D.psame==="all",id=all?null:D.psame,k=planKey(),was=JSON.parse(JSON.stringify(S.mealSlots||[]));
    var kept=ownSlots().map(function(x){return daysKept(x.id,today());});
    sameDaily(k,id);kept.forEach(function(f){f();});saveDB();render();play("set");
    toast(all?t("{d}'s meals are every day's now.").replace("{d}",wdName(k,true)):t("{m} is the same every day now.").replace("{m}",mealName(id)),function(){
      var kp=ownSlots().map(function(x){return daysKept(x.id,today());});S.mealSlots=was;kp.forEach(function(f){f();});saveDB();render();});return;});
  key("pback",function(D){var d=curDate(),r=dayRec(d);if(!r.plan)return;var wp=JSON.parse(JSON.stringify(r.plan));delete r.plan[D.pback];saveDB();render();
    toast(t("Back to your plan."),function(){dayRec(d).plan=wp;saveDB();render();});return;});
  /* The circle's next number, the one before (a swipe back, app.js), or a macro by its arc, and off again. */
  key("mpick",function(D){
    var g=S.goals||{},l=[null].concat(["p","c","f"].filter(function(k){return V.meal||V.pslot||num(g[k])>0;})),i=Math.max(0,l.indexOf(V.fpick||null)),d=D.mpick==="prev"?-1:1;
    V.fpick=D.mpick==="next"||D.mpick==="prev"?l[(i+d+l.length)%l.length]:V.fpick===D.mpick?null:D.mpick;
    render();slideMid(document.querySelector("#app .dp-p"),document.documentElement.getAttribute("dir")==="rtl"?-d:d,isReduced());tap("light");return;});
  key("meal",function(D){if(V.meal===D.meal)return;pushNav();V.pitem=null;V.meal=D.meal;render();return;});
  key("water",function(D){
    /* Home writes to today explicitly; Food writes to the date it is browsing. */
    var r2=dayRec(D.wdate||curDate());r2.water=Math.max(0,r2.water+ +D.water);saveDB();render();return;});
  /* A tapped glass sets the day outright, so the glass that filled also empties it. */
  has("wset",function(D){
    dayRec(curDate()).water=Math.max(0,+D.wset);saveDB();render();return;});
  /* ---------------- food ---------------- */
  key("addfood",function(D){
    loadFoods(function(){
      V.food={mode:"search",tab:"search",sq:"",q:"",items:null,edit:-1};
      openSheet("addfood",{meal:D.addfood});});
    return;});
  key("parse",function(){
    var q6=val("nlq").trim();
    if(!q6){toast(t("Type what you ate first."));return;}
    /* Updated in place. This used to replace V.food outright, which was harmless while
       it held nothing else; it now holds the mode and the search tab as well. */
    V.food.q=q6;V.food.items=parseFoodInput(q6).map(resolveItem);V.food.mode="quick";
    V.food.edit=-1;V.food.busy=false;V.food.offline=false;V.food.noresult=false;
    render();return;});
  /* A kind of food in the library: its first rows, under the kinds. */
  key("foodkind",function(D){
    if(!V.food)return;
    V.food.kind=D.foodkind;render();
    var sb=document.querySelector("#sheet .srch-body"),l=sb&&sb.querySelector(".fs-lib");if(!l)return;
    var y=sb.scrollTop+l.getBoundingClientRect().top-sb.getBoundingClientRect().top;if(sb.scrollTop>y)sb.scrollTop=y;return;});
  key("foodown",function(){if(!V.food)return;V.food.own=!V.food.own;render();topOfResults();return;});
  key("fmode",function(D){V.food.mode=D.fmode;render();return;});
  has("fback",function(){V.food.mode=(V.food.pick&&V.food.pick.from)||"search";render();var sb=document.querySelector("#sheet .srch-body");if(sb&&V.food.y)sb.scrollTop=V.food.y;return;});
  key("ftab",function(D){V.food.tab=D.ftab;render();return;});
  on(function(D){return D.fpick||D.fpickoff!==undefined||D.fpickbr!==undefined;},function(D){
    var fp=D.fpick?foodById(D.fpick)
                  :D.fpickbr!==undefined?(V.food.br&&V.food.br.list[+D.fpickbr]):(V.food.off&&V.food.off.list[+D.fpickoff]);
    if(!fp)return;
    /* Where the list was, to come back to. */
    var sb0=document.querySelector("#sheet .srch-body");V.food.y=sb0?sb0.scrollTop:0;
    /* u/amt: a measure picked from the chooser (ml, L, oz…) and the amount in it.
       Null means the amount is a count of the serving at si. */
    V.food.pick={food:fp,si:0,n:1,u:null,amt:null,more:false,
                 from:V.food.mode==="detail"?"search":V.food.mode};
    /* In a planned food's place it opens at the amount that matches it. */
    var pw=V.sheet==="addfood"&&V.sd&&V.sd.pone&&V.sd.pone.it,pm=pw&&matching(fp,pw);
    if(pm){var pk=V.food.pick,sv=servs(fp),hit=-1;sv.forEach(function(x,i){var k=pm.grams/x[1];if(hit<0&&x[1]>0&&!/^\d/.test(x[0])&&Math.abs(k*2-Math.round(k*2))<.04)hit=i;});
      if(hit>=0){pk.si=hit;pk.n=Math.round(pm.grams/sv[hit][1]*2)/2;}else{pk.u="g";pk.amt=pm.grams;}}
    V.food.mode="detail";render();return;});
  /* Whole servings, with a half below one — "3 eggs" is two taps, not five. A
     measure steps by its own unit's step instead: 50 ml, a quarter litre. */
  key("fcount",function(D){
    var pk=V.food.pick;if(!pk)return;
    var up=+D.fcount>0;
    if(pk.u){
      var stp=UNIT_STEP[pk.u];
      pk.amt=Math.max(stp,roundUnit(pk.u,(up?Math.floor:Math.ceil)(pk.amt/stp+(up?1e-9:-1e-9))*stp+(up?stp:-stp)));
      /* The redraw leaves a focused field alone, and a tap on + or − does not take the
         focus on a phone: after typing, the box kept the typed figure. Set it here. */
      var fa=document.getElementById("afamt");
      if(fa){fa.value=String(pk.amt);fa.style.width=fitCh(pk.amt,"0")+"ch";}
    }else pk.n=up?(pk.n<1?1:pk.n+1):(pk.n>1?pk.n-1:0.5);
    render();return;});
  has("fmore",function(){V.food.pick.more=!V.food.pick.more;render();return;});
  /* How to make it: its own page over the amount's (0: back), or a sheet over a planned food's. */
  function howTo(then){import("../howto.js").then(function(m){then(m.howHtml);}).catch(function(){toast(t("That could not be opened. Try again."));});}
  key("fhow",function(D){var ph=V.food.pick;if(D.fhow==="0"){ph.how=null;render();return;}
    howTo(function(view){if(V.food&&V.food.pick===ph){ph.how={view:view,step:0};render();var sh=document.getElementById("sheet");if(sh)sh.scrollTop=0;}});return;});
  key("pmake",function(){var po=V.pitem,it=po&&planFor(po.id,whenOf(po))[po.i],f=it&&foodById(it.fid);if(!f||!f.r)return;
    howTo(function(view){if(V.pitem===po)openSheet("howto",{view:view,f:f,g:num(it.grams)||f.s[0][1],step:0});});return;});
  /* From the coach: a food by its name. */
  key("makeit",function(D){loadFoods(function(){var f=foodById(D.makeit);if(f&&f.r)howTo(function(view){openSheet("howto",{view:view,f:f,g:f.s[0][1],step:0});});});return;});
  key("hownext",function(D){var own=V.sheet==="howto",o=own?V.sd:V.food&&V.food.pick&&V.food.pick.how;if(!o)return;
    if(D.hownext!=="end"){o.step=+D.hownext;render();tap("light");return;}
    if(own)closeSheet();else{V.food.pick.how=null;render();}return;});
  key("editfood",function(D){editAmount(whereOf(D.editfood));return;});
  has("fupdate",function(){
    var pk=V.food&&V.food.pick,w=pk&&pk.edit;if(!w)return;
    var am=pickAmount(pk);
    if(!(am.g>0)){toast(t("Enter an amount first."));return;}
    if(w.k==="pday")ownPlanFor(w.id,w.d,dayRec(w.d));
    var it=itemAt(w),wd=w.k==="plan"?planKey():w.k==="pday"?w.d:null,un=it&&wd?putBack(w.id,wd):null;
    if(it){if(wd)change(w.id,wd,function(){setAmount(it,pk.food,am.g,am.label);});else setAmount(it,pk.food,am.g,am.label);if((w.k==="pday"||w.k==="plan")&&V.pitem)V.pitem.pk=pickFor(pk.food,it);if(w.k!=="imp")saveDB();}
    closeSheet();render();play("set");
    if(it)toast(t("{f}: now {a}.").replace("{f}",foodName(it)).replace("{a}",tl(am.label)),un);
    return;});
  has("faddpick",function(){
    var pk2=V.food.pick,am2=pickAmount(pk2);
    if(!(am2.g>0)){toast(t("Enter an amount first."));return;}
    logFood(pk2.food,am2.g,am2.label);return;});
  has("faddbr",function(D){
    var fb=V.food.br&&V.food.br.list[+D.faddbr];if(!fb)return;
    var sb=servs(fb)[0];logFood(fb,sb[1],"1 × "+sb[0],true);return;});
  has("fadd1off",function(D){
    var fo=V.food.off&&V.food.off.list[+D.fadd1off];if(!fo)return;
    var so=servs(fo)[0];logFood(fo,so[1],"1 × "+so[0],true);return;});
  has("fedit",function(D){V.food.edit=V.food.edit===+D.fedit?-1:+D.fedit;render();return;});
  /* Puts the cursor on the phrase that was not understood, so more can be typed about
     it and the whole line parsed again. */
  has("adddetail",function(D){
    var ta=document.getElementById("nlq");if(!ta)return;
    var at=ta.value.indexOf(D.adddetail);
    ta.focus();
    if(at>=0)ta.setSelectionRange(at+D.adddetail.length,at+D.adddetail.length);
    toast(t("Add the brand, a serving size or what is in it, then Find it again."));
    return;});
  /* Open Food Facts from the search screen: its results list beside the local ones.
     The Quick Add screen has its own path (data-online), which slots a result into the
     parsed meal instead. */
  has("offq",function(){
    var oq=(V.food.sq||"").trim();if(!oq)return;
    V.food.offBusy=true;V.food.offFail=false;render();
    offSearch(oq,function(found,failed){
      V.food.offBusy=false;
      if(failed)V.food.offFail=true;
      else V.food.off={q:oq,list:found||[]};
      render();});
    return;});
  key("bc",function(D){onBarcode(D.bc);return;});
  has("fbackadd",function(){openSheet("addfood",{meal:(V.sd&&V.sd.meal)||mealNow()});return;});
  key("qty",function(D){
    /* A step this worked out and then never used: every tap moved the amount by one,
       so "300 ml milk" went to 301 ml and "200g chicken" to 201 g. A measure now
       steps by its unit's own step; a count steps as the servings screen does. */
    var pr6=D.qty.split("|"),it6=V.food.items[+pr6[0]];if(!it6)return;
    var k6=unitKey(it6.parsed.unit),dir6=+pr6[1];
    var cur6=it6.parsed.qty==null?1:it6.parsed.qty;
    if(isMeasure(k6)){
      var st6=UNIT_STEP[k6];
      it6.parsed.qty=Math.max(st6,roundUnit(k6,(dir6>0?Math.floor:Math.ceil)(cur6/st6+(dir6>0?1e-9:-1e-9))*st6+dir6*st6));
    }else it6.parsed.qty=dir6>0?(cur6<1?1:cur6+1):(cur6>1?cur6-1:0.5);
    recalcItem(it6);render();return;});
  key("gram",function(D){
    /* In the unit the item is measured in: a drink typed as 330 ml is corrected in
       millilitres, not converted to grams first. */
    var it7=V.food.items[+D.gram];if(!it7)return;
    var k7=unitKey(it7.parsed&&it7.parsed.unit);
    if(isMeasure(k7)&&k7!=="g"){
      askText({title:it7.name,label:t(unitLabel(k7,2)),numeric:true,
        value:it7.parsed.qty,cta:t("Set amount"),
        act:"grams",data:{idx:+D.gram,meal:V.sd&&V.sd.meal,unit:k7}});return;}
    askText({title:it7.name,label:t("Grams"),numeric:true,
      value:Math.round(it7.grams),cta:t("Set grams"),
      act:"grams",data:{idx:+D.gram,meal:V.sd&&V.sd.meal}});return;});
  /* The meal rides along. openSheet replaces the sheet's data, so "Change" used to
     drop the meal the user had picked, and the add went wherever the default fell. */
  key("swapfood",function(D){openSheet("pickfood",{idx:+D.swapfood,meal:V.sd&&V.sd.meal});return;});
  key("choose",function(D){
    var pr8=D.choose.split("|"),it8=V.food.items[+pr8[0]];
    it8.food=it8.alts[+pr8[1]]; it8.name=it8.food.n; it8.src=it8.food.src||"db";
    it8.status="ok"; recalcItem(it8);
    V.sheet="addfood"; render();return;});
  key("dropitem",function(D){
    /* Same rule as a deleted set: play it out, then remove it. */
    var di=+D.dropitem;
    leave(document.querySelector('#sheet [data-k="fi:'+di+'"]'),function(){
      V.food.items.splice(di,1);
      /* The open editor follows its item: removing one above it shifts it up one. */
      if(V.food.edit===di)V.food.edit=-1; else if(V.food.edit>di)V.food.edit--;
      render();});
    return;});
  key("online",function(D){
    var q9=D.online;
    /* "Search online instead" is on the Which-one sheet, where the result would have
       landed out of sight behind it. The meal is already on V.sd: it was carried in. */
    if(V.sheet==="pickfood")V.sheet="addfood";
    V.food.mode="quick";V.food.busy=true;render();
    offSearch(q9,function(found,failed){
      V.food.busy=false;
      V.food.offline=false;V.food.noresult=false;
      if(failed){V.food.offline=q9;render();
        toast(t("Could not reach the food database."));return;}
      if(!found.length){V.food.noresult=q9;render();
        toast(t("Nothing found online for that."));return;}
      var f9=found[0];
      var g9=gramsFor(f9,100,"g");
      var newItem={status:"ok",parsed:{raw:q9,query:q9,qty:100,unit:"g"},
        food:f9,alts:found,grams:100,label:"100 g",src:"off",n:nutritionFor(f9,100),name:f9.n};
      var idx9=-1;
      V.food.items.forEach(function(x,i){if(x.status==="unknown"&&x.parsed.query===q9)idx9=i;});
      if(idx9>=0)V.food.items[idx9]=newItem; else V.food.items.push(newItem);
      render();});
    return;});
  key("scan",function(){
    startScan(onBarcode,function(why){
      toast(why==="denied"?t("Camera access was refused. Enter the barcode instead.")
           :why==="nocamera"?t("No camera found. Enter the barcode instead.")
           :why==="decoder"?t("The scanner could not be loaded. Enter the barcode instead.")
           :t("Scanning is not available here. Enter the barcode instead."));
      if(why!=="denied")openBarcodePrompt();
    },{hint:t("Hold the barcode inside the frame"),cancel:t("Cancel"),
       loading:t("Starting the scanner…")});
    return;});
  key("typecode",function(){openBarcodePrompt();return;});
  has("manual",function(D){
    openSheet("manual",{name:D.manual||"",bc:(V.sd&&V.sd.bc)||"",meal:(V.sd&&V.sd.meal)||mealNow()});
    return;});
  on(function(D){return D.savemanual||D.savemyfood;},function(D){
    var nm9=val("mf_n").trim()||t("Manual entry");
    var sv9=val("mf_s").trim()||t("1 serving");
    var p9=num(val("mf_p")),c9=num(val("mf_c")),f9b=num(val("mf_f"));
    var k9=num(val("mf_k"))||macroKcal(p9,c9,f9b);
    if(!k9&&!p9&&!c9&&!f9b){toast(t("Enter at least one number."));return;}
    var item9={fid:"manual_"+uid(),n:nm9,label:sv9,grams:0,src:"you",
      kcal:k9,p:p9,c:c9,f:f9b,fib:0};
    /* The switch decides. data-savemyfood is the old second button's name, still
       honoured in case anything outside this sheet sends it. */
    var keep9=D.savemyfood||(document.getElementById("mf_save")||{}).checked;
    if(keep9){
      /* Carrying the barcode through means the next scan of this packet resolves
         locally, with no network and no second trip through manual entry. */
      var bc9=normBarcode((V.sd&&V.sd.bc)||"");
      /* The serving the user named becomes the food's own serving, so the next time
         it is logged from Custom it reads "1 × 1 bowl", not "1 × 1 serving". */
      /* What is logged now is that food, so it shows its photo and its amount can change by servings. */
      item9.fid="my_"+uid();item9.grams=100;
      S.myFoods.push({id:item9.fid,n:nm9,ph:(V.sd&&V.sd.ph)||undefined,cat:"My Foods",per:100,
        kcal:k9,p:p9,c:c9,f:f9b,fib:0,s:[[sv9,100]],a:[],src:"you",
        bc:bc9||undefined});}
    var mm9=(V.sd&&V.sd.meal)||mealNow();
    var day9=!intoPlan(),at9=addTo(mm9,[item9]);
    closeSheet();if(day9)V.tab="food";render();play("set");
    toast(nm9+" "+t("added to")+" "+at9+".");return;});
  key("commit",function(){
    /* The meal is the one in the sheet's header. There used to be a second chooser
       at the foot, which could disagree with it. */
    var meal9=(V.sd&&V.sd.meal)||mealNow();
    var good9=V.food.items.filter(function(i){return i.status!=="unknown"&&i.status!=="suggest";});
    if(!good9.length){toast(t("Nothing to add yet."));return;}
    var day10=!intoPlan(),at10=addTo(meal9,good9.map(toLogItem));
    closeSheet();if(day10)V.tab="food";render();
    play("set");toast(at10+" "+t("updated."));return;});
  key("savemeal",function(){
    askText({title:t("Save this as a meal"),value:t("My meal"),
      body:t("It goes into Saved meals so you can log the whole thing in one tap."),
      cta:t("Save"),act:"savemeal",data:{meal:V.sd&&V.sd.meal}});return;});
  /* A saved meal, logged whole: from My Foods, its own screen, or the sheet's Meals
     tab (which logs into the sheet's meal and closes it). */
  /* A built meal into the meal plan (views/food.js vPutMeal): the meal chosen takes its
     foods in place of its own, with Undo. */
  /* The note under the goal, put away until what it says changes (views/food.js srcNote);
     only the note goes, nothing else is redrawn. */
  key("tgsrcok",function(D,el){S.prefs.tgsrcSeen=D.tgsrcok;saveDB();var n=el.closest(".tgsrc-w");if(n)n.remove();return;});
  key("putmeal",function(D){openSheet("putmeal",{id:D.putmeal});return;});
  key("putin",function(D){var a=D.putin.split("|"),sm=savedById(a[0]),sl=ownSlot(a[1]);
    if(!sm||!sl||!(sm.items||[]).length)return;
    var k9=isWeek()?wdOf(today()):"every",un9=putBack(sl.id,k9);change(sl.id,k9,function(){holdAt(sl.id,k9,JSON.parse(JSON.stringify(sm.items)));});closeSheet();
    toast(t(isWeek()?"{x} is your {m} every {d} now.":"{x} is your {m} now.").replace("{x}",sm.name).replace("{m}",mealName(sl.id)).replace("{d}",isWeek()?wdName(k9,true):""),un9);return;});
  key("addsaved",function(D){
    var sm=savedById(D.addsaved)||(S.savedMeals||[])[+D.addsaved];
    if(!sm||!(sm.items||[]).length)return;
    var ms=(V.sheet==="addfood"&&V.sd&&V.sd.meal)||mealNow();
    /* From My Foods, where no date is on screen, it is today's. */
    var atS=addTo(ms,JSON.parse(JSON.stringify(sm.items)),V.sheet?null:today());
    if(V.sheet)closeSheet();
    render();play("set");toast(sm.name+" "+t("added to")+" "+atS+".");return;});
  key("mstyle",function(D){
    if(D.mstyle===mealStyle())return;
    var keepS=JSON.parse(JSON.stringify(mealSlots()));
    setStyle(D.mstyle);V.reorder=null;saveDB();render();
    toast(t(D.mstyle==="named"?"Meals are named.":"Meals are numbered."),function(){S.mealSlots=keepS;saveDB();render();});return;});
  key("pslot",function(D){if(V.sheet)closeSheet();pushNav();V.tab="food";V.pitem=null;
    /* From a date's own meal: that date's weekday, whichever day the plan was last open at. */
    if(V.meal===D.pslot&&!V.fplan&&!V.pslot)V.pday=wdOf(curDate());V.pslot=D.pslot;render();window.scrollTo(0,0);return;});
  key("paddslot",function(){askText({title:t("Add a meal"),ph:t("For example, Pre-workout"),
    body:t("Leave it blank and it is numbered by its place in the day. Then add its foods."),required:false,cta:t("Add"),act:"addslot"});return;});
  /* The star on the meal plan: your own foods and saved meals, a page one step in. */
  key("myfoods",function(){if(V.sheet)closeSheet();pushNav();V.tab="food";V.smeal=null;V.pslot=null;V.pimport=false;V.fplan="foods";render();window.scrollTo(0,0);return;});
  key("prename",function(D){if(V.sheet)closeSheet();var rsl=slotOf(D.prename);if(!rsl)return;
    askText({title:t("Rename meal"),value:mealName(rsl.id),required:false,
      body:t("Leave it blank to go back to its usual name."),act:"renameslot",data:rsl.id});return;});
  /* ✕ on a meal: gone at once, with Undo. What was logged under it stays in the log
     and still shows on the days it was logged. One meal always stays. */
  key("rmslot",function(D){
    if(V.sheet)closeSheet();
    var sl2=ownSlots(),ri3=sl2.findIndex(function(x){return x.id===D.rmslot;});if(ri3<0)return;
    if(sl2.length<2){toast(t("A day needs at least one meal."));return;}
    var goneS=sl2.splice(ri3,1)[0],nmS=mealName(goneS.id);
    if(V.pslot===goneS.id){goBack();V.pslot=null;}
    saveDB();render();
    toast(nmS+" "+t("removed."),function(){ownSlots().splice(Math.min(ri3,ownSlots().length),0,goneS);saveDB();render();});return;});
  key("padd",function(D){var pa=D.padd;
    loadFoods(function(){
      V.food={mode:"search",tab:"search",sq:"",q:"",items:null,edit:-1};
      openSheet("addfood",{meal:pa,plan:pa});});
    return;});
  /* A line of an imported plan that matched nothing: the search opens with it typed. */
  key("pfind",function(D){var pf=D.pfind.split("|"),pfs=slotOf(pf[0]),raw=pfs&&(pfs.todo||[])[+pf[1]];if(!raw)return;
    loadFoods(function(){
      V.food={mode:"search",tab:"search",sq:raw,q:"",items:null,edit:-1};
      openSheet("addfood",{meal:pf[0],plan:pf[0],todo:+pf[1]});});
    return;});
  on(function(D){return D.prmitem||D.pdrop;},function(D){
    var key=D.prmitem?"plan":"todo",pr=(D.prmitem||D.pdrop).split("|"),ps=ownSlot(pr[0]);if(!ps||!ps[key])return;
    var pi2=+pr[1],goneP=ps[key].splice(pi2,1)[0];if(goneP==null)return;
    if(!ps[key].length)delete ps[key];
    saveDB();render();
    toast((goneP.n||goneP)+" "+t("removed."),function(){
      var o2=ownSlot(pr[0]);if(!o2)return;(o2[key]=o2[key]||[]).splice(Math.min(pi2,o2[key].length),0,goneP);saveDB();render();});return;});
  /* The plan, logged: one meal from its own screen or the meal on Today; the whole
     day from Plan, into each meal not yet logged so nothing is counted twice. */
  key("logplan",function(D){
    /* Read now: the button itself is another one once the page is drawn again. */
    var id=D.logplan,dL=V.pslot?today():curDate(),lp=leftFor(id,dL);if(!lp.length)lp=V.pslot?planOf(id):planFor(id,dL);if(!lp.length)return;
    var un=mealBack(dL);addItems(id,fromPlan(lp),dL);if(V.sheet)closeSheet();render();play("set");
    toast(mealName(id)+" "+t("logged as planned."),un);return;});
  /* What a day's meals were, to put back by Undo. */
  function mealBack(d){var was=JSON.stringify(dayRec(d).meals||{});return function(){dayRec(d).meals=JSON.parse(was);saveDB();render();};}
  function fromPlan(l){return JSON.parse(JSON.stringify(l)).map(function(x){x.pl=1;return x;});}
  /* What is still planned today, smaller, after a meal went over (ui/refitday.js). */
  key("refit",function(){import("../refitday.js").then(function(m){var x=m.doRefit();if(!x)return;if(V.sheet)closeSheet();render();play("set");
    toast(t("{m} is a little smaller today. Your plan stays as it was.").replace("{m}",x.names),function(){x.undo();render();});});return;});
  key("refithide",function(){S.refitHide=today();saveDB();render();toast(t("Hidden for today. It's back tomorrow."),function(){delete S.refitHide;saveDB();render();});return;});
  /* The circle beside a food (views/food.js vMeal): eaten, or taken back. */
  key("eat",function(D){
    var a=D.eat.split("|"),i=+a.pop(),k=a.pop(),id=a.join("|"),d=curDate(),m=dayRec(d).meals[id],it=(m&&m.items)||[],j=k==="x"?i:eatenAt(planFor(id,d),it)[i];
    if(k==="p"&&j<0){var p=planFor(id,d)[i];if(!p)return;addItems(id,fromPlan([p]),d);render();play("set");return;}
    var gone=it[j];if(!gone)return;var un=mealBack(d);it.splice(j,1);if(!it.length)m.done=false;saveDB();render();
    toast(t("{f} is taken back.").replace("{f}",foodName(gone)),un);return;});
  key("unmeal",function(D){var id=D.unmeal,d=curDate(),m=dayRec(d).meals[id];if(!m||!(m.items||[]).length)return;
    var un=mealBack(d);m.items=[];m.done=false;saveDB();render();toast(t("{m} is not logged any more.").replace("{m}",mealName(id)),un);return;});
  key("logday",function(){
    var un=mealBack(today()),nL=0;
    leftOn(today()).forEach(function(x){if(!x.plan.length)return;addItems(x.id,fromPlan(x.plan),today());nL++;});
    render();
    if(nL){play("set");toast(t(nL===1?"1 meal logged from your plan.":"{n} meals logged from your plan.").replace("{n}",nL),un);}
    else toast(t("Every planned meal is already logged today."));return;});
  /* Copy in a plan is a sheet over the plan (views/food.js vImportSheet); once read, the
     plan opens as a page to check (toReview). */
  key("pimport",function(){V.pparse=null;V.pgen=null;V.pweek=null;V.ptargets=null;V.psupps=null;openSheet("pimport");return;});
  on(function(D){return D.pirm||D.pidrop;},function(D){
    var pk=D.pirm?"items":"todo",pa2=(D.pirm||D.pidrop).split("|"),pmd=V.pparse&&V.pparse[+pa2[0]];if(!pmd)return;
    var pj=+pa2[1],gonePI=pmd[pk].splice(pj,1)[0];if(gonePI==null)return;render();
    toast((gonePI.n||gonePI)+" "+t("removed."),function(){pmd[pk].splice(Math.min(pj,pmd[pk].length),0,gonePI);render();});return;});
  /* A food of the plan under review: its sheet (views/food.js vPlanFood). */
  key("pfood",function(D){var a=D.pfood.split("|");loadFoods(function(){openSheet("pfood",{i:+a[0],j:+a[1]});});return;});
  key("pfoodrm",function(){var a=V.sd||{},m=V.pparse&&V.pparse[a.i];if(!m||!m.items[a.j])return;
    closeSheet();var gone=m.items.splice(a.j,1)[0];render();
    toast(foodName(gone)+" "+t("removed."),function(){m.items.splice(Math.min(a.j,m.items.length),0,gone);render();});return;});
  /* Swapped for one of the similar foods the sheet offered: the same place in the meal,
     the amount it was sized to; Undo puts the first one back. */
  key("pswapto",function(D){var a=D.pswapto.split("|"),i=+a[0],j=+a[1],g=+a[3],m=V.pparse&&V.pparse[i];if(!m||!m.items[j])return;
    var f=(S.myFoods||[]).concat(FOODDB||[]).filter(function(x){return x.id===a[2];})[0];if(!f||!(g>0))return;
    var was=m.items[j],nw=itemOf({f:f,g:g});m.items[j]=nw;closeSheet();render();tap("light");
    toast(t("Swapped for {x}.").replace("{x}",foodName(nw)),function(){m.items[j]=was;render();});return;});
  on(function(D){return D.pmrm!==undefined&&V.pparse;},function(D){/* A meal is every day's: taken off one, it goes from the week. */
    var pmi=+D.pmrm,wk=V.pweek&&V.pgen?V.pweek:null,L=wk?Object.keys(wk).map(function(w){return wk[w];}):[V.pparse],goneM=V.pparse[pmi];if(!goneM)return;
    var gone=L.map(function(l){return l.splice(pmi,1)[0];});render();
    toast(importName(goneM,pmi)+" "+t("removed."),function(){/* The day as it is by now: "another version" of it may have been asked for since. */
      if(wk?V.pweek!==wk:!V.pparse)return;var now=wk?Object.keys(wk).map(function(w){return wk[w];}):[V.pparse];
      now.forEach(function(l,n){if(gone[n]&&!l.some(function(m){return m===gone[n]||V.pgen&&m.named===gone[n].named&&m.n===gone[n].n;}))l.splice(Math.min(pmi,l.length),0,gone[n]);});render();});return;});

  on(function(D){return D.pifind||D.piadd!==undefined;},function(D){
    var pfa=D.pifind?D.pifind.split("|"):[D.piadd],pmf=V.pparse&&V.pparse[+pfa[0]];if(!pmf)return;
    var rawF=D.pifind?pmf.todo[+pfa[1]]:"";if(D.pifind&&!rawF)return;
    loadFoods(function(){
      V.food={mode:"search",tab:"search",sq:rawF||"",q:"",items:null,edit:-1};
      openSheet("addfood",{pimp:+pfa[0],ptodo:D.pifind?+pfa[1]:null,pname:importName(pmf,+pfa[0])});});
    return;});
  has("papplyt",function(){V.papplyT=V.papplyT===false;render();return;});
  key("pread",function(){
    var txt=val("pi_text");V.pitext=txt;
    if(!txt.trim()){toast(t("Paste your plan first."));return;}
    if(isShared(txt)){readPlan(txt);return;}
    loadFoods(function(){V.pparse=withNotes(parsePlan(txt));toReview();});
    return;});
  key("puse",function(){
    var pp=V.pparse;if(!pp||!pp.length||!pp.some(function(m){return m.items.length||(m.todo||[]).length;}))return;
    var before=JSON.parse(JSON.stringify(mealSlots()));
    var goalsBefore=JSON.parse(JSON.stringify(S.goals||{})),tg=V.ptargets;
    var wk=V.pgen&&V.pweek,wasW=S.prefs.mweek;
    S.mealSlots=wk?slotsFromWeek(V.pweek,V.pwd):slotsFrom(pp);if(V.pgen&&V.pgen.how)S.prefs.mweek=V.pgen.how;V.pday=null;
    /* The targets a PDF set, unless the switch was turned off. */
    var tSet=0;
    if(tg&&V.papplyT!==false)["kcal","p","c","f","water","steps"].forEach(function(k){
      if(tg[k]>0){S.goals[k]=tg[k];tSet++;}});
    V.pparse=null;V.pitext="";V.reorder=null;V.ptargets=null;V.psupps=null;V.pgen=null;V.pweek=null;saveDB();
    goBack();V.pimport=false;V.chat=false;V.tab="food";V.fplan="plan";render();window.scrollTo(0,0);
    toast(t(tSet?"Your plan and its daily targets are in.":"Your plan is in."),function(){S.mealSlots=before;S.goals=goalsBefore;if(wasW)S.prefs.mweek=wasW;else delete S.prefs.mweek;saveDB();render();});
    return;});
  key("smeal",function(D){pushNav();V.tab="food";V.smeal=D.smeal;render();window.scrollTo(0,0);return;});
  key("newmeal",function(){askText({title:t("New meal"),ph:t("For example, Ful breakfast"),act:"newmeal"});return;});
  key("renamemeal",function(D){var rm=savedById(D.renamemeal);if(!rm)return;
    askText({title:t("Rename meal"),value:rm.name,act:"renamemeal",data:D.renamemeal});return;});
  key("delsaved",function(D){var dm=savedById(D.delsaved);if(!dm)return;
    askConfirm({title:t("Delete")+" "+dm.name+"?",icon:"trash",
      body:t("The saved meal is removed. Anything you already logged with it stays in your log."),
      cta:t("Delete the meal"),act:"delsaved",data:D.delsaved});return;});
  /* ✕ on a row: gone at once, with Undo, like a day or an exercise. What was already
     logged keeps its own numbers, so nothing in the log changes. */
  key("rmsaved",function(D){var ri2=(S.savedMeals||[]).findIndex(function(x){return x.id===D.rmsaved;});if(ri2<0)return;
    var gone2=S.savedMeals.splice(ri2,1)[0];saveDB();render();
    toast(gone2.name+" "+t("removed."),function(){S.savedMeals.splice(Math.min(ri2,S.savedMeals.length),0,gone2);saveDB();render();});return;});
  key("rmmyfood",function(D){var fi2=(S.myFoods||[]).findIndex(function(x){return x.id===D.rmmyfood;});if(fi2<0)return;
    var goneF=S.myFoods.splice(fi2,1)[0];saveDB();render();
    toast(goneF.n+" "+t("removed."),function(){S.myFoods.splice(Math.min(fi2,S.myFoods.length),0,goneF);saveDB();render();});return;});
  key("rmsmitem",function(D){var pi=D.rmsmitem.split("|"),smI=savedById(pi[0]);if(!smI)return;
    var ii=+pi[1],goneI=smI.items.splice(ii,1)[0];if(!goneI)return;saveDB();render();
    toast(goneI.n+" "+t("removed."),function(){smI.items.splice(Math.min(ii,smI.items.length),0,goneI);saveDB();render();});return;});
  key("smadd",function(D){var sa=D.smadd;
    loadFoods(function(){
      V.food={mode:"search",tab:"search",sq:"",q:"",items:null,edit:-1};
      openSheet("addfood",{meal:mealNow(),into:sa});});
    return;});
  key("myfood",function(D){openSheet("myfood",{id:D.myfood});return;});
  key("fdphx",function(){if(!V.sd)return;V.sd.ph=null;var cam=document.querySelector("#sheet .fdcam");if(cam)cam.innerHTML=foodCam(null);return;});
  key("savemyfoodx",function(D){
    var nmX=val("mf_n").trim();if(!nmX){toast(t("Give it a name first."));return;}
    var fx=D.savemyfoodx==="new"?null:(S.myFoods||[]).filter(function(x){return x.id===D.savemyfoodx;})[0];
    var svX=val("mf_s").trim()||t("1 serving");
    var rec={n:nmX,p:Math.max(0,r1(num(val("mf_p")))),c:Math.max(0,r1(num(val("mf_c")))),f:Math.max(0,r1(num(val("mf_f"))))};
    /* Blank calories are worked out from the macros, as manual entry does. */
    rec.kcal=String(val("mf_k")).trim()===""?macroKcal(rec.p,rec.c,rec.f):Math.max(0,Math.round(num(val("mf_k"))));
    var phX=V.sd&&V.sd.ph;if(phX)rec.ph=phX;
    if(fx){Object.assign(fx,rec);if(phX===null)delete fx.ph;fx.s=[[svX,100]];}
    else S.myFoods.push(Object.assign({id:"my_"+uid(),cat:"My Foods",per:100,fib:0,s:[[svX,100]],a:[],src:"you"},rec));
    saveDB();closeSheet();render();toast(nmX+" "+t("saved."));return;});
  key("usesug",function(){
    var mS=macroTargets();
    if(!mS){openSheet("weigh");return;}
    var was=Object.assign({},S.goals);
    S.goals.kcal=mS.kcal;S.goals.p=mS.p;S.goals.f=mS.f;S.goals.c=mS.c;
    saveDB();render();toast(t("Targets updated."),function(){S.goals=was;saveDB();render();});return;});
  /* The macros made to add up to the calories: carbohydrate takes the difference,
     protein and fat as typed (views/food.js goalCard). Whatever is in the fields counts. */
  key("fitmacros",function(){
    var was=Object.assign({},S.goals),k=num(val("g_kcal"),S.goals.kcal),p=num(val("g_p"),S.goals.p),f=num(val("g_f"),S.goals.f);
    var c=Math.max(0,Math.round((k-p*4-f*9)/4));
    S.goals.kcal=k;S.goals.p=p;S.goals.f=f;S.goals.c=c;saveDB();render();
    toast(t("Carbs set to {n} g: your macros now make your target.").replace("{n}",c),function(){S.goals=was;saveDB();render();});return;});
  /* A frequent-food pill on the dashboard, or the + beside a result in the sheet.
     Both used to go to Snack whatever the meal — including from a sheet opened for
     Breakfast. logFood takes the sheet's meal, or the time of day's without one. */
  /* A suggestion under the body diagram: that food, in that portion, into the meal for
     the time of day. */
  key("fsug",function(D){
    var fs=D.fsug.split("|");
    loadFoods(function(){
      var f=(FOODDB||[]).filter(function(x){return x.id===fs[0];})[0];
      if(f)logFood(f,+fs[1],fs.slice(2).join("|"));});
    return;});
  key("quickfood",function(D){
    var f10=foodById(D.quickfood);
    if(!f10)return;
    var po=V.sheet==="addfood"&&V.sd&&V.sd.pone&&V.sd.pone.it,mq=po&&matching(f10,po);
    if(mq){logFood(f10,mq.grams,mq.label,true);return;}
    var gq=gramsFor(f10,1,null);
    logFood(f10,gq.g,gq.label,true);return;});
  key("unadd",function(D){
    var m=V.food&&V.food.added&&V.food.added[D.unadd],r=m&&dayRec(curDate()).meals[m];if(!r)return;
    delete V.food.added[D.unadd];
    for(var i=r.items.length-1;i>=0;i--)if(r.items[i].fid===D.unadd){r.items.splice(i,1);break;}
    saveDB();render();return;});

  key("dropfood",function(D){
    var prF=D.dropfood.split("|"),dF=curDate(),mF=dayRec(dF).meals[prF[0]];
    if(!mF)return;
    var iF=+prF[1],itF=mF.items[iF];
    if(!itF)return;
    mF.items.splice(iF,1);saveDB();if(V.sheet)closeSheet();render();
    toast(foodName(itF)+" "+t("removed"),function(){
      var m2=dayRec(dF).meals[prF[0]];
      if(!m2)return;
      m2.items.splice(Math.min(iF,m2.items.length),0,itF);
      saveDB();render();});
    return;});
  key("calc",function(){
    var p3=S.profile;
    p3.age=num(val("p_age"),p3.age);p3.height=num(val("p_height"),p3.height);
    p3.sex=val("p_sex");p3.activity=num(val("p_act"),1.4);p3.goal=val("p_goal");
    p3.weight=toKg(num(val("p_weight"),toDisp(p3.weight)));
    if(p3.weight&&!S.body.some(function(b3){return b3.date===today();}))
      S.body.push({date:today(),weight:p3.weight});
    var m3=macroTargets();
    if(!m3){saveDB();render();toast(t("Enter your height, weight and age first."));return;}
    S.goals.kcal=m3.kcal;S.goals.p=m3.p;S.goals.f=m3.f;S.goals.c=m3.c;
    saveDB();render();toast(t("Targets updated."));return;});
  /* Targets: Edit opens the card as fields, Cancel closes it unchanged (views/food.js). */
  key("tgedit",function(D){V.tgedit=D.tgedit==="1";if(V.sheet){closeSheet();window.scrollTo(0,0);}render();return;});
  key("savegoals",function(){V.tgedit=false;
    S.goals.kcal=num(val("g_kcal"),S.goals.kcal);S.goals.p=num(val("g_p"),S.goals.p);
    S.goals.c=num(val("g_c"),S.goals.c);S.goals.f=num(val("g_f"),S.goals.f);
    S.goals.water=num(val("g_water"),S.goals.water);S.goals.steps=num(val("g_steps"),S.goals.steps);
    saveDB();render();toast(t("Saved."));return;});
  key("jumpfood",function(D){closeSheet();pushNav();V.fdate=(D.jumpfood===today())?null:D.jumpfood;V.tab="food";V.meal=null;V.phist=false;render();window.scrollTo(0,0);return;});}

export {register};
