/* Bunyan — profile and data
   Profile: settings, profiles on this phone, sharing and friends, backup, restore and
   reset. */
import {boot as smartBoot, sleep as smartSleep} from "../smartcoach.js";
import {teamLib} from "../views/profile.js";
import {noteSetup} from "../../engine/solve.js";
import {BACKUP_SNOOZE} from "../../engine/formulas.js";
import {AVOID_OPTS, styleToggle} from "../../engine/mealplan.js";
import {weekStart} from "../../engine/schedule.js";
import {friends, saveFriends} from "../../engine/share.js";
import {slotsOf, decodePlan, encodePlan, packPlan} from "../../engine/planshare.js";
import {addMine, EXDB, exIdOf, LIB} from "../../data/exercises.js";
import {EXTRA_MAX, goalsOf} from "../../data/goals.js";
import {t} from "../../i18n/dict.js";
import {applyLang, planName} from "../../i18n/exnames.js";
import {addProgram, adoptRestored, CUR, curProfile, isOwner, makeProgram, migrate, normalize, programById, S, saveDB, setS, switchProfile, followPhone, phoneMode} from "../../state.js";
import {checkBackup} from "../../schema.js";
import {toDisp, toKg, wUnit} from "../../units.js";
import {fmtN, num, today, uid} from "../../util.js";
import {closeSheet, ACT, askConfirm, askText, openSheet, val} from "../actions.js";
import {pushNav, resetNav} from "../nav.js";
import {remindDays, remindFile} from "../youpage.js";
import {applySky, forgetLocation, locate} from "../sky.js";
import {render} from "../render.js";
import {changeLook, themeOf} from "../theme.js";
import {tourReset} from "../tour.js";
import {clearCrashNotes} from "../crashnote.js";
import {clearCrop, cropTo} from "../avcrop.js";
import {alarmStart, keepAwake, toast, V} from "../view.js";
import {keepRemind, shareText, fixLogsNow, readPlan, retargetNow, setDbLoad} from "./common.js";
import {has, key} from "./registry.js";

/* The text of a backup, read and checked (js/schema.js checkBackup): {o, check}, or
   null when it is not JSON at all. A backup is ours if it carries at least one thing
   only Bunyan writes; old ones (with `splits`) still qualify, and migrate() carries
   them forward. One from a newer version of the app, or damaged, is refused. */
function parseBackup(txt){
  var o;try{o=JSON.parse(String(txt||"").trim());}catch(e){return null;}
  return {o:o,check:checkBackup(o)};
}
/* A backup as a file: the share sheet where it can take files (iPhone: Save to
   Files, AirDrop, Mail), a download elsewhere. Copying tens of kilobytes of text out
   of a textarea on a phone was the only way before. */
function downloadBackup(){
  var name="bunyan-backup-"+today()+".json";
  var blob=new Blob([JSON.stringify(S)],{type:"application/json"});
  var done=function(){S.lastBackup=Date.now();S.backupSnooze=0;saveDB();render();toast(t("Backup saved."));};
  try{
    var file=new File([blob],name,{type:"application/json"});
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      navigator.share({files:[file],title:"Bunyan backup"}).then(done).catch(function(){});return;}
  }catch(e){}
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1000);
  done();
}

/* What this module answers. app.js calls register() once, at boot, in the order
   the branches are tried in (see registry.js). */
/* To the clipboard; where it is refused, the field holding it is opened and selected. */
function copyText(tx,fieldId){
  var ok=function(){toast(t("Copied. Paste it in a message."));};
  var byHand=function(){var f=document.getElementById(fieldId);if(!f){toast(t("Sharing is not available here."));return;}
    var dt=f.closest("details");if(dt)dt.open=true;f.select();
    try{if(document.execCommand("copy")){ok();return;}}catch(e){}
    toast(t("Select the text and copy it."));};
  var wrote=null;try{wrote=navigator.clipboard&&navigator.clipboard.writeText(tx);}catch(e){}
  if(wrote&&wrote.then)wrote.then(ok,byHand);else byHand();}
function register(){
  /* Back to the initial: the photo is let go. */
  /* The page guides from the start: Training first, where the app opens. */
  key("tourreset",function(){V.sheet=null;V.sd=null;tourReset();resetNav();V.tab="train";V.train="days";render();window.scrollTo(0,0);return;});
  /* The photo placed in its circle: kept as the square the circle shows (256 px, as
     photos.js avatarFrom made it), or let go. */
  key("avsave",function(){var url=cropTo(256);clearCrop();
    if(!url){render();toast(t("That photo could not be used. Try another."));return;}
    S.profile.photo=url;saveDB();render();toast(t("Profile picture saved."));return;});
  key("avcancel",function(){clearCrop();render();return;});
  key("avinit",function(){if(!S.profile.photo)return;delete S.profile.photo;saveDB();render();toast(t("Your initial is back."));return;});
  ACT.restore=function(_,o){
    V.assess=false;V.asd=null;
    setS(normalize(JSON.parse(JSON.stringify(o))));
    migrate();saveDB();V.tab="train";V.train="days";
    retargetNow();
    adoptRestored(function(){fixLogsNow();render();toast(t("Restored."));});
  };
  /* The two settings sheets save independently now that they are separate screens. */
  /* You: sex, activity and goal are picked on the sheet and kept with it (V.sd) until
     Save, with the three numbers typed beside them. */
  key("ypick",function(D){
    var pk=String(D.ypick).split("|");if(pk.length!==2)return;
    V.sd=V.sd||{};V.sd[pk[0]]=pk[1];
    /* The main goal is not also one of the others. */
    if(pk[0]==="p_goal"&&V.sd.p_g2)V.sd.p_g2=V.sd.p_g2.filter(function(k){return k!==pk[1];});
    render();return;});
  /* The goals trained for besides the main one (js/data/goals.js): up to two, until Save. */
  key("ypick2",function(D){
    V.sd=V.sd||{};var l=V.sd.p_g2||(V.sd.p_g2=goalsOf(S.profile).slice(1)),i=l.indexOf(D.ypick2);
    if(i>=0)l.splice(i,1);else if(l.length>=EXTRA_MAX){toast(t("Up to two more goals. Take one off first."));return;}else l.push(D.ypick2);
    render();return;});
  key("saveyou",function(){
    noteSetup();
    var py=S.profile,d=V.sd||{};
    py.age=num(val("p_age"),py.age);
    py.height=num(val("p_height"),py.height);
    py.sex=d.p_sex||py.sex;
    py.weight=toKg(num(val("p_weight"),toDisp(py.weight)));
    py.activity=num(d.p_act,py.activity);
    py.goal=d.p_goal||py.goal;
    if(d.p_g2)py.goals2=goalsOf({goal:py.goal,goals2:d.p_g2}).slice(1);
    saveDB();render();toast(t("Saved."));return;});
  /* Test Sound plays the actual rest alarm, not a stand-in. A test that plays a
     different sound from the real one tests nothing the user cares about. */
  key("testsound",function(){
    if(!S.prefs.sound){toast(t("Turn Sounds on first."));return;}
    alarmStart();
    setTimeout(function(){toast(t("If that was silent, the side switch on your phone is set to silent."));},500);
    return;});
  /* Saturday, Sunday or Monday: the three a week is commonly started on. The App sheet
     names the day; anything else steps to the next of the three. */
  key("wkstart",function(D){var wo=[6,7,1],d=+D.wkstart;
    S.prefs.wkstart=wo.indexOf(d)>=0?d:wo[(wo.indexOf(weekStart())+1)%wo.length];saveDB();render();return;});
  /* The settings sheets' choices, each set to what was tapped rather than stepped on. */
  key("setprog",function(D){if(/^(conservative|standard|aggressive)$/.test(D.setprog)){S.profile.prog=D.setprog;saveDB();render();}return;});
  key("setrpe",function(D){if(/^(every|last|off)$/.test(D.setrpe)){S.prefs.rpe=D.setrpe;saveDB();render();}return;});
  key("setwarn",function(D){var w=+D.setwarn;if([5,10,15].indexOf(w)>=0){S.prefs.warn=w;saveDB();render();}return;});
  key("setdb",function(D){if(/^(hand|total)$/.test(D.setdb))setDbLoad(D.setdb);return;});
  key("setunit",function(D){if(/^(kg|lb)$/.test(D.setunit)){S.prefs.unit=D.setunit;saveDB();render();}return;});
  /* Height in cm or in inches (the assessment's About you). */
  key("sethunit",function(D){if(/^(cm|in)$/.test(D.sethunit)){S.prefs.hunit=D.sethunit;saveDB();render();}return;});
  key("setwkview",function(D){S.prefs.wkview=D.setwkview==="list"?"list":"focus";saveDB();render();return;});
  /* Profile → its Settings page, and the figures on it (js/ui/youpage.js). */
  key("pset",function(){pushNav();V.pset=true;render();window.scrollTo(0,0);return;});
  key("ypk",function(D){V.ypk=D.ypk;render();return;});
  key("ypw",function(D){V.ypw=+D.ypw;render();return;});
  /* Reminders, kept by weekday, and handed to the phone's calendar as a file. */
  key("remon",function(D){keepRemind(+D.remon,function(x){x.on=!x.on;});render();return;});
  key("remgo",function(){
    remindDays().forEach(function(x){keepRemind(x.wd,function(){});});
    var txt=remindFile(S.profile.mins),f=null;
    try{f=new File([txt],"bunyan-workouts.ics",{type:"text/calendar"});}catch(e){f=null;}
    if(f&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(function(){});return;}
    var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"text/calendar"}));a.download="bunyan-workouts.ics";document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1500);toast(t("Open the file to add it to your calendar."));return;});
  /* Settings › About: the restart notes, read and cleared so a new one stands out. */
  key("crashclear",function(){clearCrashNotes();render();return;});
  key("setlang",function(D){if(!/^(en|ar)$/.test(D.setlang)||D.setlang===S.prefs.lang)return;
    S.prefs.lang=D.setlang;saveDB();applyLang();render();
    toast(S.prefs.lang==="ar"?"\u0627\u062a\u063a\u064a\u0631\u062a \u0644\u0644\u0639\u0631\u0628\u064a\u0629":"Switched to English");return;});
  /* Nutrition settings (settings.js foodSheet): meals a day, food style, diet; what is
     left out of the meal plan. Used the next time the meal plan is built. */
  key("nset",function(D){var k=String(D.nset).split("|");if(k.length!==2)return;
    if(k[0]==="meals"&&/^[3-6]$/.test(k[1]))S.prefs.meals=+k[1];
    else if(k[0]==="style"&&/^(egy|lev|gulf|med|intl|mixed)$/.test(k[1]))S.prefs.fstyle=styleToggle(S.prefs.fstyle||"egy",k[1]);
    else if(k[0]==="diet"&&/^(any|veg|pesc|vegan)$/.test(k[1]))S.prefs.diet=k[1];
    else if(k[0]==="mweek"&&/^(vary|mix|same)$/.test(k[1]))S.prefs.mweek=k[1];
    else return;
    saveDB();render();return;});
  /* Every kind the list shows (3.88: only the first five were taken, the rest did nothing). */
  key("navoid",function(D){if(!/^[xk]:/.test(D.navoid)&&!AVOID_OPTS.some(function(g){return g[1].some(function(x){return x[0]===D.navoid;});}))return;
    var l=S.prefs.avoid=(S.prefs.avoid||[]).slice(),i=l.indexOf(D.navoid);
    if(i>=0)l.splice(i,1);else l.push(D.navoid);saveDB();render();return;});
  /* A feature turned on or off for Simple mode only (js/engine/feat.js). */
  key("sfeat",function(D){if(!/^(warm|cool|blocks|suggest|ready)$/.test(D.sfeat))return;
    var o=Object.assign({},S.prefs.simpleOn||{});o[D.sfeat]=!o[D.sfeat];S.prefs.simpleOn=o;
    if(D.sfeat==="blocks"&&!o.blocks)delete S.block;
    saveDB();render();return;});
  key("toggle",function(D){S.prefs[D.toggle]=D.toggle==="maps"?S.prefs.maps===false:!S.prefs[D.toggle];
    if(D.toggle==="anim")document.body.classList.toggle("noanim",S.prefs.anim===false);
    if(D.toggle==="awake")keepAwake(S.prefs.awake&&!!S.active);
    /* Turned off, the block is forgotten: turned on again, the next workout starts a
       fresh one rather than landing mid-block on old dates. */
    if(D.toggle==="noblocks"&&S.prefs.noblocks)delete S.block;
    if(D.toggle==="nosky")applySky(true);
    /* The smart coach's model sleeps in Simple mode and comes back after it, its download kept. */
    if(D.toggle==="simple"){if(S.prefs.simple)smartSleep();else smartBoot();}
    saveDB();render();return;});
  /* Settings → App → Background: the sky from the phone's location, or back to the time zone. */
  key("skyloc",function(D){
    if(D.skyloc==="0"){forgetLocation();saveDB();render();return;}
    locate(function(ok,why){
      if(ok){saveDB();render();toast(t("The sky now follows your location"));}
      else toast(why==="denied"?t("Location is off for Bunyan. The time zone is used instead."):t("Could not find your location. The time zone is used instead."));});
    return;});
  key("warnmode",function(){var w4=[5,10,15];S.prefs.warn=w4[(w4.indexOf(S.prefs.warn)+1)%3];saveDB();render();return;});
  key("langmode",function(){S.prefs.lang=S.prefs.lang==="ar"?"en":"ar";saveDB();applyLang();render();
    toast(S.prefs.lang==="ar"?"\u0627\u062a\u063a\u064a\u0631\u062a \u0644\u0644\u0639\u0631\u0628\u064a\u0629":"Switched to English");return;});
  key("unitmode",function(){S.prefs.unit=S.prefs.unit==="kg"?"lb":"kg";saveDB();render();return;});
  key("viewmode",function(){S.prefs.view=S.prefs.view==="set"?"all":"set";saveDB();render();return;});
  key("rpemode",function(){
    var rm=["every","last","off"];
    S.prefs.rpe=rm[(rm.indexOf(S.prefs.rpe)+1)%3];saveDB();render();return;});
  key("theme",function(){changeLook(function(){S.theme=S.theme==="dark"?"light":"dark";S.prefs.autoLook=false;saveDB();render();});return;});
  /* Settings → Theme and Mode. The whole screen cross-fades into the new look. */
  key("settheme",function(D){if(D.settheme===themeOf())return;
    changeLook(function(){S.prefs.palette=D.settheme;saveDB();render();});return;});
  /* Settings → App icon: the theme's own ("auto") or one kept whatever the theme. */
  key("seticon",function(D){var v=/^(blue|mono)$/.test(D.seticon)?D.seticon:"auto";
    if(v===(S.prefs.icon||"auto"))return;
    S.prefs.icon=v;saveDB();render();return;});
  key("textsize",function(D){S.prefs.text=+D.textsize||0;saveDB();render();return;});
  /* Light, Dark, or System: light by day and dark by night, as the phone is (owner, 30 Dec: "why doesn't the app follow my phone mode"). */
  key("lookmode",function(D){var m=D.lookmode,sys=m==="system";
    if(sys?S.prefs.autoLook:!S.prefs.autoLook&&m===S.theme)return;
    var was=S.theme,go=function(){S.prefs.autoLook=sys;if(sys)followPhone();else S.theme=m;saveDB();render();};
    /* The screen fades over only when it changes. */
    if((sys?phoneMode():m)===was)go();else changeLook(go);return;});
  key("progmode",function(){
    var order=["conservative","standard","aggressive"];
    S.profile.prog=order[(order.indexOf(S.profile.prog)+1)%3];saveDB();render();return;});
  key("switch",function(D){if(D.switch!==CUR){switchProfile(D.switch,function(){fixLogsNow();render();});render();}return;});
  key("addprofile",function(){
    askText({title:t("Add a profile"),
      body:t("A separate log, weight and plan. Nothing crosses over."),
      cta:t("Create"),act:"newprofile"});return;});
  key("renameprofile",function(){
    askText({title:t("Rename this profile"),value:curProfile().name,
      act:"renameprofile"});return;});
  key("delprofile",function(){
    if(isOwner()){toast(t("The admin profile cannot be deleted."));return;}
    askConfirm({title:t("Delete")+" "+curProfile().name+"?",icon:"trash",
      body:t("Every workout, meal and measurement on this profile goes with it. This cannot be undone."),
      cta:t("Delete the profile"),act:"delprofile"});return;});
  key("share",function(){openSheet("share");return;});
  /* The complete screen's second button. The OS share sheet where there is one, the
     clipboard where there is not — both free, neither a dependency. The existing
     "share" sheet is a progress snapshot for friends, which is a different thing from
     this one workout, so it is not what this opens. */
  has("sharews",function(){
    var ws=V.fin;if(!ws)return;
    var line=ws.dayName+" · "+(ws.mins?ws.mins+" "+t("min")+" · ":"")
      +fmtN(toDisp(ws.vol))+" "+wUnit()+" "+t("lifted")+" · "
      +ws.sets+" "+t("sets")
      +(ws.prs.length?" · "+ws.prs.length+" "+t(ws.prs.length>1?"new records":"new record"):"")
      +" — BUNYAN";
    shareText(line);return;});
  /* The code is copied straight from the field, folded away or not. Where the
     clipboard is refused, the field is opened and selected for a copy by hand. */
  key("copysn",function(){var t2=document.getElementById("sn");if(!t2)return;
    var byHand=function(){var dt=t2.closest("details");if(dt)dt.open=true;t2.select();
      try{if(document.execCommand("copy")){toast(t("Copied. Send it on WhatsApp."));return;}}catch(e){}
      toast(t("Select the text and copy it."));};
    var wrote=null;try{wrote=navigator.clipboard&&navigator.clipboard.writeText(t2.value);}catch(e){}
    if(wrote&&wrote.then)wrote.then(function(){toast(t("Copied. Send it on WhatsApp."));},byHand);else byHand();
    return;});
  /* ---- a plan to another Bunyan user (js/engine/planshare.js) ---- */
  /* What goes: a program (p:<id>) or the meal plan. The code is made first, then the
     sheet opens with it, so Share… is its own tap, as the OS share sheet asks. */
  key("shareplan",function(D){
    var w=String(D.shareplan),pk;
    if(w.indexOf("p:")===0){var sp=programById(w.slice(2));if(!sp)return;pk=packPlan({program:sp,own:S.myEx||[],from:curProfile().name});}
    else pk=packPlan({slots:S.mealSlots||[],from:curProfile().name});
    encodePlan(pk).then(function(code){
      var what=pk.program?planName(pk.program.name):t("a meal plan");
      var link=location.origin+location.pathname+"#plan="+code;
      var text=t("{name} shared a Bunyan plan with you: {what}.").replace("{name}",pk.from||t("Someone")).replace("{what}",what)+"\n"
        +t("In Bunyan: Profile, Settings, then Add a shared plan, and paste this whole message.")+"\n\n"+link;
      openSheet("sendplan",{code:code,plan:pk,text:text});});
    return;});
  key("sendplan",function(){var d=V.sd;if(!d||!d.text)return;
    if(navigator.share){navigator.share({title:"Bunyan",text:d.text}).catch(function(){});return;}
    copyText(d.text,"planc");return;});
  key("copyplan",function(){var d=V.sd;if(d&&d.text)copyText(d.text,"planc");return;});
  key("rplanpaste",function(){var f=document.getElementById("rplan");
    try{navigator.clipboard.readText().then(function(x){if(f){f.value=x;}readPlan(x);},function(){toast(t("Paste it into the box, then Read it."));});}
    catch(e){toast(t("Paste it into the box, then Read it."));}
    return;});
  key("rplanread",function(){readPlan(val("rplan"));return;});
  key("rplanadd",function(D){var d=V.sd,g=d&&d.got;if(!g||!g.program||(d.done&&d.done.program))return;
    var use=D.rplanadd==="use",before={progs:(S.programs||[]).slice(),act:S.activeProgram,myEx:(S.myEx||[]).slice(),lib:LIB.length};
    /* The sender's own exercises the program uses join this library as own ones. */
    (g.ex||[]).forEach(function(m){if(EXDB&&EXDB[m.n])return;
      if(!LIB.some(function(l){return l[0].toLowerCase()===m.n.toLowerCase();})){var r=Object.assign({id:"u_"+uid()},m);(S.myEx=S.myEx||[]).push(r);addMine(r);}});
    var src=JSON.parse(JSON.stringify(g.program));src.id="shared";src.from=null;
    src.days.forEach(function(d2){d2.id="x";d2.ex.forEach(function(e){e.id="x";});});
    var p=makeProgram(src);p.days.forEach(function(d2){d2.ex.forEach(function(e){var id=exIdOf(e.name);if(id)e.exId=id;});});
    addProgram(p,use);
    d.done=Object.assign({},d.done,{program:1});saveDB();render();
    toast(t(use?"{name} is your training now.":"{name} is in your programs.").replace("{name}",planName(p.name)),function(){
      S.programs=before.progs;S.activeProgram=before.act;S.myEx=before.myEx;LIB.length=before.lib;saveDB();render();});
    return;});
  key("rplanmeals",function(){var d=V.sd,g=d&&d.got;if(!g||!g.meals||(d.done&&d.done.meals))return;
    var before=S.mealSlots?JSON.parse(JSON.stringify(S.mealSlots)):null;
    S.mealSlots=slotsOf(g.meals);
    d.done=Object.assign({},d.done,{meals:1});saveDB();render();
    toast(t("Your meal plan is this one now."),function(){if(before)S.mealSlots=before;else delete S.mealSlots;saveDB();render();});
    return;});
  /* A coach, and the people one helps: their pages come when asked for (js/ui/team.js). */
  /* Trainer or not (js/engine/role.js). From the welcome, the trainees come first: a plan of one's own can wait. */
  key("betrainer",function(D){
    S.prefs.trainer=D.betrainer==="0"?0:1;S.prefs.welcomed=S.prefs.welcomed||"trainer";saveDB();if(V.sheet)closeSheet();
    if(D.betrainer==="0"){render();return;}
    /* From Profile: a page opened from it, with the way back. */
    if(S.onboarded&&V.tab==="profile"&&!V.assess)pushNav();
    V.assess=false;V.asd=null;V.pset=false;V.tab="profile";V.team={p:"people"};render();window.scrollTo(0,0);teamLib(function(){render();});return;});
  key("team",function(D){if(V.sheet)closeSheet();pushNav();
    /* Read now: the bell lets it go. */
    var g=0;(D.team==="people"?S.people||[]:S.helpers||[]).forEach(function(x){if(x.gone===1){x.gone=2;g=1;}});if(g)saveDB();
    V.pset=false;V.tab="profile";var go=String(D.team).split(":");
    V.team=go[0]==="chat"?{p:"chat",id:go[1]}:go[0]==="asm"?{p:"person",id:go[1],v:"asm"}:go[0]==="mine"?{p:"mine",id:go[1]}:{p:"people"};render();window.scrollTo(0,0);
    teamLib(function(){if(V.team)render();});return;});
  key("coach",function(){openSheet("coach");return;});
  key("addfriend",function(){
    try{var sn=JSON.parse(val("fp"));
      if(!sn||!sn.sessions||!sn.name)throw 1;
      var F=friends();F[sn.name]=sn;saveFriends(F);render();toast(sn.name+" added.");}
    catch(e){toast(t("That code did not read properly. Ask them to copy all of it."));}
    return;});
  key("unfollow",function(D){
    var F2=friends();delete F2[D.unfollow];saveFriends(F2);render();return;});
  key("export",function(){openSheet("backup");return;});
  key("snoozebackup",function(){S.backupSnooze=Date.now()+BACKUP_SNOOZE;saveDB();render();return;});
  /* Only a copy that actually succeeded counts as a backup. */
  key("copybk",function(){var ta=document.getElementById("bk");ta.select();
    try{document.execCommand("copy");
      S.lastBackup=Date.now();S.backupSnooze=0;saveDB();
      toast(t("Copied. Your backup is up to date."));render();}
    catch(e){toast(t("Select the text and copy it."));}return;});
  key("import",function(){openSheet("restore");return;});
  /* Restore: read, check it is one of ours, say what is in it, and only then replace.
     It used to insist on a `splits` key that migrate() deletes on every start, so no
     backup this version wrote could ever be restored. */
  key("dorestore",function(){
    var parsed=parseBackup(val("rs")),ck=parsed&&parsed.check;
    if(!ck||!ck.ok){
      toast(t(ck&&ck.why==="newer"?"This backup is from a newer version of Bunyan. Update the app, then restore it."
        :ck&&ck.why==="damaged"?"This backup is damaged and can't be restored."
        :"That does not look like a Bunyan backup."));return;}
    askConfirm({title:t("Replace everything with this backup?"),icon:"leave",danger:true,
      body:ck.sessions+" "+t("workouts")+", "+ck.days+" "+t("food days")+". "
        +(ck.dropped?ck.dropped+" "+t(ck.dropped===1?"damaged workout is left out.":"damaged workouts are left out.")+" ":"")
        +t("Everything currently on this profile is replaced."),
      cta:t("Restore"),act:"restore",data:parsed.o,hard:true});return;});
  has("bkfile",function(){downloadBackup();return;});
  /* The one place a typed confirmation is warranted: nothing here is recoverable
     without a backup, and the button sits in a list of harmless ones. */
  key("wipe",function(){
    askText({title:t("Delete everything?"),
      body:t("Every workout, meal, measurement and setting on this profile. There is no undo. Export a backup first if you are not certain."),
      label:t("Type DELETE to confirm"),ph:"DELETE",cta:t("Delete everything"),act:"wipe"});return;});}

export {register};
