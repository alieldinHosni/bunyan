/* Bunyan service worker.
   Cache-first for the app itself, from one whole release (appFetch below): the page and
   its modules always fit each other. A new release is fetched in the background, whole or
   not at all, and waits until the app is opened again.
   Exercise pictures are kept apart, in MEDIA, and outlive releases.
   Bump CACHE whenever you change index.html. */
const CACHE = "bunyan-v550";
/* Exercise pictures already seen: the thumbnails (img/ex) and the large photos. An update
   used to throw them away with the old release, so a gym with no signal lost them. */
const MEDIA = "bunyan-media";
/* The large photos kept, the oldest out first: about 60 KB each, so some 25 MB, or 200
   exercises. The thumbnails are 5 MB in all and are not counted. */
const PHOTOS = 400;
/* A cache of a release before this one. */
const older = k => /^bunyan-v\d+$/.test(k) && +k.slice(8) < +CACHE.slice(8);
const isSteps = u => u.origin === self.location.origin && /\/(setup|products|products-world)\.json$/.test(u.pathname);
const isThumb = u => u.origin === self.location.origin && /\/img\/exp?\/[^/]+\.webp$/.test(u.pathname);
/* setup.json (how every exercise is done, 590 KB) is deliberately absent: it is kept on first use, in MEDIA,
   by its handler below, so it no longer blocks first install. */
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./manifest-samsung.webmanifest", "./icon-square-512.png",
               "./exercises.json", "./foods.json",
               "./icon-180.png", "./icon-512.png", "./icon-maskable-512.png", "./icon-mono-180.png",
               "./img/visuals/barbell-light.webp",
               "./img/visuals/bench-light.webp",
               "./img/visuals/calendar-light.webp",
               "./img/visuals/dumbbells-light.webp",
               "./img/visuals/hack-squat-light.webp",
               "./img/visuals/pull-up-light.webp",
               "./img/visuals/treadmill-light.webp",
               "./img/visuals/barbell.webp",
               "./img/visuals/bench.webp",
               "./img/visuals/dumbbells.webp",
               "./img/visuals/hack-squat.webp",
               "./img/visuals/pull-up.webp",
               "./img/visuals/treadmill.webp",
               "./mark.png", "./intro.jpg", "./img/visuals/calendar.webp", "./img/page-home.jpg", "./img/page-training.jpg", "./img/page-workout.jpg", "./img/page-warmup.jpg", "./img/page-food.jpg", "./img/page-coach.jpg", "./img/page-progress.jpg", "./img/page-profile.jpg",
               /* The design's typefaces. Precached because the app draws its whole
                  identity from them — offline without the fonts falls back to system
                  type. (The icons are drawn from the stylesheet itself now, so there
                  is nothing of theirs to fetch.) */
               "./fonts/manrope-latin.woff2", "./fonts/outfit-latin.woff2",
               "./fonts/alexandria-arabic.woff2", "./fonts/readex-pro-arabic.woff2", "./img/rest-swirl.jpg",
               /* A photo for each workout day (js/data/gearart.js DAYPICS). */
               "./img/days/rest-1.webp", "./img/days/rest-2.webp", "./img/days/rest-3.webp", "./img/days/rest-4.webp", "./img/days/rest-5.webp", "./img/days/rest-6.webp",
               "./img/days/ap-1.webp", "./img/days/ap-2.webp", "./img/days/ap-3.webp", "./img/days/arnold-2.webp",
               "./img/days/arnold-3.webp", "./img/days/arnold-4.webp", "./img/days/arnold-5.webp", "./img/days/arnold-6.webp",
               "./img/days/ppl-1.webp", "./img/days/ppl-2.webp", "./img/days/ppl-3.webp", "./img/days/ppl-4.webp",
               "./img/days/ppl-5.webp", "./img/days/ppl-6.webp", "./img/days/ul-1.webp", "./img/days/ul-2.webp",
               "./img/days/ul-3.webp", "./img/days/ul-4.webp", "./img/days/fb-1.webp", "./img/days/fb-2.webp",
               "./img/days/fb-3.webp", "./img/days/bw-1.webp", "./img/days/bw-2.webp", "./img/days/bw-3.webp",
               "./img/days/bw-4.webp", "./img/days/bro-2.webp", "./img/days/bro-3.webp", "./img/days/bro-4.webp",
               "./img/days/sl5-1.webp", "./img/days/sl5-2.webp", "./img/days/ppl3-2.webp", "./img/days/db-1.webp",
               "./img/days/db-2.webp", "./img/days/db-3.webp", "./img/days/foot-1.webp", "./img/days/foot-2.webp",
               "./img/days/foot-3.webp", "./img/days/fl-2.webp", "./img/days/fl-4.webp",
               "./img/days/bro-1.webp", "./img/days/bro-5.webp", "./img/days/ppl3-1.webp", "./img/days/ppl3-3.webp",
               "./img/days/glute-1.webp", "./img/days/glute-2.webp", "./img/days/glute-3.webp", "./img/days/glute-4.webp",
               "./img/days/fl-1.webp", "./img/days/fl-3.webp", "./img/days/arnold-1.webp",
               /* The foods with a photograph (js/data/foodicons.js FOOD_PHOTOS), small and large. */
               "./img/food/adana-s.webp", "./img/food/adana-l.webp", "./img/food/adas_gebba-s.webp", "./img/food/adas_gebba-l.webp",
               "./img/food/adas_hamod-s.webp", "./img/food/adas_hamod-l.webp", "./img/food/agashe-s.webp", "./img/food/agashe-l.webp",
               "./img/food/aish_laham-s.webp", "./img/food/aish_laham-l.webp", "./img/food/aish_merahrah-s.webp", "./img/food/aish_merahrah-l.webp",
               "./img/food/aish_saraya-s.webp", "./img/food/aish_saraya-l.webp", "./img/food/aish_shamsi-s.webp", "./img/food/aish_shamsi-l.webp",
               "./img/food/alfredo-s.webp", "./img/food/alfredo-l.webp", "./img/food/almond_butter-s.webp", "./img/food/almond_butter-l.webp",
               "./img/food/almond_milk-s.webp", "./img/food/almond_milk-l.webp", "./img/food/almonds-s.webp", "./img/food/almonds-l.webp",
               "./img/food/aloo_gobi-s.webp", "./img/food/aloo_gobi-l.webp", "./img/food/anchovies-s.webp", "./img/food/anchovies-l.webp",
               "./img/food/anise_tea-s.webp", "./img/food/anise_tea-l.webp", "./img/food/apple-s.webp", "./img/food/apple-l.webp",
               "./img/food/apple_green-s.webp", "./img/food/apple_green-l.webp", "./img/food/apple_juice-s.webp", "./img/food/apple_juice-l.webp",
               "./img/food/apple_pie-s.webp", "./img/food/apple_pie-l.webp", "./img/food/apricot-s.webp", "./img/food/apricot-l.webp",
               "./img/food/apricot_dry-s.webp", "./img/food/apricot_dry-l.webp", "./img/food/arayes-s.webp", "./img/food/arayes-l.webp",
               "./img/food/areeka-s.webp", "./img/food/areeka-l.webp", "./img/food/artichoke-s.webp", "./img/food/artichoke-l.webp",
               "./img/food/asal_tahina-s.webp", "./img/food/asal_tahina-l.webp", "./img/food/aseeda_dates-s.webp", "./img/food/aseeda_dates-l.webp",
               "./img/food/ashoura-s.webp", "./img/food/ashoura-l.webp", "./img/food/asparagus-s.webp", "./img/food/asparagus-l.webp",
               "./img/food/assida-s.webp", "./img/food/assida-l.webp", "./img/food/aubergine-s.webp", "./img/food/aubergine-l.webp",
               "./img/food/aubergine_fried-s.webp", "./img/food/aubergine_fried-l.webp", "./img/food/avocado-s.webp", "./img/food/avocado-l.webp",
               "./img/food/ayran-s.webp", "./img/food/ayran-l.webp", "./img/food/baba_ganoush-s.webp", "./img/food/baba_ganoush-l.webp",
               "./img/food/bacon-s.webp", "./img/food/bacon-l.webp", "./img/food/bagel_plain-s.webp", "./img/food/bagel_plain-l.webp",
               "./img/food/bagel_wheat-s.webp", "./img/food/bagel_wheat-l.webp", "./img/food/baghrir-s.webp", "./img/food/baghrir-l.webp",
               "./img/food/bagilla_dihin-s.webp", "./img/food/bagilla_dihin-l.webp", "./img/food/baguette-s.webp", "./img/food/baguette-l.webp",
               "./img/food/baked_beans-s.webp", "./img/food/baked_beans-l.webp", "./img/food/baklava-s.webp", "./img/food/baklava-l.webp",
               "./img/food/baladi-s.webp", "./img/food/baladi-l.webp", "./img/food/balah_el_sham-s.webp", "./img/food/balah_el_sham-l.webp",
               "./img/food/balaleet-s.webp", "./img/food/balaleet-l.webp", "./img/food/balila_hummus-s.webp", "./img/food/balila_hummus-l.webp",
               "./img/food/bamia_meat-s.webp", "./img/food/bamia_meat-l.webp", "./img/food/banana-s.webp", "./img/food/banana-l.webp",
               "./img/food/banana_chips-s.webp", "./img/food/banana_chips-l.webp", "./img/food/banana_green-s.webp", "./img/food/banana_green-l.webp",
               "./img/food/barazek-s.webp", "./img/food/barazek-l.webp", "./img/food/barley_ck-s.webp", "./img/food/barley_ck-l.webp",
               "./img/food/basbousa-s.webp", "./img/food/basbousa-l.webp", "./img/food/basbousa_cream-s.webp", "./img/food/basbousa_cream-l.webp",
               "./img/food/basmati_rice_dry-s.webp", "./img/food/basmati_rice_dry-l.webp", "./img/food/basterma-s.webp", "./img/food/basterma-l.webp",
               "./img/food/basterma_sandwich-s.webp", "./img/food/basterma_sandwich-l.webp", "./img/food/batata_harra-s.webp", "./img/food/batata_harra-l.webp",
               "./img/food/batates_ferakh-s.webp", "./img/food/batates_ferakh-l.webp", "./img/food/batates_forn-s.webp", "./img/food/batates_forn-l.webp",
               "./img/food/batates_stew-s.webp", "./img/food/batates_stew-l.webp", "./img/food/bataw-s.webp", "./img/food/bataw-l.webp",
               "./img/food/batheeth-s.webp", "./img/food/batheeth-l.webp", "./img/food/bazeen-s.webp", "./img/food/bazeen-l.webp",
               "./img/food/bazella-s.webp", "./img/food/bazella-l.webp", "./img/food/bbq_sauce-s.webp", "./img/food/bbq_sauce-l.webp",
               "./img/food/bcaa-s.webp", "./img/food/bcaa-l.webp", "./img/food/bean_sprouts-s.webp", "./img/food/bean_sprouts-l.webp",
               "./img/food/beans_white-s.webp", "./img/food/beans_white-l.webp", "./img/food/beef_brisket-s.webp", "./img/food/beef_brisket-l.webp",
               "./img/food/beef_broccoli-s.webp", "./img/food/beef_broccoli-l.webp", "./img/food/beef_burrito-s.webp", "./img/food/beef_burrito-l.webp",
               "./img/food/beef_curry-s.webp", "./img/food/beef_curry-l.webp", "./img/food/beef_jerky-s.webp", "./img/food/beef_jerky-l.webp",
               "./img/food/beef_kabob_veg-s.webp", "./img/food/beef_kabob_veg-l.webp", "./img/food/beef_lean-s.webp", "./img/food/beef_lean-l.webp",
               "./img/food/beef_lean_ck-s.webp", "./img/food/beef_lean_ck-l.webp", "./img/food/beef_liver-s.webp", "./img/food/beef_liver-l.webp",
               "./img/food/beef_mince_lean-s.webp", "./img/food/beef_mince_lean-l.webp", "./img/food/beef_mince_reg-s.webp", "./img/food/beef_mince_reg-l.webp",
               "./img/food/beef_ribs-s.webp", "./img/food/beef_ribs-l.webp", "./img/food/beef_shank-s.webp", "./img/food/beef_shank-l.webp",
               "./img/food/beef_steak-s.webp", "./img/food/beef_steak-l.webp", "./img/food/beef_stew_meat-s.webp", "./img/food/beef_stew_meat-l.webp",
               "./img/food/beef_stroganoff-s.webp", "./img/food/beef_stroganoff-l.webp", "./img/food/beef_tenderloin_raw-s.webp", "./img/food/beef_tenderloin_raw-l.webp",
               "./img/food/beetroot-s.webp", "./img/food/beetroot-l.webp", "./img/food/belila-s.webp", "./img/food/belila-l.webp",
               "./img/food/besara-s.webp", "./img/food/besara-l.webp", "./img/food/besarah_dip-s.webp", "./img/food/besarah_dip-l.webp",
               "./img/food/bibimbap-s.webp", "./img/food/bibimbap-l.webp", "./img/food/bint_sahn-s.webp", "./img/food/bint_sahn-l.webp",
               "./img/food/biryani_iraqi-s.webp", "./img/food/biryani_iraqi-l.webp", "./img/food/biscuit_choc-s.webp", "./img/food/biscuit_choc-l.webp",
               "./img/food/biscuits_plain-s.webp", "./img/food/biscuits_plain-l.webp", "./img/food/black_beans-s.webp", "./img/food/black_beans-l.webp",
               "./img/food/black_eyed_peas_cooked-s.webp", "./img/food/black_eyed_peas_cooked-l.webp", "./img/food/blackberry-s.webp", "./img/food/blackberry-l.webp",
               "./img/food/blue_cheese-s.webp", "./img/food/blue_cheese-l.webp", "./img/food/blueberries-s.webp", "./img/food/blueberries-l.webp",
               "./img/food/bok_choy-s.webp", "./img/food/bok_choy-l.webp", "./img/food/bolognese-s.webp", "./img/food/bolognese-l.webp",
               "./img/food/borek-s.webp", "./img/food/borek-l.webp", "./img/food/bran_flakes-s.webp", "./img/food/bran_flakes-l.webp",
               "./img/food/brazil_nuts-s.webp", "./img/food/brazil_nuts-l.webp", "./img/food/bread_wholegrain-s.webp", "./img/food/bread_wholegrain-l.webp",
               "./img/food/breadcrumbs-s.webp", "./img/food/breadcrumbs-l.webp", "./img/food/breakfast_plate-s.webp", "./img/food/breakfast_plate-l.webp",
               "./img/food/brie-s.webp", "./img/food/brie-l.webp", "./img/food/brik-s.webp", "./img/food/brik-l.webp",
               "./img/food/brioche-s.webp", "./img/food/brioche-l.webp", "./img/food/briouat-s.webp", "./img/food/briouat-l.webp",
               "./img/food/broccoli-s.webp", "./img/food/broccoli-l.webp", "./img/food/broccoli_ck-s.webp", "./img/food/broccoli_ck-l.webp",
               "./img/food/brown_rice-s.webp", "./img/food/brown_rice-l.webp", "./img/food/brown_rice_dry-s.webp", "./img/food/brown_rice_dry-l.webp",
               "./img/food/brown_sugar-s.webp", "./img/food/brown_sugar-l.webp", "./img/food/brown_toast-s.webp", "./img/food/brown_toast-l.webp",
               "./img/food/brownie-s.webp", "./img/food/brownie-l.webp", "./img/food/brussels_sprouts-s.webp", "./img/food/brussels_sprouts-l.webp",
               "./img/food/buckwheat_ck-s.webp", "./img/food/buckwheat_ck-l.webp", "./img/food/bukhari_rice-s.webp", "./img/food/bukhari_rice-l.webp",
               "./img/food/bulgur-s.webp", "./img/food/bulgur-l.webp", "./img/food/bulgur_dry-s.webp", "./img/food/bulgur_dry-l.webp",
               "./img/food/burger-s.webp", "./img/food/burger-l.webp", "./img/food/burger_bun-s.webp", "./img/food/burger_bun-l.webp",
               "./img/food/burghul_bdfeen-s.webp", "./img/food/burghul_bdfeen-l.webp", "./img/food/burghul_tomato-s.webp", "./img/food/burghul_tomato-l.webp",
               "./img/food/burma-s.webp", "./img/food/burma-l.webp", "./img/food/butter-s.webp", "./img/food/butter-l.webp",
               "./img/food/butter_chicken-s.webp", "./img/food/butter_chicken-l.webp", "./img/food/buttermilk-s.webp", "./img/food/buttermilk-l.webp",
               "./img/food/butternut-s.webp", "./img/food/butternut-l.webp", "./img/food/cabbage-s.webp", "./img/food/cabbage-l.webp",
               "./img/food/cabbage_red-s.webp", "./img/food/cabbage_red-l.webp", "./img/food/caesar_dressing-s.webp", "./img/food/caesar_dressing-l.webp",
               "./img/food/caesar_salad-s.webp", "./img/food/caesar_salad-l.webp", "./img/food/cake_plain-s.webp", "./img/food/cake_plain-l.webp",
               "./img/food/calamari-s.webp", "./img/food/calamari-l.webp", "./img/food/calcium-s.webp", "./img/food/calcium-l.webp",
               "./img/food/california_roll-s.webp", "./img/food/california_roll-l.webp", "./img/food/camel_meat-s.webp", "./img/food/camel_meat-l.webp",
               "./img/food/camel_milk-s.webp", "./img/food/camel_milk-l.webp", "./img/food/cantaloupe-s.webp", "./img/food/cantaloupe-l.webp",
               "./img/food/cappuccino-s.webp", "./img/food/cappuccino-l.webp", "./img/food/carbonara-s.webp", "./img/food/carbonara-l.webp",
               "./img/food/carrot_ck-s.webp", "./img/food/carrot_ck-l.webp", "./img/food/carrot_juice-s.webp", "./img/food/carrot_juice-l.webp",
               "./img/food/carrots_raw-s.webp", "./img/food/carrots_raw-l.webp", "./img/food/cashew_butter-s.webp", "./img/food/cashew_butter-l.webp",
               "./img/food/cashews-s.webp", "./img/food/cashews-l.webp", "./img/food/catfish_ck-s.webp", "./img/food/catfish_ck-l.webp",
               "./img/food/cauliflower-s.webp", "./img/food/cauliflower-l.webp", "./img/food/cauliflower_fried-s.webp", "./img/food/cauliflower_fried-l.webp",
               "./img/food/celery-s.webp", "./img/food/celery-l.webp", "./img/food/cereal_bar-s.webp", "./img/food/cereal_bar-l.webp",
               "./img/food/chakhchoukha-s.webp", "./img/food/chakhchoukha-l.webp", "./img/food/chana_masala-s.webp", "./img/food/chana_masala-l.webp",
               "./img/food/charcoal_chicken-s.webp", "./img/food/charcoal_chicken-l.webp", "./img/food/chard-s.webp", "./img/food/chard-l.webp",
               "./img/food/chebab-s.webp", "./img/food/chebab-l.webp", "./img/food/chebakia-s.webp", "./img/food/chebakia-l.webp",
               "./img/food/cheddar-s.webp", "./img/food/cheddar-l.webp", "./img/food/cheese_pie-s.webp", "./img/food/cheese_pie-l.webp",
               "./img/food/cheese_sandwich-s.webp", "./img/food/cheese_sandwich-l.webp", "./img/food/cheesecake-s.webp", "./img/food/cheesecake-l.webp",
               "./img/food/cherry-s.webp", "./img/food/cherry-l.webp", "./img/food/chewing_gum-s.webp", "./img/food/chewing_gum-l.webp",
               "./img/food/chia-s.webp", "./img/food/chia-l.webp", "./img/food/chicken_biryani-s.webp", "./img/food/chicken_biryani-l.webp",
               "./img/food/chicken_breast-s.webp", "./img/food/chicken_breast-l.webp", "./img/food/chicken_breast_ck-s.webp", "./img/food/chicken_breast_ck-l.webp",
               "./img/food/chicken_burger-s.webp", "./img/food/chicken_burger-l.webp", "./img/food/chicken_curry-s.webp", "./img/food/chicken_curry-l.webp",
               "./img/food/chicken_drumstick-s.webp", "./img/food/chicken_drumstick-l.webp", "./img/food/chicken_enchilada-s.webp", "./img/food/chicken_enchilada-l.webp",
               "./img/food/chicken_fajitas-s.webp", "./img/food/chicken_fajitas-l.webp", "./img/food/chicken_fattah-s.webp", "./img/food/chicken_fattah-l.webp",
               "./img/food/chicken_gizzard-s.webp", "./img/food/chicken_gizzard-l.webp", "./img/food/chicken_heart-s.webp", "./img/food/chicken_heart-l.webp",
               "./img/food/chicken_kabob_veg-s.webp", "./img/food/chicken_kabob_veg-l.webp", "./img/food/chicken_korma-s.webp", "./img/food/chicken_korma-l.webp",
               "./img/food/chicken_liver-s.webp", "./img/food/chicken_liver-l.webp", "./img/food/chicken_mince-s.webp", "./img/food/chicken_mince-l.webp",
               "./img/food/chicken_nuggets-s.webp", "./img/food/chicken_nuggets-l.webp", "./img/food/chicken_parmigiana-s.webp", "./img/food/chicken_parmigiana-l.webp",
               "./img/food/chicken_satay-s.webp", "./img/food/chicken_satay-l.webp", "./img/food/chicken_shish-s.webp", "./img/food/chicken_shish-l.webp",
               "./img/food/chicken_soup-s.webp", "./img/food/chicken_soup-l.webp", "./img/food/chicken_tacos-s.webp", "./img/food/chicken_tacos-l.webp",
               "./img/food/chicken_tagine-s.webp", "./img/food/chicken_tagine-l.webp", "./img/food/chicken_thigh-s.webp", "./img/food/chicken_thigh-l.webp",
               "./img/food/chicken_thigh_ck-s.webp", "./img/food/chicken_thigh_ck-l.webp", "./img/food/chicken_tikka_masala-s.webp", "./img/food/chicken_tikka_masala-l.webp",
               "./img/food/chicken_whole_roast-s.webp", "./img/food/chicken_whole_roast-l.webp", "./img/food/chicken_wing-s.webp", "./img/food/chicken_wing-l.webp",
               "./img/food/chicken_with_skin-s.webp", "./img/food/chicken_with_skin-l.webp", "./img/food/chickpea-s.webp", "./img/food/chickpea-l.webp",
               "./img/food/chickpea_roasted-s.webp", "./img/food/chickpea_roasted-l.webp", "./img/food/chickpeas_dry-s.webp", "./img/food/chickpeas_dry-l.webp",
               "./img/food/chili-s.webp", "./img/food/chili-l.webp", "./img/food/chilli_con_carne-s.webp", "./img/food/chilli_con_carne-l.webp",
               "./img/food/chocolate_dark-s.webp", "./img/food/chocolate_dark-l.webp", "./img/food/chocolate_milk_bar-s.webp", "./img/food/chocolate_milk_bar-l.webp",
               "./img/food/chorba_frik-s.webp", "./img/food/chorba_frik-l.webp", "./img/food/chow_mein-s.webp", "./img/food/chow_mein-l.webp",
               "./img/food/churros-s.webp", "./img/food/churros-l.webp", "./img/food/cinnamon_drink-s.webp", "./img/food/cinnamon_drink-l.webp",
               "./img/food/cinnamon_roll-s.webp", "./img/food/cinnamon_roll-l.webp", "./img/food/clams_gandofli-s.webp", "./img/food/clams_gandofli-l.webp",
               "./img/food/club_sandwich-s.webp", "./img/food/club_sandwich-l.webp", "./img/food/cocoa_powder-s.webp", "./img/food/cocoa_powder-l.webp",
               "./img/food/coconut-s.webp", "./img/food/coconut-l.webp", "./img/food/coconut_dry-s.webp", "./img/food/coconut_dry-l.webp",
               "./img/food/coconut_milk-s.webp", "./img/food/coconut_milk-l.webp", "./img/food/coconut_oil-s.webp", "./img/food/coconut_oil-l.webp",
               "./img/food/coconut_water-s.webp", "./img/food/coconut_water-l.webp", "./img/food/cod-s.webp", "./img/food/cod-l.webp",
               "./img/food/cod_ck-s.webp", "./img/food/cod_ck-l.webp", "./img/food/coffee-s.webp", "./img/food/coffee-l.webp",
               "./img/food/coffee_3in1-s.webp", "./img/food/coffee_3in1-l.webp", "./img/food/coffee_milk-s.webp", "./img/food/coffee_milk-l.webp",
               "./img/food/cola-s.webp", "./img/food/cola-l.webp", "./img/food/coleslaw-s.webp", "./img/food/coleslaw-l.webp",
               "./img/food/collagen-s.webp", "./img/food/collagen-l.webp", "./img/food/condensed_milk-s.webp", "./img/food/condensed_milk-l.webp",
               "./img/food/coriander-s.webp", "./img/food/coriander-l.webp", "./img/food/corn_boiled-s.webp", "./img/food/corn_boiled-l.webp",
               "./img/food/corn_flakes-s.webp", "./img/food/corn_flakes-l.webp", "./img/food/corn_oil-s.webp", "./img/food/corn_oil-l.webp",
               "./img/food/corn_tortilla-s.webp", "./img/food/corn_tortilla-l.webp", "./img/food/cornflakes-s.webp", "./img/food/cornflakes-l.webp",
               "./img/food/cornstarch-s.webp", "./img/food/cornstarch-l.webp", "./img/food/cottage-s.webp", "./img/food/cottage-l.webp",
               "./img/food/courgette-s.webp", "./img/food/courgette-l.webp", "./img/food/couscous-s.webp", "./img/food/couscous-l.webp",
               "./img/food/couscous_dry-s.webp", "./img/food/couscous_dry-l.webp", "./img/food/couscous_lamb-s.webp", "./img/food/couscous_lamb-l.webp",
               "./img/food/couscous_sweet-s.webp", "./img/food/couscous_sweet-l.webp", "./img/food/couscous_tfaya-s.webp", "./img/food/couscous_tfaya-l.webp",
               "./img/food/crab-s.webp", "./img/food/crab-l.webp", "./img/food/crackers-s.webp", "./img/food/crackers-l.webp",
               "./img/food/cranberries_dry-s.webp", "./img/food/cranberries_dry-l.webp", "./img/food/cream-s.webp", "./img/food/cream-l.webp",
               "./img/food/cream_cheese-s.webp", "./img/food/cream_cheese-l.webp", "./img/food/cream_soup-s.webp", "./img/food/cream_soup-l.webp",
               "./img/food/creatine-s.webp", "./img/food/creatine-l.webp", "./img/food/creme_brulee-s.webp", "./img/food/creme_brulee-l.webp",
               "./img/food/creme_caramel-s.webp", "./img/food/creme_caramel-l.webp", "./img/food/crepe-s.webp", "./img/food/crepe-l.webp",
               "./img/food/crisps-s.webp", "./img/food/crisps-l.webp", "./img/food/croissant-s.webp", "./img/food/croissant-l.webp",
               "./img/food/croissant_choc-s.webp", "./img/food/croissant_choc-l.webp", "./img/food/croissant_pack-s.webp", "./img/food/croissant_pack-l.webp",
               "./img/food/cucumber-s.webp", "./img/food/cucumber-l.webp", "./img/food/cucumber_pickle-s.webp", "./img/food/cucumber_pickle-l.webp",
               "./img/food/custard_apple-s.webp", "./img/food/custard_apple-l.webp", "./img/food/dal-s.webp", "./img/food/dal-l.webp",
               "./img/food/dates-s.webp", "./img/food/dates-l.webp", "./img/food/dates_fresh-s.webp", "./img/food/dates_fresh-l.webp",
               "./img/food/dates_stuffed-s.webp", "./img/food/dates_stuffed-l.webp", "./img/food/dill-s.webp", "./img/food/dill-l.webp",
               "./img/food/dolma_iraqi-s.webp", "./img/food/dolma_iraqi-l.webp", "./img/food/doner_kebab-s.webp", "./img/food/doner_kebab-l.webp",
               "./img/food/donut-s.webp", "./img/food/donut-l.webp", "./img/food/dragon_fruit-s.webp", "./img/food/dragon_fruit-l.webp",
               "./img/food/duck_ck-s.webp", "./img/food/duck_ck-l.webp", "./img/food/duck_egg-s.webp", "./img/food/duck_egg-l.webp",
               "./img/food/dukkah-s.webp", "./img/food/dukkah-l.webp", "./img/food/dukkah_bread-s.webp", "./img/food/dukkah_bread-l.webp",
               "./img/food/eclair-s.webp", "./img/food/eclair-l.webp", "./img/food/edam-s.webp", "./img/food/edam-l.webp",
               "./img/food/edamame-s.webp", "./img/food/edamame-l.webp", "./img/food/egg-s.webp", "./img/food/egg-l.webp",
               "./img/food/egg_boiled-s.webp", "./img/food/egg_boiled-l.webp", "./img/food/egg_drop_soup-s.webp", "./img/food/egg_drop_soup-l.webp",
               "./img/food/egg_fried-s.webp", "./img/food/egg_fried-l.webp", "./img/food/egg_fried_rice-s.webp", "./img/food/egg_fried_rice-l.webp",
               "./img/food/egg_roll_chicken-s.webp", "./img/food/egg_roll_chicken-l.webp", "./img/food/egg_sandwich-s.webp", "./img/food/egg_sandwich-l.webp",
               "./img/food/egg_scrambled-s.webp", "./img/food/egg_scrambled-l.webp", "./img/food/egg_white-s.webp", "./img/food/egg_white-l.webp",
               "./img/food/egg_white_ck-s.webp", "./img/food/egg_white_ck-l.webp", "./img/food/egg_yolk-s.webp", "./img/food/egg_yolk-l.webp",
               "./img/food/eggah-s.webp", "./img/food/eggah-l.webp", "./img/food/eggs_basterma-s.webp", "./img/food/eggs_basterma-l.webp",
               "./img/food/eggs_dates-s.webp", "./img/food/eggs_dates-l.webp", "./img/food/electrolytes-s.webp", "./img/food/electrolytes-l.webp",
               "./img/food/empanada_beef-s.webp", "./img/food/empanada_beef-l.webp", "./img/food/energy_drink-s.webp", "./img/food/energy_drink-l.webp",
               "./img/food/english_muffin-s.webp", "./img/food/english_muffin-l.webp", "./img/food/erk_soos-s.webp", "./img/food/erk_soos-l.webp",
               "./img/food/eshta-s.webp", "./img/food/eshta-l.webp", "./img/food/espresso-s.webp", "./img/food/espresso-l.webp",
               "./img/food/evaporated_milk-s.webp", "./img/food/evaporated_milk-l.webp", "./img/food/fahsa-s.webp", "./img/food/fahsa-l.webp",
               "./img/food/falafel_plate-s.webp", "./img/food/falafel_plate-l.webp", "./img/food/falafel_sandwich-s.webp", "./img/food/falafel_sandwich-l.webp",
               "./img/food/fasolia_khadra-s.webp", "./img/food/fasolia_khadra-l.webp", "./img/food/fasolia_stew-s.webp", "./img/food/fasolia_stew-l.webp",
               "./img/food/fatayer_cheese-s.webp", "./img/food/fatayer_cheese-l.webp", "./img/food/fatayer_spinach-s.webp", "./img/food/fatayer_spinach-l.webp",
               "./img/food/fatta-s.webp", "./img/food/fatta-l.webp", "./img/food/fatteh_hummus-s.webp", "./img/food/fatteh_hummus-l.webp",
               "./img/food/fattet_makdous-s.webp", "./img/food/fattet_makdous-l.webp", "./img/food/fattoush-s.webp", "./img/food/fattoush-l.webp",
               "./img/food/fava_dry-s.webp", "./img/food/fava_dry-l.webp", "./img/food/fennel-s.webp", "./img/food/fennel-l.webp",
               "./img/food/fenugreek-s.webp", "./img/food/fenugreek-l.webp", "./img/food/ferakh_pane-s.webp", "./img/food/ferakh_pane-l.webp",
               "./img/food/fesikh-s.webp", "./img/food/fesikh-l.webp", "./img/food/feta-s.webp", "./img/food/feta-l.webp",
               "./img/food/feteer_cheese-s.webp", "./img/food/feteer_cheese-l.webp", "./img/food/feteer_honey-s.webp", "./img/food/feteer_honey-l.webp",
               "./img/food/feteer_sweet-s.webp", "./img/food/feteer_sweet-l.webp", "./img/food/figs-s.webp", "./img/food/figs-l.webp",
               "./img/food/figs_dry-s.webp", "./img/food/figs_dry-l.webp", "./img/food/fino-s.webp", "./img/food/fino-l.webp",
               "./img/food/fish_and_chips-s.webp", "./img/food/fish_and_chips-l.webp", "./img/food/fish_fingers-s.webp", "./img/food/fish_fingers-l.webp",
               "./img/food/fish_fried-s.webp", "./img/food/fish_fried-l.webp", "./img/food/fish_potato_tray-s.webp", "./img/food/fish_potato_tray-l.webp",
               "./img/food/fish_sayadeya-s.webp", "./img/food/fish_sayadeya-l.webp", "./img/food/flaxseed-s.webp", "./img/food/flaxseed-l.webp",
               "./img/food/flour_white-s.webp", "./img/food/flour_white-l.webp", "./img/food/flour_whole-s.webp", "./img/food/flour_whole-l.webp",
               "./img/food/focaccia-s.webp", "./img/food/focaccia-l.webp", "./img/food/foleya-s.webp", "./img/food/foleya-l.webp",
               "./img/food/freekeh-s.webp", "./img/food/freekeh-l.webp", "./img/food/freekeh_chicken-s.webp", "./img/food/freekeh_chicken-l.webp",
               "./img/food/french_onion_soup-s.webp", "./img/food/french_onion_soup-l.webp", "./img/food/french_toast-s.webp", "./img/food/french_toast-l.webp",
               "./img/food/fried_brain_mokh-s.webp", "./img/food/fried_brain_mokh-l.webp", "./img/food/fried_chicken-s.webp", "./img/food/fried_chicken-l.webp",
               "./img/food/fries-s.webp", "./img/food/fries-l.webp", "./img/food/fries_sandwich-s.webp", "./img/food/fries_sandwich-l.webp",
               "./img/food/frozen_yogurt-s.webp", "./img/food/frozen_yogurt-l.webp", "./img/food/fruit_salad-s.webp", "./img/food/fruit_salad-l.webp",
               "./img/food/fteer-s.webp", "./img/food/fteer-l.webp", "./img/food/ful-s.webp", "./img/food/ful-l.webp",
               "./img/food/ful_egg-s.webp", "./img/food/ful_egg-l.webp", "./img/food/ful_sandwich-s.webp", "./img/food/ful_sandwich-l.webp",
               "./img/food/ful_tomato-s.webp", "./img/food/ful_tomato-l.webp", "./img/food/ful_zeit-s.webp", "./img/food/ful_zeit-l.webp",
               "./img/food/garlic-s.webp", "./img/food/garlic-l.webp", "./img/food/gazpacho-s.webp", "./img/food/gazpacho-l.webp",
               "./img/food/gebna_2adima-s.webp", "./img/food/gebna_2adima-l.webp", "./img/food/gebna_areesh-s.webp", "./img/food/gebna_areesh-l.webp",
               "./img/food/gebna_talaga-s.webp", "./img/food/gebna_talaga-l.webp", "./img/food/gebna_tomato-s.webp", "./img/food/gebna_tomato-l.webp",
               "./img/food/gelato-s.webp", "./img/food/gelato-l.webp", "./img/food/general_tso-s.webp", "./img/food/general_tso-l.webp",
               "./img/food/gers_ogaily-s.webp", "./img/food/gers_ogaily-l.webp", "./img/food/ghee-s.webp", "./img/food/ghee-l.webp",
               "./img/food/ghorayeba-s.webp", "./img/food/ghorayeba-l.webp", "./img/food/ghormeh_sabzi-s.webp", "./img/food/ghormeh_sabzi-l.webp",
               "./img/food/ginger-s.webp", "./img/food/ginger-l.webp", "./img/food/gnocchi-s.webp", "./img/food/gnocchi-l.webp",
               "./img/food/goat_cheese-s.webp", "./img/food/goat_cheese-l.webp", "./img/food/goat_meat_cooked-s.webp", "./img/food/goat_meat_cooked-l.webp",
               "./img/food/goat_milk-s.webp", "./img/food/goat_milk-l.webp", "./img/food/gouda-s.webp", "./img/food/gouda-l.webp",
               "./img/food/goulash_cheese-s.webp", "./img/food/goulash_cheese-l.webp", "./img/food/goulash_meat-s.webp", "./img/food/goulash_meat-l.webp",
               "./img/food/gozleme-s.webp", "./img/food/gozleme-l.webp", "./img/food/granola-s.webp", "./img/food/granola-l.webp",
               "./img/food/granola_bar-s.webp", "./img/food/granola_bar-l.webp", "./img/food/grape_juice-s.webp", "./img/food/grape_juice-l.webp",
               "./img/food/grapefruit-s.webp", "./img/food/grapefruit-l.webp", "./img/food/grapes-s.webp", "./img/food/grapes-l.webp",
               "./img/food/greek_salad-s.webp", "./img/food/greek_salad-l.webp", "./img/food/greek_yog-s.webp", "./img/food/greek_yog-l.webp",
               "./img/food/greek_yogurt_2-s.webp", "./img/food/greek_yogurt_2-l.webp", "./img/food/green_beans-s.webp", "./img/food/green_beans-l.webp",
               "./img/food/green_peas-s.webp", "./img/food/green_peas-l.webp", "./img/food/green_tea-s.webp", "./img/food/green_tea-l.webp",
               "./img/food/grilled_mullet_bouri-s.webp", "./img/food/grilled_mullet_bouri-l.webp", "./img/food/grilled_platter-s.webp", "./img/food/grilled_platter-l.webp",
               "./img/food/guacamole-s.webp", "./img/food/guacamole-l.webp", "./img/food/guava-s.webp", "./img/food/guava-l.webp",
               "./img/food/guava_juice-s.webp", "./img/food/guava_juice-l.webp", "./img/food/gulab_jamun-s.webp", "./img/food/gulab_jamun-l.webp",
               "./img/food/gurasa-s.webp", "./img/food/gurasa-l.webp", "./img/food/gyros-s.webp", "./img/food/gyros-l.webp",
               "./img/food/halawa-s.webp", "./img/food/halawa-l.webp", "./img/food/halawet_jibn-s.webp", "./img/food/halawet_jibn-l.webp",
               "./img/food/halawet_semid-s.webp", "./img/food/halawet_semid-l.webp", "./img/food/halloumi-s.webp", "./img/food/halloumi-l.webp",
               "./img/food/ham_slice-s.webp", "./img/food/ham_slice-l.webp", "./img/food/harankash-s.webp", "./img/food/harankash-l.webp",
               "./img/food/harcha-s.webp", "./img/food/harcha-l.webp", "./img/food/harees-s.webp", "./img/food/harees-l.webp",
               "./img/food/harira-s.webp", "./img/food/harira-l.webp", "./img/food/harissa-s.webp", "./img/food/harissa-l.webp",
               "./img/food/hash_browns-s.webp", "./img/food/hash_browns-l.webp", "./img/food/hawawshi-s.webp", "./img/food/hawawshi-l.webp",
               "./img/food/hazelnuts-s.webp", "./img/food/hazelnuts-l.webp", "./img/food/hemp_seeds-s.webp", "./img/food/hemp_seeds-l.webp",
               "./img/food/hindbeh-s.webp", "./img/food/hindbeh-l.webp", "./img/food/hommoseya-s.webp", "./img/food/hommoseya-l.webp",
               "./img/food/honey-s.webp", "./img/food/honey-l.webp", "./img/food/hot_chocolate-s.webp", "./img/food/hot_chocolate-l.webp",
               "./img/food/hot_dog-s.webp", "./img/food/hot_dog-l.webp", "./img/food/hot_sauce-s.webp", "./img/food/hot_sauce-l.webp",
               "./img/food/hot_sour_soup-s.webp", "./img/food/hot_sour_soup-l.webp", "./img/food/hummus_dip-s.webp", "./img/food/hummus_dip-l.webp",
               "./img/food/hummus_sham-s.webp", "./img/food/hummus_sham-l.webp", "./img/food/ice_cream-s.webp", "./img/food/ice_cream-l.webp",
               "./img/food/iced_tea-s.webp", "./img/food/iced_tea-l.webp", "./img/food/idli-s.webp", "./img/food/idli-l.webp",
               "./img/food/injera-s.webp", "./img/food/injera-l.webp", "./img/food/iron-s.webp", "./img/food/iron-l.webp",
               "./img/food/iskender-s.webp", "./img/food/iskender-l.webp", "./img/food/istanbouli-s.webp", "./img/food/istanbouli-l.webp",
               "./img/food/jackfruit-s.webp", "./img/food/jackfruit-l.webp", "./img/food/jalapeno-s.webp", "./img/food/jalapeno-l.webp",
               "./img/food/jam-s.webp", "./img/food/jam-l.webp", "./img/food/jareesh-s.webp", "./img/food/jareesh-l.webp",
               "./img/food/jelly_dessert-s.webp", "./img/food/jelly_dessert-l.webp", "./img/food/jerusalem_artichoke-s.webp", "./img/food/jerusalem_artichoke-l.webp",
               "./img/food/jollof_rice-s.webp", "./img/food/jollof_rice-l.webp", "./img/food/joojeh-s.webp", "./img/food/joojeh-l.webp",
               "./img/food/kaab_ghzal-s.webp", "./img/food/kaab_ghzal-l.webp", "./img/food/kaak_quds-s.webp", "./img/food/kaak_quds-l.webp",
               "./img/food/kabab_halla-s.webp", "./img/food/kabab_halla-l.webp", "./img/food/kabsa-s.webp", "./img/food/kabsa-l.webp",
               "./img/food/kabsa_lamb-s.webp", "./img/food/kabsa_lamb-l.webp", "./img/food/kafteji-s.webp", "./img/food/kafteji-l.webp",
               "./img/food/kahk-s.webp", "./img/food/kahk-l.webp", "./img/food/kale-s.webp", "./img/food/kale-l.webp",
               "./img/food/kamouneya-s.webp", "./img/food/kamouneya-l.webp", "./img/food/karak_tea-s.webp", "./img/food/karak_tea-l.webp",
               "./img/food/karkade-s.webp", "./img/food/karkade-l.webp", "./img/food/kaware3-s.webp", "./img/food/kaware3-l.webp",
               "./img/food/kebab-s.webp", "./img/food/kebab-l.webp", "./img/food/kebda_eskandarani-s.webp", "./img/food/kebda_eskandarani-l.webp",
               "./img/food/kefir-s.webp", "./img/food/kefir-l.webp", "./img/food/kefta_tagine-s.webp", "./img/food/kefta_tagine-l.webp",
               "./img/food/keshk_almazeya-s.webp", "./img/food/keshk_almazeya-l.webp", "./img/food/ketchup-s.webp", "./img/food/ketchup-l.webp",
               "./img/food/khabeesa-s.webp", "./img/food/khabeesa-l.webp", "./img/food/khanfaroosh-s.webp", "./img/food/khanfaroosh-l.webp",
               "./img/food/kharroub-s.webp", "./img/food/kharroub-l.webp", "./img/food/khoshaf-s.webp", "./img/food/khoshaf-l.webp",
               "./img/food/khubz_tannour-s.webp", "./img/food/khubz_tannour-l.webp", "./img/food/kibbeh-s.webp", "./img/food/kibbeh-l.webp",
               "./img/food/kibbeh_labanieh-s.webp", "./img/food/kibbeh_labanieh-l.webp", "./img/food/kibbeh_nayyeh-s.webp", "./img/food/kibbeh_nayyeh-l.webp",
               "./img/food/kidney_beans-s.webp", "./img/food/kidney_beans-l.webp", "./img/food/kimchi-s.webp", "./img/food/kimchi-l.webp",
               "./img/food/kiri-s.webp", "./img/food/kiri-l.webp", "./img/food/kishk-s.webp", "./img/food/kishk-l.webp",
               "./img/food/kisra-s.webp", "./img/food/kisra-l.webp", "./img/food/kiwi-s.webp", "./img/food/kiwi-l.webp",
               "./img/food/kleicha-s.webp", "./img/food/kleicha-l.webp", "./img/food/kobeba_tray-s.webp", "./img/food/kobeba_tray-l.webp",
               "./img/food/kofta-s.webp", "./img/food/kofta-l.webp", "./img/food/kofta_batates-s.webp", "./img/food/kofta_batates-l.webp",
               "./img/food/kofta_dawood-s.webp", "./img/food/kofta_dawood-l.webp", "./img/food/kofta_roz-s.webp", "./img/food/kofta_roz-l.webp",
               "./img/food/kofta_tahina-s.webp", "./img/food/kofta_tahina-l.webp", "./img/food/kombucha-s.webp", "./img/food/kombucha-l.webp",
               "./img/food/konafa-s.webp", "./img/food/konafa-l.webp", "./img/food/konafa_mango-s.webp", "./img/food/konafa_mango-l.webp",
               "./img/food/koshari-s.webp", "./img/food/koshari-l.webp", "./img/food/koshari_yellow-s.webp", "./img/food/koshari_yellow-l.webp",
               "./img/food/kubba_mosul-s.webp", "./img/food/kubba_mosul-l.webp", "./img/food/kubba_shwandar-s.webp", "./img/food/kubba_shwandar-l.webp",
               "./img/food/kunafa_eshta-s.webp", "./img/food/kunafa_eshta-l.webp", "./img/food/kunafa_nabulsieh-s.webp", "./img/food/kunafa_nabulsieh-l.webp",
               "./img/food/kung_pao_chicken-s.webp", "./img/food/kung_pao_chicken-l.webp", "./img/food/laban_immo-s.webp", "./img/food/laban_immo-l.webp",
               "./img/food/laban_rayeb-s.webp", "./img/food/laban_rayeb-l.webp", "./img/food/lablabi-s.webp", "./img/food/lablabi-l.webp",
               "./img/food/labneh-s.webp", "./img/food/labneh-l.webp", "./img/food/lactose_free_milk-s.webp", "./img/food/lactose_free_milk-l.webp",
               "./img/food/lahmacun-s.webp", "./img/food/lahmacun-l.webp", "./img/food/lamb_biryani-s.webp", "./img/food/lamb_biryani-l.webp",
               "./img/food/lamb_chop-s.webp", "./img/food/lamb_chop-l.webp", "./img/food/lamb_ck-s.webp", "./img/food/lamb_ck-l.webp",
               "./img/food/lamb_leg-s.webp", "./img/food/lamb_leg-l.webp", "./img/food/lamb_liver-s.webp", "./img/food/lamb_liver-l.webp",
               "./img/food/lamb_mince-s.webp", "./img/food/lamb_mince-l.webp", "./img/food/lamb_raw-s.webp", "./img/food/lamb_raw-l.webp",
               "./img/food/lamb_tagine_prunes-s.webp", "./img/food/lamb_tagine_prunes-l.webp", "./img/food/lasagne-s.webp", "./img/food/lasagne-l.webp",
               "./img/food/latte-s.webp", "./img/food/latte-l.webp", "./img/food/layali_lubnan-s.webp", "./img/food/layali_lubnan-l.webp",
               "./img/food/lean_beef_mince_cooked-s.webp", "./img/food/lean_beef_mince_cooked-l.webp", "./img/food/leek-s.webp", "./img/food/leek-l.webp",
               "./img/food/lemon-s.webp", "./img/food/lemon-l.webp", "./img/food/lemonade-s.webp", "./img/food/lemonade-l.webp",
               "./img/food/lentil_soup-s.webp", "./img/food/lentil_soup-l.webp", "./img/food/lentils-s.webp", "./img/food/lentils-l.webp",
               "./img/food/lentils_dry-s.webp", "./img/food/lentils_dry-l.webp", "./img/food/lentils_yellow-s.webp", "./img/food/lentils_yellow-l.webp",
               "./img/food/lesan_asfour-s.webp", "./img/food/lesan_asfour-l.webp", "./img/food/lettuce-s.webp", "./img/food/lettuce-l.webp",
               "./img/food/light_mozzarella-s.webp", "./img/food/light_mozzarella-l.webp", "./img/food/lime-s.webp", "./img/food/lime-l.webp",
               "./img/food/liver_sandwich-s.webp", "./img/food/liver_sandwich-l.webp", "./img/food/lo_mein-s.webp", "./img/food/lo_mein-l.webp",
               "./img/food/lobster-s.webp", "./img/food/lobster-l.webp", "./img/food/loquat-s.webp", "./img/food/loquat-l.webp",
               "./img/food/loubia_moroccan-s.webp", "./img/food/loubia_moroccan-l.webp", "./img/food/loubieh_zeit-s.webp", "./img/food/loubieh_zeit-l.webp",
               "./img/food/luncheon_meat-s.webp", "./img/food/luncheon_meat-l.webp", "./img/food/lupini-s.webp", "./img/food/lupini-l.webp",
               "./img/food/luqaimat-s.webp", "./img/food/luqaimat-l.webp", "./img/food/lychee-s.webp", "./img/food/lychee-l.webp",
               "./img/food/maamoul-s.webp", "./img/food/maamoul-l.webp", "./img/food/mac_and_cheese-s.webp", "./img/food/mac_and_cheese-l.webp",
               "./img/food/macadamia-s.webp", "./img/food/macadamia-l.webp", "./img/food/macarona_bechamel-s.webp", "./img/food/macarona_bechamel-l.webp",
               "./img/food/macarona_ferakh-s.webp", "./img/food/macarona_ferakh-l.webp", "./img/food/macarona_sauce-s.webp", "./img/food/macarona_sauce-l.webp",
               "./img/food/machboos-s.webp", "./img/food/machboos-l.webp", "./img/food/machboos_fish-s.webp", "./img/food/machboos_fish-l.webp",
               "./img/food/machboos_shrimp-s.webp", "./img/food/machboos_shrimp-l.webp", "./img/food/mackerel-s.webp", "./img/food/mackerel-l.webp",
               "./img/food/madfoon_lamb-s.webp", "./img/food/madfoon_lamb-l.webp", "./img/food/madhbi_chicken-s.webp", "./img/food/madhbi_chicken-l.webp",
               "./img/food/madrouba-s.webp", "./img/food/madrouba-l.webp", "./img/food/mafroukeh-s.webp", "./img/food/mafroukeh-l.webp",
               "./img/food/maghmour-s.webp", "./img/food/maghmour-l.webp", "./img/food/magnesium-s.webp", "./img/food/magnesium-l.webp",
               "./img/food/mahalabia-s.webp", "./img/food/mahalabia-l.webp", "./img/food/mahshi_basal-s.webp", "./img/food/mahshi_basal-l.webp",
               "./img/food/mahshi_batates-s.webp", "./img/food/mahshi_batates-l.webp", "./img/food/mahshi_felfel-s.webp", "./img/food/mahshi_felfel-l.webp",
               "./img/food/mahshi_kousa-s.webp", "./img/food/mahshi_kousa-l.webp", "./img/food/mahshi_kromb-s.webp", "./img/food/mahshi_kromb-l.webp",
               "./img/food/mahshi_mix-s.webp", "./img/food/mahshi_mix-l.webp", "./img/food/mahshi_wara2-s.webp", "./img/food/mahshi_wara2-l.webp",
               "./img/food/makdous-s.webp", "./img/food/makdous-l.webp", "./img/food/makhlama-s.webp", "./img/food/makhlama-l.webp",
               "./img/food/makroudh-s.webp", "./img/food/makroudh-l.webp", "./img/food/malawah-s.webp", "./img/food/malawah-l.webp",
               "./img/food/manakish-s.webp", "./img/food/manakish-l.webp", "./img/food/manakish_cheese-s.webp", "./img/food/manakish_cheese-l.webp",
               "./img/food/mandarin-s.webp", "./img/food/mandarin-l.webp", "./img/food/mandi-s.webp", "./img/food/mandi-l.webp",
               "./img/food/mandi_lamb-s.webp", "./img/food/mandi_lamb-l.webp", "./img/food/mango-s.webp", "./img/food/mango-l.webp",
               "./img/food/mango_dry-s.webp", "./img/food/mango_dry-l.webp", "./img/food/mango_juice-s.webp", "./img/food/mango_juice-l.webp",
               "./img/food/mango_lassi-s.webp", "./img/food/mango_lassi-l.webp", "./img/food/mansaf-s.webp", "./img/food/mansaf-l.webp",
               "./img/food/manti-s.webp", "./img/food/manti-l.webp", "./img/food/maple_syrup-s.webp", "./img/food/maple_syrup-l.webp",
               "./img/food/maqluba-s.webp", "./img/food/maqluba-l.webp", "./img/food/margarine-s.webp", "./img/food/margarine-l.webp",
               "./img/food/margoog-s.webp", "./img/food/margoog-l.webp", "./img/food/marshmallow-s.webp", "./img/food/marshmallow-l.webp",
               "./img/food/masala_dosa-s.webp", "./img/food/masala_dosa-l.webp", "./img/food/masgouf-s.webp", "./img/food/masgouf-l.webp",
               "./img/food/masoob-s.webp", "./img/food/masoob-l.webp", "./img/food/mass_gainer-s.webp", "./img/food/mass_gainer-l.webp",
               "./img/food/matazeez-s.webp", "./img/food/matazeez-l.webp", "./img/food/mayonnaise-s.webp", "./img/food/mayonnaise-l.webp",
               "./img/food/mbakbaka-s.webp", "./img/food/mbakbaka-l.webp", "./img/food/mbattan-s.webp", "./img/food/mbattan-l.webp",
               "./img/food/meat_pie-s.webp", "./img/food/meat_pie-l.webp", "./img/food/mechouia-s.webp", "./img/food/mechouia-l.webp",
               "./img/food/meghli-s.webp", "./img/food/meghli-l.webp", "./img/food/melon_honeydew-s.webp", "./img/food/melon_honeydew-l.webp",
               "./img/food/menemen-s.webp", "./img/food/menemen-l.webp", "./img/food/merguez-s.webp", "./img/food/merguez-l.webp",
               "./img/food/mesaa3a-s.webp", "./img/food/mesaa3a-l.webp", "./img/food/mesh-s.webp", "./img/food/mesh-l.webp",
               "./img/food/meshabek-s.webp", "./img/food/meshabek-l.webp", "./img/food/milk-s.webp", "./img/food/milk-l.webp",
               "./img/food/milk_powder-s.webp", "./img/food/milk_powder-l.webp", "./img/food/milkshake-s.webp", "./img/food/milkshake-l.webp",
               "./img/food/mille_feuille-s.webp", "./img/food/mille_feuille-l.webp", "./img/food/mince_cooked-s.webp", "./img/food/mince_cooked-l.webp",
               "./img/food/mint-s.webp", "./img/food/mint-l.webp", "./img/food/miso_soup-s.webp", "./img/food/miso_soup-l.webp",
               "./img/food/mixed_nuts-s.webp", "./img/food/mixed_nuts-l.webp", "./img/food/mixed_veg-s.webp", "./img/food/mixed_veg-l.webp",
               "./img/food/moghrabieh-s.webp", "./img/food/moghrabieh-l.webp", "./img/food/molasses-s.webp", "./img/food/molasses-l.webp",
               "./img/food/molokhia-s.webp", "./img/food/molokhia-l.webp", "./img/food/molokhia_chicken-s.webp", "./img/food/molokhia_chicken-l.webp",
               "./img/food/molokhia_dry-s.webp", "./img/food/molokhia_dry-l.webp", "./img/food/mombar-s.webp", "./img/food/mombar-l.webp",
               "./img/food/moussaka_eg-s.webp", "./img/food/moussaka_eg-l.webp", "./img/food/moussaka_greek-s.webp", "./img/food/moussaka_greek-l.webp",
               "./img/food/mozzarella-s.webp", "./img/food/mozzarella-l.webp", "./img/food/msabbaha-s.webp", "./img/food/msabbaha-l.webp",
               "./img/food/msemen-s.webp", "./img/food/msemen-l.webp", "./img/food/mtabbal_beet-s.webp", "./img/food/mtabbal_beet-l.webp",
               "./img/food/muesli-s.webp", "./img/food/muesli-l.webp", "./img/food/muffin-s.webp", "./img/food/muffin-l.webp",
               "./img/food/muhallabia-s.webp", "./img/food/muhallabia-l.webp", "./img/food/muhammara-s.webp", "./img/food/muhammara-l.webp",
               "./img/food/mujadara-s.webp", "./img/food/mujadara-l.webp", "./img/food/mulberry-s.webp", "./img/food/mulberry-l.webp",
               "./img/food/mullah_tagalia-s.webp", "./img/food/mullah_tagalia-l.webp", "./img/food/mullet-s.webp", "./img/food/mullet-l.webp",
               "./img/food/multivit-s.webp", "./img/food/multivit-l.webp", "./img/food/mung_beans-s.webp", "./img/food/mung_beans-l.webp",
               "./img/food/musakhan-s.webp", "./img/food/musakhan-l.webp", "./img/food/mushroom-s.webp", "./img/food/mushroom-l.webp",
               "./img/food/mushroom_soup-s.webp", "./img/food/mushroom_soup-l.webp", "./img/food/mussels-s.webp", "./img/food/mussels-l.webp",
               "./img/food/mustard-s.webp", "./img/food/mustard-l.webp", "./img/food/mutabbaq-s.webp", "./img/food/mutabbaq-l.webp",
               "./img/food/naan-s.webp", "./img/food/naan-l.webp", "./img/food/nectarine-s.webp", "./img/food/nectarine-l.webp",
               "./img/food/negresco-s.webp", "./img/food/negresco-l.webp", "./img/food/noodles_instant-s.webp", "./img/food/noodles_instant-l.webp",
               "./img/food/nutella-s.webp", "./img/food/nutella-l.webp", "./img/food/oat_flour-s.webp", "./img/food/oat_flour-l.webp",
               "./img/food/oat_milk-s.webp", "./img/food/oat_milk-l.webp", "./img/food/oats-s.webp", "./img/food/oats-l.webp",
               "./img/food/oats_ck-s.webp", "./img/food/oats_ck-l.webp", "./img/food/octopus-s.webp", "./img/food/octopus-l.webp",
               "./img/food/okra-s.webp", "./img/food/okra-l.webp", "./img/food/olive_oil-s.webp", "./img/food/olive_oil-l.webp",
               "./img/food/olives_black-s.webp", "./img/food/olives_black-l.webp", "./img/food/olives_green-s.webp", "./img/food/olives_green-l.webp",
               "./img/food/om_ali-s.webp", "./img/food/om_ali-l.webp", "./img/food/omega3-s.webp", "./img/food/omega3-l.webp",
               "./img/food/omelette-s.webp", "./img/food/omelette-l.webp", "./img/food/onion-s.webp", "./img/food/onion-l.webp",
               "./img/food/onion_rings-s.webp", "./img/food/onion_rings-l.webp", "./img/food/orange-s.webp", "./img/food/orange-l.webp",
               "./img/food/orange_chicken-s.webp", "./img/food/orange_chicken-l.webp", "./img/food/orange_juice-s.webp", "./img/food/orange_juice-l.webp",
               "./img/food/osmalieh-s.webp", "./img/food/osmalieh-l.webp", "./img/food/oxtail_stew-s.webp", "./img/food/oxtail_stew-l.webp",
               "./img/food/pad_thai-s.webp", "./img/food/pad_thai-l.webp", "./img/food/paella-s.webp", "./img/food/paella-l.webp",
               "./img/food/pakora-s.webp", "./img/food/pakora-l.webp", "./img/food/palak_paneer-s.webp", "./img/food/palak_paneer-l.webp",
               "./img/food/pancake-s.webp", "./img/food/pancake-l.webp", "./img/food/pane_sandwich-s.webp", "./img/food/pane_sandwich-l.webp",
               "./img/food/paneer-s.webp", "./img/food/paneer-l.webp", "./img/food/papaya-s.webp", "./img/food/papaya-l.webp",
               "./img/food/paratha-s.webp", "./img/food/paratha-l.webp", "./img/food/parmesan-s.webp", "./img/food/parmesan-l.webp",
               "./img/food/parsley-s.webp", "./img/food/parsley-l.webp", "./img/food/passion_fruit-s.webp", "./img/food/passion_fruit-l.webp",
               "./img/food/pasta_ck-s.webp", "./img/food/pasta_ck-l.webp", "./img/food/pasta_dry-s.webp", "./img/food/pasta_dry-l.webp",
               "./img/food/pasta_wholemeal-s.webp", "./img/food/pasta_wholemeal-l.webp", "./img/food/pastilla-s.webp", "./img/food/pastilla-l.webp",
               "./img/food/peach-s.webp", "./img/food/peach-l.webp", "./img/food/peanut_butter-s.webp", "./img/food/peanut_butter-l.webp",
               "./img/food/peanuts-s.webp", "./img/food/peanuts-l.webp", "./img/food/pear-s.webp", "./img/food/pear-l.webp",
               "./img/food/pecans-s.webp", "./img/food/pecans-l.webp", "./img/food/peppers-s.webp", "./img/food/peppers-l.webp",
               "./img/food/persimmon-s.webp", "./img/food/persimmon-l.webp", "./img/food/pesto_pasta-s.webp", "./img/food/pesto_pasta-l.webp",
               "./img/food/petit_four-s.webp", "./img/food/petit_four-l.webp", "./img/food/phyllo-s.webp", "./img/food/phyllo-l.webp",
               "./img/food/pickled_aubergine-s.webp", "./img/food/pickled_aubergine-l.webp", "./img/food/pickles-s.webp", "./img/food/pickles-l.webp",
               "./img/food/pide-s.webp", "./img/food/pide-l.webp", "./img/food/pigeon-s.webp", "./img/food/pigeon-l.webp",
               "./img/food/pilaf_turkish-s.webp", "./img/food/pilaf_turkish-l.webp", "./img/food/pineapple-s.webp", "./img/food/pineapple-l.webp",
               "./img/food/pineapple_juice-s.webp", "./img/food/pineapple_juice-l.webp", "./img/food/pinto_beans-s.webp", "./img/food/pinto_beans-l.webp",
               "./img/food/pistachios-s.webp", "./img/food/pistachios-l.webp", "./img/food/pita-s.webp", "./img/food/pita-l.webp",
               "./img/food/pizza-s.webp", "./img/food/pizza-l.webp", "./img/food/pizza_dough-s.webp", "./img/food/pizza_dough-l.webp",
               "./img/food/pizza_pepperoni-s.webp", "./img/food/pizza_pepperoni-l.webp", "./img/food/plum-s.webp", "./img/food/plum-l.webp",
               "./img/food/pomegranate-s.webp", "./img/food/pomegranate-l.webp", "./img/food/pomegranate_juice-s.webp", "./img/food/pomegranate_juice-l.webp",
               "./img/food/pomelo-s.webp", "./img/food/pomelo-l.webp", "./img/food/popcorn-s.webp", "./img/food/popcorn-l.webp",
               "./img/food/potato-s.webp", "./img/food/potato-l.webp", "./img/food/potato_baked-s.webp", "./img/food/potato_baked-l.webp",
               "./img/food/potato_mash-s.webp", "./img/food/potato_mash-l.webp", "./img/food/potato_raw-s.webp", "./img/food/potato_raw-l.webp",
               "./img/food/potato_salad-s.webp", "./img/food/potato_salad-l.webp", "./img/food/potato_wedges-s.webp", "./img/food/potato_wedges-l.webp",
               "./img/food/pre_workout-s.webp", "./img/food/pre_workout-l.webp", "./img/food/pretzels-s.webp", "./img/food/pretzels-l.webp",
               "./img/food/prickly_pear-s.webp", "./img/food/prickly_pear-l.webp", "./img/food/processed_cheese-s.webp", "./img/food/processed_cheese-l.webp",
               "./img/food/protein_bar-s.webp", "./img/food/protein_bar-l.webp", "./img/food/provolone-s.webp", "./img/food/provolone-l.webp",
               "./img/food/prunes-s.webp", "./img/food/prunes-l.webp", "./img/food/pshake_banana-s.webp", "./img/food/pshake_banana-l.webp",
               "./img/food/pshake_blueb-s.webp", "./img/food/pshake_blueb-l.webp", "./img/food/pshake_choc-s.webp", "./img/food/pshake_choc-l.webp",
               "./img/food/pshake_mango-s.webp", "./img/food/pshake_mango-l.webp", "./img/food/pshake_milk-s.webp", "./img/food/pshake_milk-l.webp",
               "./img/food/pshake_skim-s.webp", "./img/food/pshake_skim-l.webp", "./img/food/pshake_straw-s.webp", "./img/food/pshake_straw-l.webp",
               "./img/food/pshake_water-s.webp", "./img/food/pshake_water-l.webp", "./img/food/puff_pastry-s.webp", "./img/food/puff_pastry-l.webp",
               "./img/food/pumpkin-s.webp", "./img/food/pumpkin-l.webp", "./img/food/pumpkin_seeds-s.webp", "./img/food/pumpkin_seeds-l.webp",
               "./img/food/qamar_eldin-s.webp", "./img/food/qamar_eldin-l.webp", "./img/food/qatayef-s.webp", "./img/food/qatayef-l.webp",
               "./img/food/qeema-s.webp", "./img/food/qeema-l.webp", "./img/food/qolqas_stew-s.webp", "./img/food/qolqas_stew-l.webp",
               "./img/food/quail-s.webp", "./img/food/quail-l.webp", "./img/food/quail_eggs-s.webp", "./img/food/quail_eggs-l.webp",
               "./img/food/quesadilla-s.webp", "./img/food/quesadilla-l.webp", "./img/food/quiche-s.webp", "./img/food/quiche-l.webp",
               "./img/food/quinoa_ck-s.webp", "./img/food/quinoa_ck-l.webp", "./img/food/quinoa_dry-s.webp", "./img/food/quinoa_dry-l.webp",
               "./img/food/qursan-s.webp", "./img/food/qursan-l.webp", "./img/food/quzi-s.webp", "./img/food/quzi-l.webp",
               "./img/food/rabbit-s.webp", "./img/food/rabbit-l.webp", "./img/food/radish-s.webp", "./img/food/radish-l.webp",
               "./img/food/raisins-s.webp", "./img/food/raisins-l.webp", "./img/food/raita-s.webp", "./img/food/raita-l.webp",
               "./img/food/ramen-s.webp", "./img/food/ramen-l.webp", "./img/food/ranginak-s.webp", "./img/food/ranginak-l.webp",
               "./img/food/raspberry-s.webp", "./img/food/raspberry-l.webp", "./img/food/ratatouille-s.webp", "./img/food/ratatouille-l.webp",
               "./img/food/rechta-s.webp", "./img/food/rechta-l.webp", "./img/food/red_velvet-s.webp", "./img/food/red_velvet-l.webp",
               "./img/food/regag-s.webp", "./img/food/regag-l.webp", "./img/food/renga-s.webp", "./img/food/renga-l.webp",
               "./img/food/rfissa-s.webp", "./img/food/rfissa-l.webp", "./img/food/ribeye_steak_raw-s.webp", "./img/food/ribeye_steak_raw-l.webp",
               "./img/food/rice_basmati-s.webp", "./img/food/rice_basmati-l.webp", "./img/food/rice_cake-s.webp", "./img/food/rice_cake-l.webp",
               "./img/food/rice_ck-s.webp", "./img/food/rice_ck-l.webp", "./img/food/rice_giblets-s.webp", "./img/food/rice_giblets-l.webp",
               "./img/food/rice_noodles-s.webp", "./img/food/rice_noodles-l.webp", "./img/food/rice_pudding-s.webp", "./img/food/rice_pudding-l.webp",
               "./img/food/rice_raw-s.webp", "./img/food/rice_raw-l.webp", "./img/food/rice_with_vermicelli-s.webp", "./img/food/rice_with_vermicelli-l.webp",
               "./img/food/ricotta-s.webp", "./img/food/ricotta-l.webp", "./img/food/risotto-s.webp", "./img/food/risotto-l.webp",
               "./img/food/riz_djej-s.webp", "./img/food/riz_djej-l.webp", "./img/food/rocket-s.webp", "./img/food/rocket-l.webp",
               "./img/food/rokak_meat-s.webp", "./img/food/rokak_meat-l.webp", "./img/food/roti-s.webp", "./img/food/roti-l.webp",
               "./img/food/roz_ahmar-s.webp", "./img/food/roz_ahmar-l.webp", "./img/food/roz_bel_laban_bahary-s.webp", "./img/food/roz_bel_laban_bahary-l.webp",
               "./img/food/roz_moammar-s.webp", "./img/food/roz_moammar-l.webp", "./img/food/rumi-s.webp", "./img/food/rumi-l.webp",
               "./img/food/rusk-s.webp", "./img/food/rusk-l.webp", "./img/food/rye_bread-s.webp", "./img/food/rye_bread-l.webp",
               "./img/food/sabanekh_stew-s.webp", "./img/food/sabanekh_stew-l.webp", "./img/food/sad_elhanak-s.webp", "./img/food/sad_elhanak-l.webp",
               "./img/food/sahawiq-s.webp", "./img/food/sahawiq-l.webp", "./img/food/sahlab-s.webp", "./img/food/sahlab-l.webp",
               "./img/food/sahlab_nuts-s.webp", "./img/food/sahlab_nuts-l.webp", "./img/food/sakalans-s.webp", "./img/food/sakalans-l.webp",
               "./img/food/salad-s.webp", "./img/food/salad-l.webp", "./img/food/salad_chicken-s.webp", "./img/food/salad_chicken-l.webp",
               "./img/food/salad_tuna-s.webp", "./img/food/salad_tuna-l.webp", "./img/food/salata_baladi-s.webp", "./img/food/salata_baladi-l.webp",
               "./img/food/salata_zabady-s.webp", "./img/food/salata_zabady-l.webp", "./img/food/saleeg-s.webp", "./img/food/saleeg-l.webp",
               "./img/food/salmon-s.webp", "./img/food/salmon-l.webp", "./img/food/salmon_ck-s.webp", "./img/food/salmon_ck-l.webp",
               "./img/food/salmon_sushi-s.webp", "./img/food/salmon_sushi-l.webp", "./img/food/saloona-s.webp", "./img/food/saloona-l.webp",
               "./img/food/salt-s.webp", "./img/food/salt-l.webp", "./img/food/saltah-s.webp", "./img/food/saltah-l.webp",
               "./img/food/sambousek_cheese-s.webp", "./img/food/sambousek_cheese-l.webp", "./img/food/samke_harra-s.webp", "./img/food/samke_harra-l.webp",
               "./img/food/samoon-s.webp", "./img/food/samoon-l.webp", "./img/food/samosa-s.webp", "./img/food/samosa-l.webp",
               "./img/food/sardine-s.webp", "./img/food/sardine-l.webp", "./img/food/sardine_oil-s.webp", "./img/food/sardine_oil-l.webp",
               "./img/food/sausage_beef-s.webp", "./img/food/sausage_beef-l.webp", "./img/food/sausage_sandwich-s.webp", "./img/food/sausage_sandwich-l.webp",
               "./img/food/sea_bream_raw-s.webp", "./img/food/sea_bream_raw-l.webp", "./img/food/seabass-s.webp", "./img/food/seabass-l.webp",
               "./img/food/seafood_soup-s.webp", "./img/food/seafood_soup-l.webp", "./img/food/seffa-s.webp", "./img/food/seffa-l.webp",
               "./img/food/sellou-s.webp", "./img/food/sellou-l.webp", "./img/food/semolina-s.webp", "./img/food/semolina-l.webp",
               "./img/food/semsemeya-s.webp", "./img/food/semsemeya-l.webp", "./img/food/sesame-s.webp", "./img/food/sesame-l.webp",
               "./img/food/sesame_oil-s.webp", "./img/food/sesame_oil-l.webp", "./img/food/sfiha-s.webp", "./img/food/sfiha-l.webp",
               "./img/food/sfouf-s.webp", "./img/food/sfouf-l.webp", "./img/food/shafoot-s.webp", "./img/food/shafoot-l.webp",
               "./img/food/shakshuka-s.webp", "./img/food/shakshuka-l.webp", "./img/food/shami_bread-s.webp", "./img/food/shami_bread-l.webp",
               "./img/food/sharkaseya-s.webp", "./img/food/sharkaseya-l.webp", "./img/food/shawarma_beef-s.webp", "./img/food/shawarma_beef-l.webp",
               "./img/food/shawarma_ch-s.webp", "./img/food/shawarma_ch-l.webp", "./img/food/shawarma_plate-s.webp", "./img/food/shawarma_plate-l.webp",
               "./img/food/shawarma_sand-s.webp", "./img/food/shawarma_sand-l.webp", "./img/food/sheikh_mahshi-s.webp", "./img/food/sheikh_mahshi-l.webp",
               "./img/food/shepherds_pie-s.webp", "./img/food/shepherds_pie-l.webp", "./img/food/shish_barak-s.webp", "./img/food/shish_barak-l.webp",
               "./img/food/shish_sandwich-s.webp", "./img/food/shish_sandwich-l.webp", "./img/food/shorba_libiya-s.webp", "./img/food/shorba_libiya-l.webp",
               "./img/food/shorbet_fereek-s.webp", "./img/food/shorbet_fereek-l.webp", "./img/food/shorbet_hamam-s.webp", "./img/food/shorbet_hamam-l.webp",
               "./img/food/shrimp-s.webp", "./img/food/shrimp-l.webp", "./img/food/shrimp_ck-s.webp", "./img/food/shrimp_ck-l.webp",
               "./img/food/shrimp_tagine-s.webp", "./img/food/shrimp_tagine-l.webp", "./img/food/shrimp_tempura-s.webp", "./img/food/shrimp_tempura-l.webp",
               "./img/food/simit-s.webp", "./img/food/simit-l.webp", "./img/food/singari-s.webp", "./img/food/singari-l.webp",
               "./img/food/sirloin-s.webp", "./img/food/sirloin-l.webp", "./img/food/skyr-s.webp", "./img/food/skyr-l.webp",
               "./img/food/smoothie-s.webp", "./img/food/smoothie-l.webp", "./img/food/snake_cucumber-s.webp", "./img/food/snake_cucumber-l.webp",
               "./img/food/soba-s.webp", "./img/food/soba-l.webp", "./img/food/sobia-s.webp", "./img/food/sobia-l.webp",
               "./img/food/sorbet-s.webp", "./img/food/sorbet-l.webp", "./img/food/sour_cream-s.webp", "./img/food/sour_cream-l.webp",
               "./img/food/sourdough_bread-s.webp", "./img/food/sourdough_bread-l.webp", "./img/food/souvlaki-s.webp", "./img/food/souvlaki-l.webp",
               "./img/food/soy_milk-s.webp", "./img/food/soy_milk-l.webp", "./img/food/soy_sauce-s.webp", "./img/food/soy_sauce-l.webp",
               "./img/food/soy_yogurt-s.webp", "./img/food/soy_yogurt-l.webp", "./img/food/soybeans-s.webp", "./img/food/soybeans-l.webp",
               "./img/food/spaghetti_sauce-s.webp", "./img/food/spaghetti_sauce-l.webp", "./img/food/spanakopita-s.webp", "./img/food/spanakopita-l.webp",
               "./img/food/spinach_ck-s.webp", "./img/food/spinach_ck-l.webp", "./img/food/spinach_raw-s.webp", "./img/food/spinach_raw-l.webp",
               "./img/food/split_peas-s.webp", "./img/food/split_peas-l.webp", "./img/food/sports_drink-s.webp", "./img/food/sports_drink-l.webp",
               "./img/food/spring_onion-s.webp", "./img/food/spring_onion-l.webp", "./img/food/spring_roll-s.webp", "./img/food/spring_roll-l.webp",
               "./img/food/squash-s.webp", "./img/food/squash-l.webp", "./img/food/squid_raw-s.webp", "./img/food/squid_raw-l.webp",
               "./img/food/star_fruit-s.webp", "./img/food/star_fruit-l.webp", "./img/food/strawberry-s.webp", "./img/food/strawberry-l.webp",
               "./img/food/strawberry_juice-s.webp", "./img/food/strawberry_juice-l.webp", "./img/food/stuffed_aubergine-s.webp", "./img/food/stuffed_aubergine-l.webp",
               "./img/food/stuffed_pigeon-s.webp", "./img/food/stuffed_pigeon-l.webp", "./img/food/sugar-s.webp", "./img/food/sugar-l.webp",
               "./img/food/sugar_cane-s.webp", "./img/food/sugar_cane-l.webp", "./img/food/sugarcane_juice-s.webp", "./img/food/sugarcane_juice-l.webp",
               "./img/food/sujuk-s.webp", "./img/food/sujuk-l.webp", "./img/food/sunflower_oil-s.webp", "./img/food/sunflower_oil-l.webp",
               "./img/food/sunflower_seeds-s.webp", "./img/food/sunflower_seeds-l.webp", "./img/food/sweet_and_sour_chicken-s.webp", "./img/food/sweet_and_sour_chicken-l.webp",
               "./img/food/sweet_corn_can-s.webp", "./img/food/sweet_corn_can-l.webp", "./img/food/sweet_lemon-s.webp", "./img/food/sweet_lemon-l.webp",
               "./img/food/sweet_potato-s.webp", "./img/food/sweet_potato-l.webp", "./img/food/sweet_potato_baked-s.webp", "./img/food/sweet_potato_baked-l.webp",
               "./img/food/swiss_cheese-s.webp", "./img/food/swiss_cheese-l.webp", "./img/food/tabbouleh-s.webp", "./img/food/tabbouleh-l.webp",
               "./img/food/tahina-s.webp", "./img/food/tahina-l.webp", "./img/food/tahina_salad-s.webp", "./img/food/tahina_salad-l.webp",
               "./img/food/taktouka-s.webp", "./img/food/taktouka-l.webp", "./img/food/talbina-s.webp", "./img/food/talbina-l.webp",
               "./img/food/tameya-s.webp", "./img/food/tameya-l.webp", "./img/food/tamr_hindi-s.webp", "./img/food/tamr_hindi-l.webp",
               "./img/food/tamr_milk-s.webp", "./img/food/tamr_milk-l.webp", "./img/food/tandoori_chicken-s.webp", "./img/food/tandoori_chicken-l.webp",
               "./img/food/tanjia-s.webp", "./img/food/tanjia-l.webp", "./img/food/tarb-s.webp", "./img/food/tarb-l.webp",
               "./img/food/taro-s.webp", "./img/food/taro-l.webp", "./img/food/tashreeb-s.webp", "./img/food/tashreeb-l.webp",
               "./img/food/tea-s.webp", "./img/food/tea-l.webp", "./img/food/tea_milk-s.webp", "./img/food/tea_milk-l.webp",
               "./img/food/tempeh-s.webp", "./img/food/tempeh-l.webp", "./img/food/tepsi-s.webp", "./img/food/tepsi-l.webp",
               "./img/food/teriyaki_chicken-s.webp", "./img/food/teriyaki_chicken-l.webp", "./img/food/thai_green_curry-s.webp", "./img/food/thai_green_curry-l.webp",
               "./img/food/thareed-s.webp", "./img/food/thareed-l.webp", "./img/food/tilapia-s.webp", "./img/food/tilapia-l.webp",
               "./img/food/tilapia_ck-s.webp", "./img/food/tilapia_ck-l.webp", "./img/food/timman_bagilla-s.webp", "./img/food/timman_bagilla-l.webp",
               "./img/food/tiramisu-s.webp", "./img/food/tiramisu-l.webp", "./img/food/tofu_firm-s.webp", "./img/food/tofu_firm-l.webp",
               "./img/food/tomato-s.webp", "./img/food/tomato-l.webp", "./img/food/tomato_cherry-s.webp", "./img/food/tomato_cherry-l.webp",
               "./img/food/tomato_juice-s.webp", "./img/food/tomato_juice-l.webp", "./img/food/tomato_paste-s.webp", "./img/food/tomato_paste-l.webp",
               "./img/food/tomato_salsa-s.webp", "./img/food/tomato_salsa-l.webp", "./img/food/tomato_sauce-s.webp", "./img/food/tomato_sauce-l.webp",
               "./img/food/tomeya-s.webp", "./img/food/tomeya-l.webp", "./img/food/torly-s.webp", "./img/food/torly-l.webp",
               "./img/food/tortilla-s.webp", "./img/food/tortilla-l.webp", "./img/food/trail_mix-s.webp", "./img/food/trail_mix-l.webp",
               "./img/food/tripe_kersha-s.webp", "./img/food/tripe_kersha-l.webp", "./img/food/trout_ck-s.webp", "./img/food/trout_ck-l.webp",
               "./img/food/trout_raw-s.webp", "./img/food/trout_raw-l.webp", "./img/food/tuna_sandwich-s.webp", "./img/food/tuna_sandwich-l.webp",
               "./img/food/tuna_steak_cooked-s.webp", "./img/food/tuna_steak_cooked-l.webp", "./img/food/tuna_steak_raw-s.webp", "./img/food/tuna_steak_raw-l.webp",
               "./img/food/tuna_water-s.webp", "./img/food/tuna_water-l.webp", "./img/food/turkey_breast-s.webp", "./img/food/turkey_breast-l.webp",
               "./img/food/turkey_mince_raw-s.webp", "./img/food/turkey_mince_raw-l.webp", "./img/food/turkish_coffee-s.webp", "./img/food/turkish_coffee-l.webp",
               "./img/food/turkish_delight-s.webp", "./img/food/turkish_delight-l.webp", "./img/food/turnip-s.webp", "./img/food/turnip-l.webp",
               "./img/food/turnip_greens-s.webp", "./img/food/turnip_greens-l.webp", "./img/food/tzatziki-s.webp", "./img/food/tzatziki-l.webp",
               "./img/food/veal-s.webp", "./img/food/veal-l.webp", "./img/food/veal_raw-s.webp", "./img/food/veal_raw-l.webp",
               "./img/food/veg_soup-s.webp", "./img/food/veg_soup-l.webp", "./img/food/vermicelli_dry-s.webp", "./img/food/vermicelli_dry-l.webp",
               "./img/food/vinegar-s.webp", "./img/food/vinegar-l.webp", "./img/food/vit_b12-s.webp", "./img/food/vit_b12-l.webp",
               "./img/food/vit_c-s.webp", "./img/food/vit_c-l.webp", "./img/food/vit_d3-s.webp", "./img/food/vit_d3-l.webp",
               "./img/food/vit_k2-s.webp", "./img/food/vit_k2-l.webp", "./img/food/wafer-s.webp", "./img/food/wafer-l.webp",
               "./img/food/waffle-s.webp", "./img/food/waffle-l.webp", "./img/food/walnuts-s.webp", "./img/food/walnuts-l.webp",
               "./img/food/water-s.webp", "./img/food/water-l.webp", "./img/food/watercress-s.webp", "./img/food/watercress-l.webp",
               "./img/food/watermelon-s.webp", "./img/food/watermelon-l.webp", "./img/food/watermelon_seeds-s.webp", "./img/food/watermelon_seeds-l.webp",
               "./img/food/weka-s.webp", "./img/food/weka-l.webp", "./img/food/whey-s.webp", "./img/food/whey-l.webp",
               "./img/food/whipped_cream-s.webp", "./img/food/whipped_cream-l.webp", "./img/food/white_chocolate-s.webp", "./img/food/white_chocolate-l.webp",
               "./img/food/white_toast-s.webp", "./img/food/white_toast-l.webp", "./img/food/wild_rice-s.webp", "./img/food/wild_rice-l.webp",
               "./img/food/yalanji-s.webp", "./img/food/yalanji-l.webp", "./img/food/yeast-s.webp", "./img/food/yeast-l.webp",
               "./img/food/yog_drink-s.webp", "./img/food/yog_drink-l.webp", "./img/food/yogurt-s.webp", "./img/food/yogurt-l.webp",
               "./img/food/yogurt_fruit-s.webp", "./img/food/yogurt_fruit-l.webp", "./img/food/zaalouk-s.webp", "./img/food/zaalouk-l.webp",
               "./img/food/zaatar_oil-s.webp", "./img/food/zaatar_oil-l.webp", "./img/food/zalabya-s.webp", "./img/food/zalabya-l.webp",
               "./img/food/zinc-s.webp", "./img/food/zinc-l.webp", "./img/food/znoud_elsit-s.webp", "./img/food/znoud_elsit-l.webp",
               "./img/food/zurbian-s.webp", "./img/food/zurbian-l.webp",
               /* A picture for each program in each of the six looks: a change of theme works offline. */
               "./img/covers/ap-blue-dark.webp", "./img/covers/ap-blue-light.webp", "./img/covers/ap-mono-dark.webp", "./img/covers/ap-mono-light.webp",
               "./img/covers/arnold-blue-dark.webp", "./img/covers/arnold-blue-light.webp",
               "./img/covers/arnold-mono-dark.webp", "./img/covers/arnold-mono-light.webp",
               "./img/covers/bro-blue-dark.webp", "./img/covers/bro-blue-light.webp", "./img/covers/bro-mono-dark.webp", "./img/covers/bro-mono-light.webp",
               "./img/covers/bw-blue-dark.webp", "./img/covers/bw-blue-light.webp",
               "./img/covers/bw-mono-dark.webp", "./img/covers/bw-mono-light.webp",
               "./img/covers/db-blue-dark.webp", "./img/covers/db-blue-light.webp", "./img/covers/db-mono-dark.webp", "./img/covers/db-mono-light.webp",
               "./img/covers/fb-blue-dark.webp", "./img/covers/fb-blue-light.webp",
               "./img/covers/fb-mono-dark.webp", "./img/covers/fb-mono-light.webp",
               "./img/covers/fl-blue-dark.webp", "./img/covers/fl-blue-light.webp", "./img/covers/fl-mono-dark.webp", "./img/covers/fl-mono-light.webp",
               "./img/covers/foot-blue-dark.webp", "./img/covers/foot-blue-light.webp",
               "./img/covers/foot-mono-dark.webp", "./img/covers/foot-mono-light.webp",
               "./img/covers/glute-blue-dark.webp", "./img/covers/glute-blue-light.webp", "./img/covers/glute-mono-dark.webp", "./img/covers/glute-mono-light.webp",
               "./img/covers/ppl-blue-dark.webp", "./img/covers/ppl-blue-light.webp",
               "./img/covers/ppl-mono-dark.webp", "./img/covers/ppl-mono-light.webp",
               "./img/covers/ppl3-blue-dark.webp", "./img/covers/ppl3-blue-light.webp", "./img/covers/ppl3-mono-dark.webp", "./img/covers/ppl3-mono-light.webp",
               "./img/covers/sl5-blue-dark.webp", "./img/covers/sl5-blue-light.webp",
               "./img/covers/sl5-mono-dark.webp", "./img/covers/sl5-mono-light.webp",
               "./img/covers/ul-blue-dark.webp", "./img/covers/ul-blue-light.webp", "./img/covers/ul-mono-dark.webp", "./img/covers/ul-mono-light.webp",
              
               /* Every module is required for the app to run at all, unlike an
                  image, so all of them are precached. */
               "./js/util.js", "./js/units.js", "./js/db.js", "./js/scan.js", "./js/data/exercises.js", "./js/data/splits.js", "./js/engine/plan.js", "./js/state.js", "./js/engine/formulas.js", "./js/engine/nutrition.js", "./js/i18n/dict.js", "./js/knowledge/cues.js", "./js/knowledge/acute-variables.js", "./js/knowledge/nutrition-principles.js", "./js/knowledge/scope.js", "./js/engine/kb.js", "./js/engine/kbscope.js", "./js/engine/logfix.js", "./js/engine/kbsearch.js", "./js/engine/recovery.js", "./js/coach/recovery.js", "./js/engine/missed.js", "./js/coach/missed.js", "./js/coach/bodysaid.js","./js/coach/recap.js","./js/coach/saidas.js", "./js/engine/build.js", "./js/engine/conditions.js", "./js/engine/corrective.js", "./js/engine/phase.js", "./js/engine/zones.js", "./js/engine/barriers.js", "./js/knowledge/conditions.js", "./js/engine/habits.js", "./js/engine/checkin.js", "./js/coach/checkin.js", "./js/ui/checkin.js", "./js/engine/faq.js", "./js/data/faq.js", "./js/data/faq-fuel.js", "./js/coach/commands.js", "./js/coach/safety.js", "./js/coach/understand.js", "./js/knowledge/adherence.js", "./js/knowledge/anatomy.js", "./js/knowledge/assessments.js", "./js/knowledge/balance.js", "./js/knowledge/cardio.js", "./js/knowledge/core.js", "./js/knowledge/corrective.js", "./js/knowledge/epidemiology.js", "./js/knowledge/glossary.js", "./js/knowledge/general.js", "./js/coach/guard.js", "./js/knowledge/imbalances.js", "./js/knowledge/modalities.js", "./js/knowledge/phases.js", "./js/knowledge/plyometrics.js", "./js/knowledge/saq.js", "./js/coach/context.js", "./js/coach/reconcile.js", "./js/ui/agent.js", "./js/ui/handlers/actions.js", "./js/i18n/exnames.js", "./js/i18n/exwhole.js", "./js/ui/view.js", "./js/ui/views/home.js", "./js/ui/views/train.js", "./js/ui/views/session.js", "./js/ui/views/finish.js", "./js/ui/views/progress.js", "./js/ui/views/food.js", "./js/ui/views/profile.js", "./js/ui/sheets.js", "./js/ui/render.js", "./js/ui/steady.js", "./js/ui/solutions.js", "./js/ui/road.js", "./js/ui/nav.js", "./js/ui/sheetdrag.js", "./js/ui/patch.js", "./js/ui/motion.js", "./js/ui/datebar.js", "./js/engine/text.js", "./js/ui/actions.js", "./js/app.js",
               /* Progress, its stats and photos, and the add-food sheet: modules like the
                  rest, so the app cannot start offline without them. */
               "./js/engine/stats.js", "./js/photostore.js", "./js/ui/photos.js", "./js/ui/avcrop.js", "./js/ui/hwall.js", "./js/ui/views/addfood.js",
               "./js/ui/dock.js", "./js/data/activities.js", "./js/ui/reorder.js", "./js/ui/workout.js", "./js/engine/schedule.js", "./js/data/extra.js", "./js/data/exalso.js", "./js/ui/wbar.js", "./js/ui/art.js", "./js/ui/cover.js", "./js/ui/handlers/registry.js", "./js/ui/crashnote.js", "./js/version.js", "./js/data/parts.js", "./js/ui/edgeback.js", "./js/coach/monthly.js", "./js/engine/monthly.js", "./js/ui/handlers/common.js", "./js/ui/handlers/fields.js", "./js/ui/handlers/shell.js", "./js/ui/handlers/train.js", "./js/ui/handlers/session.js", "./js/ui/handlers/food.js", "./js/ui/handlers/coach.js", "./js/ui/handlers/progress.js", "./js/ui/handlers/profile.js", "./js/i18n/bidi.js",
               "./js/engine/backup.js", "./js/ui/autobackup.js", "./js/engine/room.js", "./js/ui/live.js", "./js/engine/team.js", "./js/ui/team.js", "./js/ui/teamtalk.js", "./js/ui/trainer.js", "./js/ui/trainerplan.js", "./js/engine/plandiff.js", "./js/ui/ledby.js", "./js/engine/role.js", "./js/ui/studio.js", "./js/engine/meals.js", "./js/engine/planparse.js", "./js/ui/theme.js", "./js/ui/exswipe.js", "./js/ui/scrub.js", "./js/ui/ruler.js", "./js/ui/lstats.js", "./js/ui/worklist.js", "./js/ui/daylog.js", "./js/ui/cardioplan.js", "./js/ui/youpage.js", "./js/engine/cardio.js", "./js/ui/press.js", "./js/ui/hold.js", "./js/ui/more.js", "./js/ui/dose.js", "./js/ui/views/timport.js", "./js/ui/views/warmup.js", "./js/engine/splitparse.js", "./js/engine/exmatch.js", "./js/engine/exsearch.js", "./js/ui/exfind.js", "./js/engine/warmup.js", "./js/engine/volume.js", "./js/engine/mealplan.js", "./js/engine/mealwith.js", "./js/engine/mealmore.js", "./js/engine/products.js", "./js/engine/foodsearch.js", "./js/ui/howto.js", "./js/engine/plancheck.js", "./js/engine/coachinfo.js", "./js/engine/head.js", "./js/coach/util.js", "./js/coach/landmarks.js", "./js/coach/volume.js", "./js/coach/fatigue.js", "./js/coach/strength.js", "./js/coach/autoreg.js", "./js/coach/weakpoints.js", "./js/coach/insights.js", "./js/coach/percentile.js", "./js/coach/powerlifting.js", "./js/ui/views/pcheck.js", "./js/ui/views/coach.js", "./js/ui/views/chat.js", "./js/ui/answers/kit.js", "./js/ui/answers/answers.js", "./js/ui/answers/ans-core.js", "./js/ui/answers/ans-checkin.js", "./js/ui/answers/ans-training.js", "./js/ui/answers/ans-food.js","./js/ui/answers/ans-meal.js", "./js/ui/answers/ans-shake.js", "./js/ui/answers/ans-heavy.js", "./js/engine/refit.js", "./js/ui/refitday.js", "./js/ui/answers/ans-know.js", "./js/ui/answers/ans-report.js", "./js/ui/answers/ans-named.js", "./js/ui/answers/ans-log.js", "./js/ui/answers/ans-self.js", "./js/ui/answers/ans-thread.js", "./js/ui/answers/ans-talk.js", "./js/engine/logq.js", "./js/engine/brain.js", "./js/engine/concepts.js", "./js/data/brain.js", "./js/data/risk.js", "./js/data/quick.js", "./js/ui/answers/mean.js", "./js/ui/answers/ans-follow.js", "./js/ui/answers/ans-simple.js", "./js/ui/answers/ans-day.js", "./js/ui/answers/ans-next.js", "./js/coach/sums.js", "./js/ui/answers/danger.js", "./js/ui/answers/kitfood.js", "./js/ui/answers/route.js", "./js/ui/answers/route-core.js", "./js/ui/answers/route-limits.js", "./js/ui/answers/route-live.js", "./js/ui/answers/route-read.js", "./js/ui/answers/route-follow.js", "./js/ui/answers/route-ask.js", "./js/coach/intent.js", "./js/engine/dayplan.js", "./js/engine/share.js", "./js/engine/planshare.js", "./js/ui/facts.js", "./js/ui/coachwords.js", "./js/coach/energy.js", "./js/engine/energy.js", "./js/engine/body.js", "./js/engine/retarget.js", "./js/engine/intake.js", "./js/engine/lifts.js", "./js/engine/figures.js", "./js/engine/needs.js", "./js/engine/dayfuel.js", "./js/i18n/ar.js", "./js/ui/chatload.js", "./js/ui/liveread.js", "./js/ui/ask.js", "./js/ui/fig3d.js", "./js/data/mannequin/approved.js", "./js/ui/bodyneeds.js", "./js/engine/run.js", "./js/ui/run.js", "./js/ui/streetmap.js", "./js/engine/tiles.js", "./js/engine/watch.js", "./js/engine/reason.js", "./js/engine/cando.js", "./js/engine/learn.js", "./js/ui/chatmotion.js", "./js/ui/tour.js", "./js/data/poses.js", "./js/data/bodymap.js", "./js/data/bodyfemale.js", "./js/data/acticons.js", "./js/data/foodicons.js", "./js/data/figures.js", "./js/ui/glyphs.js", "./js/data/tabler.js", "./js/ui/haptic.js", "./js/ui/settings.js", "./js/data/cloud.js", "./js/engine/cloud.js", "./js/ui/cloudsheets.js", "./js/ui/handlers/cloud.js", "./js/ui/plate.js", "./js/ui/exfilters.js", "./js/ui/newex.js", "./js/ui/gen.js", "./js/ui/planfig.js", "./js/engine/coverage.js", "./js/engine/generate.js", "./js/data/gearart.js", "./js/engine/blocks.js", "./js/engine/drift.js", "./js/engine/solve.js", "./js/engine/forecast.js", "./js/coach/forecast.js", "./js/coach/block.js", "./js/data/movement.js", "./js/schema.js", "./js/data/goals.js", "./js/ui/views/assess.js", "./js/ui/bgart.js", "./js/ui/transit.js", "./js/ui/keypad.js", "./js/ui/sky.js", "./js/engine/feat.js", "./js/engine/sun.js", "./js/data/tzplaces.js", "./js/ui/keyboard.js", "./js/engine/inbody.js", "./js/ui/smartcoach.js", "./js/engine/smart.js", "./js/engine/llm.js", "./js/engine/ocr.js",
               /* The live 3D figure: the body's mesh (about 480 KB), its skeleton, the
                  poses, the equipment and the renderer, so it moves offline too. */
               "./js/data/mannequin/geom.js", "./js/data/mannequin/rig.js", "./js/data/mannequin/roles.js", "./js/data/mannequin/kit.js",
               "./js/data/mannequin/motion.js", "./js/data/mannequin/capsules.js", "./js/data/mannequin/records.js", "./js/data/mannequin/skin.js",
               "./js/data/mannequin/body.js", "./js/data/mannequin/mesh.js", "./js/data/mannequin/moves.js", "./img/fig/body.bin",
               "./js/ui/mannequin.js", "./js/ui/coachfab.js", "./js/ui/chatopen.js", "./js/ui/chatgest.js",
               /* Reading a plan from a PDF works offline: the reader and Mozilla's pdf.js
                  (about 1.8 MB) are precached with everything else. */
               "./js/engine/pdfplan.js", "./js/vendor/pdfjs/pdf.min.mjs", "./js/vendor/pdfjs/pdf.worker.min.mjs"];

self.addEventListener("install", e => {
  /* Added one at a time on purpose. addAll() rejects the whole install if a single
     file 404s, which would leave the app with no offline cache at all. */
  e.waitUntil(
    caches.open(CACHE)
      /* cache:"reload" skips the browser's HTTP cache, which would otherwise hand a
         just-released worker the previous release's files for a few minutes. Pictures are
         asked about instead (no-cache): one that has not changed is not downloaded again,
         and the foods' photos alone are several megabytes. */
      .then(async c => {
        /* Two dozen at a time: some 2,000 asked for at once can have one refused by the
           phone or the server, and a single miss fails an update (below). */
        const todo = FILES.slice(), miss = [];
        const one = f => c.add(new Request(f, {cache: f.indexOf("./img/") ? "reload" : "no-cache"}));
        await Promise.all(Array.from({length: 24}, async () => { while (todo.length) { const f = todo.shift(); await one(f).catch(() => one(f)).catch(() => miss.push(f)); } }));
        return miss;
      })
      /* An update must be whole: a launch is served from this cache alone (appFetch), so
         a file missing from it would come from the network, perhaps from a later
         release, and the two would not fit (owner, 25 Nov: a blank screen after the
         intro). An update with a hole fails, and the release in use stays until the next
         try. A first install keeps what it got: something is better than nothing. */
      .then(miss => { if (self.registration.active && miss.length) throw new Error("incomplete release"); })
      /* An update waits (owner, 21 Dec: "some pages flash when I open them, then when I
         close and reopen the app it works properly"): taking over at once, it served its
         files to the app still open on the old release, and the two did not fit until the
         app was opened again. It takes over when no page is open (the next launch) or when
         the app asks (app.js, coming back to it after a while away), never under a page. */
  );
});

/* The first launch of a new release opens at once: whatever is asked of a worker waits until it has been activated, so
   nothing slow belongs here. Putting away the release before it (some 2,000 files) was done here, and the page waited
   for it (27 Dec). */
self.addEventListener("activate", e => { e.waitUntil(self.clients.claim()); });

/* The old release is put away a few seconds after the app is open. Tied to a request, so that the browser lets it
   finish; cut short all the same, the next launch does it. */
let tidied = null;
/* The products (3.6 MB, about a third of it over the wire) come once, after the app is open, so that a scan knows them
   with no network; an update does not fetch them again (4.93). */
const LATER = ["./setup.json?7", "./products.json", "./products-world.json"];
function later() {
  return caches.open(MEDIA).then(c => LATER.reduce((p, f) => p.then(() => {
    const u = new URL(f, self.location.href).href;
    return c.match(u).then(hit => hit ? 0 : fetch(u, {cache: "no-cache"}).then(r => r.status === 200 ? c.put(u, r) : 0));
  }), Promise.resolve()).then(() =>
    /* What 5.15 and before kept of the exercises' steps, 850 KB that nothing asks for now. */
    Promise.all(["./instructions.json", "./setup.json", "./setup.json?2", "./setup.json?3", "./setup.json?4", "./setup.json?5", "./setup.json?6"].map(f => c.delete(new URL(f, self.location.href).href))))).catch(() => 0);
}
function tidy() {
  return tidied = tidied || new Promise(r => setTimeout(r, 4000)).then(() => caches.keys())
    /* The pictures move over first. Never a reason to fail: they can be fetched again. */
    .then(keys => keys.some(older) ? moveMedia(keys).catch(() => 0) : 0).then(() => caches.keys())
    /* Only this app's old releases. The smart coach's model (WebLLM's own "webllm/…"
       caches) and its library ("bunyan-llm") are hundreds of megabytes the person chose
       to download, and the photo reader's files ("bunyan-ocr") are fetched once: an
       update must not throw them away. Older ones only: a newer release may be downloading
       while this one takes over (two published close together), and its files are its own. */
    .then(keys => Promise.all(keys.filter(older).map(k => caches.delete(k)))).catch(() => 0).then(later);
}

/* The first update with MEDIA: the thumbnails the old release's cache holds are copied to
   it. The large photos in there are not: they were kept without knowing whether they had
   arrived whole (opaque), and a bad one would now stay for good. */
function moveMedia(keys) {
  return caches.open(MEDIA).then(m => Promise.all(keys.filter(older).map(k =>
    caches.open(k).then(c => c.keys().then(rs => Promise.all(rs.filter(r => isThumb(new URL(r.url)) || isSteps(new URL(r.url))).map(r =>
      Promise.all([m.match(r), c.match(r)]).then(x => !x[0] && x[1] && x[1].status === 200 ? m.put(r, x[1]) : 0))))))));
}
function trimPhotos(c) {
  return c.keys().then(rs => {
    const ph = rs.filter(r => r.url.indexOf("cdn.jsdelivr.net") > -1);
    return Promise.all(ph.slice(0, Math.max(0, ph.length - PHOTOS)).map(r => c.delete(r)));
  });
}

self.addEventListener("message", e => {
  if (e.data === "skipWaiting") self.skipWaiting();
});

/* Cache first, from this worker's own cache (owner, 25 Nov: "the start of the app is very
   slow"). The cache is one release, written whole at install (bunyan-v<VERSION>, every
   file in FILES), so what it holds is exactly the files of this worker's version: there
   is nothing to check with the network on a launch. Before, every script went to the
   network first (no-cache, a round trip each) and the cache was used only when that
   failed or the page itself took 3 s: on a phone's connection, 190 modules in waves of
   imports, seconds before the first screen. It also kept a launch from mixing two
   releases (the page from the network, a module from the cache), the old cause of a
   launch that drew nothing (index.html, the boot guard).
   A new version is fetched in the background (js/app.js reg.update: a new worker installs
   its own cache) and opens the next time the app is come back to, as before. A file
   this cache does not hold (a first visit before the install has finished, a page of
   tools/) comes from the network, and is kept. */
function fresh(req) {
  return fetch(req.mode === "navigate" ? new Request(req.url, {cache: "no-cache", credentials: "same-origin"})
                                     : new Request(req, {cache: "no-cache"})).then(res => {
    if (res && res.status === 200) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
    }
    return res;
  });
}
/* The app's own page: "/" or index.html, with or without a query or a hash. */
function isShell(url) { return /\/(index\.html)?$/.test(url.pathname); }
function appFetch(req) {
  const url = new URL(req.url);
  return caches.open(CACHE).then(c => c.match(req, {ignoreSearch: req.mode === "navigate"}).then(hit => {
    if (hit) return hit;
    if (req.mode === "navigate" && isShell(url))
      return c.match("./index.html").then(h => h || fresh(req));
    return fresh(req).catch(() => req.mode === "navigate" ? c.match("./index.html").then(h => h || Response.error()) : Response.error());
  }));
}

/* A word from the server (server/push.js): one of a few kinds and a language, and the words are here. Nobody's name and
   nothing of anyone's log is on a lock screen. */
const SAY = {
  sug: ["Your trainer suggests a change", "Open Bunyan to see it. Nothing changes until you accept.", "مدربك يقترح تغييرًا", "افتح بنيان لتراه. لا يتغير شيء حتى توافق."],
  chg: ["Your trainer changed your plan", "Open Bunyan to see what is new. You can undo it.", "مدربك غيّر خطتك", "افتح بنيان لترى الجديد. ويمكنك التراجع."],
  say: ["A message from a trainee", "Open Bunyan to read it.", "رسالة من أحد المتدربين", "افتح بنيان لتقرأها."],
  msg: ["A message from your trainer", "Open Bunyan to read it.", "رسالة من مدربك", "افتح بنيان لتقرأها."],
  ans: ["You have an answer", "A trainee answered what you sent.", "وصلك رد", "أحد المتدربين رد على ما أرسلته."],
  need: ["Someone needs you", "One of your trainees could use a hand.", "هناك من يحتاجك", "أحد المتدربين يحتاج إلى مساعدتك."],
  end: ["Someone stopped sharing with you", "Open Bunyan to see who.", "أوقف أحدهم المشاركة معك", "افتح بنيان لترى من."],
  left: ["Your trainer stopped following you", "Nothing more is sent to them.", "توقف مدربك عن متابعتك", "لن يُرسل إليه شيء بعد الآن."],
  done: ["An assessment is ready", "Open Bunyan to review the answers and the plan.", "تقييم جاهز للمراجعة", "افتح بنيان لتراجع الإجابات والخطة."],
  join: ["Your invitation was accepted", "You can follow them now.", "قُبلت دعوتك", "يمكنك متابعته الآن."]
};
self.addEventListener("push", e => {
  let d = {}; try { d = e.data.json(); } catch (x) { d = {}; }
  const ar = d.l === "ar", k = SAY[d.k] ? d.k : "msg", w = SAY[k];
  e.waitUntil(self.registration.showNotification(w[ar ? 2 : 0], {body: w[ar ? 3 : 1], tag: "bunyan-" + k, icon: "icon-512.png", badge: "icon-mono-180.png",
    lang: ar ? "ar" : "en", dir: ar ? "rtl" : "ltr", data: {to: k === "sug" || k === "chg" || k === "msg" || k === "left" ? "mine" : "people"}}));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const to = (e.notification.data || {}).to === "people" ? "people" : "mine";
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(l => {
    const c = l[0]; if (!c) return self.clients.openWindow("./#t=" + to);
    c.postMessage({team: to}); return c.focus();}));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  /* From the first thing asked of this release, page or file: when the page was opened a moment
     before it took over, the opening was the old worker's and nothing else would ask (4.64). */
  if (req.mode === "navigate" || !tidied) e.waitUntil(tidy());

  const url = new URL(req.url);
  const own = url.origin === self.location.origin;
  /* The server's answers (js/engine/room.js, backup.js) are for now, never from a cache: another origin, or /api/ on ours. */
  if (req.headers.has("authorization") || own && /\/api\//.test(url.pathname)) return;

  /* The smart coach's library and its worker (js/vendor/web-llm*.js): loaded only once it
     is switched on, then kept across releases in a cache of their own, so the coach works
     offline after an update. Cache first; the file is versioned in its name's header. */
  if (own && /\/js\/vendor\/web-llm[^/]*\.js$/.test(url.pathname)) {
    e.respondWith(caches.open("bunyan-llm").then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.status === 200) c.put(req, res.clone());
      return res;}))));
    return;
  }
  /* The photo reader (js/vendor/ocr/: its library, worker, core and language data):
     fetched the first time a photo is read, then kept across releases, cache first. */
  if (own && /\/js\/vendor\/ocr\/[^/]+$/.test(url.pathname)) {
    e.respondWith(caches.open("bunyan-ocr").then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.status === 200) c.put(req, res.clone());
      return res;}))));
    return;
  }
  /* How every exercise is done (590 KB): kept across releases, so an update does not cost the download again, and
     looked at anew behind the copy in hand (27 Dec: an exercise took seconds to open after each update). */
  if (own && isSteps(url)) {
    const net = () => fetch(new Request(req.url, {cache: "no-cache"})).then(res => {
      if (res && res.status === 200) { const copy = res.clone(); return caches.open(MEDIA).then(c => c.put(req.url, copy)).catch(() => 0).then(() => res); }
      return res;
    });
    e.respondWith(caches.open(MEDIA).then(c => c.match(req.url)).then(hit => {
      if (!hit) return net();
      e.waitUntil(net().catch(() => 0));
      return hit;
    }));
    return;
  }
  const isApp = req.mode === "navigate" ||
                (own && /(\/|\.html|\.js|\.json|\.webmanifest)$/.test(url.pathname));

  if (isApp) {
    /* Cache first: this worker's release, whole (appFetch). The page and its modules
       always come from the same release (the PR #5 bug). */
    e.respondWith(appFetch(req));
    return;
  }

  // Open Food Facts: always live, never cached, never blocking.
  if (req.url.indexOf("openfoodfacts.org") > -1) return;

  /* Map tiles (js/ui/streetmap.js): it keeps its own, in "bunyan-map". */
  if (url.hostname === "tiles.openfreemap.org") return;

  /* Large exercise photos: kept once seen, across releases. Asked for with CORS, so that
     a failure can be told from a picture and is never kept. */
  if (url.hostname === "cdn.jsdelivr.net") {
    e.respondWith(caches.open(MEDIA).then(c => c.match(req.url).then(hit => hit ||
      fetch(req.url, {mode: "cors", credentials: "omit"}).then(res => {
        if (res.ok) { const copy = res.clone(); e.waitUntil(c.put(req.url, copy).then(() => trimPhotos(c)).catch(() => 0)); }
        return res;
      }).catch(() => fetch(req)).catch(() => new Response("", {status: 404})))));
    return;
  }

  // Images and everything else: cache first, refresh in the background.
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(own && isThumb(url) ? MEDIA : CACHE).then(c => c.put(req, copy)).catch(() => 0);
        }
        return res;
      }).catch(() => hit || new Response("", {status: 404}));
      return hit || net;
    })
  );
});
