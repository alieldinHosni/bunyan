/* The food search (engine/foodsearch.js, 4.96; owner: "a very smart and powerful search engine, in both Arabic and
   English"). The exam in tests/food-search.json was written by three other models from the food list alone; the rest is
   what must hold for every food there is, those waiting for a photo too. */
import {findFoods, FOODDB as ALL, foodName, homeName} from "../nutrition.js";
import {findFood, waysOf} from "../foodsearch.js";
import {DEF, normalize} from "../../schema.js";
import {S, setS} from "../../state.js";

function run(t){
  /* All but the twin that is never found (hid; foodsaid.test.js holds it to one). */
  var FOODDB=ALL&&ALL.filter(function(f){return !f.hid;});
  if(!FOODDB||!globalThis.FOOD_EXAM){t.ok(false,"the food list and the exam are needed");return;}
  var keep=S;setS(normalize(JSON.parse(JSON.stringify(DEF))));
  var ids=function(q){return findFoods(q).map(function(x){return x.f.id;});};
  var bad=[];globalThis.FOOD_EXAM.cases.forEach(function(c){var r=ids(c[0]),e=[];
    if(c[1].length&&c[1].indexOf(r[0])<0)e.push("first "+r[0]);var m=c[2].filter(function(i){return r.indexOf(i)<0;});if(m.length)e.push("missing "+m.slice(0,4));
    var n=c[3].filter(function(i){return r.slice(0,8).indexOf(i)>=0;});if(n.length)e.push("has "+n);if(e.length)bad.push(c[0]+": "+e.join(", "));});
  t.eq(bad,[],"the exam: "+globalThis.FOOD_EXAM.cases.length+" searches, in Arabic, its dialects, English and Arabic in Latin letters");
  /* Each food first by its own name, in both languages (or a food of the same name before it). */
  ["en","ar"].forEach(function(l){S.prefs.lang=l;var late=FOODDB.filter(function(f){var q=foodName(f),r=findFoods(q);for(var i=0;i<r.length;i++){if(r[i].f===f)return false;if(foodName(r[i].f).replace(/\s/g,"").toLowerCase()!==q.replace(/\s/g,"").toLowerCase())return true;}return true;}).map(function(f){return foodName(f);});
    t.eq(late,[],"every food first by its own name, "+l);});
  /* No two foods the same name in Arabic, so what is picked is known (4.96); the two dishes that are in the list twice aside. */
  S.prefs.lang="ar";var seen={},same=[];FOODDB.forEach(function(f){var n=foodName(f);if(seen[n]&&["corn_flakes","mahalabia"].indexOf(seen[n])<0)same.push(n);seen[n]=f.id;});t.eq(same,[],"no two foods with one Arabic name");S.prefs.lang="en";
  /* The famous name of each dish of here, shown beside its English one, finds it first (owner, 31 Dec: "make sure the food has their famous names"). */
  var far=[];FOODDB.forEach(function(f){var q=homeName(f);if(q&&ids(q)[0]!==f.id)far.push(q+" of "+f.n);});t.eq(far,[],"every famous name finds its own dish first");
  t.eq(["صينية بطاطس","صينية بطاطس باللحمة","sineyet batates","بطاطس مسبكة","رز بلبن","مسقعة من غير لحمة"].map(function(q){return ids(q)[0];}),["batates_sineya","batates_forn","batates_forn","batates_stew","rice_pudding","mesaa3a"],"as they are asked for at home");
  /* The owner's: a word anywhere in the name finds it, first, second or third. */
  S.prefs.lang="en";var lost=[];FOODDB.forEach(function(f){f.n.toLowerCase().replace(/['’]/g,"").split(/[^a-zà-ÿ]+/).forEach(function(w){if(w.length>3&&!/^(with|only|part|home)$/.test(w)&&ids(w).indexOf(f.id)<0)lost.push(w+" of "+f.n);});});
  t.eq(lost,[],"any word of a name finds it");
  var hen=FOODDB.filter(function(f){return /chicken/i.test(f.n);}).map(function(f){return f.id;}),all=function(q){var r=ids(q);return hen.filter(function(i){return r.indexOf(i)<0;});};
  t.eq([all("chicken"),all("فرخة"),all("فراخ"),all("دجاج"),all("جاج"),all("ferakh"),hen.length>=50],[[],[],[],[],[],[],true],"chicken, every one, by any of its names");
  /* Their own foods, what they eat often, and what is not there. */
  S.myFoods=[{id:"m1",n:"كيكة تيتة",kcal:300,per:100,p:4,c:40,f:12,s:[["100 g",100]],cat:"My Foods"}];t.eq(ids("تيته")[0],"m1","a food of their own");
  S.freq={yogurt_fruit:9};t.eq([ids("fruit yogurt")[0],ids("zzqx").length,ids("").length],["yogurt_fruit",0,0],"nothing for nothing");
  t.eq(findFood("milk",FOODDB,"k",{limit:3}).length,3,"no more than asked for");t.ok(waysOf("زبادي").indexOf("yogurt")>=0,"another way to say it, for the products");
  setS(keep);}
export {run};
