/* Bunyan — a whole meal in another's place, round foods it has to have
   Out of mealplan.js (4.88): only the chat and Swap meal ask for it, so it is no part of the start. */
import {allowed, DAIRYID, eatenAs, food, itemOf, kitchen, LEAN, likeable, PLATES, plateFor, roleOf, roundTo, S, solve, stylesOf, useMine} from "./mealplan.js";

/* ---- a whole meal, another way (4.84) --------------------------------------------------------
   owner, 28 Dec: "make sure the coach shows a lot of flexibility in the food planning, and if the user
   selected a lot of food preference the coach should take this into consideration".
   kind: Breakfast, Main or Snack. tg: what the meal is to come to {kcal,p,c,f}. pref: as buildMealPlan.
   o: {must:[ids] foods it has to have, now:[ids] what is planned there today, day:{id:1} what else the day
   has, n}. The plates with the most of what they like come first, each solved to the meal's own numbers;
   none is what is planned now, and no two are built on the same food.
   Returns [{items, liked, miss:{kcal,p}}], the best first; near ones only when nothing is close. */
function mealOptions(kind,tg,pref,o){
  o=o||{};pref=pref||{};var n=o.n||3,must=(o.must||[]).filter(function(id){return food(id)&&allowed(food(id),pref);}),now=o.now||[],day=o.day||{},likes={},me={};
  useMine(pref);
  (pref.likes||[]).forEach(function(id){likes[id]=1;me[id]=2;});must.forEach(function(id){me[id]=99;});
  var P=Object.assign({},pref,{mine_eaten:me,done:Object.assign({},day)});
  var plates=(PLATES[kind]||PLATES.Main).slice();
  if(must.length){
    /* A plate that already goes with it, then one built round it; several together, one round them all. */
    plates=plates.map(function(pl){var hit=0,used={};pl.s.forEach(function(sl){must.forEach(function(id){if(!used[id]&&!used["s"+pl.s.indexOf(sl)]&&sl.ids.indexOf(id)>=0){used[id]=used["s"+pl.s.indexOf(sl)]=1;hit++;}});});return {pl:pl,hit:hit};})
      .filter(function(x){return x.hit===must.length;}).map(function(x){return {k:x.pl.k,cu:x.pl.cu,s:x.pl.s.map(function(sl){var m=sl.ids.filter(function(id){return must.indexOf(id)>=0;});return m.length?Object.assign({},sl,{ids:m,min:sl.g!=null?sl.min:Math.max(sl.min||0,sl.step||0)}):sl;})};});
    var base=plateFor(food(must[0])),mine=must.map(function(id){return plateFor(food(id)).s[0];}),roles={};mine.forEach(function(sl){roles[sl.r]=1;});
    var dish=must.some(function(id){return /^(Egyptian|Middle Eastern|Fast Food)$/.test(food(id).cat)&&eatenAs(food(id))==="Main"&&food(id).kcal>=60&&roleOf(food(id))!=="P";});
    /* A cooked dish has yogurt, chicken or an egg beside it, not a can of tuna. */
    if(dish)base={s:base.s.map(function(sl){return sl.r==="P"&&sl.ids===LEAN?S("P",["salata_zabady","greek_yog_0","chicken_breast_ck","egg_boiled","lentils"],0,300,25):sl;})};
    var fill=base.s.slice(1).filter(function(sl){return !roles[sl.r]||sl.r==="V"&&!must.some(function(id){return food(id).cat==="Vegetables";});});
    plates.push({k:"with:"+must.join(),cu:"any",s:mine.concat(fill)});
    if(kind==="Main"&&!roles.P&&!dish)plates.push({k:"with2:"+must.join(),cu:"any",s:mine.concat([S("P",["chicken_breast_ck","beef_lean_ck","tilapia_ck","lentils"],50,300,25)],fill.filter(function(sl){return sl.r!=="P";}))});}
  else{
    var own=(pref.likes||[]).filter(function(id){var f=food(id);return f&&likeable(f)&&allowed(f,pref)&&!PLATES[kind].some(function(p){return p.s.some(function(sl){return sl.ids.indexOf(id)>=0;});});}).map(function(id){return plateFor(food(id));})
      .filter(function(p){return p.at===kind||kind==="Snack"&&p.at==="Drink"||kind==="Breakfast"&&p.at==="Snack"&&DAIRYID.test(p.like||"");});
    plates=own.concat(plates);}
  var home=stylesOf(pref.style),out=[],lead=function(items){return items.slice().sort(function(a,b){return b.kcal-a.kcal;})[0].fid;},was={};now.forEach(function(id){was[id]=1;});
  plates.forEach(function(pl,ix){for(var seed=0;seed<3;seed++){
    var got=solve(pl,tg,P,seed);if(!got||!got.length)continue;
    if(must.length&&!must.every(function(id){return got.some(function(x){return x.f.id===id;});}))continue;
    var k=got.reduce(function(a,x){return a+x.f.kcal*x.g/(x.f.per||100);},0);
    /* Energy the plate's own bounds left over or short: its starch, then its fat, a step at a time. */
    for(var r=0;r<60&&Math.abs(tg.kcal-k)>tg.kcal*.05;r++){
      var up=tg.kcal>k,mv=["C","F","P"].map(function(role){return got.filter(function(x){return x.sl.r===role&&x.sl.g==null&&(up?x.g+x.sl.step<=x.sl.max:x.g-x.sl.step>=Math.max(x.sl.min,x.sl.step));})[0];}).filter(Boolean)[0];
      if(!mv)break;mv.g+=(up?1:-1)*mv.sl.step;k+=(up?1:-1)*mv.sl.step*mv.f.kcal/(mv.f.per||100);}
    if(tg.maxP){var pt=function(){return got.reduce(function(a,x){return a+x.f.p*x.g/(x.f.per||100);},0);};
      for(var kp=0;kp<80&&pt()>tg.maxP;kp++){var pb=got.filter(function(x){return x.sl.g==null&&x.f.p*4/(x.f.kcal||1)>=.18&&x.g>15;}).sort(function(a,b){return b.f.p*b.g/(b.f.per||100)-a.f.p*a.g/(a.f.per||100);})[0];if(!pb)break;var dg=Math.min(10,pb.g-10);pb.g-=dg;
        var cf=got.filter(function(x){return x.sl.r==="C"&&x.sl.g==null&&x.f.p*4/(x.f.kcal||1)<.18&&x.g<x.sl.max*1.4;})[0];if(cf)cf.g+=roundTo(dg*pb.f.kcal/cf.f.kcal,5);}
      if(pt()>tg.maxP*1.1)continue;}
    var items=got.map(itemOf),sum=function(q){return items.reduce(function(a,x){return a+(+x[q]||0);},0);},p=sum("p"),e=Math.abs(sum("kcal")-tg.kcal)/tg.kcal,ps=Math.max(0,(tg.p-p)/Math.max(10,tg.p)),po=Math.max(0,(p-tg.p*1.35)/Math.max(10,tg.p));
    var lk=items.filter(function(x){return likes[x.fid];}).length,same=items.filter(function(x){return was[x.fid];}).length;
    if(!must.length&&(was[lead(items)]||same>=items.length-1))continue;
    out.push({items:items,liked:lk,miss:{kcal:Math.round(sum("kcal")-tg.kcal),p:Math.round(p-tg.p)},near:e>(tg.kcal>750?.22:.15)||ps>(must.length?.55:.35),
      s:e*8+ps*6+po*3-Math.min(3,lk)*2+(!lk&&!must.length&&(pref.likes||[]).length>3?3:0)+(/^with/.test(pl.k)?.8:0)+(home.length&&home.indexOf(kitchen(pl))<0&&pl.cu!=="any"?1:0)+ix*.02+same*.4,w:items.slice().sort(function(a,b){return b.p-a.p;})[0].fid});}});
  out.sort(function(a,b){return (a.near?1:0)-(b.near?1:0)||a.s-b.s;});
  var res=[],seen={};
  [false,true].forEach(function(again){out.forEach(function(x){
    var sig=x.items.filter(function(y){var f=food(y.fid);return !f||f.cat!=="Vegetables"&&!/^sala/.test(y.fid)&&roleOf(f)!=="F";}).map(function(y){return y.fid;}).sort().join();
    if(res.length>=n||seen[sig]||!again&&seen[x.w]||x.near&&res.length>=(must.length?1:0)||again&&!must.length)return;seen[sig]=seen[x.w]=1;res.push(x);});});
  return res.map(function(x){return {items:x.items,liked:x.liked,near:x.near,miss:x.miss};});}

export {mealOptions};
