/* Bunyan — the trainer's assistant (5.32)
   Owner, 30 Dec: "the trainer will have two things: a coach normally, that we have in the app, and a trainer assistant in that
   part that is extra for trainers, that helps them track and manage their trainee". The round button on the trainees' pages
   opens it, in place of the coach. It reads what the trainees share, says what stands out and has the words or the change
   ready; the trainer decides. Everything is worked out on this phone (js/engine/team.js weekOf, fixesOf). */
import {t} from "../i18n/dict.js";
import {S} from "../state.js";
import {esc, fmtN} from "../util.js";
import {fmtW} from "../units.js";
import {weekOf} from "../engine/team.js";
import {SHEETS, V} from "./view.js";
import {glyph} from "./glyphs.js";
import {render} from "./render.js";
import {key} from "./handlers/registry.js";
function fill(s,o){Object.keys(o||{}).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
function n(x){return '<span class="num">'+esc(x)+'</span>';}
function name(x){return x.name||t("Someone");}
function live(){return (S.people||[]).filter(function(x){return x.up&&!x.gone;});}
/* One person's week, in short lines: what was done of what was planned. */
function weekLines(x){
  var u=x.up,w=weekOf(u),l=[];
  if(u.sess)l.push([t("Workouts"),w.plan?fill(esc(t("{n} of {k}")),{n:n(w.done),k:n(w.plan)}):n(w.done),w.plan&&w.done<w.plan&&w.done<w.plan-1]);
  if(u.food)l.push([t("Food logged"),fill(esc(t("{n} of 7 days")),{n:n(w.logged||0)}),(w.logged||0)<3]);
  if(w.kcal&&u.t)l.push([t("Calories a day"),fill(esc(t("{n} of {k}")),{n:n(fmtN(w.kcal)),k:n(fmtN(u.t.kcal))}),Math.abs(w.kcal-u.t.kcal)>u.t.kcal*.15]);
  if(w.p&&u.t)l.push([t("Protein a day"),fill(esc(t("{n} of {k}")),{n:n(w.p),k:n(u.t.p)})+' '+esc(t("g")),w.p<u.t.p*.75]);
  if(w.w)l.push([t("Weight"),esc(fmtW(w.w))+(w.rate==null||Math.abs(w.rate)<.05?'':' · '+(w.rate<0?'−':'+')+esc(fmtW(Math.round(Math.abs(w.rate)*10)/10))+' '+esc(t("a week"))),w.flags.some(function(f){return f.k==="fast";})]);
  return {l:l,w:w};}
/* Words for the week, for the trainer to change and send. */
function weekWords(x){
  var u=x.up,w=weekOf(u),ar=!!u.ar,a=[],T=function(e,b){return ar?b:e;};
  if(u.sess&&w.plan)a.push(w.done>=w.plan?T("All "+w.plan+" workouts done this week. Well done!","أكملت تمارين الأسبوع كلها ("+w.plan+"). أحسنت!"):w.done?T(w.done+" of "+w.plan+" workouts this week.","تمرّنت "+w.done+" من "+w.plan+" هذا الأسبوع."):T("No workouts this week yet.","لا تمارين هذا الأسبوع بعد."));
  if(u.food)a.push((w.logged||0)>=5?T("Your food log is good, keep it up.","تسجيل أكلك جيد، استمر."):T("Please log your food every day, so I can help better.","سجّل أكلك كل يوم لأساعدك أكثر."));
  if(w.p&&u.t&&w.p<u.t.p*.85)a.push(T("Aim for "+u.t.p+" g of protein a day.","هدفك "+u.t.p+" جم بروتين يوميًا."));
  if(u.sess&&w.plan&&w.done<w.plan)a.push(T("What got in the way?","ما الذي منعك؟"));
  return a.join(" ");}
var api=null;
/* What may be asked. Of everyone, or of the one whose page is open. */
var ALLQ=[["need","Who needs me?"],["done","Who trained this week?"],["nolog","Who is not logging food?"],["weight","Whose weight is moving?"]],ONEQ=[["week","How is the week going?"],["fix","What should I change?"],["words","Write a message for the week"]];
function person(){var T=V.team;return T&&(T.p==="person"||T.p==="chat")?live().filter(function(x){return x.id===T.id;})[0]||null:null;}
function rowOf(x,sub,bad){return '<button class="fs-row tm-fl" data-asto="'+esc(x.id)+'"><i class="'+(bad?"":"ok")+'" aria-hidden="true"></i><span class="fs-rt"><b>'+esc(name(x))+'</b><small class="q">'+sub+'</small></span><span class="ico ico-chev" aria-hidden="true"></span></button>';}
function answer(q,x){
  var L=live(),none=function(s){return '<p class="tm-kt">'+esc(t(s))+'</p>';},list=function(R,empty){return R.length?'<div class="tm-kl">'+R.join("")+'</div>':none(empty);};
  if(q==="need")return list(L.map(function(y){return [y,api.needs(y)];}).filter(function(p){return p[1];}).sort(function(a,b){return b[1].sev-a[1].sev;}).map(function(p){return rowOf(p[0],api.lineOf(p[0]),p[1].k!=="asm");}),"Nobody needs you now.");
  if(q==="done")return list(L.filter(function(y){return y.up.sess;}).map(function(y){return [y,weekOf(y.up)];}).sort(function(a,b){return b[1].done-a[1].done;}).map(function(p){return rowOf(p[0],p[1].plan?fill(esc(t("{n} of {k} workouts")),{n:n(p[1].done),k:n(p[1].plan)}):fill(esc(t("{n} workouts")),{n:n(p[1].done)}),p[1].plan&&p[1].done<p[1].plan);}),"No workouts are shared with you yet.");
  if(q==="nolog")return list(L.filter(function(y){return y.up.food&&(weekOf(y.up).logged||0)<4;}).map(function(y){return rowOf(y,fill(esc(t("{n} of 7 days")),{n:n(weekOf(y.up).logged||0)}),true);}),"Everyone logs their food.");
  if(q==="weight")return list(L.map(function(y){return [y,weekOf(y.up)];}).filter(function(p){return p[1].w;}).sort(function(a,b){return Math.abs(b[1].rate||0)-Math.abs(a[1].rate||0);}).map(function(p){var r=p[1].rate;return rowOf(p[0],r==null?esc(t("Too few weigh-ins to tell")):Math.abs(r)<.05?esc(t("Steady.")):fill(esc(t(r<0?"Losing about {w} a week.":"Gaining about {w} a week.")),{w:n(fmtW(Math.round(Math.abs(r)*10)/10))}),p[1].flags.some(function(f){return f.k==="fast";}));}),"No weigh-ins are shared with you yet.");
  if(!x)return "";
  if(q==="week"){var W=weekLines(x);return W.l.length?W.l.map(function(l){return '<div class="tm-ln"><span>'+esc(l[0])+'</span><span'+(l[2]?' class="as-w"':'')+'>'+l[1]+'</span></div>';}).join(""):none("Nothing is shared yet.");}
  if(q==="fix"){var F=weekOf(x.up).flags;return F.length?'<div class="tm-kl">'+F.slice(0,4).map(function(f){return '<button class="fs-row tm-fl" data-tmfix="'+esc(x.id+"|"+f.k)+'"><i aria-hidden="true"></i><span class="fs-rt"><b>'+api.flagSays(f,x,true)+'</b><small>'+esc(t(api.mend(f)))+'</small></span><span class="ico ico-chev" aria-hidden="true"></span></button>';}).join("")+'</div>':none("Nothing stands out. Keep the plan as it is.");}
  if(q==="words")return '<blockquote class="tm-q" dir="auto">'+esc(weekWords(x))+'</blockquote><button class="btn tm-b" data-aswords="'+esc(x.id)+'">'+esc(t("Put it in the chat"))+'</button>';
  return "";}
SHEETS.tmasst=function(){
  var x=person(),Q=x?ONEQ:ALLQ,q=(V.sd||{}).q||Q[0][0],any=live().length;
  if(!Q.some(function(y){return y[0]===q;}))q=Q[0][0];
  return '<h2>'+esc(t("Trainer assistant"))+'</h2>'+(x?'<p class="tm-n">'+esc(fill(t("About {x}"),{x:name(x)}))+'</p>':'')
    +(any?'<div class="tm-f2 as-q" role="group">'+Q.map(function(y){return '<button data-asq="'+y[0]+'" class="'+(y[0]===q?"on":"")+'" aria-pressed="'+(y[0]===q)+'">'+esc(t(y[1]))+'</button>';}).join("")+'</div><section class="tm-k as-a" data-k="asa:'+q+'" aria-live="polite">'+answer(q,x)+'</section>'
      :'<p class="tm-n">'+esc(t("Send someone the assessment, and I tell you who needs you and what to do."))+'</p>')
    +'<p class="tm-n">'+esc(t("From what they share, worked out on this phone. You decide."))+'</p>';};
/* a: what the trainees' pages know (js/ui/team.js). */
function register(a){
  api=a;
  key("asq",function(D){V.sd=Object.assign({},V.sd,{q:D.asq});render();return;});}
export {register, weekLines, weekWords};
