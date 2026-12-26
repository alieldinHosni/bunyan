/* Bunyan — what every coach answer is made of (docs/COACH-AGENT.md C-2)
   The chat's answers (js/ui/views/chat.js, and the topic modules split out of it under
   js/ui/answers/) are built from these: an answer object, its paragraphs, list, notes,
   sources and buttons, a template filled, and the language an answer is worked out in.
   Moved here as they were, so the answers can leave chat.js without changing a word. */
import {t} from "../../i18n/dict.js";
import {S} from "../../state.js";
import {setLang} from "../../util.js";

function fill(s,o){Object.keys(o).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
function list(a){return a.join(S.prefs.lang==="ar"?"، ":", ");}
/* A meal's foods. The database names carry their own commas ("Lentils, Cooked"), so a
   comma between them would run two foods into one. */
function foods(a){return a.join(" + ");}
/* An answer: paragraphs (p), a list (l), a small note (n), and its buttons. */
function A(){return {b:[],acts:[],src:[]};}
function p(a,s){a.b.push({p:agree(s)});return a;}
function l(a,items){if(items.length)a.b.push({l:items.map(agree)});return a;}
function n(a,s){a.b.push({n:agree(s)});return a;}
/* Arabic counts by the number: 3 أيام, 27 يومًا, 100 يوم. A template has one form for every figure, so the
   noun after a figure is put right here; and a prefix written on its own ("لـتضخيم") joins its word. */
var COUNTED=[["يوم","أيام","يومًا"],["ليلة","ليالٍ","ليلة"],["أسبوع","أسابيع","أسبوعًا"],["مرة","مرات","مرة"],["مجموعة","مجموعات","مجموعة"],["تمرين","تمارين","تمرينًا"],["ساعة","ساعات","ساعة"],["دقيقة","دقائق","دقيقة"],["خطوة","خطوات","خطوة"],["حصة","حصص","حصة"],["عدّة","عدّات","عدّة"],["وجبة","وجبات","وجبة"],["شهر","أشهر","شهرًا"],["كيلو","كيلوات","كيلو"]];
var FORM={};COUNTED.forEach(function(c){c.forEach(function(w){FORM[w]=c;});});
var COUNT=new RegExp("(\\d[\\d,]*(?:\\.\\d+)?) ("+Object.keys(FORM).sort(function(a,b){return b.length-a.length;}).join("|")+")(?![\\u0621-\\u0652])","g");
function agree(s){
  s=String(s==null?"":s);if(!/[\u0600-\u06FF]/.test(s))return s.replace(/\b(?:in|over) ((?:this|last) (?:week|month)|yesterday)\b/g,"$1");
  return s.replace(COUNT,function(m,d,w){var x=+d.replace(/,/g,""),c=FORM[w],r=x%100;
      return d+" "+(x!==Math.floor(x)?c[0]:x===1||x===2||x===0?w:r>=3&&r<=10?c[1]:r>=11?c[2]:c[0]);})
    .replace(/(^|[^\u0600-\u06FF])لـال(?=[\u0621-\u064A])/g,"$1لل").replace(/(^|[^\u0600-\u06FF])([لب])ـ(?=[\u0621-\u064A])/g,"$1$2");}
/* Where a technical answer comes from: the knowledge entry, by file and section. */
var SRCNAME={"acute-variables":"Training variables","nutrition-principles":"Nutrition principles","scope":"Scope of practice"};
function src(a,ref){if(!ref)return a;var f=ref.split(" ")[0];a.src=(a.src||[]).concat([t(SRCNAME[f]||f)+" "+ref.slice(f.length+1)]);return a;}
function act(a,label,attrs){a.acts.push({l:label,a:attrs});return a;}
function noTags(s){return String(s||"").replace(/<[^>]+>/g,"");}
/* Run fn as if the app were in language l: t(), exercise and plan names and dates all
   follow S.prefs.lang, so an Arabic question gets an Arabic answer in the English app.
   Nothing is saved meanwhile, and the language is always put back. */
function uiLang(){return S.prefs&&S.prefs.lang==="ar"?"ar":"en";}
function withLang(l,fn){
  var was=uiLang();if(!l||l===was)return fn();
  S.prefs.lang=l;setLang(l);
  try{return fn();}finally{S.prefs.lang=was;setLang(was);}}
/* The reading of the sentence (js/coach/understand.js) an answer was asked with, or an
   empty one. */
function rd(it){return it&&it.reading||{entities:{exercise:[],muscle:[],equipment:[],numbers:[],weekdays:[]}};}

export {A, act, agree, fill, foods, l, list, n, noTags, p, rd, src, SRCNAME, uiLang, withLang};
