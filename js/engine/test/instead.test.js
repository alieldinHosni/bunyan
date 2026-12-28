/* A planned food's stand-ins (engine/mealplan.js insteadOf, 4.78), and a day's own copy of its plan
   (engine/meals.js). Every food of plans built for six ways of eating is swapped, and each stand-in is
   allowed, close, and a serving someone would eat. */
import {allowed, buildMealPlan, insteadGroups, insteadOf, itemOf, matching} from "../mealplan.js";
import {ownPlanFor, planChanged, planFor, slotsOn} from "../meals.js";
import {FOODDB} from "../nutrition.js";
import {DEF, normalize} from "../../schema.js";
import {dayRec, S, setS} from "../../state.js";

function run(t){
  if(!FOODDB){t.ok(false,"the food list is needed");return;}
  var by={};FOODDB.forEach(function(f){by[f.id]=f;});
  /* What a dish is made of, by name: written here apart from the rules that are being tested (4.88: a grilled fish, a
     kebab and a tray of potatoes with chicken were given to vegans, as nothing in their ids says so). */
  var IS={vegan:"adana singari batates_ferakh moghrabieh bukhari_rice brik gozleme quesadilla souvlaki mahshi_basal kofta tilapia_ck egg_boiled honey",
    veg:"adana singari batates_ferakh macarona_ferakh moghrabieh saleeg zurbian quzi iskender pide general_tso chow_mein carbonara pastilla quiche"},
    NO={fish:"singari brik tilapia_ck masgouf shrimp_ck thai_green_curry",poultry:"batates_ferakh macarona_ferakh moghrabieh thai_green_curry souvlaki pastilla general_tso chow_mein",
      redmeat:"adana iskender zurbian quzi carbonara kofta tarb",gluten:"soba lo_mein negresco regag bataw eggah baladi",dairy:"quesadilla gozleme labneh","p:":"feta greek_salad goat_cheese fesikh kebda_eskandarani"},slip=[];
  Object.keys(IS).forEach(function(d){IS[d].split(" ").forEach(function(id){if(!by[id]||allowed(by[id],{diet:d}))slip.push(d+" "+id);});});
  Object.keys(NO).forEach(function(k){NO[k].split(" ").forEach(function(id){if(!by[id]||allowed(by[id],{avoid:[k]}))slip.push("no "+k+" "+id);});});
  t.eq(slip,[],"a dish is kept from whoever does not eat what is in it");
  /* What a dish holds, for an allergy or a diet: by the dish, not its id. */
  var no=function(id,k){return !allowed(by[id],{avoid:[k]});},diet=function(id,d){return allowed(by[id],{diet:d});};
  t.eq([["shakshuka","eggs"],["mayonnaise","eggs"],["ayran","dairy"],["butter","dairy"],["harees","gluten"],["fattoush","gluten"],["tabbouleh","gluten"],["hummus_dip","sesame"],["baba_ganoush","sesame"],["tameya","sesame"],["tempeh","soy"],["granola","nuts"],["kabsa","poultry"],["mince_cooked","redmeat"],["calamari","fish"]]
    .filter(function(x){return !no(x[0],x[1]);}),[],"an allergy or a food left out catches the dishes that hold it");
  t.eq(["ayran","harees","maqluba","grilled_platter","shakshuka","honey","butter"].filter(function(id){return diet(id,"vegan");}),[],"none of these for a vegan");
  t.eq(["soy_milk","almond_milk","tofu_firm","lentils","salata_baladi"].filter(function(id){return !diet(id,"vegan");}),[],"and these are");
  t.eq([no("salata_baladi","gluten"),no("mandi","redmeat"),no("duck_egg","poultry")],[false,false,false],"nothing ruled out by the accident of its name");
  /* What a food's own name says is in it, it holds (4.93: a burrito with cheese, a borek and a peanut brittle did not). */
  var SAYS={dairy:[/chees|\bmilk|cream|yog|(^|[^a-z])butter\b|labneh|\blatte|paneer/i,/^(peanut_butter|almond_butter|cashew_butter|soy_|oat_milk|almond_milk|rice_milk|coconut_|burger$)/],peanuts:[/peanut|foleya/i,/^$/],eggs:[/\begg|omelet|mayon/i,/^(aubergine)/],nuts:[/almond|walnut|pistach|cashew|hazel|pecan/i,/^$/],
    sesame:[/sesame|tahin/i,/^$/],shellfish:[/shrimp|prawn|crab|lobster|squid|calamari|clam|mussel|oyster|octopus|seafood/i,/^$/],fish:[/\bfish|tuna|salmon|sardine|mackerel/i,/^$/],gluten:[/bread|pasta|noodle|spaghetti|biscuit|cookie|croissant|pizza|bulgur|freekeh|barley|sandwich/i,/^rice_/]},mute=[];
  FOODDB.forEach(function(f){Object.keys(SAYS).forEach(function(k){if(SAYS[k][0].test(f.n)&&!SAYS[k][1].test(f.id)&&allowed(f,{avoid:[k]}))mute.push(f.id+" "+k);});});
  t.eq(mute,[],"what its name says is in it, it holds");
  var tot=0,none=[],wrong=[],three=0;
  [{},{avoid:["dairy"]},{avoid:["eggs"]},{avoid:["gluten"]},{diet:"veg"},{diet:"vegan"}].forEach(function(pref){[3,4,5].forEach(function(mm){
    buildMealPlan({kcal:2000,p:140,c:210,f:65},Object.assign({meals:mm,style:"egy"},pref)).forEach(function(m){m.items.forEach(function(it){
      tot++;var not={};m.items.forEach(function(x){not[x.fid]=1;});
      var r=insteadOf(it,{pref:pref,n:3,not:not}),veg=by[it.fid].cat==="Vegetables";if(!r.length)none.push(it.fid);if(r.length===3)three++;
      r.forEach(function(x){var say=function(w){wrong.push(w+": "+it.fid+" "+it.grams+" → "+x.items.map(function(y){return y.fid+" "+y.grams;}).join("+")+" "+JSON.stringify(pref));};
        x.items.forEach(function(y){if(!allowed(by[y.fid],pref))say("not allowed");if(not[y.fid])say("already in the meal");if(y.grams>500||y.grams<5)say("not a serving");});
        if(x.near||veg)return;
        if(Math.abs(x.d.kcal)>Math.max(40,it.kcal*.1)+1)say("energy "+Math.round(x.d.kcal));
        if(Math.abs(x.d.p)>Math.max(5,it.p*.15)+.5)say("protein "+Math.round(x.d.p));
        if(Math.abs(x.d.c)>Math.max(8,it.c*.2)+.5)say("carbs "+Math.round(x.d.c));
        if(Math.abs(x.d.f)>Math.max(4,it.f*.2)+.5)say("fat "+Math.round(x.d.f));});});});});});
  t.eq(wrong.slice(0,6),[],tot+" planned foods: every stand-in may be eaten and is as close as it says ("+wrong.length+" wrong)");
  t.ok(none.length<=tot*.03&&three>=tot*.85,"nearly all have three: "+three+" of "+tot+", none for "+none.length+" ("+none.filter(function(x,i,a){return a.indexOf(x)===i;})+")");
  var om=insteadOf(itemOf({f:by.omelette,g:150}),{n:3}).map(function(x){return x.items[0].fid;});
  t.ok(om.filter(function(id){return /egg|omelette/.test(id);}).length<=1,"not an egg for an egg three times: "+om);
  t.ok(insteadOf(itemOf({f:by.tomato,g:100}),{n:3}).every(function(x){return by[x.items[0].fid].cat==="Vegetables";}),"a vegetable for a vegetable");
  t.eq(insteadOf({fid:"x",kcal:0},{}),[],"nothing to stand in for: nothing");
  /* The page's three lists (4.83, owner 28 Dec: "way more and more relevant and first based on preference"). */
  var egg=itemOf({f:by.egg_boiled,g:200}),G=insteadGroups(egg,{liked:{omelette:1,shakshuka:1},eaten:{ful:1},home:true}),ids=function(l){return l.map(function(x){return x.items[0].fid;});},all=G.yours.concat(G.close,G.more);
  t.eq(ids(G.yours).sort(),["ful","omelette","shakshuka"],"what they like and eat comes first");
  t.ok(all.length>=25&&["menemen","halloumi","egg_fried"].every(function(id){return ids(all).indexOf(id)>=0;}),"many, from the whole library: "+all.length);
  t.ok(!/tofu|skyr|parmesan/.test(ids(G.close).join()),"everyday food before the unusual: "+ids(G.close));
  t.eq(ids(insteadGroups(egg,{liked:{omelette:1},pref:{avoid:["eggs"]}}).yours),[],"liked but left out: not offered");
  var odd=[],n=0;[{},{avoid:["dairy"]},{diet:"vegan"}].forEach(function(pref){buildMealPlan({kcal:2000,p:140,c:210,f:65},Object.assign({meals:4,style:"egy"},pref)).forEach(function(m){m.items.forEach(function(it){
    var g=insteadGroups(it,{pref:pref}),seen={};g.yours.concat(g.close,g.more).forEach(function(x){n++;
      var k=x.items.map(function(y){return y.fid;}).join("+");if(seen[k])odd.push("twice "+k);seen[k]=1;
      x.items.forEach(function(y){if(!allowed(by[y.fid],pref))odd.push("not allowed "+y.fid);var s=/^([\d.]+)½? × (tbsp|tsp)/.exec(y.label);if(s&&+s[1]>6||y.grams>500)odd.push(y.label+" "+y.fid+" for "+it.fid);});});});});});
  t.eq(odd.slice(0,6),[],n+" choices: each allowed, once, and a serving someone would eat ("+odd.length+" wrong)");
  t.ok(FOODDB.every(function(f){var m=f.kcal>0&&matching(f,egg);return !m||m.kcal<=egg.kcal*1.25&&m.grams>0;}),"any food searched for in its place comes in an amount that matches, or less");

  /* A plan held to little protein (4.84, kidney disease): it came to twice what was asked. */
  var hi=[];[[1800,55,250,64],[1800,66,240,64],[2200,60,320,75],[1600,50,220,58]].forEach(function(x){[3,4,5].forEach(function(mm){
    var pl=buildMealPlan({kcal:x[0],p:x[1],c:x[2],f:x[3]},{meals:mm,style:"egy"}),sum=function(k){return pl.reduce(function(a,m){return a+m.items.reduce(function(b,i){return b+i[k];},0);},0);};
    if(sum("p")>x[1]*1.4||Math.abs(sum("kcal")-x[0])>x[0]*.1)hi.push(x[1]+" g in "+mm+" meals: "+Math.round(sum("p"))+" g, "+Math.round(sum("kcal"))+" of "+x[0]);});});
  t.eq(hi,[],"a small protein target is kept to, and the energy still met");
  var keep=S,db=normalize(JSON.parse(JSON.stringify(DEF)));setS(db);
  S.mealSlots=[{id:"Breakfast",plan:[itemOf({f:by.omelette,g:150}),itemOf({f:by.tomato,g:100})]}];
  var d="2026-12-20",c=ownPlanFor("Breakfast",d,dayRec(d));
  t.eq(planChanged("Breakfast",d),false,"looked at, not changed");
  c.items.splice(0,1,itemOf({f:by.halloumi,g:75}));
  t.eq([planFor("Breakfast",d)[0].fid,planFor("Breakfast","2026-12-21")[0].fid,S.mealSlots[0].plan[0].fid,planChanged("Breakfast",d)],["halloumi","omelette","omelette",true],"that day alone; the plan and the next day are as they were");
  t.eq(slotsOn(d)[0].plan[0].fid,"halloumi","and the coach reads that day's");
  S.mealSlots[0].plan=[itemOf({f:by.ful,g:200})];
  t.eq([planFor("Breakfast",d)[0].fid,planChanged("Breakfast",d)],["ful",false],"a new plan: an old day's change does not stand on it");
  setS(keep);}

export {run};
