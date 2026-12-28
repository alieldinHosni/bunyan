/* Bunyan — a day of meals, built from the targets
   Turns the day's calories, protein, carbs and fat into meals made of foods in the
   database, the way a coach writes a plan: a protein, a carb, vegetables, a little
   fat, in amounts you can actually serve — two eggs, half a loaf, a cup of rice.

   How:
   1. The day is split into meals (three to six). Each takes a share of the energy
      and a fairer share of the protein, so no meal is a protein desert.
   2. Each meal is one of a set of plates written for that meal: ful and eggs,
      oats and yoghurt, chicken and rice, fish and rice, lentils, molokhia… Egyptian
      home food first, the rest after. A plate whose foods are all ruled out by the
      diet or by what is left out is skipped.
   3. Each plate's amounts are solved for the meal's macros: the protein food for
      the protein still missing, the carb for the carbs, the fat for the fat, a few
      rounds until they settle, every amount rounded to a serving and kept within
      sensible bounds (no 600 g of chicken in one sitting).
   Vegetables are fixed: they are there to be eaten, not to hit a number.

   4. From the person's own food first (js/engine/habits.js, and the foods they said they
      like in the assessment, pref.likes): a meal they eat again
      and again is served again, the amounts solved for this meal's share the same
      way, when it lands within USUAL_FIT of the meal's energy; and in every plate a
      slot takes the food they log most, when one fits it, before the app's choice.
   The result goes to the same review as an imported plan, where every food and
   amount can be changed before anything is saved. The same answers always give the
   same day; "variant" shuffles the plates for another one. */
import {FOODDB, nutritionFor} from "./nutrition.js";
import {CARBOHYDRATE} from "../knowledge/nutrition-principles.js";

/* ---- what a food is, for leaving things out ----------------------------------- */
var MEAT=/chicken|beef|veal|lamb|kofta|turkey|duck|quail|rabbit|pigeon|liver|kebda|basterma|sausage|luncheon|ham_|bacon|mince|shawarma|kebab|kabab|camel|sujuk|kibbeh|hawawshi|kaware3|kamouneya|mombar|meat|tarb|giblet|fatta|shish|arayes|mandi|kabsa|machboos|mansaf/;
var FISH=/fish|tilapia|tuna|salmon|shrimp|prawn|sardine|mackerel|seabass|cod|crab|mullet|fesikh|renga|sayadeya/;
var EGG=/egg|omelette|eggah/;
var DAIRYID=/gebna|cheese|labneh|yog|milk|laban|kishk|mesh|eshta|cream|halloumi|areesh|whey|casein|kefir|skyr|cottage|ricotta|mozzarella|feta|rumi|muhallab|mahalab|zabady|bechamel/;
var NUT=/almond|peanut|walnut|cashew|pistachio|hazelnut/;
var GLUTEN=/bread|baladi|toast|pasta|macarona|oats|baguette|croissant|bagel|bun|tortilla|cracker|couscous|bulgur|freekeh|pita|fino|shami|aish|feteer|fteer|rusk|semolina|flour|barley|vermicelli|noodle|pizza|bran|kishk|koshari|fatta|sandwich|pane|granola|muesli/;
/* More to leave out (owner, 22 Dec: "more options"), each matched on the food database's
   own ids, as the ones above. Shellfish is apart from fish; peanuts apart from tree nuts
   (a peanut is a legume). Organ meats: liver, kidneys, tripe, giblets. Fried: what the
   database names fried, falafel and chips. */
var REDMEAT=/beef|veal|lamb|mutton|camel|kofta|kebab|kabab|basterma|sujuk|hawawshi|arayes|mandi|shawarma_meat|mince_lean|beef_mince|liver_sandwich|mombar|kebda|kamouneya|kaware3/;
var POULTRY=/chicken|turkey|duck|quail|pigeon|hamam/;
var SHELL=/shrimp|prawn|crab|calamari|squid|lobster|mussel|oyster/;
var PEANUT=/peanut/;
var SESAME=/sesame|tahini|tahina|halawa|simit|semit/;
var SOY=/soy|tofu|edamame/;
var ORGAN=/liver|kebda|kidney(?!_bean)|mombar|giblet|tripe|kawar|brain|kamouneya/;
var LEGUME=/ful|lentil|adas|chickpea|hummus|beans_white|kidney_beans|black_beans|baked_beans|broad_beans|termes|lupini|fasolia|lubia|bessara|falafel|ta3meya|taameya|mujadara|koshari|soybean|edamame|peas_|split_pea/;
var FRIED=/fried|_fry|fries|falafel|ta3meya|taameya|chips|crisps|nugget|samosa|sambousek|kunafa|zalabya|luqaimat/;
/* What can be left out, by kind, for the assessment and Food's settings (one list). */
var AVOID_OPTS=[["Allergies and intolerances",[["dairy","Dairy"],["eggs","Eggs"],["gluten","Gluten"],["nuts","Tree nuts"],["peanuts","Peanuts"],["sesame","Sesame"],["soy","Soy"],["shellfish","Shellfish"]]],
  ["Foods you don't eat",[["redmeat","Red meat"],["poultry","Chicken and poultry"],["fish","Fish and seafood"],["organ","Organ meats"],["legumes","Beans and lentils"],["fried","Fried food"]]]];
/* ---- what each food holds (3.88) ---------------------------------------------------------
   A food was judged by its id alone, so a dish whose id does not name what is in it passed:
   a shakshuka for someone with an egg allergy, ayran and harees for a vegan, hummus for
   sesame. Every food in the database was gone through by name, as the dish is usually made
   (recipes differ, and the assessment says so); in doubt it counts as holding it. ALSO adds
   what the patterns above miss, NOTIN takes off what they catch by accident (a soy milk is
   not dairy). "meat": not for a vegetarian, whichever meat or its gelatine or broth. A food
   added to foods.json is added here when its id does not say what it holds. */
var ALSO={shellfish:"seafood_soup beef_broccoli octopus clams_gandofli paella pad_thai california_roll kimchi thai_green_curry",
  dairy:"negresco weka keshk_almazeya assida macarona_ferakh freekeh_chicken kunafa_nabulsieh halawet_jibn osmalieh barazek zurbian saleeg balaleet quzi kleicha karak_tea khabeesa bint_sahn chebab pastilla msemen chebakia iskender pilaf_turkish moussaka_greek joojeh butter_chicken tandoori_chicken chicken_korma mango_lassi lamb_biryani gulab_jamun carbonara alfredo pesto_pasta bolognese risotto beef_stroganoff shepherds_pie chicken_enchilada churros eclair cinnamon_roll chicken_parmigiana fish_fingers empanada_beef french_onion_soup creme_caramel chicken_curry beef_curry creme_brulee red_velvet gelato english_muffin brioche caesar_dressing trail_mix gyros tzatziki spanakopita chicken_biryani chicken_tikka_masala palak_paneer naan paratha lasagne gnocchi quiche crepe tiramisu apple_pie chicken_fajitas club_sandwich white_chocolate onion_rings roti butter butter_ghee_mix ghee margarine fteer feteer_sweet feteer_honey pizza pizza_pepperoni croissant croissant_choc croissant_pack istanbouli mansaf ayran basbousa konafa konafa_mango baklava om_ali rice_pudding qatayef ghorayeba kahk petit_four chocolate_dark biscuits_plain cake_plain donut nutella sahlab sahlab_nuts sobia shish_barak roz_moammar pancake waffle french_toast protein_bar mass_gainer protein_pudding biscuit_choc wafer hot_chocolate cappuccino latte coffee_3in1 caesar_salad greek_salad puff_pastry brownie muffin mille_feuille belila couscous_sweet mushroom_soup fatteh_hummus cereal_bar granola_bar maamoul potato_mash goulash_meat rokak_meat meat_pie smoothie balah_el_sham breakfast_plate",
  eggs:"barazek balaleet mutabbaq kleicha saltah bint_sahn chebab pastilla lablabi chebakia pide menemen borek manti moussaka_greek carbonara hot_sour_soup churros eclair cinnamon_roll chicken_parmigiana fish_fingers empanada_beef orange_chicken general_tso lo_mein creme_caramel creme_brulee red_velvet gelato brioche caesar_dressing egg_fried_rice chow_mein ramen pad_thai bibimbap shrimp_tempura lasagne gnocchi quiche crepe potato_salad tiramisu club_sandwich california_roll sweet_and_sour_chicken onion_rings spanakopita naan tomeya shakshuka mayonnaise coleslaw french_toast pancake waffle cake_plain donut muffin brownie petit_four mille_feuille balah_el_sham macarona_bechamel caesar_salad breakfast_plate salad_tuna salad_chicken tuna_sandwich ferakh_pane pane_sandwich chicken_nuggets fried_chicken cheesecake ice_cream croissant croissant_choc croissant_pack chicken_burger noodles_instant cheese_pie",
  gluten:"seafood_soup keshk_almazeya assida musakhan fatayer_spinach sfiha kibbeh_nayyeh kibbeh_labanieh moghrabieh kunafa_nabulsieh halawet_jibn osmalieh barazek jareesh balaleet margoog mutabbaq tashreeb kleicha khabeesa bint_sahn chebab harira pastilla msemen baghrir brik lablabi chebakia iskender lahmacun pide borek gozleme simit manti pilaf_turkish moussaka_greek gulab_jamun teriyaki_chicken carbonara alfredo bolognese fish_and_chips egg_drop_soup hot_sour_soup beef_stroganoff shepherds_pie chicken_enchilada churros eclair cinnamon_roll chicken_parmigiana fish_fingers empanada_beef french_onion_soup orange_chicken beef_broccoli general_tso red_velvet egg_roll_chicken beef_jerky english_muffin brioche focaccia pretzels gyros naan roti paratha pakora chow_mein sweet_and_sour_chicken kung_pao_chicken california_roll salmon_sushi ramen miso_soup shrimp_tempura pad_thai bibimbap lasagne gnocchi quiche crepe tiramisu apple_pie beef_burrito chicken_tacos quesadilla chicken_fajitas mac_and_cheese club_sandwich onion_rings injera chicken_satay egg_fried_rice doner_kebab chilli_con_carne basbousa basbousa_cream konafa konafa_mango baklava om_ali qatayef ghorayeba kahk petit_four maamoul biscuits_plain biscuit_choc wafer cake_plain donut brownie muffin mille_feuille cheesecake balah_el_sham meshabek zalabya luqaimat burger chicken_burger cheeseburger hot_dog sausage_beef luncheon_meat shawarma_sand spaghetti_sauce kibbeh harees thareed tabbouleh fattoush manakish shish_barak samosa sambousek_cheese spring_roll cheese_pie meat_pie goulash_cheese goulash_meat rokak_meat phyllo puff_pastry pancake waffle cereal_bar corn_flakes cornflakes lesan_asfour fried_chicken chicken_nuggets calamari fish_fried belila breakfast_plate soy_sauce caesar_salad porridge_milk oat_milk fatteh_hummus hawawshi arayes cream_soup mushroom_soup muhammara sobia protein_bar falafel_plate shawarma_plate",
  nuts:"musakhan kibbeh_labanieh freekeh_chicken makdous kunafa_nabulsieh halawet_jibn osmalieh barazek quzi lamb_tagine_prunes pastilla chebakia butter_chicken chicken_korma pesto_pasta red_velvet macadamia brazil_nuts trail_mix pecans mixed_nuts chicken_tikka_masala chicken_biryani tiramisu white_chocolate kung_pao_chicken thai_green_curry granola muesli cereal_bar granola_bar nutella baklava om_ali qatayef maamoul konafa konafa_mango basbousa basbousa_cream kahk ghorayeba dates_stuffed dukkah dukkah_bread muhammara sahlab_nuts belila wafer kabsa mandi machboos protein_bar halawa luqaimat",
  peanuts:"trail_mix mixed_nuts pad_thai chicken_satay kung_pao_chicken dukkah dukkah_bread cereal_bar granola_bar protein_bar nutella",
  sesame:"barazek chebakia lo_mein bibimbap ramen california_roll kimchi chow_mein egg_fried_rice kung_pao_chicken semsemeya hummus_dip baba_ganoush fatteh_hummus tameya falafel_sandwich falafel_plate zaatar_oil manakish dukkah dukkah_bread burger chicken_burger cheeseburger burger_bun shawarma_sand shawarma_sandwich_ck shawarma_beef shawarma_plate breakfast_plate bagel_plain kahk",
  soy:"teriyaki_chicken egg_drop_soup hot_sour_soup orange_chicken beef_broccoli general_tso lo_mein egg_roll_chicken beef_jerky trail_mix miso_soup ramen pad_thai bibimbap chow_mein sweet_and_sour_chicken kung_pao_chicken egg_fried_rice california_roll salmon_sushi chicken_satay white_chocolate thai_green_curry tempeh noodles_instant protein_bar spring_roll soy_sauce",
  legumes:"hommoseya moghrabieh bukhari_rice tashreeb couscous_lamb harira lablabi ghormeh_sabzi chana_masala masala_dosa idli bean_sprouts mung_beans pinto_beans dal pakora miso_soup chilli_con_carne tameya besara besarah_dip fava_dry bazella green_peas breakfast_plate tempeh",
  fried:"batata_harra brik chebakia gulab_jamun churros chicken_parmigiana empanada_beef orange_chicken general_tso egg_roll_chicken hash_browns potato_wedges pakora sweet_and_sour_chicken shrimp_tempura onion_rings tameya calamari spring_roll ferakh_pane pane_sandwich balah_el_sham meshabek donut kibbeh potato_fried",
  organ:"chicken_heart chicken_gizzard",
  fish:"seafood_soup masgouf beef_broccoli trout_raw trout_ck octopus anchovies caesar_dressing sea_bream_raw miso_soup ramen bbq_sauce calamari omega3 caesar_salad",
  poultry:"negresco musakhan joojeh egg_drop_soup lo_mein pad_thai paella club_sandwich ramen shawarma_ch shawarma_sandwich_ck shawarma_sand shawarma_plate ferakh_pane pane_sandwich mandi kabsa machboos maqluba saloona harees thareed grilled_platter lesan_asfour shorbet_hamam rice_giblets",
  redmeat:"oxtail_stew sfiha kibbeh_nayyeh kibbeh_labanieh margoog mutabbaq tashreeb dolma_iraqi saltah harira merguez lahmacun manti moussaka_greek ghormeh_sabzi bolognese hot_sour_soup shepherds_pie french_onion_soup sirloin gyros bibimbap lasagne chilli_con_carne ribeye_steak_raw goat_meat_cooked club_sandwich ramen paella mince_cooked luncheon_meat hot_dog burger cheeseburger sausage_sandwich pizza_pepperoni bamia_meat fatta mansaf kibbeh sheikh_mahshi shawarma_sand shawarma_plate shish_barak shish_sandwich moussaka_eg macarona_bechamel macarona_sauce batates_forn meat_pie goulash_meat rokak_meat tarb thareed maqluba saloona harees grilled_platter bacon ham_slice",
  meat:"tiramisu jelly_dessert marshmallow collagen samosa spring_roll mahshi_mix mahshi_kousa mahshi_wara2 mahshi_felfel mahshi_kromb stuffed_aubergine molokhia qolqas_stew"};
var NOTIN={fried:"kunafa_nabulsieh",
  nuts:"foleya",
  dairy:"coconut_milk soy_yogurt soy_milk almond_milk oat_milk meshabek",
  gluten:"koshari_yellow corn_tortilla rice_noodles paneer palak_paneer salata_baladi",
  redmeat:"joojeh chicken_kabob_veg camel_milk mandi",
  poultry:"quail_eggs duck_egg",
  meat:"camel_milk quail_eggs duck_egg fatteh_hummus"};
var BASE={dairy:DAIRYID,eggs:EGG,fish:FISH,nuts:NUT,gluten:GLUTEN,redmeat:REDMEAT,poultry:POULTRY,shellfish:SHELL,peanuts:PEANUT,sesame:SESAME,soy:SOY,organ:ORGAN,legumes:LEGUME,fried:FRIED,meat:MEAT};
function setOf(m){var o={};Object.keys(m).forEach(function(k){o[k]={};m[k].split(/\s+/).forEach(function(id){o[k][id]=1;});});return o;}
var ALSOS=setOf(ALSO),NOTINS=setOf(NOTIN),HOLDS={},DBOF=null,DBID={};
/* The same, in Arabic, for a food of the person's own (4.76): its name was read in English letters
   only, so an omelette called عجة بالبيض was offered to someone who leaves out eggs. Written as
   plain() leaves a name: one alef, ه for ة, ي for ى. */
var ARAB={dairy:/لبن|حليب|جبن|زبادي|زبد|قشط|كريم|سمن|لبنه|رايب|موزاريلا|شيدر|فيتا|بشاميل|ايس كريم/,eggs:/بيض|عجه|اومليت|شكشوك|مايونيز|كيك|بان ?كيك/,
  gluten:/خبز|عيش|مكرون|معكرون|دقيق|طحين(?!ه|ي)|قمح|برغل|كسكس|بسكو|كيك|توست|فينو|فطير|بيتزا|فريك|شعير|سميد|بقسماط|كنافه|بسبوس|ساندو|سندوت/,
  nuts:/لوز(?!ي)|(^| )جوز(?! ?هند)|عين جمل|كاجو|فستق|بندق|مكسرات|بيكان/,peanuts:/سوداني/,sesame:/سمسم|طحين[هي]|حلاوه/,soy:/صويا|توفو/,
  fish:/سمك|اسماك|تون[هات]|سلمون|سردين|رنجه|فسيخ|ماكريل|بلطي|بوري|انشوج/,shellfish:/جمبري|روبيان|كابوريا|سبيط|كاليماري|محار|استاكوزا|قريدس/,
  redmeat:/لحم|لحوم|كفته|كباب|بقري|ضاني|غنم|برجر|بسطرم|سجق|حواوشي/,organ:/كبد|كلاوي|قلوب|كرش|ممبار|مخ( |$)/,poultry:/دجاج|فراخ|فرخه|ديك رومي|شيش طاووق|حمام|(^| )بط( |$)/,
  legumes:/(^| )فول|عدس|حمص|فاصول|لوبي|بسل[هة]|طعمي|فلافل|كشري|ترمس/,fried:/مقلي|طعمي|فلافل|بانيه|محمر/};
function plain(n){return String(n||"").replace(/[\u064b-\u0652\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي");}
/* A food of their own whose name is in Arabic says only so much: what else is in it is not known.
   It is not put forward to someone with a diet or something to leave out; they can still log it. */
function unsure(f,pref){
  if(!f||!/[\u0600-\u06ff]/.test(f.n||"")||!((pref.avoid||[]).some(function(x){return x.charAt(1)!==":";})||pref.diet&&pref.diet!=="any"))return false;
  if(DBOF!==FOODDB)holds(f);return !DBID[f.id];}
/* → {dairy:1, eggs:1, …} for one food. A food of the person's own (or scanned) is read by
   its name, the only thing known of it. */
function holds(f){
  if(DBOF!==FOODDB){DBOF=FOODDB;DBID={};(FOODDB||[]).forEach(function(x){DBID[x.id]=1;});}
  var own=!DBID[f.id],key=f.id+(own?"|"+f.n:"");
  if(HOLDS[key])return HOLDS[key];
  var o={},s=own?String(f.n||"").toLowerCase().replace(/[^a-z]+/g,"_"):f.id;
  Object.keys(BASE).forEach(function(k){
    if((BASE[k].test(s)||(ALSOS[k]&&ALSOS[k][f.id]))&&!(NOTINS[k]&&NOTINS[k][f.id]))o[k]=1;});
  if(own)Object.keys(ARAB).forEach(function(k){if(ARAB[k].test(plain(f.n)))o[k]=1;});
  if(f.cat==="Dairy")o.dairy=1;
  if(o.redmeat||o.poultry||o.organ)o.meat=1;
  if(o.shellfish)o.fish=1;
  if(f.id==="honey"||f.id==="feteer_honey")o.honey=1;
  return HOLDS[key]=o;}
/* Kinds of food the leave-out list has no word for, said to the coach ("I don't eat rice"): kept as "k:rice". */
/* Not while pregnant (NHS and ACOG): raw or cured fish and meat, liver, soft cheese that may not be pasteurised. */
var PREGNO=/sushi|fesikh|renga|nayy|california_roll|liver|kebda|^blue_cheese|^brie|gebna_2adima|istanbouli|^mesh$|^feta|clams|mussels|tiramisu|kunafa_nabulsieh/;
var FAMILY={mango:/^mango/,banana:/^banana/,apple:/^apple/,orange:/^orange/,dates:/^dates|tamr/,strawberry:/^strawberr/,pasta:/pasta|macarona|spaghetti|noodle|lasagne|carbonara|bolognese|negresco/,rice:/rice|^roz|_roz|kabsa|mandi|biryani|risotto|sayadeya/,potato:/potato|batates|fries|chips/,bread:/bread|baladi$|baladi_bran|pita|toast|fino|aish|bagel|baguette/,tuna:/tuna/,salmon:/salmon/,beans:/^ful|^fava|besara/,lentils:/lentil|mujadara|^adas/,cheese:/cheese|gebna|feta|halloumi|cottage|mozzarella|cheddar|rumi$|istanbouli|labneh|gouda|edam|parmesan|ricotta|brie|provolone/,yogurt:/yog|zabad|skyr|laban/,oats:/oat|porridge/,tomato:/tomato/,burger:/burger/};
/* Whether a food fits the person's diet and what they leave out. */
function allowed(f,pref){
  var diet=pref.diet||"any",no=pref.avoid||[];
  if(!f)return false;
  var h=holds(f);
  if((diet==="veg"||diet==="vegan"||diet==="pesc")&&h.meat)return false;
  if((diet==="veg"||diet==="vegan")&&h.fish)return false;
  if(diet==="vegan"&&(h.eggs||h.dairy||h.honey))return false;
  /* A kind of food, or one food alone ("x:" and its id: 4.84, "I hate broccoli"). */
  for(var i=0;i<no.length;i++)if(h[no[i]]||no[i]==="x:"+f.id||no[i].slice(0,2)==="k:"&&FAMILY[no[i].slice(2)]&&FAMILY[no[i].slice(2)].test(f.id)||no[i]==="p:"&&PREGNO.test(f.id))return false;
  if(pref.powder===false&&f.cat==="Supplements")return false;
  return true;}

/* ---- the plates ------------------------------------------------------------------
   r: P protein, C carb, F fat (solved); V and X are fixed amounts (vegetables, a
   piece of fruit). ids are tried in order, after a rotation, so the same plate is
   not the same food every time. min/max/step in grams.
   cu is the kitchen a plate comes from (owner, 10 Nov: "more food options and
   variety"): egy Egyptian home food, lev the Levant (Syria, Lebanon, Palestine,
   Jordan), gulf the Gulf, med the Mediterranean, intl international. The person's own
   kitchen is tried first, the rest after (pref.style; "mixed" takes them as they
   come). Every plate is made of foods in the database; a dish (kabsa, mujadara,
   koshari) stands in a slot by what its energy mostly is. */
function S(r,ids,min,max,step){return {r:r,ids:ids,min:min,max:max,step:step};}
function FX(r,ids,g){return {r:r,ids:ids,g:g};}
var BREAD=["baladi_bran","baladi","aish_shamsi","bread_wholegrain","potato","sweet_potato_baked"];
var RICE=["rice_egyptian","rice_basmati","brown_rice","rice_with_vermicelli"];
var SALAD=["salata_baladi","salad","cucumber","tomato"];
var OIL=["olive_oil"];
var PLATES={
  Breakfast:[
    {k:"ful_eggs",cu:"egy",egy:1,s:[S("P",["egg_boiled","egg_white_ck"],50,200,50),S("C",["ful","ful_tomato"],100,300,50),S("C",BREAD,45,135,45),FX("V",SALAD,100)]},
    {k:"eggs_cheese",cu:"egy",egy:1,s:[S("P",["egg_boiled","omelette","egg_scrambled"],50,200,50),S("P",["gebna_areesh","cottage_low","skyr","lupini"],0,200,25),S("C",BREAD,45,180,45),FX("V",["tomato","cucumber"],100)]},
    {k:"oats_yogurt",cu:"intl",s:[S("C",["oats","rice_cake","banana"],30,120,10),S("P",["greek_yog_0","skyr","greek_yog","soy_milk"],150,400,50),FX("X",["banana","blueberries","strawberry","apple"],100),S("F",["almonds","peanut_butter","walnuts","chia"],0,30,5)]},
    {k:"labneh_eggs",cu:"lev",s:[S("P",["egg_boiled","halloumi","omelette"],50,200,50),S("P",["labneh","gebna_areesh","greek_yog_0"],0,150,25),S("C",["pita","bread_wholegrain","baladi_bran"],60,180,60),FX("V",["tomato","cucumber"],100),S("F",["olive_oil","zaatar_oil"],0,20,5)]},
    {k:"shakshuka",cu:"lev",s:[S("P",["shakshuka"],200,450,50),S("P",["egg_white_ck","gebna_areesh","labneh"],0,200,25),S("C",["pita","baladi","bread_wholegrain"],60,180,60)]},
    {k:"eggs_dates",cu:"gulf",s:[S("P",["omelette","egg_boiled","egg_scrambled"],100,240,40),S("P",["laban_rayeb","ayran","greek_yog_0"],0,300,50),S("C",["pita","bread_wholegrain"],60,120,60),S("C",["dates"],0,40,8),FX("V",["tomato","cucumber"],100)]},
    {k:"feta_omelette",cu:"med",s:[S("P",["omelette","egg_scrambled"],100,240,40),S("P",["feta","cottage_low"],0,60,10),S("C",["bread_wholegrain","toast_wholemeal"],38,152,38),FX("V",["tomato","spinach_ck","cucumber"],100),S("F",["olive_oil","avocado"],0,30,5)]},
    {k:"cereal_milk",cu:"intl",s:[S("C",["muesli","bran_flakes","oats","granola"],30,120,10),S("P",["milk_skim","milk_semi","soy_milk"],200,400,50),S("P",["whey","greek_yog_0","skyr"],0,200,25),FX("X",["banana","blueberries","strawberry"],100)]},
    {k:"toast_eggs",cu:"intl",s:[S("P",["egg_scrambled","egg_fried","egg_boiled"],100,240,40),S("P",["turkey_breast","cottage_low","egg_white_ck"],0,150,25),S("C",["toast_wholemeal","bagel_plain","bread_wholegrain"],38,152,38),S("F",["avocado","peanut_butter"],0,60,5)]},
    {k:"tofu_toast",cu:"intl",s:[S("P",["tofu_firm","tempeh"],100,250,25),S("C",["bread_wholegrain","baladi_bran","oats","sweet_potato_baked","potato"],38,152,38),FX("V",["tomato","spinach_ck"],100),S("F",["avocado","olive_oil"],0,60,5)]}
  ],
  Main:[
    {k:"chicken_rice",cu:"egy",egy:1,s:[S("P",["chicken_breast_ck","charcoal_chicken","turkey_breast"],100,300,25),S("C",RICE,100,400,25),FX("V",["salata_baladi","mixed_veg","green_beans","broccoli_ck"],150),S("F",OIL,0,20,5)]},
    {k:"fish_rice",cu:"egy",egy:1,s:[S("P",["tilapia_ck","fish_grilled_generic","seabass","salmon_ck","shrimp_ck"],120,300,30),S("C",RICE,100,400,25),FX("V",["salata_baladi","salad"],150),S("F",["tahina","olive_oil"],0,30,5)]},
    {k:"molokhia",cu:"egy",egy:1,s:[S("P",["chicken_breast_ck","beef_lean_ck","rabbit"],100,250,25),FX("V",["molokhia_plain"],250),S("C",["rice_egyptian","baladi"],100,350,25),S("F",OIL,0,15,5)]},
    {k:"beef_potato",cu:"intl",s:[S("P",["beef_lean_ck","veal","beef_steak","mince_cooked"],100,250,25),S("C",["potato_baked","sweet_potato_baked","potato"],150,450,50),FX("V",["salad","salata_baladi","green_beans"],150),S("F",OIL,0,20,5)]},
    {k:"pasta",cu:"med",s:[S("P",["chicken_breast_ck","tuna_water","mince_cooked","turkey_breast"],100,250,25),S("C",["pasta_ck","pasta_wholemeal","quinoa_ck"],100,400,25),FX("V",["tomato_sauce"],100),S("F",["olive_oil","parmesan"],0,20,5)]},
    {k:"lentils",cu:"egy",egy:1,s:[S("P",["lentils","lentils_yellow","chickpea"],150,400,50),S("P",["salata_zabady","greek_yog_0","egg_boiled","tofu_firm"],0,200,50),S("C",["rice_egyptian","baladi_bran","bulgur"],0,250,25),FX("V",SALAD,150),S("F",OIL,0,15,5)]},
    {k:"eggs_light",cu:"egy",egy:1,s:[S("P",["eggah","omelette","egg_boiled"],100,240,40),S("P",["gebna_areesh","cottage_low","lupini"],0,200,25),S("C",BREAD,45,180,45),FX("V",["salata_baladi","cucumber"],150)]},
    {k:"koshari",cu:"egy",s:[S("C",["koshari"],200,500,50),S("P",["salata_zabady","greek_yog_0","egg_boiled","lentils"],100,300,50),FX("V",["salata_baladi"],150)]},
    {k:"kofta_rice",cu:"egy",s:[S("P",["kofta","kabab_halla","kamouneya","kebda_eskandarani"],100,250,25),S("C",["rice_egyptian","rice_with_vermicelli","baladi"],100,350,25),FX("V",["salata_baladi","salad"],150),S("F",["tahina"],0,20,5)]},
    {k:"mahshi",cu:"egy",s:[S("C",["mahshi_mix","mahshi_kousa","mahshi_wara2","mahshi_felfel"],200,450,50),S("P",["chicken_breast_ck","charcoal_chicken","kofta","lentils"],100,250,25),S("P",["salata_zabady","greek_yog_0"],0,150,50)]},
    {k:"stew",cu:"egy",s:[S("P",["chicken_breast_ck","beef_stew_meat","veal","lentils"],100,250,25),FX("V",["fasolia_stew","bazella","bamia_meat","batates_stew","sabanekh_stew"],250),S("C",["rice_egyptian","rice_with_vermicelli","baladi"],100,350,25)]},
    {k:"sayadeya",cu:"egy",s:[S("C",["fish_sayadeya"],200,450,50),S("P",["fish_grilled_generic","tilapia_ck","shrimp_ck","mullet"],100,250,25),FX("V",["salata_baladi","salad"],150),S("F",["tahina"],0,20,5)]},
    {k:"falafel",cu:"egy",s:[S("C",["tameya"],60,200,20),S("P",["greek_yog_0","salata_zabady","egg_boiled","lupini"],100,300,50),S("C",["baladi_bran","pita"],0,120,60),FX("V",["salata_baladi","salad"],150)]},
    {k:"shish_tawook",cu:"lev",s:[S("P",["chicken_shish","grilled_platter","kebab"],100,300,25),S("C",["rice_basmati","bulgur","freekeh","pita"],100,350,25),FX("V",["tabbouleh","fattoush"],150),S("F",["hummus_dip","tahina","baba_ganoush"],0,80,10)]},
    {k:"shawarma_plate",cu:"lev",s:[S("P",["shawarma_ch","shawarma_beef"],100,300,25),S("C",["pita","rice_basmati"],60,240,60),FX("V",["fattoush","salad"],150),S("F",["tahina"],0,30,5)]},
    {k:"mujadara",cu:"lev",s:[S("C",["mujadara"],150,450,50),S("P",["greek_yog_0","labneh","salata_zabady","egg_boiled"],100,300,50),FX("V",["fattoush","salad","salata_baladi"],150)]},
    {k:"maqluba",cu:"lev",s:[S("C",["maqluba","freekeh"],150,400,50),S("P",["chicken_breast_ck","lamb_leg"],50,200,25),S("P",["salata_zabady","greek_yog_0","yogurt"],0,200,50),FX("V",["salad"],150)]},
    {k:"kabsa",cu:"gulf",s:[S("C",["kabsa","machboos","mandi"],200,500,50),S("P",["chicken_breast_ck","charcoal_chicken","lamb_leg","fish_grilled_generic"],50,200,25),FX("V",["salad","salata_baladi"],150),S("P",["salata_zabady","yogurt","laban_rayeb"],0,150,50)]},
    {k:"saloona",cu:"gulf",s:[S("P",["chicken_breast_ck","fish_grilled_generic","beef_stew_meat"],100,250,25),FX("V",["saloona"],250),S("C",["rice_basmati","rice_egyptian"],100,350,25)]},
    {k:"harees",cu:"gulf",s:[S("P",["harees"],250,500,50),S("P",["chicken_breast_ck"],0,150,25),FX("V",["salad","cucumber"],100)]},
    {k:"fish_potato",cu:"med",s:[S("P",["salmon_ck","seabass","cod_ck","sardine"],100,250,25),S("C",["potato_baked","couscous","quinoa_ck","bulgur"],100,400,25),FX("V",["salad","mixed_veg","broccoli_ck"],150),S("F",["olive_oil"],0,20,5)]},
    {k:"chicken_couscous",cu:"med",s:[S("P",["chicken_breast_ck","chicken_thigh_ck","turkey_breast"],100,300,25),S("C",["couscous","bulgur","freekeh"],100,400,25),FX("V",["mixed_veg","salad"],150),S("F",["olive_oil","feta"],0,30,5)]},
    {k:"greek_bowl",cu:"med",s:[S("P",["chickpea","tuna_water","chicken_breast_ck"],100,300,25),S("C",["bread_wholegrain","pita","quinoa_ck"],0,200,25),FX("V",["salad","tomato","cucumber"],200),S("F",["feta","olive_oil"],10,60,10)]},
    {k:"burrito_bowl",cu:"intl",s:[S("P",["chicken_breast_ck","mince_cooked","turkey_breast"],100,300,25),S("C",["brown_rice","rice_basmati"],100,350,25),S("C",["black_beans","kidney_beans"],0,150,25),FX("V",["salad","mixed_veg"],150),S("F",["avocado","cheddar"],0,80,10)]},
    {k:"wrap",cu:"intl",s:[S("P",["turkey_breast","chicken_breast_ck","tuna_water"],100,250,25),S("C",["tortilla"],60,180,60),FX("V",["salad","tomato"],100),S("F",["avocado","cream_cheese","olive_oil"],0,50,5)]},
    {k:"tofu_bowl",cu:"intl",s:[S("P",["tofu_firm","tempeh","edamame"],100,300,25),S("C",["rice_basmati","quinoa_ck","brown_rice"],100,350,25),FX("V",["broccoli_ck","mixed_veg"],150),S("F",["olive_oil","sesame"],0,20,5)]}
  ],
  Snack:[
    {k:"yogurt_fruit",cu:"med",s:[S("P",["greek_yog_0","skyr","cottage_low","greek_yog"],150,350,50),S("C",["banana","guava","apple","orange","mango","blueberries"],0,250,50)]},
    {k:"lupini",cu:"egy",egy:1,s:[S("P",["lupini"],100,250,25),S("C",["orange","apple","guava"],0,250,50)]},
    {k:"shake",cu:"intl",s:[S("P",["whey","whey_isolate"],20,50,5),S("C",["banana","oats","dates"],0,150,10),S("P",["milk_skim","soy_milk"],0,300,50)]},
    {k:"hummus_veg",cu:"lev",s:[S("P",["greek_yog_0","labneh","halloumi"],0,200,25),S("C",["hummus_dip","baba_ganoush"],50,200,25),FX("V",["cucumber","tomato"],100),S("C",["pita"],0,60,30)]},
    {k:"dates_laban",cu:"gulf",s:[S("C",["dates"],16,96,8),S("P",["laban_rayeb","ayran","greek_yog_0","yog_drink"],150,400,50),S("F",["almonds","pistachios"],0,30,5)]},
    {k:"hummus_sham",cu:"egy",s:[S("C",["hummus_sham"],100,300,50),S("P",["lupini","greek_yog_0"],0,200,25)]},
    {k:"cottage_crackers",cu:"intl",s:[S("P",["cottage_low","skyr","turkey_breast"],100,300,25),S("C",["rice_cake","crackers","apple"],20,90,10)]},
    {k:"nuts_fruit",cu:"intl",s:[S("F",["almonds","peanuts","walnuts","pistachios","pumpkin_seeds"],10,40,5),S("C",["banana","apple","dates"],0,200,50),S("P",["skyr","greek_yog_0","edamame"],0,200,50)]}
  ]
};

/* The plates in the order they are tried: the person's kitchen first, each list turned
   by the meal's place in the day and the variant, so two lunches are not the same dish
   and "another version" moves on. "egy" is the default kitchen. */
var KITCHENS=["egy","lev","gulf","med","intl"];
function kitchen(p){return p.cu||(p.egy?"egy":"intl");}
function turn(a,n){return a.length?a.slice(n%a.length).concat(a.slice(0,n%a.length)):a;}
/* style: one kitchen, or several joined by commas (owner, 19 Dec: "food style should allow
   to choose multiple options"): theirs first, together, the rest after. "mixed", or
   nothing known, as before. */
function stylesOf(style){
  var l=String(style||"").split(",").filter(function(x){return KITCHENS.indexOf(x)>=0;});
  return String(style||"").split(",").indexOf("mixed")>=0?[]:l.length?l:["egy"];}
/* A kitchen tapped: "mixed" is all of them on its own; another is added or taken off,
   and the last one stays. */
function styleToggle(cur,k){
  if(k==="mixed")return "mixed";
  if(KITCHENS.indexOf(k)<0)return cur;
  var l=String(cur||"").split(",").filter(function(x){return KITCHENS.indexOf(x)>=0;}),i=l.indexOf(k);
  if(i>=0){if(l.length>1)l.splice(i,1);}else l.push(k);
  return l.length?l.join(","):k;}
function ordered(list,style,n){
  var st=stylesOf(style);
  if(!st.length)return turn(list,n);
  var mine=list.filter(function(p){return st.indexOf(kitchen(p))>=0;}),rest=list.filter(function(p){return st.indexOf(kitchen(p))<0;});
  return turn(mine,n).concat(turn(rest,n));}
/* Every food a plate can serve, for the assessment's "foods you like": a pick always
   has a place. [{id, role}] in first-seen order, role P, C, F or V. */
function plateFoods(){
  var seen={},out=[];
  Object.keys(PLATES).forEach(function(k){PLATES[k].forEach(function(p){p.s.forEach(function(sl){sl.ids.forEach(function(id){
    if(seen[id])return;seen[id]=1;out.push({id:id,role:sl.r==="X"?"V":sl.r,cu:kitchen(p)});});});});});
  return out;}

/* ---- any food they like (owner, 26 Dec: "make sure all the foods are included in the
   assessment … I was searching for the milk and I couldn't find the full fat one") -------
   The assessment offered the 149 foods the plates above hold, of 853. Now it offers them all,
   and a pick still always has a place: a food no plate holds gets one built around it, at the
   meal it belongs to and with what is eaten beside it. Left out of the question: supplements
   (asked on their own) and what is only cooked with. */
var COOKING=/^(salt|yeast|cornstarch|breadcrumbs|vinegar|flour_white|flour_whole|cocoa_powder|chewing_gum|electrolytes)$/;
function likeable(f){return !!f&&f.cat!=="Supplements"&&!COOKING.test(f.id);}
/* Held by a plate for sure: in a slot that is always filled (an optional one can come out at 0) at
   a meal this day has (nuts are on the snack plates, and three meals have no snack). */
var PLATED=null;
function isPlated(id,shape){
  if(!PLATED){PLATED={};Object.keys(PLATES).forEach(function(k){PLATES[k].forEach(function(p){p.s.forEach(function(sl){if(sl.g!=null||sl.min>0)sl.ids.forEach(function(x){(PLATED[x]=PLATED[x]||{})[k]=1;});});});});}
  return !!PLATED[id]&&shape.some(function(x){return PLATED[id][x[0]];});}
var MAIN=/^(egg_fried_rice|egg_drop_soup|egg_roll_chicken|cream_soup|butternut|butter_chicken|butter_ghee_mix|sesame_oil|lamb_tagine_prunes|fish_and_chips|sour_cream|raita|paneer|california_roll)$/;
var SWEET=/pudding|roz_bel|mahalabia|muhallabia|belila|basbousa|konafa|kunafa|qatayef|baklava|omali|om_ali|couscous_sweet|feteer_sweet|feteer_honey|zalabya|luqaimat|balah_el|meshabek|ghorayeba|kahk|petit|halawa|molasses|assida|khabeesa|osmalieh|barazek|maamoul|kleicha|halawet|mille|petit|cake|brownie|muffin|biscuit|wafer|croissant_choc|croissant_pack|custard|jelly|gulab|chebakia|semsemeya|hommoseya|foleya|dates|pretzels|popcorn|chips|crisps|_bar$|honey|jam|sugar|syrup|nutella/;
var MORNING=/^(egg$|duck_egg|quail_eggs|rumi$|cornflakes|oats|porridge|corn_flakes|muesli|granola|bran_flakes|waffle|french_toast|pancake|english_muffin|croissant|brioche|bagel|simit|msemen|baghrir|chebab|regag|balaleet|shakshuka|menemen|eggah|eggs_|egg_|omelette|ful|bint_sahn|labneh|cream_cheese|halloumi|feta|cheddar|kiri|istanbouli|gebna|cottage|ricotta|mozzarella|light_mozzarella|edam|gouda|swiss|provolone|brie|blue_cheese|goat_cheese|parmesan|butter|cream|sahlab)/;
/* Where it is eaten: "Drink", "Snack", "Breakfast" or "Main". */
function eatenAs(f){
  if(MAIN.test(f.id))return "Main";
  if(f.cat==="Beverages"||/milk$|^milk|laban_rayeb|ayran|kefir|yog_drink|juice|lassi|_tea$|sobia|tamr_|erk_soos|sahlab|cinnamon_drink|fenugreek|kharroub/.test(f.id)&&!/coconut_milk|condensed|evaporated|powder|chocolate_milk/.test(f.id))return "Drink";
  if(f.cat==="Fruits"||f.cat==="Sweets"||SWEET.test(f.id))return "Snack";
  if(MORNING.test(f.id))return "Breakfast";
  if(f.cat==="Dairy"||f.cat==="Fats"&&NUT.test(f.id)||/seeds|peanut|sesame|flax|chia|nuts|pecans|macadamia|trail_mix|^coconut$|soy_yogurt/.test(f.id))return "Snack";
  return "Main";}
var LEAN=["chicken_breast_ck","tilapia_ck","egg_white_ck","tuna_water","tofu_firm","lentils","chickpea"],CALM=["greek_yog_0","skyr","laban_rayeb","soy_yogurt","soy_milk","egg_boiled","lupini"];
function plateFor(f){
  var w=eatenAs(f),sv=(f.s||[]).filter(function(u){return u[1]>0;})[0],g=sv?sv[1]:100,r=roleOf(f)||(f.kcal>=60?"C":null);
  /* Its usual serving, from half of one to two (a sweet or a drink: one). */
  var st=stepOf(f,g,r||"C");
  /* A big plate (half a chicken with its rice) can come as half a plate. */
  if(f.kcal*st/(f.per||100)>300)st=Math.max(5,roundTo(st/4,5));
  var once=w==="Drink"||f.cat==="Sweets"||SWEET.test(f.id)||f.cat==="Condiments",
    lo=Math.max(st,roundTo(g/2,st)),me=!r||once?FX("X",[f.id],Math.round(g)):S(r,[f.id],lo,Math.max(lo,roundTo(g*2,st)),st),s;
  if(w==="Drink"||w==="Snack")s=[me].concat(roleOf(f)==="P"?[]:[S("P",CALM,0,300,50)],r==="C"&&!once||f.cat==="Fruits"?[]:[S("C",["banana","oats","apple","rice_cake"],0,150,10)],r==="F"?[]:[S("F",["almonds","walnuts","pumpkin_seeds"],0,30,5)]);
  else if(w==="Breakfast")s=[me].concat(r==="P"?[]:[S("P",["egg_boiled","egg_white_ck","greek_yog_0","tofu_firm","lupini"],0,250,50)],r==="C"?[]:[S("C",BREAD.concat(["oats"]),0,180,15)],[FX("V",["cucumber","tomato"],100)],r==="F"?[]:[S("F",["olive_oil","avocado"],0,40,5)]);
  else{
    if(!r&&!once)me=FX("V",[f.id],g<40?Math.round(g):Math.max(80,Math.round(g)));
    s=[me].concat(r==="P"?[]:[S("P",LEAN,0,300,20)],r==="C"&&!once?[]:[S("C",RICE.concat(["potato_baked","quinoa_ck"]),0,300,25)],f.cat==="Vegetables"&&!r?[]:[FX("V",SALAD,100)],r==="F"?[]:[S("F",["olive_oil","tahina","avocado"],0,30,5)]);}
  return {k:"like:"+f.id,cu:"any",at:w,like:f.id,s:s};}

/* When nothing above fits (a vegan who also avoids gluten, say), a plain plate
   from whatever is left: a protein, a carb, vegetables. */
var ANYP=["chicken_breast_ck","tilapia_ck","egg_boiled","greek_yog_0","tofu_firm","tempeh","lentils","chickpea","edamame","lupini","beef_lean_ck"];
var ANYC=["rice_egyptian","rice_basmati","potato_baked","sweet_potato_baked","quinoa_ck","banana","apple","oats","baladi_bran"];
var FALLBACK={k:"plain",s:[S("P",ANYP,80,300,20),S("C",ANYC,0,350,25),FX("V",["salad","cucumber","tomato","mixed_veg"],150),S("F",["olive_oil","avocado"],0,20,5)]};

/* How a day of n meals is shared out, and which kind each meal is. */
var SHAPE={
  2:[["Breakfast",0.45],["Main",0.55]],
  3:[["Breakfast",0.30],["Main",0.40],["Main",0.30]],
  4:[["Breakfast",0.25],["Main",0.35],["Snack",0.15],["Main",0.25]],
  5:[["Breakfast",0.22],["Snack",0.10],["Main",0.30],["Snack",0.13],["Main",0.25]],
  6:[["Breakfast",0.20],["Snack",0.10],["Main",0.25],["Snack",0.10],["Main",0.25],["Snack",0.10]]
};
/* Names for the four named meals; a fifth and sixth are numbered. */
var NAMES={2:["Breakfast","Dinner"],3:["Breakfast","Lunch","Dinner"],4:["Breakfast","Lunch","Snack","Dinner"]};

var BYID=null,MINE={};
function food(id){
  if(!BYID){BYID={};(FOODDB||[]).forEach(function(f){BYID[f.id]=f;});}
  return BYID[id]||MINE[id]||null;}

function roundTo(g,step){return Math.round(g/step)*step;}
/* The food a slot uses: the first one that fits, after a rotation by seed. */
function pick(slot,pref,seed,taken){
  var ok=slot.ids.map(food).filter(function(f){return f&&allowed(f,pref)&&!(taken&&taken[f.id]);});
  /* A food said to be liked comes once a day (26 Dec: "eggs" put twelve in one); one the log
     shows they eat again and again may come again. */
  var log=(pref.habits&&pref.habits.eaten)||{},rest=ok.filter(function(f){return !(pref.done&&pref.done[f.id]&&!(log[f.id]>0)&&(pref.mine_eaten||{})[f.id]>0);});
  if(rest.length)ok=rest;
  /* What they eat, when the slot has it: the most logged first, "another version"
     moving on to the next of theirs. */
  var eaten=pref.mine_eaten||(pref.habits&&pref.habits.eaten)||{};
  var theirs=ok.filter(function(f){return eaten[f.id]>0;}).sort(function(a,b){return eaten[b.id]-eaten[a.id];});
  /* One not on the day's plates yet before one that is (3.88). */
  var fresh=theirs.filter(function(f){return !(pref.done&&pref.done[f.id]);});
  if(fresh.length)return fresh[seed%fresh.length];
  if(theirs.length)return theirs[seed%theirs.length];
  return ok.length?ok[seed%ok.length]:null;}

/* ---- the person's usual meals, as plates ---------------------------------------
   Each food takes the part its energy says it plays: protein when a third or more of
   its energy is protein, fat when three fifths is fat, carbohydrate when half is;
   anything else (vegetables, a sauce, tea with milk) stays at what they usually have.
   An amount moves between half and twice the usual, in a serving they count by (two
   eggs, not 113 g) or in grams. A meal with nothing that can move is not used: it
   could not be fitted to anything. */
var USUAL_FIT=0.2;
function roleOf(f){
  var k=+f.kcal||0;if(!k)return null;
  if(f.p*4/k>=0.3)return "P";
  if(f.f*9/k>=0.6)return "F";
  if(f.c*4/k>=0.5)return "C";
  return null;}
function stepOf(f,g,r){
  var c=(f.s||[]).filter(function(u){return u[1]>0&&!/^\d/.test(u[0]);})[0];
  if(c&&g>=c[1]&&Math.abs(g/c[1]-Math.round(g/c[1]))<0.04)return c[1];
  return r==="F"||g<60?5:g<150?10:25;}
function usualPlate(u,pref){
  var s=[],moves=0;
  for(var i=0;i<u.fids.length;i++){
    var f=food(u.fids[i]);
    if(!f||!allowed(f,pref))return null;
    var g=u.grams[f.id],r=roleOf(f);
    if(!r){s.push(FX("V",[f.id],g));continue;}
    var st=stepOf(f,g,r);
    s.push(S(r,[f.id],Math.max(st,roundTo(g/2,st)),Math.max(st,roundTo(g*2,st)),st));moves++;}
  return moves?{k:"usual:"+u.fids.join(","),s:s,usual:u}:null;}

/* Solve one plate for one meal's macros. Returns items, or null if a slot the
   plate cannot do without has nothing that fits. */
function solve(plate,target,pref,seed){
  var it=[],taken={};
  for(var i=0;i<plate.s.length;i++){
    /* Never the same food twice in one meal. */
    var sl=plate.s[i],f=pick(sl,pref,seed,taken);
    if(!f&&i&&sl.ids.some(function(id){return taken[id];}))continue;
    if(f)taken[f.id]=1;
    if(!f){if(sl.g!=null||sl.min>0)return null;continue;}
    it.push({sl:sl,f:f,g:sl.g!=null?sl.g:sl.min});}
  var KEY={P:"p",C:"c",F:"f"};
  for(var round=0;round<6;round++){
    ["P","C","F"].forEach(function(r){
      var adj=it.filter(function(x){return x.sl.r===r&&x.sl.g==null;});
      if(!adj.length)return;
      var k=KEY[r],others=0;
      it.forEach(function(x){if(adj.indexOf(x)<0)others+=x.f[k]*x.g/(x.f.per||100);});
      var need=Math.max(0,target[k]-others);
      /* Shared out by how much of it each food carries, the first food first. */
      adj.forEach(function(x,j){
        var share=adj.length===1?1:j===0?0.65:0.35/(adj.length-1);
        var dens=x.f[k]/(x.f.per||100);
        var g=dens>0.01?need*share/dens:x.sl.min;
        x.g=Math.max(x.sl.min,Math.min(x.sl.max,roundTo(g,x.sl.step)));});});}
  return it.filter(function(x){return x.g>0;});}

/* "2 × egg" where the amount is a whole number of a counted serving, else grams. */
function labelOf(f,g){
  var c=(f.s||[]).filter(function(u){return u[1]>0&&!/^\d/.test(u[0]);});
  for(var i=0;i<c.length;i++){var k=g/c[i][1];
    if(Math.abs(k-Math.round(k))<0.04&&Math.round(k)>=1)return Math.round(k)+" × "+c[i][0];
    /* A loaf and a half reads better than three half loaves. */
    if(i===0&&k>1&&Math.abs(k*2-Math.round(k*2))<0.04)return Math.floor(k)+"½ × "+c[i][0];}
  return g+" g";}
function itemOf(x){
  var n=nutritionFor(x.f,x.g);
  return {fid:x.f.id,n:x.f.n,label:labelOf(x.f,x.g),grams:x.g,src:"plan",
          kcal:n.kcal,p:n.p,c:n.c,f:n.f,fib:n.fib};}

/* targets: {kcal,p,c,f}. pref: {meals, diet, avoid[], powder, style, variant}.
   Returns meals in the shape the plan review reads: {named|n, items, todo}. */
function buildMealPlan(targets,pref){
  pref=pref||{};
  var n=Math.max(2,Math.min(6,+pref.meals||4)),shape=SHAPE[n],names=NAMES[n],v=+pref.variant||0;
  var used={},out=[],H=pref.habits||null;
  /* The foods they said they like (the assessment) count as eaten on a couple of days:
     ahead of the app's own choice, behind what the log shows they eat most. */
  var me=Object.assign({},(H&&H.eaten)||{});(pref.likes||[]).forEach(function(id){me[id]=(me[id]||0)+2;});
  /* A day of a week (buildMealWeek): what the days before it had comes after what they did not. */
  var had=pref.had||null,W=had?function(id){return 1/(1+2*(had.f[id]||0));}:null;
  if(W)Object.keys(me).forEach(function(id){me[id]*=W(id);});
  pref=Object.assign({},pref,{mine_eaten:me});
  MINE={};(pref.mine||[]).forEach(function(f){if(f&&f.id&&!unsure(f,pref))MINE[f.id]=f;});
  /* What is on the day already, and the foods they said they like that are not: a plate
     that serves one is tried before the rest (3.88: a food liked was served only when the
     plate that came up happened to have it, one in five). */
  var likes={},usedUsual={};(pref.likes||[]).forEach(function(id){likes[id]=1;});pref.done={};
  /* Protein powder in the house is used: a shake for one of the day's snacks (3.88: the
     answer only ever took it out). */
  if(pref.powder&&shape.some(function(x){return x[0]==="Snack";}))likes.whey=1;
  /* A slot that is always filled counts whole; an optional one can come out empty. */
  var brings=function(pl){var c=0;pl.s.forEach(function(sl){var b=0;sl.ids.forEach(function(id){if(likes[id]&&!(id==="whey"&&pl.k!=="shake")&&!pref.done[id]&&allowed(food(id),pref))b=Math.max(b,W?W(id):1);});c+=b*(sl.g!=null||sl.min>0?1:0.4);});return c-(had?.7*(had.k[pl.k]||0):0);};
  /* The liked foods no plate holds, each with its own plate, tried first where they belong; a
     day with no snack has them at breakfast. Another version starts further down the list. */
  var extra=turn((pref.likes||[]).filter(function(id){return !isPlated(id,shape);}).map(food).filter(function(f){return likeable(f)&&allowed(f,pref);}).map(plateFor),v),
    hasSnack=shape.some(function(x){return x[0]==="Snack";});
  var forMeal=function(kind){return extra.filter(function(p){return p.at===kind||(p.at==="Drink"||p.at==="Snack")&&(kind==="Snack"||kind==="Breakfast"&&(p.at==="Drink"||!hasSnack));});};
  shape.forEach(function(sh,i){
    var kind=sh[0],share=sh[1];
    /* Protein is spread more evenly than energy: half by the meal's share, half equally. */
    var tg={kcal:targets.kcal*share,p:targets.p*(share+1/n)/2,c:targets.c*share,f:targets.f*share};
    var plates=forMeal(kind).concat(ordered(PLATES[kind],pref.style,v+i));
    if(had||Object.keys(likes).length)plates=plates.map(function(pl,ix){return {pl:pl,ix:ix,b:used[pl.k]?-9:brings(pl)};}).sort(function(a,b){return b.b-a.b||a.ix-b.ix;}).map(function(x){return x.pl;});
    var meal=null,usual=null,key="";
    /* Their own meal for this kind first, the one usually eaten at this meal before
       another; each once a day. */
    var own=H&&H.usual&&H.usual[kind]?H.usual[kind].slice():[];
    if(names)own.sort(function(a,b){return (b.slot===names[i]?1:0)-(a.slot===names[i]?1:0);});
    for(var q=0;q<own.length&&!meal;q++){
      var up=usualPlate(own[q],pref);
      if(!up||usedUsual[up.k]||had&&(had.k[up.k]||0)>1)continue;
      var it=solve(up,tg,pref,0);
      if(!it||!it.length)continue;
      var e=0;it.forEach(function(x){e+=x.f.kcal*x.g/(x.f.per||100);});
      if(Math.abs(e-tg.kcal)<=tg.kcal*USUAL_FIT){usedUsual[up.k]=1;key=up.k;meal=it;usual=own[q];}}
    /* Then a meal they built themselves (pref.saved, from My foods), sized the same way
       and each once a day; Another version starts the list somewhere else. */
    var sv=pref.saved||[],saved=null;
    for(var q2=0;q2<sv.length&&!meal;q2++){
      var sm=sv[(q2+v+i)%sv.length],up2=usualPlate(sm,pref);
      if(!up2||usedUsual[up2.k]||had&&(had.k[up2.k]||0)>1)continue;
      var it2=solve(up2,tg,pref,0);
      if(!it2||!it2.length)continue;
      var e2=0;it2.forEach(function(x){e2+=x.f.kcal*x.g/(x.f.per||100);});
      if(Math.abs(e2-tg.kcal)<=tg.kcal*USUAL_FIT){usedUsual[up2.k]=1;key=up2.k;meal=it2;saved=sm;}}
    for(var k=0;k<plates.length&&!meal;k++){
      var pl=plates[k];
      if(used[pl.k]&&k<plates.length-1)continue;
      var items=solve(pl,tg,pref,v);
      if(items&&items.length){used[pl.k]=1;key=pl.k;meal=items;}}
    if(!meal)meal=solve(FALLBACK,tg,pref,v+i);
    /* Every protein on the list ruled out (a vegan without soy or beans): the plate without
       one, never an empty meal; the result says what the day is short of. */
    if(!meal||!meal.length)meal=solve({k:"plain",s:FALLBACK.s.slice(1)},tg,pref,v+i);
    (meal||[]).forEach(function(x){if(x.g>0)pref.done[x.f.id]=1;});
    out.push({named:names?names[i]:null,n:names?null:i+1,name:"",solved:meal||[],items:[],todo:[],key:key,usual:usual?usual.days:0,saved:saved?saved.name:""});});
  /* The day as a whole: rounding to servings drifts. Carbs in the meals take up the
     difference, a serving step at a time, within their bounds: the app's plates first,
     a meal of their own (usual or saved) only when nothing else can move, so it stays
     as they eat it. */
  var byOwn=out.slice().sort(function(a,b){return ((a.usual||a.saved)?1:0)-((b.usual||b.saved)?1:0);});
  /* Until the day is within 4% of the energy target (owner, 21 Dec: the plan must reach
     the targets; a big target was left a quarter short when this stopped after twelve
     steps of carbs). Protein first while the day is short of it, then carbs, then fat,
     one serving step a round, round-robin across the meals so no one meal swells. */
  var tot=function(k){var v=0;out.forEach(function(m){m.solved.forEach(function(x){v+=(k==="kcal"?x.f.kcal:x.f[k])*x.g/(x.f.per||100);});});return v;};
  function even(){
  for(var round=0;round<400;round++){
    var diff=targets.kcal-tot("kcal"),pLow=tot("p")<targets.p*0.95;
    if(Math.abs(diff)<targets.kcal*0.04&&!pLow)break;
    /* Energy met but protein short: a step more protein, and the next rounds take the
       energy back out of carbs and fat, so protein is traded for them. */
    if(pLow&&diff>-targets.kcal*0.04)diff=Math.max(diff,1);
    var pShort=diff>0&&pLow,pOver=diff<0&&tot("p")>targets.p*1.1;
    var order=diff>0?(pShort?["P","C","F"]:["C","F"]):(pOver?["P","F","C"]:["F","C"]),moved=false;
    for(var oi=0;oi<order.length&&!moved;oi++){
      var role=order[oi],cand=[];
      /* The app's plates first; a meal of their own (usual or saved) only when nothing
         else can move, so it stays as they eat it. */
      [false,true].forEach(function(own){if(cand.length)return;
        byOwn.forEach(function(m){if(!!(m.usual||m.saved)!==own)return;m.solved.forEach(function(x){
          if(x.sl.r!==role||x.sl.g!=null||!(x.f.kcal>0))return;
          var g=x.g+(diff>0?x.sl.step:-x.sl.step);
          if(g>=x.sl.min&&g<=x.sl.max)cand.push(x);});});});
      if(cand.length){var x=cand[round%cand.length];x.g+=diff>0?x.sl.step:-x.sl.step;moved=true;}}
    if(!moved)break;}}
  even();
  /* Too much energy and too little protein at once (a day of omelette, halloumi and full-fat
     drinks for a small target): the protein food that carries the most energy for its
     protein gives its place to a leaner one of the same plate, theirs last (3.88). */
  var lean=function(f){return f.kcal>0?f.p*4/f.kcal:0;};
  for(var lz=0;lz<6;lz++){
    var over=tot("kcal")>targets.kcal*1.04,less=tot("p")<targets.p*0.95;
    if(!less&&!(over&&tot("p")<targets.p*1.05))break;
    var worst=null;
    out.forEach(function(m){if(m.usual||m.saved)return;m.solved.forEach(function(x){
      if(x.sl.r!=="P"||x.sl.g!=null||!(x.g>0))return;
      var alt=x.sl.ids.map(food).filter(function(f){return f&&allowed(f,pref)&&lean(f)>lean(x.f)*1.25;}).sort(function(a,b){return lean(b)-lean(a);})[0];
      if(!alt)return;
      var k=lean(x.f)+(likes[x.f.id]?0.15:0);
      if(!worst||k<worst.k)worst={x:x,alt:alt,k:k};});});
    if(!worst)break;
    var wx=worst.x,pg=wx.f.p*wx.g/(wx.f.per||100);wx.f=worst.alt;
    wx.g=Math.max(wx.sl.min||wx.sl.step,Math.min(wx.sl.max,roundTo(pg/(wx.f.p/(wx.f.per||100)),wx.sl.step)));
    even();}
  /* Far more protein than asked for (4.84): a plate's least protein is a normal person's, and a day of
     them came to 115 g for a kidney patient held to 60. The protein foods come down, under their usual
     least where they must, the biggest first; starch and fat take the energy back. */
  var scant=targets.p*4/targets.kcal<.15;
  for(var hp=0;hp<600&&tot("p")>targets.p*1.08;hp++){
    var big=null;out.forEach(function(m){if(m.usual||m.saved)return;m.solved.forEach(function(x){
      /* Beans in the starch's place are protein food too. */
      if(x.sl.g!=null||!(x.g>0)||!(x.f.p>0)||x.sl.r!=="P"&&lean(x.f)<.18)return;
      var prot=x.f.p*x.g/(x.f.per||100),first=x.sl.r!=="P"?m.solved.filter(function(y){return y.sl.r==="C"&&y.g>0;}).length<2:m.solved.filter(function(y){return y.sl.r==="P"&&y.g>0;}).length<2,st=Math.min(x.sl.step,10),low=!first||x.sl.r==="P"&&scant&&m.solved.some(function(y){return y.sl.r==="C"&&y.g>0;})&&m.solved.length<4?0:Math.max(st,x.sl.min*(scant?.2:.3));
      if(x.g-st<low-.01&&!(low===0&&x.g>0))return;
      if(!big||prot>big.prot)big={x:x,prot:prot,st:st,low:low};});});
    if(!big)break;big.x.g=Math.max(big.low,big.x.g-big.st);}
  if(hp)for(var he=0;he<200&&targets.kcal-tot("kcal")>targets.kcal*0.04;he++){
    var room=null;out.forEach(function(m){if(m.usual||m.saved)return;m.solved.forEach(function(x){
      if(!/^[CF]$/.test(x.sl.r)||x.sl.g!=null||!(x.f.kcal>0)||x.g+x.sl.step>x.sl.max*1.5)return;
      if(lean(x.f)>=.18)return;var d=lean(x.f)*2+x.g/x.sl.max*.3;if(!room||d<room.d)room={x:x,d:d};});});
    if(!room)break;room.x.g+=room.x.sl.step;}
  var TOPUP={P:[["greek_yog_0",100,400,50],["skyr",100,400,50],["laban_rayeb",200,500,100],["lupini",50,150,25],["whey",25,50,25],["tofu_firm",50,200,25],["egg_boiled",50,100,50],["tuna_water",50,150,25],["lentils",100,250,50]],
    C:[["dates",24,96,8],["banana",100,240,20],["oats",40,100,10],["rice_basmati",50,250,25],["potato_baked",100,300,50]],F:[["peanut_butter",16,48,8],["almonds",15,45,5],["walnuts",15,45,5],["avocado",50,150,25],["pumpkin_seeds",15,45,5],["olive_oil",5,20,5]]};
  var hosts=byOwn.filter(function(m){return !m.usual&&!m.saved;});
  /* Protein for a day short of it: the leanest first, so it does not bring energy to spare. */
  var adds=function(role,dry){var list=TOPUP[role].slice();
    if(dry)list.sort(function(a,b){return (food(b[0])?lean(food(b[0])):0)-(food(a[0])?lean(food(a[0])):0);});
    for(var q=0;q<list.length;q++){var r=list[q],f=food(r[0]);
    if(f&&allowed(f,pref)&&f.kcal>0&&!(r[0]==="whey"&&!pref.powder)&&!out.some(function(m){return m.solved.some(function(x){return x.f===f&&x.g>0;});}))return {f:f,r:r};}
    return null;};
  /* Protein still short with the energy met (a vegetarian on a high target): a protein food
     the day does not have, sized to the gap; the carbs and fats give the energy back below. */
  for(var tp=0;tp<5&&hosts.length&&tot("p")<targets.p*0.95&&tot("kcal")<targets.kcal*1.12;tp++){
    var pa=adds("P",true);if(!pa)break;
    var need=(targets.p-tot("p"))/(pa.f.p/(pa.f.per||100)),gp=Math.max(pa.r[1],Math.min(pa.r[2],roundTo(need,pa.r[3])));
    hosts[tp%hosts.length].solved.push({sl:S("P",[pa.f.id],pa.r[1],pa.r[2],pa.r[3]),f:pa.f,g:gp});}
  /* Over with every portion at its smallest (a small target on several meals; 3.88: 1,467
     for a target of 1,200): the carbs and fats go under a plate's usual least, then the
     protein while the day has more than it needs. */
  for(var lr=0;lr<200;lr++){
    if(tot("kcal")-targets.kcal<targets.kcal*0.04)break;
    var least=null,spare=tot("p")-targets.p;
    ["C","F","P"].some(function(role){
      if(role==="P"&&spare<4)return false;
      byOwn.forEach(function(m){if(m.usual||m.saved)return;m.solved.forEach(function(x){
        if(x.sl.r!==role||x.sl.g!=null||!(x.f.kcal>0))return;
        var g=x.g-x.sl.step,low=role==="P"?x.sl.min*0.5:0;
        /* A meal keeps a food that fills it: its last carb stays at half its least. */
        if(role==="C"&&m.solved.filter(function(y){return y.sl.r==="C"&&y.g>0;}).length<2)low=x.sl.min*0.5;
        if(g<low||g<=0&&role!=="C"&&role!=="F")return;
        if(role==="P"&&x.f.p*x.sl.step/(x.f.per||100)>spare+2)return;
        if(!least||x.g*x.f.kcal/(x.f.per||100)>least.g*least.f.kcal/(least.f.per||100))least=x;});});
      return !!least;});
    if(!least)break;least.g=Math.max(0,least.g-least.sl.step);}
  /* Still short with every portion at its largest (a big body on few meals): a top-up the
     meals do not have yet, added to the plan's own meals in turn, protein first while the
     day lacks it, sized a serving step at a time. The person's diet and exclusions hold;
     a meal of their own is left as they eat it. */
  for(var t2=0;t2<12&&hosts.length;t2++){
    var gap=targets.kcal-tot("kcal");
    if(gap<targets.kcal*0.04)break;
    /* The kind the day lacks, else another that is allowed: with every protein ruled out,
       the energy still comes from carbs and fats. */
    var ad=null,role2="";(tot("p")<targets.p*0.97?["P","C","F"]:t2%2?["F","C"]:["C","F"]).some(function(r){role2=r;return !!(ad=adds(r));});
    if(!ad)break;
    var fd=ad.f,row=ad.r;
    var host=hosts[t2%hosts.length],x4={sl:S(role2,[fd.id],0,row[2],row[3]),f:fd,g:row[1]};
    host.solved.push(x4);
    while(targets.kcal-tot("kcal")>targets.kcal*0.04&&x4.g+row[3]<=row[2])x4.g+=row[3];}
  /* Protein where it is short, from where there is plenty: the book's meal is 20 to 40 g
     (nutrition-principles.js PROTEIN.perMeal), and one meal in six of a 5 or 6 meal day came
     out under 15 (26 Dec, 648 plans built). A serving step at a time, the day's total held. */
  var pOf=function(m){var v=0;m.solved.forEach(function(x){v+=x.f.p*x.g/(x.f.per||100);});return v;},
    aim=Math.min(20,targets.p/n*0.85),
    can=function(m,up){return m.solved.filter(function(x){var g=x.g+(up?1:-1)*x.sl.step;return x.sl.r==="P"&&x.sl.g==null&&x.f.p>0&&x.sl.step>0&&g<=x.sl.max&&g>=Math.max(x.sl.min,x.sl.step)&&(up||x.g>0);})
      .sort(function(a,b){return lean(b.f)-lean(a.f);})[0];};
  for(var pr=0;pr<24;pr++){
    var low=hosts.filter(function(m){return pOf(m)<aim&&can(m,true);}).sort(function(a,b){return pOf(a)-pOf(b);})[0];if(!low)break;
    var add=can(low,true),got=add.f.p*add.sl.step/(add.f.per||100);add.g+=add.sl.step;
    var rich=hosts.filter(function(m){return m!==low&&pOf(m)>aim*1.4&&can(m,false);}).sort(function(a,b){return pOf(b)-pOf(a);})[0],tk=rich&&can(rich,false);
    if(tk&&tk.f.p*tk.sl.step/(tk.f.per||100)<=got*1.6)tk.g-=tk.sl.step;}
  /* Fibre: a day well under the book's least (25 g women, 30 g men: CARBOHYDRATE.fibre) takes
     the plate's own other choice of starch that carries the most of it, for the same energy:
     brown bread for white, bulgur for rice. A food they like, and their own meals, stay. */
  var fibOf=function(f){return (+f.fib||0)/(f.kcal||1);},fibre=function(){var v=0;out.forEach(function(m){m.solved.forEach(function(x){v+=(+x.f.fib||0)*x.g/(x.f.per||100);});});return v;},
    floor=CARBOHYDRATE.fibre.targets[pref.sex==="m"?1:0].gPerDay.min;
  for(var fr=0;fr<6&&fibre()<floor*0.9;fr++){
    var sw=null;
    hosts.forEach(function(m){m.solved.forEach(function(x){
      if(x.sl.r!=="C"||x.sl.g!=null||!(x.g>0)||likes[x.f.id])return;
      x.sl.ids.map(food).forEach(function(f){if(!f||f===x.f||!allowed(f,pref)||fibOf(f)<fibOf(x.f)*1.5||out.some(function(o){return o===m&&o.solved.some(function(y){return y.f===f;});}))return;
        var k0=x.f.kcal*x.g/(x.f.per||100),g=Math.max(x.sl.step,Math.min(x.sl.max,roundTo(k0/(f.kcal/(f.per||100)),x.sl.step))),k1=f.kcal*g/(f.per||100);
        if(Math.abs(k1-k0)>Math.max(40,k0*0.2))return;
        var gain=k1*fibOf(f)-k0*fibOf(x.f);if(gain>1&&(!sw||gain>sw.gain))sw={x:x,f:f,g:g,gain:gain};});});});
    if(!sw)break;sw.x.f=sw.f;sw.x.g=sw.g;}
  /* Still short: more of the vegetables already on the plates, up to 200 g, which hardly moves the energy. */
  for(var vg=0;vg<8&&fibre()<floor*0.9;vg++){
    var veg=null;hosts.forEach(function(m){m.solved.forEach(function(x){if(x.sl.r==="V"&&x.g>0&&x.g<=150&&x.f.kcal<=60&&(!veg||x.g<veg.g))veg=x;});});
    if(!veg)break;veg.g+=50;}
  out.forEach(function(m){m.items=m.solved.filter(function(x){return x.g>0;}).map(itemOf);delete m.solved;});
  return out;}

/* Foods that could take a plan food's place (owner, 3 Nov: "easy to find alternatives
   for the food within the same range of nutrition facts, or preference"). it: a plan item
   {fid, kcal, p, c, f}. Every food the person's diet and exclusions allow (pref, as
   allowed() reads it; pref.mine: their own foods) is sized to the same calories — a
   counted serving when one comes out whole or half, else grams to the nearest 5 — and
   ranked by how close its protein, carbs and fat are, as shares of those calories, with
   the same kind of food first. Impractical amounts (under 10 g, over 500 g) are left out.
   Returns up to n of {food, grams, item}. Pure apart from the food database. */
function similarFoods(it,pref,n){
  pref=pref||{};n=n||6;
  var k0=+it.kcal||0;if(k0<=0)return [];
  var pool=(pref.mine||[]).concat(FOODDB||[]),f0=null;
  for(var q=0;q<pool.length;q++)if(pool[q].id===it.fid){f0=pool[q];break;}
  var share=function(p,c,f){var k=p*4+c*4+f*9||1;return [p*4/k,c*4/k,f*9/k];};
  var s0=share(+it.p||0,+it.c||0,+it.f||0),seen={},out=[];
  pool.forEach(function(f){
    if(!f||f.id===it.fid||!(f.kcal>0)||!allowed(f,pref)||unsure(f,pref))return;
    if(f.cat==="Supplements"&&!(f0&&f0.cat==="Supplements"))return;
    var per=f.per||100,g=k0/(f.kcal/per);
    var u=(f.s||[]).filter(function(x){return x[1]>0&&!/^\d/.test(x[0]);})[0];
    if(u){var hk=Math.round(g/u[1]*2)/2;if(hk>=0.5&&Math.abs(hk*u[1]-g)/g<0.2)g=hk*u[1];else g=Math.round(g/5)*5;}
    else g=Math.round(g/5)*5;
    if(g<10||g>500)return;
    var nn=nutritionFor(f,g),s1=share(nn.p,nn.c,nn.f);
    var d=Math.abs(s1[0]-s0[0])+Math.abs(s1[1]-s0[1])+Math.abs(s1[2]-s0[2])
      +(f0&&f.cat!==f0.cat?0.12:0)+Math.abs(nn.kcal-k0)/k0*0.5;
    out.push({food:f,grams:g,d:d});});
  out.sort(function(a,b){return a.d-b.d;});
  var res=[];
  for(var i=0;i<out.length&&res.length<n;i++){
    var key=String(out[i].food.n||"").toLowerCase().split(/[,(]/)[0].trim();
    if(seen[key])continue;seen[key]=1;
    res.push({food:out[i].food,grams:out[i].grams,item:itemOf({f:out[i].food,g:out[i].grams})});}
  return res;}

/* ---- instead of a planned food, today (4.78) -----------------------------------------------
   owner: "an alternative within the same nutrition facts that fit my plan ... almost the same calories,
   protein, fats, and all the macros". Three questions, in this order:
   1. What is eaten in its place? The plates above answer it: foods of the same slot stand in for each
      other at a table (bread for bread, areesh for cottage cheese). Then what the person likes, eats
      or has made, and last the plates' other foods of the same role.
   2. May they have it? Diet and what they leave out (allowed), nothing uncertain, nothing raw, a
      powder or a condiment, nothing already in the meal.
   3. Is it the same food to the plan? Sized to the same energy in a serving someone would eat, and
      kept only inside these bands: energy 40 kcal or 10%, protein 5 g or 15%, carbs 8 g or 20%,
      fat 4 g or 20%, and not much less fibre. The bands are ours, about what a kitchen scale misses.
   Where no one food fits, two that do it together. Where even that fails, the closest, marked near:
   what it is short of is said (views/food.js), never hidden.
   it: {fid,kcal,p,c,f,fib,grams}. o: {pref, liked:{id:1}, eaten:{id:1}, mine:[foods], not:{id:1}, n}.
   Returns [{items:[item…], near:bool, d:{kcal,p,c,f}}], the best first. */
var RAWISH=/raw|powder|dry\b|dried|flour|starch|uncooked/i,NEVERFOR=/^(Condiments|Supplements|Sweets)$/;
function peersOf(fid){
  var out={},hit=false;
  Object.keys(PLATES).forEach(function(k){PLATES[k].forEach(function(p){p.s.forEach(function(sl){
    if(sl.ids.indexOf(fid)<0)return;hit=true;
    sl.ids.forEach(function(id){if(id!==fid)out[id]=Math.max(out[id]||0,sl.max||sl.g||0);});});});});
  return hit?out:null;}
function sizedTo(f,k0,most){
  var per=f.per||100,g=k0/(f.kcal/per),u=(f.s||[]).filter(function(x){return x[1]>0&&!/^\d/.test(x[0]);})[0],hk;
  if(u){hk=g/u[1];hk=hk>2.75?Math.round(hk):Math.max(0.5,Math.round(hk*2)/2);}
  if(u&&Math.abs(hk*u[1]-g)<=g*.15&&/×/.test(labelOf(f,hk*u[1])))g=hk*u[1];
  else g=g<30?Math.round(g):Math.round(g/5)*5;
  return g>=5&&g<=(u?Math.max(most||0,u[1]*4):Math.max(most||0,150))&&g<=Math.max(most||0,mostOf(f))&&g<=500?g:0;}
/* The most of a food anybody sits down to, in grams (4.83, owner 28 Dec: "14 × tbsp" of parmesan in
   place of an egg). Counted by the spoon, three spoons; a hard cheese, nuts, oil by what they are. */
function mostOf(f){
  var k=(+f.kcal||0)/(f.per||100)*100,u=(f.s||[]).filter(function(x){return x[1]>0&&!/^\d/.test(x[0]);})[0];
  if(/_oil$|^oil|butter|ghee|mayo|tahina$/.test(f.id))return 20;
  if(/parmesan|cream_cheese|kiri|processed|blue_cheese|condensed|whipped|sour_cream|^cream$|eshta/.test(f.id))return 40;
  if(NUT.test(f.id)||/seeds|pecans|macadamia|trail_mix/.test(f.id))return 45;
  if(f.cat==="Dairy"&&k>=230)return 100;
  if(u&&/tbsp|tsp|spoon/i.test(u[0]))return u[1]*3;
  return f.cat==="Beverages"?500:k>=250||f.cat==="Dairy"&&!/yog|milk|kefir|laban/.test(f.id)?250:400;}
/* Nobody has one of these as the food itself; and what a salad is made of. */
var NOTALONE=/^(parsley|coriander|dill|mint|chili|spring_onion|onion|garlic|ginger|tomato_sauce|tomato_paste|molasses|honey|jam|dukkah|pizza_dough|phyllo|puff_pastry|condensed_milk|evaporated_milk|coconut_milk|margarine|vegetable_oil|butter_ghee_mix|cream|whipped_cream|watercress|zaatar.*)$/,
  FRESH=/^(salad|salata|tomato|cucumber|snake_cucumber|lettuce|rocket|peppers|carrot|radish|fattoush|tabbouleh|cabbage|celery|avocado)/;
/* The food itself, whatever was done to it: one egg dish is enough among three. */
function kindOf(f){return EGG.test(f.id)?"egg":f.cat==="Dairy"&&f.kcal>=240||/^gebna_(2adima|talaga)|istanbouli|^rumi|halloumi/.test(f.id)?"cheese":/^bread|baladi|pita|toast|aish|fino/.test(f.id)?"bread:"+f.id:String(f.n||"").toLowerCase().split(/[\s,(]/)[0];}
/* Good food few tables here have: never before the everyday ones unless it is liked or eaten. */
function rare(f){return /tofu|tempeh|skyr|duck|quail|octopus|squid|lobster|anchov|jerky|rabbit|goat|heart|gizzard|brain|tripe|mombar|kaware3|camel|paneer|edamame|mung|pinto|fesikh|lupini|sushi|injera|idli|kisra/.test(f.id);}
function band(k0,x){return {kcal:Math.max(40,k0*.1),p:Math.max(5,(+x.p||0)*.15),c:Math.max(8,(+x.c||0)*.2),f:Math.max(4,(+x.f||0)*.2)};}
function insteadOf(it,o){
  o=o||{};
  var pref=o.pref||{},n=o.n||3,k0=+it.kcal||0;if(!(k0>0))return [];
  var pool=(o.mine||[]).concat(FOODDB||[]),by={},f0;pool.forEach(function(f){if(!by[f.id])by[f.id]=f;});f0=by[it.fid];
  var peers=f0&&peersOf(it.fid),liked=o.liked||{},eaten=o.eaten||{},not=o.not||{},role0=f0&&roleOf(f0),at0=f0&&eatenAs(f0),veg=f0&&f0.cat==="Vegetables"&&f0.kcal<60,B=band(k0,it),near={},seen={};
  var ok=function(f){return f&&f.id!==it.fid&&!not[f.id]&&f.kcal>0&&allowed(f,pref)&&!unsure(f,pref)&&!COOKING.test(f.id)&&!RAWISH.test(f.n)&&!(NEVERFOR.test(f.cat||"")&&!(f0&&f0.cat===f.cat));};
  var ids={},put=function(id,w){if(ids[id]==null||ids[id]>w)ids[id]=w;};
  if(peers)Object.keys(peers).forEach(function(id){put(id,0);});
  (o.mine||[]).forEach(function(f){put(f.id,.4);});
  Object.keys(liked).concat(Object.keys(eaten)).forEach(function(id){put(id,.4);});
  plateFoods().forEach(function(x){put(x.id,.6);});
  var err=function(x){var e=function(k,b){return Math.abs((+x[k]||0)-(+it[k]||0))/b;};return {k:Math.abs(x.kcal-k0)/B.kcal,p:e("p",B.p),c:e("c",B.c),f:e("f",B.f)};};
  var fits=function(e,m){return e.k<=m&&e.p<=m&&e.c<=m&&e.f<=m;};
  var fibOk=function(x){var a=+it.fib||0,b=+x.fib||0;return a-b<=Math.max(3,a*.4);};
  var all=[];
  Object.keys(ids).forEach(function(id){
    var f=by[id];if(!ok(f))return;
    /* A vegetable's place is a vegetable's, at the same weight; nobody is fed 18 kcal of bread. */
    var isV=f.cat==="Vegetables"&&f.kcal<60;if(veg?!isV:isV&&k0>=50)return;
    /* Not a peer: the same part of a meal, eaten at the same time of day. */
    var far=ids[id]>0;if(far&&!veg&&(roleOf(f)!==role0||f0&&eatenAs(f)!==at0))return;
    var g=veg?Math.round((+it.grams||100)/5)*5:sizedTo(f,k0,peers&&peers[id]);if(!g)return;
    var x=itemOf({f:f,g:g}),e=err(x);
    if(veg?Math.abs(x.kcal-k0)>30:!fits(e,2))return;
    var good=veg||fits(e,1)&&fibOk(x);
    all.push({items:[x],near:!good,s:(veg?0:e.k+1.5*e.p+e.c+e.f)+ids[id]*2+(good?0:4)+(rare(f)&&!(liked[id]||eaten[id])&&(pref.diet||"any")==="any"?6:0)-(liked[id]?3:0)-(eaten[id]?2:0),w:kindOf(f)});});
  all.sort(function(a,b){return a.s-b.s;});
  var out=[],take=function(x){if(out.length>=n||seen[x.w])return;seen[x.w]=1;out.push(x);};
  all.filter(function(x){return !x.near;}).forEach(take);
  /* Two together: a protein food of its slot, and bread, rice, fruit, oil or nuts for the rest. */
  if(out.length<Math.min(3,n)&&f0&&!veg&&k0>=120&&(+it.p||0)>=8){
    var pairs=[],A=Object.keys(ids).filter(function(id){return ids[id]<=.6&&ok(by[id])&&roleOf(by[id])==="P"&&(eatenAs(by[id])===at0||ids[id]===0);}),
      C=["baladi_bran","rice_egyptian","potato","banana","bread_wholegrain","olive_oil","almonds"].filter(function(id){return ok(by[id])&&(at0!=="Breakfast"||!/rice|potato/.test(id));}),
      /* Said together at a table: fruit and nuts with yogurt, oil on a soft white cheese or beans, rice and
         potato with meat and fish, bread with all but yogurt. */
      goes=function(a,c){var yog=/yog|skyr|kefir|laban/.test(a),soft=/areesh|cottage|labneh|ricotta|gebna|^ful|lentil|chickpea|beans|lupini/.test(a);
        return /banana|almonds/.test(c)?yog:/oil/.test(c)?soft&&!yog:/rice|potato/.test(c)?!yog&&!DAIRYID.test(a):!yog;};
    A.forEach(function(a){C.forEach(function(c){if(!goes(a,c)||rare(by[a])&&!(liked[a]||eaten[a]))return;
      var fa=by[a],fb=by[c],pa=fa.p/(fa.per||100),ka=fa.kcal/(fa.per||100),pb=fb.p/(fb.per||100),kb=fb.kcal/(fb.per||100),det=pa*kb-pb*ka;if(!det)return;
      var ga=(it.p*kb-pb*k0)/det,gb=(pa*k0-ka*it.p)/det;if(ga<20||ga>250||gb<5||gb>200)return;
      ga=Math.round(ga/5)*5;gb=/oil/.test(c)?Math.min(15,Math.round(gb/5)*5||5):Math.round(gb/5)*5;
      if(ga>mostOf(fa)||gb>mostOf(fb))return;var x=itemOf({f:fa,g:ga}),y=itemOf({f:fb,g:gb}),z={kcal:x.kcal+y.kcal,p:x.p+y.p,c:x.c+y.c,f:x.f+y.f,fib:(+x.fib||0)+(+y.fib||0)},e=err(z);
      if(fits(e,1)&&fibOk(z))pairs.push({items:[x,y],near:false,s:e.k+1.5*e.p+e.c+e.f+(ids[a]*2)-(liked[a]?.4:0),w:kindOf(fa)});});});
    pairs.sort(function(a,b){return a.s-b.s;}).forEach(take);}
  /* The same kind again, before the ones that only come near. */
  all.filter(function(x){return !x.near&&out.indexOf(x)<0;}).forEach(function(x){if(out.length<n)out.push(x);});
  all.filter(function(x){return x.near;}).forEach(take);
  return out.map(function(x){var z={kcal:-k0,p:-(+it.p||0),c:-(+it.c||0),f:-(+it.f||0)};x.items.forEach(function(y){Object.keys(z).forEach(function(k){z[k]+=+y[k]||0;});});return {items:x.items,near:x.near,d:z};});}

/* ---- every food that could take its place, in three lists (4.83) -----------------------------
   owner, 28 Dec: "the alternative could be way more and more relevant and first based on preference then
   later in the last show others, the food library is already huge".
   yours: what they like, eat often or made, for the same part of the meal. close: the closest to it in
   energy, protein, carbs and fat, two foods together where one will not do. more: the rest of the library
   that is eaten at that time of day, in that part of the meal, at the same energy; what it is over or
   short by is said beside it. Same rules for all as above: allowed, nothing uncertain, a serving someone
   would eat, not already in the meal. o: insteadOf's, and home:true to put Egyptian food first.
   → {yours,close,more}, each [{items,near,d}], none in two lists. */
function insteadGroups(it,o){
  o=o||{};var k0=+it.kcal||0,out={yours:[],close:[],more:[]};if(!(k0>0))return out;
  var pref=o.pref||{},by={},pool=(o.mine||[]).concat(FOODDB||[]);pool.forEach(function(f){if(!by[f.id])by[f.id]=f;});
  var f0=by[it.fid],role0=f0&&roleOf(f0),at0=f0&&eatenAs(f0),veg=f0&&f0.cat==="Vegetables"&&f0.kcal<60,peers=f0&&peersOf(it.fid)||{},B=band(k0,it),
    liked=o.liked||{},eaten=o.eaten||{},not=o.not||{},made={},used={},main=!veg&&(+it.p||0)>=8,pure=(+it.f||0)*9/k0>=.85,
    sameTime=function(f){if(!f0)return roleOf(f)===role0;var a=eatenAs(f);return a===at0||(f.cat==="Dairy"||f0.cat==="Dairy")&&/Snack|Breakfast/.test(a)&&/Snack|Breakfast/.test(at0);},have=function(id){return liked[id]||eaten[id]||made[id];};
  (o.mine||[]).forEach(function(f){made[f.id]=1;});
  var e1=function(x){return Math.abs(x.d.kcal)/B.kcal+1.5*Math.abs(x.d.p)/B.p+Math.abs(x.d.c)/B.c+Math.abs(x.d.f)/B.f;};
  var mark=function(x){x.items.forEach(function(y){if(x.items.length===1)used[y.fid]=1;});return x;};
  var all=[];
  Object.keys(by).forEach(function(id){
    var f=by[id];if(id===it.fid||not[id]||!(f.kcal>0)||!allowed(f,pref)||unsure(f,pref)||COOKING.test(id)||RAWISH.test(f.n)||/_dry$|_raw$/.test(id)||NOTALONE.test(id)&&!have(id)&&peers[id]==null)return;
    if(NEVERFOR.test(f.cat||"")&&!(f0&&f0.cat===f.cat))return;
    var isV=f.cat==="Vegetables"&&f.kcal<60;if(veg?!isV:isV&&k0>=50)return;
    /* The same part of the meal at the same time of day; a table's own stand-in always is. */
    if(!veg&&peers[id]==null&&!(sameTime(f)&&(main?true:roleOf(f)===role0)))return;
    var g=veg?Math.round((+it.grams||100)/5)*5:sizedTo(f,k0,peers[id]);if(!g||g>Math.max(peers[id]||0,mostOf(f)))return;
    var x=itemOf({f:f,g:g});if(!veg&&Math.abs(x.kcal-k0)>B.kcal*1.5)return;
    /* What is there for its protein is not answered with a bowl of cereal; pure fat with fat; and a
       dish is not a spoonful of it. */
    if(main&&x.p<(+it.p||0)*.5||pure&&x.f*9/x.kcal<.75)return;
    var sv=(f.s||[]).filter(function(u){return u[1]>=100;})[0];if(!veg&&sv&&!/^\d/.test(sv[0])&&g<sv[1]*.5)return;
    var z={items:[x],d:{kcal:x.kcal-k0,p:x.p-(+it.p||0),c:x.c-(+it.c||0),f:x.f-(+it.f||0)}};
    z.e=veg?(FRESH.test(id)===FRESH.test(it.fid)?0:3):e1(z);z.near=!veg&&(Math.abs(z.d.p)>B.p||Math.abs(z.d.c)>B.c||Math.abs(z.d.f)>B.f);
    z.s=z.e+(peers[id]!=null?0:1)+(rare(f)?5:0)-(o.home&&f.cat==="Egyptian"?1.5:0);z.w=kindOf(f);all.push(z);});
  all.sort(function(a,b){return a.s-b.s;});
  var mineScore=function(x){var id=x.items[0].fid;return x.e-(liked[id]?3:0)-(eaten[id]?2:0)-(made[id]?1:0);};
  out.yours=all.filter(function(x){return have(x.items[0].fid);}).sort(function(a,b){return mineScore(a)-mineScore(b);}).slice(0,8).map(mark);
  /* The closest, no kind of food more than twice. */
  var kinds={},withs={};
  out.close=(veg?[]:insteadOf(it,Object.assign({},o,{n:8}))).filter(function(x){return !x.near&&!(x.items.length===1&&used[x.items[0].fid]);}).filter(function(x){var w=kindOf(by[x.items[0].fid]);if((kinds[w]||0)>=2||NOTALONE.test(x.items[0].fid)||x.items[1]&&withs[x.items[1].fid])return false;if(x.items[1])withs[x.items[1].fid]=1;kinds[w]=(kinds[w]||0)+1;return true;}).map(mark);
  all.forEach(function(x){if(out.close.length>=8||x.near||used[x.items[0].fid]||rare(by[x.items[0].fid])||(kinds[x.w]||0)>=2)return;kinds[x.w]=(kinds[x.w]||0)+1;out.close.push(mark(x));});
  /* The rest in turn: the next of a kind already shown waits behind other foods. */
  var n={};out.more=all.filter(function(x){return !used[x.items[0].fid];}).map(function(x){n[x.w]=(n[x.w]||0)+1;return {x:x,s:x.s+1.5*(n[x.w]-1)};}).sort(function(a,b){return a.s-b.s;}).slice(0,60).map(function(y){return y.x;});
  return out;}

/* Any food at all, in the amount that has another's energy: what the search offers in a planned food's
   place (owner, 28 Dec). Never more than a person has of it: then it is less, and its calories say so. */
function matching(f,it){
  var k0=+it.kcal||0,veg=f.cat==="Vegetables"&&f.kcal<60;if(!(k0>0)||!(f.kcal>0))return null;
  var g=sizedTo(f,k0,mostOf(f));
  if(!g)g=Math.max(5,Math.round(Math.min(veg?150:mostOf(f),k0/(f.kcal/(f.per||100)))/5)*5);
  return itemOf({f:f,g:g});}

/* ---- a whole meal, another way (4.84) --------------------------------------------------------
   owner, 28 Dec: "make sure the coach shows a lot of flexibility in the food planning, and if the user
   selected a lot of food preference the coach should take this into consideration".
   kind: Breakfast, Main or Snack. tg: what the meal is to come to {kcal,p,c,f}. pref: as buildMealPlan.
   o: {must:[ids] foods it has to have, now:[ids] what is planned there today, day:{id:1} what else the day
   has, n}. The plates with the most of what they like come first, each solved to the meal's own numbers;
   none is what is planned now, and no two are built on the same food.
   Returns [{items, liked, miss:{kcal,p}}], the best first; near ones only when nothing is close. */
function mealOptions(kind,tg,pref,o){
  o=o||{};pref=pref||{};var n=o.n||3,must=(o.must||[]).filter(function(id){return food(id)&&allowed(food(id),pref);}),now=o.now||[],day=o.day||{},likes={},me={};
  MINE={};(pref.mine||[]).forEach(function(f){if(f&&f.id&&!unsure(f,pref))MINE[f.id]=f;});
  (pref.likes||[]).forEach(function(id){likes[id]=1;me[id]=2;});must.forEach(function(id){me[id]=99;});
  var P=Object.assign({},pref,{mine_eaten:me,done:Object.assign({},day)});
  var plates=(PLATES[kind]||PLATES.Main).slice();
  if(must.length){
    /* A plate that already goes with it, then one built round it; several together, one round them all. */
    plates=plates.map(function(pl){var hit=0,used={};pl.s.forEach(function(sl){must.forEach(function(id){if(!used[id]&&!used["s"+pl.s.indexOf(sl)]&&sl.ids.indexOf(id)>=0){used[id]=used["s"+pl.s.indexOf(sl)]=1;hit++;}});});return {pl:pl,hit:hit};})
      .filter(function(x){return x.hit===must.length;}).map(function(x){return {k:x.pl.k,cu:x.pl.cu,s:x.pl.s.map(function(sl){var m=sl.ids.filter(function(id){return must.indexOf(id)>=0;});return m.length?Object.assign({},sl,{ids:m,min:sl.g!=null?sl.min:Math.max(sl.min||0,sl.step||0)}):sl;})};});
    var base=plateFor(food(must[0])),mine=must.map(function(id){return plateFor(food(id)).s[0];}),roles={};mine.forEach(function(sl){roles[sl.r]=1;});
    var dish=must.some(function(id){return /^(Egyptian|Middle Eastern|Fast Food)$/.test(food(id).cat)&&eatenAs(food(id))==="Main"&&food(id).kcal>=60&&roleOf(food(id))!=="P";});
    /* A cooked dish has yogurt, chicken or an egg beside it, not a can of tuna. */
    if(dish)base={s:base.s.map(function(sl){return sl.r==="P"&&sl.ids===LEAN?S("P",["salata_zabady","greek_yog_0","chicken_breast_ck","egg_boiled","lentils"],0,300,25):sl;})};
    var fill=base.s.slice(1).filter(function(sl){return !roles[sl.r]||sl.r==="V"&&!must.some(function(id){return food(id).cat==="Vegetables";});});
    plates.push({k:"with:"+must.join(),cu:"any",s:mine.concat(fill)});
    if(kind==="Main"&&!roles.P&&!dish)plates.push({k:"with2:"+must.join(),cu:"any",s:mine.concat([S("P",["chicken_breast_ck","beef_lean_ck","tilapia_ck","lentils"],50,300,25)],fill.filter(function(sl){return sl.r!=="P";}))});}
  else{
    var own=(pref.likes||[]).filter(function(id){var f=food(id);return f&&likeable(f)&&allowed(f,pref)&&!PLATES[kind].some(function(p){return p.s.some(function(sl){return sl.ids.indexOf(id)>=0;});});}).map(function(id){return plateFor(food(id));})
      .filter(function(p){return p.at===kind||kind==="Snack"&&p.at==="Drink"||kind==="Breakfast"&&p.at==="Snack"&&DAIRYID.test(p.like||"");});
    plates=own.concat(plates);}
  var home=stylesOf(pref.style),out=[],lead=function(items){return items.slice().sort(function(a,b){return b.kcal-a.kcal;})[0].fid;},was={};now.forEach(function(id){was[id]=1;});
  plates.forEach(function(pl,ix){for(var seed=0;seed<3;seed++){
    var got=solve(pl,tg,P,seed);if(!got||!got.length)continue;
    if(must.length&&!must.every(function(id){return got.some(function(x){return x.f.id===id;});}))continue;
    var k=got.reduce(function(a,x){return a+x.f.kcal*x.g/(x.f.per||100);},0);
    /* Energy the plate's own bounds left over or short: its starch, then its fat, a step at a time. */
    for(var r=0;r<60&&Math.abs(tg.kcal-k)>tg.kcal*.05;r++){
      var up=tg.kcal>k,mv=["C","F","P"].map(function(role){return got.filter(function(x){return x.sl.r===role&&x.sl.g==null&&(up?x.g+x.sl.step<=x.sl.max:x.g-x.sl.step>=Math.max(x.sl.min,x.sl.step));})[0];}).filter(Boolean)[0];
      if(!mv)break;mv.g+=(up?1:-1)*mv.sl.step;k+=(up?1:-1)*mv.sl.step*mv.f.kcal/(mv.f.per||100);}
    if(tg.maxP){var pt=function(){return got.reduce(function(a,x){return a+x.f.p*x.g/(x.f.per||100);},0);};
      for(var kp=0;kp<80&&pt()>tg.maxP;kp++){var pb=got.filter(function(x){return x.sl.g==null&&x.f.p*4/(x.f.kcal||1)>=.18&&x.g>15;}).sort(function(a,b){return b.f.p*b.g/(b.f.per||100)-a.f.p*a.g/(a.f.per||100);})[0];if(!pb)break;var dg=Math.min(10,pb.g-10);pb.g-=dg;
        var cf=got.filter(function(x){return x.sl.r==="C"&&x.sl.g==null&&x.f.p*4/(x.f.kcal||1)<.18&&x.g<x.sl.max*1.4;})[0];if(cf)cf.g+=roundTo(dg*pb.f.kcal/cf.f.kcal,5);}
      if(pt()>tg.maxP*1.1)continue;}
    var items=got.map(itemOf),sum=function(q){return items.reduce(function(a,x){return a+(+x[q]||0);},0);},p=sum("p"),e=Math.abs(sum("kcal")-tg.kcal)/tg.kcal,ps=Math.max(0,(tg.p-p)/Math.max(10,tg.p)),po=Math.max(0,(p-tg.p*1.35)/Math.max(10,tg.p));
    var lk=items.filter(function(x){return likes[x.fid];}).length,same=items.filter(function(x){return was[x.fid];}).length;
    if(!must.length&&(was[lead(items)]||same>=items.length-1))continue;
    out.push({items:items,liked:lk,miss:{kcal:Math.round(sum("kcal")-tg.kcal),p:Math.round(p-tg.p)},near:e>(tg.kcal>750?.22:.15)||ps>(must.length?.55:.35),
      s:e*8+ps*6+po*3-Math.min(3,lk)*2+(!lk&&!must.length&&(pref.likes||[]).length>3?3:0)+(/^with/.test(pl.k)?.8:0)+(home.length&&home.indexOf(kitchen(pl))<0&&pl.cu!=="any"?1:0)+ix*.02+same*.4,w:items.slice().sort(function(a,b){return b.p-a.p;})[0].fid});}});
  out.sort(function(a,b){return (a.near?1:0)-(b.near?1:0)||a.s-b.s;});
  var res=[],seen={};
  [false,true].forEach(function(again){out.forEach(function(x){
    var sig=x.items.filter(function(y){var f=food(y.fid);return !f||f.cat!=="Vegetables"&&!/^sala/.test(y.fid)&&roleOf(f)!=="F";}).map(function(y){return y.fid;}).sort().join();
    if(res.length>=n||seen[sig]||!again&&seen[x.w]||x.near&&res.length>=(must.length?1:0)||again&&!must.length)return;seen[sig]=seen[x.w]=1;res.push(x);});});
  return res.map(function(x){return {items:x.items,liked:x.liked,near:x.near,miss:x.miss};});}

/* What kind of meal a slot of the day is: by its name, else by its place in a day of that many. */
function slotKind(id,all){
  if(id==="Breakfast"||id==="Snack")return id;if(id==="Lunch"||id==="Dinner")return "Main";
  var i=all.map(function(x){return x.id;}).indexOf(id),sh=SHAPE[Math.max(2,Math.min(6,all.length))][Math.min(Math.max(i,0),5)];return sh?sh[0]:"Main";}


/* ---- a week of days (4.87) --------------------------------------------------------------
   Owner, 28 Dec: "it will be better to have different options for different days, that will show
   flexibility … specially if the user selected his preference". One day repeated had room for a quarter
   to a half of twenty foods liked. Seven days built one after the other, each a whole day for the same
   targets, by the same rules: what the days before had gives its place to what they did not, so the
   foods they like go round. A usual or saved meal comes twice in the week at most.
   how: "vary" every meal; "mix" one breakfast, the rest changing. days: the seven weekdays (1 Monday),
   the first of them the day it is built on: that one is the plan a single day would be. */
function buildMealWeek(targets,pref,how,days){
  var had={f:{},k:{}},out={},first=null;
  days.forEach(function(wd,i){
    var p=oneDay(targets,pref,i?had:null,i,how==="mix"?first:null);if(!i)first=p;
    hasHad(had,p);out[wd]=p;});
  return out;}
function hasHad(had,p){p.forEach(function(m){if(m.key)had.k[m.key]=(had.k[m.key]||0)+1;m.items.forEach(function(x){had.f[x.fid]=(had.f[x.fid]||0)+1;});});return had;}
/* One day of the week made again, another way; the other six stay. n: how many times it was asked for. */
function buildMealDay(targets,pref,how,week,wd,n){
  var had={f:{},k:{}},first=null;
  Object.keys(week).forEach(function(d){hasHad(had,week[d]);if(+d!==+wd&&!first)first=week[d];});
  return oneDay(targets,pref,had,n*3,how==="mix"?first:null);}
/* A day is made a few ways, and kept when it comes to its targets: energy within 5%, protein not short, nor
   over where the target is small (kidney disease). Among those that do, the one whose meals are the size they
   should be, with more of what they like that the week has not had. same: a day whose breakfast this one has. */
function oneDay(targets,pref,had,i,same){
  var best=null,likes={},small=targets.p*4/targets.kcal<.15,sum=function(l,k){return l.reduce(function(a,x){return a+(+x[k]||0);},0);};
  (pref.likes||[]).forEach(function(id){likes[id]=1;});
  for(var t=0;t<60&&!(best&&best.ok&&t>=7);t++){
    var p=buildMealPlan(targets,Object.assign({},pref,{variant:(+pref.variant||0)+i+t*7,had:had,likes:t<40?pref.likes:[]}));
    if(same&&t<50)p.forEach(function(m,j){if(slotKindOf(p.length,j)==="Breakfast"&&same[j]&&same[j].items.length)
      p[j]=Object.assign({},m,JSON.parse(JSON.stringify({items:same[j].items,key:same[j].key,usual:same[j].usual,saved:same[j].saved})));});
    if(small||same)settle(p,targets,small,same&&t<50);
    var all=[];p.forEach(function(m){all=all.concat(m.items);});
    var k=Math.abs(sum(all,"kcal")/targets.kcal-1),pr=sum(all,"p")/targets.p-1,bad=Math.max(0,k-.05)*2+Math.max(0,-pr-.08)*2+Math.max(0,pr-(small?.1:.6))*(small?4:1),gain=0;
    all.forEach(function(x){if(likes[x.fid]&&!(had&&had.f[x.fid]))gain++;});
    /* Meals of the size they should be: not a yogurt for breakfast and half the day at lunch. */
    var lop=0,sh=SHAPE[Math.max(2,Math.min(6,p.length))];p.forEach(function(m,j){lop+=Math.max(0,Math.abs(sum(m.items,"kcal")/targets.kcal-sh[j][1])-.07);});
    var one={p:p,ok:bad===0,v:-bad*100-lop*12+gain-t*.05};if(!best||one.ok&&!best.ok||one.ok===best.ok&&one.v>best.v)best=one;}
  return best.p;}
/* A day brought to its numbers by its amounts: where little protein is asked for, less of what is mostly protein,
   down to half; then more or less of its bread, rice and fruit. keep: the breakfast stays as it is every day. */
function settle(p,targets,small,keep){
  var l=[],sum=function(k){return p.reduce(function(a,m){return a+m.items.reduce(function(b,x){return b+(+x[k]||0);},0);},0);};
  p.forEach(function(m,j){if(!(keep&&slotKindOf(p.length,j)==="Breakfast")&&!m.usual&&!m.saved)m.items.forEach(function(x,i){var f=food(x.fid);if(f&&x.grams>0)l.push({m:m,i:i,f:f,g:x.grams,r:f.p*4/(f.kcal||1)});});});
  var at=function(x){return x.m.items[x.i];},put=function(x,g){x.m.items[x.i]=Object.assign({},at(x),itemOf({f:x.f,g:g}));};
  for(var n=0;n<80;n++){
    var over=small&&sum("p")>targets.p*1.05,k=sum("kcal")/targets.kcal-1,x;
    if(over){x=l.filter(function(y){var g=at(y).grams;return y.r>=.18&&g-10>=Math.max(15,y.g*.5);}).sort(function(a,b){return at(b).p-at(a).p;})[0];if(x){put(x,at(x).grams-10);continue;}}
    if(Math.abs(k)<=.04)break;
    x=l.filter(function(y){var st=stepOf(y.f,y.g,"C"),g=at(y).grams+(k<0?st:-st);return roleOf(y.f)==="C"&&y.r<.18&&g<=y.g*1.75&&g>=y.g*.5&&y.f.kcal*st/(y.f.per||100)<targets.kcal*.1;}).sort(function(a,b){return (at(a).grams/a.g-at(b).grams/b.g)*(k<0?1:-1);})[0];
    if(!x)break;put(x,at(x).grams+(k<0?1:-1)*stepOf(x.f,x.g,"C"));}
  return p;}
function slotKindOf(n,i){return ((SHAPE[Math.max(2,Math.min(6,n))]||[])[i]||[])[0];}
export {plateFor, buildMealDay, buildMealWeek, FAMILY, slotKind, mealOptions, matching, unsure, insteadGroups, insteadOf, AVOID_OPTS, allowed, buildMealPlan, eatenAs, likeable, itemOf, plateFoods, similarFoods, styleToggle, stylesOf};