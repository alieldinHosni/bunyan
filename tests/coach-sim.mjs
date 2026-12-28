/* Bunyan — lives, simulated, for the coach to be judged on
   Owner, 26 Dec: "build all the probability for all the vast expected situations, every and each
   chance possible, and build the right algorithm for the coach to always act right".

   A test of one rule at a time cannot show what the coach says in the third month of a real
   life, when ten rules read the same log. This writes such lives, day by day, with a clock of
   its own: a person trains, eats and weighs in as their story says; their weight follows the
   energy they eat against what they truly burn (which the app does not know); their lifts
   grow, stall or fall. The head (js/engine/head.js) is asked every day what it would say.

   Two kinds of check:
     stories      something is wrong, on purpose, and the coach has to notice within the days
                  given (say), and never say what would be wrong for it (not);
     everybody    whatever the story and the person, on every single day: no provider fails, no
                  two signals in the queue pull the calories or the volume opposite ways, no
                  signal is asked for twice in the queue, a safety or recovery signal leads.
   Every story is lived by several people (goal, experience, days, kit), so a rule that only
   works for the seeded profile shows. The random part is seeded: the same run every time.

     node tests/coach-sim.mjs [story] [--say]     --say prints what was said, week by week */
import fs from "node:fs";
const root=new URL("../",import.meta.url),im=p=>import(new URL(p,root));
const {EXTRA}=await im("js/data/extra.js"),X=await im("js/data/exercises.js");
const lib=X.fillLib(JSON.parse(fs.readFileSync(new URL("exercises.json",root),"utf8")));for(const n in EXTRA)if(!lib[n])lib[n]=EXTRA[n];
globalThis.fetch=async u=>({ok:true,json:async()=>/foods/.test(String(u))?JSON.parse(fs.readFileSync(new URL("foods.json",root))):lib});
await new Promise(r=>X.loadExDB(r));

/* ---- the clock ---- */
const Real=Date;let NOW=Real.UTC(2026,0,3,18);           /* a Saturday, six in the evening */
class Fake extends Real{constructor(...a){a.length?super(...a):super(NOW);}static now(){return NOW;}}
globalThis.Date=Fake;
const DAY=864e5,iso=n=>new Real(n).toISOString().slice(0,10);

const ST=await im("js/state.js"),P=await im("js/engine/plan.js"),H=await im("js/engine/head.js"),F=await im("js/engine/formulas.js"),
  D=await im("js/engine/dayplan.js"),SCH=await im("js/engine/schedule.js"),A=await im("js/data/activities.js"),B=await im("js/engine/blocks.js");
const {DEF}=await im("js/schema.js");

let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;},nz=s=>(rnd()+rnd()+rnd()-1.5)/1.5*s;

const PEOPLE=[
  {who:"new, fat loss, 3 days, gym",sex:"f",age:34,height:165,weight:78,goal:"lose",level:"new",days:3,mins:60},
  {who:"some, muscle, 4 days, gym",sex:"m",age:27,height:178,weight:74,goal:"gain",level:"some",days:4,mins:60},
  {who:"experienced, strength, 4 days",sex:"m",age:38,height:182,weight:88,goal:"strength",level:"experienced",days:4,mins:75},
  {who:"some, recomp, 3 days, dumbbells",sex:"f",age:45,height:170,weight:70,goal:"recomp",level:"some",days:3,mins:45,gear:["Dumbbell","Band","Bodyweight"]}];

function born(o){
  const s=JSON.parse(JSON.stringify(DEF));ST.setS(s);
  Object.assign(s.profile,{goals2:[],limits:[],focus:[],health:[],conds:[],faults:[],sleep:7.5,stress:"normal",lapse:"steady",back:0,wd:[],activity:1.4,job:"some",assessedAt:iso(NOW)},o);
  s.gear=o.gear||null;s.onboarded=true;s.lastBackup=NOW+400*DAY;s.body=[{date:iso(NOW),weight:o.weight}];
  s.goals=Object.assign(s.goals,F.macroTargets());P.buildPlan();s.plannedAt=iso(NOW);return s;}

/* One life. t: what the story does with a day ({train, eat, weigh, rpe, …} each a function of
   the day's number), the defaults a person who does it all as planned. */
function live(person,story,days){
  seed=11;NOW=Real.UTC(2026,0,3,18);const s=born(person),t0=NOW,said=[],faults=[];
  let kg=person.weight;const burn=F.tdee()*(story.burn||1),e1={};
  const start=n=>{const m=X.exRec(n)||{};return m.e==="Bodyweight"?0:X.isCompound(n)?({new:.5,some:.8,experienced:1.25,advanced:1.5}[person.level])*person.weight*(m.e==="Barbell"?1:.4):8;};
  const lvl={new:.010,some:.005,experienced:.0025,advanced:.0015}[person.level];
  for(let d=0;d<days;d++){
    NOW=t0+d*DAY;const now=iso(NOW),R=ST.dayRec(now);
    if(story.each)story.each(s,d,now);
    /* eating */
    const g=s.goals,k=(story.kcal?story.kcal(d,g,burn):g.kcal)+nz(80);
    if(!story.nofood||!story.nofood(d)){const p=story.protein?story.protein(d,g):g.p;
      [["Breakfast",.3],["Lunch",.4],["Dinner",.3]].forEach(([m,x])=>{R.meals[m]={items:[{n:"x",label:"1",kcal:Math.round(k*x),p:Math.round(p*x),c:Math.round(g.c*x),f:Math.round(g.f*x),fib:story.fib?story.fib():9}]};});R.water=g.water;}
    kg+=(k-burn)/7700;
    if(story.weigh?story.weigh(d):d%2===0)s.body.push({date:now,weight:Math.round((kg+nz(.4))*10)/10});
    if(story.sore)R.sore=story.sore(d)||0;
    /* training: the day the plan has, as the app would start it */
    const sp=ST.split(),pl=D.planOn(sp,now),go=story.train?story.train(d,now,pl):true;
    if(go&&pl.day&&!pl.rest&&(pl.day.ex||[]).length){
      B.ensureBlock();
      const ent=pl.day.ex.filter(e=>!(story.skip&&story.skip(e,d,pl.day))).map(e=>{
        if(A.isActivity(e.name))return {name:e.name,muscle:"Cardio",planned:{sets:1},sets:[{w:0,r:0,min:e.min||20,km:0,rpe:e.rpe||6,kcal:120}]};
        if(e1[e.name]==null)e1[e.name]=start(e.name);
        e1[e.name]*=1+(story.grow?story.grow(d):lvl);
        const bw=(X.exRec(e.name)||{}).e==="Bodyweight",hi=e.hi||10,rir=e.rir==null?2:e.rir,rpe=Math.max(5,Math.min(10,10-rir+(story.rpe?story.rpe(d):0)));
        const w=bw?0:Math.max(2.5,Math.round(e1[e.name]/(1+hi/30)/2.5)*2.5);
        const y={name:e.name,muscle:X.muscleOf(e.name),planned:{sets:e.sets,lo:e.lo,hi:e.hi,rir:e.rir},sets:Array.from({length:e.sets},()=>({w,r:Math.max(1,hi-(story.short?story.short(d):0)),rpe}))};
        if(story.pain&&story.pain(e,d))y.pain=true;return y;});
      const sk=pl.day.ex.filter(e=>story.skip&&story.skip(e,d,pl.day)).map(e=>e.name);
      const m=(story.mins?story.mins(d,P.dayMinutes(pl.day),person):P.dayMinutes(pl.day)+8);
      s.sessions.unshift({id:"s"+d,date:now,dayId:pl.day.id,dayName:pl.day.name,activeMs:m*6e4,splitId:sp.id,entries:ent,skipped:sk.length?sk:undefined,srpe:7,feel:"right"});}
    if(story.also)story.also(s,d,now);
    ST.saveDB();
    const v=H.headNow();
    /* ---- everybody, every day ---- */
    const bad=x=>faults.push("day "+d+": "+x);
    if(v.errors.length)bad("a provider failed "+JSON.stringify(v.errors));
    const act=v.queue.filter(x=>x.kind==="act");
    ["kcal","volume"].forEach(e=>{if(act.some(x=>x.effect[e]>0)&&act.some(x=>x.effect[e]<0))bad(e+" pulled both ways: "+act.filter(x=>x.effect[e]).map(x=>x.id+(x.effect[e]>0?"+":"-")));});
    const ids=v.queue.map(x=>x.id);if(new Set(ids).size!==ids.length)bad("said twice: "+ids);
    const top=v.queue.reduce((a,x)=>Math.max(a,x.pri),0);if(top>=80&&v.lead&&v.lead.pri<80)bad("led by "+v.lead.id+" over a recovery signal");
    const all=ids.concat(...v.queue.map(x=>(x.parts||[]).map(p=>p.id||p)));
    said.push({d,lead:v.lead&&v.lead.id,ids:all,off:v.suppressed.map(x=>x.id+"("+x.why+")")});
    if(story.follow)story.follow(s,v,d);}
  return {s,said,faults,kg,burn};}

/* ---- the stories ---- */
const wk=(d,a,b)=>d>=a*7&&d<b*7,wdOf=n=>{const x=new Real(n+"T00:00:00Z").getUTCDay();return x||7;};
let person0="",hurtName=null,missWd=null;
const STORIES={
  steady:{days:84,t:{},not:["away","food-gap","weigh-gap","pain","overrun","kcal-steep","checkin:protein","checkin:eat"],quiet:true},
  stopped:{days:50,t:{train:d=>d<35},say:[["away",42,49]]},
  "food stopped":{days:45,t:{nofood:d=>d>=30},say:[["food-gap",33,38]]},
  "scale stopped":{days:50,who:p=>/lose|gain|recomp/.test(p.goal),t:{weigh:d=>d<30&&d%2===0},say:[["weigh-gap",39,46]]},
  "burns less than the formula":{days:49,who:p=>p.goal==="lose",t:{burn:.8},say:[["checkin:kcal|maint-learned|road",21,48]],not:["checkin:eat"]},
  "eats over the target":{days:49,who:p=>p.goal==="lose",t:{kcal:(d,g)=>g.kcal*1.25},say:[["checkin:eat|maint-learned",21,48]]},
  "short of protein":{days:28,t:{protein:(d,g)=>g.p*.6},say:[["checkin:protein",8,20]]},
  "loses too fast, food not logged":{days:42,who:p=>p.goal==="lose",t:{kcal:(d,g,b)=>b-1500,nofood:()=>true},say:[["fast-loss|checkin:kcal",18,41]]},
  "one lift hurts":{days:42,t:{pain:(e,d)=>{if(d<14)return false;if(!hurtName)hurtName=e.name;return e.name===hurtName;}},before:()=>{hurtName=null;},say:[["pain",16,36]]},
  "skips one exercise":{days:42,t:{skip:(e,d,day)=>d>=7&&day.ex.length>3&&e===day.ex[day.ex.length-1]},say:[["drift-workout",20,41]]},
  "always misses one weekday":{days:49,who:p=>p.days>=3,t:{train:(d,n,pl)=>{if(missWd==null&&d>0&&pl.day&&!pl.rest)missWd=wdOf(n);return wdOf(n)!==missWd;}},before:()=>{missWd=null;},say:[["miss-day|checkin:days",20,48]]},
  "trains half the week":{days:35,who:p=>p.days>=4,t:{train:(d,n)=>[1,2,3].includes(wdOf(n))},say:[["checkin:days",14,34]]},
  "sessions run long":{days:35,t:{mins:(d,m,p)=>p.mins*1.5},say:[["overrun",10,34]]},
  "too hard for weeks":{days:35,t:{rpe:()=>2.5,grow:()=>0},say:[["checkin:deload|deload-due|fatigue",8,28]]},
  "getting weaker":{days:63,t:{grow:d=>d<28?.004:-.02},say:[["falling|stall|deload|fatigue|why-lifts",40,62]]},
  "a beginner for half a year":{days:190,who:p=>p.level==="new",t:{},say:[["level-up",120,189]]},
  "short nights":{days:35,t:{each:(s,d,now)=>{ST.dayRec(now).sleep=d>=14&&d<21?5:7.5;}},say:[["sleep-short|deload-on",17,24]]},
  "weight goes the wrong way, food not logged":{days:42,who:p=>p.goal==="lose"||p.goal==="gain",t:{kcal:(d,g,b)=>b+(person0==="lose"?350:-350),nofood:()=>true},before:p=>{person0=p.goal;},say:[["weight-way",20,41]],not:["checkin:kcal"]},
  "back after a month off":{days:84,t:{train:d=>d<35||d>=65},say:[["away",42,64]],not:["pain","overrun"]},
  "very little fibre":{days:28,t:{fib:()=>2},say:[["fibre",7,27]]},
  "a target set by hand far under":{days:21,who:p=>p.goal!=="lose",t:{also:(s,d)=>{if(d===7)s.goals.kcal=1300;}},say:[["kcal-steep|kcal-down|drift-food|kcal-off",7,10]]},
  "does what the coach says":{days:120,t:{burn:.88,grow:d=>d<40?.004:0,also:(s,d)=>{const c=H.headNow().lead;if(c&&c.id==="overrun")s.profile.pace=1.2;}},say:[]},
  "sore for a week":{days:28,t:{sore:d=>wk(d,1,3)?8:0},say:[["checkin:deload",14,20]]}};

const only=process.argv[2]&&!process.argv[2].startsWith("--")?process.argv[2]:null,SAY=process.argv.includes("--say");
let bad=0,n=0,lives=0;const t00=Real.now();
for(const name of Object.keys(STORIES)){
  if(only&&name!==only)continue;const st=STORIES[name];
  for(const p of PEOPLE){
    if(st.who&&!st.who(p))continue;if(st.before)st.before(p);
    const r=live(p,st.t,st.days);lives++;const has=(id,a,b)=>r.said.find(x=>x.d>=a&&x.d<=b&&x.ids.some(i=>id.split("|").some(k=>i===k||i.indexOf(k+":")===0)));
    const out=[];
    (st.say||[]).forEach(([id,a,b])=>{n++;const h=has(id,a,b);if(!h)out.push("never said "+id+" (days "+a+"-"+b+")");});
    (st.not||[]).forEach(id=>{n++;const h=has(id,0,999);if(h)out.push("said "+id+" on day "+h.d+", nothing was wrong");});
    n++;if(r.faults.length)out.push(r.faults.length+" days broke a rule: "+r.faults.slice(0,2).join("; "));
    if(SAY){let l="";r.said.forEach(x=>{const k=x.ids.join(",");if(k!==l){console.log("   "+x.d+" lead "+x.lead+" | "+k+(x.off.length?"  — held back: "+x.off.join(","):""));l=k;}});}
    out.forEach(x=>{bad++;console.log("FAIL "+name+" · "+p.who+" · "+x);});
    if(!out.length)console.log("PASS "+name+" · "+p.who);}}
console.log("\n"+lives+" lives, "+n+" checks, "+bad+" failed ("+Math.round((Real.now()-t00)/1000)+" s)");
process.exit(bad?1:0);
