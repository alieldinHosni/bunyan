/* Bunyan — how to make it (4.93)
   Owner, 28 Dec: "Do you think we should add the ingredients and preparation for shakes … or that would be too much?
   I am trying to fill the app and make it simple", then "use your best judgement on which to have them and which not,
   but make sure the steps are easy and clear, and don't make the app overwhelmed".
   So: every drink with a recipe, and eight things made in a few minutes (tools/dishes.py QUICK). Not dishes: everybody
   cooks molokhia their own way. A closed line on the food's own page; opened, what goes in it for the amount chosen
   there, by the scoop, spoon and piece, and three steps. Fetched when it is first opened. */
import {t, tu} from "../i18n/dict.js";
import {esc} from "../util.js";
import {S} from "../state.js";

/* What each is called, and how it is measured: [name, grams of one, what one is]. ml: a liquid. A piece has no unit. */
var ING={whey:["Whey protein",30,"scoop"],soyp:["Soy protein",30,"scoop"],milk:["Milk","ml"],skim:["Skimmed milk","ml"],soymilk:["Soy milk","ml"],almondm:["Almond milk","ml"],
  orangej:["Orange juice","ml"],carrotj:["Carrot juice","ml"],water:["Water and ice","ml"],coconutm:["Coconut milk","ml"],yog:["Yogurt"],yogg:["Greek yogurt, 0%"],cream:["Cream",15,"tbsp"],
  oatsd:["Oats",10,"tbsp"],barleyf:["Barley flour",9,"tbsp"],pb:["Peanut butter",16,"tbsp"],hazelspread:["Chocolate hazelnut spread",19,"tbsp"],honey:["Honey",7,"tsp"],sugar:["Sugar",4,"tsp"],cocoa:["Cocoa powder",5,"tbsp"],coffee:["Instant coffee",1.5,"tsp"],
  chia:["Chia seeds",12,"tbsp"],milkp:["Milk powder",8,"tbsp"],condensed:["Condensed milk",20,"tbsp"],grenadine:["Pomegranate syrup",20,"tbsp"],tahini:["Tahini",15,"tbsp"],olive:["Olive oil",14,"tbsp"],oil:["Oil",14,"tbsp"],ghee:["Ghee",14,"tbsp"],
  banana:["Banana",110,""],apple:["Apple",160,""],avocado:["Avocado",140,""],egg:["Egg",50,""],kiwi:["Kiwi",75,""],guava:["Guava",90,""],figs:["Fresh figs",50,""],prickly:["Prickly pears",100,""],dates:["Dates",8,""],figsd:["Dried figs",10,""],prunes:["Prunes",10,""],apridry:["Dried apricots",7,""],
  cookie:["Chocolate biscuits",12,""],lemonj:["Lemon, squeezed",40,""],garlic:["Garlic cloves",4,""],pita:["Pita bread",60,""],
  mango:["Mango"],straw:["Strawberries"],blueb:["Blueberries"],pineapple:["Pineapple"],cantaloupe:["Cantaloupe"],spinach:["Spinach"],cucumber:["Cucumber"],beetr:["Beetroot, boiled"],tomato:["Tomatoes"],onion:["Onion"],chickpeac:["Chickpeas, boiled"],feta:["White cheese"],mince85_:["Minced beef"],
  icecream:["Vanilla ice cream"],halva:["Halawa"],almond:["Almonds"],walnut:["Walnuts"],pine:["Pine nuts"],raisin:["Raisins"],mint:["Fresh mint"],ginger:["Fresh ginger"]};
/* What weighs too little to count, and gives it its name. */
var PINCH={matcha_latte:["Matcha powder","1 tsp"],turmeric_milk:["Turmeric","½ tsp"],cinnamon_milk:["Cinnamon","½ tsp"],mint_tea:["Green tea","1 tsp"],balila_hummus:["Cumin","½ tsp"]};
var STEPS={
  shaker:["Pour {a} into a shaker or a bottle with a lid.","Add the rest and close it well.","Shake for 20 seconds and drink it cold."],
  blend:["Pour {a} into the blender.","Add everything else. A few ice cubes make it colder and thicker.","Blend for about a minute, until it is smooth."],
  fruit:["Peel the fruit if it needs it, and cut it up.","Blend it with the rest for about a minute.","Strain it if you like it clear, and drink it cold."],
  mix:["Pour the juices into one glass.","Stir, and drink it cold."],
  hot:["Warm the milk on a low heat, without boiling it.","Stir in the rest until it is smooth.","Pour it into a cup."],
  steep:["Put everything except what sweetens it in a cup, and pour hot water over it.","Leave it for five minutes, then strain it.","Sweeten it, and drink it warm."],
  spanish_latte:["Stir the coffee into a little hot water.","Put the condensed milk, ice and cold milk in a glass.","Pour the coffee on top and stir."],
  matcha_latte:["Whisk the matcha and sugar into a little hot water until there are no lumps.","Fill a glass with milk, cold with ice or warm.","Pour the matcha over it."],
  jallab:["Stir the syrup into cold water.","Add ice.","Put the raisins and pine nuts on top."],
  fakhfakhina:["Cut the fruit into small pieces, into a tall glass.","Pour the juice over it.","Put the ice cream on top."],
  talbina:["Stir the barley flour into the cold milk until there are no lumps.","Cook it on a low heat for about ten minutes, stirring, until it thickens.","Sweeten it with the honey."],
  eggs_dates:["Take the stones out of the dates and cut them up.","Warm them in the ghee for a minute, until they are soft.","Add the eggs and stir until they are cooked through."],
  gebna_tomato:["Mash the cheese with a fork.","Add the tomato, cut small.","Mix, and pour the oil on top."],
  msabbaha:["Warm the chickpeas.","Mix the tahini, lemon and crushed garlic with a little water until it is smooth.","Pour it over the chickpeas, and the oil on top."],
  balila_hummus:["Warm the chickpeas in a little of their water.","Add the lemon, crushed garlic and cumin.","Pour the oil on top."],
  masoob:["Toast the bread and crumble it.","Mash it with the banana.","Put the cream and honey on top."],
  makhlama:["Fry the onion in the oil, then the mince until it is brown.","Add the tomatoes and let them soften for five minutes.","Break the eggs on top, cover, and leave them until they are cooked through."],
  khoshaf:["Wash the dried fruit.","Pour hot water over it with the sugar, and leave it to cool.","Keep it in the fridge overnight, and put the almonds on top."]};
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
function spoons(c,u){if(!(S.prefs&&S.prefs.lang==="ar"))return c+" "+u+(u==="scoop"&&parseFloat(c)>1?"s":"");
  return c==="2"?t("2 "+u+"s"):/^([3-9]|10)$/.test(c)?c+" "+t(u+"s"):c+" "+t(u);}
/* → [how much, and in grams beside it when that says more]. */
function amount(k,g){
  var x=ING[k]||[k],w=near(g)+tu(" g");
  if(x[1]==="ml")return [Math.round(g/10)*10+" "+t("ml"),""];
  if(!x[1])return [w,""];
  /* A whole egg, a whole date. */
  if(WHOLE[k])return [String(Math.max(1,Math.round(g/x[1]))),w];
  var c=count(g/x[1]);return [x[2]?spoons(c,x[2]):c,w];}
/* Markup for g grams of the food f. */
function howHtml(f,g){
  var p=parts(f),k=g/p.one,l=p.l,wet=l.filter(function(x){return WET[x[0]];}).sort(function(a,b){return b[1]*WET[b[0]]-a[1]*WET[a[0]];})[0],
    name=function(key){return t((ING[key]||[key])[0]);},say=wet?t(THE[wet[0]]):"",n=function(x){return esc(x).replace(/[0-9½¼¾][0-9½¼¾.,]*/g,'<span class="num">$&</span>');};
  var hot=/^(steep|matcha_latte)$/.test(kindOfHow(f,l));if(hot)name=function(key){return t(key==="water"?"Hot water":(ING[key]||[key])[0]);};
  var row=function(a,b,c){return '<li><span>'+esc(a)+'</span><b>'+n(b)+'</b>'+(c?'<small>'+n(c)+'</small>':'')+'</li>';},pinch=PINCH[f.id];
  return '<section class="fs-how" aria-label="'+esc(t("How to make it"))+'"><ul>'+l.map(function(x){var a=amount(x[0],x[1]*k);return row(name(x[0]),a[0],a[1]);}).join("")
   +(pinch?row(t(pinch[0]),t(pinch[1])):'')+'</ul><ol>'+STEPS[kindOfHow(f,l)].map(function(s){return '<li>'+esc(t(s).replace("{a}",say))+'</li>';}).join("")+'</ol></section>';}
export {howHtml, ING, PINCH, STEPS, THE};
