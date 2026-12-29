/* Bunyan — the food search (4.96)
   Owner, 28 Dec: "when I type Chicken it didn't get me all the foods that have Chicken in them, whether first, second,
   third word … make sure the search is smart, in both Arabic and English".
   Every word typed is looked for in every word of every name, in either language and any order. A word is met by itself,
   its plural, the same thing said another way (SAME: فرخة · فراخ · دجاج · chicken · ferakh), what is a kind of it (KINDS:
   fish → salmon), a word it begins, and, when it is none of these, one a letter or two away. Loaded with the food list. */
import {fold} from "./text.js";

/* One thing, a line each. A word may be on two lines ("لبن" is milk in Egypt and yogurt elsewhere). */
var SAME=("chicken فراخ فرخه فرخة دجاج دجاجه جاج فروج فرخ فرايخ ferakh farakh firakh frakh fera5 djaj dajaj jaj chicken hen poultry tawook tawouk joojeh طاووق طاووك تشيكن|pane بانيه pane escalope بانية|"
+"egg بيض بيضه بيضات بيضا beid beed bayd bed egg|yolk صفار yolk|omelette اومليت عجه اومليه omelette omelet eggah 3egga egga|scrambled مخفوق scrambled سكرامبل|"
+"beef بقري بقر عجل كندوز beef cow ba2ary|meat لحمه لحم لحوم lahma lahm laham la7ma meat|lamb ضاني ضان خروف غنم حمل lamb mutton dani|veal بتلو veal|goat ماعز جدي goat|camel جمل جملي حاشي ابل camel|steak ستيك استيك steak|"
+"minced مفروم مفرومه minced mince ground mafroum|kofta كفته كفتا kofta kefta kufta koftah|liver كبده كبد سوده liver kebda kibda|sausage سجق نقانق sausage sogo sujuk sogok sausages hotdog|kebab كباب kebab kabab kebap|shawarma شاورما شورما shawarma shawerma shawrma shwarma|"
+"turkey ديك حبش turkey|duck بط duck batt|pigeon حمام pigeon hamam squab|rabbit ارنب ارانب rabbit arnab|quail سمان quail|bacon بيكون bacon|ham هام خنزير ham|luncheon لانشون مرتديلا luncheon mortadella lanshon|"
+"fish سمك سمكه اسماك fish samak samaka|tuna تونه تونا tuna|salmon سلمون سالمون salmon|tilapia بلطي tilapia bolti|mullet بوري mullet bouri|seabass قاروص seabass karous branzino|bream دنيس bream denis|shrimp جمبري روبيان قريدس كمبري ربيان shrimp prawn prawns gambari jambari|squid كاليماري سبيط حبار squid calamari|crab كابوريا سلطعون سرطان crab kaboria|sardine سردين sardine|mackerel ماكريل mackerel|herring رنجه herring renga|lobster استاكوزا كركند lobster|clams جندوفلي clams gandofli|octopus اخطبوط octopus|mussels بلح_البحر mussels|"
+"rice ارز رز روز rice roz riz ruz reis rozz ros|pasta مكرونه معكرونه باستا مكرونا pasta macarona macaroni makarona makaroni|spaghetti اسباجيتي سباجيتي سباغيتي spaghetti|noodles نودلز اندومي noodles noodle indomie|vermicelli شعريه vermicelli she3reya|bread عيش خبز رغيف bread aish eish 3eish 3esh khubz khobz ekmek loaf|toast توست toast|pita شامي pita|baladi بلدي baladi balady|bran رده سن نخاله bran|bun كايزر bun|oats شوفان oat oats oatmeal porridge|flour دقيق طحين flour|semolina سميد semolina|bulgur برغل بلغر bulgur burghul|freekeh فريك فريكه freekeh freek|couscous كسكسي كسكس couscous kuskus|barley شعير barley|corn ذره دره corn maize sweetcorn dora|cornflakes كورن_فليكس cornflakes|popcorn فشار بوشار popcorn|biscuit بسكويت بسكوت كوكيز biscuit cookie biscuits cookies|cracker كراكر cracker|rusk بقسماط rusk breadcrumbs|croissant كرواسون croissant|pancake بانكيك pancake|cereal سيريال cereal|"
+"milk لبن حليب milk haleeb halib|yogurt زبادي لبن روب ياغورت يوغرت لبنه yogurt yoghurt zabadi zabady laban yoghourt|labneh لبنه labneh labnah lebneh|greek يوناني يونانيه greek|rayeb رايب rayeb buttermilk|cheese جبنه جبن اجبان جبنا cheese gebna jebneh jibneh jibn gibna geben|feta فيتا feta|cottage قريش كوتاج cottage areesh arish 2areesh|triangle كيري مثلثات triangle kiri|mozzarella موتزاريلا موزاريلا mozzarella|cheddar شيدر cheddar|parmesan بارميزان parmesan parmigiana|halloumi حلومي حلوم halloumi haloumi|cream كريمه قشطه كريما cream eshta 2eshta ashta|butter زبده butter zebda|ghee سمنه سمن ghee samna|"
+"fava فول fava ful foul fool medames fuul|beans فاصوليا فاصولياء لوبيا لوبيه فاصوليه beans bean fasolia fasoulia loubia|falafel طعميه فلافل falafel felafel taameya tameya ta3meya tamia tamiya ta2meya|lentil عدس lentil ads 3ads adas|chickpea حمص chickpea chickpeas hummus homos hummos garbanzo hommos humus|peas بسله بازلاء بازيلا بزاليا pea peas besella|tahina طحينه طحينيه tahina tahini|mutabbal متبل بابا_غنوج mutabbal ganoush baba|"
+"koshari كشري koshari koshary kushari koshry kushary kosheri|molokhia ملوخيه molokhia mulukhiyah molokheya molokheyya mlokhia melokhia mulukhiya|mahshi محشي محاشي mahshi|vineleaf ورق_عنب vineleaves|dolma دولمه dolma|okra باميه bamia okra bamya bamieh|moussaka مسقعه moussaka mesa2a3a mesaka mesaa3a mesa23a messaka|feteer فطير فطيره feteer fatayer fiteer fetir|fatta فته fatta fatteh fattah|kabsa كبسه مجبوس kabsa machboos kabseh majboos|mandi مندي mandi|biryani برياني biryani biriyani|kibbeh كبه كبيبه kibbeh kobeba kubba kebbeh kibbe koubeba|shakshuka شكشوكه shakshuka shakshouka|goulash جلاش goulash gollash galash|hawawshi حواوشي hawawshi|besara بصاره بيصاره besara bessara|tagine طاجن طاجين tagine tajine tajen|tray صينيه tray sineyet|"
+"sweetpotato بطاطا batata yam|potato بطاطس بطاطا potato potatoes potatoe batates|fries بطاطس_مقليه fries|crisps شيبسي شيبس crisps chips chipsy|chips بطاطس شيبس chips fries crisps|tomato طماطم بندوره قوطه طماطه tomato tomatoes tomatoe tamatem|cucumber خيار cucumber|onion بصل onion basal|garlic ثوم توم garlic toum|aubergine باذنجان بتنجان بدنجان بيتنجان aubergine eggplant betengan betingan bedengan|courgette كوسه كوسا courgette zucchini kousa|pepper فلفل فليفله pepper capsicum|chilli شطه حار حاره chilli chili spicy hot|carrot جزر carrot|spinach سبانخ spinach sabanekh|cabbage كرنب ملفوف cabbage koronb|cauliflower قرنبيط زهره cauliflower|broccoli بروكلي broccoli|lettuce خس lettuce|rocket جرجير rocket arugula|parsley بقدونس parsley|coriander كزبره coriander cilantro|mint نعناع mint|taro قلقاس taro qolqas kolkas 2ol2as|pumpkin قرع pumpkin squash|beetroot بنجر شمندر شوندر beetroot beet|mushroom مشروم فطر عيش_الغراب mushroom|turnip لفت turnip|pickle مخلل طرشي pickle pickled|"
+"banana موز موزه banana moz|apple تفاح تفاحه apple tofa7 toffah|orange برتقال برتقان برتقاله orange borto2an burtuqal|mango مانجو مانجا منجه مانجه mango manga|date بلح تمر عجوه رطب date dates balah tamr|watermelon بطيخ جح دلاع watermelon batikh|melon شمام كنتالوب melon cantaloupe|grape عنب grape grapes enab|strawberry فراوله فريز strawberry strawberries|berry توت berry berries|fig تين fig figs|guava جوافه guava gawafa|pomegranate رمان pomegranate|peach خوخ دراق peach|apricot مشمش apricot|plum برقوق plum|prune قراصيا prune prunes|pear كمثري كومثري اجاص pear|pineapple اناناس pineapple|lemon ليمون لمون حامض lemon lamoun|mandarin يوسفي يوسف_افندي مندرين mandarin tangerine|coconut جوز_هند هند coconut|raisin زبيب raisin raisins|"
+"nuts مكسرات nuts nut|peanut سوداني كاوكاو peanut peanuts soudani sudani|almond لوز almond almonds|walnut عين_جمل جوز walnut walnuts|cashew كاجو cashew|pistachio فستق pistachio|hazelnut بندق hazelnut|seeds بذور لب بزر seeds seed|sesame سمسم sesame|olive زيتون olive olives|oil زيت oil zeit|"
+"honey عسل honey asal 3asal|molasses عسل_اسود دبس molasses treacle|sugar سكر sugar|chocolate شوكولاته شيكولاته شكولاته شوكولا chocolate choco|cake كيك كيكه جاتوه تورته cake gateau|icecream ايس_كريم بوظه جيلاتي ايسكريم icecream gelato|jam مربي jam|halawa حلاوه halawa halva halwa|kunafa كنافه kunafa konafa knafeh kanafeh konafah knafe|basbousa بسبوسه نموره basbousa basboosa namoura|baklava بقلاوه baklava baklawa|qatayef قطايف qatayef katayef 2atayef|zalabya زلابيه لقمه لقيمات عوامه zalabya luqaimat|mahalabia مهلبيه مهلبيا mahalabia mehalabeya muhallebi|pudding بودينج pudding|"
+"coffee قهوه coffee ahwa kahwa 2ahwa|instantcoffee نسكافيه nescafe|tea شاي tea shai chai shay|juice عصير juice aseer 3aseer|water ميه مياه ماء ماي water mayya maya|cola كولا بيبسي كوكاكولا cola pepsi coke|shake شيك shake milkshake|smoothie سموذي smoothie|hibiscus كركديه hibiscus karkade|lemonade ليموناده lemonade|"
+"soup شوربه شربه حساء soup shorba shorbet chorba|salad سلطه سلطات salad salata|sandwich ساندوتش سندوتش ساندويتش ساندويش سندويش سندوتشات sandwich sandwitch sandwhich|sauce صلصه صوص sauce salsa|stew يخني stew|burger برجر برغر همبرجر burger hamburger|pizza بيتزا pizza|dough عجينه dough pastry|gluten جلوتين gluten|"
+"grilled مشوي مشويه مشوي_علي_الفحم grilled grill mashwi mashwy mashwiya mashweya|fried مقلي مقليه محمر محمره fried ma2li ma2ly makli ma2leya|boiled مسلوق مسلوقه boiled maslou2 masloo2|cooked مطبوخ مطبوخه مستوي cooked|raw ني نيه نيي نييه غير_مطبوخ raw uncooked nayy|roasted روست roasted roast|baked فرن الفرن baked oven|smoked مدخن smoked|dried مجفف مجففه ناشف ناشفه dried dry|fresh طازه طازج fresh|stuffed محشيه محشوه stuffed|white ابيض بيضاء white|brown اسمر بني brown wholemeal wholewheat|black اسود سوداء سوده black|green اخضر خضراء خضرا green|red احمر حمراء حمرا red|yellow اصفر yellow|skimmed خالي skimmed skim|fat دسم fat|light لايت دايت light diet|sweet حلو حلوه sweet|"
+"breast صدر صدور breast sodour|thigh ورك وراك فخذ اوراك thigh werk|wings اجنحه جناح جوانح wings wing|drumstick دبوس دبابيس drumstick|egyptian مصري مصريه egyptian masry|protein بروتين protein|whey واي whey|vitamin فيتامين فيتامينات vitamin|tamarind تمر_هندي tamarind tamr_hindi|breakfast فطار فطور breakfast|flaxseed كتان flaxseed linseed|mayonnaise مايونيز mayonnaise mayo|ketchup كاتشب كاتشاب ketchup catsup|labanimmo امه").split("|");
/* A wider word, and what is a kind of it: by the names above, or as written. */
var KINDS={fish:"tuna salmon tilapia mullet seabass bream sardine mackerel herring cod trout catfish anchovies fesikh sushi sayadeya masgouf فسيخ قراميط",seafood:"fish shrimp squid crab lobster clams octopus mussels calamari",
  meat:"beef lamb veal steak kofta kebab camel goat minced basterma ribeye brisket",cheese:"feta cottage mozzarella cheddar parmesan halloumi ricotta gouda edam rumi labneh mesh paneer skyr",
  bread:"toast pita baguette bagel bun roti naan paratha focaccia brioche simit fino samoon tortilla",nuts:"almond walnut cashew pistachio hazelnut peanut pecans macadamia",pasta:"spaghetti lasagne fettuccine noodles negresco macaroni gnocchi",
  berry:"strawberry blueberries raspberries blackberries cranberries mulberries",beans:"fava lentil chickpea lupini",potato:"fries crisps",coffee:"instantcoffee espresso cappuccino latte americano",shellfish:"shrimp crab lobster clams mussels",cake:"brownie cheesecake muffin",yogurt:"labneh skyr kefir ayran",mahshi:"stuffed dolma vineleaf",stuffed:"mahshi dolma vineleaf",dolma:"vineleaf",chicken:"pane",egg:"omelette scrambled yolk"};
/* A kind asked for by its shelf: "fruit", "مشروبات". */
var SHELF={Fruits:"fruit fruits فاكهه فواكه",Vegetables:"vegetable vegetables veggies خضار خضروات خضروات",Beverages:"drink drinks beverage beverages مشروب مشروبات",Sweets:"sweets dessert desserts حلويات حلو",Dairy:"dairy البان",Supplements:"supplement supplements مكمل مكملات",Egyptian:"egyptian مصري مصريه",Condiments:"sauces صوصات"};
/* Said of a food without making it another: left out when a name is weighed. */
var PLAIN={};"no skin raw cooked dry fresh plain full fat boiled grilled roast roasted white regular whole نيء ني كامل الدسم مطبوخ مطبوخه مشوي مشويه مسلوق ابيض ساده مجفف".split(" ").forEach(function(w){PLAIN[fold(w)]=1;});
/* What a kind is not, unless it is said: "potato" is not first of all the sweet one. */
var NOTBY={potato:/\bsweet\b/i,cream:/\bice\b/i,butter:/\bpeanut|almond|cashew\b/i};
/* Not needed for a match: small words, and measures. */
var LINK={};"with and of the a an in on el al bi bil w for و مع في من علي او ال ب".split(" ").forEach(function(w){LINK[fold(w)]=1;});
var SOFT={};("with and of the a an in on el al bi bil w for some my و مع في من علي او ال ب انا عايز اكل كلت g gm gram grams kg kilo ml l cup cups glass plate bowl piece pieces slice slices spoon tbsp tsp loaf "
 +"جرام جم كيلو مل كوب كوبايه كوبايات كاس طبق حته قطعه قطع معلقه ملعقه معالق رغيف علبه حبه حبات نص ربع نصف شويه واحد واحده اتنين").split(" ").forEach(function(w){SOFT[fold(w)]=1;});

var CON=null,SUB=null;
function clean(s){return fold(String(s||"").toLowerCase()).replace(/[٠-٩]/g,function(d){return "٠١٢٣٤٥٦٧٨٩".indexOf(d);}).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/['’`´]/g,"").replace(/ء/g,"").replace(/[^a-z0-9\u0621-\u064a%_]+/g," ").trim();}
/* "نيء" is "ني", and "3eish" is what "eish" is. */
function latin(w){return w.charCodeAt(0)<128;}
function stem(w){
  if(latin(w)){if(w.length>4&&/ies$/.test(w))return w.slice(0,-3)+"y";if(w.length>4&&/(oes|shes|ches|xes|sses)$/.test(w))return w.slice(0,-2);return w.length>3&&/[^s]s$/.test(w)?w.slice(0,-1):w;}
  w=w.replace(/^[وف]?(بال|كال|لل|ال)(?=..)/,"");
  return w.length>4&&/ات$/.test(w)?w.slice(0,-2):w.length>3&&/ه$/.test(w)?w.slice(0,-1):w;}
function setup(){
  CON=Object.create(null);SUB=Object.create(null);
  SAME.forEach(function(l){var w=clean(l).split(" "),k=w[0];w.forEach(function(x,i){if(!i&&latin(x)&&w.lastIndexOf(x)===0&&/^(sweetpotato|instantcoffee|icecream|labanimmo)$/.test(x))return;x=x.replace(/_/g,"");
    [x,stem(x)].forEach(function(y){var a=CON[y]=CON[y]||[];if(a.indexOf(k)<0)a.push(k);});});});
  for(var k in KINDS)SUB[k]=clean(KINDS[k]).split(" ");}
/* What a word is: its own form, its stem, the things it names. A "و", "ب" or "ل" stuck to a word that is known comes off. */
var SEEN=Object.create(null);
function look(w){
  if(SEEN[w])return SEEN[w];
  var s=stem(w),c=CON[w]||CON[s];
  if(!c&&!latin(w)){var m=/^[وبلفك](.{2,})$/.exec(w),r=m&&(CON[m[1]]?m[1]:CON[stem(m[1])]?stem(m[1]):null);if(r){s=stem(r);c=CON[r]||CON[s];}}
  /* Two of them: "بيضتين". */
  if(!c&&!latin(w)){var d=/^(.{2,}?)(تين|ين)$/.exec(w);if(d&&CON[d[1]]){s=stem(d[1]);c=CON[d[1]];}}
  if(!c&&/\d/.test(w)&&/[a-z]/.test(w)){var f=w.replace(/3/g,"a").replace(/7/g,"h").replace(/2/g,"a").replace(/5/g,"kh");c=CON[f]||CON[stem(f)];if(c)s=stem(f);}
  return SEEN[w]={w:w,s:s,c:c||[]};}
/* Written by ear: the consonants alone ("mulukhia", "molokheyya"). */
function ear(w){return w.replace(/[23]/g,"").replace(/7|kh|gh/g,"h").replace(/5/g,"h").replace(/ph/g,"f").replace(/[sc]h/g,"x").replace(/[cq]/g,"k").replace(/z/g,"s").replace(/p/g,"b").replace(/^[aeiou]+/,"a").replace(/(?!^)[aeiouyw]+/g,"").replace(/(.)\1+/g,"$1");}
/* Edits between two words, two letters swapped counting as one; more than max is max+1. */
function edits(a,b,max){
  var n=a.length,m=b.length;if(Math.abs(n-m)>max)return max+1;
  var p2=[],p=[],q,i,j;for(j=0;j<=m;j++)p[j]=j;
  for(i=1;i<=n;i++){q=[i];var low=i;for(j=1;j<=m;j++){var c=a[i-1]===b[j-1]?0:1;q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+c);if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])q[j]=Math.min(q[j],p2[j-2]+1);if(q[j]<low)low=q[j];}
    if(low>max)return max+1;p2=p;p=q;}
  return p[m];}

/* ---- the index: each name's words, and which foods hold a word ---- */
/* Built in slices of ms (buildSome, while the phone has nothing to do) or, asked for before
   that is done, the rest of it at once: whole, it held the page for a fifth of a second just
   after Add food opened (5.14). */
var PART=null,IX={};
function buildSome(foods,key,arOf,ms){
  if(IX.key===key&&IX.of===foods.length)return true;
  if(!CON)setup();
  if(!PART||PART.key!==key||PART.of!==foods.length)PART={key:key,of:foods.length,voc:Object.create(null),list:[],i:0};
  var voc=PART.voc,list=PART.list,t0=Date.now();
  while(PART.i<foods.length){
    if(ms&&PART.i%8===0&&Date.now()-t0>=ms)return false;
    one(foods[PART.i],PART.i);PART.i++;}
  IX={key:key,of:foods.length,ix:{foods:list,voc:Object.keys(voc).map(function(k){return voc[k];}),has:voc}};PART=null;
  return true;
  function one(f,fi){
    var names=[f.n].concat(arOf?arOf(f)||[]:[],f.a||[]),seen={};f=list[fi]={names:[],i:fi};
    names.forEach(function(n,ni){var t=clean(n);if(!t||seen[t])return;seen[t]=1;var ws=t.split(" ").map(look);f.names.push({t:t,ws:ws,al:ni>1});
      ws.forEach(function(x){(voc[x.w]=voc[x.w]||{x:x,at:[]}).at.push(fi);});
      /* Two words written as one: "hotdog", "كورنفليكس". */
      for(var k=1;k<ws.length;k++){var j=ws[k-1].w+ws[k].w;(voc[j]=voc[j]||{x:{w:j,s:j,c:CON[j]||[]},at:[],two:1}).at.push(fi);}});}}

/* How well a word of a name answers one typed. last: the word still being typed. */
function meets(q,x,last,two){
  if(x.w===q.w)return q.only&&x.c.length>1&&x.c.indexOf(q.only)!==0?.9:1;
  if(two)return 0;
  if(x.s===q.s)return .97;
  var i,b=0;
  for(i=0;i<q.c.length;i++){var at=x.c.indexOf(q.c[i]);if(at>=0)return (i?.84:.93)-(at?.09:0);}
  for(i=0;i<q.c.length;i++){var s=SUB[q.c[i]];if(s&&(s.indexOf(x.w)>=0||s.indexOf(x.s)>=0||x.c.some(function(c){return s.indexOf(c)>=0;})))b=Math.max(b,.7);
    /* seafood → fish → salmon */
    if(s&&!b&&s.some(function(k){return SUB[k]&&(SUB[k].indexOf(x.w)>=0||x.c.some(function(c){return SUB[k].indexOf(c)>=0;}));}))b=.6;}
  var n=q.w.length;
  /* The start of a longer word; not of another thing that has a name ("موز" is not موزاريلا, "pea" is not peach). */
  if(n>=2&&!(q.c.length&&x.c.length&&(!last||n>2))&&(x.w.indexOf(q.w)===0||x.s.indexOf(q.s)===0&&q.s.length>=2)){var r=n/x.w.length;b=Math.max(b,q.c.length?.5+.12*r:(last?.66:.56)+.2*r);}
  return b;}
/* What each word typed reaches in the whole list: [[word of a name, how well]…], and near misses only when nothing else. */
function reach(ix,q,last){
  var out=new Map(),best=0;
  ix.voc.forEach(function(v){var m=meets(q,v.x,last,v.two);if(m>0){out.set(v.x.w,m);if(m>best)best=m;}});
  var n=q.w.length;
  /* The start of another word for it: "فرا" of فراخ, where the name says دجاج. */
  if(!q.c.length&&n>=3&&(best<.6||!latin(q.w))){var ks={};for(var w in CON)if(w.indexOf(q.w)===0||w.indexOf(q.s)===0)CON[w].forEach(function(k){ks[k]=Math.max(ks[k]||0,.6+.2*n/w.length);});
    ix.voc.forEach(function(v){v.x.c.forEach(function(k){if(ks[k]>(out.get(v.x.w)||0)){out.set(v.x.w,ks[k]);best=Math.max(best,ks[k]);}});});}
  if(best<.6&&n>=4){
    var tol=n>=7?2:1,ks2={},e=latin(q.w)&&/[aeiou]/.test(q.w)?ear(q.w):"",near=function(w){if(latin(w)!==latin(q.w)||w.length<3)return 0;var d=edits(q.w,w,tol);if(d<=tol&&(w[0]===q.w[0]||d===1&&n>=5))return .62-.08*d;if(last&&n>=5&&w.length>n&&edits(q.w,w.slice(0,n),1)<=1)return .53;return e.length>=3&&ear(w)===e&&Math.abs(w.length-n)<4?.5:0;};
    for(var c in CON){var h=near(c);if(h)CON[c].forEach(function(k){ks2[k]=Math.max(ks2[k]||0,h);});}
    ix.voc.forEach(function(v){var h=v.two?0:near(v.x.w);v.x.c.forEach(function(k){h=Math.max(h,(ks2[k]||0)-.02);});if(h>(out.get(v.x.w)||0))out.set(v.x.w,h);});
    /* The closest reading only: "chiken" is chicken, not also "chicory". */
    var top=0;out.forEach(function(h){top=Math.max(top,h);});if(top>=best)out.forEach(function(h,w){if(h<top-.09)out.delete(w);});}
  return out;}
function shelfOf(q){for(var c in SHELF)if((" "+clean(SHELF[c])+" ").indexOf(" "+q.w+" ")>=0||(" "+clean(SHELF[c])+" ").indexOf(" "+q.s+" ")>=0)return c;return "";}

/* → the foods for what was typed, the best first. o: {arOf(f), eaten(f) → times, limit} */
function findFood(text,foods,key,o){
  o=o||{};buildSome(foods,key,o.arOf);
  var ix=IX.ix,ws=clean(text).split(" ").filter(Boolean);if(!ws.length)return [];
  /* "butter milk" is one word in a name. */
  for(var i=1;i<ws.length;i++){var j=ws[i-1]+ws[i];if(CON[j]||ix.has[j]&&!ix.has[j].two&&!(CON[ws[i-1]]&&CON[ws[i]]&&!CON[j]))ws.splice(i-1,2,j);}
  var hard=ws.filter(function(w){return !SOFT[w]&&!/^\d+([.,]\d+)?(g|gm|kg|ml|جرام|جم)?$/.test(w);});if(!hard.length)hard=ws;
  var qs=hard.map(look);
  /* Two words for one thing say which is meant: "لبن زبادي" is yogurt. */
  if(qs.length>1)qs=qs.map(function(q,i){if(q.c.length<2)return q;var k=q.c.filter(function(c){return qs.some(function(o,j){return j!==i&&o.c.indexOf(c)>=0;});})[0];return k?{w:q.w,s:q.s,c:[k],only:k}:q;});
  var got=qs.map(function(q,i){return reach(ix,q,i===qs.length-1);}),shelf=qs.map(shelfOf);
  /* A word nothing answers is let go, unless it is all there is. */
  var alive=qs.map(function(q,i){return got[i].size>0||!!shelf[i];}),need=alive.filter(Boolean).length;if(!need)return [];
  var full=clean(text),out=[];
  ix.foods.forEach(function(fd,fi){
    var f=foods[fi],any=qs.map(function(){return 0;}),bestN=0;
    fd.names.forEach(function(nm,ni){
      /* What each word of this name answers, two of them written as one word included. */
      var hit=0,sum=0,first=9,used={};
      qs.forEach(function(q,i){var m=0;
        nm.ws.forEach(function(x,p){var v=got[i].get(x.w)||0;if(v){used[p]=1;if(p<first)first=p;if(v>m)m=v;}
          if(p&&nm.ws[p-1].w+x.w===q.w){used[p]=used[p-1]=1;m=1;first=Math.min(first,p-1);}});
        if(m){hit++;sum+=m;if(m>any[i])any[i]=m;}});
      if(!hit)return;
      var rest=nm.ws.filter(function(x,p){return !used[p]&&!PLAIN[x.w]&&!LINK[x.w];}).length;
      /* All of it in one name, how little else the name says, and where it stands. */
      var n=sum/qs.length*10+(hit===qs.length?6:0)+12/(1+rest)+(first===0?3:first===1?1:0)+(nm.t===full?nm.al?11:14:0)-(nm.al?1.5:0);
      if(n>bestN)bestN=n;});
    var have=0,m=0;qs.forEach(function(q,i){var a=any[i];if(!a&&shelf[i]===f.cat&&shelf[i])a=any[i]=.55;if(a){have++;m+=a;}});
    if(!have)return;
    /* A plain food before a dish of it; as eaten before raw, unless raw was asked for; what they eat often, sooner. */
    var kind=/^(Protein|Fruits|Vegetables|Dairy|Grains|Fats|Beverages)$/.test(f.cat)?2.5:f.cat==="Egyptian"?1:0,raw=/\b(raw|dry)\b/i.test(f.n)&&(f.cat!=="Vegetables"||f.id==="potato_raw")&&!qs.some(function(q){return /^(raw|dried)$/.test(q.c[0]);})?-4:0,not=qs.some(function(q){var n=NOTBY[q.c[0]];return n&&n.test(f.n)&&!n.test(full);})?-7:0,ate=o.eaten?Math.min(6,o.eaten(f)*1.5):0;
    out.push({f:f,have:have,score:m/need*60+bestN+kind+raw+not+ate-fi/ix.foods.length*2});});
  /* All the words, else the most of them. */
  var most=out.reduce(function(a,x){return Math.max(a,x.have);},0);
  out=out.filter(function(x){return x.have===most;}).sort(function(a,b){return b.score-a.score;});
  return out.slice(0,o.limit||400);}
/* Every way to write a word that is known, for a search of other names (products.js). */
function waysOf(w){if(!CON)setup();w=clean(w);var k=look(w).c[0],l=k&&SAME.filter(function(x){return x.split(" ")[0]===k;})[0],o=[w];
  (l?clean(l).split(" "):[]).forEach(function(x){x=x.replace(/_/g," ");if(x.length>2&&o.length<7&&!o.some(function(y){return x.indexOf(y)===0;}))o.push(x);});return o;}
export {buildSome, findFood, waysOf, SAME, KINDS};
