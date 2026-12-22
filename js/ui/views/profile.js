/* Bunyan — profile
   Profile, opened from the person at the top right of Training: who this is, then the settings, the people on this phone, and the data.
   Every row opens a sheet (js/ui/settings.js) and says what is set there now, so the
   page reads as a summary before anything is opened. */
import {cloudOn, me, signedIn} from "../../engine/cloud.js";
import {t, tl, tu} from "../../i18n/dict.js";
import {goalOf} from "../../data/goals.js";
import {lastWeight} from "../../engine/formulas.js";
import {curProfile, isOwner, PROFILES, S, split} from "../../state.js";
import {friends} from "../../engine/share.js";
import {fmtW, wUnit} from "../../units.js";
import {esc, fmtN} from "../../util.js";
import {weekRun} from "../../engine/stats.js";
import {weekOrder} from "../../engine/schedule.js";
import {versionName} from "../../version.js";
import {themeName, themeOf} from "../theme.js";
import {planName} from "../../i18n/exnames.js";
import {glyph, goalArt} from "../glyphs.js";
import {state as smartState} from "../smartcoach.js";
import {avatar, backupState, memCount} from "../settings.js";
import {art} from "../art.js";
import {backArrow} from "../nav.js";
import {simple} from "../simple.js";
import {featOn} from "../../engine/feat.js";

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
  return '<section class="sg"><h2 class="sg-h">'+esc(title)+'</h2><div class="sg-list">'+rows+'</div></section>';}

function vProfile(){
  var p=S.profile,g=S.goals,pf=curProfile(),pref=S.prefs;
  /* The name every profile starts with is a word, not a name: said in the language on
     screen, and the card offers to set a real one. */
  var unnamed=!pf.name||pf.name==="Me",name=unnamed?t("Me"):pf.name,kg=lastWeight()||p.weight;

  var h='<div class="dhead">'+backArrow()+'<h1 class="dhead-t">'+esc(t("Profile"))+'</h1></div>';

  /* Who: the picture in its orbit (tap it for the photo or the initial), the name, the
     goal and the program, and what of the body has been entered: one door to You, where
     all of it is set (owner, 9 Nov: the card and a You row both opened it). Then three
     plain figures, over contour lines drawn still behind it all. Only what has been
     entered is said: these fields default to null. */
  var you=[];
  if(p.age)you.push(p.age+" "+t("yrs"));
  if(p.height)you.push(p.height+" "+t("cm"));
  var wr=weekRun();
  h+='<section class="pid">'+art("topo",{still:true,cls:"pid-bg"})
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
   +'<span class="pid-s pid-g">'+(p.goal?'<span class="pid-gi" aria-hidden="true">'+goalArt(p.goal)+'</span>':'')+esc([t(goalOf(p.goal).label),planName(split().name)].filter(Boolean).join(" · "))+'</span>'
   +'<span class="pid-s">'+esc(you.length?you.join(" · "):t("Add your age, height and weight"))+'</span></span>'
   +'<span class="pid-edit">'+esc(t("Your details"))+'<span class="ico ico-chev" aria-hidden="true"></span></span></button></div>'
   /* Weeks kept, as Progress counts them (a day-by-day streak is nearly always 0 on a
      plan that trains three days a week). The two counts run up as the page opens. */
   +'<div class="pid-stats">'
   +'<div><b data-count-to="'+S.sessions.length+'">'+fmtN(S.sessions.length)+'</b><span>'+t("Workouts")+'</span></div>'
   +'<div><b data-count-to="'+wr.weeks+'">'+wr.weeks+'</b><span>'+t("Weeks kept")+'</span></div>'
   +'<div><b>'+(kg?esc(fmtW(kg)):"—")+'</b><span>'+t("Weight")+'</span></div>'
   +'</div></section>';

  var rpeLabel={every:t("Every set"),last:t("Last set only"),off:t("Never")}[pref.rpe]||t("Every set");
  /* Simple mode (js/ui/simple.js): first, so it is found. */
  var plain=simple();
  h+=group(t("Settings"),
     pswitch('data-toggle="simple"',"sliders",t("Simple mode"),
       t(plain?"Logging only. Turn any part back on below or in Training":"Turn off Coach, Progress and every suggestion: a plain log"),plain)
    /* Coach and Progress, each turned back on alone for Simple mode (js/engine/feat.js);
       the rest of what it turns off is in Training. */
    +(plain?pswitch('data-sfeat="coach"',"spark",t("Coach"),t("Its tab, the chat button and Ask Coach"),featOn("coach"))
      +pswitch('data-sfeat="progress"',"bars",t("Progress"),t("Its tab: your charts, records and trends"),featOn("progress")):'')
    +prow('data-sheet="set_training"',"dumbbell",t("Training"),
       t(p.prog.charAt(0).toUpperCase()+p.prog.slice(1))+" · "+t("RPE")+" "+rpeLabel.toLowerCase(),"",weekStrip())
    /* Its own settings (owner, 9 Nov: not a shortcut to another page): what shapes the food. */
    +prow('data-sheet="set_food"',"bowl",t("Nutrition"),fmtN(g.kcal)+tu(" kcal")+" · "+g.p+tu("g")+" "+t("Protein").toLowerCase()+" · "
      +t((S.prefs.meals||4)===1?"1 meal":"{n} meals").replace("{n}",S.prefs.meals||4),"",macroRing(g))
    /* The on-device model (js/ui/smartcoach.js): off until asked for. */
    +(!featOn("coach")?'':prow('data-sheet="set_smart"',"spark",t("Smart coach"),t(smartLabel())))
    +prow('data-sheet="set_app"',"sliders",t("App"),
       [t(themeName(themeOf()))+" · "+(S.theme==="light"?t("Light"):t("Dark")),
        pref.lang==="ar"?"العربية":"English",wUnit()].join(" · "),"",'<span class="pf-sw"><i></i></span>'));

  h+=group(t("People"),
     prow('data-sheet="set_profiles"',"people",t("Profiles on this phone"),
       PROFILES.length+" "+(PROFILES.length===1?t("profile"):t("profiles")))
    /* The account, once there is a server for it (js/ui/cloudsheets.js). */
    +(cloudOn()?prow('data-sheet="account"',"lock",t("Account"),signedIn()?(me()||{}).name||"":t("Sign in to compare commitment")):"")
    +prow('data-share="1"',"share",t("Share my progress"),t("Makes a code you can send on WhatsApp"))
    +prow('data-sheet="recvplan"',"clipboard",t("Add a shared plan"),t("A program or meal plan another Bunyan user sent you"))
    +(isOwner()&&featOn("coach")?prow('data-coach="1"',"eye",t("Friends I follow"),
       Object.keys(friends()).length+" "+t("shared with you")):""));

  /* What is kept: the backup (it says how old the last one is, in the caution colour
     when there has never been one or it is over a month old), and the conversation with
     the coach, 30 days of it, to read (js/ui/views/chat.js histSheet). */
  var bk=backupState();
  h+=group(t("Your data"),
     prow('data-sheet="set_data"',"archive",t("Backup and reset"),bk.s,bk.k==="warn"?"warn":"")
    +(!featOn("coach")?'':prow('data-sheet="set_chat"',"clock",t("Chat history"),t("The last 30 days, to read")))
    /* What the coach keeps about the person, each line removable (settings.js memSheet). */
    +(!featOn("coach")?'':prow('data-sheet="coachmem"',"spark",t("What the coach remembers"),(function(n){return n?t(n===1?"1 thing":"{n} things").replace("{n}",n):t("Nothing yet");})(memCount()))));
  h+=group(t("Help"),
     prow('data-tourreset="1"',"question",t("Show the guide again"),t("The tips that point out what each button does"))
    +prow('data-sheet="about"',"info",t("About and privacy"),t(signedIn()?"Your log stays on this phone":"Everything stays on this phone")));
  /* Which release this phone runs: what to read out when something looks wrong. */
  h+='<p class="pver">'+esc(t("Bunyan · version {n}")).replace("{n}",'<span class="num">'+versionName()+'</span>')+'</p>';
  return h;}

export {vProfile};
