/* Bunyan — a meal as a plate seen from above
   The food on it is the meal's protein, carbs and fat by their share of its calories (4,
   4 and 9 a gram), in the app's macro colours; the fork at its left, the knife at its
   right. Food draws its meals with it (views/food.js mealPlate, which puts the meal's own
   sign on an empty plate) and the assessment its planned meals (views/assess.js). */
function plateSvg(tot){
  tot=tot||{};var kp=(+tot.p||0)*4,kc=(+tot.c||0)*4,kf=(+tot.f||0)*9,all=kp+kc+kf,h='';
  if(all>0){var at=0;[[kp,"p"],[kc,"c"],[kf,"f"]].forEach(function(m){var v=m[0]/all*100;if(v<=0)return;
    h+='<circle class="fpl-'+m[1]+'" cx="32" cy="24" r="6.5" pathLength="100" stroke-dasharray="'+v.toFixed(2)+' 100" stroke-dashoffset="'+(-at).toFixed(2)+'" transform="rotate(-90 32 24)"/>';at+=v;});}
  return {all:all,svg:'<svg viewBox="0 0 64 48"><circle class="fpl-rim" cx="32" cy="24" r="20"/><circle class="fpl-in" cx="32" cy="24" r="14.5"/>'+h
   +'<path class="fpl-cut" d="M4 8v8a2.5 2.5 0 0 0 5 0V8M6.5 8v32M60 8c-3 2.4-3.6 9-3.6 15H60M60 8v32"/></svg>'};}
export {plateSvg};

/* ---- the Food pages' own parts (owner, 25 Dec; Figma "Food · simpler") ------------------
   One set of parts for Food, a meal, adding food, an amount and the meal plan: the top
   row, the large plate, the three macros and the one main button. */
var FI={swap:'<path d="M4 8h14.5l-3.5-3.5M20 16H5.500L9 19.500"/>',search:'<path d="M11 4.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM16 16l4 4"/>',skip:'<path d="M6 6l12 12M18 6L6 18"/>',star:'<path d="M12 3.8l2.5 5.1 5.7.8-4.1 4 1 5.6L12 16.7l-5.1 2.6 1-5.6-4.1-4 5.7-.8z"/>',left:'<path d="M15 5l-7 7 7 7"/>',right:'<path d="M9 5l7 7-7 7"/>',down:'<path d="M6 9.5l6 6 6-6"/>',back:'<path d="M9 7L4.500 11.500 9 16M5 11.500h9a5 5 0 0 1 0 10h-3"/>',up:'<path d="M12 19V5M6 11l6-6 6 6"/>',download:'<path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
  pause:'<path d="M8.500 6v12M15.500 6v12"/>',play:'<path d="M8 5.5v13l10.500-6.500z"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',plan:'<path d="M5 4h14v17H5zM9 2.5v3M15 2.5v3M8.5 10h7M8.5 14h7M8.5 18h4"/>',
  dots:'<path d="M5 12h.01M12 12h.01M19 12h.01"/>',code:'<path d="M4 7V5h3M17 5h3v2M20 17v2h-3M7 19H4v-2M8 8v8M11 8v8M14 8v8M16.5 8v8"/>',
  pen:'<path d="M4 20l1-4L16.5 4.5l3 3L8 19zM14 7l3 3"/>',label:'<path d="M6 3h12v18H6zM9 7h6M9 11h6M9 15h3"/>'};
function fi(k,cls){return '<svg class="fs-ic'+(cls?' '+cls:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+FI[k]+'</svg>';}
/* How far past the goal, as a share of it; a hair past it (a rounding) is not past it. */
function pastOf(ring){return ring>1.01?ring-1:0;}
/* The large plate, a fork and a knife beside it. ring: the day so far as an arc of the
   rim (frac of the goal), cut by what it came from. Past the goal the rim is all that was eaten
   and its last part, what went past, is red (4.96, owner, 28 Dec: "should the extra part of the
   calories represent as red in that circle"); pie: the food on it, by its macros. */
function dish(tot,o){
  tot=tot||{};o=o||{};
  var m=[["p",(+tot.p||0)*4],["c",(+tot.c||0)*4],["f",(+tot.f||0)*9]],all=m.reduce(function(a,x){return a+x[1];},0),h='',at=0;
  h+='<circle class="fd-rim" cx="174" cy="108" r="108"/><circle class="fd-in" cx="174" cy="108" r="82"/>';
  if(o.ring!=null){
    var f=Math.max(0,Math.min(1,o.ring)),arc=function(k,from,len){var gap=len>=99.9?0:Math.min(.6,len/3);
      return '<circle class="fd-arc '+k+'" data-k="arc:'+k+'" cx="174" cy="108" r="102.6" pathLength="100" stroke-dasharray="'+Math.max(0,len-gap).toFixed(2)+' 200" stroke-dashoffset="'+(-from-gap/2).toFixed(2)+'" transform="rotate(-90 174 108)"/>';};
    h+='<circle class="fd-track" cx="174" cy="108" r="102.6"/>';
    var ov=pastOf(o.ring),red=ov?Math.max(4,ov/o.ring*100):0,full=f*100-red;
    if(f>0&&all>0)m.forEach(function(x){var l=full*x[1]/all;if(l>0)h+=arc(x[0],at,l);at+=l;});
    else if(f>0)h+=arc("p",0,full);
    if(red)h+='<circle class="fd-arc over" cx="174" cy="108" r="100.4" pathLength="100" stroke-dasharray="'+(red-1.6).toFixed(2)+' 200" stroke-dashoffset="'+(-(100-red)-.8).toFixed(2)+'" transform="rotate(-90 174 108)"/>';}
  else if(all>0)m.forEach(function(x){var l=x[1]/all*100;if(l<=0)return;
    var gap=l>=99.9?0:Math.min(1.6,l/3);
    h+='<circle class="fd-pie '+x[0]+'" cx="174" cy="108" r="'+(o.hole?47:32.4)+'" stroke-width="'+(o.hole?36:64.8)+'" pathLength="100" stroke-dasharray="'+(l-gap).toFixed(2)+' 200" stroke-dashoffset="'+(-at-gap/2).toFixed(2)+'" transform="rotate(-90 174 108)"/>';at+=l;});
  return '<svg class="fd" viewBox="0 0 348 216" aria-hidden="true">'+h
   +CUTLERY+'</svg>';}
/* The fork and the knife (4.66): the shapes themselves, a tapering handle and rounded ends. */
var FORK='<path class="fd-cut" d="M10.4 50.500a2.2 2.2 0 0 1 4.4 0L15.6 74h3.600l.6-23.500a2.2 2.2 0 0 1 4.4 0L24.8 74h4.400l.6-23.500a2.2 2.2 0 0 1 4.4 0L34.8 74h3.600l.8-23.500a2.2 2.2 0 0 1 4.4 0L44.6 78c.4 10-4.6 15.6-11.8 18.4-1.6.6-2.2 1.6-2.1 3.200l2 62.900a5.7 5.7 0 0 1-11.4 0l2-62.900c.1-1.6-.5-2.6-2.1-3.200C14 93.6 9 88 9.4 78z"/>',
 KNIFE='<path class="fd-cut" d="M331.4 48.900c1.8-1.3 3.6-.4 3.6 1.900v110.800a5.7 5.7 0 0 1-11.4 0l1.1-41.100c.1-1.7-.7-2.5-2.4-2.500h-7.600c-2.2 0-3.3-1.1-3.3-3.3 0-27 5.2-53.6 20-65.800z"/>',CUTLERY=FORK+KNIFE;
/* The three macros. goals: each against its target, with a bar; without, a short key. */
/* k: the calories first, in the same row (the amount sheet: all that an amount comes to, together). */
/* With goals.k (a meal): the four as one row, what the whole meal is, and under each how much of it is eaten. */
function macros(v,goals,w){
  var four=v.k!=null,bar=function(a,b,x){x=x||0;return '<i aria-hidden="true">'+(goals?'<u style="width:'+(b?Math.min(100-x,Math.round(a/b*100)):0)+'%"></u>'+(x?'<s style="width:'+x+'%"></s>':''):'')+'</i>';},over=(goals&&goals.over)||{};
  return '<div class="fs-mac'+(goals?'':' key')+(four?' four':'')+'">'+(four?'<div class="k"><p>'+'<b class="num" dir="ltr">'+(goals?goals.k:v.k)+'</b>'+'</p>'+(goals&&goals.past?'<span class="past">'+goals.past+'</span>':'<span>'+w.k+'</span>')+(goals?bar(goals.kq,100,over.k):'<i aria-hidden="true"></i>')+'</div>':'')
    +[["p",v.p,goals&&goals.p],["c",v.c,goals&&goals.c],["f",v.f,goals&&goals.f]].map(function(m){
    return '<div class="'+m[0]+'"><p>'+'<b class="num">'+(four&&goals?m[2]:m[1])+'</b> <small>'+w.g+'</small></p><span>'+w[m[0]]+'</span>'+(w.of&&m[2]&&!four?'<small>'+w.of(m[2])+'</small>':'')+bar(m[1],goals&&goals.base?goals.base[m[0]]:m[2],over[m[0]])+'</div>';}).join("")+'</div>';}
/* The day's three macros as what is left of each, the way the calories above them are said (5.23, owner, 29 Dec,
   of "20/174 g": "the numbers that looked bad"). A tap on one shows it on the plate and on every meal. */
var MLEFT={p:["Protein left","Protein over","Protein done"],c:["Carbs left","Carbs over","Carbs done"],f:["Fat left","Fat over","Fat done"]};
function macroLeft(k,e,g){
  var a=Math.round(+e[k]||0),of=Math.round(+g[k]||0),d=of-a,past=d<0&&-d>Math.max(5,of*.05);
  return {a:a,of:of,n:Math.abs(d),done:of>0&&d<=0&&!past,past:past,w:of>0?MLEFT[k][past?1:d<=0?2:0]:{p:"Protein",c:"Carbs",f:"Fat"}[k]};}
/* The day's plate (5.23): the calories on it, and round it an arc for each macro, its number in the corner beside
   it, as in the mock-up he tried ("I liked the animation and the number in the design we cancelled"). Thick is
   eaten; on the one tapped, a thin line on to what is still planned. Past the calories, the plate's own rim is
   red for what went over (4.96). soon: the grams still planned. */
var ARC={p:[272,338],c:[22,88],f:[211,149]};
function arcPath(k){
  var at=function(d){d=d*Math.PI/180;return (170+106*Math.sin(d)).toFixed(1)+" "+(112-106*Math.cos(d)).toFixed(1);},a=ARC[k];
  return "M"+at(a[0])+"A106 106 0 0 "+(a[1]>a[0]?1:0)+" "+at(a[1]);}
function dayPlate(e,g,pick,soon){
  var ov=g.kcal?pastOf(e.kcal/g.kcal):0,red=ov?Math.max(4,ov/(1+ov)*100):0;
  return '<svg class="fd dp" viewBox="0 0 340 226" aria-hidden="true"><g class="dp-c"><g transform="translate(4 25.6) scale(.8)">'+FORK+'</g><g transform="translate(50 25.6) scale(.8)">'+KNIFE+'</g></g>'
   +'<circle class="dp-rim" cx="170" cy="112" r="93"/><circle class="fd-in" cx="170" cy="112" r="76"/>'
   +(red?'<circle class="fd-arc over" cx="170" cy="112" r="88" pathLength="100" stroke-dasharray="'+(red-1.6).toFixed(2)+' 200" stroke-dashoffset="'+(-(100-red)-.8).toFixed(2)+'" transform="rotate(-90 170 112)"/>':'')
   +["p","c","f"].map(function(k){var of=+g[k]||0,q=function(v){return of?Math.max(0,Math.min(100,v/of*100)):0;},a=q(+e[k]||0),d=arcPath(k),on=pick===k;
     return '<g class="dp-a '+k+(on?' on':'')+'"><path class="dp-t" d="'+d+'"/>'
      +'<path class="dp-w'+(on&&soon>0?'':' no')+'" data-k="soon:'+k+'" pathLength="100" d="'+d+'" stroke-dasharray="'+(on?q((+e[k]||0)+soon):a).toFixed(1)+' 200"/>'
      +'<path class="dp-e'+(a<.5?' no':'')+'" data-k="arc:'+k+'" pathLength="100" d="'+d+'" stroke-dasharray="'+a.toFixed(1)+' 200"/></g>';}).join("")+'</svg>';}
function dayLabels(e,g,w,pick,say){
  return ["p","c","f"].map(function(k){
    var x=macroLeft(k,e,g),n=x.of?x.n:x.a;
    return '<button class="dp-l '+k+(pick===k?' on':'')+'" data-k="mp:'+k+'" data-mpick="'+k+'" aria-pressed="'+(pick===k)+'" aria-label="'+say(x)+'"><span>'
     +(x.done?'<b class="ok">'+fi("check")+'</b>':'<b class="num" data-k="n" data-count-to="'+n+'" data-now="'+n+'">'+n+'</b> <small>'+w.g+'</small>')+'</span><em>'+(x.past?w.t(x.w):w[k])+'</em></button>';}).join("");}
/* What was just eaten, on the plate for a moment (from the same mock-up): its dishes turn in round the number and
   go into it, one after another, and the number counts down as they do. Seen, not touched, and gone by itself. */
function fly(r,l){
  var p=r.querySelector(".dp-p"),n=l.length;if(!p||!n)return 0;
  [].slice.call(p.querySelectorAll(".dp-fly")).forEach(function(x){x.remove();});
  var h=p.clientHeight/226,box=document.createElement("span"),ease="cubic-bezier(0.22, 1, 0.36, 1)";box.className="dp-fly ghost";box.setAttribute("aria-hidden","true");
  l.forEach(function(u,i){
    var a=(i/n*360-90+(n===2?90:n===4?45:0))*Math.PI/180,x=58*h*Math.cos(a),y=58*h*Math.sin(a),m=document.createElement("img");m.src=u;m.alt="";box.appendChild(m);
    var at="translate("+x.toFixed(1)+"px,"+y.toFixed(1)+"px)";
    m.animate([{transform:at+" scale(.4)",opacity:0},{transform:at,opacity:1,offset:.3,easing:"linear"},{transform:at,opacity:1,offset:.6,easing:"cubic-bezier(0.5, 0, 0.7, 0.5)"},{transform:"translate(0px,0px) scale(.15)",opacity:0}],{duration:1300,delay:i*70,easing:ease,fill:"both"});});
  p.appendChild(box);
  box.animate([{transform:"rotate(-70deg)"},{transform:"none"}],{duration:420,easing:ease,fill:"backwards"});
  setTimeout(function(){box.remove();},1350+n*70);
  return 780;}
/* A page opened again after a change made on another: Food was left with breakfast to eat and comes back with it
   eaten. The plate, the bars, the meals' rims and the numbers go from what they last showed to what is so now
   (5.23), rather than being there all at once. Nothing changed: nothing moves. moved: the page was drawn anew; on
   one already up the styles and the counts do it by themselves. */
var LAST=null;
function plateLive(app,moved,still,countTo){
  var r=app.querySelector(".fs-home"),p=r&&r.querySelector(".dp-p");if(!p)return;
  var now={d:r.getAttribute("data-day"),pick:r.classList.contains("pick"),a:{},n:{},t:{},f:(p.getAttribute("data-ate")||"").split("|").filter(Boolean)},was=LAST,els={};
  r.querySelectorAll(".dp-e,.fmt-a").forEach(function(x){var k=x.getAttribute("data-k");els[k]=x;now.a[k]=x.getAttribute("stroke-dasharray");});
  r.querySelectorAll("[data-count-to]").forEach(function(x){var b=x.closest("[data-mpick]"),k=b?b.getAttribute("data-mpick"):"kcal";els["n"+k]=x;now.n[k]=+x.getAttribute("data-count-to");now.t[k]=x.getAttribute("data-now")||x.textContent;});
  LAST=now;
  if(still||!was||was.d!==now.d||!r.animate)return;
  /* The foods there now and not before, each as often as it is there. */
  var had=was.f.slice(),fresh=now.f.filter(function(u){var i=had.indexOf(u);if(i<0)return true;had.splice(i,1);return false;}).slice(-6),wait=moved!=null?fly(r,fresh):0;
  if(!moved)return;
  var o={duration:760,delay:140+wait,easing:"cubic-bezier(0.22, 1, 0.36, 1)",fill:"backwards"};
  Object.keys(now.a).forEach(function(k){var w=was.a[k];if(!w||w===now.a[k])return;
    var none=parseFloat(w)<.5?0:1;els[k].animate([{strokeDasharray:w,opacity:none},{strokeDasharray:now.a[k],opacity:1}],o).id="live";});
  Object.keys(now.n).forEach(function(k){var w=was.n[k],x=els["n"+k];if(w==null)return;
    if(x._countRaf){cancelAnimationFrame(x._countRaf);x._countRaf=0;}
    /* The same as it was: there, not counted up again from nothing. */
    if(w===now.n[k]&&was.pick===now.pick){x.textContent=now.t[k];return;}
    x.setAttribute("data-count",w);x.textContent=was.t[k];
    setTimeout(function(){if(x.isConnected&&+x.getAttribute("data-count-to")===now.n[k])countTo(x,now.n[k],{ms:760});},120+wait);});}
/* The page's one main button: its words, and what it does in a ring at the end. */
function goBtn(attrs,label,icon,cls){
  return '<button class="btn fs-go'+(cls?' '+cls:'')+'" '+attrs+'><span>'+label+'</span><span class="fs-go-c" aria-hidden="true">'+fi(icon||"plus")+'</span></button>';}
/* One tumbler: a solid foot, straight sides; the water is drawn over it where it is measured. */
var TUMBLER="M5 4h20l-2.3 24.500a3 3 0 0 1-3 2.700h-9.400a3 3 0 0 1-3-2.700z";
export {TUMBLER, dayLabels, dayPlate, dish, macroLeft, pastOf, plateLive, fi, goBtn, macros};
