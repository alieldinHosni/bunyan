/* Bunyan — the road to the goal weight, drawn (3.81)
   Coach's card: the weight so far, the plan's road to the goal and the pace the scale shows,
   on one scale of months, with the span the pace's scatter leaves. roadLine() is the same in
   one sentence, for Body's goal row and the chat. All of it reads js/engine/forecast.js, so
   the date is one date everywhere. */
import {t} from "../i18n/dict.js";
import {aboutWeight, forecast, goalTrend, monthOf, when} from "../engine/forecast.js";
import {smoothWeights} from "../engine/stats.js";
import {addDays} from "../engine/schedule.js";
import {dayNo} from "../coach/util.js";
import {S} from "../state.js";
import {toDisp, wUnit} from "../units.js";
import {esc, num, r1, today} from "../util.js";
import {trendWord} from "./facts.js";
import {glyph} from "./glyphs.js";

function kg(w){return r1(toDisp(w))+" "+wUnit();}
function up1(s){return s.charAt(0).toUpperCase()+s.slice(1);}
/* The pace, as a date or a span of months when its ends differ. */
function paceSays(f,mid){
  var n=f.now,cap1=mid?function(s){return s;}:up1;if(!n)return "";
  if(n.away)return t(mid?"moving away from it":"Moving away from it");
  if(n.flat)return t(mid?"not moving yet":"Not moving yet");
  if(n.level!=null)return t(mid?"levels off near {w}":"Levels off near {w}").replace("{w}",kg(n.level));
  if(n.days==null)return t(mid?"more than two years":"More than two years");
  var a=n.early!=null?monthOf(f.date(n.early)):null,b=n.late!=null?monthOf(f.date(n.late)):null;
  if(n.late==null)return t("{d}, or later").replace("{d}",cap1(when(f.date(n.days))));
  return a&&b&&a!==b&&n.days>45?t("{a} to {b}").replace("{a}",a).replace("{b}",b):cap1(when(f.date(n.days)));}
function roadLine(){
  var f=forecast();
  if(f.kind==="low")return t("Under the healthy range for your height, which starts at {w}.").replace("{w}",kg(f.minW));
  if(f.kind==="against")return t("Your food target does not lead there.");
  if(f.kind!=="road")return "";
  var pl=f.plan.days!=null?when(f.date(f.plan.days)):"";
  if(!f.now)return pl?t("On your plan: {w}.").replace("{w}",pl):"";
  return t("At your pace: {w}.").replace("{w}",paceSays(f,1))+(pl?" "+t("On your plan: {w}.").replace("{w}",pl):"");}

/* The picture: x is time, from up to eight weeks back to the furthest arrival drawn; y the
   weight. Solid: weighed. Dashed: the plan. The filled wedge: the pace, early to late. */
function picture(f){
  var W=320,H=132,L=4,R=8,T=14,B=22,o=f.o,now=dayNo(o.today),past=smoothWeights(0).filter(function(p){return now-dayNo(p.d)<=56;}),
    pd=f.plan.days,nd=f.now&&f.now.days,end=Math.min(420,Math.max(pd||0,nd||0,f.now&&f.now.late&&f.now.late<(nd||0)*1.6?f.now.late:0,56)*1.04),
    back=past.length>1?Math.min(56,now-dayNo(past[0].d)):0,x0=-Math.max(back,end*.06),
    ys=past.map(function(p){return p.v;}).concat([o.w,o.goalW,num(o.w0)||o.w]),lo=Math.min.apply(null,ys),hi=Math.max.apply(null,ys),pad=Math.max(.6,(hi-lo)*.12);
  lo-=pad;hi+=pad;
  var X=function(d){return r1(L+(d-x0)/(end-x0)*(W-L-R));},Y=function(w){return r1(T+(hi-Math.max(lo,Math.min(hi,w)))/(hi-lo)*(H-T-B));};
  var line=function(p){return p.map(function(q,i){return (i?"L":"M")+X(q[0])+" "+Y(q[1]);}).join("");};
  var h='<svg class="road-g" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(roadLine())+'">';
  h+='<line class="road-goal" x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(o.goalW)+'" y2="'+Y(o.goalW)+'"/>';
  /* Months along the foot, as many as fit. */
  var step=Math.max(1,Math.ceil(end/30/5)),d=new Date(o.today+"T00:00:00");d.setDate(1);
  for(var m=1;m<=14;m++){var q=new Date(d.getFullYear(),d.getMonth()+m*step,1),iso=q.getFullYear()+"-"+("0"+(q.getMonth()+1)).slice(-2)+"-01",dx=dayNo(iso)-now;if(dx>end*.97)break;
    h+='<text class="road-m" x="'+X(dx)+'" y="'+(H-6)+'" text-anchor="middle">'+esc(shortMonth(q))+'</text>';}
  var n=f.now;
  if(n&&!n.away&&n.early!=null&&nd!=null){var lt=n.late!=null?Math.min(end,n.late):end,ly=n.late!=null&&n.late<=end?o.goalW:o.w+(o.goalW-o.w)*(n.late?end/n.late:.35);
    h+='<path class="road-cone" d="'+line([[0,o.w],[Math.min(end,n.early),o.goalW],[lt,ly]])+'Z"/>';}
  if(pd!=null)h+='<path class="road-plan" d="'+line(f.plan.path.filter(function(p){return p.day<=end;}).map(function(p){return [p.day,p.w];}))+'"/>';
  if(n&&nd!=null)h+='<path class="road-now" d="'+line(curve(f,Math.min(end,nd)))+'"/>';
  else if(n)h+='<path class="road-now" d="'+line([[0,o.w],[end,n.away?o.w+(o.w-o.goalW)*.25:n.level!=null?n.level:o.w]])+'"/>';
  if(past.length>1)h+='<path class="road-past" d="'+line(past.map(function(p){return [dayNo(p.d)-now,p.v];}).concat([[0,o.w]]))+'"/>';
  h+='<circle class="road-here" cx="'+X(0)+'" cy="'+Y(o.w)+'" r="4.5"/>';
  if(pd!=null&&pd<=end)h+='<circle class="road-there" cx="'+X(pd)+'" cy="'+Y(o.goalW)+'" r="4"/>';
  return h+'</svg>';}
/* The pace's road bends as the body gets lighter: the same curve the date came from. */
function curve(f,to){
  var o=f.o,k=o.perKg/7700,g=f.now.g0/7700,out=[];
  for(var i=0;i<=8;i++){var d=to*i/8;out.push([d,o.w+g/k*(1-Math.exp(-k*d))]);}
  return out;}
function shortMonth(d){return monthOf(d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-01").replace(/[\s\d]+$/,"").slice(0,S.prefs&&S.prefs.lang==="ar"?12:3);}

function roadCard(){
  var f=forecast(),p=S.profile||{},g=num(p.goalW);
  if(f.kind==="setup"||(!g&&!aboutWeight()))return "";
  var head=function(ti,chip){return '<div class="road-h"><span class="shk">'+esc(t("Your road"))+'</span>'+(chip||"")+'</div><h2 class="road-t">'+esc(ti)+'</h2>';};
  var edit=function(l){return '<button class="btn g sm road-b" data-sheet="wgoal">'+esc(t(l))+'</button>';},open='<section class="road" data-k="road" aria-label="'+esc(t("Your road"))+'">';
  if(f.kind==="nogoal")return open+head(f.w12!=null?t("About {w} in twelve weeks, on your plan").replace("{w}",kg(f.w12)):t("Where do you want to get to?"))
    +'<p class="road-s">'+esc(t("Set a goal weight and I'll work out when you get there, watch the pace, and say what to change if it slips."))+'</p>'+edit("Set a goal weight")+'</section>';
  if(f.kind==="low")return open+head(t("Goal {w}").replace("{w}",kg(g)))+'<p class="road-s">'+esc(roadLine()+" "+t("I won't plan a road below it."))+'</p>'+edit("Change goal weight")+'</section>';
  if(f.kind==="reached")return open+head(t("You reached {w}").replace("{w}",kg(g)))+edit("Set a new goal weight")+'</section>';
  if(f.kind==="against")return open+head(t("Goal {w}").replace("{w}",kg(g)))+'<p class="road-s">'+esc(roadLine())+'</p></section>';
  var n=f.now,tr=n?goalTrend():null,st=!tr?null:[tr.status==="ahead"?"ok":tr.status,trendWord(tr)],pd=f.plan.days;
  var row=function(c,k,v){return '<li class="'+c+'"><i aria-hidden="true"></i><span>'+esc(t(k))+'</span><b>'+esc(v)+'</b></li>';};
  return open+head(n&&n.days!=null?t("{w}, {d}").replace("{w}",kg(g)).replace("{d}",when(f.date(n.days))):!n&&pd!=null?t("{w}, {d}").replace("{w}",kg(g)).replace("{d}",when(f.date(pd))):t("Goal {w}").replace("{w}",kg(g)),
      st?'<span class="pgchip '+st[0]+'">'+esc(t(st[1]))+'</span>':"")
   +picture(f)+'<ul class="road-l">'+row("rp","Your plan",pd!=null?up1(when(f.date(pd))):t("More than two years"))
   +(n?row("rn","Your pace now",paceSays(f)):row("rn ro","Your pace now",t(f.o.fresh?"Needs four weigh-ins over two weeks":"Needs a weigh-in")))+'</ul>'
   +(n?'':'<button class="btn g sm road-b" data-sheet="weigh">'+esc(t("Log weight"))+'</button>')
   +'<details class="pcf-why"><summary>'+esc(t("Why?"))+'</summary><p>'+esc(t("An estimate. The plan is your target against what your body uses, at about 7,700 kcal a kilo, with a lighter body using less. The pace is your weight's trend over the last four weeks; its spread is how much the scale has jumped around. It is worked out again at every weigh-in."))+'</p></details></section>';}

export {roadCard, roadLine};
