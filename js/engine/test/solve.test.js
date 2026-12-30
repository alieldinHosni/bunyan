/* The coach's tried fixes (js/engine/solve.js, 3.80): whatever the level, the goal, the
   days, the time and the equipment, what is offered does what it says once applied, and a
   card is never left asking with nothing behind it. */
import {applySolution, causeSays, homeSays, lossOf, newUse, measure, setupChange, adaptWeek, solve, tryOut, misfits, optionSays} from "../solve.js";
import {checkPlansAll} from "../plancheck.js";
import {ITEMS, kindsOf, needsOf} from "../../data/gearart.js";
import {JUDGED} from "../volume.js";
import {avoids, limitsOf, buildPlan, needsBar, usable} from "../plan.js";
import {exRec, muscleOf} from "../../data/exercises.js";
import {rebase} from "../drift.js";
import {macroTargets} from "../formulas.js";
import {S, saveDB, setS, split} from "../../state.js";
import {DEF, normalize} from "../../schema.js";

var GEAR={bw:["Bodyweight"],db:["Bodyweight","Dumbbell"],band:["Bodyweight","Band"],home:["Dumbbell","Band","Kettlebell"],gym:null};
function person(o){
  var db=normalize(JSON.parse(JSON.stringify(DEF)));db.onboarded=true;setS(db);
  Object.assign(S.profile,{sex:"m",age:25,height:175,weight:80,goal:"lose",level:"some",days:4,mins:60,sleep:8,stress:"normal"},o.p||{});
  S.gear=o.gear===undefined?null:o.gear;S.body=[{date:"2026-11-01",weight:80}];buildPlan();saveDB();}
function vol(){return checkPlansAll().filter(function(f){return f.id==="vol-fit";})[0];}

export function run(T){
  var t={ok:function(label,c,more){T.ok(!!c,label+(c||!more?"":": "+more));}};
  var n=0,offered=0,broken=[],stuck=[],hollow=[],mis=[],shop=[];
  ["lose","gain","strength","fit"].forEach(function(goal){["new","some","experienced","advanced"].forEach(function(level){
    Object.keys(GEAR).forEach(function(g){[2,3,4,5].forEach(function(days){[30,45,60,90].forEach(function(mins){
      var o={p:{goal:goal,level:level,days:days,mins:mins},gear:GEAR[g]},who=[goal,level,g,days,mins].join(" ");
      person(o);n++;
      if(misfits(split(),S.profile,S.gear).length||setupChange())mis.push(who);
      var f=vol();if(!f)return;
      if(!f.options.length||f.fix.opt!==f.options[0].id)hollow.push(who);
      f.options.forEach(function(op,i){
        if(op.change.kit||op.change.gym)shop.push(who);
        offered++;
        if(i)person(o);
        var want=op.r.by,did=applySolution(op.id);
        if(!did||JSON.stringify(measure(split(),S.profile).by)!==JSON.stringify(want))broken.push(who+": "+op.id);
        if(op.all&&vol())stuck.push(who+": "+op.id);
        if(setupChange())stuck.push(who+": setup "+op.id);});});});});});});
  t.ok("over "+n+" people a new week never holds what they cannot do",!mis.length,mis.slice(0,4).join("; "));
  t.ok("equipment is never what is offered",!shop.length,shop.slice(0,4).join("; "));
  t.ok("a card always has a fix that was tried",!hollow.length,hollow.slice(0,4).join("; "));
  t.ok("each of "+offered+" fixes gives exactly the sets it promised",offered>100&&!broken.length,broken.slice(0,4).join("; "));
  t.ok("a fix that covers every muscle ends the card",!stuck.length,stuck.slice(0,4).join("; "));

  /* The owner's own case, 22 Dec: body weight, days or time offered, neither helped. */
  person({p:{level:"some",days:4,mins:60},gear:["Bodyweight"]});
  t.ok("body weight, four days of an hour: the week covers every muscle by itself",!measure(split(),S.profile).low.length,JSON.stringify(measure(split(),S.profile)));
  person({p:{level:"some",days:4,mins:60},gear:["Bodyweight","Band"]});
  S.profile.bar="yes";buildPlan();
  var hm=vol();t.ok("no weights: what is in the house comes first, not a shop (owner, 27 Dec)",!hm&&!measure(split(),S.profile).low.length||hm&&hm.options[0].change.home&&hm.options[0].gain.some(function(g){return g.b>g.a;}),hm&&hm.title);
  t.ok("where only equipment would add more, one line says so and where to turn it on",/turn it on in My equipment/.test(causeSays({cause:"kit",kit:{change:{kit:"Dumbbell"}}},S.profile)));
  delete S.kit;
  /* The owner's case, 27 Dec: no equipment, a gym week behind them. */
  [["some",5],["experienced",4],["new",3]].forEach(function(c0){
    person({p:{goal:"gain",level:c0[0],days:c0[1]},gear:null});var gym=JSON.stringify(split().days.map(function(d){return d.ex.map(function(e){return e.name;});}));
    S.gear=["Bodyweight"];var q=checkPlansAll(),b=q.filter(function(f){return f.id==="bar";})[0];
    t.ok(c0+": one question first, a bar or not, and no other card about the week",b&&b.options.length===2&&!q.some(function(f){return /^(setup|vol-|empty-day)/.test(f.id);}),q.map(function(f){return f.id;}).join());
    S.profile.bar="no";var did=adaptWeek(),all=split().days.reduce(function(a,d){return a.concat(d.ex.map(function(e){return e.name;}));},[]);
    t.ok(c0+": a week built for it, every day with something in it",did&&did.built&&split().days.every(function(d){return d.ex.length>=3;}),JSON.stringify(split().days.map(function(d){return d.ex.length;})));
    t.ok(c0+": nothing that needs a bar, nothing to buy, nothing asked again",!all.some(needsBar)&&!checkPlansAll().some(function(f){return /^(bar|setup|empty-day)$/.test(f.id)||(f.options||[]).some(function(o){return o.change&&(o.change.kit||o.change.gym);});}),all.filter(needsBar).join());
    S.profile.bar="yes";var c1=setupChange();t.ok(c0+": a bar later is noticed",c1&&c1.what[0]==="kit",JSON.stringify(c1));
    adaptWeek();t.ok(c0+": and used",split().days.some(function(d){return d.ex.some(function(e){return needsBar(e.name);});})&&!setupChange());
    S.gear=null;c1=setupChange();t.ok(c0+": the gym again: the week from before is offered",c1&&c1.what[0]==="back0",JSON.stringify(c1));
    var bk=adaptWeek();t.ok(c0+": and comes back as it was",bk&&bk.back&&JSON.stringify(split().days.map(function(d){return d.ex.map(function(e){return e.name;});}))===gym&&!setupChange(),JSON.stringify(setupChange()));});
  /* With nothing to pull on, no week has a day that is the back from the floor and little else, whatever floor raises the library
     has (5.36: Reverse Snow Angel brought a "Pull" day of two exercises). Someone new who wants strength is left out: the most sets a beginner's week
     may hold (plan.js capWeek) are spent on the few moves there are. */
  var thin=[];["gain","lose","fit","strength"].forEach(function(goal){["new","some","experienced"].forEach(function(level){[3,4,5,6].forEach(function(days){[[],["shoulder"]].forEach(function(lim){
    person({p:{goal:goal,level:level,days:days,limits:lim},gear:["Bodyweight"]});S.profile.bar="no";buildPlan();
    split().days.forEach(function(d){if(d.ex.length<3&&!(goal==="strength"&&level==="new"))thin.push([goal,level,days,lim,d.name].join(" "));});});});});});
  t.ok("no bar and no weights: every day has three exercises or more",!thin.length,thin.length+": "+thin.slice(0,6).join("; "));
  /* No bar either: rows and curls with two bags, the back and biceps trained again. */
  person({p:{goal:"gain",days:4,level:"some"},gear:["Bodyweight"]});S.profile.bar="no";buildPlan();
  /* Sets that pull a weight, not the raises from the floor that "Back" counts as well (5.36: 8 sets of rows are more than 3 and a Superman). */
  var pulled=function(){var n=0;split().days.forEach(function(d){d.ex.forEach(function(e){if(muscleOf(e.name)==="Back"&&(exRec(e.name)||{}).e!=="Bodyweight")n+=e.sets;});});return n;};
  var p0=pulled(),b0=measure(split(),S.profile).by,op=vol();applySolution("home");var m1=measure(split(),S.profile),b1=m1.by,p1=pulled();
  t.ok("no kit, no bar: two bags or jugs train the back and the biceps",op&&op.fix.opt==="home"&&!p0&&p1>=3&&!m1.low.length&&b1.Biceps>=b0.Biceps+4&&S.kit.join()==="bags"&&S.gear.join()==="Bodyweight",JSON.stringify([op&&op.fix.opt,p0,p1,b0,b1]));
  t.ok("done with what is there, and the card is not back for it",!misfits(split(),S.profile,S.gear).length&&!setupChange()&&!(vol()&&vol().fix.opt==="home"),JSON.stringify(setupChange()));
  /* Its words are this person's (owner, 27 Dec: "not like a template … misused in the wrong situation"): over
     many people the muscles named are short and gain, and the exercises named train them, are in the
     new week, and are not on a sore spot. */
  var wrong=[],said={};
  [["Bodyweight"],["Bodyweight","Band"],["Bodyweight","Kettlebell"]].forEach(function(g){["no","yes"].forEach(function(bar){["new","some","experienced"].forEach(function(level){[[],["shoulder"],["back"],["knee"]].forEach(function(lim){[3,4].forEach(function(days){
    person({p:{goal:"gain",days:days,level:level,limits:lim},gear:g});S.profile.bar=bar;buildPlan();
    var f=vol();if(!f||!f.home)return;var o=f.options[0],h=homeSays(o),who=[g,bar,level,lim,days].join(" ");said[h.title+h.why]=1;
    var low=o.gain.filter(function(x){return x.b>x.a;}).map(function(x){return x.m;});
    if(!h.ex.length||h.ex.some(function(n){return low.indexOf(muscleOf(n))<0||avoids(n,limitsOf(S.profile));}))wrong.push(who);
    JUDGED.forEach(function(m){if((h.title+" "+h.why).toLowerCase().indexOf(" "+m.toLowerCase())>=0&&!h.ex.some(function(n){return muscleOf(n)===m;}))wrong.push(who+": names "+m);});});});});});});
  t.ok("the workaround speaks of this person's muscles and exercises",!wrong.length&&Object.keys(said).length>8,Object.keys(said).length+" ways; "+wrong.slice(0,5).join("; "));
  /* Several things at once (4.64, owner 27 Dec): no weights, little time, a sore spot. The smallest change
     that does it, the ways round tried together, and never a lot asked. */
  var asked=[],big=[],whole=0,met=0,none=0;
  [["Bodyweight"],null].forEach(function(g){[20,30,40].forEach(function(mins){[2,3,4].forEach(function(days){[[],["shoulder"],["knee","back"]].forEach(function(lim){
    person({p:{goal:"gain",level:"some",days:days,mins:mins,limits:lim},gear:g});S.profile.bar="no";buildPlan();
    var s0=solve(split(),S.profile,S.gear),who=[g,mins,days,lim].join(" ");if(!s0)return;met++;if(!s0.options.length){none++;return;}
    if(s0.options[0].all)whole++;
    s0.options.forEach(function(o){var c=o.change;if((c.mins||mins)>mins+30||(c.days||days)>days+2)asked.push(who+" "+o.id);});
    var o=s0.options[0],c=o.change;
    if(o.all&&c.mins&&c.more>5){var less=tryOut(split(),S.profile,S.gear,Object.assign({},c,{mins:c.mins-5,more:c.more-5}));if(less&&!less.r.low.length)big.push(who+" "+o.id);}});});});});
  t.ok("several problems at once: there is always a way on, and mostly one that covers it all",met>40&&!none&&whole>=met*0.75,[met,whole,none].join());
  t.ok("never more than half an hour or two days more",!asked.length,asked.slice(0,4).join("; "));
  t.ok("five minutes less would not have done",!big.length,big.slice(0,4).join("; "));
  /* A card's button changes something (owner, 27 Dec: "A big deficit", with a button for the figure in place). */
  var same=[];
  ["lose","recomp","gain","fit"].forEach(function(goal){[58,70,82,100].forEach(function(w){[1.2,1.4,1.6].forEach(function(act){["new","experienced"].forEach(function(level){[0,-120,-400].forEach(function(off){
    person({p:{goal:goal,level:level,days:6,mins:90,weight:w,activity:act},gear:null});S.body=[{date:"2026-11-01",weight:w}];var m=macroTargets();
    split().days.forEach(function(d){d.ex.forEach(function(e){e.sets+=1;});});rebase("train");
    Object.assign(S.goals,{kcal:m.kcal+off,p:m.p,c:m.c,f:m.f});rebase("food");
    checkPlansAll().forEach(function(f){if(f.fix&&f.fix.act==="targets"&&off===0)same.push([goal,w,act,level,f.id].join(" "));});});});});});});
  t.ok("the coach never warns about the target it set itself",!same.length,same.slice(0,4).join("; "));
  /* What is chosen from the equipment library changes the week (4.65, owner 27 Dec: "the more you add, the
     more the coach shows flexibility"): each of these, on top of a small kit, brings an exercise of its own
     for some goal; and a card for new equipment names what the week would really have. */
  var idle=[],empty=[];
  ITEMS.forEach(function(it){var id=it[0];if(/^(roller|bal|bosu|otherm|sandbag|tire|farmh|climb|chain|axle|log|yoke|stones|keg|wristr|neckh|strong)$/.test(id))return;
    var used=false;
    [[],["db","ez"],["cable","db","bar"],["bb","rack"]].some(function(base){if(base.indexOf(id)>=0)return false;return ["gain","athletic","endurance","strength","gain+"].some(function(g0){
      var goal=g0.replace("+","");
      var kit=base.concat(id);person({p:{goal:goal,level:g0==="gain+"?"experienced":"some",days:4},gear:kindsOf(kit)});S.kit=kit;S.profile.bar=kit.indexOf("bar")>=0?"yes":"no";buildPlan();
      used=split().days.some(function(d){return d.ex.some(function(e){return (needsOf(e.name,exRec(e.name))||"").split(/[ \/]/).indexOf(id)>=0;});});return used;});});
    if(!used)idle.push(id);});
  t.ok("every item the plan is said to use, it uses",!idle.length,idle.join());
  [["db","pend"],["db","inc"],["db","roller"],["","bike"],["db","yoke"],["bar","rings"]].forEach(function(x){
    var a=x[0]?[x[0]]:[],put=function(k){S.kit=k;S.gear=kindsOf(k);S.profile.bar=k.indexOf("bar")>=0?"yes":"no";};
    person({p:{goal:"gain",days:4,cardio:{mode:"days",name:"Walking"}},gear:["Bodyweight"]});put(a);buildPlan();put(a.concat(x[1]));
    var f=checkPlansAll().filter(function(y){return y.id==="setup";})[0];if(!f)return;
    var u=newUse(split(),S.profile);if(!u||!(u.ex.length||u.cardio))empty.push(x.join("+"));
    adaptWeek();if(u&&u.ex.some(function(n){return !split().days.some(function(d){return d.ex.some(function(e){return e.name===n;});});}))empty.push(x.join("+")+": promised "+u.ex.join());
    if(setupChange())empty.push(x.join("+")+": asked twice");});
  t.ok("a card for new equipment only for what the week would have, and it has it",!empty.length,empty.join("; "));
  person({p:{goal:"gain",days:4},gear:null});S.kit=[];S.gear=["Bodyweight"];S.profile.bar="no";
  var lc=checkPlansAll().filter(function(f){return f.id==="setup";})[0],lo=lossOf(split(),setupChange());
  t.ok("equipment gone: the card has the numbers and the names",lc&&lo.n>0&&lo.miss.length&&/\d+ exercises/.test(lc.why)&&/Missing: /.test(lc.why)&&lo.now.length>0,lc&&lc.why);
  /* A little thing never takes a big lift's place. */
  S.kit=["bb","rack","inc","db","trx","rings","ball","loop"];person({p:{goal:"gain",days:4},gear:kindsOf(S.kit)});S.kit=["bb","rack","inc","db","trx","rings","ball","loop"];buildPlan();
  t.ok("straps and a ball do not lead where there is a barbell",split().days.every(function(d){return !/Suspended|Ball|Straps|Monster/.test(d.ex[0].name);}),split().days.map(function(d){return d.ex[0].name;}).join());
  delete S.kit;
  /* The library: exact items. */
  S.kit=["db"];S.gear=kindsOf(S.kit);
  t.ok("dumbbells and no bench: no bench press, a floor press yes",!usable("Dumbbell Bench Press",S.gear)&&usable("Dumbbell Floor Press",S.gear)&&!usable("Chin-Up",S.gear));
  S.kit=["db","inc","bar"];t.ok("an adjustable bench lies flat too",usable("Dumbbell Bench Press",S.gear)&&usable("Incline Dumbbell Press",S.gear)&&usable("Chin-Up",S.gear)&&!usable("Leg Press",S.gear));
  delete S.kit;
  person({p:{goal:"gain",days:4},gear:["Bodyweight"]});S.profile.bar="no";S.gear=["Bodyweight","Dumbbell"];
  t.ok("dumbbells bought: the coach offers to build them in",checkPlansAll().some(function(f){return f.id==="setup"&&f.fix.act==="adapt";})&&adaptWeek().built&&split().days.some(function(d){return d.ex.some(function(e){return (exRec(e.name)||{}).e==="Dumbbell";});}));
  person({p:{goal:"gain",days:4,wd:[1,2,4,5]},gear:["Bodyweight"]});S.profile.bar="yes";
  if(split().schedule==="week"){split().days.filter(function(d){return (d.wd||[]).length;})[1].ex=[];rebase("train");var fe=checkPlansAll();
    t.ok("an empty training day: filled in one tap, and what is light waits for it",fe.some(function(f){return f.id==="empty-day"&&f.fix.act==="fillday";})&&!fe.some(function(f){return /^vol-(low|fit)/.test(f.id);}),fe.map(function(f){return f.id;}).join());}
  else t.ok("the week is by weekday",false,split().schedule);

  /* Starting at sixty or later (4.76): nothing that asks for a strength not built yet, two sets, and no asking for more. */
  [["Bodyweight"],["Bodyweight","Dumbbell"],null].forEach(function(g){[62,74].forEach(function(age){
    person({p:{goal:"lose",level:"new",age:age,days:3,mins:45,weight:80},gear:g});var bad=[],ds=split().days;
    ds.forEach(function(d){d.ex.forEach(function(e){if(/^Pushups|Superman|Lunge|Split Squat|Step-up|Dips|Single-Leg|Body-Up/i.test(e.name)||e.sets>2)bad.push(e.name+" "+e.sets);});});
    t.ok(age+", new, "+(g?g.join("/"):"gym")+": an easy start, every day with something, no asking for more",!bad.length&&ds.every(function(d){return d.ex.length>=3;})&&!checkPlansAll().some(function(f){return /^vol-(low|fit)/.test(f.id);}),bad.join()+" "+checkPlansAll().map(function(f){return f.id;}).join());});});
  /* The answers move on. */
  person({p:{},gear:null});
  t.ok("nothing changed: nothing to say",setupChange()===null);
  S.gear=["Bodyweight","Dumbbell"];S.profile.bar="yes";
  var c=setupChange();t.ok("the gym left behind is noticed",c&&c.what[0]==="gear"&&c.out.length>0,JSON.stringify(c));
  t.ok("one card for it, and no count of a week about to change",checkPlansAll().filter(function(f){return f.id==="setup";}).length===1&&!vol());
  adaptWeek();t.ok("adapted: every exercise can be done, and the card is gone",!misfits(split(),S.profile,S.gear).length&&!setupChange()&&split().days.every(function(d){return d.ex.length>0;}),JSON.stringify(setupChange()));
  S.profile.limits=["knee"];c=setupChange();
  if(c){adaptWeek();}t.ok("a sore knee: nothing left that loads it",!misfits(split(),S.profile,S.gear).length);
  S.profile.goal="strength";c=setupChange();t.ok("a new goal is noticed",c&&c.what.indexOf("goal")>=0,JSON.stringify(c));
  adaptWeek();t.ok("and the week is dosed for it",!setupChange()&&split().meta.goal==="strength");
  S.profile.mins=30;c=setupChange();t.ok("less time is noticed",c&&c.what.indexOf("mins")>=0);
  adaptWeek();delete split().meta.setup.how;c=setupChange();
  t.ok("a week built the old way: the new one is offered, as its own card",c&&c.what.join()==="method"&&checkPlansAll().some(function(f){return f.id==="setup"&&f.fix.act==="adapt"&&f.sev===2;}),JSON.stringify(c));
  adaptWeek();t.ok("built again, it is not offered twice",setupChange()===null);
  var pr=split();delete pr.meta.setup;t.ok("a program with no record of its answers is left alone",setupChange()===null);}
