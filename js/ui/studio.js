/* Bunyan — someone's whole plan, built by their coach (5.27)
   Owner, 29 Dec: "the coach can actually build the whole training and food plan for their trainee … full
   access to the exercises and food library … build their trainee's profile, add the email and invite them".

   Each person helped may have a workspace: a profile of its own on the coach's phone (PROFILES work:{by, pid}),
   never listed among the profiles, in which the app's own pages work on that person's plan: My program, the
   templates and the exercise library, the meal plan and the food library, the targets, the assessment. Its
   root page is this one, in place of Training, Food and Profile, which have nothing to say about someone
   else's day. Nothing in it reaches the person until it is sent, and nothing changes for them until they
   accept (js/ui/team.js).

   S.work, in the workspace: {by, pid, name, mail, at: the update it was filled from, base: what the plan was
   then, sent: what was last sent}. What is sent is what differs from base. */
import {t} from "../i18n/dict.js";
import {addProgram, CUR, curProfile, dropProfileData, makeProgram, PROFILES, programById, S, saveDB, setProfiles, split, switchProfile} from "../state.js";
import {esc, fmtN, num, rd, shortd, today, uid, wr} from "../util.js";
import {fmtW} from "../units.js";
import {planName} from "../i18n/exnames.js";
import {GOALS, goalOf} from "../data/goals.js";
import {EXDB, loadExDB, syncMine} from "../data/exercises.js";
import {loadFoods} from "../engine/nutrition.js";
import {packPlan, planSummary, slotsOf} from "../engine/planshare.js";
import {bare} from "../engine/team.js";
import {backArrow, pushNav} from "./nav.js";
import {glyph} from "./glyphs.js";
import {goBtn} from "./plate.js";
import {SHEETS, toast, V} from "./view.js";
import {render} from "./render.js";
import {closeSheet, openSheet} from "./actions.js";
import {has, key} from "./handlers/registry.js";

function fill(s,o){Object.keys(o||{}).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
function n(x){return '<span class="num">'+esc(x)+'</span>';}
function working(){return !!(curProfile()||{}).work;}
/* The workspace kept for one person of this coach, or none. */
function spaceOf(pid,by){return PROFILES.filter(function(p){return p.work&&p.work.pid===pid&&p.work.by===(by||CUR);})[0]||null;}

/* ---- what the plan is, and what was changed in it ------------------------------------------- */
var G=["kcal","p","c","f","water","steps"];
function planNow(){
  var sp=split(),pr=packPlan({program:sp,own:S.myEx||[]}),ml=packPlan({slots:S.mealSlots||[]}),o={goal:(S.profile||{}).goal||"",program:JSON.stringify(pr.program),meals:JSON.stringify(ml.meals||[])};
  G.forEach(function(k){o[k]=num((S.goals||{})[k]);});return o;}
/* → [{f, was, now, n}] as team.js sends it. */
function changesNow(){
  var b=(S.work||{}).base||{},w=planNow(),l=[];
  if(w.goal&&w.goal!==b.goal)l.push({f:"goal",was:b.told?b.goal:"",now:w.goal});
  /* What the calories and the protein leave for them is worked out on their phone: said only when it is not that. */
  var fat=goalOf(w.goal).fat||.28,f0=Math.round(w.kcal*fat/9),c0=Math.max(50,Math.round((w.kcal-w.p*4-f0*9)/4));
  G.forEach(function(k){if(k==="c"&&Math.abs(w.c-c0)<6||k==="f"&&Math.abs(w.f-f0)<4)return;if(w[k]&&w[k]!==b[k])l.push({f:k,was:b.told?b[k]:0,now:w[k]});});
  if(w.program!==b.program&&split().days.some(function(d){return d.ex.length;}))l.push({f:"program",was:b.told?b.pname||"":"",now:packPlan({program:split(),own:S.myEx||[]}),n:split().name});
  if(w.meals!==b.meals&&w.meals!=="[]")l.push({f:"meals",was:b.told?b.msig||"":"",now:packPlan({slots:S.mealSlots}),n:""});
  return l;}
function sigOf(l){return JSON.stringify(l.map(function(c){return [c.f,c.now];}));}

/* ---- opening and leaving ---------------------------------------------------------------------- */
/* What is the coach's own way of using the app goes with them; what they eat does not. */
var MINE=["autoLook","lang","unit","hunit","palette","icon","anim","text","sound","haptic","weekStart","toured","maps","simple"];
function lookOf(){var o={theme:S.theme,p:{}};MINE.forEach(function(k){if(S.prefs[k]!==undefined)o.p[k]=S.prefs[k];});
  /* A new profile follows the phone; this one looks as the trainer's does, light or dark (owner, 30 Dec: "suddenly the app went dark"). */
  o.p.autoLook=!!S.prefs.autoLook;return o;}
/* Exercises of one's own, into the profile that is open: those it does not have, and a photo it does not have. → whether any */
function bringOwn(l){
  var got=false;S.myEx=S.myEx||[];
  (l||[]).forEach(function(m){
    if(!m||!m.n||EXDB&&EXDB[m.n])return;
    var y=S.myEx.filter(function(q){return q.n===m.n;})[0];
    if(!y){S.myEx.push(Object.assign({id:"u_"+uid()},JSON.parse(JSON.stringify(m))));got=true;}
    else if(m.ph&&!y.ph){y.ph=m.ph;got=true;}});
  if(got)syncMine();
  return got;}
/* x: the person ({id, name, mail, up}); sig: what makes a meal plan recognisable (engine/team.js mealSig);
   take: a program from outside, as one of this profile's own (team.js takeProgram); said: their answer to what
   was sent last, "" while there is none; list: what is changed for them and not sent yet (team.js changesOf). It is put in
   here over their own plan, and all of it goes back to their page on the way out, so it is never in two places. */
function openStudio(x,sig,take,said,list){
  var by=CUR,look=lookOf(),own=(S.myEx||[]).slice(),p=spaceOf(x.id),made=!p;
  if(made){p={id:"w_"+uid(),name:x.name||"",work:{by:by,pid:x.id}};setProfiles(PROFILES.concat([p]));}
  p.name=x.name||p.name;wr("bunyan:profiles",PROFILES);
  loadExDB(function(){loadFoods(function(){
    if(CUR!==by)return;
    switchProfile(p.id);
    S.theme=look.theme;Object.assign(S.prefs,look.p);S.prefs.welcomed="work";
    var w=S.work,up=x.up,fresh=!w;
    if(fresh)w=S.work={by:by,pid:x.id,at:0};
    w.name=x.name||"";w.mail=x.mail||"";w.grp=x.grp||"";w.up=!!up;w.sent=x.sig||"";
    /* Work from before 5.35, when it stayed in here until it was sent. */
    if(up&&!(list||[]).length&&!fresh&&w.base&&!w.out){var old=changesNow();if(old.length&&!(said&&w.sent===sigOf(old)))list=old;}
    if(up){
      if(up.goal)S.profile.goal=up.goal;
      if(up.t)["kcal","p","c","f","water"].forEach(function(k){if(up.t[k])S.goals[k]=up.t[k];});
      if(up.steps)S.goals.steps=up.steps;
      /* What is sore there is kept out here too: the library marks it, and a plan is not drafted over it. */
      if(up.sore)S.profile.limits=up.sore.slice();
      if(up.body&&up.body.length){var b=up.body[up.body.length-1];S.body=[{date:b[0],weight:b[1]}];S.profile.weight=b[1];}
      /* Theirs takes the place of the copy of theirs from before; others built here stay. */
      if(up.prog){S.programs=fresh?[]:(S.programs||[]).filter(function(q){return q.id!==w.theirs&&q.id!==w.auto&&q.id!==w.mine;});S.myEx=S.myEx||[];w.theirs=addProgram(take(up.prog),true).id;}
      if(up.meals)S.mealSlots=slotsOf(up.meals.meals);
      w.at=up.at;w.sent="";w.base=Object.assign(planNow(),{told:1,pname:split().name,msig:sig(up.meals)});
      (list||[]).forEach(function(c){
        if(c.f==="program")w.mine=addProgram(take(c.now),true).id;else if(c.f==="meals")S.mealSlots=slotsOf(c.now.meals);
        else if(c.f==="goal")S.profile.goal=c.now;else S.goals[c.f]=c.now;});}
    else if(!w.base){w.auto=split().id;w.base=planNow();}
    /* What the plan names that this phone does not know, and the trainer's own exercises, to build with. */
    bringOwn((up&&up.prog&&up.prog.ex||[]).concat(own));
    saveDB();rootPage();render();window.scrollTo(0,0);});});}
function rootPage(){document.querySelectorAll(".toast").forEach(function(e){e.remove();});V.tab="profile";V.train="days";V.fplan=null;V.meal=null;V.pslot=null;V.team=null;V.assess=false;V.asd=null;V.sheet=null;}
/* Back to the coach's own profile. then: on what page, and with what. */
function leave(then){
  var w=S.work||{},by=w.by,pid=w.pid,own=(S.myEx||[]).slice(),back=w.up&&w.base?changesNow():null;w.out=1;saveDB();
  if(!PROFILES.some(function(p){return p.id===by;}))by=PROFILES.filter(function(p){return !p.work;})[0].id;
  switchProfile(by);rootPage();
  /* A photo taken there of an exercise that is the trainer's too. */
  if(bringOwn(own.filter(function(m){return (S.myEx||[]).some(function(y){return y.n===m.n;});})))saveDB();
  var x=(S.people||[]).filter(function(q){return q.id===pid;})[0];
  if(x&&(x.name!==w.name||x.mail!==w.mail||x.grp!==w.grp)){x.name=w.name;x.mail=w.mail||"";x.grp=w.grp||"";saveDB();}
  V.team=x?{p:"person",id:pid,v:x.up?"plan":""}:{p:"people"};if(x&&x.up&&x.up.may&&back){V.team.list=back;V.team.whole=1;}
  if(then)then(x);
  render();window.scrollTo(0,0);}
/* A person let go of, or their coach's profile deleted: the workspace goes with them. */
function dropSpace(pid){
  var p=spaceOf(pid);if(!p)return;
  setProfiles(PROFILES.filter(function(q){return q!==p;}));wr("bunyan:profiles",PROFILES);
  try{localStorage.removeItem("bunyan:db:"+p.id);}catch(e){}
  try{dropProfileData(p.id);}catch(e){}}

/* ---- the page ---------------------------------------------------------------------------------- */
function row(attr,icon,name,sub,done){
  return '<button class="srow" '+attr+'><span class="gtile">'+glyph(icon)+'</span><span class="srow-t"><span class="srow-n">'+esc(name)+'</span><span class="srow-s">'+sub+'</span></span>'
    +(done?'<span class="srow-tick" aria-hidden="true">'+glyph("check")+'</span>':'')+'<span class="ico ico-chev" aria-hidden="true"></span></button>';}
function studioHome(){
  var w=S.work||{},g=S.goals||{},b=w.base||{},l=changesNow(),nm=w.name||t("Someone"),sp=split(),by={};l.forEach(function(c){by[c.f]=1;});
  var has_=b.told||by.program,ms=S.mealSlots?planSummary(packPlan({slots:S.mealSlots})):{};
  var days=sp.days.filter(function(d){return d.ex.length;}).length;
  var h='<div class="fs tm st" data-k="studio"><div class="dhead fs-top"><button class="icobtn back" data-stout="1" aria-label="'+esc(t("Back"))+'"><span class="ico ico-cleft" aria-hidden="true"></span></button><div class="fs-top-t"><h1 class="dhead-t">'+esc(nm)+'</h1><small>'+esc(t(w.up?"Their plan":"New plan"))+'</small></div><button class="icobtn" data-sheet="tmwho" aria-label="'+esc(t("Name and email"))+'">'+glyph("sliders")+'</button></div>';
  /* Their answers are theirs to give (owner, 30 Dec: "the trainer should not fill the info for the trainee"): here is only the plan. */
  if(!w.up)h+='<p class="tm-gist">'+esc(t("Prepare a plan"))+'</p><p class="tm-n">'+esc(t("It goes with the assessment. They answer first, then accept the plan on their phone."))+'</p>';
  h+='<div class="sg-list tm-l">'
   +row('data-stgo="train"',"calendar",t("Training"),has_?esc(planName(sp.name))+" · "+n(days)+" "+esc(t("days")):esc(t("Choose a program or build one")),by.program)
   +row('data-stgo="food"',"grain",t("Meals"),ms.meals?n(ms.meals)+" "+esc(t("meals"))+" · "+n(fmtN(ms.kcal))+" "+esc(t("kcal")):esc(t("Choose the foods and the amounts")),by.meals)
   +row('data-stgo="targets"',"target",t("Daily targets"),b.told||by.kcal?n(fmtN(num(g.kcal)))+" "+esc(t("kcal"))+" · "+n(num(g.p))+" "+esc(t("g protein")):esc(t("Calories and protein")),by.kcal||by.p)
   +'</div><button class="btn g tm-b" data-stcopy="1">'+esc(t("Copy from another plan"))+'</button>';
  var same=l.length&&w.sent===sigOf(l);
  if(w.up)h+=same?'<p class="tm-n tm-ctr">'+esc(t("Sent. Waiting for an answer."))+'</p>':l.length?goBtn('data-stsend="1"',esc(fill(t("Send to {x}"),{x:nm})),"up","tm-stick")+'<p class="tm-n tm-ctr">'+esc(t(l.length===1?"1 change, not sent yet":"{n} changes, not sent yet").replace("{n}",l.length))+'</p>'
    :'<p class="tm-n tm-ctr">'+esc(t("Nothing changed yet. What you change here waits until you send it."))+'</p>';
  else h+=goBtn('data-stinv="1"',esc(t("Send the assessment")),"up",l.length?"tm-stick":"st-alt")+'<p class="tm-n tm-ctr">'+esc(t(l.length?"The plan goes with the invitation. They accept it on their phone.":"Without a plan of yours, Bunyan makes one from their answers."))+'</p>';
  return h+'</div>';}
/* The name at the head of every page inside, so it is never taken for one's own plan. */
function studioTag(){var w=S.work||{};return '<div class="st-tag" data-k="sttag"><span>'+esc(fill(t("{x}'s plan"),{x:w.name||t("Someone")}))+'</span></div>';}

/* ---- copying a plan ------------------------------------------------------------------------------ */
/* Every other plan on this phone the coach may use: their own, and those of the people they help. */
function sources(){
  var w=S.work||{};
  return PROFILES.filter(function(p){return p.id===w.by||p.work&&p.work.by===w.by&&p.id!==CUR;}).map(function(p){
    var d=rd("bunyan:db:"+p.id,null)||{};return {id:p.id,mine:p.id===w.by,name:p.name,programs:(d.programs||[]).filter(function(q){return (q.days||[]).some(function(y){return (y.ex||[]).length;});}),meals:d.mealSlots||null,myEx:d.myEx||[]};});}
SHEETS.stcopy=function(){
  var L=sources(),h='<h2>'+esc(t("Copy from another plan"))+'</h2><p class="tm-n">'+esc(t("It is copied here to change as you like. The other one stays as it is."))+'</p>',any=false;
  L.forEach(function(s){
    var R=s.programs.map(function(q){return '<button class="srow" data-sttake="'+esc(s.id+"|p|"+q.id)+'"><span class="srow-t"><span class="srow-n">'+esc(planName(q.name))+'</span><span class="srow-s">'+n(q.days.filter(function(y){return y.ex.length;}).length)+' '+esc(t("days"))+'</span></span><span class="ico ico-chev" aria-hidden="true"></span></button>';}).join("");
    var ms=s.meals&&planSummary(packPlan({slots:s.meals}));
    if(ms&&ms.meals)R+='<button class="srow" data-sttake="'+esc(s.id)+'|m|"><span class="srow-t"><span class="srow-n">'+esc(t("Meal plan"))+'</span><span class="srow-s">'+n(ms.meals)+' '+esc(t("meals"))+' · '+n(fmtN(ms.kcal))+' '+esc(t("kcal"))+'</span></span><span class="ico ico-chev" aria-hidden="true"></span></button>';
    if(R){any=true;h+='<h3 class="shsub">'+esc(s.mine?t("Mine"):s.name||t("Someone"))+'</h3><div class="sg-list tm-l">'+R+'</div>';}});
  return h+(any?'':'<p class="tm-n">'+esc(t("Nothing to copy yet. Programs and meals you make for anyone show here."))+'</p>');};
function copyFrom(id,what,pid){
  var s=sources().filter(function(x){return x.id===id;})[0];if(!s)return;
  if(what==="m"){S.mealSlots=JSON.parse(JSON.stringify(s.meals));}
  else{var q=s.programs.filter(function(x){return x.id===pid;})[0];if(!q)return;
    /* Exercises of their maker's own go with it, or it would name some nobody knows. */
    var own=s.myEx.filter(function(m){return q.days.some(function(d){return d.ex.some(function(e){return e.name===m.n;});})&&!(S.myEx||[]).some(function(y){return y.n===m.n;});});
    S.myEx=(S.myEx||[]).concat(JSON.parse(JSON.stringify(own)));
    /* Notes and starting weights are of whoever it was made for. */
    var c=makeProgram(bare(JSON.parse(JSON.stringify(q))));c.from=null;c.name=q.name;addProgram(c,true);}
  syncMine();saveDB();closeSheet();toast(t(what==="m"?"The meal plan is copied.":"The program is copied."));}

var ON=false;
function register(api){
  if(ON)return;ON=true;
  key("stout",function(){leave();return;});
  key("stgo",function(D){
    pushNav();var k=D.stgo;V.assess=false;
    if(k==="train"){V.tab="train";V.train="plan";V.tplan=(S.work.base||{}).told||changesNow().some(function(c){return c.f==="program";})?"program":"programs";}
    else{V.tab="food";V.fplan="plan";V.tgedit=k==="targets";}
    render();window.scrollTo(0,0);return;});
  key("stcopy",function(){openSheet("stcopy");return;});
  key("sttake",function(D){var a=D.sttake.split("|");copyFrom(a[0],a[1],a[2]);return;});
  key("stsend",function(){
    var l=changesNow();if(!l.length)return;
    leave(function(x){if(x){V.team={p:"person",id:x.id,v:"plan",list:l,whole:1,sig:sigOf(l)};V.sheet="tmsend";V.sd={id:x.id};}});return;});
  key("stinv",function(){
    var l=changesNow();
    leave(function(x){if(x){V.sheet="tminvite";V.sd={id:x.id,ch:l,sig:sigOf(l)};if(api)api(V.sd);}});return;});}

export {changesNow, dropSpace, leave, openStudio, register, spaceOf, studioHome, studioTag, working};
