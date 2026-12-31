/* Bunyan — add food
   The add-food sheet and the manual-entry sheet: the food group's frames 13:188,
   13:266, 13:337, 13:403 and 13:464, with the state styles from 13:599.

   The frames show two ways in, and this sheet has both:
     Add Food  — search as you type, pick a result, set the servings, add it.
     Quick Add — describe a whole meal in words; it is parsed into items, all added
                 at once. This is the flow the app has always had.
   One sheet, three modes (V.food.mode): "search", "detail" and "quick". */
import {matching} from "../../engine/mealplan.js";
import {shown} from "../more.js";
import {hb} from "../haptic.js";
import {dish, fi, goBtn, macros} from "../plate.js";
import {t, tl, tu} from "../../i18n/dict.js";
import {empty} from "../../data/exercises.js";
import {foodPic, foodPhoto} from "../../data/foodicons.js";
import {camBtn, foodName1} from "../newex.js";
import {frequentFoods} from "../../engine/formulas.js";
import {density, findFoods, foodById, FOODDB, isMeasure, nutritionFor, searchFoods, sumNutrition, unitGrams, unitKey,
        unitLabel, UNIT_STEP, unitsFor, foodName, homeName} from "../../engine/nutrition.js";
import {scanSupported} from "../../scan.js";
import {S} from "../../state.js";
import {esc, fmtN, r1} from "../../util.js";
import {curDate, mealNow, V} from "../view.js";
import {dayMeals, mealName, slotOf} from "../../engine/meals.js";

/* ---- shared pieces --------------------------------------------------------- */
/* The servings a food offers, from its own data, with 100 g always among them so
   anything can be weighed. Exported: app.js reads it when the servings screen adds. */
function isHundred(label){return /^100\s*g$/i.test(String(label||"").trim());}
function servs(f){
  var out=(f.s||[]).filter(function(s){return s&&s[1]>0;});
  if(!out.some(function(s){return isHundred(s[0]);}))out=out.concat([["100 g",100]]);
  return out;}
function fmtCount(n){return n%1?n.toFixed(1):String(n);}
function curMeal(){return (V.sd&&V.sd.meal)||mealNow();}
/* "165 kcal • P: 31g • C: 0g • F: 3.6g" — the frames' result line. */
function macroLine(n,noKcal){
  return (noKcal?"":fmtN(n.kcal)+tu(" kcal")+"  •  ")
   +t("P:")+" "+r1(n.p)+tu("g")+"  •  "+t("C:")+" "+r1(n.c)+tu("g")+"  •  "+t("F:")+" "+r1(n.f)+tu("g")+"";}

/* The frames' header: an optional back chevron, then a title over a subtitle. The
   subtitle is the meal, and it is also where the meal is changed — a native select
   laid invisibly over it, so it reads as the frame's plain text and still opens the
   system picker. The old sheet had a separate meal <select> at the foot instead. */
function afHead(title,opts){
  opts=opts||{};
  var sub=opts.sub;
  /* Opened from a saved meal in My Foods: everything goes into that meal. */
  var into=V.sd&&V.sd.into&&(S.savedMeals||[]).filter(function(m){return m.id===V.sd.into;})[0];
  if(sub===undefined&&into)sub='<span class="afsub">'+esc(t("Into"))+' <b>'+esc(into.name)+'</b></span>';
  /* Opened from a meal's plan in Food → Plan: everything goes into that plan. */
  var plan=V.sd&&V.sd.plan&&slotOf(V.sd.plan);
  if(sub===undefined&&plan)sub='<span class="afsub">'+esc(t("Into the plan for"))+' <b>'+esc(mealName(plan.id))+'</b></span>';
  /* Opened from a plan still being imported: into that meal of the draft. */
  if(sub===undefined&&V.sd&&V.sd.pname)sub='<span class="afsub">'+esc(t("Into the plan for"))+' <b>'+esc(V.sd.pname)+'</b></span>';
  if(sub===undefined&&V.sd&&V.sd.pone&&V.sd.pone.it)sub='<span class="afsub"><b>'+esc(t("Instead of {x}").replace("{x}",foodName(V.sd.pone.it)))+'</b></span>';
  if(sub===undefined){
    var meal=curMeal(),ids=dayMeals(curDate());
    if(ids.indexOf(meal)<0)ids.push(meal);
    sub='<label class="afmeal">'+(opts.pre?esc(opts.pre)+' ':'')+'<b>'+esc(mealName(meal))+'</b>'
     +'<span class="ico ico-cdown" aria-hidden="true"></span>'
     +'<select id="afmeal" aria-label="'+esc(t("Meal"))+'">'
     +ids.map(function(m){
        return '<option value="'+esc(m)+'"'+(m===meal?' selected':'')+'>'+esc(mealName(m))+'</option>';}).join("")
     +'</select></label>';}
  return '<div class="afhead'+(title?'':' solo')+'">'
   +(opts.back?'<button class="icobtn back" '+opts.back+' aria-label="'+esc(t("Back"))+'">'
     +'<span class="ico ico-cleft" aria-hidden="true"></span></button>':'')
   +'<div class="afhead-t">'+(title?'<h2>'+esc(title)+'</h2>':'')+sub+'</div></div>';}
/* The name of where an add goes, as its button says it. */
function intoName(){
  var d=V.sd||{},m=d.into&&(S.savedMeals||[]).filter(function(x){return x.id===d.into;})[0];
  return m?m.name:d.pname||mealName(d.plan||curMeal());}

/* 13:599's states. The shimmer uses the app's existing .skel, so it inherits the
   reduced-motion handling that already exists for it. */
function shimmer(note){
  return '<div class="afshim" aria-busy="true"><div class="skel skelbar" style="width:44%"></div>'
   +'<div class="skel skelbar" style="width:72%"></div>'
   +(note?'<p>'+esc(note)+'</p>':'')+'</div>';}
function errCard(title,body,retry){
  return '<div class="aferr" role="alert"><b>'+esc(title)+'</b>'
   +(body?'<p>'+esc(body)+'</p>':'')
   +'<button class="btn sm" '+retry+'>'+esc(t("Retry"))+'</button></div>';}

/* A dish worked out from a usual recipe (tools/dishes.py) says about how much, to the ten. */
function about(f,k){return f.src==="est"&&k>=20?"~"+fmtN(Math.round(k/10)*10):fmtN(k);}
/* The dish's famous name; with it a row has no room for "Estimated" too: its "~" says it, and the dish's own page in words. */
function home(f,after){var x=homeName(f);return x?'<bdi lang="ar">'+esc(x)+'</bdi>'+after:"";}
/* One food: its name, its usual amount and calories. The row opens the amount; the + logs
   that amount at once and turns into a tick, which takes it back. */
function card(f,pick,add){
  /* In a planned food's place: the amount that has its calories, not the usual serving. */
  var po=add&&V.sd&&V.sd.pone&&V.sd.pone.it,mt=po&&matching(f,po);
  var s=mt?[mt.label,mt.grams]:servs(f)[0],n=nutritionFor(f,s[1]),on=add&&((V.food||{}).added||{})[f.id];
  return '<div class="afres fs-add" data-k="af:'+esc(f.id||f.n)+'">'
   +'<button class="afres-b" '+pick+'>'+foodPic(f)+'<span class="fs-rt"><b class="afres-n">'+esc(foodName(f))+'</b>'
   +'<small>'+home(f," · ")+numsOf(tl(s[0])+" · "+about(f,n.kcal)+tu(" kcal")+(f.src==="est"&&!homeName(f)?" · "+t("Estimated"):""))+'</small></span></button>'
   +(add?hb('<button class="afadd'+(on?' on':'')+'" '+(on?'data-unadd="'+esc(f.id)+'"':add)+' aria-label="'+esc(t(on?"Take back":"Add")+" "+foodName(f))+'">'+fi(on?"check":"plus")+'</button>'):'')
   +'</div>';}
function numsOf(x){return esc(x).replace(/&#?\w+;|[0-9][0-9.,]*/g,function(m){return m.charAt(0)==="&"?m:'<span class="num">'+m+'</span>';});}
function localCards(foods){
  return '<div class="afresults">'+foods.map(function(f){
    return card(f,'data-fpick="'+esc(f.id)+'"','data-quickfood="'+esc(f.id)+'"');}).join("")+'</div>';}

/* ---- Add Food: search (13:188) --------------------------------------------- */
/* Recent is what was logged, newest day first — read from the day records directly.
   dayRec() would create an empty record for every day it was asked about. */
function recentFoods(){
  var seen={},out=[];
  Object.keys(S.days||{}).sort().reverse().slice(0,30).forEach(function(d){
    var r=S.days[d];if(!r||!r.meals)return;
    Object.keys(r.meals).forEach(function(m){
      (r.meals[m].items||[]).forEach(function(it){
        if(!it.fid||seen[it.fid])return;
        seen[it.fid]=1;
        var f=foodById(it.fid);if(f)out.push(f);});});});
  return out.slice(0,20);}

/* Before anything is typed: three ways in, then what has been eaten before, the meals saved, and
   every food there is. A list with nothing in it is not there. */
function searchHome(){
  var way=function(a,g,l){return '<button '+a+'>'+fi(g)+'<b>'+esc(l)+'</b></button>';};
  /* The foods they made, behind a button of their own beside the ways in (4.71, owner 27 Dec: "could be a small
     icon"): a tap shows them in the lists' place, another brings the lists back. One eaten often is in the
     list of what was eaten all the same. */
  var own=(S.myFoods||[]).slice().reverse(),on=!!(V.food||{}).own,sm=S.savedMeals||[];
  /* Always the same four, food of their own or not (4.80, owner 27 Dec: two phones side by side, "why the difference"). */
  var h='<div class="fs-ways four">'+way(scanSupported()?'data-scan="1"':'data-typecode="1"',"code",t("Scan"))
   +way('data-fmode="quick"',"pen",t("Describe"))+way('data-manual=""',"label",t("New food"))
   +way('data-foodown="1" aria-pressed="'+on+'"',"star",t("My foods"))+'</div>';
  var seen={},take=function(list,n){return list.filter(function(f){if(seen[f.id])return false;seen[f.id]=1;return true;}).slice(0,n);};
  var sec=function(l,b){return b?'<div class="aflbl">'+esc(t(l))+'</div>'+b:'';};
  /* One list of what has been eaten (4.71, owner 27 Dec: Often eaten and Recent were "almost the same"): the most
     often first, then the last ones that are not among them. */
  var ate=take(frequentFoods(7),7);ate=ate.concat(take(recentFoods(),5));
  if(on&&!own.length&&!sm.length)return h+'<div class="fs-start"><h2>'+esc(t("Nothing saved yet"))+'</h2><p>'+esc(t("What you keep here is one tap away when you log."))+'</p></div>';
  if(on)return h+sec("Your meals",mealsList())+sec("Your foods",localCards(own));
  h+=sec("Eaten before",ate.length?localCards(ate):'')+sec("Your meals",mealsList())+library();
  return h;}

/* Every food there is, under their own lists (4.67, owner 27 Dec: "I could scroll and see the full food
   library"): one kind at a time or all, A to Z, forty rows and more as they are scrolled to. */
var KINDS=[["All","All"],["Egyptian","Egyptian"],["Middle Eastern","Middle Eastern"],["Protein","Protein"],["Grains","Grains"],["Vegetables","Vegetables"],
  ["Fruits","Fruits"],["Dairy","Dairy"],["Fats","Fats"],["Sweets","Sweets"],["Fast Food","Fast food"],["Beverages","Drinks"],["Condiments","Sauces"],["Supplements","Supplements"]];
var SORTED={db:null,key:"",list:[]};
/* Sorted once for a kind and a language, not on every redraw. */
function kindOf(k){
  var key=k+"|"+S.prefs.lang;
  if(SORTED.db!==FOODDB||SORTED.key!==key){
    var by=new Intl.Collator(S.prefs.lang==="ar"?"ar":"en");
    SORTED={db:FOODDB,key:key,list:FOODDB.filter(function(f){return k==="All"||f.cat===k;}).map(function(f){return [foodName(f),f];})
      .sort(function(a,b){return by.compare(a[0],b[0]);}).map(function(x){return x[1];})};}
  return SORTED.list;}
function library(){
  if(!FOODDB||!FOODDB.length)return '';
  var k=(V.food||{}).kind||"All",list=kindOf(k),n=shown("foods",k,40);
  return '<section class="fs-lib" data-k="foodlib"><div class="fs-lib-h"><h2 class="aflbl">'+esc(t("All foods"))+'</h2>'
   +'<div class="fs-kinds" role="group" aria-label="'+esc(t("Food types"))+'">'+KINDS.map(function(x){var on=x[0]===k;
      return '<button class="fs-kind'+(on?' a':'')+'" data-foodkind="'+x[0]+'" aria-pressed="'+on+'">'+esc(t(x[1]))+'</button>';}).join("")+'</div></div>'
   +localCards(list.slice(0,n))
   /* It reaches up over the last rows, so more are there before the end is. */
   +(list.length>n?'<i class="fs-more" data-more="foods" data-step="40" data-k="more:'+n+'" aria-hidden="true"></i>':'')+'</section>';}

/* In the list twice, by two spellings: both stay for what was logged with them, one is shown. */
var TWIN={corn_flakes:1,mahalabia:1};
function results(q){
  var st=V.food||{},hits=findFoods(q).map(function(x){return x.f;}).filter(function(f){return !TWIN[f.id];});
  var off=(st.off&&st.off.q===q)?st.off.list:null;
  var h='<div class="aflbl">'+esc(t("Results for"))+' <span class="afq-echo">“'+esc(q)+'”</span></div>';
  /* What is sold under a name, after what is eaten: a short list, never offered, only found (4.93). */
  var br=st.br&&st.br.q===q?st.br.list:[];
  /* A brand typed: its products, then the foods. */
  /* All of them, a screenful at a time (4.96, owner: "it didn't get me all the foods that have Chicken in them"). With
     products to show, the first ones come before those and the rest after. */
  var n=shown("fhits",q,br.length?12:30),head=br.length?Math.min(12,n):n,foods=hits.length?localCards(hits.slice(0,head)):'',first=br.length&&st.br.first,
    more=hits.length>head||hits.length>n?(head<hits.length&&br.length?'<div class="aflbl">'+esc(t("More foods"))+'</div>'+localCards(hits.slice(head,Math.max(n,head+18))):''):'',upto=br.length?Math.max(n,head+18):n;
  if(!first)h+=foods;
  if(br.length)h+=(first?'':'<div class="aflbl">'+esc(t("Products"))+'</div>')+'<div class="afresults two">'+br.map(function(f,i){return card(f,'data-fpickbr="'+i+'"','data-faddbr="'+i+'"');}).join("")+'</div>';
  if(first&&foods)h+='<div class="aflbl">'+esc(t("Foods"))+'</div>'+foods;
  h+=more+(hits.length>upto?'<i class="fs-more" data-more="fhits" data-step="30" data-k="hmore:'+upto+'" aria-hidden="true"></i>':'');
  if(st.offBusy)h+=shimmer(t("Checking Open Food Facts…"));
  else if(st.offFail)h+=errCard(t("Unable to load nutrition data"),
    t("Open Food Facts could not be reached. The built-in database still works."),'data-offq="1"');
  else if(off){
    if(off.length)h+='<div class="aflbl">'+esc(t("From Open Food Facts"))+'</div><div class="afresults">'
      +off.map(function(f,i){return card(f,'data-fpickoff="'+i+'"','data-fadd1off="'+i+'"');}).join("")
      +'</div>';
    else h+='<p class="afnote">'+esc(t("Nothing on Open Food Facts for that either."))+'</p>';}
  if(!hits.length&&!br.length&&!off&&!st.offBusy&&!st.offFail)
    h+=empty("search",t("Nothing matches")+" “"+q+"”",
      t("It may be under another name, or not in the built-in database."),"");
  /* After a failed attempt the error card's own Retry is the way to try again, so the
     second online button would only repeat it. Manual entry stays either way. */
  if(!off&&!st.offBusy)
    h+='<div class="afmore2">'
     +(st.offFail?'':'<button class="btn g" data-offq="1">'+esc(t("Search online"))+'</button>')
     +'<button class="btn g" data-manual="'+esc(q)+'">'+esc(t("Enter it manually"))+'</button></div>';
  return h;}

/* Laid out as a search sheet (see .srch in index.html): the meal and the field stay put,
   and only what is under them scrolls. */
function vSearch(){
  var st=V.food||{},q=(st.sq||"").trim();
  var h='<div class="srch-top"><div class="fs-find"><div class="srch-title">'+afHead("",{})+'</div>';
  h+='<div class="afq"><span class="ico ico-search" aria-hidden="true"></span>'
   +'<input id="fq" type="search" placeholder="'+esc(t("Search food"))+'" value="'+esc(st.sq||"")+'"'
   +' autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="search" aria-label="'+esc(t("Search food"))+'">'
   +(st.sq?'<button class="libq-x" data-clearfq="1" aria-label="'+esc(t("Clear"))+'">\u2715</button>':'')+'</div>';
  if(V.sd&&V.sd.pone&&V.sd.pone.it)h+='<p class="fs-ns">'+numsOf(t("Each amount is set to about {k} kcal, like your plan").replace("{k}",fmtN(V.sd.pone.it.kcal)))+'</p>';
  h+='</div></div><div class="srch-body">';
  /* A barcode lookup runs from this screen, so its states show here. */
  if(st.busy)h+=shimmer(t("Checking the online food database…"));
  else if(st.bcFail)h+=errCard(t("Unable to load nutrition data"),
    t("The barcode could not be looked up. Check the connection and try again."),
    'data-bc="'+esc(st.bcFail)+'"');
  return h+(q?results(q):searchHome())+'</div>';}
/* A meal's picture: the food in it with the most calories. */
function mainOf(items){
  var x=items.slice().sort(function(a,b){return (b.kcal||0)-(a.kcal||0);})[0];
  return x.fid&&foodById(x.fid)||{id:x.fid,n:x.n};}
/* The meals saved in My Foods, each logged whole with its +. */
function mealsList(){
  var sm=(S.savedMeals||[]).filter(function(m){return (m.items||[]).length&&!(V.sd&&V.sd.into===m.id);});
  return sm.length?'<div class="afresults">'+sm.map(function(m){
    var st=sumNutrition(m.items);
    return '<div class="afres fs-add" data-k="sm:'+esc(m.id)+'"><button class="afres-b" data-addsaved="'+esc(m.id)+'">'+foodPic(mainOf(m.items))+'<span class="fs-rt"><b class="afres-n">'+esc(m.name)+'</b>'
     +'<small>'+numsOf(m.items.length+" "+t(m.items.length===1?"item":"items")+" · "+fmtN(st.kcal)+tu(" kcal"))+'</small></span><span class="afadd" aria-hidden="true">'+fi("plus")+'</span></button></div>';}).join("")+'</div>':'';}

/* ---- Add Food: one food, its servings (13:266) ------------------------------ */
/* What the servings screen will log: grams and the label the log keeps. A picked
   measure (V.food.pick.u) is an amount in that unit; otherwise it is a count of the
   chosen serving. Exported so the add handler and this screen cannot disagree. */
var VOLUME={ml:1,l:1,cup:1,tbsp:1,tsp:1,floz:1};
function pickAmount(p){
  if(p.u)return {g:Math.round(unitGrams(p.food,p.u)*p.amt*10)/10,
                 label:fmtCount(p.amt)+" "+unitLabel(p.u,p.amt),measure:true};
  var sv=servs(p.food),s=sv[p.si]||sv[0];
  return {g:s[1]*p.n,label:fmtCount(p.n)+" × "+s[0],measure:false};}
/* The unit names as the chooser shows them; the log keeps the plain symbol. */
var UNAME={g:"grams (g)",kg:"kilograms (kg)",oz:"ounces (oz)",lb:"pounds (lb)",
  ml:"millilitres (ml)",l:"litres (L)",cup:"cups (240 ml)",tbsp:"tablespoons (15 ml)",
  tsp:"teaspoons (5 ml)",floz:"fluid ounces (fl oz)"};
function vDetail(){
  var p=V.food.pick,f=p.food,sv=servs(f),s=sv[p.si]||sv[0],am=pickAmount(p),g=am.g,n=nutritionFor(f,g);
  var us=unitsFor(f);
  /* Opened again from a list to change the amount: no way back to a search it did not
     come from, and the button updates instead of adding. */
  var ed=p.edit,w=ed&&ed.k==="day"?ed:null,h='<div class="fs fs-amt">'+(ed?afHead("",{sub:'<span class="afsub"><b>'+esc(w?mealName(w.id):t("Change the amount"))+'</b></span>'}):afHead("",{back:'data-fback="1"'}));
  h+='<div class="fs-plate" data-k="plate">'+(foodPhoto(f)?dish(n,{ring:1}):dish(n,{hole:1}))+'<span class="fs-fp">'+foodPic(f,"",true)+'</span>'
     /* Their own food: its photo is theirs to add or change. The app's foods have no such button. */
     +((S.myFoods||[]).some(function(x){return x.id===f.id;})?'<span class="fs-cam">'+camBtn("fd_ph","",f.id)+'</span>':'')+'</div>'
   +'<h2 class="fs-fn">'+esc(foodName(f))+'</h2>'+(homeName(f)?'<p class="fs-fk">'+home(f,"")+'</p>':"")+(f.src==="est"?'<p class="fs-fk">'+esc(t("Estimated from a usual recipe"))+'</p>':'');
  /* The amount, large; under it what it is counted in, one chooser for the food's own
     servings, weights, and volumes where the food has a density. */
  var dens=density(f),unitPick='<label class="afsel fs-unit"><b class="afsel-v">'
   +(p.u?esc(t(UNAME[p.u]))
     :numsOf(tl(s[0])+(isHundred(s[0])?'':' · '+Math.round(s[1])+tu(" g"))))+'</b>'+fi("down")
   +'<select id="afsrv" aria-label="'+esc(t("Serving size"))+'">'
   +'<optgroup label="'+esc(t("Servings"))+'">'
   +sv.map(function(x,i){
      return '<option value="s'+i+'"'+(!p.u&&i===p.si?' selected':'')+'>'+esc(tl(x[0]))
       +(isHundred(x[0])?'':' ('+Math.round(x[1])+tu(" g")+')')+'</option>';}).join("")
   +'</optgroup><optgroup label="'+esc(t("Weight"))+'">'
   +us.mass.map(function(k){
      return '<option value="u'+k+'"'+(p.u===k?' selected':'')+'>'+esc(t(UNAME[k]))+'</option>';}).join("")
   +'</optgroup>'
   +(us.vol.length?'<optgroup label="'+esc(t("By volume"))+'">'
     +us.vol.map(function(k){
        return '<option value="u'+k+'"'+(p.u===k?' selected':'')+'>'+esc(t(UNAME[k]))+'</option>';}).join("")
     +'</optgroup>':'')
   +'</select></label>';
  var step=function(d,off){return hb('<button class="afstep-'+(d<0?'m':'p')+'" data-fcount="'+d+'" aria-label="'+esc(t(d<0?"Less":"More"))+'"'+(off?' disabled':'')+'>'+fi(d<0?"minus":"plus")+'</button>');};
  if(p.u){
    /* An amount in the chosen unit, typed or stepped. The patcher leaves a focused
       field's value alone, so a redraw never overwrites what is being typed. */
    h+='<div class="fs-am">'+step(-1,p.amt<=UNIT_STEP[p.u])+'<div class="fs-big"><span class="afamt"><input id="afamt" type="number" inputmode="decimal" min="0" step="any" aria-label="'+esc(t("Amount"))+'"'
     +' value="'+p.amt+'" style="width:'+fitCh(p.amt,"0")+'ch" autocomplete="off"></span></div>'+step(1)+'</div>'+unitPick;
    /* Say what a volume was taken as, so a litre of oil does not quietly log as a
       kilogram. */
    if(VOLUME[p.u])h+='<p class="afnote afconv">≈ '+fmtN(g)+tu(" g")+' · '
      +(Math.abs(dens-1)>0.02?(Math.round(dens*100)/100)+' '+esc(t("g per ml"))
        :esc(t("taken as water, 1 g per ml")))+'</p>';
  }else h+='<div class="fs-am">'+step(-1,p.n<=0.5)+'<div class="fs-big"><b class="num" aria-live="polite">'+fmtCount(p.n)+'</b></div>'+step(1)+'</div>'+unitPick;
  /* All that this amount comes to, in one row (owner, 28 Dec: the calories were above it and the rest under). */
  h+=macros({k:about(f,n.kcal),p:r1(n.p),c:r1(n.c),f:r1(n.f)},null,{k:esc(t("Calories")),p:esc(t("Protein")),c:esc(t("Carbs")),f:esc(t("Fat")),g:esc(tu("g"))});
  h+=ed?goBtn('data-fupdate="1"',esc(t("Update")),"check","afcta"):goBtn('data-faddpick="1"',esc(V.sd&&V.sd.pone?t("Have this instead"):t("Add to {x}").replace("{x}",intoName())),"check","afcta");
  h+='<div class="fs-foot">'+(w?'<button class="tlink d" data-dropfood="'+esc(w.id+"|"+w.i)+'">'+esc(t("Remove"))+'</button>':'')
   +(f.r?'<button class="tlink" data-fhow="1">'+esc(t("How to make it"))+'</button>':'')
   +'<button class="tlink afmore" data-fmore="1" aria-expanded="'+(p.more?"true":"false")+'">'+esc(t(p.more?"Hide nutrition facts":"Nutrition facts"))+'</button></div>';
  if(p.more){
    var per=nutritionFor(f,100);
    /* What it all adds up to, a line each, in words: this amount beside 100 g, to compare foods with
       (owner, 28 Dec: "I seem not to very understand these numbers"). */
    var two=Math.round(g)!==100,rowN=function(l,a,b,cls){return '<tr'+(cls?' class="'+cls+'"':'')+'><th scope="row">'+esc(t(l))+'</th><td>'+a+'</td>'+(two?'<td>'+b+'</td>':'')+'</tr>';},
      gr=function(v){return '<bdi><span class="num">'+r1(v)+'</span>'+tu(" g")+'</bdi>';},kc=function(v){return '<span class="num">'+fmtN(v)+'</span>';};
    h+='<table class="fs-nt"><thead><tr><td></td><th scope="col">'+esc(t("This amount"))+'<small><bdi><span class="num">'+Math.round(g)+'</span>'+tu(" g")+'</bdi></small></th>'
     +(two?'<th scope="col">'+esc(t("To compare"))+'<small><bdi>'+esc(t("{n} g").replace("{n}","100"))+'</bdi></small></th>':'')+'</tr></thead><tbody>'
     +rowN("Calories",kc(n.kcal),kc(per.kcal),"k")+rowN("Protein",gr(n.p),gr(per.p))+rowN("Carbs",gr(n.c),gr(per.c))+rowN("Fat",gr(n.f),gr(per.f))+(f.fib==null?"":rowN("Fibre",gr(n.fib),gr(per.fib)))+'</tbody></table>'
     +(p.u&&VOLUME[p.u]?'<p class="fs-ns">'+esc(tl(am.label))+' ≈ '+Math.round(g)+tu(" g")+'</p>':'')
     +(f.src==="off"||f.src==="you"?'<p class="fs-ns">'+esc(t("Source"))+': '+(f.src==="off"?'Open Food Facts':esc(t("Your food")))+'</p>':'');}
  return h+'</div>';}

/* ---- Quick Add (13:337, 13:403) --------------------------------------------- */
/* Every control carries the item's index in V.food.items. It used to carry its
   position among the recognised items only, which is a different number whenever an
   unrecognised line comes first — and the handlers index the whole list, so editing
   one food changed another. */
function itemCard(it,idx){
  var ed=V.food.edit===idx,est=it.src==="est",amb=it.status==="ambiguous";
  var h='<div class="afitem'+(est||amb?' warn':'')+'" data-k="fi:'+idx+'">'
   +'<div class="afitem-r"><div class="afitem-t">'
   +'<div class="afitem-n">'+esc(it.food?foodName(it.food):it.name)+' <span>('+esc(tl(it.label))+')</span></div>'
   +'<div class="afitem-m">'+macroLine(it.n)+'</div>'
   +(est?'<div class="afwarn tag"><span class="ico ico-warn" aria-hidden="true"></span>'
     +esc(t("Estimated values only"))+'</div>':'')
   +(amb?'<div class="afwarn"><span class="ico ico-warn" aria-hidden="true"></span>'
     +esc(t("Not certain this is the right match."))+'</div>':'')
   +'</div><button class="afedit" data-fedit="'+idx+'" aria-expanded="'+(ed?"true":"false")+'"'
   +' aria-label="'+esc(t("Edit")+" "+it.name)+'"><span class="ico ico-edit" aria-hidden="true"></span></button></div>';
  /* The amount reads in the unit it was typed in — "330 ml", not "330 g" — and the
     unit can be changed here, converting through the food so the amount is kept. */
  var uk=unitKey(it.parsed&&it.parsed.unit),meas=isMeasure(uk),qn=it.parsed&&it.parsed.qty!=null?it.parsed.qty:1;
  if(ed){
    var us=unitsFor(it.food),vl=us.vol.slice();
    /* Typed as a volume the chooser would not offer — a cup of something that lists
       its cup as a serving — it is still shown as what was typed. */
    if(VOLUME[uk]&&vl.indexOf(uk)<0)vl.push(uk);
    h+='<div class="fqty afitem-q">'
     +'<button class="btn g sm" data-qty="'+idx+'|-1" aria-label="'+esc(t("Less"))+'">−</button>'
     +'<button class="fqty-v" data-gram="'+idx+'" aria-label="'+esc(t(meas&&uk!=="g"?"Set amount":"Set grams"))+'">'
     +(meas&&uk!=="g"?fmtCount(qn)+' '+esc(t(unitLabel(uk,qn))):Math.round(it.grams)+tu(" g")+'')+'</button>'
     +'<button class="btn g sm" data-qty="'+idx+'|1" aria-label="'+esc(t("More"))+'">+</button></div>'
     +'<label class="afsel afunit"><span class="afunit-k">'+esc(t("Measured in"))+'</span>'
     +'<b class="afsel-v">'+esc(meas?t(UNAME[uk]):t("Servings"))+'</b>'
     +'<span class="ico ico-cdown" aria-hidden="true"></span>'
     +'<select data-qunit="'+idx+'" aria-label="'+esc(t("Measured in"))+'">'
     +'<option value=""'+(meas?'':' selected')+'>'+esc(t("Servings"))+' — '+esc(servs(it.food)[0][0])+'</option>'
     +'<optgroup label="'+esc(t("Weight"))+'">'
     +us.mass.map(function(k){return '<option value="'+k+'"'+(uk===k?' selected':'')+'>'+esc(t(UNAME[k]))+'</option>';}).join("")
     +'</optgroup>'
     +(vl.length?'<optgroup label="'+esc(t("By volume"))+'">'
       +vl.map(function(k){return '<option value="'+k+'"'+(uk===k?' selected':'')+'>'+esc(t(UNAME[k]))+'</option>';}).join("")
       +'</optgroup>':'')
     +'</select></label>'
     /* "Set grams" used to sit here as well, a second copy of the amount button. */
     +'<div class="facts">'
     +(it.alts&&it.alts.length>1?'<button data-swapfood="'+idx+'">'+esc(t("Change"))+'</button>':'')
     +'<button class="danger" data-dropitem="'+idx+'">'+esc(t("Remove"))+'</button></div>';}
  return h+'</div>';}

function unknownCard(it){
  return '<div class="afunk">'
   +'<div class="afunk-r"><span class="ico ico-warn" aria-hidden="true"></span><div class="afunk-t">'
   +'<div class="afunk-n">“'+esc(it.parsed.raw)+'”</div>'
   +'<div class="afunk-s">'+esc(t("We couldn’t calculate this yet"))+'</div></div></div>'
   +'<div class="afunk-a">'
   /* Add details puts the cursor on this phrase in the box above, so more can be
      typed about it — the brand, a serving, what is in it — and it is parsed again. */
   +'<button class="afunk-p" data-adddetail="'+esc(it.parsed.raw)+'">'+esc(t("Add details"))+'</button>'
   +'<button data-online="'+esc(it.parsed.query)+'">'+esc(t("Try again"))+'</button>'
   +'<button data-manual="'+esc(it.parsed.raw)+'">'+esc(t("Enter manually"))+'</button></div></div>';}

function vQuick(){
  var st=V.food||{},items=st.items||[],meal=curMeal();
  var known=items.filter(function(i){return i.status!=="unknown"&&i.status!=="suggest";});
  var lost=items.filter(function(i){return i.status==="unknown";});
  /* The frame's subtitle reads "AI Natural Language". This parser is a set of local
     rules, not a model — it is free and it works offline, which is the point of it —
     so the subtitle is the meal, as on every other food screen. */
  var h=afHead(t("Quick Add"),{back:'data-fmode="search"'});
  h+='<label class="aflbl" for="nlq">'+esc(t("Describe your meal"))+'</label>'
   +'<textarea id="nlq" class="afnl'+(lost.length?' warn':'')+'" rows="3"'
   +' placeholder="'+esc(t("3 eggs, 2 brown toast"))+'" autocapitalize="none" autocorrect="off">'
   +esc(st.q||"")+'</textarea>'
   +'<button class="btn g afparse" data-parse="1">'+esc(t("Find it"))+'</button>';
  if(items.length){
    if(lost.length)h+='<p class="afstat warn"><span class="ico ico-warn" aria-hidden="true"></span>'
      +esc(t("Partially parsed."))+' '+lost.length+' '
      +esc(t(lost.length===1?"item unknown.":"items unknown."))+'</p>';
    else if(known.length)h+='<p class="afstat ok"><span class="ico ico-check" aria-hidden="true"></span>'
      +esc(t("Found"))+' '+known.length+' '+esc(t(known.length===1?"item":"items"))+'</p>';}
  if(st.busy)h+=shimmer(t("Checking the online food database…"));
  else if(st.offline)h+=errCard(t("Unable to load nutrition data"),
      t("Bunyan works offline, but branded products come from Open Food Facts. Your own foods and the built-in database still work."),
      'data-online="'+esc(st.offline)+'"')
     +'<button class="btn g" data-manual="'+esc(st.offline)+'">'+esc(t("Enter it manually"))+'</button>';
  else if(st.noresult)h+=empty("search",t("Nothing found online"),
      t("Open Food Facts has no product under that name. Enter the numbers off the packet and Bunyan will remember it."),
      '<button class="btn" data-manual="'+esc(st.noresult)+'">'+esc(t("Enter it manually"))+'</button>');
  /* A near miss is offered, never taken: a wrong food quietly corrupts the day. */
  items.forEach(function(it,idx){
    if(it.status!=="suggest")return;
    h+='<div class="aflbl">'+esc(t("Did you mean"))+'… <span class="afq-echo">“'
     +esc(it.parsed.query)+'”</span></div><div class="afresults">'
     +(it.alts||[]).map(function(f,k){
        return '<div class="afres"><button class="afres-b" data-choose="'+idx+'|'+k+'">'+foodPic(f)
         +'<span class="afres-n">'+esc(foodName(f))+'</span>'
         +'<span class="afres-m">'+fmtN(f.kcal)+tu(" kcal")+' / 100 g</span></button></div>';}).join("")
     +'</div><button class="btn g sm afnone" data-dropitem="'+idx+'">'+esc(t("None of these"))+'</button>';});
  if(known.length){
    h+='<div class="aflbl">'+esc(t("Recognized foods"))+'</div>';
    known.forEach(function(it){h+=itemCard(it,items.indexOf(it));});}
  lost.forEach(function(it){h+=unknownCard(it);});
  if(known.length){
    var tot=sumNutrition(known.map(function(i){return i.n;}));
    h+='<div class="aftotal"><b>'+esc(t("Total"))+' ('+fmtN(tot.kcal)+tu(" kcal")+')</b>'
     +'<span>'+macroLine(tot,true)+'</span></div>'
     +'<button class="btn afcta" data-commit="1">'
     +esc(lost.length?t("Add recognized items"):t("Add all to")+" "+t(meal))+'</button>'
     +'<button class="btn g" data-savemeal="1">'+esc(t("Save this as a meal"))+'</button>';}
  return h;}

function vAddFood(){
  var st=V.food||{};
  var mode=st.mode||((st.items&&st.items.length)?"quick":"search");
  /* How to make it, for the amount chosen (4.93, ui/howto.js): a page of its own, back to the amount. */
  var hw=st.pick&&st.pick.how;
  if(mode==="detail"&&hw)return '<div class="fs fs-amt">'+afHead("",{back:'data-fhow="0"',sub:'<span class="afsub"><b>'+esc(foodName(st.pick.food))+'</b></span>'})+hw.view(st.pick.food,pickAmount(st.pick).g,hw.step)+'</div>';
  if(mode==="detail"&&st.pick)return vDetail();
  if(mode==="quick")return vQuick();
  return vSearch();}

/* ---- Enter manually (13:464) ------------------------------------------------- */
/* An input as wide as what is in it, so its unit sits beside the number the way the
   frames draw "450 kcal" — stretched to fill, the unit drifted to the far edge. The
   input handler in app.js keeps it fitted while typing. */
function fitCh(val,ph){
  return Math.max(String(val==null?"":val).length,String(ph||"").length,1)+0.6;}
function tile(id,label,unit,val,ph,mode){
  return '<label class="aftile" for="'+id+'">'+'<span class="aftile-k">'+esc(label)+'</span>'
   +'<span class="aftile-v"><input id="'+id+'" type="number" inputmode="'+mode+'" style="width:'+fitCh(val,ph)+'ch"'
   +' placeholder="'+esc(ph)+'" value="'+esc(val==null?"":String(val))+'">'
   +'<i>'+esc(unit)+'</i></span></label>';}
function vManual(){
  var mf=V.sd||{},meal=mf.meal||mealNow();
  var h=afHead(t("Enter manually"),{back:'data-fbackadd="1"',
    sub:'<span class="afsub">'+esc(t("Create custom food"))+'</span>'});
  if(mf.bc)h+='<p class="afnote">'+esc(t("Barcode"))+' <span class="num">'+esc(mf.bc)+'</span> — '
    +esc(t("saving this to your foods will make it scan offline next time."))+'</p>';
  h+='<label class="aflbl" for="mf_n">'+esc(t("Food name"))+'</label>'
   +foodName1(mf.ph,mf.name)
   +'<label class="aflbl" for="mf_s">'+esc(t("Serving size"))+'</label>'
   +'<input id="mf_s" class="affield" placeholder="'+esc(t("1 serving"))+'" value="'+esc(mf.s||"")+'">'
   +'<div class="aflbl">'+esc(t("Macronutrients"))+'</div>'
   +'<div class="aftiles">'
   +tile("mf_k",t("Calories"),t("kcal"),mf.k,t("Auto"),"numeric")
   +tile("mf_p",t("Protein"),t("g"),mf.p,"0","decimal")
   +tile("mf_c",t("Carbs"),t("g"),mf.c,"0","decimal")
   +tile("mf_f",t("Fat"),t("g"),mf.f,"0","decimal")
   +'</div><p class="afnote">'+esc(t("Leave calories blank and Bunyan works them out from the macros."))+'</p>'
   /* One button and a switch, as the frame has it, in place of two buttons that did
      the same thing except for one side effect. The label follows the switch. */
   +'<label class="aftoggle"><span>'+esc(t("Save to My Foods"))+'</span>'
   +'<input type="checkbox" id="mf_save" role="switch" checked><i aria-hidden="true"></i></label>'
   +'<button class="btn afcta" id="mf_go" data-savemanual="1">'
   +esc(t("Save and add to"))+' '+esc(t(meal))+'</button>';
  return h;}

export {afHead, fitCh, pickAmount, tile as afTile, servs, vAddFood, vManual};
