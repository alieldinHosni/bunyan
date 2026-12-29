/* The exercise search (engine/exsearch.js, 5.21; owner: "sometimes I search and I don't find the exercise … because the
   name is different"). The exam in tests/exercise-search.json was written by other models from the list of names alone;
   the rest is what must hold for every exercise there is. */
import {EXDB, LIB, setAlso} from "../../data/exercises.js";
import {ALSO} from "../../data/exalso.js";
import {searchEx, warm} from "../exsearch.js";
import {exArabic, exName} from "../../i18n/exnames.js";
import {matchExercise} from "../exmatch.js";
import {loadWhole} from "../../i18n/dict.js";
import {DEF, normalize} from "../../schema.js";
import {S, setS} from "../../state.js";
async function run(t){
  await loadWhole();
  if(!globalThis.EX_EXAM){t.ok(false,"the exam is needed");return;}
  var keep=S;setS(normalize(JSON.parse(JSON.stringify(DEF))));setAlso(ALSO);
  var o={key:"ar",ar:exArabic},ids=function(q){return searchEx(q,o).list.map(function(l){return l[0];});};
  var bad=[];globalThis.EX_EXAM.cases.forEach(function(c){var r=ids(c[0]),e=[];
    if(c[1].length&&c[1].indexOf(r[0])<0)e.push("first "+r[0]);var m=(c[2]||[]).filter(function(n){return r.indexOf(n)<0;});if(m.length)e.push("missing "+m.slice(0,3));
    var n=(c[3]||[]).filter(function(x){return r.slice(0,8).indexOf(x)>=0;});if(n.length)e.push("has "+n);if(e.length)bad.push(c[0]+": "+e.join(", "));});
  t.eq(bad,[],"the exam: "+globalThis.EX_EXAM.cases.length+" searches, in English, Arabic and Arabic in Latin letters");
  ["en","ar"].forEach(function(lang){S.prefs.lang=lang;
    t.eq(LIB.filter(function(l){var q=exName(l[0]),r=ids(q);return r[0]!==l[0]&&exName(r[0])!==q&&r.indexOf(l[0])>2||r.indexOf(l[0])<0;}).map(function(l){return l[0];}),[],"every exercise by its own name, "+lang);});
  var far=[];Object.keys(ALSO).forEach(function(n){ALSO[n].split(";").forEach(function(a){var i=ids(a).indexOf(n);if(i<0||i>4)far.push(a+" of "+n);});});
  t.eq(far,[],"every other name leads to its exercise");
  t.eq([ids("zzqx").length,ids("").length,ids("   ").length],[0,0,0],"nothing for nothing");
  var r=searchEx("incline flamingo press",o);t.eq([r.near,r.list.length>0],[true,true],"a word nothing answers is let go, and said");
  t.eq([ids("bicycle crunch")[0],ids("assault bike")[0],EXDB["Bicycle Crunch"].m],["Bicycle Crunch","Air Bike","Core"],"the crunch and the machine are two things");
  t.eq(searchEx("press",{key:"ar",ar:exArabic,mine:function(n){return n==="Tate Press"?3:0;}}).score["Tate Press"]>searchEx("press",o).score["Tate Press"],true,"their own, sooner");
  LIB.push(["Zeppelin Raise","Shoulders","Dumbbell",0,"","Strength",[]]);t.eq(ids("zepelin raise")[0],"Zeppelin Raise","one of their own, with a letter wrong");LIB.pop();
  t.eq([ids("zeppelin")[0]==="Zeppelin Raise",warm(o,0)],[false,true],"and gone when it is");
  t.eq(matchExercise("Tib Raise").name,"Tibialis Raise","a coach's program, read by the same names");
  setS(keep);}
export {run};
