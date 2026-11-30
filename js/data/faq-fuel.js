/* Bunyan — the answer bank's "Eating before training" entry, on its own (road map step
   3: a lighter start). The Today card's line before a session (js/engine/dayfuel.js)
   says its paragraphs, and is drawn at start; the whole bank (js/data/faq.js, 134 KB)
   is the coach's and loads with it. faq.js puts this entry back in its place, so the
   bank, its order and its Arabic are as they were: one entry, written once. */
var PRE_WORKOUT={id:"pre-workout",group:"food",title:["Eating before training","الأكل قبل التمرين"],glyph:"bowl",
 ex:["what to eat before workout","pre workout meal","should i eat before the gym","training on an empty stomach","how long before training should i eat","fasted training",
   "اكل ايه قبل التمرين","اتمرن على معده فاضيه","قبل الجيم اكل ايه","اكل قبل التمرين بقد ايه"],
 need:/before|pre|empty|fasted|قبل|فاضي|صايم/,
 beats:["eat","rest","today"],
 a:[["Before long or hard training, carbs refill the stores used overnight; quick, easy-to-digest carbs suit the last bit before you start.",
     "قبل التدريب الطويل أو الشاق، تعيد الكربوهيدرات ملء المخزون الذي استُهلك ليلًا، والكربوهيدرات السريعة سهلة الهضم تناسب الوقت الأخير قبل البدء."],
    ["Drink too: about 400 to 600 ml in the 20 to 30 minutes before you start.","واشرب أيضًا: نحو 400 إلى 600 مل في الـ20 إلى 30 دقيقة قبل البدء."],
    {n:["The textbooks give no exact time to eat before training, so I won't set one.","لا تحدد المراجع وقتًا دقيقًا للأكل قبل التدريب، فلن أحدد وقتًا."]},
    {mine:1}],
 src:["nutrition-principles:carbohydrate · timing","nutrition-principles:carbohydrate · blood sugar","nutrition-principles:hydration · protocol"]};
export {PRE_WORKOUT};
