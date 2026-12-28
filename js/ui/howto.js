/* Bunyan — how to make it (4.93)
   Owner, 28 Dec: "Do you think we should add the ingredients and preparation for shakes … or that would be too much?
   I am trying to fill the app and make it simple", then "use your best judgement on which to have them and which not,
   but make sure the steps are easy and clear, and don't make the app overwhelmed".
   So: every drink with a recipe, and eight things made in a few minutes (tools/dishes.py QUICK). Not dishes: everybody
   cooks molokhia their own way. A page of its own (owner, 28 Dec, of a table and three paragraphs opened under the
   food: "like poor design, AI forms, PDF, not an app, and too much for the eye"): what goes in it as photos, the
   amount under each, and one short step at a time, with what that step takes lit. Fetched when it is first opened. */
import {t, tu} from "../i18n/dict.js";
import {esc} from "../util.js";
import {S} from "../state.js";
import {foodPic} from "../data/foodicons.js";
import {fi, goBtn} from "./plate.js";

/* What each is called, and how it is measured: [name, grams of one, what one is]. ml: a liquid. A piece has no unit. */
var ING={whey:["Whey protein",30,"scoop"],soyp:["Soy protein",30,"scoop"],milk:["Milk","ml"],skim:["Skimmed milk","ml"],soymilk:["Soy milk","ml"],almondm:["Almond milk","ml"],
  orangej:["Orange juice","ml"],carrotj:["Carrot juice","ml"],water:["Water and ice","ml"],coconutm:["Coconut milk","ml"],yog:["Yogurt"],yogg:["Greek yogurt, 0%"],cream:["Cream",15,"tbsp"],
  oatsd:["Oats",10,"tbsp"],barleyf:["Barley flour",9,"tbsp"],pb:["Peanut butter",16,"tbsp"],hazelspread:["Chocolate hazelnut spread",19,"tbsp"],honey:["Honey",7,"tsp"],sugar:["Sugar",4,"tsp"],cocoa:["Cocoa powder",5,"tbsp"],coffee:["Instant coffee",1.5,"tsp"],
  chia:["Chia seeds",12,"tbsp"],milkp:["Milk powder",8,"tbsp"],condensed:["Condensed milk",20,"tbsp"],grenadine:["Pomegranate syrup",20,"tbsp"],tahini:["Tahini",15,"tbsp"],olive:["Olive oil",14,"tbsp"],oil:["Oil",14,"tbsp"],ghee:["Ghee",14,"tbsp"],
  banana:["Banana",110,""],apple:["Apple",160,""],avocado:["Avocado",140,""],egg:["Egg",50,""],kiwi:["Kiwi",75,""],guava:["Guava",90,""],figs:["Fresh figs",50,""],prickly:["Prickly pears",100,""],dates:["Dates",8,""],figsd:["Dried figs",10,""],prunes:["Prunes",10,""],apridry:["Dried apricots",7,""],
  cookie:["Chocolate biscuits",12,""],lemonj:["Lemon, squeezed",40,""],garlic:["Garlic cloves",4,""],pita:["Pita bread",60,""],
  mango:["Mango"],straw:["Strawberries"],blueb:["Blueberries"],pineapple:["Pineapple"],cantaloupe:["Cantaloupe"],spinach:["Spinach"],cucumber:["Cucumber"],beetr:["Beetroot, boiled"],tomato:["Tomatoes"],onion:["Onion"],chickpeac:["Chickpeas, boiled"],feta:["White cheese"],mince85_:["Minced beef"],
  icecream:["Vanilla ice cream"],halva:["Halawa"],almond:["Almonds"],walnut:["Walnuts"],pine:["Pine nuts"],raisin:["Raisins"],mint:["Fresh mint"],ginger:["Fresh ginger"]};
/* The food whose photo each is, where the name here is not the food list's. */
var PIC={soyp:"whey",skim:"milk_skim",soymilk:"soy_milk",almondm:"almond_milk",orangej:"orange_juice",carrotj:"carrot_juice",coconutm:"coconut_milk",yog:"yogurt",yogg:"greek_yog_0",cream:"eshta",oatsd:"oats",barleyf:"oat_flour",pb:"peanut_butter",
  hazelspread:"chocolate_milk_bar",cocoa:"cocoa_powder",coffee:"nescafe",milkp:"milk_powder",condensed:"condensed_milk",grenadine:"pomegranate_juice",tahini:"tahina",olive:"olive_oil",oil:"sunflower_oil",prickly:"prickly_pear",figsd:"figs_dry",apridry:"apricot_dry",cookie:"biscuit_choc",
  lemonj:"lemon",straw:"strawberry",blueb:"blueberries",spinach:"spinach_raw",beetr:"beetroot",chickpeac:"chickpea",mince85_:"beef_mince_lean",icecream:"ice_cream",halva:"halawa",almond:"almonds",walnut:"walnuts",raisin:"raisins"};
/* What weighs too little to count, and gives it its name: [name, how much]. */
var PINCH={matcha_latte:["Matcha powder","1 tsp"],turmeric_milk:["Turmeric","½ tsp"],cinnamon_milk:["Cinnamon","½ tsp"],mint_tea:["Green tea","1 tsp"],balila_hummus:["Cumin","½ tsp"]};
/* Each step: what is done, in one short line, and what it is done with. "wet": what is poured first; "rest": all but
   that; "all"; "pinch": the spice. */
var STEPS={
  shaker:[["Pour {a} into a shaker.","wet"],["Add the rest and close it well.","rest"],["Shake for 20 seconds.","all"]],
  blend:[["Pour {a} into the blender.","wet"],["Add the rest, with a little ice.","rest"],["Blend for a minute.","all"]],
  fruit:[["Cut up the fruit.","rest"],["Blend everything for a minute.","all"],["Strain it if you like, and drink it cold.","all"]],
  mix:[["Pour them into one glass.","all"],["Stir, and drink it cold.","all"]],
  hot:[["Warm the milk, without boiling it.","wet"],["Stir in the rest.","rest"]],
  steep:[["Put these in a cup.","ginger mint lemonj pinch"],["Pour in hot water, and wait five minutes.","water"],["Strain it, then sweeten it.","sugar honey"]],
  spanish_latte:[["Stir the coffee into a little hot water.","coffee water"],["Put these in a glass with ice.","milk condensed"],["Pour the coffee on top.","coffee"]],
  matcha_latte:[["Whisk these until there are no lumps.","pinch sugar water"],["Fill a glass with milk, cold or warm.","milk"],["Pour the matcha on top.","pinch"]],
  jallab:[["Stir the syrup into cold water.","grenadine water"],["Add ice, with these on top.","raisin pine"]],
  fakhfakhina:[["Cut the fruit into a tall glass.","mango straw banana guava kiwi apple cantaloupe pineapple avocado"],["Pour the juice over it.","orangej"],["Put the ice cream on top.","icecream"]],
  talbina:[["Stir the flour into the cold milk.","barleyf milk"],["Cook on a low heat for ten minutes, stirring.","barleyf milk"],["Sweeten it with the honey.","honey"]],
  eggs_dates:[["Take the stones out, and soften the dates in the ghee.","dates ghee"],["Add the eggs, and stir until they are cooked.","egg"]],
  gebna_tomato:[["Mash the cheese with a fork.","feta"],["Add the tomato, cut small.","tomato"],["Pour the oil on top.","olive"]],
  msabbaha:[["Warm the chickpeas.","chickpeac"],["Mix these with a little water.","tahini lemonj garlic"],["Pour it over, and the oil on top.","olive"]],
  balila_hummus:[["Warm the chickpeas.","chickpeac"],["Add these.","lemonj garlic pinch"],["Pour the oil on top.","olive"]],
  masoob:[["Toast the bread and crumble it.","pita"],["Mash it with the banana.","banana"],["Put these on top.","cream honey"]],
  makhlama:[["Fry the onion, then the mince until it is brown.","oil onion mince85_"],["Add the tomatoes for five minutes.","tomato"],["Add the eggs, and cover until they are cooked.","egg"]],
  khoshaf:[["Wash the dried fruit.","dates prunes apridry figsd raisin"],["Pour hot water over it with the sugar.","sugar"],["Leave it in the fridge overnight. Almonds on top.","almond"]]};
var AS={smoothie_green:"blend",smoothie_tropical:"blend",orange_carrot:"mix",beet_juice_mix:"fruit",cinnamon_milk:"hot",turmeric_milk:"hot",ginger_lemon:"steep",mint_tea:"steep"};
/* As a step says it. */
var THE={milk:"the milk",skim:"the skimmed milk",soymilk:"the soy milk",almondm:"the almond milk",water:"the water",orangej:"the orange juice",yog:"the yogurt",yogg:"the yogurt"};
var WET={milk:1,skim:1,soymilk:1,almondm:1,water:1,orangej:1,yog:.5,yogg:.5};

/* The recipe with the water or ice that fills the glass, which weighs and counts for nothing. */
function parts(f){
  var one=(f.s&&f.s[0]&&f.s[0][1])||100,sum=f.r.reduce(function(a,x){return a+x[1];},0),l=f.r.slice();
  if(f.cat==="Beverages"&&one-sum>25)l.push(["water",one-sum]);
  return {one:one,l:l};}
function kindOfHow(f,l){
  if(STEPS[f.id])return f.id;if(AS[f.id])return AS[f.id];
  var has=function(k){return l.some(function(x){return x[0]===k;});};
  if((has("whey")||has("soyp"))&&l.every(function(x){return WET[x[0]]===1||/^(whey|soyp|coffee|cocoa)$/.test(x[0]);}))return "shaker";
  return l.some(function(x){return /^(milk|skim|soymilk|almondm|yog|yogg)$/.test(x[0]);})?"blend":l.some(function(x){return x[0]==="whey";})?"blend":"fruit";}
/* 1.5 → 1½: to the half, and to the quarter under one. */
function count(n){
  if(n<1){var q=Math.max(1,Math.round(n*4));return q===4?"1":["","¼","½","¾"][q];}
  var h=n<3?Math.round(n*4)/4:Math.round(n*2)/2;return Math.floor(h)+["","¼","½","¾"][h%1*4];}
function near(g){return g<20?Math.max(1,Math.round(g)):Math.round(g/5)*5;}
var WHOLE={egg:1,dates:1,figsd:1,prunes:1,apridry:1,cookie:1,garlic:1};
/* "2 scoops"; in Arabic two is a word of its own, and three to ten take the plural. */
function spoons(c,u){if(!(S.prefs&&S.prefs.lang==="ar"))return c+" "+u+(u==="scoop"&&/^([2-9]|1.)/.test(c)?"s":"");
  return c==="2"?t("2 "+u+"s"):/^([3-9]|10)$/.test(c)?c+" "+t(u+"s"):c+" "+t(u);}
/* → how much, in one measure: by the spoon and piece where it has one, else by weight. */
function amount(k,g){
  var x=ING[k]||[k];
  if(x[1]==="ml")return Math.round(g/10)*10+" "+t("ml");
  if(!x[1])return near(g)+tu(" g");
  /* A whole egg, a whole date. */
  if(WHOLE[k])return String(Math.max(1,Math.round(g/x[1])));
  var c=count(g/x[1]);return x[2]?spoons(c,x[2]):c;}
/* The page: g grams of the food f, at step n (from 0). It stands on the amount page's sheet, or on one of its own. */
function howHtml(f,g,n){
  var p=parts(f),k=g/p.one,l=p.l,kind=kindOfHow(f,l),st=STEPS[kind],pinch=PINCH[f.id],hot=/^(steep|matcha_latte)$/.test(kind);
  n=Math.min(st.length-1,Math.max(0,n||0));
  var wet=l.filter(function(x){return WET[x[0]];}).sort(function(a,b){return b[1]*WET[b[0]]-a[1]*WET[a[0]];})[0],
    num=function(x){return esc(x).replace(/[0-9½¼¾][0-9½¼¾.,]*/g,'<span class="num">$&</span>');},
    on=function(key){var w=st[n][1];return w==="all"||(w==="wet"?wet&&key===wet[0]:w==="rest"?!wet||key!==wet[0]:w.split(" ").indexOf(key)>=0);},
    one=function(key,food,name,much){return '<li'+(on(key)?' class="on"':'')+'>'+foodPic(food)+'<b>'+num(much)+'</b><small>'+esc(name)+'</small></li>';};
  return '<section class="fs-make" aria-label="'+esc(t("How to make it"))+'">'
   +'<ul'+(l.length>6?' class="many"':'')+'>'+l.map(function(x){return one(x[0],{id:PIC[x[0]]||x[0],n:(ING[x[0]]||x)[0]},t(x[0]==="water"&&hot?"Hot water":(ING[x[0]]||x)[0]),amount(x[0],x[1]*k));}).join("")
   +(pinch?one("pinch",{id:pinch[0]==="Green tea"?"green_tea":"",n:pinch[0]},t(pinch[0]),t(pinch[1])):'')+'</ul>'
   +'<div class="fs-hs" role="group" aria-live="polite"><i aria-hidden="true">'+st.map(function(x,i){return '<s'+(i<=n?' class="on"':'')+'></s>';}).join("")+'</i>'
   +'<p>'+esc(t(st[n][0]).replace("{a}",wet?t(THE[wet[0]]):""))+'</p></div>'
   +'<div class="fs-hb">'+(n?'<button class="fs-hp" data-hownext="'+(n-1)+'" aria-label="'+esc(t("Previous step"))+'">'+fi("left")+'</button>':'')
   +(n<st.length-1?goBtn('data-hownext="'+(n+1)+'"',esc(t("Next")),"right","afcta"):goBtn('data-hownext="end"',esc(t("Done")),"check","afcta"))+'</div></section>';}
export {howHtml, ING, PIC, PINCH, STEPS, THE};
