/* Bunyan — profile
   Profile, opened from the person at the top of Training: who this is, what is left to set, twelve
   weeks of training and the ways into what is kept; and Settings, its own page behind the gear
   (V.pset).
   Every row opens a sheet (js/ui/settings.js) and says what is set there now, so the
   page reads as a summary before anything is opened. */
import {cloudOn, me, signedIn} from "../../engine/cloud.js";
import {t, tl, tu} from "../../i18n/dict.js";
import {goalOf} from "../../data/goals.js";
import {lastWeight} from "../../engine/formulas.js";
import {curProfile, isOwner, PROFILES, S, split} from "../../state.js";
import {friends} from "../../engine/share.js";
import {fmtW, wUnit} from "../../units.js";
import {esc, fmtN, today} from "../../util.js";
import {remindSet, setupCard, weeksCard} from "../youpage.js";
import {V} from "../view.js";
import {weekRun} from "../../engine/stats.js";
import {wdName, weekOrder, weekStart} from "../../engine/schedule.js";
import {versionName} from "../../version.js";
import {themeName, themeOf} from "../theme.js";
import {planName} from "../../i18n/exnames.js";
import {glyph, goalArt} from "../glyphs.js";
import {state as smartState} from "../smartcoach.js";
import {avatar, backupState, learnState, memCount} from "../settings.js";
import {art} from "../art.js";
import {backArrow} from "../nav.js";
import {simple} from "../../engine/feat.js";
import {featOn, useOf, usesFood, usesTrain} from "../../engine/feat.js";
import {streaks} from "../../engine/stats.js";

/* One row: its glyph in a tile, its name, what is set there now, and a chevron. */
function smartLabel(){var st=smartState().st,on=S.prefs.smart&&S.prefs.smart.on;
  return st==="ready"?"On, on this phone":st==="paused"?"Paused":st==="loading"||st==="checking"?"Loading…":on?"On":"Off: understands any question, on this phone";}
function prow(attr,gl,name,sub,tone,fig){
  return '<button class="srow" '+attr+'><span class="gtile'+(tone?' '+tone:'')+'">'+glyph(gl)+'</span>'
   +'<span class="srow-t"><span class="srow-n">'+esc(name)+'</span>'
   +(sub?'<span class="srow-s">'+esc(sub)+'</span>':'')+'</span>'
   +(fig?'<span class="srow-f" aria-hidden="true">'+fig+'</span>':'')
   +'<span class="ico ico-chev" aria-hidden="true"></span></button>';}
/* What a row has set, drawn (3.60, owner 22 Dec: the redesign). The training week: the
   seven days from the week's first, the ones the plan trains on filled. Only for a plan
   pinned to weekdays; a rotation has no fixed days to draw. */
function weekStrip(){
  var on={},any=false;(split().days||[]).forEach(function(d){if(d.ex&&d.ex.length)(d.wd||[]).forEach(function(w){on[w]=1;any=true;});});
  if(!any)return "";
  return '<svg class="pf-wk" viewBox="0 0 68 12" width="68" height="12">'+weekOrder().map(function(w,i){
    return '<rect x="'+i*10+'" y="0" width="8" height="12" rx="2"'+(on[w]?' class="on"':'')+'/>';}).join("")+'</svg>';}
/* The day's energy as the plan splits it: protein, carbs and fat, by their calories
   (4/4/9), around a ring. */
function macroRing(g){
  var P=(+g.p||0)*4,C=(+g.c||0)*4,F=(+g.f||0)*9,T=P+C+F;if(!T)return "";
  var R=9,L=2*Math.PI*R,o=0,h='<svg class="pf-ring" viewBox="0 0 24 24" width="24" height="24">';
  [["p",P],["c",C],["f",F]].forEach(function(x){var l=L*x[1]/T;
    h+='<circle class="'+x[0]+'" cx="12" cy="12" r="'+R+'" stroke-dasharray="'+l.toFixed(2)+' '+(L-l).toFixed(2)+'" stroke-dashoffset="'+(-o).toFixed(2)+'"/>';o+=l;});
  return h+'</svg>';}
/* A setting that is on or off, as a switch, on this page's rows. */
function pswitch(attr,gl,name,sub,on){
  return '<button class="srow" '+attr+' role="switch" aria-checked="'+(on?"true":"false")+'"><span class="gtile">'+glyph(gl)+'</span>'
   +'<span class="srow-t"><span class="srow-n">'+esc(name)+'</span>'+(sub?'<span class="srow-s">'+esc(sub)+'</span>':'')+'</span>'
   +'<span class="tgl'+(on?' on':'')+'" aria-hidden="true"><i></i></span></button>';}
function group(title,rows){
  return '<section class="pnl sg"><h2 class="sg-h">'+esc(title)+'</h2><div class="sg-list">'+rows+'</div></section>';}

/* The days with any food logged. */
function foodDays(){return Object.keys(S.days||{}).filter(function(d){var m=(S.days[d]||{}).meals||{};
  return Object.keys(m).some(function(k){return ((m[k]||{}).items||[]).length;});}).length;}
/* The pages of a coach and of the people one helps (js/ui/team.js), loaded when one is opened. */
var TM=null;
function teamLib(then){if(TM){if(then)then(TM);return;}import("../team.js").then(function(m){TM=m;m.register();if(then)then(m);});}
function teamLine(){var l=S.helpers||[],h=l[0];if(!h)return t("Send your progress on WhatsApp, for free");
  return t("Shared with {x}").replace("{x}",l.map(function(x){return x.to;}).join(", "));}
function vProfile(){
  if(V.team){if(TM)return TM.page();return '<div class="fs tm" data-k="tmwait"><div class="dhead">'+backArrow()+'</div></div>';}
  if(V.pset)return vSettings();
  var p=S.profile,pf=curProfile();
  /* The name every profile starts with is a word, not a name: said in the language on
     screen, and the card offers to set a real one. */
  var unnamed=!pf.name||pf.name==="Me",name=unnamed?t("Me"):pf.name,kg=lastWeight()||p.weight;

  var h='<div class="dhead">'+backArrow()+'<h1 class="dhead-t">'+esc(t("Profile"))+'</h1>'
   +(usesTrain()?'<button class="icobtn dhead-a" data-share="1" aria-label="'+esc(t("Share my progress"))+'">'+glyph("share")+'</button>':'')
   +'<button class="icobtn dhead-a" data-pset="1" aria-label="'+esc(t("Settings"))+'">'+glyph("gear")+'</button></div>';

  /* Who: the picture in its orbit (tap it for the photo or the initial), the name, the
     goal and the program, and what of the body has been entered: one door to You, where
     all of it is set (owner, 9 Nov: the card and a You row both opened it). Then three
     plain figures, over contour lines drawn still behind it all. Only what has been
     entered is said: these fields default to null. */
  var you=[];
  if(p.age)you.push(p.age+" "+t("yrs"));
  if(p.height)you.push(p.height+" "+t("cm"));
  var wr=weekRun();
  /* Each subject on its own panel, as Progress's (owner, 26 Dec). */
  h+='<div class="pnls prof"><section class="pnl pid">'+art("topo",{still:true,cls:"pid-bg"})
   +'<div class="pid-hero">'
   +'<button class="pid-av" data-sheet="set_avatar" aria-label="'+esc(t("Profile picture")+": "+t(S.profile.photo?"your photo. Change it":"your initial. Add a photo"))+'">'
   +art("orbit",{cls:"pid-orbit"})
   +'<span class="pmono xl">'+avatar(name)+'</span>'
   +'<span class="pid-cam" aria-hidden="true">'+glyph("camera")+'</span></button>'
   /* The name is its own tap, set or not (owner, 21 Dec: "I thought if I clicked on my name
      again I'll be able to change it"). */
   +(unnamed?'<button class="pid-name" data-renameprofile="1">'+esc(t("Add your name"))+'</button>'
     :'<button class="pid-name named" data-renameprofile="1" aria-label="'+esc(t("Change your name")+": "+name)+'"><span class="pid-n">'+esc(name)+'</span><span class="pid-pen" aria-hidden="true">'+glyph("pen")+'</span></button>')
   +'<button class="pid-top" data-sheet="set_you">'
   +'<span class="pid-t">'
   +'<span class="pid-s pid-g">'+(p.goal?'<span class="pid-gi" aria-hidden="true">'+goalArt(p.goal)+'</span>':'')+esc([t(goalOf(p.goal).label),usesTrain()?planName(split().name):""].filter(Boolean).join(" · "))+'</span>'
   +'<span class="pid-s">'+esc(you.length?you.join(" · "):t("Add your age, height and weight"))+'</span></span>'
   +'<span class="pid-edit">'+esc(t("Your details"))+'<span class="ico ico-chev" aria-hidden="true"></span></span></button></div>'
   /* Weeks kept, as Progress counts them (a day-by-day streak is nearly always 0 on a
      plan that trains three days a week). The two counts run up as the page opens. */
   +'<div class="pid-stats">'
   +(usesTrain()?'<div><b data-count-to="'+S.sessions.length+'">'+fmtN(S.sessions.length)+'</b><span>'+t("Workouts")+'</span></div>'
   +'<div><b data-count-to="'+wr.weeks+'">'+wr.weeks+'</b><span>'+t("Weeks kept")+'</span></div>'
   /* Food only: the days logged, and the days in a row protein was reached (3.92). */
   :'<div><b data-count-to="'+foodDays()+'">'+fmtN(foodDays())+'</b><span>'+t("Days logged")+'</span></div>'
   +'<div><b data-count-to="'+streaks().protein+'">'+streaks().protein+'</b><span>'+t("Protein streak")+'</span></div>')
   +'<div><b>'+(kg?esc(fmtW(kg)):"—")+'</b><span>'+t("Weight")+'</span></div>'
   +'</div></section>';

  /* What is still missing, one thing at a time; then twelve weeks of training; then the
     ways into what is kept (3.75; owner, 22 Dec). Settings have their own page, the gear. */
  var yr=today().slice(0,4),ym=0;S.sessions.forEach(function(s){if(s.date.slice(0,4)===yr)ym+=(+s.activeMs||0)/6e4;});ym=Math.round(ym);
  var tr=usesTrain();
  h+=setupCard()+(tr?weeksCard():'');
  h+='<section class="pnl sg"><div class="sg-list">'
    +(tr?prow('data-phist="1"',"clock",t("Workout history"),fmtN(S.sessions.length)+" "+t(S.sessions.length===1?"workout":"workouts")):'')
    +(featOn("progress")?prow('data-go="progress"',"bars",t("Statistics"),!tr?t("Calories, protein and your weight"):t("This year: {h} h {m} min").replace("{h}",Math.floor(ym/60)).replace("{m}",ym%60)):'')
    +prow('data-sheet="measure"',"person",t("Body measurements"),t("Waist, chest, arms and more"))
    +(tr?prow('data-sheet="gear"',"dumbbell",t("My equipment"),S.gear&&S.gear.length?((S.kit?!S.kit.length:S.gear.join()==="Bodyweight")?t("Body weight only"):(S.kit||S.gear).length+" "+t("selected")):t("Full gym")):'')
    +prow('data-team="mine"',"people",t((S.helpers||[]).length?"My coach":"Share with a coach"),teamLine())
    +prow('data-team="people"',"eye",t("People I help"),(S.people||[]).length?(S.people||[]).map(function(x){return x.name||t("Someone");}).slice(0,4).join(", "):t("Follow someone and adjust their plan"))
    +(tr&&Object.keys(friends()).length?prow('data-coach="1"',"eye",t("Friends I follow"),Object.keys(friends()).length+" "+t("shared with you")):"")
    /* On this page, not deep in Settings (owner, 26 Dec, who marked the place). */
    +(tr?prow('data-sheet="set_remind"',"bell",t("Workout reminders"),remindSet()||t("Not set yet")):'')
    +'</div></section></div>';
  return h;}

/* ---- Settings ------------------------------------------------------------------------
   One row for one thing, each named by what it changes, with what it is set to now under it
   (3.75; owner, 22 Dec, from the other app: units, theme, language and the first day of the
   week were all inside "App"). */
function vSettings(){
  var tr=usesTrain(),fo=usesFood(),p=S.profile,g=S.goals,pref=S.prefs,plain=simple(),bk=backupState(),pf=curProfile();
  var h='<div class="dhead">'+backArrow()+'<h1 class="dhead-t">'+esc(t("Settings"))+'</h1></div><div class="pnls prof">';
  h+=group(t("Account"),
     prow('data-sheet="set_you"',"person",t("Your details"),t("Age, height, weight, activity and goal"))
    +prow('data-sheet="set_avatar"',"camera",t("Profile picture"),t(p.photo?"Your photo":"Your initial"))
    +prow('data-sheet="set_profiles"',"people",t("Profiles on this phone"),(pf.name&&pf.name!=="Me"?pf.name+" · ":"")+PROFILES.length+" "+(PROFILES.length===1?t("profile"):t("profiles")))
    /* The account, once there is a server for it (js/ui/cloudsheets.js). */
    +(cloudOn()?prow('data-sheet="account"',"lock",t("Account"),signedIn()?(me()||{}).name||"":t("Sign in to compare commitment")):""));
  h+=group(t("Preferences"),
     /* Training, food, or both (3.92): the first of them, since it decides what the rest show. */
     prow('data-sheet="set_use"',"sliders",t("What I use Bunyan for"),t({both:"Training and food",train:"Training only",food:"Food only"}[useOf()]))
    +prow('data-sheet="set_units"',"scale",t("Units"),t(wUnit()==="lb"?"Pounds (lb)":"Kilograms (kg)"))
    +prow('data-sheet="set_app"',"drop",t("Theme"),t(themeName(themeOf()))+" · "+(S.theme==="light"?t("Light"):t("Dark")),"",'<span class="pf-sw"><i></i></span>')
    +prow('data-sheet="set_lang"',"letter",t("Language"),pref.lang==="ar"?"العربية":"English")
    +prow('data-sheet="set_week"',"clipboard",t("First day of the week"),wdName(weekStart(),true),"",weekStrip())
    +(tr?prow('data-sheet="set_training"',"dumbbell",t("Workout settings"),t("Rest timer, warm-up, effort, equipment")):'')
    +(!fo?'':prow('data-sheet="set_food"',"bowl",t("Nutrition"),fmtN(g.kcal)+tu(" kcal")+" · "+g.p+tu("g")+" "+t("Protein").toLowerCase()+" · "
      +t((pref.meals||4)===1?"1 meal":"{n} meals").replace("{n}",pref.meals||4),"",macroRing(g))));
  /* Simple mode (js/engine/feat.js), and what it can leave on; the coach's own rows. */
  h+=group(t("Coach"),
     pswitch('data-toggle="simple"',"clipboard",t("Simple mode"),
       t(plain?"Logging only. Turn any part back on below or in Workout settings":"Turn off Coach, Progress and every suggestion: a plain log"),plain)
    +(plain?pswitch('data-sfeat="coach"',"spark",t("Coach"),t("Its tab, the chat button and Ask Coach"),featOn("coach"))
      +pswitch('data-sfeat="progress"',"bars",t("Progress"),t("Its tab: your charts, records and trends"),featOn("progress")):'')
    /* The on-device model (js/ui/smartcoach.js): off until asked for. */
    +(!featOn("coach")?'':prow('data-sheet="set_smart"',"spark",t("Smart coach"),t(smartLabel()))
      /* What the coach keeps about the person, each line removable (settings.js memSheet). */
      +prow('data-sheet="coachmem"',"clipboard",t("What the coach remembers"),(function(n){return n?t(n===1?"1 thing":"{n} things").replace("{n}",n):t("Nothing yet");})(memCount()))
      +prow('data-sheet="set_learned"',"target",t("What I have learned about you"),learnState())
      +prow('data-sheet="set_chat"',"clock",t("Chat history"),t("The last 30 days, to read"))));
  /* The backup says how old the last one is, in the caution colour when there has never
     been one or it is over a month old. */
  h+=group(t("Your data"),
     prow('data-sheet="set_data"',"archive",t("Backup and reset"),bk.s,bk.k==="warn"?"warn":"")
    +(tr?prow('data-share="1"',"share",t("Share my progress"),t("Makes a code you can send on WhatsApp")):'')
    +prow('data-sheet="recvplan"',"download",t("Add a shared plan"),t("A program or meal plan another Bunyan user sent you")));
  h+=group(t("Help"),
     prow('data-tourreset="1"',"question",t("Show the guide again"),t("The tips that point out what each button does"))
    +prow('data-sheet="about"',"info",t("About and privacy"),t(signedIn()?"Your log stays on this phone":"Everything stays on this phone")));
  /* Which release this phone runs: what to read out when something looks wrong. */
  h+='<p class="pver">'+esc(t("Bunyan · version {n}")).replace("{n}",'<span class="num">'+versionName()+'</span>')+'</p></div>';
  return h;}

export {teamLib, vProfile};
