/* Bunyan — nutrition
   Food database, natural-language parsing and macro maths. */
import {t} from "../i18n/dict.js";
import {S, saveDB} from "../state.js";
import {num, today, uid} from "../util.js";
import {habits} from "./habits.js";
import {fuzzyRank, matchScore, norm, tokenMatch} from "./text.js";
/* An item list's totals live with the rest of the intake maths, which reads no state. */
import {sumNutrition} from "./intake.js";

/* ============================================================================
   NUTRITION ENGINE — pure functions, no DOM, no side effects.
   Layer order: local db -> user's own foods -> Open Food Facts -> manual.
   ========================================================================== */
var FOODDB=null, FOODDB_TRIED=false;

var FOOD_WAIT=[],FOOD_FAILED=0;
function loadFoods(cb){
  /* Asked for while it is on its way: told when it is in, not before (owner, 22 Dec: the
     assessment's foods page was empty). A load that failed is tried again, not kept. */
  if(FOODDB&&(FOODDB.length||Date.now()-FOOD_FAILED<3000)){cb&&cb();return;}
  if(cb)FOOD_WAIT.push(cb);
  if(FOODDB_TRIED)return;
  FOODDB_TRIED=true;
  var done=function(l){FOODDB=l;refigure(l);FOODDB_TRIED=false;if(!l.length)FOOD_FAILED=Date.now();FOOD_WAIT.splice(0).forEach(function(f){f();});};
  /* The search comes with the list (engine/foodsearch.js, 4.96), and is made ready before anything is typed. */
  var tool=import("./foodsearch.js").then(function(m){FINDER=m.findFood;SOME=m.buildSome;}).catch(function(){});
  fetch("foods.json").then(function(r){return r.json();}).then(function(j){return j.foods||[];},function(){return [];}).then(function(l){return tool.then(function(){done(l);if(FINDER&&l.length)setTimeout(warmFoods,600);});});
}

/* A food whose figures were put right (its old ones in "was"): what is planned with it takes the new ones, unless the
   person or their coach gave it figures of its own (5.00). What was eaten stays as it was logged. */
function refigure(l){
  var by={},n=0;l.forEach(function(f){if(f.was)by[f.id]=f;});
  var fix=function(p){(p||[]).forEach(function(it){var f=by[it&&it.fid],g=it&&+it.grams;if(!f||!(g>0)||Math.abs(it.kcal-f.was[0]*g/100)>1.5||Math.abs((+it.p||0)-f.was[1]*g/100)>1)return;
    /* Said by its measure ("1 × quarter chicken"), it stays that many, at what one weighs now. */
    var m=/^(\d+)(½)? × (.+)$/.exec(it.label||""),u=m&&(f.s||[]).filter(function(x){return x[0]===m[3];})[0];
    if(u)g=(+m[1]+(m[2]?.5:0))*u[1];
    /* Only what a measure weighs was put right, and it already says so: nothing to do. */
    if(g===+it.grams&&it.kcal===nutritionFor(f,g).kcal&&f.was[0]===f.kcal&&f.was[1]===f.p)return;
    it.grams=g;
    Object.assign(it,nutritionFor(f,g));n++;});};
  ((S&&S.mealSlots)||[]).forEach(function(s){fix(s.plan);Object.keys(s.week||{}).forEach(function(w){fix(s.week[w]);});});
  if(n)saveDB();return n;}
/* ---- unit handling -------------------------------------------------- */
var UNITS={
  g:1,gram:1,grams:1,gm:1,gr:1,
  kg:1000,kilo:1000,kilos:1000,kilogram:1000,
  ml:1,millilitre:1,milliliter:1,l:1000,litre:1000,liter:1000,
  tbsp:15,tablespoon:15,tablespoons:15,
  tsp:5,teaspoon:5,teaspoons:5,
  cup:240,cups:240,
  scoop:30,scoops:30,slice:0,slices:0,piece:0,pieces:0,can:0,cans:0,
  /* A supplement's own unit: its capsule, softgel or tablet where the food lists one,
     about a gram otherwise. */
  capsule:1,capsules:1,softgel:1,softgels:1,tablet:1,tablets:1
};
var COUNT_WORDS={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,
  eight:8,nine:9,ten:10,half:0.5,"1/2":0.5,"quarter":0.25};

/* Measures, as opposed to the countable units above (slice, piece, can), which mean
   whatever the food's own serving of that name says. Mass converts exactly. Volume
   needs the food's density: a cup of water is 240 g, a cup of cooked rice about 160 g
   and a cup of spinach 30 g, so a volume is only offered where the food says what one
   of its cups, spoons or millilitres weighs — or where it is a drink, taken as water.

   Before this, "1 cup rice" logged 240 g whatever the database said a cup weighed, and
   the servings screen had no way to log a drink by volume at all. */
/* mg and mcg are how supplements are dosed: 200 mg of magnesium, 100 mcg of K2. */
var MASS={g:1,kg:1000,oz:28.3495,lb:453.592,mg:0.001,mcg:0.000001};
var VOL={ml:1,l:1000,cup:240,tbsp:15,tsp:5,floz:29.5735};
var UNIT_ALIAS={gram:"g",grams:"g",gm:"g",gms:"g",gr:"g",
  kilo:"kg",kilos:"kg",kilogram:"kg",kilograms:"kg",
  ounce:"oz",ounces:"oz",lbs:"lb",pound:"lb",pounds:"lb",
  milligram:"mg",milligrams:"mg",mgs:"mg",microgram:"mcg",micrograms:"mcg","µg":"mcg",ug:"mcg",
  "i.u.":"iu",ius:"iu",
  millilitre:"ml",milliliter:"ml",millilitres:"ml",milliliters:"ml",mls:"ml",
  litre:"l",liter:"l",litres:"l",liters:"l",
  cups:"cup",tablespoon:"tbsp",tablespoons:"tbsp",teaspoon:"tsp",teaspoons:"tsp",
  "fl oz":"floz",floz:"floz","fluid ounce":"floz","fluid ounces":"floz",
  /* Arabic, as people type it. These arrive folded by norm(). */
  "جرام":"g","جم":"g","كيلو":"kg","مل":"ml","ملي":"ml","لتر":"l","كوب":"cup"};
/* The label a measure is written with. Stored in the log, so it is not translated. */
var UNIT_LABEL={g:"g",kg:"kg",oz:"oz",lb:"lb",ml:"ml",l:"L",cup:"cup",tbsp:"tbsp",tsp:"tsp",floz:"fl oz",mg:"mg",mcg:"mcg",iu:"IU"};
/* What one tap of + or − moves each by: a splash of milk, not a millilitre. */
var UNIT_STEP={g:10,kg:0.1,oz:1,lb:0.25,ml:50,l:0.25,cup:0.25,tbsp:1,tsp:1,floz:1,mg:50,mcg:25,iu:500};
function unitKey(u){
  u=String(u==null?"":u).toLowerCase().replace(/\./g,"").replace(/\s+/g," ").trim();
  return UNIT_ALIAS[u]||u;}
function isMeasure(k){return !!(MASS[k]||VOL[k]);}
function unitLabel(k,qty){
  return k==="cup"&&qty!=null&&qty!==1?"cups":(UNIT_LABEL[k]||k);}
/* Amounts are kept to the precision the unit is read in: whole grams and
   millilitres, hundredths of a litre or a cup, tenths of a spoon. */
function roundUnit(k,v){
  if(k==="g"||k==="ml")return Math.round(v);
  if(k==="kg"||k==="l"||k==="cup"||k==="lb")return Math.round(v*100)/100;
  return Math.round(v*10)/10;}

var DRINK_RE=/\b(coffee|espresso|latte|cappuccino|mocha|americano|macchiato|tea|juice|milk|water|soda|cola|drink|lemonade|smoothie|shake|beer|wine|kefir|ayran|laban|broth|soup|syrup|karkade|hibiscus|sobia|sahlab|tamarind)\b|قهوه|شاي|عصير|لبن|حليب|مياه|ماء|مشروب|شوربه|كركديه|سوبيا|سحلب|تمر هندي|خروب|ينسون|نسكافيه|كابتشينو/;
function isDrink(f){
  if(!f)return false;
  if(f.cat==="Beverages")return true;
  if((f.s||[]).some(function(s){return /\b(ml|glass|mug|bottle|shot)\b/i.test(String(s&&s[0]));}))return true;
  return DRINK_RE.test(normFood(f.n));}
/* Grams per millilitre, read off the food's own servings: "cup" at 245 g is 245/240.
   A drink with no such serving is taken as water. 0 means volume cannot be offered. */
function density(f){
  var s=(f&&f.s)||[];
  for(var i=0;i<s.length;i++){
    var l=String(s[i]&&s[i][0]||"").toLowerCase(),g=+(s[i]&&s[i][1]),m;
    if(!(g>0))continue;
    m=l.match(/(\d+(?:\.\d+)?)\s*ml\b/);
    if(m&&+m[1]>0)return g/parseFloat(m[1]);
    m=l.match(/^(?:(\d+(?:\.\d+)?)\s*)?(cup|tbsp|tsp)s?\b/);
    if(m)return g/((m[1]?parseFloat(m[1]):1)*VOL[m[2]]);
  }
  return isDrink(f)?1:0;}
/* Grams in one of a measure, for this food. */
function unitGrams(f,k){
  if(MASS[k])return MASS[k];
  if(VOL[k])return VOL[k]*(density(f)||1);
  return 0;}
/* The measures the servings screen offers for a food: every mass, and volume only
   with a density — less any spoon or cup the food already lists as a serving. */
function unitsFor(f){
  var own=(f.s||[]).map(function(s){return String(s[0]||"").toLowerCase();});
  var vol=density(f)?Object.keys(VOL).filter(function(k){
    return !own.some(function(l){return new RegExp("^(1\\s*)?"+k+"s?\\b").test(l);});}):[];
  /* mg and mcg are for supplements; nobody weighs chicken in milligrams. */
  var supp=f.cat==="Supplements";
  return {mass:Object.keys(MASS).filter(function(k){return supp||(k!=="mg"&&k!=="mcg");}),vol:vol};}

/* Matching lives in engine/text.js so the exercise picker and this share one
   implementation. It was duplicated here first and the two immediately drifted. */
function normFood(str){return norm(str);}
function namesOf(food){return [food.n].concat(food.a||[]);}
function fuzzyFoods(q,limit){
  var pool=(S.myFoods||[]).concat(FOODDB||[]);
  return fuzzyRank(q,pool,namesOf,limit||5).map(function(r){return {f:r.item,dist:r.dist};});
}

/* ---- natural language parsing --------------------------------------- */
/* Amounts the way they are written (the check-up, 31 Dec: "كيلو لحمة" was a cup of kale, "٣ بيض" one egg, "1/2 cup" one):
   Arabic digits, ½ and 1/2, نص and ربع, counting words, a pair in one word (بيضتين), and a measure with no number. */
var FRAC={"½":.5,"¼":.25,"¾":.75,"⅓":.33,"⅔":.67},
  AR_N={"واحد":1,"واحده":1,"اتنين":2,"اثنين":2,"اثنان":2,"تلاته":3,"تلات":3,"ثلاثه":3,"ثلاث":3,"اربعه":4,"اربع":4,"خمسه":5,"خمس":5,"سته":6,"ست":6,"سبعه":7,"سبع":7,"تمانيه":8,"تمن":8,"تمان":8,"ثمانيه":8,"تسعه":9,"تسع":9,"عشره":10,"عشر":10,"نص":.5,"نصف":.5,"ربع":.25},
  AR_U={"كيلو":"kg","كيلوجرام":"kg","جرام":"g","جم":"g","جرامات":"g","ملي":"ml","مل":"ml","لتر":"l","طبق":"plate","صحن":"plate","اطباق":"plate","رغيف":"loaf","ارغفه":"loaf","كوبايه":"cup","كبايه":"cup","كوب":"cup","كاس":"cup","كوبايات":"cup","اكواب":"cup",
    "معلقه":"tbsp","ملعقه":"tbsp","معالق":"tbsp","ملاعق":"tbsp","قطعه":"piece","قطع":"piece","حته":"piece","حتت":"piece","حبه":"piece","حبات":"piece","حبايه":"piece","شريحه":"slice","شرايح":"slice","شرائح":"slice","علبه":"can","علب":"can"},
  AR_2={"كيلوين":"كيلو","طبقين":"طبق","صحنين":"صحن","رغيفين":"رغيف","كوبين":"كوب","كاسين":"كاس","سندوتشين":"ساندوتش","ساندوتشين":"ساندوتش","بيضين":"بيض"},
  EN_U=/^(plate|bowl|cup|glass|mug|slice|piece|can|tin|bottle|loaf|handful|scoop|portion|serving|spoon|tablespoon|tbsp|teaspoon|tsp|kilo|kg|litre|liter|pot|bar|pack|packet) (?:of )?(.+)$/;
function western(x){
  return String(x).replace(/[٠-٩]/g,function(d){return "٠١٢٣٤٥٦٧٨٩".indexOf(d);}).replace(/٫/g,".")
    .replace(/(\d+)?\s*([½¼¾⅓⅔])/g,function(m,a,b){return " "+(+(a||0)+FRAC[b]);})
    .replace(/(^|[^\d.\/])(?:(\d+)\s+)?([1-9])\/([2-9])(?![\d\/])/g,function(m,p,a,b,c){return p+Math.round((+(a||0)+b/c)*100)/100;});}
function parseFoodInput(text){
  if(!text)return [];
  text=western(text);
  /* A dish that is called so, "with" and all ("فول بالزيت", "ful with oil"): itself, not its parts. */
  if(/[^\d\s]/.test(text)&&!/,|،|\+|\n/.test(text)&&String(text).length<60){var one=searchFoods(text,1)[0];if(one&&one.score===100)return [{raw:String(text).trim(),query:normFood(text),qty:null,unit:null}];}
  var chunks=String(text)
    .replace(/\band\b|\bwith\b|\bplus\b|\bon\b|\+|،|\n/gi,",")
    /* Arabic "and" is a waw, written either on its own ("بيض و عيش") or stuck to the
       next word ("فول وطعمية") or number; "مع" is "with". Without these the whole phrase reads
       as one food and everything after the first item is lost. */
    .replace(/\s+و\s+/g,",")
    .replace(/\s+و(?=[ء-ي\d])/g,",")
    .replace(/\s+مع\s+/g,",")
    .split(",").map(function(x){return x.trim();}).filter(Boolean);
  return chunks.map(parseChunk).filter(Boolean);
}

/* The Arabic amount in front, put as a number and a measure the rest reads. */
function arAmount(q){
  var said=q;
  q=q.replace(/(^| )(?:سندوتش|سندويتش|ساندويتش|سندوتشات|ساندوتشات)(?= |$)/g,"$1ساندوتش");
  var w=q.split(" "),n=null,i=0;
  /* "150 g فراخ": the measure is in Latin letters, and read below. */
  if(/^\d/.test(w[0])&&/^[a-z]+$/.test(w[1]||""))return q!==said?{q:q,qty:null,unit:null}:null;
  if(/^\d+(\.\d+)?$/.test(w[0])){n=+w[0];i=1;}
  else if(AR_N[w[0]]!=null&&w.length>1){n=AR_N[w[0]];i=1;}
  else if(AR_2[w[0]]){n=2;w[0]=AR_2[w[0]];}
  else if(/^\S{3,}تين$/.test(w[0])){var b=w[0].slice(0,-3)+"ه",h=AR_U[b]||w.length===1&&searchFoods(b,1).some(function(x){return x.score>=78;});if(h){n=2;w[0]=b;}}
  if(n!=null&&w[i]&&AR_N[w[i]]===.5&&w[i+1]===undefined)i++;
  var u=AR_U[w[i]],more=w.slice(i+1).join(" ");
  /* A quarter or half a chicken is a piece of a roast one. */
  if((n===.5||n===.25)&&/^(ال)?(فرخه|فراخ|دجاجه)$/.test(w[i]))return {q:more?"فرخه "+more:"فرخه مشويه",qty:1,unit:n===.5?"half":"quarter"};
  /* "طبق كشري" may be a name of its own. */
  if(u&&n==null&&more&&(searchFoods(q,1)[0]||{}).score===100)return null;
  if(u&&more)return {q:more,qty:n==null?1:n,unit:u};
  if(n==null||i>=w.length)return q!==said?{q:q,qty:null,unit:null}:null;
  /* "تلات بيضات": one of them is what the list knows. */
  if(/^\S{3,}ات$/.test(w[i])&&!((searchFoods(w[i],1)[0]||{}).score>=90)){var one=w[i].slice(0,-2);w[i]=(searchFoods(one+"ه",1)[0]||{}).score>=90?one+"ه":one;}
  return {q:w.slice(i).join(" "),qty:n,unit:null};}
function parseChunk(chunk){
  var q=normFood(western(chunk));
  if(!q)return null;
  var qty=null,unit=null,ar=/[\u0600-\u06FF]/.test(q)?arAmount(q):null;
  if(ar)return {raw:chunk.trim(),query:ar.q,qty:ar.qty,unit:ar.unit};
  q=q.replace(/^(?:a |one )?(half|quarter)(?: of)?(?: an?| one)? (?=\S)/,function(m,h){return (h==="half"?"0.5 ":"0.25 ");});
  var hc=/^0\.(5|25) (?:(?:roast|roasted|grilled) )?chicken$/.exec(q);
  if(hc)return {raw:chunk.trim(),query:/grilled/.test(q)?"grilled chicken":"roasted chicken",qty:1,unit:hc[1]==="5"?"half":"quarter"};

  /* "200g chicken" / "250 ml milk" / "1.5 kg rice" / "8 oz steak" / "330 مل عصير" */
  var m=q.match(/^(\d+(?:\.\d+)?)\s*(kg|kilos?|kilograms?|mg|mgs|milligrams?|mcg|µg|ug|micrograms?|iu|g|gm|gms|gr|grams?|oz|ounces?|lbs?|pounds?|fl oz|ml|mls|millilit(?:re|er)s?|l|litres?|liters?|tbsp|tablespoons?|tsp|teaspoons?|cups?|glass(?:es)?|plates?|bowls?|loaf|loaves|scoops?|slices?|pieces?|cans?|capsules?|softgels?|tablets?)(?=\s|$)\s*(.*)$/);
  if(m){qty=parseFloat(m[1]);unit=UNIT1[m[2]]||m[2];q=m[3];}
  else{
    /* "3 eggs" / "two bananas" */
    var m2=q.match(/^(\d+(?:\.\d+)?)\s+(.*)$/);
    if(m2){qty=parseFloat(m2[1]);q=m2[2];}
    else{
      var m3=q.match(/^(a|an|one|two|three|four|five|six|seven|eight|nine|ten)\s+(.*)$/);
      if(m3){qty=COUNT_WORDS[m3[1]];q=m3[2];}
    }
    /* "a slice of cheese", "can of tuna", "two cups of rice" */
    var m5=EN_U.exec(q.replace(/^(\w+?)e?s (?=of )/,function(w0,w1){return EN_U.test(w1+" x")?w1+" ":w0;}));
    if(m5&&(searchFoods(q,1)[0]||{}).score!==100){unit=UNIT1[m5[1]]||m5[1];q=m5[2];if(qty==null)qty=1;}
    /* trailing unit: "chicken 200g" */
    var m4=q.match(/^(.*?)\s+(\d+(?:\.\d+)?)\s*(kg|g|gm|oz|lbs?|fl oz|ml|l|cups?|tbsp|tsp|جرام|جم|كيلو|ملي|مل|لتر|كوب)$/);
    if(m4){q=m4[1];qty=parseFloat(m4[2]);unit=m4[3];}
  }
  q=q.replace(/\b(of|the|some|my|a|an)\b/g," ").replace(/\s+/g," ").trim();
  if(!q)return null;
  return {raw:chunk.trim(),query:q,qty:qty,unit:unit};
}
/* Said one way, listed another. */
var UNIT1={glass:"cup",glasses:"cup",mug:"cup",kilo:"kg",kilos:"kg",plates:"plate",bowls:"bowl",loaves:"loaf",tablespoon:"tbsp",tablespoons:"tbsp",spoon:"tbsp",teaspoon:"tsp",teaspoons:"tsp",tin:"can",litre:"l",liter:"l"};

/* ---- matching -------------------------------------------------------- */
function whole(a,b){return (" "+a+" ").indexOf(" "+b+" ")>-1||(" "+a+" ").indexOf(" "+b+"s ")>-1;}
function starts(a,b){return (a+" ").indexOf(b+" ")===0;}
function scoreMatch(q,food){
  var names=[food.n].concat(food.a||[]).map(normFood);
  var best=0;
  for(var i=0;i<names.length;i++){
    var n=names[i];
    if(n===q)return 100;
    /* longer, more specific names beat short generic aliases */
    var ratio=Math.min(1,n.length/Math.max(q.length,1));
    /* Three letters or fewer are a word of the name or nothing: "كيل" (kale) is not in "كيلو", nor "ful" in "full". */
    var short=Math.min(n.length,q.length)<=3,wd=!short||whole(n,q)||whole(q,n);
    if(wd&&(n.indexOf(q)===0||q.indexOf(n)===0))best=Math.max(best,72+22*ratio-(starts(n,q)||starts(q,n)||n===q+"s"||q===n+"s"?0:20));
    else if(wd&&(n.indexOf(q)>-1||q.indexOf(n)>-1))best=Math.max(best,60+30*ratio);
    var qt=q.split(" "),nt=n.split(" "),hit=0;
    for(var j=0;j<qt.length;j++)if(nt.indexOf(qt[j])>-1)hit++;
    if(hit)best=Math.max(best,45+35*(hit/Math.max(qt.length,nt.length)));
  }
  /* singular / plural */
  if(q.length>3&&q.slice(-1)==="s")
    best=Math.max(best,scoreMatchRaw(q.slice(0,-1),names));
  return best;
}
function scoreMatchRaw(q,names){
  for(var i=0;i<names.length;i++)if(names[i]===q)return 95;
  return 0;
}

/* The standard word searched as the everyday one the aliases hold: "دجاج" finds
   "فراخ", "خبز" finds "عيش". Folded like the query. */
var FOOD_SYN=null;
function synQuery(q){
  if(!FOOD_SYN)FOOD_SYN=FOOD_MSA.map(function(r){return [new RegExp("(^| )(و|ب|بال|ال)?"+normFood(r[1])+"(?= |$)","g"),normFood(r[0])];});
  var o=FOOD_SYN.reduce(function(s,r){return s.replace(r[0],function(m,pre,art){return pre+(art||"")+r[1];});},q);
  return o!==q?o:null;}
function searchFoods(q,limit){
  q=normFood(q);
  if(!q)return [];
  var pool=(S.myFoods||[]).concat(FOODDB||[]),alt=synQuery(q);
  var out=[];
  for(var i=0;i<pool.length;i++){
    /* The same food twice (corn flakes): kept for what is logged as it, never found. */
    if(pool[i].hid)continue;
    var sc=scoreMatch(q,pool[i]);
    if(alt)sc=Math.max(sc,scoreMatch(alt,pool[i]));
    if(sc>=45)out.push({f:pool[i],score:sc});
  }
  out.sort(function(a,b){return b.score-a.score;});
  return out.slice(0,limit||20);
}

/* The search box's: every word, in either language, wherever it stands in a name (engine/foodsearch.js). The coach's own
   reading of a sentence keeps searchFoods, whose scores it knows. */
var FINDER=null,SOME=null;
function ixKey(my){return my.length+"|"+((my[my.length-1]||{}).id||"")+"|"+((my[my.length-1]||{}).n||"");}
function arOf(f){var a=arabicName(f);return a?[a]:[];}
/* What the search needs, made ready a few milliseconds at a time while nothing else is going on. */
function warmFoods(){
  if(!SOME||!FOODDB||!FOODDB.length)return;
  var idle=(typeof window!=="undefined"&&window.requestIdleCallback)||function(f){return setTimeout(f,30);};
  (function go(){var my=S.myFoods||[];if(!SOME(my.concat(FOODDB),ixKey(my),arOf,7))idle(go);})();}
function findFoods(q,limit){
  if(!FINDER||!FOODDB)return searchFoods(q,limit||60);
  var my=S.myFoods||[],fr=S.freq||{};
  return FINDER(q,my.concat(FOODDB),ixKey(my),{limit:limit,arOf:arOf,eaten:function(f){var n=fr[f.id];return +((n&&n.n)||n)||0;}}).filter(function(x){return !(x.f||x).hid;});}

/* ---- serving resolution --------------------------------------------- */
function gramsFor(food,qty,unit){
  if(qty==null)qty=1;
  /* International units measure a vitamin's effect, not its mass; a dose of D3 weighs
     next to nothing and carries no calories, so it is kept as its dose. */
  if(unit&&unitKey(unit)==="iu")return {g:0,label:fmtIU(qty)+" IU"};
  if(unit){
    /* A measure converts through the food: exactly for mass, by its density for
       volume. Typed volume of a food with no density is taken as water, which is
       what this did for every food before. */
    var k=unitKey(unit);
    /* Its own spoon or cup, weighed, before one worked out from another measure (5.00). */
    var mine=(food.s||[]).filter(function(s){return s[1]>0&&String(s[0]).toLowerCase().replace(/^1 /,"")===k;})[0];
    if(mine&&VOL[k])return {g:Math.round(qty*mine[1]*10)/10,label:qty+" "+unitLabel(k,qty)};
    if(isMeasure(k))return {g:Math.round(qty*unitGrams(food,k)*10)/10,label:qty+" "+unitLabel(k,qty)};
    /* A countable unit is the food's own serving of that name, where it has one:
       a scoop of this powder, not a generic 30 g. */
    var w=normFood(unit).replace(/s$/,""),fits=(food.s||[]).filter(function(s){return s[1]>0&&normFood(s[0]).indexOf(w)>-1;}),
      own=fits.filter(function(s){return normFood(s[0]).replace(/s$/,"")===w;})[0]||fits[0],
      /* "3 pancakes" is three of them: two pancakes were counted as six (5.00). */
      lot=own&&normFood(unit)!==normFood(own[0])?/^(\d+) \D/.exec(normFood(own[0])):null;
    if(own&&lot&&+lot[1]>1)return {g:Math.round(qty*own[1]/lot[1]*10)/10,label:qty+" "+unit};
    if(own)return {g:qty*own[1],label:qty+" × "+own[0]};
    var u=UNITS[unit]||UNITS[unit.replace(/s$/,"")];
    if(u&&u>0)return {g:qty*u,label:qty+" "+unit};
  }
  var s=(food.s&&food.s[0])||["100 g",100];
  /* "10 almonds" are ten of them, not ten times 20 g (31 Dec: 1,158 kcal). */
  /* "5 olives", of a food listed by ten: five of them. */
  var by=qty>=2&&/^(\d+) [a-z]+s$/i.exec(s[0]);if(by&&+by[1]>1)return {g:Math.round(qty*s[1]/by[1]*10)/10,label:qty+" "+s[0].replace(/^\d+ /,"")};
  if(qty>=3&&/^\d+ ?g$|^(cup|bowl|handful)$/.test(s[0])){
    var pc=(food.s||[]).filter(function(x){return x[0]==="piece";})[0],ps=!pc&&(food.s||[]).map(function(x){return /^(\d+) (pieces|slices)$/.exec(x[0])&&["piece",x[1]/parseInt(x[0],10)];}).filter(Boolean)[0];
    if(pc||ps)s=pc||ps;
    /* Counted, and the weight of one is not known: one serving, not ten of them. */
    else if(qty>=5&&s[1]<=50)return {g:s[1],label:"1 \u00d7 "+s[0]};}
  return {g:Math.round(qty*s[1]*10)/10,label:qty+" \u00d7 "+s[0]};
}

function fmtIU(q){return String(Math.round(q)).replace(/\B(?=(\d{3})+(?!\d))/g,",");}

/* ---- the calculation engine ------------------------------------------ */
function nutritionFor(food,grams){
  var k=grams/(food.per||100);
  return {
    kcal:Math.round(food.kcal*k),
    p:Math.round(food.p*k*10)/10,
    c:Math.round(food.c*k*10)/10,
    f:Math.round(food.f*k*10)/10,
    fib:Math.round((food.fib||0)*k*10)/10
  };
}

/* ---- resolve a parsed chunk into a logged item ----------------------- */
function recalcItem(it){
  var g=gramsFor(it.food,it.parsed.qty,it.parsed.unit);
  it.grams=g.g; it.label=g.label; it.n=nutritionFor(it.food,g.g);
  return it;}
function toLogItem(it){
  return Object.assign({fid:it.food.id,n:it.name,label:it.label,grams:it.grams,src:it.src,
          kcal:it.n.kcal,p:it.n.p,c:it.n.c,f:it.n.f,fib:it.n.fib},it.food.pk?{pk:it.food.pk}:null);}
function resolveItem(parsed){
  var hits=searchFoods(parsed.query,30);
  if(!hits.length){
    /* Zero-hit only. A guess is offered, never taken: logging the wrong food quietly
       corrupts the day's numbers, and one tap does not. */
    var guess=fuzzyFoods(parsed.query,4);
    if(guess.length)return {status:"suggest",parsed:parsed,
      alts:guess.map(function(x){return x.f;})};
    return {status:"unknown",parsed:parsed};
  }
  /* "2 slices cheese": of what matches as well, one that comes in slices. */
  var u0=parsed.unit&&unitKey(parsed.unit),top=u0&&!isMeasure(u0)&&hits.filter(function(h){return h.score>=hits[0].score-6&&(h.f.s||[]).some(function(x){return normFood(x[0]).indexOf(u0)>-1;});})[0]||hits[0];
  var ambiguous=hits.length>1&&hits[1].score>=top.score-8&&top.score<95;
  var g=gramsFor(top.f,parsed.qty,parsed.unit);
  var n=nutritionFor(top.f,g.g);
  return {
    status:ambiguous?"ambiguous":"ok",
    parsed:parsed, food:top.f, alts:hits.slice(0,5).map(function(x){return x.f;}),
    grams:g.g, label:g.label, confidence:top.score,
    src:top.f.src||"db",
    n:n, name:top.f.n
  };
}

/* A label typed in by somebody, taken only when it can be trusted as far as it goes (28 Dec): calories, protein, carbs and
   fat all given per 100 g, and calories that are what the three come to. What is missing is never filled in with 0, which
   is what this did; the person types it from the pack. Fibre and sweeteners count for less than 4 a gram, so carbs go down to 2. */
function figuresOn(nu){
  var v=["energy-kcal_100g","proteins_100g","carbohydrates_100g","fat_100g"].map(function(k){var x=nu&&nu[k];return x==null||x===""||!isFinite(x)||+x<0?null:+x;});
  if(v.indexOf(null)>=0)return null;
  var k=v[0],hi=4*v[1]+4*v[2]+9*v[3]+2*(+nu.fiber_100g||0),lo=4*v[1]+2*v[2]+9*v[3],off=Math.max(12,.12*k);
  if(k>905||v[1]+v[2]+v[3]>103||k>hi+off||k<lo-off)return null;
  return {kcal:Math.round(k),p:v[1],c:v[2],f:v[3],fib:nu.fiber_100g==null||nu.fiber_100g===""?undefined:+nu.fiber_100g};}
/* ---- Open Food Facts: keyless, CORS-enabled, optional ----------------- */
/* cb(results, failed). "No such food" and "no connection" are different problems and
   the user needs to be told which one they have. */
function offSearch(q,cb){
  var url="https://world.openfoodfacts.org/cgi/search.pl?search_terms="
    +encodeURIComponent(q)+"&search_simple=1&action=process&json=1&page_size=6"
    +"&fields=product_name,brands,nutriments,serving_quantity,code";
  var done=false;
  var timer=setTimeout(function(){if(!done){done=true;cb([],true);}},6000);
  fetch(url).then(function(r){return r.json();}).then(function(j){
    if(done)return; done=true; clearTimeout(timer);
    var out=(j.products||[]).map(function(p){
      var v=figuresOn(p.nutriments);if(!v)return null;
      return Object.assign({id:"off_"+(p.code||uid()),n:p.product_name||q,brand:p.brands||"",
        cat:"Branded",per:100},v,{s:[["100 g",100]],a:[],src:"off"});
    }).filter(Boolean);
    cb(out,false);
  }).catch(function(){if(!done){done=true;clearTimeout(timer);cb([],true);}});
}

/* ---- barcodes ---------------------------------------------------------- */
/* A scanned product is remembered so the second scan of the same packet needs no
   network at all. Capped, because this is a convenience cache and not the user's
   own food list — those still live in My Foods and are never evicted. */
var BC_MAX=200;
function normBarcode(code){
  code=String(code==null?"":code).replace(/\D/g,"");
  /* UPC-A is EAN-13 with a leading zero. Storing one form means a packet scanned on
     one device and typed on another still matches. */
  if(code.length===12)code="0"+code;
  return code;
}
function barcodeCache(){ if(!S.barcodes)S.barcodes={}; return S.barcodes; }
function findByBarcode(code){
  code=normBarcode(code);
  if(!code)return null;
  var mine=(S.myFoods||[]).filter(function(f){return f.bc&&normBarcode(f.bc)===code;})[0];
  if(mine)return mine;
  var hit=barcodeCache()[code];
  return hit?hit.f:null;
}
function rememberBarcode(code,food){
  code=normBarcode(code);
  if(!code||!food)return;
  var c=barcodeCache();
  c[code]={at:Date.now(),f:food};
  var keys=Object.keys(c);
  if(keys.length>BC_MAX){
    keys.sort(function(a,b){return (c[a].at||0)-(c[b].at||0);});
    for(var i=0;i<keys.length-BC_MAX;i++)delete c[keys[i]];
  }
}
/* cb(food, failed). Same three outcomes as offSearch: found, genuinely not in the
   database, or could not be reached at all. */
function offBarcode(code,cb){
  code=normBarcode(code);
  var url="https://world.openfoodfacts.org/api/v2/product/"+encodeURIComponent(code)
    +".json?fields=product_name,brands,nutriments,serving_quantity,code";
  var done=false;
  var timer=setTimeout(function(){if(!done){done=true;cb(null,true);}},6000);
  fetch(url).then(function(r){return r.json();}).then(function(j){
    if(done)return; done=true; clearTimeout(timer);
    var p=j&&j.product,v=p&&j.status===1?figuresOn(p.nutriments):null;
    if(!v){cb(null,false);return;}
    cb(Object.assign({id:"off_"+(p.code||code),n:p.product_name||("Barcode "+code),brand:p.brands||"",
      cat:"Branded",per:100},v,{s:[["100 g",100]],a:[],src:"off",bc:code}),false);
  }).catch(function(){if(!done){done=true;clearTimeout(timer);cb(null,true);}});
}
/* Local first: a packet scanned before resolves with no network. */
function lookupBarcode(code,cb){
  var local=findByBarcode(code);
  if(local)return cb(local,false,true);
  /* Then the products the app came with (engine/products.js, 4.93), with no network either; then online. */
  import("./products.js").then(function(m){return m.byCode(code);}).catch(function(){return null;}).then(function(known){
    /* A label known to be wrong (honey at 60 kcal): not asked for online, where the same one is. */
    if(known&&known.wrong){cb(null,false,false);return;}
    if(known){rememberBarcode(code,known);cb(known,false,false);return;}
    offBarcode(code,function(food,failed){
      if(food)rememberBarcode(code,food);
      cb(food,failed,false);
    });
  });
}

/* ---- a food's name, as people call it ------------------------------------------------
   Owner, 2 Nov: "the food names [should] be the common ones, example: Tilapia in Egypt is
   called سمك بلطي, Bolti". The database names a food for search ("Tilapia, Raw"); this
   is what is shown. In Arabic, the everyday Egyptian name: its first Arabic alias, with
   the few that need it written out (AR_NAME: "بلطي" is said "سمك بلطي") and "(ني)" on a
   raw one. In English, the database name, with the local name beside it where Egypt
   calls the food something else (EN_LOCAL). A food the person added, or one not in the
   list, keeps its own name. Shown, never stored: the log keeps the food id and its
   name as logged, so changing a name here changes it everywhere at once. */
var AR_NAME={pre_workout:"بري ورك أوت",tilapia:"سمك بلطي",tilapia_ck:"سمك بلطي مشوي",seabass:"سمك قاروص",mullet:"سمك بوري مطهو",salmon:"سمك سلمون",
  salmon_ck:"سمك سلمون مشوي",cod:"سمك قد",cod_ck:"سمك قد مشوي",shrimp:"جمبري",shrimp_ck:"جمبري مطبوخ",chicken_breast:"صدر دجاج",
  beef_lean:"لحم أحمر قليل الدهن",rice_egyptian:"أرز مصري مطبوخ بدون سمن",shawarma_ch:"شاورما دجاج",chicken_wing:"أجنحة دجاج بالجلد",
  chicken_thigh:"فخذ دجاج مطبوخ بدون جلد",chicken_thigh_ck:"فخذ دجاج مطبوخ بالجلد",chicken_drumstick:"دبوس دجاج مطبوخ بالجلد",chicken_whole_roast:"دجاجة مشوية في الفرن بالجلد",
  milk:"حليب كامل الدسم",cottage:"جبنة كوتج",cottage_low:"جبنة كوتج قليلة الدسم",feta:"جبن أبيض",fries:"بطاطس مقلية",sunflower_seeds:"بذور عباد الشمس",
  pumpkin_seeds:"بذور القرع",watermelon_seeds:"بذور بطيخ مقشرة",walnuts:"جوز",green_peas:"بازلاء",cabbage:"ملفوف",
  cabbage_red:"ملفوف أحمر",chili:"فلفل حار",water:"ماء",ginger:"زنجبيل",breakfast_plate:"فطور تقليدي",
  baladi:"خبز بلدي",fino:"خبز فينو",baguette:"خبز فرنسي",shami_bread:"خبز شامي",
  rice_raw:"أرز غير مطبوخ",fava_dry:"فول مجفف",molokhia_dry:"ملوخية مجففة",crisps:"رقائق بطاطس",noodles_instant:"نودلز سريعة التحضير (الوزن جافًا)",
  /* Two foods were called the same (4.96): what tells them apart is in the name. */
  chicken_breast_ck:"صدر دجاج مشوي",charcoal_chicken:"دجاج مشوي على الفحم",pane_sandwich:"ساندويتش بانيه",sausage_sandwich:"ساندويتش سجق",
  butter_ghee_mix:"زبدة مملحة",brown_toast:"توست أسمر",baladi_bran:"خبز بلدي أسمر",fasolia_stew:"فاصوليا بيضاء بالصلصة",qolqas_stew:"قلقاس مطبوخ",
  potato_fried:"بطاطس مقلية في البيت",croissant_pack:"كرواسون مغلف",couscous_sweet:"كسكسي بالحليب",buttermilk:"حليب خض",
  /* Sugar or none, dry or cooked: said, since the figure turns on it (5.00). */
  turkish_coffee:"قهوة تركية بدون سكر",kishk:"كشك جاف",karkade:"كركديه بالسكر",cinnamon_drink:"قرفة بالسكر",fenugreek:"حلبة بالسكر",anise_tea:"ينسون بدون سكر",camel_meat:"لحم جمل مطبوخ",
  /* Raw or cooked, with its skin or oil or without: said (5.04). */
  ful:"فول مدمس بدون زيت",salata_baladi:"سلطة بلدي بدون زيت",pigeon:"حمام مطبوخ",quail:"سمان مطبوخ",rabbit:"أرنب مطبوخ",duck_ck:"بط بالجلد في الفرن",
  chicken_liver:"كبدة دجاج مطبوخة",chicken_gizzard:"قوانص مطبوخة",beef_liver:"كبدة بقري مطبوخة",turkey_breast:"صدر ديك رومي في الفرن",beef_ribs:"ريش بقري مطبوخة",
  lamb_chop:"ريش ضأن مطبوخة",sausage_beef:"سجق بقري مطبوخ",crab:"كابوريا مطبوخة",mackerel:"ماكريل مطبوخ",sardine:"سردين معلب",
  beef_mince_lean:"لحم مفروم قليل الدهن (10% دهن)",beef_mince_reg:"لحم مفروم عادي (20% دهن)",lamb_mince:"ضأن مفروم مطبوخ",lamb_raw:"لحم ضأن مفروم قليل الدهن (13% دهن)",
  taro:"قلقاس مسلوق",banana_green:"موز الطبخ مسلوق",sugar_cane:"قصب مقشر",popcorn:"فشار بدون زيت",chocolate_dark:"شوكولاتة داكنة 70–85%",caesar_salad:"سلطة سيزر بدون دجاج",
  salad_chicken:"سلطة دجاج بصوص خفيف",salad_tuna:"سلطة تونة بصوص خفيف",pickled_aubergine:"باذنجان مخلل بالزيت",tea_milk:"شاي بحليب وملعقة سكر",tea_sugar:"شاي بملعقتي سكر",
  strawberry_juice:"عصير فراولة بالسكر",kiwi_juice:"عصير كيوي بالسكر",cantaloupe_juice:"عصير كنتالوب بالسكر",prickly_juice:"عصير تين شوكي بالسكر",electrolytes:"مشروب إلكتروليتات",
  soy_yogurt:"زبادي صويا محلى",tandoori_chicken:"دجاج تندوري بدون جلد",samke_harra:"سمكة حرة بصوص الطحينة",mechouia:"سلطة مشوية تونسية بالتونة والبيض",kaware3:"كوارع، اللحم فقط",
  doner_kebab:"لحم دونر على الطريقة البريطانية",shatta_oil:"شطة، صوص حار",buffalo_sauce:"صوص بافلو جاهز"};
/* Display only: the everyday Egyptian words in the database's Arabic aliases, said in
   standard Arabic ("فراخ" is دجاج, "عيش" is خبز). Owner, 29 Nov: "no need to be Egyptian
   Arabic, just arabic and use the right terms". The aliases stay as they are for search,
   and searchFoods reads the standard word as the alias (FOOD_SYN). Whole words only. */
var FOOD_MSA=[["فراخ","دجاج"],["فرخة","دجاجة"],["ورك","فخذ"],["عيش","خبز"],["لبن","حليب"],["رز","أرز"],["لحمة","لحم"],
  ["مكرونة","معكرونة"],["بتنجان","باذنجان"],["كرنب","ملفوف"],["بسلة","بازلاء"],["حمرا","حمراء"],["سودا","سوداء"],
  ["خضرا","خضراء"],["بيضا","بيضاء"],["نص","نصف"],["ناشف","مجفف"],["ناشفة","مجففة"],["تقيلة","ثقيلة"],["فطار","فطور"],
  ["سندوتش","ساندويتش"],["ساندوتش","ساندويتش"],["جنزبيل","زنجبيل"],["مياه","ماء"],["قهوة تركي","قهوة تركية"],["يوناني","يونانية"]];
/* "لبن رايب" and "لبن زبادي" are fermented milk, which the standard word would misname. */
var FOOD_MSA_KEEP=/لبن (رايب|زبادي)/;
function msaFood(a){
  if(FOOD_MSA_KEEP.test(a))return a;
  var o=FOOD_MSA.reduce(function(s,r){
    return s.replace(new RegExp("(^|[\\s(])(و|ب|بال|ال)?"+r[0]+"(?=$|[\\s)])","g"),function(m,pre,art){return pre+(art||"")+r[1];});},a);
  o=o.replace(/(^|\s)(بال|ال)?لحم المفرومة/g,"$1$2لحم المفروم");
  /* "فراخ مشوية" is feminine; "دجاج" takes the masculine: "دجاج مشوي". */
  return o.replace(/(دجاج|لحم|أرز|خبز|زبادي) (مشوي|مقلي|مفروم|مسلوق|مطبوخ|محمر|بلدي|يوناني)ة(?=$|\s)/g,"$1 $2");}
var EN_LOCAL={tilapia:"Bolti",tilapia_ck:"Bolti",mullet:"Bouri",seabass:"Karous",shrimp:"Gambari",shrimp_ck:"Gambari",crab:"Kaboria",
  lupini:"Termes"};
var BYID={n:-1,m:{}};
function foodById(id){
  var my=S.myFoods||[],n=(FOODDB||[]).length+my.length;
  if(BYID.n!==n){BYID={n:n,m:{}};(FOODDB||[]).forEach(function(f){BYID.m[f.id]=f;});my.forEach(function(f){BYID.m[f.id]=f;});}
  /* A product, by the barcode in its id: kept when it was scanned or taken from the list. */
  if(!BYID.m[id]&&/^off_/.test(id||"")){var pr=(S.barcodes||{})[normBarcode(id.slice(4))];if(pr)return pr.f;}
  return BYID.m[id]||null;}
/* Arabic names are in the food list, which loads on demand: a page that shows a planned or a logged
   food before anything asked for it had them in English, for good (owner, 27 Dec). What was wanted
   and missing is noted here, and the render that drew it asks for the list (ui/render.js). Once:
   a list that would not load leaves the names it has. */
var MISSED=false;
function namesMissed(){var m=MISSED&&!FOODDB;MISSED=false;return m;}
/* x: a food, or a logged item ({fid, n}). */
/* One thing left out by its own name: "x:" and a food's id, "k:" and a kind of food (mealplan.js FAMILY). */
var KINDNAME={mango:"Mango",banana:"Banana",apple:"Apple",orange:"Orange",dates:"Dates",strawberry:"Strawberries",pasta:"Pasta",rice:"Rice",potato:"Potato",bread:"Bread",tuna:"Tuna",salmon:"Salmon",beans:"Ful",lentils:"Lentils",cheese:"Cheese",yogurt:"Yogurt",oats:"Oats",tomato:"Tomato",burger:"Burger"};
function leftName(v){return v.charAt(0)==="k"?t(KINDNAME[v.slice(2)]||v.slice(2)):foodName({fid:v.slice(2)});}
/* What it is called in Arabic, or "". */
function arabicName(f){
  var a=AR_NAME[f.id]||(f.a||[]).filter(function(z){return /[؀-ۿ]/.test(z);})[0];
  if(!a)return "";
  if(!AR_NAME[f.id])a=msaFood(a);
  if(/, Raw$/.test(f.n)&&!/(ني|ناشف|مجفف|غير مطبوخ)/.test(a))a+=" (نيء)";
  return a;}
function foodName(x){
  if(!x)return "";
  var f=x.kcal!=null&&x.per!=null&&x.id?x:foodById(x.fid||x.id),own=x.n||(f&&f.n)||"";
  if(!f&&!FOODDB&&(x.fid||x.id)&&S.prefs&&S.prefs.lang==="ar")MISSED=true;
  if(!f||f.src==="you"||f.cat==="My Foods")return own;
  if(S.prefs&&S.prefs.lang==="ar"){
    return arabicName(f)||own;}
  var loc=EN_LOCAL[f.id];
  return loc&&f.n.toLowerCase().indexOf(loc.toLowerCase())<0?f.n.replace(/^([^,]+)/,"$1 ("+loc+")"):f.n;}

/* The name a dish is famous by, beside its English one (owner, 31 Dec, of Potato Stew in Tomato: "is this صينية بطاطس? make sure
   the food has their famous names so we can easily find them"): its first Arabic alias, as it is said at home, not in standard
   Arabic. Only for the dishes of here: an apple needs no second name. "" in Arabic, where the name itself is that. */
function homeName(f){
  if(!f||(S.prefs&&S.prefs.lang==="ar")||!/^(Egyptian|Middle Eastern)$/.test(f.cat||""))return "";
  return (f.a||[]).filter(function(z){return /[\u0600-\u06ff]/.test(z);})[0]||"";}

/* What the person eats, from the log (js/engine/habits.js), and their own foods: what
   the meal plan is written from first. */
function ownFood(){
  var my=S.myFoods||[],by={};
  (FOODDB||[]).forEach(function(f){by[f.id]=f;});my.forEach(function(f){by[f.id]=f;});
  return {habits:habits(S.days||{},today(),function(id){return by[id]||null;}),mine:my.slice(),saved:savedPlates()};}
/* The meals they built (My foods → Build your own meal), as plates the meal plan can size
   to a meal's calories: each food and its amount. A meal with anything in it the food
   lists do not hold (a quick add with no food behind it) cannot be resized honestly, so
   it is left out. */
function savedPlates(){
  return (S.savedMeals||[]).map(function(m){
    var it=m.items||[],g={},ids=[];
    if(!it.length||it.some(function(x){return !x.fid||!(x.grams>0);}))return null;
    it.forEach(function(x){if(!g[x.fid]){g[x.fid]=0;ids.push(x.fid);}g[x.fid]+=x.grams;});
    return {name:m.name,id:m.id,fids:ids,grams:g};}).filter(Boolean);}

export {figuresOn, refigure, findFoods, leftName, density, foodById, foodName, homeName, namesMissed, ownFood, FOODDB, findByBarcode, fuzzyFoods, gramsFor, isDrink, isMeasure, loadFoods, lookupBarcode, normBarcode, normFood, nutritionFor, offBarcode, offSearch, parseFoodInput, western, recalcItem, rememberBarcode, resolveItem, roundUnit, searchFoods, sumNutrition, toLogItem, unitGrams, unitKey, unitLabel, UNIT_STEP, unitsFor};
