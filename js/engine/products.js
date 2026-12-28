/* Bunyan — products known by their barcode, with no network (4.93)
   Owner, 28 Dec: "would you be able to save these barcodes at the backend so when a client scans the app
   already knows it, if yes, add as many as you can … at least to have the names? And a picture".
   products.json holds them (tools/products.py makes it from Open Food Facts, ODbL): fetched the first time
   something is scanned or searched, kept for offline by sw.js, never at the start. A product is found by its
   barcode or its name; nothing else in the app offers one, so the coach and the plan are not filled with them.
   A row: [barcode, name, brand, kcal, protein, carbs, fat, fibre, serving g, kind, 1 when that size is the whole pack]. */
import {S} from "../state.js";
import {FOOD_PHOTOS} from "../data/foodicons.js";
import {norm} from "./text.js";

/* What each kind of thing is shown as until it has a picture of its own: a food of the library. */
var PIC={water:"water",energy:"energy_drink",icedtea:"iced_tea",malt:"cola",diet:"cola",cola:"cola",lemonsoda:"lemonade",orangesoda:"orange_juice",soda:"cola",protein:"protein_bar",chocomilk:"hot_chocolate",
  icecream:"ice_cream",juice:"orange_juice",spreadcheese:"kiri",whitecheese:"feta",cheese:"cheddar",yogurtdrink:"yog_drink",greek:"greek_yog",yogurt:"yogurt",cream:"eshta",butter:"butter",milk:"milk",peanutbutter:"peanut_butter",spread:"nutella",
  popcorn:"popcorn",cornsnack:"crisps",crisps:"crisps",pretzel:"crackers",nuts:"peanuts",darkchoc:"chocolate_dark",wafer:"wafer",chocbar:"chocolate_milk_bar",chocolate:"chocolate_milk_bar",cake:"cake_plain",creambiscuit:"biscuit_choc",biscuit:"biscuits_plain",
  gum:"chewing_gum",candy:"marshmallow",cereal:"corn_flakes",oats:"oats",noodles:"noodles_instant",pasta:"pasta_ck",rice:"rice_raw",ricecake:"rice_cake",bread:"white_toast",flour:"flour_white",ful:"ful",legumes:"chickpea",tuna:"tuna_water",fish:"sardine",
  nuggets:"chicken_nuggets",meat:"luncheon_meat",ketchup:"ketchup",mayo:"mayonnaise",tomatosauce:"tomato_sauce",sauce:"soy_sauce",tahini:"tahina",halawa:"halawa",honey:"honey",jam:"jam",dates:"dates",oil:"olive_oil",coffee:"coffee",tea:"tea",sugar:"sugar",
  dessert:"mahalabia",soup:"veg_soup",vegetables:"mixed_veg",fruit:"apple",drink:"lemonade",snack:"granola_bar",meal:"pizza"};
/* Packs with a picture of their own (docs/design/food-photo-list.md, part 8): the product as it is sold, in its colours, with no
   name or logo on it, as those are the maker's. By brand where a brand is known by its colours, else by kind. */
var LOOKS=[[/coca.?cola|كوكا/i,"cola","pack_cola_red"],[/coca.?cola|كوكا/i,"diet","pack_cola_black"],[/pepsi|بيبسي/i,"cola","pack_cola_blue"],[/pepsi|بيبسي/i,"diet","pack_cola_black"],[/fanta|mirinda|فانتا|ميرندا/i,"","pack_soda_orange"],[/sprite|7.?up|سبرايت|سفن/i,"","pack_soda_green"],
  [/red.?bull|ريد.?بول/i,"","pack_energy_silver"],[/chipsy|شيبسي/i,"crisps","pack_crisps_red"],[/lay.?s|ليز/i,"crisps","pack_crisps_yellow"],[/pringles|برينجلز/i,"","pack_crisps_tube"],[/doritos|دوريتوس/i,"","pack_corn_orange"],[/cheetos|شيتوس/i,"","pack_corn_puffs"],
  [/galaxy|جالاكسي/i,"chocolate","pack_choc_brown"],[/cadbury|كادبوري/i,"chocolate","pack_choc_purple"],[/milka|ميلكا/i,"chocolate","pack_choc_lilac"],[/snickers|mars|twix|سنيكرز|مارس|تويكس/i,"","pack_chocbar"],[/kit.?kat|كيت.?كات/i,"","pack_wafer_red"],[/oreo|أوريو/i,"","pack_biscuit_blue"],
  [/kinder|كيندر/i,"","pack_choc_white"],[/toblerone|توبليرون/i,"","pack_choc_triangle"],[/nutella|نوتيلا/i,"","pack_spread"],[/indomie|اندومي|إندومي/i,"","pack_noodles"],[/molto|مولتو/i,"","pack_croissant"]];
function lookOf(r){
  var nm=r[1]+" "+(r[10]||"")+" "+r[2],own=(LOOKS.filter(function(x){return (!x[1]||x[1]===r[9])&&x[0].test(nm);})[0]||[])[2];
  return FOOD_PHOTOS[own]?own:FOOD_PHOTOS["pack_"+r[9]]?"pack_"+r[9]:PIC[r[9]]||"";}
/* What one of it is called. */
var UNIT={water:"bottle",energy:"can",cola:"can",diet:"can",lemonsoda:"can",orangesoda:"can",soda:"can",malt:"can",juice:"glass",milk:"glass",chocomilk:"glass",icedtea:"glass",drink:"glass",yogurtdrink:"glass",crisps:"pack",cornsnack:"pack",popcorn:"pack",
  noodles:"pack",yogurt:"pot",greek:"pot",chocolate:"bar",chocbar:"bar",darkchoc:"bar",wafer:"bar",protein:"bar"};
/* Brands as they are written and said in Arabic: typed either way, the same product. */
var SAID={pepsi:"بيبسي","coca cola":"كوكاكولا كوكا كولا",coca:"كوكاكولا",sprite:"سبرايت",fanta:"فانتا",mirinda:"ميرندا","7up":"سفن اب سيفن اب",schweppes:"شويبس","red bull":"ريد بول ريدبول",sting:"ستينج",chipsy:"شيبسي",lays:"ليز لايز",doritos:"دوريتوس",
  cheetos:"شيتوس",pringles:"برينجلز",tiger:"تايجر","big chips":"بيج شيبس",crunchy:"كرانشي",sunbites:"صن بايتس",galaxy:"جالاكسي جلاكسي",cadbury:"كادبوري",snickers:"سنيكرز",twix:"تويكس",mars:"مارس",bounty:"باونتي",kitkat:"كيت كات",milka:"ميلكا",
  kinder:"كيندر",ferrero:"فيريرو",nutella:"نوتيلا",oreo:"أوريو اوريو",mcvities:"ماكفيتيز",loacker:"لواكر",toblerone:"توبليرون",juhayna:"جهينة",almarai:"المراعي",beyti:"بيتي",lamar:"لامار",domty:"دومتي",panda:"باندا",president:"بريزيدون",kiri:"كيري",
  nestle:"نستله",danone:"دانون",activia:"اكتيفيا",dina:"دينا",indomie:"اندومي",molto:"مولتو",halls:"هولز",haribo:"هاريبو",nescafe:"نسكافيه",lipton:"ليبتون",heinz:"هاينز",americana:"امريكانا",sunshine:"صن شاين",birell:"بيريل",fayrouz:"فيروز",barbican:"بربيكان",
  aquafina:"اكوافينا",dasani:"داساني",nadec:"نادك",alsafi:"الصافي",rani:"راني",tang:"تانج",vimto:"فيمتو",maggi:"ماجي",knorr:"كنور",ulker:"اولكر",tiffany:"تيفاني",deemah:"ديمة",puck:"بوك",lurpak:"لورباك",bisco:"بسكو",temmys:"تيميز"};

/* Two files: what an Arab country sells, to scan and to search; and what the rest of the world scans most, to scan. */
var FILE={near:"./products.json",far:"./products-world.json"},GOT={},WAIT={},HAY=null;
function load(k){
  if(GOT[k])return Promise.resolve(GOT[k]);
  if(!WAIT[k])WAIT[k]=fetch(FILE[k]).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();}).then(function(j){
      var by={};(j.rows||[]).forEach(function(r){by[r[0]]=r;});(j.wrong||[]).forEach(function(c){by[c]={wrong:true};});return GOT[k]={rows:j.rows||[],by:by};})
    .catch(function(){WAIT[k]=null;return null;});
  return WAIT[k];}
/* The food the rest of the app knows. Grams as on the label; what one is, first. */
function foodOf(r){
  var s=[],one=UNIT[r[9]]==="can"&&r[8]>355?"bottle":UNIT[r[9]];
  /* "pack" only when it is one: a label's serving is often a third of the bag. */
  if(r[8])s.push([r[10]&&one||"serving",r[8]]);s.push(["100 g",100]);
  return {id:"off_"+r[0],n:r[1],brand:r[2],cat:"Branded",per:100,kcal:r[3],p:r[4],c:r[5],f:r[6],fib:r[7]==null?undefined:r[7],s:s,a:[],src:"off",bc:r[0],pk:lookOf(r)};}
/* → Promise of the product with this barcode (13 digits or 8, as nutrition.js normBarcode leaves it), or null. */
function byCode(code){
  return load("near").then(function(g){return g&&g.by[code]||load("far").then(function(w){return w&&w.by[code]||null;});}).then(function(r){return r?r.wrong?r:foodOf(r):null;});}
/* Each product as it is searched: made a slice at a time, so that typing never waits for it. */
function plain(x){return norm(String(x||"").replace(/['’`]/g,""));}
function hay(rows){
  if(HAY)return Promise.resolve(HAY);
  var h=[],said={},keys=Object.keys(SAID),i=0;
  return new Promise(function(done){
    (function some(){
      for(var end=Math.min(rows.length,i+1500);i<end;i++){
        var r=rows[i],b=r[2]||"";
        if(said[b]==null){var pb=" "+plain(b)+" ";said[b]=keys.filter(function(k){return pb.indexOf(" "+k+" ")>=0;}).map(function(k){return SAID[k];}).join(" ");}
        h.push(" "+plain(r[1]+" "+b+" "+said[b])+" ");}
      if(i<rows.length)setTimeout(some,0);else done(HAY=HAY||h);})();});}
/* → Promise of up to n products whose name or brand has every word typed: Egypt's first, the most scanned first. */
function find(q,n){
  var w=plain(q).split(" ").filter(Boolean);
  if(!w.length||w.join("").length<3)return Promise.resolve([]);
  return Promise.all([load("near"),import("./foodsearch.js").catch(function(){return null;})]).then(function(r){
    var g=r[0];if(!g)return [];
    /* Each word, or another way to say it: "زبادي" finds Yogurt (foodsearch.js). */
    var ways=w.map(function(x){return (r[1]?r[1].waysOf(x):[x]).map(function(y){return " "+y;});});
    return hay(g.rows).then(function(h){
      var out=[],seen={},ar=!!(S.prefs&&S.prefs.lang==="ar"),said=Object.keys(SAID);
      for(var i=0;i<g.rows.length&&out.length<240;i++)if(ways.every(function(l){for(var j=0;j<l.length;j++)if(h[i].indexOf(l[j])>=0)return true;return false;})){
        /* What its name says beside the brand and what was typed: nothing for the plain one, "zero" for Coca-Cola Zero.
           The plain one comes first, and names in the person's own letters. The same thing in other sizes is one. */
        var r=g.rows[i],b=" "+plain(r[2]||r[1])+" ",made=said.filter(function(k){return b.indexOf(" "+k+" ")>=0;}),known=plain(r[2]).split(" ").concat(w,made.join(" ").split(" "),made.map(function(k){return plain(SAID[k]);}).join(" ").split(" "));
        var more=plain(r[1]).split(" ").filter(function(x){return x&&known.indexOf(x)<0&&!/^\d/.test(x);}).sort(),k=(made[0]||b.trim())+"|"+more.join(" ")+"|"+r[9];
        if(seen[k]){seen[k].push(r);continue;}
        out.push([seen[k]=[r],out.length+25*Math.min(4,more.length)+(ar!==/[\u0600-\u06ff]/.test(r[1])?20:0)]);}
      return out.sort(function(a,b){return a[1]-b[1];}).slice(0,n).map(function(x){return foodOf(usual(x[0]));});});});}
/* Of one thing's sizes, the middle one: neither the smallest pack nor the family's. */
function usual(l){var z=l.filter(function(r){return r[10];});if(!z.length)z=l.filter(function(r){return r[8];});z.sort(function(a,b){return a[8]-b[8];});return z[z.length>>1]||l[0];}
/* Whether what is typed is a brand, so that its products come before the foods. */
function isBrand(q){
  var p=plain(q);return p.length>2&&Object.keys(SAID).some(function(k){return k===p||SAID[k].split(" ").some(function(x){return plain(x)===p;})||plain(SAID[k])===p;});}
export {byCode, find, foodOf, isBrand, LOOKS, PIC, SAID};
