/* Bunyan — the chat's opening (owner, 27 Dec: "enhance the design of this to match the
   spirit of the app now")

   Each question offered before a conversation starts is a row like the rest of the app's:
   its picture, the question, and what it is about today, from the person's own plan and
   log. Loaded with the chat (js/ui/views/chat.js), not at the start. A figure is shown
   only when there is one; with nothing to say the row is the question alone. */
import {t} from "../i18n/dict.js";
import {S, split} from "../state.js";
import {esc, fmtN, num, today} from "../util.js";
import {fmtW} from "../units.js";
import {exName, planName} from "../i18n/exnames.js";
import {exThumb} from "../data/exercises.js";
import {foodPhoto} from "../data/foodicons.js";
import {isActivity} from "../data/activities.js";
import {addDaysISO, planOn} from "../engine/dayplan.js";
import {mealName, mealSlots, nextMeal, planFor} from "../engine/meals.js";
import {eatenToday} from "../engine/formulas.js";
import {weekDates} from "../engine/schedule.js";
import {ASK} from "./ask.js";
import {glyph} from "./glyphs.js";
import {dayCover, dayPicSrc, restPic} from "./views/train.js";

function fill(s,o){return s.replace(/\{(\w)\}/g,function(m,k){return o[k]!=null?o[k]:m;});}
function photo(src){return src?'<img src="'+esc(src)+'" alt="" decoding="async">':"";}
function day(iso){
  var p=planOn(split(),iso);
  if(p.kind==="done")return {sub:t("Done today"),pic:p.day?dayCover(split(),p.day):""};
  if(!p.day||p.rest)return {sub:p.rest?t("Rest day"):"",pic:p.rest?photo(dayPicSrc(restPic(iso))):"",g:"moon"};
  var n=(p.day.ex||[]).length;
  return {sub:planName(p.day.name)+" · "+(n===1?t("1 exercise"):fill(t("{n} exercises"),{n:n})),pic:dayCover(split(),p.day)};}
/* A picture of the meal that comes next, as planned; else of the last food logged. */
function mealPic(){
  var ids=[nextMeal(today())].concat(mealSlots().map(function(s){return s.id;})),i,k,f;
  for(i=0;i<ids.length;i++){var pl=planFor(ids[i],today());for(k=0;k<pl.length;k++){f=foodPhoto(pl[k]);if(f)return f;}}
  var ds=Object.keys(S.days||{}).sort().reverse().slice(0,7);
  for(i=0;i<ds.length;i++){var ms=(S.days[ds[i]]||{}).meals||{},ks=Object.keys(ms);
    for(k=0;k<ks.length;k++){var it=((ms[ks[k]]||{}).items||[]).map(function(x){return foodPhoto(x);}).filter(Boolean)[0];if(it)return it;}}
  return "";}
function left(){
  var g=S.goals||{};if(!num(g.kcal))return "";
  var e=eatenToday(today()),k=Math.round((num(g.kcal)-e.kcal)/10)*10,p=Math.round(num(g.p)-e.p);
  if(k<=50)return t("Today's calories are reached");
  return p>5?fill(t("{k} kcal and {p} g protein left"),{k:fmtN(k),p:p}):fill(t("{k} kcal left"),{k:fmtN(k)});}
/* A week as seven marks, filled on the days trained. */
function weekMarks(iso){
  var on={},n=0,w=weekDates(iso);
  (S.sessions||[]).forEach(function(s){if(w.indexOf(s.date)>=0){on[s.date]=1;}});
  var plan=0;w.forEach(function(d){if(on[d])n++;if(d>=today()&&!on[d]){var p=planOn(split(),d);if(p.day&&!p.rest)plan++;}});
  return {n:n,of:n+plan,pic:'<span class="cp-wk">'+w.map(function(d){return '<i'+(on[d]?' class="on"':d===today()?' class="now"':'')+'></i>';}).join("")+'</span>'};}
/* The weigh-ins as a line, once there are enough to have a shape. */
function weightLine(){
  var b=(S.body||[]).filter(function(x){return num(x.weight);}).slice().sort(function(a,c){return a.date<c.date?-1:1;});
  if(!b.length)return {sub:t("No weigh-ins yet"),g:"scale"};
  var l=b.slice(-10).map(function(x){return num(x.weight);}),sub=fmtW(l[l.length-1]);
  if(l.length<4)return {sub:sub,g:"scale"};
  var lo=Math.min.apply(null,l),hi=Math.max.apply(null,l),r=Math.max(hi-lo,1),mid=(hi+lo)/2;
  var pt=l.map(function(v,i){return (10+i*40/(l.length-1)).toFixed(1)+","+(30-(v-mid)/r*22).toFixed(1);});
  return {sub:sub,pic:'<svg class="cp-ln" viewBox="0 0 60 60" aria-hidden="true"><polyline points="'+pt.join(" ")+'"/><circle cx="'+pt[pt.length-1].split(",")[0]+'" cy="'+pt[pt.length-1].split(",")[1]+'" r="3.5"/></svg>'};}
function about(id){
  if(id==="today")return day(today());
  if(id==="tomorrow"){var d=day(addDaysISO(today(),1));return d;}
  if(id==="weights"){
    var p=planOn(split(),today()),e=((p.day&&!p.rest&&p.day.ex)||[]).filter(function(x){return !isActivity(x.name);})[0];
    var im=e&&exThumb(e.name);return e?{sub:exName(e.name),pic:im?photo(im):"",g:"dumbbell",fig:1}:{g:"dumbbell"};}
  if(id==="rest")return {sub:left(),g:"bowl"};
  if(id==="eat"){var m=mealPic(),k=num((S.goals||{}).kcal)-eatenToday(today()).kcal;
    return {sub:mealName(nextMeal(today()))+(k>50?" · "+fill(t("{k} kcal left"),{k:fmtN(Math.round(k/10)*10)}):""),pic:photo(m),g:"bowl"};}
  if(id==="protein"){var g=S.goals||{};return {sub:num(g.p)?fill(t("{a} of {b} g today"),{a:Math.round(eatenToday(today()).p),b:Math.round(num(g.p))}):"",g:"shaker"};}
  if(id==="week"||id==="track"){
    var w=weekMarks(id==="week"?addDaysISO(today(),-7):today());
    return {sub:id==="week"?(w.n===1?t("1 workout"):fill(t("{n} workouts"),{n:w.n})):w.of?fill(t("{a} of {b} workouts"),{a:w.n,b:w.of}):"",pic:w.pic};}
  if(id==="weight")return weightLine();
  return {g:{strong:"medal",balance:"balance",plan:"clipboard",sore:"moon",busy:"dumbbell",calories:"flame",water:"drop",goal:"target"}[id]||"question"};}
function openRow(id){
  var a;try{a=about(id);}catch(e){a={g:"question"};}
  return '<button class="cp-chip cp-row" data-chatq="'+id+'"><span class="cp-pic'+(a.pic?a.fig?" fig":"":" g")+'" aria-hidden="true">'+(a.pic||glyph(a.g||"question"))+'</span>'
   +'<span class="cp-rt"><b>'+esc(t(ASK[id]))+'</b>'+(a.sub?'<small>'+esc(a.sub)+'</small>':'')+'</span></button>';}
export {openRow};
