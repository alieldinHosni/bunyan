/* Bunyan — settings
   The sheets the Profile tab opens: You, Training, App, Profiles on this phone, Backup
   and reset, the backup itself, sharing, and About. sheets.js frames them (the kicker,
   the ✕, the drag to close); this writes what is inside.

   One grammar for all of them, as a phone's own settings have: groups of rows on a
   card, each group with a small heading and, where it needs one, a footnote under it.
   A row is one of four things and looks it:
     - an on/off setting is a switch, and the whole row flips it;
     - a choice among two or three is a segmented control, every option in sight,
       rather than a value that changes on each tap (Standard → Aggressive → …);
     - a longer choice (activity, goal) is a list with a tick;
     - a row that opens somewhere else has a chevron.
   Nothing here is a native drop-down, and no raw backup text is on screen unless
   asked for. */
import {isTrainer} from "../engine/role.js";
import {leftName} from "../engine/nutrition.js";
import {signedIn} from "../engine/cloud.js";
import {crashNotes} from "./crashnote.js";
import {cropHtml, cropping} from "./avcrop.js";
import {featOn, useOf, usesFood, usesTrain} from "../engine/feat.js";
import {AVOID_OPTS} from "../engine/mealplan.js";
import {hb} from "./haptic.js";
import {t, tl, tu} from "../i18n/dict.js";
import {exName, planName} from "../i18n/exnames.js";
import {EXTRA_OK, GOAL_ICO, GOAL_ORDER, GOALS, goalsOf} from "../data/goals.js";
import {backupAgeDays, lastWeight} from "../engine/formulas.js";
import {autoOn} from "../engine/backup.js";
import {autoRows, codeSheet} from "./autobackup.js";
import {wdName, weekStart} from "../engine/schedule.js";
import {buildSnapshot, snapStats} from "../engine/share.js";
import {planSummary} from "../engine/planshare.js";
import {CUR, PROFILES, S} from "../state.js";
import {fmtW, toDisp, wUnit} from "../units.js";
import {esc, fmtN, num, shortd, today} from "../util.js";
import {versionName} from "../version.js";
import {canBuzz, seg, V} from "./view.js";
import {iconOf, modeOf, themeOf, THEMES, recolours, textSize} from "./theme.js";
import {glyph, active, goalArt} from "./glyphs.js";
import {remindSheet} from "./youpage.js";
import {mealStyle} from "../engine/meals.js";
import {afTile} from "./views/addfood.js";
import {chat, wanted} from "./chatload.js";
import {sheet as smartSheet, state as smartState} from "./smartcoach.js";
import {listFacts} from "../coach/context.js";
import {allLearned} from "../engine/learn.js";

/* ---- the grammar ------------------------------------------------------------------ */
/* Owner, 21 Dec: settings should read like an app, not a form. A long footnote folds under
   "About this", a tap away; a short one stays. A row's long explanation is kept for a
   screen reader only; a short one (a few words) stays under its name. */
var LONG=48;
function plainLen(h){return String(h).replace(/<[^>]*>/g,"").replace(/&[#\w]+;/g,"x").length;}
function group(title,rows,foot){
  var f=foot?(plainLen(foot)>90?'<details class="sg-more"><summary>'+esc(t("About this"))+'</summary><p class="sg-f">'+foot+'</p></details>':'<p class="sg-f">'+foot+'</p>'):'';
  return '<section class="sg">'+(title?'<h3 class="sg-h">'+esc(title)+'</h3>':'')
   +'<div class="sg-list">'+rows+'</div>'+f+'</section>';}
function words(name,sub){
  return '<span class="srow-t"><span class="srow-n">'+esc(name)+'</span>'+(sub?'<span class="srow-s'+(String(sub).length>LONG?' sr':'')+'">'+esc(sub)+'</span>':'')+'</span>';}
/* A switch: the row is the control, so the whole width answers a thumb. */
function sw(attr,name,sub,on){
  /* A real switch underneath when haptics are on (js/ui/haptic.js): it ticks as it flips. */
  return hb('<button class="srow" '+attr+' role="switch" aria-checked="'+(on?"true":"false")+'">'+words(name,sub)
   +'<span class="tgl'+(on?' on':'')+'" aria-hidden="true"><i></i></span></button>');}
/* A choice among a few, all of them in sight. */
function pick(name,sub,o){
  o.soft=true;
  return '<div class="srow srow-pick">'+words(name,sub)+seg(o)+'</div>';}
/* Every choice in settings is the soft segment: the chosen one tinted and edged in
   the accent rather than filled with it, so a sheet of choices is not a sheet of red;
   the filled accent stays for the button a sheet leads to. */
/* A footnote's figures kept whole in Arabic ("و2 كجم" read "2و"): each number isolated. */
function figs(x){return esc(x).replace(/&#?\w+;|\d+(?:[.,]\d+)?/g,function(m){return m.charAt(0)==="&"?m:'<bdi class="num">'+m+'</bdi>';});}
/* Somewhere else: a chevron, and what is there now. */
function nav(attr,name,sub,val,gl){
  return '<button class="srow" '+attr+'>'+(gl?'<span class="gtile">'+glyph(gl)+'</span>':'')+words(name,sub)
   +(val!=null&&val!==''?'<span class="srow-v">'+esc(val)+'</span>':'')
   +'<span class="ico ico-chev" aria-hidden="true"></span></button>';}
/* A longer choice: one row per option, the chosen one ticked. */
/* o: [value, name, meaning, picture]. The meaning is for a screen reader only (owner, 19
   Dec: sentences under each choice read as an AI app's); the picture leads the row. */
function choose(field,cur,opts){
  return '<div class="sg-list" role="radiogroup">'+opts.map(function(o){
    var on=String(o[0])===String(cur);
    return '<button class="srow srow-opt'+(on?' on':'')+'" role="radio" aria-checked="'+on+'" data-ypick="'+esc(field+"|"+o[0])+'"'+(o[2]?' aria-description="'+esc(o[2])+'"':'')+'>'
     +(o[3]?'<span class="as-ico" aria-hidden="true">'+o[3]+'</span>':'')+words(o[1])+'<span class="srow-tick" aria-hidden="true"></span></button>';}).join("")+'</div>';}

/* ---- You -------------------------------------------------------------------------- */
/* Sex, activity and goal are picked here and kept with the sheet (V.sd) until Save, as
   the three numbers are; nothing changes until then. */
var ACTIVITY=[[1.2,"Desk, no training"],[1.375,"Light, 1-3 days"],[1.4,"Desk plus 3 lifts"],
  [1.55,"Moderate, 4-5 days"],[1.725,"Heavy, 6+ days"]];
function youSheet(){
  var yp=S.profile,d=V.sd||{};
  var sex=d.p_sex||yp.sex||"m",act=d.p_act!=null?+d.p_act:+yp.activity,goal=d.p_goal||yp.goal;
  var g2=goalsOf({goal:goal,goals2:d.p_g2||yp.goals2}).slice(1);
  return '<h2>'+t("You")+'</h2>'
   +'<div class="aftiles ng3 yt">'
   +afTile("p_age",t("Age"),t("yrs"),yp.age,"30","numeric")
   +afTile("p_height",t("Height"),t("cm"),yp.height,"175","numeric")
   /* Empty until entered: a figure here would be saved as this person's weight. */
   +afTile("p_weight",t("Weight"),wUnit(),(lastWeight()||num(yp.weight))?toDisp(lastWeight()||yp.weight):"","80","decimal")
   +'</div>'
   +'<section class="sg"><h3 class="sg-h">'+t("Sex")+'</h3>'
   +seg({items:[["p_sex|m",t("Male")],["p_sex|f",t("Female")]],value:"p_sex|"+sex,attr:"ypick",key:"ysex",label:t("Sex"),soft:true})
   +'</section>'
   /* It only sets the calories: not asked with food off. */
   +(!usesFood()?'':'<section class="sg"><h3 class="sg-h">'+t("Activity")+'</h3>'
   +choose("p_act",act,ACTIVITY.map(function(a,i){return [a[0],t(a[1]),"",active(i)];}))+'</section>')
   +'<section class="sg"><h3 class="sg-h">'+t("Goal")+'</h3>'
   /* The one list of goals (js/data/goals.js), the same the assessment offers. */
   +choose("p_goal",goal,GOAL_ORDER.filter(function(k){return usesTrain()||k===goal||/^(lose|recomp|gain|maintain)$/.test(k);}).map(function(k){return [k,t(GOALS[k].label),t(GOALS[k].desc||""),goalArt(k)];}))+'</section>'
   /* Up to two more, the days taking turns between them (js/data/goals.js). */
   +(!usesTrain()?'':'<section class="sg"><h3 class="sg-h">'+t("Also training for")+'<span class="sg-n num">'+g2.length+' / 2</span></h3><div class="aschips">'
   +EXTRA_OK.filter(function(k){return k!==goal;}).map(function(k){var on=g2.indexOf(k)>=0;
      return hb('<button class="aschip'+(on?' on':'')+'" data-ypick2="'+k+'" aria-pressed="'+on+'">'+esc(t(GOALS[k].label))+'</button>');}).join("")
   +'</div></section>')
   /* Pinned at the foot of the sheet (owner, 9 Nov review): an edit at the top is never
      left unsaved below a long list of goals. */
   +'<div class="sfoot"><button class="btn" data-saveyou="1">'+t("Save")+'</button>'
   +(usesFood()?'<button class="btn g" data-fsec="targets">'+t("See my targets")+'</button>':'')+'</div>';}

/* ---- Training ----------------------------------------------------------------------- */
/* A feature's switch (js/engine/feat.js): what is on now, everywhere in the app. In
   Simple mode it says Simple mode's answer and changes Simple mode's own choice
   (S.prefs.simpleOn); outside it, the setting itself (owner, 25 Nov: "the settings
   synchronized everywhere … the option to turn on a specific feature during the simple
   mode"). */
function fsw(k,offFlag,name,sub){
  return S.prefs.simple?sw('data-sfeat="'+k+'"',name,sub,featOn(k)):sw('data-toggle="'+offFlag+'"',name,sub,featOn(k));}
function trainingSheet(){
  var tp=S.prefs,pr=S.profile,plain=!!tp.simple;
  return '<h2>'+t("Workout settings")+'</h2>'
   /* Said once, at the top, so a switch that is off is not taken for a fault. */
   +(plain?'<p class="sg-f">'+esc(t("Simple mode is on. What it turns off shows as off here; turn any of it back on for Simple mode. Your settings outside Simple mode are kept."))+'</p>':'')
   +group(t("Progression"),
      pick(t("Weight increases"),t("How fast Bunyan adds weight"),{items:[["conservative",t("Conservative")],["standard",t("Standard")],["aggressive",t("Aggressive")]],
        value:pr.prog,attr:"setprog",label:t("Progression")})
     /* Stored as "off" flags, so everyone who had the app before these existed gets
        them on. */
     +fsw("blocks","noblocks",t("Training blocks"),t("Effort builds for three weeks, then a lighter week"))
     /* Always on outside Simple mode, so a switch only in it. */
     +(plain?sw('data-sfeat="suggest"',t("Suggest the next weight"),t("Off: each set starts from last time's numbers"),featOn("suggest")):'')
     +pick(t("Ask for RPE"),t("How hard a set felt, out of 10"),{items:[["every",t("Every set")],["last",t("Last set only")],["off",t("Never")]],value:tp.rpe,attr:"setrpe",label:t("Ask for RPE")}),
     figs(t("Steps follow the equipment: 2.5 kg on a barbell (5 on the big leg lifts), 2 kg on dumbbells, never more than about a tenth of the load. Conservative halves them, aggressive doubles them. Any exercise can have its own step, set in its plan.")))
   +group(t("Workout"),
      /* Which of the two views a workout opens in (js/ui/worklist.js); its own chip changes it too. */
      pick(t("Workout view"),t("One exercise at a time, or all on one page"),{items:[["focus",t("Focus")],["list",t("List")]],value:tp.wkview==="list"?"list":"focus",attr:"setwkview",label:t("Workout view")})
     +fsw("warm","nowarm",t("Warm-up before a workout"),t("Drills for what the day trains, and ramp-up sets"))
     +fsw("cool","nocool",t("Cool-down after a workout"),t("Stretches for what you trained"))
     +(plain?sw('data-sfeat="ready"',t("Ask how I feel before a workout"),t("A low day makes the suggestions lighter"),featOn("ready")):'')
     +sw('data-toggle="awake"',t("Keep screen awake"),t("During a workout"),!!tp.awake)
     /* What it costs, said where it is chosen (js/ui/streetmap.js). */
     +sw('data-toggle="maps"',t("Street map behind a run"),t("The map service sees your area, not your route"),tp.maps!==false))
   +group(t("Rest timer"),
      sw('data-toggle="autorest"',t("Auto-start rest timer"),"",!!tp.autorest)
     +pick(t("Countdown warning"),t("A beep before the rest ends"),{items:[5,10,15].map(function(n){return [n,n+" "+t("sec")];}),value:tp.warn||10,attr:"setwarn",label:t("Countdown warning")})
     +sw('data-toggle="sound"',t("Sounds"),"",!!tp.sound)
     +'<button class="srow" data-testsound="1">'+words(t("Test sound"),t("Plays the 8-second rest alarm."))
     +'<span class="srow-play">'+glyph("sound")+t("Play")+'</span></button>',
     /* Said plainly, once, where the sound settings are, so it is learned here rather
        than in a gym when the timer runs out in silence. A limit of the phone, not of
        the app: iOS applies the hardware switch to all web audio and suspends the page
        when it is not in front. */
     figs(t("On iPhone the side switch silences this alarm, and it cannot play while the app is in the background or the phone is locked. The screen turns red when the rest is over, so you can see it with the sound off.")))
   +group(t("Exercises"),
      nav('data-sheet="likes"',t("Favourites"),"",S.favs.length+" \u2665\uFE0E")
     +pick(t("Dumbbell weights"),t("How you enter them"),{items:[["hand",t("Per hand")],["total",t("Both together")]],
        value:tp.dbLoad==="total"?"total":"hand",attr:"setdb",label:t("Dumbbell weights")}));}

/* ---- App ------------------------------------------------------------------------------ */
/* Bunyan's page, small: the ring at its centre, three figures, the one button, the dock and the round button beside it. */
var MINI=(function(){var r=function(x,y,w,h,c,o){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+h/2+'" style="fill:var(--'+c+')'+(o?';opacity:'+o:'')+'"/>';},
  c=function(x,y,q,f,o){return '<circle cx="'+x+'" cy="'+y+'" r="'+q+'" style="fill:var(--'+f+')'+(o?';opacity:'+o:'')+'"/>';};
  return '<svg viewBox="0 0 150 172" focusable="false">'+r(60,11,30,4,"text",.75)
   +'<circle cx="75" cy="53" r="27" style="fill:none;stroke:var(--bar-track);stroke-width:6"/>'
   +'<circle cx="75" cy="53" r="27" transform="rotate(-90 75 53)" style="fill:none;stroke:var(--accent);stroke-width:6;stroke-linecap:round;stroke-dasharray:112 170"/>'
   +r(63,48,24,6,"text")+r(68,58,14,3,"dim")
   +[30,75,120].map(function(x){return r(x-8,94,16,5,"text")+r(x-11,103,22,3,"dim");}).join("")
   +r(12,117,126,16,"accent")
   +'<rect x="12" y="143" width="100" height="19" rx="9.5" style="fill:var(--card);stroke:var(--card-edge)"/>'
   +r(16,146,28,13,"accent",.22)+c(30,152.5,3,"accentHi")+c(62,152.5,3,"dim")+c(94,152.5,3,"dim")+c(128,152.5,9.5,"accent")+'</svg>';})();
function appSheet(){
  var ap=S.prefs,thCur=themeOf(),thMode=modeOf();
  /* Each theme is drawn as itself: its preview carries data-palette and data-theme, so
     index.html's theme blocks colour it whichever theme is on. */
  var mark='<span class="pk-ok" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg></span>';
  var picks='<div class="thpicks" role="radiogroup" aria-label="'+esc(t("Colour"))+'">'
   +THEMES.map(function(th){
      var on=th.id===thCur;
      return '<button class="thpick'+(on?' on':'')+'" role="radio" aria-checked="'+on+'" data-settheme="'+th.id+'">'
       +'<span class="thpv" data-palette="'+th.id+'" data-theme="'+thMode+'" aria-hidden="true">'+MINI+'</span>'
       +'<span class="thpick-n">'+esc(t(th.name))+'</span>'+mark+'</button>';}).join("")+'</div>';
  /* The app's icon: the colour's own, which changes with it, or one of the two kept
     whatever the colour. Each is shown as the icon itself. */
  var icCur=/^(blue|mono)$/.test(ap.icon)?ap.icon:"auto";
  var icons='<div class="icpicks" role="radiogroup" aria-label="'+esc(t("App icon"))+'">'
   +[["auto",t("Auto")]].concat(THEMES.map(function(th){return [th.id,t(th.name)];}))
     .map(function(o){
      var on=o[0]===icCur;
      return '<button class="icpick'+(on?' on':'')+'" role="radio" aria-checked="'+on+'" data-seticon="'+o[0]+'">'
       +'<span class="icpick-i'+(o[0]==="auto"?' auto':'')+'" aria-hidden="true"><img src="'+iconOf(o[0]==="auto"?thCur:o[0])+'" alt="" width="64" height="64" decoding="async">'
       +(o[0]==="auto"?'<i style="background:linear-gradient(90deg,#8AB0EC 50%,#FFFFFF 0)"></i>':'')+'</span>'
       +'<span class="icpick-n">'+esc(o[1])+'</span>'+mark+'</button>';}).join("")+'</div>';
  return '<h2>'+t("Look")+'</h2>'
   +'<section class="sg"><h3 class="sg-h">'+t("Colour")+'</h3>'+picks
   +(recolours()?'<p class="sg-f">'+esc(t("Colours dull, or Light looks dark? Samsung's browser is darkening Bunyan. In that browser's settings, turn off dark mode for web pages."))+'</p>':"")
   +'</section>'
   +'<section class="sg"><h3 class="sg-h">'+t("App icon")+'</h3>'+icons
   /* One line, not a box to open (owner, 28 Dec: "does this message make sense?"): a Home Screen app keeps the icon it was
      added with, the phone's rule. How to change it, backup first, is the coach's answer (faq.js "theme"). */
   +'<p class="sg-f">'+esc(t("If Bunyan is already on your Home Screen, the icon there stays as it is."))+'</p>'
   +'</section>'
   /* Background follows the sun: gone with the themes, which draw no sky (owner, 21 Dec: "we no longer have sun"). */
   /* Interface density and Test haptics are gone (3.75; owner, 22 Dec: "remove anything … not
      needed anymore"): one size that fits, and every press already shows what haptics do. */
   +group("",pick(t("Text size"),"",{items:[["0",t("Normal")],["1",t("Large")],["2",t("Larger")]],value:String(textSize()),attr:"textsize",label:t("Text size")}))
   +group(t("Interface"),
      /* Only where the phone can give it: a vibration, or the iPhone's switch tick
         (js/ui/view.js buzz). */
      (canBuzz()?sw('data-toggle="haptic"',t("Haptic feedback"),"",ap.haptic!==false):"")
     +sw('data-toggle="anim"',t("Animations"),"",ap.anim!==false)
     +sw('data-toggle="splash"',t("Opening screen"),"",ap.splash!==false));}

/* ---- one choice each: units, language, the first day of the week (3.75) ---------------- */
function radios(attr,cur,opts){
  return '<div class="sg-list" role="radiogroup">'+opts.map(function(o){var on=String(o[0])===String(cur);
    return '<button class="srow srow-opt'+(on?' on':'')+'" role="radio" aria-checked="'+on+'" data-'+attr+'="'+o[0]+'"'+(o[2]?' lang="'+o[2]+'"':'')+'>'+words(o[1])+'<span class="srow-tick" aria-hidden="true"></span></button>';}).join("")+'</div>';}
/* What the app is used for (3.92; js/ui/handlers/coach.js setUse). */
var USE=[["both","Training and food","Your workouts and your meals, working together"],["train","Training only","Workouts, strength, recovery. No food"],
  ["food","Food only","Calories, protein, meals. No workouts"]];
function useSheet(){var cur=useOf();
  return '<h2>'+t("What I use Bunyan for")+'</h2><div class="sg"><div class="sg-list" role="radiogroup">'+USE.map(function(o){var on=o[0]===cur;
    return '<button class="srow srow-opt'+(on?' on':'')+'" role="radio" aria-checked="'+on+'" data-setuse="'+o[0]+'">'+words(t(o[1]),t(o[2]))+'<span class="srow-tick" aria-hidden="true"></span></button>';}).join("")+'</div></div>'
   +'<p class="sg-f">'+t("Turning a side off hides it. Nothing you logged is deleted, and you can turn it on again here.")+'</p>'
   /* How much it helps, beside what it is for (5.07): Simple mode (js/engine/feat.js), and what it can leave on. */
   +group(t("How much help"),
      nav(isTrainer()?'data-betrainer="0"':'data-betrainer="1"',t(isTrainer()?"Trainer mode is on":"I am a trainer"),t(isTrainer()?"Tap to turn it off. Nobody is removed.":"Guide your trainees from here"),"","people")+
      sw('data-toggle="simple"',t("Simple mode"),t("No coach, no chat, nothing automatic"),!!S.prefs.simple));}
function unitsSheet(){
  return '<h2>'+t("Units and week")+'</h2><section class="sg"><h3 class="sg-h">'+t("Weight")+'</h3>'+radios("setunit",S.prefs.unit==="lb"?"lb":"kg",[["kg",t("Kilograms (kg)")],["lb",t("Pounds (lb)")]])
   +'<p class="sg-f">'+t("Display only. Your history is never rewritten.")+'</p></section>'
   +'<section class="sg"><h3 class="sg-h">'+t("Height")+'</h3>'+radios("sethunit",S.prefs.hunit==="in"?"in":"cm",[["cm",t("Centimetres (cm)")],["in",t("Feet and inches")]])
   +'</section>'
   +'<section class="sg"><h3 class="sg-h">'+t("First day of the week")+'</h3>'+radios("wkstart",weekStart(),[6,7,1].map(function(d){return [d,wdName(d,true)];}))+'</section>';}
function langSheet(){
  return '<h2>'+t("Language")+'</h2><div class="sg">'+radios("setlang",S.prefs.lang==="ar"?"ar":"en",[["en","English","en"],["ar","العربية","ar"]])+'</div>';}
/* ---- Profiles on this phone -------------------------------------------------------- */
/* The person as a picture: the photo they chose, else their initials (one letter
   with one:true, as Training's top right has it). */
function avatar(name,cls,one){
  var ph=S.profile&&S.profile.photo,c=cls?' '+cls:'';
  if(ph)return '<img class="avimg'+c+'" src="'+esc(ph)+'" alt="" decoding="async">';
  var ini=one?(String(name||"").trim().charAt(0).toUpperCase()||"?"):initials(name);
  return '<span class="avini'+c+'" aria-hidden="true">'+esc(ini)+'</span>';}
function ownName(){var me=PROFILES.filter(function(p){return p.id===CUR;})[0];return (me&&me.name)||"";}
/* The two ways to show who this is, both in sight: a photo from the phone, or the
   initial. The one in use is marked; choosing the photo opens the camera or gallery. */
function avatarSheet(){
  /* A photo just chosen: placed in its circle first, then saved (js/ui/avcrop.js). */
  if(cropping())return '<h2>'+t("Place your photo")+'</h2>'+cropHtml();
  var has=!!(S.profile&&S.profile.photo),nm=ownName(),tick='<span class="avopt-c" aria-hidden="true">'+glyph("check")+'</span>';
  return '<h2>'+t("Profile picture")+'</h2><p class="tiny">'+t("Shown on Profile and in the bar at the bottom. It stays on this phone.")+'</p>'
   +'<div class="avprev">'+avatar(nm,"xl")+'</div>'
   +'<div class="avopts" role="group" aria-label="'+esc(t("Profile picture"))+'">'
   +'<label class="avopt'+(has?' on':'')+'"><input type="file" accept="image/*" id="av_file" class="pgfile" aria-label="'+esc(t(has?"Choose another photo":"Upload a photo"))+'">'
   +'<span class="avopt-i">'+glyph("camera")+'</span>'
   +'<span class="avopt-t"><b>'+t(has?"Choose another photo":"Upload a photo")+'</b><small>'+t("From your camera or your gallery")+'</small></span>'
   +(has?tick:'')+'</label>'
   +'<button class="avopt'+(has?'':' on')+'" data-avinit="1"'+(has?'':' aria-pressed="true"')+'>'
   +'<span class="avopt-i ini">'+esc(String(nm).trim().charAt(0).toUpperCase()||"?")+'</span>'
   +'<span class="avopt-t"><b>'+t("Use my initial")+'</b><small>'+t("The first letter of your name")+'</small></span>'
   +(has?'':tick)+'</button></div>';}
function initials(name){
  return String(name||"?").trim().split(/\s+/).map(function(w){return w.charAt(0);}).join("").slice(0,2).toUpperCase()||"?";}
function profilesSheet(){
  return '<h2>'+t("Profiles on this phone")+'</h2><p class="tiny">'
   +t("Anyone training on your phone gets their own profile. Nothing crosses over.")+'</p>'
   +'<div class="sg"><div class="sg-list">'+PROFILES.filter(function(q){return !q.work;}).map(function(pp){
      var cur=pp.id===CUR;
      return '<button class="srow'+(cur?' on':'')+'" data-switch="'+esc(pp.id)+'"'+(cur?' aria-current="true"':'')+'>'
       +'<span class="pmono">'+esc(initials(pp.name))+'</span>'
       +words(pp.name,[pp.owner?t("Admin"):"",cur?t("In use now"):t("separate log, separate numbers")].filter(Boolean).join(" · "))
       +'<span class="srow-tick">'+(cur?glyph("check"):'')+'</span></button>';}).join("")+'</div></div>'
   +'<div class="sacts">'
   +'<button class="btn g" data-addprofile="1">'+t("Add a profile")+'</button>'
   +'<button class="btn g" data-renameprofile="1">'+t("Rename this one")+'</button>'
   +(PROFILES.filter(function(q){return !q.work;}).length>1&&!(PROFILES.filter(function(p){return p.id===CUR;})[0]||{}).owner
      ?'<button class="btn d" data-delprofile="1">'+t("Delete")+'</button>':'')
   +'</div>';}

/* ---- Backup and reset ---------------------------------------------------------------- */
/* What a backup holds, counted: the reassurance is in the numbers, not in the text of
   the file. */
function holds(){
  var food=Object.keys(S.days||{}).filter(function(d){var m=(S.days[d]||{}).meals||{};
    return Object.keys(m).some(function(k){return ((m[k]||{}).items||[]).length;});}).length;
  return [[S.sessions.length,t("workouts")],[food,t("food days")],
    [(S.body||[]).filter(function(b){return b&&b.weight;}).length,t("weigh-ins")],[(S.programs||[]).length,t("programs")]];}
function holdsGrid(){
  return '<div class="bk-holds">'+holds().map(function(h){
    return '<div><b>'+fmtN(h[0])+'</b><span>'+esc(h[1])+'</span></div>';}).join("")+'</div>';}
function backupState(){
  var a=backupAgeDays();
  return a===null?{k:"warn",s:t("Never backed up")}
    :a===0?{k:"ok",s:t("Backed up today")}
    :{k:a>30?"warn":"ok",s:t("Last backup")+" "+a+" "+t("days ago.")};}
/* With the automatic backup on, what leaves the phone, said as it is. */
var ONLINE="Your log is on this phone. A locked copy is kept online, and only your backup code opens it.";
function dataSheet(){
  var st=backupState(),on=autoOn();
  return '<h2>'+t("Backup and reset")+'</h2>'
   +'<div class="bk-card '+st.k+'"><div class="bk-top"><span class="gtile">'+glyph("archive")+'</span>'
   +'<span class="srow-t"><span class="srow-n">'+esc(st.s)+'</span>'
   +'<span class="srow-s">'+t(on?ONLINE:"Everything lives on this phone only. Nothing is uploaded anywhere. Export a backup every few weeks so a cleared browser cannot cost you your history.")+'</span></span></div>'
   +holdsGrid()+'</div>'
   +autoRows({group:group,sw:sw,nav:nav})
   +group("",nav('data-export="1"',t("Save a backup"),"","","archive")+nav('data-import="1"',t("Restore from a backup"),"","","restore"))
   +'<div class="sg"><div class="sg-list"><button class="srow srow-danger" data-wipe="1"><span class="gtile">'+glyph("trash")+'</span>'
   +words(t("Delete everything"),"")+'</button></div></div>';}
function backupSheet(){
  return '<h2>'+t("Backup")+'</h2><p class="tiny">'
   +t("Save it as a file, or copy the text, and keep it somewhere safe. Restore brings everything back.")+'</p>'
   +'<div class="bk-card"><div class="sg-h">'+t("What it holds")+'</div>'+holdsGrid()
   +'<p class="sg-f">'+t("Photos are not included. They stay on this phone.")+'</p></div>'
   +'<button class="btn" data-bkfile="1">'+t("Save backup file")+'</button>'
   /* The text itself, for copying into a note or a message, folded away: tens of
      kilobytes of it on screen told nobody anything. */
   +'<details class="adv"><summary>'+t("Copy as text")+'</summary>'
   +'<textarea id="bk" class="adv-t" readonly>'+esc(JSON.stringify(S))+'</textarea>'
   +'<button class="btn g" data-copybk="1">'+t("Copy as text")+'</button></details>';}

/* ---- Share my progress ---------------------------------------------------------------- */
function shareSheet(){
  var sn=buildSnapshot(),st=snapStats(sn),pk=Object.keys(st.prs||{}).slice(0,4);
  return '<h2>'+t("Share your progress")+'</h2><p class="tiny">'
   +t("Copy the code and send it to a friend. It holds your sessions, lifts and weight.")+' '
   +t("It does not contain your meals or anything else.")+'</p>'
   +'<div class="bk-card shc"><div class="bk-top"><span class="pmono">'+esc(initials(sn.name))+'</span>'
   +'<span class="srow-t"><span class="srow-n">'+esc(sn.name||"")+'</span>'
   +(st.last?'<span class="srow-s">'+t("Last trained")+' '+esc(shortd(st.last))+'</span>':'')+'</span></div>'
   +'<div class="bk-holds">'
   +'<div><b>'+fmtN(st.count)+'</b><span>'+t("Sessions")+'</span></div>'
   +'<div><b>'+fmtN(Math.round(toDisp(st.vol)/1000))+'k</b><span>'+t("Volume")+'</span></div>'
   +'<div><b>'+(st.avg7||st.weight?fmtW(st.avg7||st.weight):"—")+'</b><span>'+t("Weight")+'</span></div></div>'
   +(pk.length?'<div class="shc-l">'+pk.map(function(k){
      var w=st.prs[k][0],r=st.prs[k][1];
      return '<div><span>'+esc(exName(k))+'</span><b>'+esc(w?fmtW(w)+" × "+r:r+" "+t("reps"))+'</b></div>';}).join("")+'</div>':'')
   +'</div>'
   +'<button class="btn" data-copysn="1">'+t("Copy the code")+'</button>'
   +'<details class="adv"><summary>'+t("Show the code")+'</summary>'
   +'<textarea id="sn" class="adv-t" readonly>'+esc(JSON.stringify(sn))+'</textarea></details>';}

/* ---- a plan, to another Bunyan user (js/engine/planshare.js) ----------------------------
   Sending: what goes, and the message to send it in (V.sd: {code, plan, text}). The
   share sheet is opened from this sheet's button, inside the tap the OS asks for. */
function planLines(sm){
  var l=[];
  if(sm.program)l.push('<div><span>'+esc(planName(sm.program))+'</span><b>'+esc(t(sm.days===1?"1 training day":"{n} training days").replace("{n}",sm.days))
    +' · '+esc(t("{n} exercises").replace("{n}",sm.ex))+'</b></div>');
  if(sm.meals)l.push('<div><span>'+esc(t("Meal plan"))+'</span><b>'+esc(t(sm.meals===1?"1 meal":"{n} meals").replace("{n}",sm.meals))
    +' · <bdi class="num">'+fmtN(Math.round(sm.kcal))+'</bdi>'+tu(" kcal")+'</b></div>');
  return '<div class="shc-l">'+l.join("")+'</div>';}
function sendPlanSheet(){
  var d=V.sd||{};if(!d.code)return '<h2>'+t("Share")+'</h2>';
  return '<h2>'+esc(t(d.plan.program?"Share my program":"Share my meal plan"))+'</h2>'
   +'<p class="tiny">'+esc(t("Anyone with Bunyan can add it as you have it: they open Settings, then Add a shared plan, and paste your message. Your history, weight and targets stay with you."))+'</p>'
   +'<div class="bk-card shc">'+planLines(planSummary(d.plan))+'</div>'
   +'<button class="btn" data-sendplan="1">'+esc(t("Share…"))+'</button>'
   +'<button class="btn g" data-copyplan="1">'+esc(t("Copy the message"))+'</button>'
   +'<details class="adv"><summary>'+esc(t("Show the message"))+'</summary>'
   +'<textarea id="planc" class="adv-t" readonly>'+esc(d.text)+'</textarea></details>';}
/* Receiving: paste, read, then what it holds, each part added on its own tap
   (V.sd: {text?, got?, err?, done:{program, meals}}). */
function recvPlanSheet(){
  var d=V.sd||{},g=d.got;
  var h='<h2>'+esc(t("Add a shared plan"))+'</h2>';
  if(!g)return h+'<p class="tiny">'+esc(t("Paste the message another Bunyan user sent you. Their program or meal plan is added exactly as they have it."))+'</p>'
    +'<textarea id="rplan" class="adv-t rplan" rows="4" placeholder="'+esc(t("Paste the message here"))+'">'+esc(d.text||"")+'</textarea>'
    +(d.err?'<p class="tiny bad" role="alert">'+esc(t("That isn't a Bunyan plan, or it was cut short. Ask for the whole message again."))+'</p>':'')
    +'<div class="sacts"><button class="btn g" data-rplanpaste="1">'+esc(t("Paste"))+'</button>'
    +'<button class="btn" data-rplanread="1">'+esc(t("Read it"))+'</button></div>';
  var sm=planSummary(g),done=d.done||{};
  h+='<p class="tiny">'+esc(g.from?t("From {name}.").replace("{name}",g.from):t("A shared plan."))+'</p>'
   +'<div class="bk-card shc">'+planLines(sm)+'</div>';
  if(g.program)h+=done.program?'<p class="rp-done">✓ '+esc(t("Added to your programs."))+'</p>'
    :'<button class="btn" data-rplanadd="use">'+esc(t("Add it and train with it"))+'</button>'
     +'<button class="btn g" data-rplanadd="keep">'+esc(t("Add it to my programs"))+'</button>';
  if(g.meals)h+=done.meals?'<p class="rp-done">✓ '+esc(t("Your meal plan is this one now."))+'</p>'
    :'<p class="tiny">'+esc(t("The portions are as they planned them. Your daily targets stay as they are."))+'</p>'
     +'<button class="btn'+(g.program?' g':'')+'" data-rplanmeals="1">'+esc(t("Use this meal plan"))+'</button>';
  return h;}

/* ---- About -------------------------------------------------------------------------- */
function aboutSheet(){
  return '<h2>'+t("Help and about")+'</h2>'
   +'<div class="sg"><div class="sg-list">'+nav('data-tourreset="1"',t("Show the guide again"),t("The tips that point out what each button does"),"","question")+'</div></div>'
   +'<section class="sg"><h3 class="sg-h">'+t("Privacy")+'</h3><div class="sg-card"><span class="gtile">'+glyph("lock")+'</span><p>'
   +t(autoOn()?ONLINE:"Everything lives on this phone only. Nothing is uploaded anywhere. Export a backup every few weeks so a cleared browser cannot cost you your history.")
   /* Signed in for the commitment board (js/engine/cloud.js), the line above is no longer
      the whole truth: what does leave, said plainly. */
   +(signedIn()?' '+t("Except, since you signed in: your name and your commitment figures are on the commitment board's server. Nothing else of your log is."):"")+'</p></div></section>'
   +'<section class="sg"><h3 class="sg-h">'+t("How the numbers work")+'</h3><div class="sg-card"><span class="gtile">'+glyph("info")+'</span><p>'
   +t("Estimated 1RM uses the Epley formula and is only meaningful up to about 12 reps. Volume is the sum of weight × reps for every set, not an average.")+'</p></div></section>'
   +'<section class="sg"><h3 class="sg-h">'+t("Version")+'</h3><div class="sg-card"><span class="gtile">'+glyph("spark")+'</span><p>'
   +esc(t("Bunyan · version {n}")).replace("{n}",'<span class="num">'+versionName()+'</span>')+'</p></div></section>'
   +restartNotes();}
/* Restarts nobody asked for (js/ui/crashnote.js): when, and what was tapped just before,
   so the cause can be found. Only shown once there is one. */
function restartNotes(){
  var L=crashNotes();if(!L.length)return "";
  return '<section class="sg"><h3 class="sg-h">'+t("Unexpected restarts")+'</h3><div class="sg-card"><span class="gtile">'+glyph("info")+'</span><p>'
   +t("The app restarted on its own. What it was doing just before is noted here, on this phone only, so the cause can be found.")
   +L.map(function(x){
     /* When the app was last alive (its last sign of life before it stopped), the release
        it was on, and the tap before it; notes kept before 18 Nov have only the next
        launch's time. */
     var d=new Date(x.seen||x.at);
     return '<br><span class="num" dir="ltr">'+esc(d.toLocaleString())+'</span>'
       +(x.v?' · '+esc(t("version {n}")).replace("{n}",'<span class="num">'+esc(versionName(x.v))+'</span>'):'')
       +' · '+t("after")+' <code dir="ltr">'+esc(x.after||"?")+'</code>'
       +(x.err?' · <code dir="ltr">'+esc(x.err)+'</code>':'');}).join("")+'</p>'
   +'<button class="btn g sm" data-crashclear="1">'+t("Clear these notes")+'</button></div></section>';}

/* ---- Nutrition ---------------------------------------------------------------------------
   Owner, 9 Nov: "I hate it when there is no nutrition settings, it just directs me to the
   nutrition page … add actual useful settings". What shapes the food, set here: the daily
   targets (one row to where they are edited, with what they are now), how many meals and
   what they are called, the kind of food, a diet, what is left out, protein powder. The
   same answers the assessment's food question takes (views/assess.js), kept in S.prefs and
   read by the meal plan builder (handlers/coach.js mealPrefs); a change is used the next
   time the meal plan is built, which the button at the foot does now. */
var NSTYLE=[["egy","Egyptian"],["lev","Levantine"],["gulf","Gulf"],["med","Mediterranean"],["intl","International"],["mixed","A mix"]];
var NDIET=[["any","Everything"],["veg","Vegetarian"],["pesc","Pescatarian"],["vegan","Vegan"]];
/* The same list as the assessment (engine/mealplan.js AVOID_OPTS). */
var NAVOID=[].concat.apply([],AVOID_OPTS.map(function(g){return g[1];}));
function nchip(attr,val,label,on){
  return hb('<button class="aschip'+(on?' on':'')+'" data-'+attr+'="'+esc(val)+'" aria-pressed="'+(on?"true":"false")+'">'+esc(label)+'</button>');}
function foodSheet(){
  var pr=S.prefs||{},g=S.goals||{},av=pr.avoid||[],diet=pr.diet||"any";
  return '<h2>'+t("Nutrition")+'</h2>'
   +group(t("Daily targets"),
      nav('data-fsec="targets"',t("Calories and macros"),t("Water and steps too"),fmtN(num(g.kcal))+tu(" kcal")+" · "+num(g.p)+tu(" g")+"","target"),
      esc(t("Adjusted weekly from your log.")))
   +group(t("Your meals"),
      pick(t("Meals a day"),"",{items:[3,4,5,6].map(function(n){return ["meals|"+n,String(n)];}),value:"meals|"+(num(pr.meals)||4),attr:"nset",label:t("Meals a day")})
     +pick(t("Meal names"),t(mealStyle()==="named"?"Breakfast, lunch, dinner, snacks":"Meal 1, Meal 2, Meal 3…"),
        {items:[["named",t("Named")],["numbered",t("Numbered")]],value:mealStyle(),attr:"mstyle",label:t("Meal names")})
     +'<div class="srow srow-pick">'+words(t("Through the week"),"")
     +'<div class="aschips">'+[["vary","Different meals"],["mix","Same breakfast"],["same","Same every day"]].map(function(d){return nchip("nset","mweek|"+d[0],t(d[1]),(pr.mweek||"vary")===d[0]);}).join("")+'</div></div>'
     /* The six kitchens the meal plan is written from (js/engine/mealplan.js), as chips:
        six segments would not fit a phone's width. */
     +'<div class="srow srow-pick">'+words(t("Food style"),t("The kitchen your meal plan comes from first"))
     +'<div class="aschips">'+NSTYLE.map(function(d){return nchip("nset","style|"+d[0],t(d[1]),String(pr.fstyle||"egy").split(",").indexOf(d[0])>=0);}).join("")+'</div></div>')
   +'<section class="sg"><h3 class="sg-h">'+t("What you eat")+'</h3><div class="sg-list"><div class="srow srow-pick">'+words(t("Diet"),"")
   +'<div class="aschips">'+NDIET.map(function(d){return nchip("nset","diet|"+d[0],t(d[1]),diet===d[0]);}).join("")+'</div></div>'
   +'<div class="srow srow-pick">'+words(t("Leave out"),t("Never put in your meal plan"))
   +'<div class="aschips">'+NAVOID.map(function(d){return nchip("navoid",d[0],t(d[1]),av.indexOf(d[0])>=0);}).join("")
     /* Foods left out one by one (the coach: "I hate broccoli"): each a chip, a tap puts it back. */
     +av.filter(function(x){return x.charAt(1)===":";}).map(function(x){return nchip("navoid",x,leftName(x),true);}).join("")+'</div></div>'
   +sw('data-toggle="powder"',t("Protein powder"),t("A shake can close the protein gap in the plan"),!!pr.powder)
   +'</div></section>'
   +'<p class="sg-f">'+esc(t("These shape your meal plan. Rebuild it to use them now; you see it before anything changes."))+'</p>'
   +'<button class="btn" data-pgen="1">'+esc(t("Rebuild my meal plan"))+'</button>';}


/* ---- what the coach remembers (C-7, docs/COACH-AGENT.md 2.7) --------------------------
   Everything the coach keeps about the person, in one place, each line removable: what
   they told it to keep (S.context), the sore spots it keeps away from (profile limits),
   travel mode, and the exercises left out of plans (listed on Favourites, linked here).
   Nothing is kept that is not shown here. Forget takes out only its own row
   (handlers/coach.js memdel). */
var MEMKIND={schedule:"Work or schedule",obstacle:"Something in the way",constraint:"Something I can't do",preference:"A preference"};
var MEMAREA={knee:"knees",back:"lower back",shoulder:"shoulders",wrist:"wrists",ankle:"ankles",arm1:"one arm you can't use",leg1:"one leg you can't use",legs0:"your legs"};
function memCount(){
  var tr=S.travel&&S.travel.until&&S.travel.until>=today();
  return listFacts(S.context).length+((S.profile&&S.profile.limits)||[]).length+(tr?1:0)+((S.skip||[]).length?1:0);}
function memRow(key,name,sub,cta){
  return '<div class="srow" data-memrow="'+esc(key)+'"><span class="srow-t"><span class="srow-n">'+esc(name)+'</span>'
   +(sub?'<span class="srow-s">'+esc(sub)+'</span>':'')+'</span>'
   +'<button class="btn sm g" data-memdel="'+esc(key)+'">'+esc(cta||t("Forget"))+'</button></div>';}
function memSheet(){
  var rows="";
  listFacts(S.context).forEach(function(x){rows+=memRow("fact|"+x.id,x.text,t(MEMKIND[x.kind]||"A preference"));});
  ((S.profile&&S.profile.limits)||[]).forEach(function(a){rows+=memRow("limit|"+a,t("Keeps away from your {a}").replace("{a}",t(MEMAREA[a]||a)),t("A sore spot"));});
  if(S.travel&&S.travel.until&&S.travel.until>=today())rows+=memRow("travel|1",S.travel.from&&S.travel.from>today()?t("Travel mode from {a} to {b}").replace("{a}",shortd(S.travel.from)).replace("{b}",shortd(S.travel.until)):t("Travel mode until {d}").replace("{d}",shortd(S.travel.until)),t("Workouts use the kit you have with you"),t("End it"));
  var nk=(S.skip||[]).length;
  if(nk)rows+='<div class="srow" data-memrow="skip"><span class="srow-t"><span class="srow-n">'+esc(t(nk===1?"1 exercise left out of plans":"{n} exercises left out of plans").replace("{n}",nk))+'</span>'
    +'<span class="srow-s">'+esc(t("Put any back on Favourites"))+'</span></span><button class="btn sm g" data-train="favs">'+esc(t("Open"))+'</button></div>';
  return '<h2>'+esc(t("What the coach remembers"))+'</h2>'
   +'<p class="tiny">'+esc(t("Only what is listed here is kept, on this phone. Forget a line and the coach stops using it."))+'</p>'
   +'<div class="sg-list" data-memlist="1">'+rows+'</div>'
   +'<p class="tiny" data-memempty="1"'+(rows?' hidden':'')+'>'+esc(t("Nothing yet. Tell the coach things like “I train before work” or “I don't like lunges”, and they show here."))+'</p>';}

/* ---- what it has learned (4.41, js/engine/learn.js; owner, 26 Dec: "this should be in the settings, also
   has the option to accept and deny") ----------------------------------------------------------
   Three groups: waiting for an answer, in use, and turned off. Nothing is used before a yes, and any
   answer can be changed here. */
function learnState(){var l=allLearned(),a=l.filter(function(x){return x.state==="ask";}).length,y=l.filter(function(x){return x.state==="yes";}).length;
  return a?t(a===1?"1 to confirm":"{n} to confirm").replace("{n}",a):y?t(y===1?"1 in use":"{n} in use").replace("{n}",y):t("Nothing yet");}
function learnSheet(){
  var l=allLearned(),btn=function(x,yes,label,main){return '<button class="btn sm'+(main?'':' g')+'" data-learn'+(yes?'yes':'no')+'="'+esc(x.id)+'">'+esc(t(label))+'</button>';};
  var part=function(st,title,acts){var m=l.filter(function(x){return x.state===st;});
    return m.length?'<section class="lrn" data-k="lrn:'+st+'"><h3 class="mem-h">'+esc(t(title))+'</h3><div class="sg-list">'+m.map(function(x){
      return '<div class="lrn-r" data-k="lr:'+esc(x.id)+'" data-learnrow="'+esc(x.id)+'"><b>'+esc(x.say)+'</b><p>'+esc(x.seen)+'</p><p>'+esc(x.use)+'</p><div class="lrn-a">'+acts(x)+'</div></div>';}).join("")+'</div></section>':"";};
  return '<h2>'+esc(t("What I have learned about you"))+'</h2>'
   +'<p class="tiny">'+esc(t(l.length?"I use only what you say yes to. You can change any answer.":"The more you log, the more I learn: your real training days, the lifts you prefer, how you eat over the week, what sleep does to you. It shows here once there is enough to be sure."))+'</p>'
   +part("ask","Is this right?",function(x){return btn(x,true,"Yes, use it",1)+btn(x,false,"No, that's not me");})
   +part("yes","In use",function(x){return btn(x,false,"Stop using it");})
   +part("no","Not in use",function(x){return btn(x,true,"Use it after all");});}

/* All it keeps about the person, on one page (5.07): what it asks them to confirm, what it was told, and the chats. */
function knowsSheet(){
  var strip=function(h){return h.replace(/^<h2>[^]*?<\/h2>/,"");},n=memCount(),l=allLearned().length;
  return '<h2>'+esc(t("What the coach knows"))+'</h2>'
   +'<div class="sg"><div class="sg-list">'+nav('data-sheet="set_chat"',t("Chat history"),t("The last 30 days, to read"),"","clock")+'</div></div>'
   +(n?'<h3 class="mem-h">'+esc(t("What you told it"))+'</h3>'+strip(memSheet()):'')
   +(l||!n?'<h3 class="mem-h">'+esc(t("What it noticed"))+'</h3>'+strip(learnSheet()):'');}
var SHEETS={set_knows:knowsSheet,set_learned:learnSheet,set_use:useSheet,set_units:unitsSheet,set_lang:langSheet,set_week:unitsSheet,set_remind:remindSheet,set_food:foodSheet,set_you:youSheet,set_avatar:avatarSheet,set_training:trainingSheet,set_app:appSheet,set_profiles:profilesSheet,
  set_data:dataSheet,bkcode:codeSheet,backup:backupSheet,share:shareSheet,about:aboutSheet,set_chat:function(){var c=chat();if(!c){wanted();return '<h2>'+t("Chat history")+'</h2>';}return c.histSheet();},sendplan:sendPlanSheet,recvplan:recvPlanSheet,set_smart:smartSheet,coachmem:memSheet};
/* The inside of a settings sheet, or null when the name is not one of these. */
function settingsSheet(name){return SHEETS[name]?SHEETS[name]():null;}

export {avatar, backupState, initials, learnState, memCount, settingsSheet};
