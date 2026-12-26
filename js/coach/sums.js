/* Bunyan — sums, units and dates, as people ask them (27 Dec: "understand the dumb and stupid question … every easy
   and might be not expected question")
   "80kg in lbs", "half of 45", "20% of 2200", "what day is it", "how many days till friday", "100kg for 5 whats my max".
   Pure: sumOf(text, now, unit) → {k, …} with figures only, or null when the whole message is not one of these.
   The words of the answer are js/ui/answers/ans-simple.js. */
var AD="٠١٢٣٤٥٦٧٨٩";
function tidy(s){return " "+String(s||"").toLowerCase().replace(/[٠-٩]/g,function(d){return AD.indexOf(d);}).replace(/٫/g,".").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/[’'`]/g,"")
  .replace(/(\d),(\d{3})\b/g,"$1$2").replace(/(\d),(\d)/g,"$1.$2").replace(/[?؟!،]/g," ").replace(/,(?!\d)/g," ").replace(/\s+/g," ").trim()+" ";}
var N="(\\d+(?:\\.\\d+)?)";
var U={kg:"kgs?|kilos?|kilograms?|كيلو|كجم|كيلوجرام",lb:"lbs?|pounds?|باوند|رطل",cm:"cms?|centimet(?:er|re)s?|سم|سنتي",ft:"ft|foot|feet|قدم",km:"kms?|kilomet(?:er|re)s?|كم|كيلومتر",mi:"miles?|mi|ميل",l:"litres?|liters?|l|لتر",cup:"cups?|glass(?:es)?|كوب|كوبايه|كوبايات|اكواب",ml:"ml|مل",oz:"oz|ounces?|اونصه",g:"g|grams?|جرام|جم",inch:"inch(?:es)?|in|بوصه"};
var TO={kg:"lb",lb:"kg",cm:"ft",ft:"cm",km:"mi",mi:"km",l:"cup",cup:"ml",oz:"g",g:"oz",inch:"cm",ml:"cup"};
var IN=" (?:in|to|into|is how many|equals how many|how many|as|كام|بال|بـ|ب|يعني كام|يساوي كام|تساوي كام|فيها كام|الي) ?(?:ال)?";
function conv(v,a,b){
  if(a==="kg"&&b==="lb")return v*2.20462;if(a==="lb"&&b==="kg")return v/2.20462;
  if(a==="km"&&b==="mi")return v/1.60934;if(a==="mi"&&b==="km")return v*1.60934;
  if(a==="ft"&&b==="cm")return v*30.48;if(a==="cm"&&b==="ft")return v/30.48;if(a==="inch"&&b==="cm")return v*2.54;if(a==="cm"&&b==="inch")return v/2.54;
  if(a==="l"&&b==="cup")return v*4;if(a==="l"&&b==="ml")return v*1000;if(a==="ml"&&b==="l")return v/1000;if(a==="cup"&&b==="ml")return v*250;if(a==="cup"&&b==="l")return v/4;if(a==="ml"&&b==="cup")return v/250;
  if(a==="oz"&&b==="g")return v*28.3495;if(a==="g"&&b==="oz")return v/28.3495;if(a==="kg"&&b==="g")return v*1000;if(a==="g"&&b==="kg")return v/1000;return null;}
function unit(w){for(var k in U)if(new RegExp("^(?:بال|ب|ال)?(?:"+U[k]+")$").test(w))return k;return "";}
var ANYU=Object.keys(U).map(function(k){return U[k];}).join("|");
var DAYS=[[1,"mon(?:day)?|الاتنين|الاثنين"],[2,"tue(?:s|sday)?|التلات|الثلاثاء"],[3,"wed(?:nesday)?|الاربع|الاربعاء"],[4,"thu(?:rs|rsday)?|الخميس"],[5,"fri(?:day)?|الجمعه"],[6,"sat(?:urday)?|السبت"],[7,"sun(?:day)?|الحد|الاحد"]];
function iso(d){return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);}
function plus(d,n){var x=new Date(d.getTime());x.setDate(x.getDate()+n);return x;}
function r(v,p){var k=Math.pow(10,p==null?2:p);return Math.round(v*k)/k;}
function sumOf(text,now){
  var f=tidy(text),m,a,b;now=now||new Date();
  if(f.length>70)return null;
  var g=f.replace(/^ (?:so |ok |hey |and |what is |whats |what s |how much is |how many is |calculate |convert |طب |هو |يعني )+/," ").replace(/ (?:please|pls|coach|يا كوتش|بقي) $/," ");
  /* Dates and time. */
  if(/^ (?:what time is it|time|the time|what is the time|time now|whats the time|الساعه كام|كام الساعه|الوقت كام)(?: now| دلوقتي)? $/.test(f)||/^ time(?: now)? $/.test(g))return {k:"time",h:now.getHours(),m:now.getMinutes()};
  if(/^ (?:what day is (?:it|today|it today)|(?:the )?(?:day|date)(?: today| is it| is today|)|todays date|today is what day|what date is (?:it|today)|date|(?:ال|ان)?(?:نهارده|انهارده) ايه في الايام|النهارده (?:يوم ايه|كام|كام في الشهر)|احنا (?:النهارده )?(?:يوم )?(?:ايه|كام)(?: النهارده)?|اليوم ايه|تاريخ النهارده) $/.test(g)||/^ what day is it/.test(f)&&f.length<26)return {k:"date",d:iso(now)};
  if(/^ (?:احنا )?(?:في )?شهر (?:كام|ايه) $|^ (?:what month is (?:it|this)|month is it) $/.test(f))return {k:"date",d:iso(now)};
  if(/^ (?:the )?(?:date|day) (?:tomorrow|tmrw|tmr)|^ what day is (?:tomorrow|tmrw)|^ بكره (?:كام في الشهر|يوم ايه|ايه في الايام)/.test(g)||/^ (?:whats|what is) (?:the )?date (?:tomorrow|tmrw)/.test(f))return {k:"date",d:iso(plus(now,1)),at:1};
  if((m=/^ (?:what day is|what day of the week is|يوم) (?:the )?(\d{1,2})(?:st|nd|rd|th)?(?: الجاي)?(?: (?:يطلع|يبقي|هيبقي) (?:ايه|يوم ايه)| of (?:the|this) month|) $/.exec(f))&&+m[1]>=1&&+m[1]<=31){
    a=new Date(now.getFullYear(),now.getMonth(),+m[1]);if(+m[1]<now.getDate())a=new Date(now.getFullYear(),now.getMonth()+1,+m[1]);if(a.getDate()===+m[1])return {k:"date",d:iso(a),at:2};}
  if(/(?:^| )(?:how many days|days|how long|كام يوم) (?:.* )?(?:till|til|until|to|left|before|على|علي|ل)/.test(f)||/^ days (?:till|until|to) /.test(f)){
    if(/new year|راس السنه|السنه الجديده/.test(f)){a=new Date(now.getFullYear()+1,0,1);return {k:"until",n:Math.round((a-new Date(now.getFullYear(),now.getMonth(),now.getDate()))/864e5),d:iso(a)};}
    for(var i=0;i<7;i++)if(new RegExp("(?:^| |ل|على |علي )(?:"+DAYS[i][1]+") ").test(f)){b=now.getDay()||7;a=(DAYS[i][0]-b+7)%7;return {k:"until",n:a,d:iso(plus(now,a)),wd:DAYS[i][0]};}
    if(/weekend|الويك ?اند|نهايه الاسبوع/.test(f)){a=(6-(now.getDay()||7)+7)%7;return {k:"until",n:a,d:iso(plus(now,a)),wd:6};}}
  /* Units: "80kg in lbs", "6 foot in cm", "5 miles km", "5 foot 9 in cm". */
  if((m=/^ (\d) ?(?:ft|foot|feet|') ?(\d{1,2})(?: ?(?:in|inch|inches|"))? (?:in|to|into) (?:cm|centimet\S+) $/.exec(g)))return {k:"unit",v:+m[1],v2:+m[2],a:"ft",b:"cm",r:r(+m[1]*30.48+ +m[2]*2.54,0)};
  if((m=new RegExp("^ "+N+" ?("+ANYU+")(?:"+IN+"| )("+ANYU+")(?: (?:is that|are that|كام|دي|ده))? $").exec(g))||(m=(function(z){return z&&[0,z[2],z[3],z[1]];})(new RegExp("^ (?:how many )?("+ANYU+") (?:in|is|are|are in|في) "+N+" ?("+ANYU+") $").exec(f)))){
    a=unit(m[2]);b=unit(m[3]);var v=a&&b&&a!==b?conv(+m[1],a,b):null;if(v!=null)return {k:"unit",v:+m[1],a:a,b:b,r:r(v,/^(cm|ml|g)$/.test(b)?0:b==="cup"?1:1)};}
  /* A lift's max, a set's volume, the energy in macros. */
  if((m=new RegExp("^ (?:"+N+" ?(?:kgs?|kilos?|كيلو|lbs?)? ?(?:for|x|×|في) ?(\\d{1,2})(?: reps?)?) .*(?:max|1rm|one rep|ماكس|اقصي)").exec(f))&&+m[2]>0)return +m[2]>12?{k:"maxno"}:{k:"max",w:+m[1],n:+m[2],r:r(+m[1]*(1+(+m[2]===1?0:+m[2]/30)),1)};
  if((m=new RegExp("^ (\\d{1,2}) ?(?:x|×|sets of|في) ?(\\d{1,2})(?: reps?)? (?:at|with|@|by|على|علي|ب) ?"+N+" ?(?:kgs?|kilos?|lbs?|كيلو)?.*(?:volume|total|حجم|اجمالي)").exec(f)))return {k:"volume",s:+m[1],n:+m[2],w:+m[3],r:r(+m[1]*+m[2]*+m[3],1)};
  if(/(calories|kcal|cals|سعر)/.test(f)){var MW=["(?:protein|بروتين)","(?:carbs?|كارب\\S*)","(?:fats?|دهون)"],pick=function(aft){return MW.map(function(w){var z=new RegExp(aft?w+" ?(\\d+)":"(\\d+) ?(?:g|grams?|جرام|جم)? ?(?:of )?"+w).exec(f);return z?+z[1]:null;});};
    a=pick(true);if(a.some(function(x){return x==null;}))a=pick(false);
    if(a.every(function(x){return x!=null;})){return {k:"macros",p:a[0],c:a[1],f:a[2],r:a[0]*4+a[1]*4+a[2]*9};}}
  if(/^ (?:a )?(\d{1,2}) ?(?:x|×) ?(\d{1,2})(?: mean| means| (?:يعني )?ايه)? $/.test(g)&&(m=/(\d{1,2}) ?(?:x|×) ?(\d{1,2})/.exec(g))&&/what|mean|يعني|ايه/.test(f))return {k:"setsreps",s:+m[1],n:+m[2]};
  /* Plain sums. */
  var S=function(v,e){return isFinite(v)?{k:"sum",r:r(v),e:e}:null;};
  if((m=new RegExp("^ (?:half|نص|نصف) (?:of |)"+N+"(?: ?kgs?| كيلو| كام)? $").exec(g)))return S(+m[1]/2,m[1]+" ÷ 2");
  if((m=new RegExp("^ (?:double|twice|ضعف) (?:of |)"+N+"(?: ?kgs?| كيلو| كام)? $").exec(g)))return S(+m[1]*2,m[1]+" × 2");
  if((m=new RegExp("^ "+N+" ?(?:%|percent|per cent|في الميه|بالميه) (?:of|من) "+N+"(?: ?kgs?| كيلو| كام)? $").exec(g)))return S(+m[1]*+m[2]/100,m[1]+"% × "+m[2]);
  if((m=new RegExp("^ "+N+" ?(?:%|percent) (more|less|lower|higher|over|under|above|below|off|اكتر|اقل) (?:than |then |من )?"+N+" $").exec(g)))return S(+m[3]*(1+(/less|lower|under|below|off|اقل/.test(m[2])?-1:1)*+m[1]/100),m[3]+(/less|lower|under|below|off|اقل/.test(m[2])?" − ":" + ")+m[1]+"%");
  if((m=new RegExp("^ (?:add|زود|ضيف) "+N+" (?:to|on|على|علي|ل) "+N+" $").exec(g)))return S(+m[2]+ +m[1],m[2]+" + "+m[1]);
  if((m=new RegExp("^ (?:take|subtract|شيل|اطرح) "+N+" (?:from|off|من) "+N+" $").exec(g)))return S(+m[2]-+m[1],m[2]+" − "+m[1]);
  if((m=new RegExp("^ "+N+" ?(\\+|plus|زائد|\\-|−|minus|take away|less|ناقص|\\*|x|×|times|multiplied by|ضرب|في|\\/|÷|divided by|over|على|علي) ?"+N+"(?: كام| =| equals)? $").exec(g))){
    a=+m[1];b=+m[3];var o=/\+|plus|زائد/.test(m[2])?"+":/minus|take|less|ناقص|^[-−]$/.test(m[2])?"−":/\/|÷|div|over|عل/.test(m[2])?"÷":"×";
    if(o==="÷"&&!b)return null;return S(o==="+"?a+b:o==="−"?a-b:o==="÷"?a/b:a*b,m[1]+" "+o+" "+m[3]);}
  return null;}
export {conv, sumOf};
