/* Bunyan — a program and its days, drawn (3.69; owner, 23 Dec: drawings with "an actual
   use"). The app's own figure, lit from the numbers, so a glance says what words would:
   - a day: the muscles it trains, the most worked fullest;
   - a program: each muscle by how near the week brings it to its range (engine/coverage.js,
     the Coach's own count), so a dark place on the body is a gap in the plan;
   - the coverage card: the same body beside its sets a week, the verdict, and the one tap
     that fixes it when there is room to. */
import {t, tm} from "../i18n/dict.js";
import {actIcon, isActivity} from "../data/activities.js";
import {muscleOfEntry} from "../data/exercises.js";
import {bodyView} from "../data/bodymap.js";
import {coverage} from "../engine/coverage.js";
import {weeklySets} from "../engine/volume.js";
import {causeSays, solve} from "../engine/solve.js";
import {S} from "../state.js";
import {esc, r1} from "../util.js";

/* A day's sets by main muscle, most first. */
function dayMuscles(d){
  var c={};(d.ex||[]).forEach(function(e){if(isActivity(e.name))return;var m=muscleOfEntry(e);if(m&&m!=="Other")c[m]=(c[m]||0)+(+e.sets||1);});
  return Object.keys(c).sort(function(a,b){return c[b]-c[a];}).map(function(m){return {m:m,n:c[m]};});}
function dayWords(d,n){
  return dayMuscles(d).slice(0,n||3).map(function(x){return tm(x.m).trim();}).join(S.prefs&&S.prefs.lang==="ar"?"، ":", ");}
function dayLit(d){var l=dayMuscles(d),mx=l.length?l[0].n:1,lit={};l.forEach(function(x){lit[x.m]=x.n>=mx*.6?"p":"s";});return lit;}
var BACKS={Back:1,Triceps:1,Hamstrings:1,Glutes:1,Calves:1};
/* A day of one half of the body is drawn as that half, close up, so the muscles read at
   the size of a list row; a whole-body day is the whole figure. one: only the side that
   shows more of it (the week's columns). */
var LOWER={Quads:1,Hamstrings:1,Glutes:1,Calves:1,Adductors:1};
function dayFig(d,one){
  /* A day of cardio is what is done on it, not an unlit body (3.74). */
  var ac=(d.ex||[]).length&&(d.ex||[]).every(function(e){return isActivity(e.name);})?d.ex[0].name:"";
  if(ac)return '<span class="pfig pfig-a'+(one?' one':'')+'" aria-hidden="true">'+actIcon(ac,one?22:28)+'</span>';
  var lit=dayLit(d),b=0,f=0,lo=0,up=0;dayMuscles(d).forEach(function(x){if(BACKS[x.m])b+=x.n;else f+=x.n;
    if(LOWER[x.m])lo+=x.n;else if(x.m!=="Core")up+=x.n;});
  var half=lo+up>0?(lo>=(lo+up)*.8?"legs":up>=(lo+up)*.8?"upper":""):"",c=half?"pfig-h":"pfig-b";
  return '<span class="pfig'+(one?' one':'')+'" aria-hidden="true">'+(one?bodyView(lit,b>f?"b":"f",half,"",c)
    :bodyView(lit,"f",half,"",c)+bodyView(lit,"b",half,"",c))+'</span>';}
/* sp's muscles by sets a week against the bottom of the range (or, for a goal with no
   range, against its own most trained muscle). */
function progLit(sp,lo){
  var w=weeklySets(sp),mx=0,lit={};Object.keys(w).forEach(function(m){mx=Math.max(mx,w[m]);});
  Object.keys(w).forEach(function(m){if(w[m]>0)lit[m]=Math.max(.12,Math.min(1,w[m]/(lo||mx)));});return lit;}
function progFig(sp,cls){var lit=progLit(sp,(coverage(sp).range||[0])[0]);
  return '<span class="pfig'+(cls?" "+cls:"")+'" aria-hidden="true">'+bodyView(lit,"f","","","pfig-b")+bodyView(lit,"b","","","pfig-b")+'</span>';}

function names(l){var s=l.map(function(m){return tm(m).trim().toLowerCase();}),ar=S.prefs&&S.prefs.lang==="ar";
  var x=s.length<2?s.join(""):s.slice(0,-1).join(ar?"، ":", ")+(ar?" و":" "+t("and")+" ")+s[s.length-1];
  return x.charAt(0).toUpperCase()+x.slice(1);}
/* The verdict in one line and the reason in another. */
function covSays(c,sp){
  /* More than four names is a wall: the list beside the figure has them. */
  var who=c.low.length>4?t("Most muscles"):names(c.low);
  if(c.state==="ok")return [t("Every main muscle is covered"),""];
  if(c.state==="part")return [t("Taking shape"),t(c.open===1?"One day is still empty. {m}: still light.":"{k} days are still empty. {m}: still light.").replace("{k}",c.open).replace("{m}",who)];
  if(c.state==="fix")return [t("There's room for more"),t("{m}: light for your goal.").replace("{m}",who)];
  /* Why is what was tried, not a guess (engine/solve.js, 3.80). */
  if(c.state==="full"){var sol=solve(sp,S.profile||{},S.gear),none=!sol||!sol.options.length;
    return [t(none?"As far as it goes":"Some muscles come up short"),(sol&&sol.cause==="home"?"":t("{m}: light for your goal.").replace("{m}",who)+" ")+causeSays(sol||{cause:"none"},S.profile||{})];}
  if(c.state==="light")return [t("Kept light on purpose"),t("Stress or short sleep: the plan asks for less until that eases.")];
  return [t("What your week trains"),""];}
function covCard(sp,o){
  o=o||{};var c=coverage(sp);if(c.state==="none")return "";
  var s=covSays(c,sp);
  return '<section class="bcov st-'+c.state+'" data-k="bcov" aria-label="'+esc(s[0])+'"><div class="bcov-h"><h2 class="tsec-h">'+esc(s[0])+'</h2>'
   +(s[1]?'<p>'+esc(s[1])+'</p>':'')+'</div>'
   +covBody(sp)
   +'<p class="bcov-n">'+esc(c.range?t("Hard sets a week. The mark is where the usual range for you starts, {a} to {b}: a guide, not a rule.").replace("{a}",c.range[0]).replace("{b}",c.range[1])
      :t("Hard sets a week, for each muscle."))+'</p>'
   +(c.state==="fix"&&o.fix?'<button class="btn" data-covfix="'+esc(sp.id)+'">'+esc(t("Balance it"))+'</button>':'')
   +'</section>';}
/* The figure and the muscles' weekly sets, each against its range: on the program's page and
   on the coach's card about it (views/pcheck.js). */
function covBody(sp){
  var c=coverage(sp),top=c.range?c.range[1]:Math.max.apply(null,c.list.map(function(x){return x.sets;}).concat([1]));
  var lit=progLit(sp,(c.range||[0])[0]);
  return '<div class="bcov-b"><span class="bcov-f" aria-hidden="true">'+bodyView(lit,"f","","","pfig-b")+bodyView(lit,"b","","","pfig-b")+'</span>'
   +'<ul class="bcov-l">'+c.list.map(function(x){var low=c.low.indexOf(x.m)>=0;
      return '<li class="'+(low?'low':'')+'"><span>'+esc(tm(x.m))+'</span><i class="bcov-t"'+(c.range?' style="--lo:'+Math.round(c.range[0]/top*100)+'%"':'')+' aria-hidden="true"><b style="width:'+Math.min(100,Math.round(x.sets/top*100))+'%"></b></i>'
       +'<em class="num">'+r1(x.sets)+'</em></li>';}).join("")+'</ul></div>';}
function covLine(sp){return covSays(coverage(sp),sp)[1];}
/* On the program's own page what the coach waits for is one row built as the days are: what it
   is about, drawn, in a tile the size of a day's photo; then that a decision is wanted, in amber,
   the muscles, and their sets against the range (owner, 22 Dec: "an indicator that this is an
   alert"; 26 Dec: "could be designed, fit, and structured better in this place"). It opens the coach's
   card. s: the coach's signal; a week built for other answers (engine/solve.js setupChange) is said the
   same way, with the week's figure. */
function covAlert(sp,s){
  var c=coverage(sp),low=c.low,setup=s.id==="setup"||!low.length,lit={},lo=c.range?c.range[0]:0,sets,say="",fig;
  if(setup)fig=progFig(sp);
  else{
    var legs=low.filter(function(m){return LOWER[m];}).length,back=low.filter(function(m){return BACKS[m];}).length;
    low.forEach(function(m){lit[m]="p";});
    fig=legs&&legs<low.length?'<span class="pfig" aria-hidden="true">'+bodyView(lit,"f","","","pfig-b")+bodyView(lit,"b","","","pfig-b")+'</span>'
      :'<span class="pfig" aria-hidden="true">'+bodyView(lit,back*2>low.length?"b":"f",legs?"legs":"upper","","pfig-h")+'</span>';
    sets=r1((c.list.filter(function(x){return x.m===low[0];})[0]||{}).sets||0);
    var num=function(k,v){say=say.replace(k,'<span class="num">'+v+'</span>');};
    if(lo&&low.length===1&&sets<lo){say=esc(t("{n} of {a} sets a week"));num("{n}",sets);num("{a}",lo);}
    else if(lo){say=esc(t("Under {a} sets a week"));num("{a}",lo);}}
  /* Up to two muscles are the name; more are counted in it and named under it. */
  var many=low.length>2;
  return '<button class="covalert" data-k="bcov" data-pcopen="'+esc(s.id)+'"><span class="covalert-f">'+fig+'</span>'
   +'<span class="covalert-t"><small>'+esc(t("Needs your decision"))+'</small><b'+(setup?' class="l"':'')+'>'+esc(setup?s.title||t("Your week can do more"):many?t("{n} muscles").replace("{n}",low.length):names(low))+'</b>'
   +(setup?'':'<span>'+esc(many&&low.length<5?names(low):t("Light for your goal"))+'</span>')
   +(say?'<span>'+say+'</span>':'')+'</span>'
   +'<span class="ico ico-chev" aria-hidden="true"></span></button>';}

export {covAlert, covBody, covCard, covLine, dayFig, dayMuscles, dayWords, progFig};

/* Bunyan — a program's cover, drawn from the program itself
   A program you build or bring in has no photograph, and borrowing another program's
   would say something untrue about it. So its cover is its own structure: one column
   per day of the cycle, one block per exercise laid course on course like a wall, the
   top block of each training day in the accent, and a rest day as a single low course.
   Two programs look different because they are different: three full days and four
   rests read nothing like six days of five.

   No text in it (the card carries the name in either language), no colour of its own
   (classes take the palette's tokens, see "Program covers" in index.html), and nothing
   to load: it is a few rectangles, so it works offline and costs nothing. */

var MAXB=8;   /* blocks a column can hold; a longer day stops at the top */

/* sp: a program ({days:[{ex:[…]}…]}). w, h: the drawing's size in its own units; it
   scales to whatever box holds it. */
function programCover(sp,w,h){
  w=w||180;h=h||100;
  var days=(sp&&sp.days||[]).slice(0,10),n=days.length||1;
  var pad=Math.round(h*.14),gap=Math.max(1.5,h*.03);
  var cw=(w-pad*2-gap*(n-1))/n,bh=(h-pad*2-gap*(MAXB-1))/MAXB;
  var r=function(v){return Math.round(v*10)/10;};
  var out='';
  days.forEach(function(d,i){
    var x=pad+i*(cw+gap),k=Math.min(MAXB,(d.ex||[]).length);
    if(!k){out+='<rect class="pc-r" x="'+r(x)+'" y="'+r(h-pad-bh)+'" width="'+r(cw)+'" height="'+r(bh)+'"/>';return;}
    for(var j=0;j<k;j++){
      var y=h-pad-(j+1)*bh-j*gap;
      out+='<rect class="'+(j===k-1?'pc-t':'pc-b')+'" x="'+r(x)+'" y="'+r(y)+'" width="'+r(cw)+'" height="'+r(bh)+'"/>';}
  });
  return '<svg class="pcov" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">'
   +'<path class="pc-g" d="M'+pad+' '+r(h-pad+gap*1.5)+'H'+(w-pad)+'"/>'+out+'</svg>';}

export {programCover};
