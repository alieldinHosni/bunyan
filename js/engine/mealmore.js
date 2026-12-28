/* Bunyan — whole meals in a meal's place, as many as there are (4.88)
   Owner, 28 Dec, of "Breakfast, another way": "I really love this feature … I can click generate more and the coach
   generates other combinations that fit my needs and macros for this meal similar to the current one … starting
   with the preference first, giving all the possibilities".

   And: "it needs to be the famous and known combinations first, then later the relatively uncommon ones". So KNOWN,
   the meals everyone knows, is walked to its end before FORMS, everything else that goes together.

   There were ten plates a meal, three tries at each, six shown. Four steps now:
   1. FORMS: how a meal is put together (eggs, a cheese, bread, a vegetable), each part any food of the library that
      is eaten that way. What is not eaten together is in no form: a sum that fits is not yet a meal.
   2. Best first. Each part's foods have a cost: liked least, then eaten often, then of their kitchen, then the
      usual before the rare. The combinations of a form come out of a heap in the order of their cost, so nothing is
      listed in advance (there are hundreds of thousands) and none is missed.
   3. Amounts. Each part moves in servings between what someone would eat at least and at most, one part at a time,
      until the meal is as near as it gets to the calories, protein, carbs and fat of the one it replaces. One that
      cannot come near is not shown.
   4. Different from what was just seen: of the next hundred that fit, the ones whose foods were shown least.

   moreMeals(kind,tg,pref,o) → {next(n) → [{items,liked,miss}], done()}. The same rules as the plan for what is
   left out, the diet, pregnancy (pref.avoid) and kidney disease (tg.maxP). Loaded with the chat's meals, never at
   the start. */
import {allowed, itemOf, likeable, plateFor, stylesOf, unsure} from "./mealplan.js";
import {FOODDB} from "./nutrition.js";

function L(s){return s.split(" ");}
/* Foods eaten the same way, the usual first. */
var EGG=L("egg_boiled omelette egg_scrambled egg_fried eggah"),
  SOFT=L("gebna_areesh cottage_low labneh feta halloumi gebna_talaga istanbouli cottage light_mozzarella ricotta goat_cheese"),
  HARD=L("cheddar rumi gouda edam mozzarella swiss_cheese"),
  BALADI=L("baladi baladi_bran aish_shamsi shami_bread fino pita aish_merahrah khubz_tannour samoon"),
  LOAF=L("bread_wholegrain toast_wholemeal brown_toast sourdough_bread rye_bread bagel_wheat english_muffin tortilla"),
  RAW=L("tomato cucumber salata_baladi salad peppers rocket tomato_cherry lettuce"),
  YOG=L("greek_yog_0 greek_yogurt_2 skyr greek_yog yogurt soy_yogurt"),
  MILK=L("milk_skim milk_semi milk lactose_free_milk soy_milk oat_milk almond_milk"),
  CEREAL=L("oats muesli bran_flakes granola corn_flakes"),
  FRUIT=L("banana apple strawberry orange mango blueberries guava grapes peach pear kiwi pomegranate figs pineapple mandarin raspberry apricot plum nectarine cherry melon_honeydew cantaloupe watermelon papaya"),
  BOWLF=L("banana strawberry blueberries mango apple peach pomegranate figs kiwi raspberry pineapple dates"),
  NUT=L("almonds walnuts pistachios cashews hazelnuts peanuts pecans pumpkin_seeds"),
  TOP=L("almonds walnuts peanut_butter chia pistachios hazelnuts almond_butter flaxseed pumpkin_seeds"),
  FAT=L("olive_oil avocado olives_green tahina"),
  CHICK=L("chicken_breast_ck charcoal_chicken chicken_thigh_ck chicken_shish turkey_breast chicken_whole_roast chicken_drumstick tandoori_chicken quail"),
  MEAT=L("beef_lean_ck kofta beef_steak mince_cooked veal lean_beef_mince_cooked kebab kabab_halla lamb_leg lamb_ck rabbit camel_meat"),
  FISH=L("tilapia_ck salmon_ck fish_grilled_generic seabass shrimp_ck grilled_mullet_bouri cod_ck prawn_grilled mackerel sardine tuna_steak_cooked trout_ck singari"),
  BEAN=L("lentils chickpea beans_white kidney_beans black_beans black_eyed_peas_cooked pinto_beans"),
  SOY=L("tofu_firm tempeh edamame"),
  RICE=L("rice_egyptian rice_with_vermicelli rice_basmati brown_rice wild_rice"),
  GRAIN=L("bulgur freekeh couscous quinoa_ck barley_ck buckwheat_ck"),
  POT=L("potato_baked sweet_potato_baked potato potato_mash corn_boiled"),
  PASTA=L("pasta_ck pasta_wholemeal"),
  SALAD=L("salata_baladi salad fattoush tabbouleh rocket greek_salad cucumber tomato"),
  COOKED=L("mixed_veg broccoli_ck green_beans carrot_ck spinach_ck courgette mushroom cauliflower asparagus peppers"),
  STEW=L("molokhia_plain bazella torly sabanekh_stew fasolia_khadra okra loubieh_zeit saloona batates_stew qolqas_stew ratatouille maghmour tepsi"),
  COOL=L("salata_zabady greek_yog_0 yogurt laban_rayeb"),
  POTDISH=L("koshari mujadara kabsa mandi maqluba machboos fatta chicken_fattah chicken_biryani lamb_biryani macarona_bechamel bolognese lasagne paella roz_moammar pilaf_turkish batates_ferakh macarona_ferakh moghrabieh couscous_lamb fish_sayadeya jollof_rice risotto sharkaseya kofta_batates riz_djej burghul_bdfeen timman_bagilla biryani_iraqi kabsa_lamb mandi_lamb madrouba couscous_tfaya mbakbaka rechta rfissa chakhchoukha"),
  MAHSHI=L("mahshi_mix mahshi_kousa mahshi_wara2 mahshi_kromb mahshi_felfel dolma_iraqi stuffed_aubergine mahshi_batates yalanji"),
  CURRY=L("chicken_curry beef_curry dal chana_masala chilli_con_carne chicken_korma butter_chicken chicken_tikka_masala thai_green_curry kung_pao_chicken"),
  SOUP=L("lentil_soup soup_lentil_thick harira veg_soup chicken_soup lesan_asfour mushroom_soup shorbet_fereek adas_hamod chorba_frik shorba_libiya");

/* A part: its foods, the least and most of it in grams, and whether the meal can do without it. */
function part(ids,lo,hi,opt){return {ids:ids,lo:lo,hi:hi,opt:!!opt};}
var P=part;
/* k; cu: its kitchens ("" any); w: how far from everyday it is; s: its parts, the one it is built on first. */
var FORMS={
  Breakfast:[
    {k:"eggs_potato",nobread:1,cu:"",w:.6,s:[P(EGG.concat(["tofu_firm","ful"]),50,250),P(["potato","sweet_potato_baked","corn_tortilla","rice_cake"],20,250),P(RAW.slice(0,5),80,150),P(["avocado","olive_oil","gebna_areesh","hummus_dip"],5,100,1),P(["turkey_breast","lupini","tuna_water"],40,150,1)]},
    {k:"eggs_cheese",cu:"egy lev",w:0,s:[P(EGG,50,200),P(SOFT,20,150,1),P(BALADI,30,180),P(RAW,80,150)]},
    {k:"eggs_ful",cu:"egy",w:0,s:[P(L("ful ful_tomato ful_zeit"),100,300),P(EGG,50,200),P(BALADI,30,150),P(RAW,80,150)]},
    {k:"ful",cu:"egy lev",w:.2,s:[P(L("ful ful_tomato ful_zeit besara"),150,350),P(SOFT,30,150),P(BALADI,30,150),P(RAW,80,150)]},
    {k:"falafel",cu:"egy lev",w:.5,s:[P(L("tameya"),40,160),P(SOFT.concat(["egg_boiled","greek_yog_0","ful"]),50,250),P(BALADI,30,150),P(RAW,80,150)]},
    {k:"toast_eggs",cu:"intl med",w:.1,s:[P(EGG.slice(0,4),50,200),P(LOAF,30,160),P(L("avocado turkey_breast cottage_low light_mozzarella cheddar feta mushroom spinach_ck"),20,120),P(RAW.concat(FRUIT.slice(0,6)),80,180)]},
    {k:"yogurt_bowl",cu:"",w:0,s:[P(YOG,150,450),P(BOWLF,30,200),P(CEREAL.slice(0,4),20,90,1),P(TOP,5,35,1)]},
    {k:"oats",cu:"",w:0,s:[P(["oats"],30,110),P(MILK.concat(YOG.slice(0,3)),150,450),P(BOWLF,30,180),P(TOP,5,35,1)]},
    {k:"oats_shake",cu:"intl",w:.4,s:[P(["oats"],30,110),P(["whey","whey_isolate","casein"],15,50),P(MILK,150,400),P(BOWLF,30,180),P(TOP,5,30,1)]},
    {k:"cereal",cu:"intl",w:.3,s:[P(CEREAL.slice(1),30,100),P(MILK,150,400),P(FRUIT.slice(0,8),80,200),P(YOG.slice(0,4).concat(["egg_boiled"]),50,300,1)]},
    {k:"cheese_plate",cu:"lev egy gulf",w:.2,s:[P(SOFT.concat(HARD.slice(0,3)),30,180),P(BALADI,30,180),P(RAW,80,150),P(L("olives_green olive_oil walnuts honey dates zaatar_oil"),5,40,1),P(L("egg_boiled greek_yog_0 turkey_breast lupini"),50,200,1)]},
    {k:"shakshuka",cu:"lev egy gulf",w:.2,s:[P(L("shakshuka menemen"),200,450),P(SOFT.concat(["egg_white_ck","greek_yog_0"]),30,200,1),P(BALADI.concat(LOAF.slice(0,3)),30,160)]},
    {k:"toast_nut",cu:"intl",w:.4,s:[P(LOAF.slice(0,7),30,150),P(["peanut_butter","almond_butter"],10,40),P(L("banana strawberry apple blueberries"),50,180),P(YOG.concat(MILK.slice(0,3)),150,400)]},
    {k:"fish_toast",cu:"med intl",w:.8,s:[P(L("tuna_water sardine salmon_ck mackerel"),60,180),P(LOAF.concat(["baladi_bran"]),30,160),P(RAW,80,150),P(L("avocado cream_cheese olive_oil cottage_low"),10,80,1)]},
    {k:"tofu",cu:"intl",w:.8,s:[P(SOY.slice(0,2),80,250),P(LOAF.concat(["baladi_bran"]),30,160),P(L("tomato spinach_ck mushroom peppers"),80,150),P(["avocado","olive_oil"],5,80,1)]},
    {k:"bean_toast",cu:"intl med",w:.7,s:[P(L("baked_beans chickpea hummus_dip black_beans"),60,250),P(LOAF.concat(BALADI.slice(0,2)),30,160),P(EGG.slice(0,4).concat(SOY.slice(0,1)),50,200,1),P(RAW,80,150)]},
    {k:"pancake",cu:"intl",w:.9,s:[P(L("pancake french_toast baghrir crepe"),50,160),P(YOG.concat(["egg_scrambled","cottage_low"]),100,350),P(BOWLF.slice(0,8),50,180)]}
  ],
  Main:[
    {k:"chicken_rice",cu:"egy gulf lev",w:0,s:[P(CHICK,80,280),P(RICE,80,380),P(SALAD.concat(COOKED.slice(0,4)),100,200),P(FAT.slice(0,1),5,15,1)]},
    {k:"meat_rice",cu:"egy lev gulf",w:.05,s:[P(MEAT,80,250),P(RICE,80,350),P(SALAD.concat(COOKED.slice(0,3)),100,200),P(["tahina","greek_yog_0"],10,150,1)]},
    {k:"fish_rice",cu:"egy gulf",w:.05,s:[P(FISH,100,300),P(RICE,80,350),P(SALAD.slice(0,6),100,200),P(["tahina","olive_oil"],5,30,1)]},
    {k:"grill_bread",cu:"egy lev",w:.1,s:[P(["kofta","chicken_shish","kebab","charcoal_chicken","adana","shawarma_ch","shawarma_beef","joojeh","beef_steak"],80,250),P(BALADI,30,180),P(SALAD.slice(0,5),100,200),P(L("tahina hummus_dip baba_ganoush salata_zabady"),10,120,1)]},
    {k:"stew",cu:"egy gulf lev",w:0,s:[P(STEW,150,300),P(CHICK.slice(0,5).concat(MEAT.slice(0,6),["lentils"]),70,250),P(RICE.slice(0,3).concat(BALADI.slice(0,3)),30,320)]},
    {k:"potato_plate",cu:"intl med",w:.1,s:[P(CHICK.concat(MEAT.slice(0,6),FISH.slice(0,7)),80,280),P(POT,120,450),P(COOKED.concat(SALAD.slice(0,2)),100,200),P(["olive_oil"],5,15,1)]},
    {k:"grain_bowl",cu:"lev med intl",w:.2,s:[P(CHICK.slice(0,5).concat(FISH.slice(0,5),SOY,["halloumi"]),80,250),P(GRAIN,80,350),P(SALAD.concat(COOKED.slice(0,4)),100,200),P(L("feta avocado hummus_dip olive_oil tahina"),5,80,1)]},
    {k:"pasta",cu:"med intl egy",w:.15,s:[P(PASTA,80,350),P(L("chicken_breast_ck mince_cooked tuna_water shrimp_ck lean_beef_mince_cooked turkey_breast lentils"),70,250),P(["tomato_sauce"],80,150),P(L("parmesan olive_oil mozzarella"),5,40,1),P(["salad","rocket","broccoli_ck"],80,150,1)]},
    {k:"beans_rice",cu:"egy intl lev",w:.2,s:[P(BEAN,120,350),P(RICE.concat(GRAIN.slice(0,2),BALADI.slice(0,2)),30,320),P(SALAD.slice(0,4),100,200),P(L("egg_boiled greek_yog_0 salata_zabady tuna_water chicken_breast_ck tofu_firm"),50,250,1)]},
    {k:"one_pot",cu:"",w:.15,s:[P(POTDISH,150,450),P(L("chicken_breast_ck charcoal_chicken egg_boiled lentils kofta fish_grilled_generic tilapia_ck"),50,220,1),P(SALAD.slice(0,4),100,200),P(COOL,60,250,1)]},
    {k:"mahshi",cu:"egy lev",w:.2,s:[P(MAHSHI,150,420),P(CHICK.slice(0,4).concat(["kofta","beef_lean_ck","lentils"]),70,250),P(COOL.concat(["salata_baladi"]),80,250,1)]},
    {k:"curry",cu:"intl gulf",w:.5,s:[P(CURRY,150,400),P(["rice_basmati","naan","roti","brown_rice"],30,320),P(L("cucumber salad raita salata_zabady"),80,200),P(["chicken_breast_ck","tofu_firm"],50,180,1)]},
    {k:"soup",cu:"",w:.35,s:[P(SOUP,200,400),P(CHICK.slice(0,5).concat(["tuna_water","egg_boiled","halloumi","kofta","tilapia_ck"]),50,250),P(BALADI.concat(LOAF.slice(0,4)),30,160),P(SALAD.slice(0,5),80,200,1)]},
    {k:"big_salad",cu:"med intl lev",w:.3,s:[P(L("tuna_water chicken_breast_ck salmon_ck shrimp_ck egg_boiled halloumi turkey_breast"),70,250),P(L("salad greek_salad fattoush tabbouleh rocket"),150,250),P(L("chickpea kidney_beans quinoa_ck corn_boiled potato lentils bread_wholegrain pita"),30,250),P(L("avocado olive_oil feta walnuts"),5,80,1)]},
    {k:"wrap",cu:"intl",w:.3,s:[P(["tortilla","pita","baladi_bran","bagel_wheat"],45,180),P(L("chicken_breast_ck turkey_breast tuna_water shawarma_ch beef_steak halloumi egg_scrambled"),70,220),P(L("salad lettuce tomato peppers rocket"),60,150),P(L("avocado cheddar hummus_dip cream_cheese tahina light_mozzarella"),10,70,1)]},
    {k:"eggs_supper",cu:"egy lev",w:.3,s:[P(EGG,80,220),P(SOFT.slice(0,6),30,150),P(BALADI.concat(["potato"]),30,200),P(SALAD.slice(0,4),100,200)]},
    {k:"tofu_bowl",cu:"intl",w:.7,s:[P(SOY,100,300),P(["rice_basmati","brown_rice","soba","rice_noodles","quinoa_ck"],80,350),P(L("broccoli_ck mixed_veg bok_choy mushroom peppers green_beans"),100,200),P(["sesame","avocado","olive_oil"],5,60,1)]}
  ],
  Snack:[
    {k:"yogurt_fruit",cu:"",w:0,s:[P(YOG,100,350),P(FRUIT.concat(["dates"]),20,250),P(NUT.concat(["chia","honey"]),5,30,1)]},
    {k:"fruit_nuts",cu:"",w:0,s:[P(FRUIT.concat(["dates","raisins","figs_dry","apricot_dry"]),20,250),P(NUT.concat(["peanut_butter","almond_butter"]),5,45),P(YOG.concat(MILK.slice(0,3),["egg_boiled"]),50,350,1)]},
    {k:"dates_laban",cu:"egy gulf",w:.1,s:[P(["dates","dates_medjool","dates_fresh"],16,90),P(L("laban_rayeb milk_semi milk_skim milk ayran yog_drink kefir greek_yog_0"),150,400),P(NUT,5,30,1)]},
    {k:"cheese_bite",cu:"",w:.2,s:[P(SOFT.concat(HARD),20,200),P(L("cucumber tomato apple grapes peppers watermelon carrots_raw"),80,250),P(L("rice_cake crackers rusk toast_wholemeal baladi_bran pita"),10,90,1)]},
    {k:"dip",cu:"lev egy",w:.2,s:[P(L("hummus_dip labneh baba_ganoush besarah_dip tzatziki muhammara"),40,200),P(L("cucumber carrots_raw peppers tomato"),80,200),P(["pita","baladi_bran","crackers"],15,90,1),P(["egg_boiled","halloumi"],30,120,1)]},
    {k:"lupini",cu:"egy",w:.2,s:[P(L("lupini hummus_sham edamame chickpea_roasted corn_boiled"),30,300),P(FRUIT.slice(0,8),80,250),P(YOG.slice(0,3),100,300,1)]},
    {k:"egg_bite",cu:"",w:.3,s:[P(["egg_boiled"],50,150),P(L("toast_wholemeal baladi_bran rice_cake bread_wholegrain"),15,90),P(L("cucumber tomato apple orange"),80,200)]},
    {k:"shake",cu:"intl",w:.3,s:[P(["whey","whey_isolate","casein"],15,50),P(MILK,150,400),P(L("banana strawberry mango oats dates"),20,180),P(["peanut_butter","almonds"],5,30,1)]},
    {k:"milk_bowl",cu:"egy intl",w:.5,s:[P(L("milk_skim milk_semi milk soy_milk"),150,400),P(L("corn_flakes bran_flakes muesli oats belila"),20,150),P(FRUIT.slice(0,8),50,200,1)]},
    {k:"toast_snack",cu:"intl",w:.5,s:[P(L("toast_wholemeal bread_wholegrain rice_cake"),10,80),P(L("tuna_water turkey_breast cottage_low peanut_butter avocado"),15,150),P(L("cucumber tomato banana apple"),80,180,1)]}
  ]
};
/* The meals everyone knows, with the foods they are known with; what is often beside them can be left out. */
var YG=YOG.slice(0,4),MK=MILK.slice(0,3),BR=BALADI.slice(0,3),TC=["tomato","cucumber","salata_baladi"],BERRY=L("banana strawberry blueberries"),RC=RICE.slice(0,4),SD=["salata_baladi","salad"],TAH=["tahina"],TOAST=LOAF.slice(0,3),
  CH=["chicken_breast_ck","charcoal_chicken","chicken_thigh_ck"],FI=["tilapia_ck","fish_grilled_generic","seabass","grilled_mullet_bouri"];
var KNOWN={
  Breakfast:[
    {k:"gebna_tomato",cu:"egy",w:.1,s:[P(["gebna_tomato"],60,200),P(BR,30,150),P(["egg_boiled","ful"],50,250,1),P(["cucumber"],80,150,1)]},
    {k:"eggs_dates",cu:"egy gulf",w:.3,s:[P(["eggs_dates"],80,250),P(BR,30,100,1),P(["laban_rayeb","greek_yog_0","gebna_areesh"],50,300)]},
    {k:"talbina",cu:"egy gulf",w:.35,s:[P(["talbina"],150,350),P(["almonds","walnuts"],5,30,1),P(["egg_boiled","greek_yog_0"],50,250,1),P(["banana","dates"],16,120,1)]},
    {k:"msabbaha",cu:"lev",w:.15,s:[P(["msabbaha","balila_hummus"],120,350),P(["pita","kaak_quds"],30,150,1),P(TC.slice(0,2),80,150),P(["egg_boiled","greek_yog_0"],50,250,1)]},
    {k:"makhlama",cu:"gulf lev",w:.3,s:[P(["makhlama"],120,350),P(["samoon","khubz_tannour","pita"],30,180),P(TC.slice(0,2),80,150)]},
    {k:"bagilla",cu:"gulf",w:.35,s:[P(["bagilla_dihin"],150,400),P(TC.slice(0,2),80,150),P(["egg_boiled"],50,150,1)]},
    {k:"masoob",cu:"gulf",w:.35,s:[P(["masoob","areeka","aseeda_dates"],80,250),P(["greek_yog_0","laban_rayeb"],50,300)]},
    {k:"harcha",cu:"med",w:.4,s:[P(["harcha","msemen"],50,150),P(["gebna_areesh","egg_boiled","greek_yog_0"],50,300),P(["honey","olive_oil"],5,20,1)]},
    {k:"smoothie+egg",cu:"intl",w:.3,s:[P(L("smoothie_oats smoothie_berry smoothie_pb smoothie_green"),250,440),P(["egg_boiled","egg_scrambled"],50,200),P(TOAST,30,100,1)]},
    {k:"besara",cu:"egy",w:.2,s:[P(["besara"],150,350),P(BR,30,150),P(TC,80,150),P(["egg_boiled","gebna_areesh"],50,200,1)]},
    {k:"egg+basterma",cu:"egy",w:.1,s:[P(["eggs_basterma"],80,220),P(BR,30,150),P(TC,80,150),P(["gebna_areesh","labneh"],30,150,1)]},
    {k:"fteer",cu:"egy",w:.3,s:[P(["fteer"],50,130),P(["gebna_areesh","gebna_talaga"],50,250),P(["honey"],5,20,1),P(TC.slice(0,2),80,150,1),P(["egg_boiled"],50,150,1)]},
    {k:"manakish",cu:"lev",w:.15,s:[P(["manakish","manakish_cheese","fatayer_cheese"],60,180),P(["labneh","halloumi"],30,150),P(TC.slice(0,2),80,150),P(["egg_boiled"],50,150,1)]},
    {k:"fatteh",cu:"lev",w:.2,s:[P(["fatteh_hummus"],150,350),P(["egg_boiled","greek_yog_0"],50,250,1),P(TC.slice(0,2),80,150)]},
    {k:"balaleet",cu:"gulf",w:.15,s:[P(["balaleet"],80,250),P(["egg_boiled","omelette"],50,200),P(["laban_rayeb","greek_yog_0"],100,300,1)]},
    {k:"chebab",cu:"gulf",w:.2,s:[P(["chebab"],50,160),P(["labneh","greek_yog_0"],30,250),P(["honey","dates"],5,30,1),P(["egg_boiled"],50,150,1)]},
    {k:"ful+egg",cu:"egy",w:0,s:[P(["ful","ful_tomato","ful_zeit"],100,300),P(["egg_boiled","omelette","egg_fried"],50,200),P(BR,30,150),P(TC,80,150),P(["gebna_areesh","cottage_low"],50,200,1)]},
    {k:"egg+cheese",cu:"egy lev",w:0,s:[P(["egg_boiled","omelette","egg_scrambled","egg_fried"],50,200),P(["gebna_areesh","feta","cottage_low","labneh"],20,200),P(BR,30,150),P(TC,80,150)]},
    {k:"ful+tameya",cu:"egy",w:.05,s:[P(["ful","ful_tomato"],100,300),P(["tameya"],40,120),P(BR,30,150),P(TC,80,150),P(["egg_boiled","gebna_areesh","greek_yog_0"],50,250,1)]},
    {k:"shakshuka+bread",cu:"egy lev gulf",w:.05,s:[P(["shakshuka"],200,450),P(BR.concat(["pita"]),30,150),P(["feta","gebna_areesh","labneh","greek_yog_0"],20,200,1)]},
    {k:"cheese+bread",cu:"egy lev",w:.1,s:[P(["gebna_areesh","feta","halloumi","gebna_talaga"],50,200),P(BR.concat(["pita"]),30,150),P(TC.slice(0,2),80,150),P(["egg_boiled","olives_green"],20,150,1)]},
    {k:"labneh+pita",cu:"lev",w:.05,s:[P(["labneh"],50,150),P(["pita","baladi"],30,150),P(TC.slice(0,2),80,150),P(["olives_green","olive_oil"],5,40,1),P(["egg_boiled","omelette","halloumi"],50,200,1)]},
    {k:"oats+milk",cu:"",w:.05,s:[P(["oats"],30,110),P(MK,150,400),P(BERRY.concat(["apple"]),80,180),P(["peanut_butter","almonds","walnuts","chia"],5,30,1),P(YG,100,300,1)]},
    {k:"oats+yogurt",cu:"",w:.1,s:[P(["oats"],30,100),P(YG,150,350),P(BERRY,80,180),P(["peanut_butter","almonds","walnuts","chia"],5,30,1)]},
    {k:"yogurt+granola",cu:"",w:.1,s:[P(YG,150,350),P(["granola","muesli"],20,80),P(BERRY,80,180),P(["almonds","walnuts"],5,30,1)]},
    {k:"yogurt+fruit",cu:"",w:.15,s:[P(YG,150,350),P(BERRY.concat(["mango"]),80,200),P(["almonds","walnuts","peanut_butter"],5,30)]},
    {k:"egg+toast+avocado",cu:"intl med",w:.05,s:[P(["egg_scrambled","egg_fried","egg_boiled","omelette"],50,200),P(TOAST,30,120),P(["avocado"],20,80),P(["tomato"],80,150,1),P(["cottage_low","turkey_breast"],30,150,1)]},
    {k:"omelette+cheese",cu:"intl med",w:.05,s:[P(["omelette","egg_scrambled"],80,200),P(["light_mozzarella","cheddar","cottage_low","feta"],20,150),P(TOAST,30,120),P(["mushroom","tomato","spinach_ck"],80,150)]},
    {k:"egg+turkey+toast",cu:"intl",w:.15,s:[P(["egg_scrambled","egg_boiled","egg_fried"],50,200),P(["turkey_breast"],25,120),P(TOAST,30,120),P(["tomato","cucumber"],80,150)]},
    {k:"cereal+milk",cu:"intl",w:.15,s:[P(["corn_flakes","bran_flakes","muesli"],30,90),P(MK,150,400),P(["banana","strawberry"],80,150),P(YG.concat(["egg_boiled"]),50,250,1)]},
    {k:"peanut+banana",cu:"intl",w:.2,s:[P(TOAST,30,120),P(["peanut_butter"],10,40),P(["banana"],80,150),P(MK.concat(YG),150,350)]},
    {k:"pancake",cu:"intl",w:.4,s:[P(["pancake"],50,150),P(YG.slice(0,3),100,350),P(BERRY,80,180)]},
    {k:"beans+egg+toast",cu:"intl",w:.4,s:[P(["baked_beans"],80,250),P(["egg_fried","egg_scrambled"],50,200),P(TOAST,30,120),P(["mushroom","tomato"],80,150,1)]},
    {k:"tofu+toast",cu:"intl",w:.5,s:[P(["tofu_firm"],80,250),P(TOAST,30,120),P(["tomato","spinach_ck","mushroom"],80,150),P(["avocado"],20,80,1)]}
  ],
  Main:[
    {k:"sharkaseya",cu:"egy",w:.15,s:[P(["sharkaseya"],150,400),P(SD,100,200),P(["chicken_breast_ck"],50,180,1)]},
    {k:"fish_pot",cu:"egy gulf",w:.2,s:[P(["fish_potato_tray","machboos_fish"],200,450),P(SD,100,200)]},
    {k:"adas_gebba",cu:"egy",w:.25,s:[P(["adas_gebba"],150,350),P(BR,30,180),P(SD.slice(0,1),100,200),P(["egg_boiled","gebna_areesh"],50,200,1)]},
    {k:"riz_djej",cu:"lev",w:.05,s:[P(["riz_djej"],150,400),P(["salata_zabady","greek_yog_0"],80,250),P(["salad","fattoush"],100,200),P(["chicken_breast_ck"],50,180,1)]},
    {k:"laban_immo",cu:"lev",w:.2,s:[P(["laban_immo"],150,350),P(["rice_with_vermicelli","bulgur"],80,300),P(["salad"],100,200)]},
    {k:"samke_harra",cu:"lev",w:.25,s:[P(["samke_harra"],120,300),P(["rice_basmati","pita"],30,300),P(["salad","tabbouleh"],100,200)]},
    {k:"maghmour",cu:"lev",w:.25,s:[P(["maghmour","loubieh_zeit","hindbeh"],150,350),P(["pita","bulgur"],30,300),P(["halloumi","greek_yog_0","labneh"],50,250)]},
    {k:"tepsi",cu:"gulf lev",w:.2,s:[P(["tepsi"],200,450),P(["rice_basmati","samoon"],30,250),P(["salad"],100,200),P(["laban_rayeb","greek_yog_0"],80,300,1)]},
    {k:"qeema",cu:"gulf",w:.25,s:[P(["qeema","fahsa"],150,350),P(["rice_basmati","khubz_tannour"],30,300),P(["salad"],100,200)]},
    {k:"tagine",cu:"med",w:.2,s:[P(["kefta_tagine","chicken_tagine","tanjia","loubia_moroccan"],120,350),P(["khubz_tannour","pita"],30,300),P(["taktouka","salad","zaalouk"],80,200)]},
    {k:"hawawshi",cu:"egy",w:.05,s:[P(["hawawshi"],100,280),P(SD.slice(0,1),100,250),P(["salata_zabady","greek_yog_0"],80,250,1)]},
    {k:"kebda",cu:"egy",w:.1,s:[P(["kebda_eskandarani"],80,250),P(BR,30,180),P(SD.slice(0,1),100,200),P(TAH,10,30,1)]},
    {k:"bamia",cu:"egy",w:.05,s:[P(["bamia_meat"],200,400),P(["rice_egyptian","rice_with_vermicelli","baladi"],30,300),P(["beef_lean_ck"],50,180,1)]},
    {k:"moussaka",cu:"egy",w:.15,s:[P(["moussaka_eg"],150,350),P(BR.concat(["rice_egyptian"]),30,250),P(["beef_lean_ck","chicken_breast_ck"],50,200,1)]},
    {k:"pigeon",cu:"egy",w:.25,s:[P(["stuffed_pigeon"],150,350),P(SD.slice(0,1),100,200),P(["lentil_soup"],150,300,1)]},
    {k:"duck",cu:"egy",w:.25,s:[P(["duck_ck"],70,200),P(["molokhia_plain","mahshi_mix"],150,300),P(["rice_egyptian"],80,300,1),P(SD.slice(0,1),100,200,1)]},
    {k:"pane",cu:"egy intl",w:.1,s:[P(["ferakh_pane"],80,220),P(["pasta_ck","potato_baked","rice_egyptian"],80,350),P(SD,100,200)]},
    {k:"fried_fish",cu:"egy gulf",w:.15,s:[P(["fish_fried"],100,250),P(["rice_egyptian","fish_sayadeya","baladi"],30,300),P(SD.slice(0,1),100,200),P(TAH,10,30,1)]},
    {k:"tray",cu:"egy",w:.15,s:[P(["batates_ferakh","batates_forn","negresco","macarona_sauce","kofta_batates"],200,450),P(SD,100,200),P(["chicken_breast_ck","greek_yog_0"],50,220,1)]},
    {k:"qolqas",cu:"egy",w:.25,s:[P(["qolqas_stew"],150,300),P(["beef_lean_ck"],70,220),P(["rice_egyptian","baladi"],30,300)]},
    {k:"musakhan",cu:"lev",w:.05,s:[P(["musakhan"],120,300),P(["salata_zabady","greek_yog_0"],80,250),P(["fattoush","salad"],100,200)]},
    {k:"mansaf",cu:"lev",w:.1,s:[P(["mansaf"],200,450),P(["salad","tabbouleh"],100,200)]},
    {k:"freekeh+chicken",cu:"lev",w:.05,s:[P(["freekeh_chicken"],150,350),P(["greek_yog_0","salata_zabady"],80,250,1),P(["salad","fattoush"],100,200)]},
    {k:"kibbeh",cu:"lev",w:.15,s:[P(["kibbeh","kobeba_tray"],60,250),P(["fattoush","tabbouleh","salad"],100,200),P(["greek_yog_0","labneh"],80,250,1)]},
    {k:"shish_barak",cu:"lev",w:.25,s:[P(["shish_barak","kibbeh_labanieh"],200,400),P(["salad","fattoush"],100,200),P(["rice_with_vermicelli"],80,200,1)]},
    {k:"gulf_rice",cu:"gulf",w:.05,s:[P(["madhbi_chicken","madfoon_lamb","zurbian","quzi","machboos_shrimp","bukhari_rice","kabsa_lamb","mandi_lamb","biryani_iraqi"],150,400),P(SD,100,200),P(["salata_zabady","laban_rayeb","chicken_breast_ck"],50,250,1)]},
    {k:"harees",cu:"gulf",w:.15,s:[P(["harees","jareesh","thareed","margoog","madrouba","matazeez","qursan"],250,450),P(["salad"],100,200),P(["chicken_breast_ck","laban_rayeb"],50,250,1)]},
    {k:"chicken+rice",cu:"egy lev gulf",w:0,s:[P(CH,80,280),P(RC,80,380),P(SD.concat(["mixed_veg","green_beans"]),100,200),P(["olive_oil"],5,15,1)]},
    {k:"molokhia",cu:"egy",w:0,s:[P(["molokhia_plain"],150,300),P(CH.slice(0,2).concat(["rabbit","beef_lean_ck"]),80,250),P(["rice_egyptian","rice_with_vermicelli","baladi"],30,320)]},
    {k:"koshari",cu:"egy",w:0,s:[P(["koshari"],200,450),P(SD.slice(0,1),100,200),P(["chicken_breast_ck","egg_boiled","greek_yog_0","lentils"],50,250,1),P(["salata_zabady","laban_rayeb"],80,250,1)]},
    {k:"kofta+bread",cu:"egy lev",w:.05,s:[P(["kofta","kebab"],80,250),P(BR.concat(["pita"]),30,180),P(SD,100,200),P(TAH.concat(["salata_zabady","baba_ganoush"]),10,120,1)]},
    {k:"kofta+rice",cu:"egy lev gulf",w:.05,s:[P(["kofta","kebab","kabab_halla"],80,250),P(RC.slice(0,3),80,350),P(SD,100,200),P(TAH.concat(["salata_zabady"]),10,150,1)]},
    {k:"fish+rice",cu:"egy gulf",w:.05,s:[P(FI.concat(["shrimp_ck","salmon_ck"]),100,300),P(["fish_sayadeya"].concat(RC.slice(0,3)),80,350),P(SD,100,200),P(TAH,10,30,1)]},
    {k:"stew+rice",cu:"egy",w:.05,s:[P(["bazella","torly","sabanekh_stew","fasolia_khadra","okra"],150,300),P(["beef_lean_ck","chicken_breast_ck","veal"],70,250),P(["rice_egyptian","rice_with_vermicelli","baladi"],30,320)]},
    {k:"mahshi+chicken",cu:"egy",w:.1,s:[P(["mahshi_mix","mahshi_kousa","mahshi_wara2","mahshi_kromb"],150,400),P(CH.concat(["kofta","beef_lean_ck"]),70,250),P(["salata_zabady","salata_baladi"],80,250,1)]},
    {k:"bechamel",cu:"egy",w:.2,s:[P(["macarona_bechamel"],150,400),P(["chicken_breast_ck","charcoal_chicken"],50,200,1),P(SD,100,200)]},
    {k:"fatta",cu:"egy",w:.25,s:[P(["fatta","chicken_fattah"],150,400),P(["beef_lean_ck","chicken_breast_ck"],50,200,1),P(SD,100,200)]},
    {k:"lentils",cu:"egy lev",w:.15,s:[P(["lentil_soup","soup_lentil_thick"],200,400),P(BR.concat(["pita"]),30,150),P(["chicken_breast_ck","egg_boiled","halloumi"],50,220),P(SD,80,200,1)]},
    {k:"tawook",cu:"lev",w:0,s:[P(["chicken_shish"],80,280),P(["rice_basmati","pita","bulgur"],30,350),P(["fattoush","tabbouleh","salad"],100,200),P(["hummus_dip","tomeya","tahina"],10,100,1)]},
    {k:"shawarma",cu:"lev egy",w:.1,s:[P(["shawarma_ch","shawarma_beef"],80,250),P(["pita","baladi","rice_basmati"],30,300),P(["salad","fattoush","salata_baladi"],100,200),P(["tahina","hummus_dip"],10,60,1)]},
    {k:"mujadara",cu:"lev",w:.05,s:[P(["mujadara"],150,400),P(["fattoush","salad"],100,200),P(["salata_zabady","greek_yog_0"],80,250),P(["chicken_breast_ck","egg_boiled"],50,200,1)]},
    {k:"maqluba",cu:"lev",w:.05,s:[P(["maqluba"],150,400),P(["chicken_breast_ck","chicken_thigh_ck"],50,200,1),P(["salata_zabady","yogurt","greek_yog_0"],80,250),P(["salad","fattoush"],100,200)]},
    {k:"kabsa",cu:"gulf",w:0,s:[P(["kabsa","mandi","machboos"],150,450),P(CH.concat(["lamb_leg"]),50,220,1),P(SD,100,200),P(["salata_zabady","laban_rayeb"],80,250,1)]},
    {k:"bolognese",cu:"med intl egy",w:.05,s:[P(PASTA,80,350),P(["mince_cooked","lean_beef_mince_cooked","chicken_breast_ck","shrimp_ck","tuna_water"],70,250),P(["tomato_sauce"],80,150),P(["parmesan","olive_oil"],5,30,1),P(["salad"],100,150,1)]},
    {k:"steak+potato",cu:"intl med",w:.05,s:[P(["beef_steak","beef_lean_ck"],80,250),P(["potato_baked","potato_mash"],120,400),P(["salad","broccoli_ck","mixed_veg","green_beans"],100,200),P(["olive_oil"],5,15,1)]},
    {k:"salmon+potato",cu:"intl med",w:.05,s:[P(["salmon_ck","cod_ck","seabass"],100,250),P(["potato_baked","sweet_potato_baked","rice_basmati","quinoa_ck"],80,400),P(["broccoli_ck","asparagus","green_beans","salad"],100,200),P(["olive_oil"],5,15,1)]},
    {k:"chicken+potato",cu:"intl egy med",w:.05,s:[P(CH.concat(["chicken_whole_roast"]),80,280),P(["potato_baked","sweet_potato_baked","potato_mash"],120,400),P(["salad","broccoli_ck","mixed_veg","salata_baladi"],100,200),P(["olive_oil"],5,15,1)]},
    {k:"tuna+salad",cu:"med intl egy",w:.15,s:[P(["tuna_water"],80,220),P(["salad","greek_salad"],150,250),P(["corn_boiled","pita","bread_wholegrain","potato","baladi"],30,250),P(["olive_oil","avocado"],5,60,1),P(["egg_boiled"],50,100,1)]},
    {k:"chicken+salad",cu:"med intl",w:.15,s:[P(["chicken_breast_ck"],80,250),P(["greek_salad","salad"],150,250),P(["pita","bread_wholegrain","quinoa_ck","potato"],30,250),P(["olive_oil","feta","avocado"],5,60,1)]},
    {k:"wrap",cu:"intl",w:.15,s:[P(["tortilla"],45,180),P(["chicken_breast_ck","turkey_breast","tuna_water","beef_steak"],70,220),P(["salad","lettuce","tomato"],60,150),P(["avocado","cheddar","light_mozzarella"],10,70,1)]},
    {k:"curry+rice",cu:"intl gulf",w:.35,s:[P(["chicken_curry","butter_chicken","chicken_tikka_masala","dal"],150,400),P(["rice_basmati","naan"],30,320),P(["cucumber","salad"],80,200),P(["chicken_breast_ck"],50,180,1)]},
    {k:"biryani",cu:"intl gulf",w:.3,s:[P(["chicken_biryani","lamb_biryani"],150,450),P(["chicken_breast_ck"],50,180,1),P(["salata_zabady","raita"],80,250),P(["salad","cucumber"],80,200)]},
    {k:"rice+beans",cu:"egy intl",w:.3,s:[P(["beans_white","lentils","chickpea","black_beans","kidney_beans"],120,350),P(RC,80,320),P(SD,100,200),P(["egg_boiled","greek_yog_0","salata_zabady","tofu_firm"],50,250,1)]},
    {k:"tofu+rice",cu:"intl",w:.5,s:[P(["tofu_firm"],100,300),P(["rice_basmati","brown_rice"],80,350),P(["broccoli_ck","mixed_veg"],100,200),P(["sesame","olive_oil"],5,20,1)]}
  ],
  Snack:[
    {k:"pshake",cu:"",w:.15,s:[P(L("pshake_banana pshake_milk pshake_skim pshake_straw pshake_choc pshake_mango pshake_dates pshake_coffee pshake_pb pshake_oats pshake_blueb pshake_vegan yogurt_shake"),250,450),P(L("apple dates almonds"),16,180,1)]},
    {k:"cutshake",cu:"",w:.3,s:[P(L("cut_berries cut_yogurt cut_coffee cut_choc cut_green cut_pineapple cut_chia"),250,450),P(L("apple orange almonds"),16,180,1)]},
    {k:"bulkshake",cu:"",w:.4,s:[P(L("bulk_oats bulk_choc bulk_dates bulk_mango bulk_avocado bulk_icecream gain_milk gain_halawa"),250,450),P(L("almonds walnuts"),8,30,1)]},
    {k:"zabady",cu:"egy",w:.25,s:[P(L("zabady_khalat zabady_honey zabady_fruit"),200,350),P(L("dates apple almonds"),16,180,1)]},
    {k:"milkjuice",cu:"egy gulf",w:.4,s:[P(L("banana_milk avocado_juice mango_milk guava_milk straw_milk dates_nuts_milk"),200,400),P(L("almonds walnuts"),8,30,1)]},
    {k:"khoshaf",cu:"egy",w:.35,s:[P(["khoshaf"],60,200),P(["greek_yog_0","milk_skim","laban_rayeb"],100,300)]},
    {k:"hummus_sham",cu:"egy",w:.15,s:[P(["hummus_sham"],100,300),P(["orange","guava","apple"],80,200),P(["greek_yog_0"],80,250,1)]},
    {k:"belila",cu:"egy",w:.25,s:[P(["belila"],60,220),P(["milk_skim","milk_semi","greek_yog_0"],100,300)]},
    {k:"corn",cu:"egy",w:.25,s:[P(["corn_boiled"],80,250),P(["greek_yog_0","egg_boiled","laban_rayeb"],50,300)]},
    {k:"yogurt+fruit",cu:"",w:0,s:[P(YG,100,350),P(BERRY.concat(["mango","apple"]),80,220),P(["honey","almonds","walnuts"],5,30,1)]},
    {k:"apple+peanut",cu:"",w:.05,s:[P(["apple","banana"],80,220),P(["peanut_butter"],10,40),P(MK.concat(YG.slice(0,2)),100,350,1)]},
    {k:"fruit+nuts",cu:"",w:.05,s:[P(["banana","apple","orange","dates"],20,220),P(["almonds","walnuts","peanuts","cashews"],10,30),P(YG.slice(0,2).concat(["milk_skim"]),100,350,1)]},
    {k:"dates+milk",cu:"egy gulf",w:0,s:[P(["dates"],16,80),P(["milk_semi","milk_skim","milk","laban_rayeb"],150,400),P(["almonds","walnuts"],5,30,1)]},
    {k:"watermelon+cheese",cu:"egy lev",w:.05,s:[P(["watermelon"],150,300),P(["feta","gebna_areesh","halloumi"],30,150),P(["baladi","pita"],30,60,1)]},
    {k:"hummus+pita",cu:"lev egy",w:.05,s:[P(["hummus_dip"],40,150),P(["pita","carrots_raw","cucumber"],30,200),P(["egg_boiled","greek_yog_0"],50,250,1)]},
    {k:"cheese+cucumber",cu:"egy lev",w:.05,s:[P(["gebna_areesh","feta","cottage_low","labneh"],30,200),P(["cucumber","tomato"],80,200),P(["rusk","crackers","baladi_bran"],10,60)]},
    {k:"egg+toast",cu:"",w:.15,s:[P(["egg_boiled"],50,150),P(["toast_wholemeal","baladi_bran"],20,90),P(["cucumber","tomato"],80,200,1)]},
    {k:"lupini",cu:"egy",w:.1,s:[P(["lupini"],50,250),P(["orange","apple","guava","mandarin"],80,250),P(["greek_yog_0"],100,250,1)]},
    {k:"shake",cu:"intl",w:.1,s:[P(["whey","whey_isolate"],15,40),P(MK,150,400),P(["banana","oats"],20,150),P(["peanut_butter"],5,25,1)]},
    {k:"cottage+fruit",cu:"intl",w:.2,s:[P(["cottage_low"],80,250),P(["pineapple","peach","apple","strawberry"],80,220),P(["rice_cake"],8,30,1)]}
  ]
};
/* What a second kind of the same thing is: a meal has one of them. */
var SAME=[/^(egg_|omelette|eggah|shakshuka|menemen)/,/yog|^skyr|laban|zabady|kefir|tzatziki|raita/,/^milk|_milk$/];
/* Green or raw: another of them does not make another meal. */
var SIDE={};RAW.concat(SALAD,COOKED,L("olive_oil avocado olives_green tahina zaatar_oil")).forEach(function(id){SIDE[id]=1;});
var MOSTBREAD={},YOGURT={};LOAF.forEach(function(id){MOSTBREAD[id]=1;});YOG.forEach(function(id){YOGURT[id]=1;});
var OILS=/^(olive_oil|zaatar_oil)$/;

/* The next cheapest first: a heap of [cost, value]. */
function heap(){
  var a=[];
  return {size:function(){return a.length;},top:function(){return a[0];},
    push:function(x){var i=a.push(x)-1;while(i){var p=(i-1)>>1;if(a[p][0]<=a[i][0])break;var t=a[p];a[p]=a[i];a[i]=t;i=p;}},
    pop:function(){var r=a[0],l=a.pop();if(a.length){a[0]=l;for(var i=0;;){var c=2*i+1;if(c>=a.length)break;if(c+1<a.length&&a[c+1][0]<a[c][0])c++;if(a[i][0]<=a[c][0])break;var t=a[c];a[c]=a[i];a[i]=t;i=c;}}return r;}};}
/* Every way of taking one food for each part, cheapest first. lists: [[{f,c}] by cost]. */
function combos(lists){
  var h=heap(),seen={},cost=function(ix){return ix.reduce(function(a,i,j){return a+lists[j][i].c;},0);},z=lists.map(function(){return 0;});
  h.push([cost(z),z]);seen[z.join()]=1;
  return {peek:function(){return h.size()?h.top()[0]:Infinity;},
    next:function(){if(!h.size())return null;var x=h.pop(),ix=x[1];
      ix.forEach(function(i,j){if(i+1>=lists[j].length)return;var n=ix.slice();n[j]++;var k=n.join();if(seen[k])return;seen[k]=1;h.push([cost(n),n]);});
      return ix.map(function(i,j){return lists[j][i].f;});}};}

/* A serving someone counts by, else grams. */
function stepFor(f,lo,hi){
  /* A big shake is half a glass or a glass. */
  if(/^(bulk|gain)_/.test(f.id))return Math.round(f.s[0][1]/2);
  var u=(f.s||[]).filter(function(x){return x[1]>=8&&!/^\d/.test(x[0])&&!/^(cup|bowl|plate|glass|pot|serving|tbsp|tsp)/i.test(x[0]);})[0];
  /* A loaf comes in halves. */
  if(u&&u[1]<=hi&&u[1]<=130)return u[1]>=60&&/loaf|pita|roll|bread|wrap|naan/i.test(u[0])?Math.round(u[1]/2):u[1];
  return hi<=50?5:hi<=130?10:25;}
/* The amounts. Moves one part at a time to its best amount, until none is better. */
/* Whatever the part allows: a piece of fruit, not a bite of one; bread, yogurt and nuts no more than someone would sit down to. */
function boundsOf(f,p){
  var lo=p.lo,hi=p.hi,fresh=f.cat==="Fruits"&&f.kcal<130&&f.id.indexOf("dates")<0;
  if(fresh)lo=Math.min(hi,Math.max(lo,80));
  if(MOSTBREAD[f.id])hi=Math.min(hi,120);if(YOGURT[f.id])hi=Math.min(hi,350);if(f.id==="halloumi")hi=Math.min(hi,90);if(/nut|almond|cashew|pistachio|pecan|seeds/.test(f.id)&&f.kcal>500)hi=Math.min(hi,30);
  return [Math.min(lo,hi),hi];}
function fit(foods,parts,tg){
  var it=foods.map(function(f,i){
    if(!f)return null;
    var p=parts[i],b=boundsOf(f,p),st=stepFor(f,b[0],b[1]),lo=Math.max(st,Math.ceil(b[0]/st)*st),hi=Math.max(lo,Math.floor(b[1]/st)*st),per=f.per||100,g=[];
    if(p.opt)g.push(0);for(var x=lo;x<=hi;x+=st)g.push(x);
    var mid=(lo+hi)/2;
    return {f:f,g:g,v:g[Math.floor(g.length/2)],mid:mid,k:(+f.kcal||0)/per,p:(+f.p||0)/per,c:(+f.c||0)/per,z:(+f.f||0)/per};}).filter(Boolean);
  var cw=tg.c>0?1.1:0,fw=tg.f>0?.9:0,C=Math.max(20,tg.c),F=Math.max(10,tg.f),PR=Math.max(10,tg.p),sums=function(){var s={k:0,p:0,c:0,z:0};it.forEach(function(x){s.k+=x.k*x.v;s.p+=x.p*x.v;s.c+=x.c*x.v;s.z+=x.z*x.v;});return s;},
    err=function(s){var ps=(tg.p-s.p)/PR,po=-ps;
      return 10*Math.max(0,Math.abs(s.k-tg.kcal)/tg.kcal-.015)+5*Math.max(0,ps-.02)+2.5*Math.max(0,po-.08)+(tg.maxP&&s.p>tg.maxP?20*(s.p/tg.maxP-1)+1:0)
        +(cw&&cw*Math.abs(s.c-tg.c)/C)+(fw&&fw*Math.abs(s.z-tg.f)/F)+it.reduce(function(a,x){return a+(x.v?.06*Math.abs(x.v-x.mid)/x.mid:.04);},0);};
  var s=sums(),e=err(s);
  for(var r=0;r<8;r++){
    var moved=false;
    it.forEach(function(x){var b={k:s.k-x.k*x.v,p:s.p-x.p*x.v,c:s.c-x.c*x.v,z:s.z-x.z*x.v},bv=x.v,bs=s;
      x.g.forEach(function(v){if(v===x.v)return;var n={k:b.k+x.k*v,p:b.p+x.p*v,c:b.c+x.c*v,z:b.z+x.z*v},en=err(n);if(en<e-1e-6){e=en;bv=v;bs=n;}});
      if(bv!==x.v){x.v=bv;s=bs;moved=true;}});
    if(!moved)break;}
  return {it:it.filter(function(x){return x.v>0;}),s:s,e:e};}
/* Near enough to stand in the other's place. wide: when nothing is. */
function near(s,tg,wide){
  var w=wide?2:1;if(tg.maxP&&s.p>tg.maxP*1.02)return false;
  return Math.abs(s.k-tg.kcal)<=tg.kcal*.07*w&&tg.p-s.p<=Math.max(4,tg.p*.12)*w&&s.p-tg.p<=Math.max(14,tg.p*.35)*w
    &&(!(tg.c>0)||Math.abs(s.c-tg.c)<=Math.max(16,tg.c*.4)*w)&&(!(tg.f>0)||Math.abs(s.z-tg.f)<=Math.max(8,tg.f*.45)*w);}
/* Whether any amounts of these could: the least and the most they come to. Most that cannot are told here, at once. */
function could(foods,parts,tg,wide){
  var w=wide?2:1,lo={k:0,p:0,c:0,z:0},hi={k:0,p:0,c:0,z:0};
  foods.forEach(function(f,i){if(!f)return;var b=boundsOf(f,parts[i]),per=f.per||100,a=parts[i].opt?0:b[0]*.5,z=b[1]*1.1;[["k",f.kcal],["p",f.p],["c",f.c],["z",f.f]].forEach(function(q){lo[q[0]]+=(+q[1]||0)*a/per;hi[q[0]]+=(+q[1]||0)*z/per;});});
  return hi.k>=tg.kcal*(1-.07*w)&&lo.k<=tg.kcal*(1+.07*w)&&hi.p>=tg.p-Math.max(4,tg.p*.12)*w&&!(tg.maxP&&lo.p>tg.maxP*1.02)&&(!(tg.c>0)||lo.c<=tg.c+Math.max(16,tg.c*.4)*w&&hi.c>=tg.c-Math.max(16,tg.c*.4)*w)&&(!(tg.f>0)||lo.z<=tg.f+Math.max(8,tg.f*.45)*w);}

/* kind: Breakfast, Main or Snack. tg: {kcal,p,c,f,maxP}. pref: diet, avoid, powder, style, likes, mine.
   o: now [ids] what is planned there; day {id:1} what else the day has; eaten {id:times}; ok(id): only these. */
function moreMeals(kind,tg,pref,o){
  o=o||{};pref=pref||{};tg=Object.assign({},tg,{kcal:+tg.kcal||0,p:+tg.p||0,c:+tg.c||0,f:+tg.f||0});if(!(tg.kcal>0))return {next:function(){return [];},done:function(){return true;}};
  var by={},likes={},eaten=o.eaten||{},day=o.day||{},home=stylesOf(pref.style),now=(o.now||[]).slice().sort().join();
  (FOODDB||[]).forEach(function(f){by[f.id]=f;});
  (pref.mine||[]).forEach(function(f){if(f&&f.id&&!unsure(f,pref))by[f.id]=f;});
  (pref.likes||[]).forEach(function(id){likes[id]=1;});
  var can=function(id){var f=by[id];return !!f&&allowed(f,pref)&&(!o.ok||o.ok(id));},memo={},okd=function(id){return memo[id]==null?(memo[id]=can(id)):memo[id];};
  var priceOf=function(id,i){return (likes[id]?-1.6:0)-Math.min(.8,(eaten[id]||0)*.1)+Math.min(1.2,i*.09)+(day[id]?.5:0);};
  /* A food they like that no form holds has one of its own, as the plan gives it. */
  /* Potato or a rice cake in bread's place only for whoever leaves bread out. */
  var bread=okd("baladi")||okd("bread_wholegrain"),forms=(FORMS[kind]||FORMS.Main).filter(function(x){return !x.nobread||!bread;}),held={};forms.forEach(function(x){x.s.forEach(function(p){p.ids.forEach(function(id){held[id]=1;});});});
  Object.keys(likes).forEach(function(id){var f=by[id];if(!f||held[id]||!likeable(f)||!okd(id))return;var pl=plateFor(f);
    if(pl.at===kind||kind==="Snack"&&pl.at==="Drink")forms.push({k:"like:"+id,cu:"",w:.2,s:pl.s.map(function(sl){return sl.g!=null?part(sl.ids,sl.g,sl.g):part(sl.ids,Math.max(sl.min,sl.step),sl.max,!sl.min);})});});
  /* What they like and no known meal holds: its own meals come in with those, each round that food. */
  var inKnown={},mine=[];(KNOWN[kind]||KNOWN.Main).forEach(function(x){x.s.forEach(function(p){p.ids.forEach(function(id){inKnown[id]=1;});});});
  Object.keys(likes).slice(0,60).forEach(function(id){if(!okd(id))return;
    forms.forEach(function(fm){var j=fm.s.map(function(p){return p.ids.indexOf(id)>=0;}).indexOf(true);if(j<0)return;
      mine.push({k:"mine:"+id,cu:fm.cu,w:fm.w+(inKnown[id]?.5:0),s:fm.s.map(function(p,i){return i===j?part([id],p.lo,p.hi):part(p.ids.slice(0,4),p.lo,p.hi,p.opt);})});});});
  function drawn(list){return list.map(function(fm){
    var lists=fm.s.map(function(p,j){var l=p.ids.map(function(id,i){return okd(id)?{f:by[id],c:priceOf(id,i)}:null;}).filter(Boolean).sort(function(a,b){return a.c-b.c;});
      return p.opt?l.concat([{f:null,c:.25}]).sort(function(a,b){return a.c-b.c;}):l;});
    if(lists.some(function(l){return !l.length;}))return null;
    var far=fm.cu&&home.length&&!fm.cu.split(" ").some(function(c){return home.indexOf(c)>=0;})?.9:0;
    return {fm:fm,base:fm.w+far,c:combos(lists),n:0};}).filter(Boolean);}
  var known=(KNOWN[kind]||KNOWN.Main).concat(mine),rare=false,gens=drawn(known),pool=[],told={},shown={},forms_={},wide=false,count=0,dry=false;
  /* The signature of a meal: what it is made of, but its salad and its oil. */
  var sigOf=function(ids){var m=ids.filter(function(id){return !SIDE[id];});return (m.length?m:ids).slice().sort().join();};
  function pull(){
    /* The cheapest form's next, a form drawn on a lot giving way to the others. */
    var g=null,b=Infinity;gens.forEach(function(x){var c=x.c.peek()+x.base+x.n*.02;if(c<b){b=c;g=x;}});
    if(!g||b===Infinity){if(rare)return false;rare=true;gens=drawn(forms);return !pool.length;}g.n++;
    var fs=g.c.next(),ids=fs.filter(Boolean).map(function(f){return f.id;});
    if(ids.some(function(id,i){return ids.indexOf(id)!==i;})||SAME.some(function(re){return ids.filter(function(id){return re.test(id);}).length>1;}))return true;
    if(!could(fs,g.fm.s,tg,wide))return true;var r=fit(fs,g.fm.s,tg);if(!near(r.s,tg,wide))return true;
    ids=r.it.map(function(x){return x.f.id;});if(ids.length<2)return true;
    var sig=sigOf(ids);if(told[sig]||ids.slice().sort().join()===now)return true;told[sig]=1;
    var lk=ids.filter(function(id){return likes[id];}).length;
    /* What they like leads, then how near it is, then how usual. */
    pool.push({rare:rare,r:r,ids:ids,k:g.fm.k,liked:lk,v:r.e*(rare?1.1:.6)-Math.min(3,lk)*.9+g.base*1.6+(rare||!home.length||g.fm.cu?0:.45)+ids.reduce(function(a,id){return a-Math.min(.5,(eaten[id]||0)*.06)+(day[id]?.25:0)+(OILS.test(id)?.15:0);},0)
      +fs.reduce(function(a,f,j){return a+(f&&!likes[f.id]?Math.min(.6,g.fm.s[j].ids.indexOf(f.id)*.04):0);},0)});
    return true;}
  /* A hundred or so to choose from; where few fit, on until there is one, or until there are no more. */
  function fill(){if(dry)return;var t=0,t0=Date.now();while(pool.length<140&&(t<700||pool.length<6&&(!pool.length||Date.now()-t0<60))){if(!pull()){dry=rare&&!gens.some(function(x){return x.c.peek()<Infinity;});break;}t++;}}
  function next(n){
    var out=[];n=n||6;if(!rare||!pool.length||pool.some(function(x){return x.rare;}))fill();
    /* Nothing near: the nearest there are. */
    if(!pool.length&&!count&&!wide){wide=true;rare=false;gens=drawn(known);told={};dry=false;fill();}
    while(out.length<n&&pool.length){
      var bi=0,bv=Infinity;
      pool.forEach(function(x,i){var v=x.v+(forms_[x.k]||0)*.7+x.ids.reduce(function(a,id){return a+(shown[id]||0)*(SIDE[id]?.12:.6)+SAME.reduce(function(b,re,j){return b+(re.test(id)?(shown["~"+j]||0)*.3:0);},0);},0);if(v<bv){bv=v;bi=i;}});
      var x=pool.splice(bi,1)[0];
      x.ids.forEach(function(id){shown[id]=(shown[id]||0)+1;SAME.forEach(function(re,j){if(re.test(id))shown["~"+j]=(shown["~"+j]||0)+1;});});forms_[x.k]=(forms_[x.k]||0)+1;count++;
      out.push({known:!x.rare,items:x.r.it.map(function(y){return itemOf({f:y.f,g:y.v});}),liked:x.liked,k:x.k,miss:{kcal:Math.round(x.r.s.k-tg.kcal),p:Math.round(x.r.s.p-tg.p)}});
      /* The known ones shown to the last before the rest come among them. */
      if(!pool.length)fill();}
    /* What was seen a while ago is not what was just seen. */
    [shown,forms_].forEach(function(m){Object.keys(m).forEach(function(k){m[k]*=.6;});});
    return out;}
  return {next:next,
    /* Whether there is another to show. */
    done:function(){if(!pool.length&&!dry)fill();return !pool.length;}};}
export {FORMS, KNOWN, moreMeals};
