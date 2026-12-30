/* Bunyan — profile
   Profile, opened from the person at the top of Training: who this is, what is left to set, twelve
   weeks of training and the ways into what is kept; and Settings, its own page behind the gear
   (V.pset).
   Every row opens a sheet (js/ui/settings.js) and says what is set there now, so the
   page reads as a summary before anything is opened. */
import {cloudOn, me, signedIn} from "../../engine/cloud.js";
import {t, tu} from "../../i18n/dict.js";
import {goalOf} from "../../data/goals.js";
import {lastWeight} from "../../engine/formulas.js";
import {curProfile, PROFILES, S, split} from "../../state.js";
import {friends} from "../../engine/share.js";
import {fmtW, wUnit} from "../../units.js";
import {esc, fmtN, num} from "../../util.js";
import {remindSet, setupCard} from "../youpage.js";
import {seg, V} from "../view.js";
import {milestones, nutrition, plannedDays, rateOf, streaks, strengthIndex, weekRun} from "../../engine/stats.js";
import {paceSays} from "../road.js";
import {forecast, goalRing} from "../../engine/forecast.js";
import {doorOf, range, vDoor, vHistory} from "./progress.js";
import {wdName, weekOrder, weekStart} from "../../engine/schedule.js";
import {versionName} from "../../version.js";
import {themeName, themeOf} from "../theme.js";
import {glyph} from "../glyphs.js";
import {state as smartState} from "../smartcoach.js";
import {avatar, backupState, learnState, memCount} from "../settings.js";
import {backArrow} from "../nav.js";
import {hasTeam, isTrainer, teamInDock, teamNews, ledBy} from "../../engine/role.js";
import {simple} from "../../engine/feat.js";
import {featOn, useOf, usesFood, usesTrain} from "../../engine/feat.js";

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
/* Someone's plan, in their workspace (js/ui/studio.js), loaded with the pages above. */
function vWork(again){if(TM)return TM.studioHome();teamLib(function(){again();});return '<div class="fs tm" data-k="tmwait"></div>';}
function workTag(h){return TM&&(V.assess||h.indexOf('data-k="studio"')<0)?TM.studioTag()+h:h;}
function teamLine(){var l=S.helpers||[],h=l[0];if(!h)return t("Send your progress on WhatsApp, for free");
  var w=l.filter(function(x){return x.wait;})[0];if(w)return t(w.wait.ch.length?"{x} suggests a change":"{x} sent you a message").replace("{x}",w.to);
  return t("Shared with {x}").replace("{x}",l.map(function(x){return x.to;}).join(", "));}
function peopleLine(){var l=S.people||[],x=teamNews();
  return x?t("New from {x}").replace("{x}",x.name||t("Someone")):l.length>1?t("{n} trainees").replace("{n}",l.length):l.length?l[0].name||t("Someone"):t("Add a trainee");}
/* ---- Profile --------------------------------------------------------------------------
   5.08, owner, 28 Dec: Progress and Profile in one, in the dock. Built as Food's page is: one picture at the centre (the
   person, their goal the ring round them: engine/goalring.js), three figures since they began, and round doors, one page
   each (views/progress.js). Training and Food say today and this week; this page the long run, so nothing is said twice.
   Then what is theirs alone: the assessment, their details, the awards, who they share with. Settings behind the gear. */
function kgs(w){return fmtW(w);}
function ringLine(r){
  var b=function(x){return '<b>'+esc(x)+'</b>';},f=function(s,o){return esc(t(s)).replace(/\{(\w)\}/g,function(m,k){return o[k]!=null?o[k]:m;});};
  if(r.k==="there")return f("You reached {w}",{w:b(kgs(r.goal))});
  if(r.k==="away")return f(r.up?"{w} above where you started":"{w} below where you started",{w:b(kgs(r.by))});
  if(r.k==="setgoal")return b(t("Set a goal weight"));
  if(r.k==="goal"){var l=[];if(r.done>=.1)l.push(f(r.down?"{w} down":"{w} up",{w:b(kgs(r.done))}));l.push(f("{w} to go",{w:b(kgs(r.left))}));
    if(r.says)l.push(esc(r.says));return l.join(" · ");}
  if(r.k==="days")return r.n?f(r.n===1?"{n} day of protein in a row, {m} is next":"{n} days of protein in a row, {m} is next",{n:b(fmtN(r.n)),m:b(fmtN(r.next))}):f("Reach your protein {m} days in a row",{m:b(fmtN(r.next))});
  return r.n?f(r.n===1?"{n} week kept, {m} is next":"{n} weeks kept, {m} is next",{n:b(fmtN(r.n)),m:b(fmtN(r.next))}):f("Keep your plan {m} weeks in a row",{m:b(fmtN(r.next))});}
function doors(){
  var l=[],si=usesTrain()?strengthIndex(range()):null,kg=lastWeight()||num((S.profile||{}).weight),nu=usesFood()?nutrition(range()):null;
  if(usesTrain())l.push(["strength","dumbbell",t("Strength"),si&&si.pct!=null?(si.pct>0?"+":si.pct<0?"\u2212":"\u00b1")+Math.abs(Math.round(si.pct))+"%":t("Your lifts"),si&&si.pct>=.5]);
  l.push(["body","scale",t("Body"),kg?fmtW(kg):t("Weight, photos")]);
  if(usesFood())l.push(["eating","bowl",t("Eating"),nu&&nu.count?fmtN(nu.avg.kcal)+tu(" kcal"):t("Your average")]);
  return '<div class="pv-doors n'+l.length+'">'+l.map(function(d){
    return '<button class="pv-door-b" data-ptab="'+d[0]+'"><span class="pv-door-c" aria-hidden="true">'+glyph(d[1])+'</span><b>'+esc(d[2])+'</b><small'+(d[4]?' class="ok"':'')+'><bdi>'+esc(d[3])+'</bdi></small></button>';}).join("")+'</div>';}
function vProfile(){
  if(V.team){if(TM)return TM.page();return '<div class="fs tm" data-k="tmwait"><div class="dhead">'+backArrow()+'</div></div>';}
  if(V.pset)return vSettings();
  if(V.phist)return vHistory();
  if(doorOf())return vDoor();
  var p=S.profile,pf=curProfile(),tr=usesTrain();
  /* The name every profile starts with is a word, not a name: said in the language on
     screen, and the card offers to set a real one. */
  var unnamed=!pf.name||pf.name==="Me",name=unnamed?t("Me"):pf.name,kg=lastWeight()||p.weight;
  var h='<div class="phead mid" data-k="phead-profile"><button class="phead-ic" '+(tr?'data-share="1"':'data-team="mine"')+' aria-label="'+esc(t(tr?"Share my progress":"Personal trainer"))+'">'+glyph("share")+'</button>'
   +'<h1 class="phead-t">'+esc(t("Profile"))+'</h1><span class="phead-acts"><button class="phead-ic" data-pset="1" aria-label="'+esc(t("Settings"))+'">'+glyph("gear")+'</button></span></div>';
  /* The person, the ring, the name, and the one line that says what the ring is. */
  var r=goalRing(),C=2*Math.PI*100;
  h+='<section class="pv"><button class="pv-ring" data-sheet="set_avatar" aria-label="'+esc(t("Profile picture")+": "+t(p.photo?"your photo. Change it":"your initial. Add a photo"))+'">'
   +'<svg viewBox="0 0 216 216" aria-hidden="true" focusable="false"><circle cx="108" cy="108" r="100"/>'+(r.pct>.005?'<circle class="v" cx="108" cy="108" r="100" stroke-dasharray="'+(C*r.pct).toFixed(1)+' '+C.toFixed(1)+'"/>':'')+'</svg>'
   +'<span class="pv-pic pmono">'+avatar(name,"",true)+'</span>'+(p.photo?'':'<span class="pv-cam" aria-hidden="true">'+glyph("camera")+'</span>')+'</button>'
   +'<button class="pv-name" data-renameprofile="1" aria-label="'+esc(unnamed?t("Add your name"):t("Change your name")+": "+name)+'">'+esc(unnamed?t("Add your name"):name)+'</button>';
  /* When, in the same words as Body and the coach's road. */
  if(r.date&&!simple())r.says=paceSays(forecast(),1);
  h+=/^(goal|away|there|setgoal)$/.test(r.k)?'<button class="pv-line" '+(r.k==="setgoal"?'data-sheet="wgoal"':'data-ptab="body"')+'>'+ringLine(r)+'</button>':'<p class="pv-line">'+ringLine(r)+'</p>';
  /* Since they began. */
  var AW='data-ptab="awards"',ms=milestones({lose:-1,gain:1}[rateOf(p.goal)[0]]||0).earned.length,wk=weekRun().weeks,fig=function(n,l,to){var x='<b class="num" data-count-to="'+n+'">'+fmtN(n)+'</b><span>'+esc(l)+'</span>';return to?'<button '+to+'>'+x+'</button>':'<div>'+x+'</div>';};
  h+='<div class="pv-figs">'+(tr?fig(S.sessions.length,t(S.sessions.length===1?"Workout":"Workouts"),'data-phist="1"')+fig(wk,t(wk===1?"Week kept":"Weeks kept"),AW):fig(foodDays(),t("Days logged"))+fig(streaks().protein,t("Protein streak")))+fig(ms,t(ms===1?"Star":"Stars"),AW)+'</div>'
   +doors()+'</section>';
  /* What is still missing, one thing at a time, only until it is there. */
  var you=[];if(p.age)you.push(p.age+" "+t("yrs"));if(p.height)you.push(p.height+" "+t("cm"));if(kg)you.push(fmtW(kg));
  var mine=(S.helpers||[]).length,ppl=S.people||[],fr=tr?Object.keys(friends()).length:0;
  h+='<div class="pnls prof"><section class="pnl sg"><div class="sg-list">'
   +prow('data-setup="1"',"clipboard",t("My assessment"),S.onboarded?[t(goalOf(p.goal).label),tr&&split()?t("{n} days a week").replace("{n}",plannedDays()):""].filter(Boolean).join(" · "):t("Your goal, body, week and food"))
   +prow('data-sheet="set_you"',"person",t("Your details"),you.length?you.join(" · "):t("Add your age, height and weight"))
   +(prow('data-ptab="awards"',"medal",t("Awards and months"),ms?t(ms===1?"1 star so far":"{n} stars so far").replace("{n}",ms):t("Your first star is close")))
   +(fr?prow('data-coach="1"',"eye",t("Friends I follow"),fr+" "+t("shared with you")):"")
   +prow('data-team="mine"',"people",t("Personal trainer"),teamLine())
   /* Last, and always here (owner, 30 Dec), in the dock or not: their trainees, for who has none yet too; or how to become a trainer. */
   +(isTrainer()?prow('data-team="people"',"clipboard",t("Trainee"),peopleLine()):prow('data-betrainer="1"',"clipboard",t("I am a trainer"),t("Guide your trainees from here")))
   +'</div></section>'+setupCard()+'</div>';
  return h;}

/* ---- Settings ------------------------------------------------------------------------
   5.07 (owner, 28 Dec: "more organized so the user can easily find what should be found easily", then "add whatever
   makes sense, remove whatever has no use"). One place for one thing: what is on Profile (name, picture, details,
   sharing) is not here again; what is changed often is changed on the row itself; what belongs together opens
   together. Four groups, in the order they are wanted: what you do, the app, the coach, your data. */
function prowc(gl,name,sub,ctl){
  return '<div class="srow srow-c"><span class="gtile">'+glyph(gl)+'</span><span class="srow-t"><span class="srow-n">'+esc(name)+'</span>'
   +(sub?'<span class="srow-s">'+esc(sub)+'</span>':'')+'</span>'+ctl+'</div>';}
function vSettings(){
  var tr=usesTrain(),fo=usesFood(),g=S.goals,pref=S.prefs,plain=simple(),bk=backupState(),pf=curProfile(),dark=S.theme!=="light";
  var h='<div class="phead mid" data-k="phead-settings">'+(backArrow()||'<span></span>')+'<h1 class="phead-t">'+esc(t("Settings"))+'</h1><span class="phead-acts"></span></div><div class="pnls prof">';
  h+=group(t(tr&&fo?"Training and food":tr?"Training":"Food"),
     prow('data-sheet="set_use"',"sliders",t("What I use Bunyan for"),t({both:"Training and food",train:"Training only",food:"Food only"}[useOf()])+(plain?" · "+t("Simple mode"):""))
    +(tr?prow('data-sheet="set_training"',"clock",t("Workout settings"),t("Rest timer, warm-up, effort"))
      +prow('data-sheet="gear"',"dumbbell",t("My equipment"),S.gear&&S.gear.length?((S.kit?!S.kit.length:S.gear.join()==="Bodyweight")?t("Body weight only"):(S.kit||S.gear).length+" "+t("selected")):t("Full gym")):'')
    +(fo?prow('data-sheet="set_food"',"bowl",t("Food"),fmtN(g.kcal)+tu(" kcal")+" · "+t((pref.meals||4)===1?"1 meal":"{n} meals").replace("{n}",pref.meals||4),"",macroRing(g)):'')
    +(tr?prow('data-sheet="set_remind"',"calendar",t("Workout reminders"),remindSet()||t("Not set yet")):''));
  h+=group(t("App"),
     prowc("letter",t("Language"),"",seg({items:[["en","English"],["ar","العربية"]],value:pref.lang==="ar"?"ar":"en",attr:"setlang",label:t("Language"),key:"rowlang",soft:true}))
    +'<button class="srow" data-lookauto="1" role="switch" aria-checked="'+!!pref.autoLook+'"><span class="gtile">'+glyph("phone")+'</span><span class="srow-t"><span class="srow-n">'+esc(t("Light or dark like my phone"))+'</span></span><span class="tgl'+(pref.autoLook?' on':'')+'" aria-hidden="true"><i></i></span></button>'
    +'<button class="srow" data-lookmode="'+(dark?"light":"dark")+'" role="switch" aria-checked="'+dark+'"><span class="gtile">'+glyph("moon")+'</span><span class="srow-t"><span class="srow-n">'+esc(t("Dark mode"))+'</span></span>'
     +'<span class="tgl'+(dark?' on':'')+'" aria-hidden="true"><i></i></span></button>'
    +prow('data-sheet="set_app"',"drop",t("Look"),t(themeName(themeOf()))+" · "+t("icon and motion"),"",'<span class="pf-sw"><i></i></span>')
    /* Only for who has a trainer or trains someone (js/engine/role.js teamInDock). */
    +(hasTeam()?'<button class="srow" data-toggle="teamdock" role="switch" aria-checked="'+teamInDock()+'"><span class="gtile">'+glyph("people")+'</span><span class="srow-t"><span class="srow-n">'+esc(t(isTrainer()?"Trainee in the bottom bar":"Trainer in the bottom bar"))+'</span><span class="srow-s">'+esc(t("It is always in Profile too"))+'</span></span><span class="tgl'+(teamInDock()?' on':'')+'" aria-hidden="true"><i></i></span></button>':"")
    +prow('data-sheet="set_units"',"scale",t("Units and week"),t(wUnit()==="lb"?"Pounds (lb)":"Kilograms (kg)")+" · "+t("from {d}").replace("{d}",wdName(weekStart(),true))));
  /* What it keeps about the person, all of it in one sheet; the model on the phone, off until asked for. */
  if(featOn("coach")&&!ledBy()){var n=memCount();
    h+=group(t("Coach"),
       prow('data-sheet="set_knows"',"whistle",t("What the coach knows"),learnState()!==t("Nothing yet")?learnState():n?t(n===1?"1 thing":"{n} things").replace("{n}",n):t("Your notes, habits and chats"))
      +prow('data-sheet="set_smart"',"spark",t("Smart coach"),t(smartLabel())));}
  /* The backup says how old the last one is, in the caution colour when there has never
     been one or it is over a month old. */
  h+=group(t("Your data and help"),
     prow('data-sheet="set_data"',"archive",t("Backup and reset"),bk.s,bk.k==="warn"?"warn":"")
    +prow('data-sheet="recvplan"',"download",t("Add a shared plan"),t("Paste what someone sent you"))
    +prow('data-sheet="set_profiles"',"people",t("Profiles on this phone"),(pf.name&&pf.name!=="Me"?pf.name+" · ":"")+PROFILES.filter(function(q){return !q.work;}).length+" "+(PROFILES.filter(function(q){return !q.work;}).length===1?t("profile"):t("profiles")))
    /* The account, once there is a server for it (js/ui/cloudsheets.js). */
    +(cloudOn()?prow('data-sheet="account"',"lock",t("Account"),signedIn()?(me()||{}).name||"":t("Sign in to compare commitment")):"")
    +prow('data-sheet="about"',"question",t("Help and about"),t("Guide, privacy, version")));
  /* Which release this phone runs: what to read out when something looks wrong. */
  h+='<p class="pver">'+esc(t("Bunyan · version {n}")).replace("{n}",'<span class="num">'+versionName()+'</span>')+'</p></div>';
  return h;}

export {vWork, workTag, teamLib, vProfile};
