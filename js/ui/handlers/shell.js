/* Bunyan — app shell
   Moving around the app and answering sheets: the dock and the section switches, the
   confirm and name prompts, closing a sheet, back, any sheet opened by name, and the
   date bar Food, Training and Progress share. */
import {t} from "../../i18n/dict.js";
import {today} from "../../util.js";
import {S, saveDB} from "../../state.js";
import {featOn} from "../../engine/feat.js";
import {isTrainer} from "../../engine/role.js";
import {teamLib} from "../views/profile.js";
import {seeNotes} from "../views/pcheck.js";
import {ACT, closeSheet, openSheet, runAct, val} from "../actions.js";
import {shiftDay} from "../datebar.js";
import {slideTab} from "../exswipe.js";
import {goBack, pushNav, resetNav} from "../nav.js";
import {render} from "../render.js";
import {toast, V} from "../view.js";
import {requestCloseSheet, toPlan} from "./common.js";
import {has, key, on} from "./registry.js";

/* What this module answers. app.js calls register() once, at boot, in the order
   the branches are tried in (see registry.js). */
function register(){
  ACT.dropsheet=function(){closeSheet();};
  on(function(D,el){return D.stop!==undefined&&!el.matches("button");},function(D,el,ev,cx){
    if(cx.typingAsk&&!/^(askv|np_n|nx_n)$/.test(ev.target.id))document.activeElement.blur();
    return;});
  has("close",function(D,el,ev,cx){
    if(cx.typingAsk&&!el.matches("button")){document.activeElement.blur();return;}
    requestCloseSheet();return;});
  /* Cancelling the discard prompt has to give the half-typed food back, otherwise
     "Cancel" would throw away exactly what it promised to keep. */
  has("restore",function(){var kp=(V.sd||{}).back||{};openSheet("manual",kp);return;});
  has("askok",function(){
    var ao=V.sd||{},av=val("askv");
    if(ao.required!==false&&!String(av).trim()){toast(t("Enter something first."));return;}
    runAct(ao.act,av);return;});
  has("confirmok",function(){runAct((V.sd||{}).act,true);return;});
  has("confirmalt",function(){runAct((V.sd||{}).altact,true);return;});
  has("confirmmid",function(){runAct((V.sd||{}).midact,true);return;});
  /* A tab is a change of place, not a step deeper, so it starts a fresh trail. */
  /* A tab tap is a fresh start: the top of the page, and Food on today — a past
     date left selected from earlier was where a meal logged later could land. */
  /* The bell: the coach's page, one step in from wherever it is asked for; back returns. An old button that opened the
     Coach tab (a chat message kept from before, an answer) opens it the same way. */
  function bell(){if(V.sheet)closeSheet();V.coach=false;if(V.tab==="coach"){V.advall=false;render();return;}
    pushNav();V.assess=false;V.pcheck=false;V.chat=false;V.advall=false;V.tab="coach";if(featOn("coach")&&seeNotes())saveDB();render();window.scrollTo(0,0);}
  key("bell",bell);
  key("tab",function(D){if(D.tab==="coach"){bell();return;}
    if(D.tab==="team"){resetNav();V.assess=false;V.chat=false;V.pset=false;V.phist=false;V.tab="profile";V.team={p:isTrainer()?"people":"mine"};render();window.scrollTo(0,0);teamLib(function(){render();});return;}resetNav();var tb=D.tab==="home"?"train":D.tab==="progress"?"profile":D.tab,same=V.tab===tb,top=same&&V.train==="days"&&!V.fplan&&!V.meal&&!V.smeal&&!V.phist&&!V.pslot&&!V.pimport&&!V.chat;
    /* The plan pages included: a tab lands on its own page (owner, 3 Nov). */
    /* With a workout running, Training is its page with the workout bar, as the ⌄ leaves it
       (owner, 21 Dec); the bar or Resume goes back in. */
    V.tab=tb;V.train=tb==="train"&&S.active?"hub":"days";V.fplan=V.fpick=null;V.tgedit=false;V.meal=null;V.team=null;V.smeal=null;V.pslot=null;V.pimport=false;V.chat=false;V.advall=false;V.phist=false;V.pset=false;V.ptab="overview";V.dnavDir=0;V.assess=false;V.pcheck=false;
    /* Tapping a tab while already at its top goes back to its first view. */
    if(tb==="train"&&top)V.tdate=null;
    if(tb==="food"&&top)V.fdate=null;
    if(tb==="food"&&!same)V.fdate=null;
    render();if(!same)window.scrollTo(0,0);return;});
  /* Same reset as a tab tap: it is the same kind of move. Without V.train it landed
     on the Train tab still showing whatever sub-view was open, with an empty stack
     behind it — a day view whose back arrow now correctly hides, and nothing to
     return to but the tab bar. */
  key("go",function(D){resetNav();V.tab=D.go;V.train="days";V.fplan=null;V.meal=null;V.team=null;V.smeal=null;V.pslot=null;V.pimport=false;V.chat=false;V.phist=false;V.pset=false;V.ptab="overview";V.assess=false;V.pcheck=false;render();return;});
  /* Settings → Test haptics: the press has already ticked (app.js); nothing else to do. */
  key("hapttest",function(){return;});
  /* The person at the top of a page: the same place as the dock's Profile. */
  key("prof",function(){resetNav();V.pset=V.phist=false;V.ptab="overview";V.team=null;V.tab="profile";V.train="days";render();window.scrollTo(0,0);return;});
  /* Food's old sections: today is the Food page; the plan, targets and foods of your
     own are planned in Coach → Nutrition. */
  key("fsec",function(D){if(D.fsec==="today"){if(V.sheet)closeSheet();resetNav();V.tab="food";V.fdate=null;V.train="days";
      V.meal=null;V.team=null;V.smeal=null;V.pslot=null;V.pimport=false;V.chat=false;V.assess=false;V.pcheck=false;render();window.scrollTo(0,0);return;}
    toPlan("food",D.fsec==="foods"?"foods":D.fsec==="targets"?"targets":"plan");return;});
  /* Links into planning from elsewhere (a coach's answer, a finding): the old section
     names still arrive and land on the new places (toPlan). */
  on(function(D){return D.csec||D.ctsub||D.cfsub;},function(D){toPlan(D.csec||(D.ctsub?"train":D.cfsub?"food":null),D.ctsub||D.cfsub);return;});
  /* The plan pages themselves: from Training's or Food's own page one step in, and on the
     plan page the segment between its parts (no new step; the content slides, render.js). */
  has("tplan",function(D){if(V.sheet)closeSheet();
    if(V.tab!=="train"||V.train!=="plan"){if(V.tab!=="train"){resetNav();V.tab="train";}pushNav();V.train="plan";V.tplan=D.tplan||"program";render();window.scrollTo(0,0);return;}
    if(slideTab("tplan",D.tplan||"program"))return;
    V.tplan=D.tplan||"program";render();return;});
  has("fplan",function(D){if(V.sheet)closeSheet();V.tgedit=false;
    /* My foods is a page one step in from the plan, not one of its tabs. */
    if(V.tab!=="food"||!V.fplan||V.smeal||V.pslot||V.pimport){if(V.tab!=="food"){resetNav();V.tab="food";}pushNav();V.smeal=null;V.pslot=null;V.pimport=false;V.fplan=D.fplan||"plan";render();window.scrollTo(0,0);return;}
    /* The meal plan and My foods are two pages now, one in from the other. */
    if((D.fplan||"plan")!==V.fplan){pushNav();V.fplan=D.fplan||"plan";render();window.scrollTo(0,0);}return;});
  key("reorder",function(D){V.reorder=V.reorder===D.reorder?null:D.reorder;if(V.sheet)closeSheet();render();return;});
  /* Train's old sections: today is the Training page; the program and the others are
     planned in Coach → Training. */
  key("tsec",function(D){if(D.tsec==="today"){if(V.sheet)closeSheet();resetNav();V.tab="train";V.train="days";V.tdate=null;
      V.meal=null;V.team=null;V.smeal=null;V.assess=false;V.pcheck=false;render();window.scrollTo(0,0);return;}
    toPlan("train",D.tsec==="explore"?"programs":"program");return;});
  /* Every back affordance in the app comes through here, so none of them can drift
     to a destination of its own. Discarding a session is now part of going back
     rather than a separate link. */
  has("back",function(){goBack();return;});
  key("sheet",function(D){openSheet(D.sheet);return;});


  /* ---- date bar, both screens ----------------------------------------------
     One set of handlers for the one component in js/ui/datebar.js. Progress and Food
     previously had their own, and the copies had drifted: Progress's day arithmetic
     omitted the timezone correction, so east of UTC "previous day" skipped one.
     Which day a screen owns is the only thing that differs, so that is the only thing
     these branches branch on. Food stores null for today because curDate() treats null
     as "follow the clock", which keeps the tab correct across midnight. */
  /* Train has its own day too, and is the one screen that looks ahead: it shows what
     the plan holds for tomorrow and after. Food and Progress stop at today. */
  function dbGet(){ return V.tab==="food"?(V.fdate||today()):V.tab==="train"?(V.tdate||today()):(V.pdate||today()); }
  function dbSet(iso){
    if(iso>today()&&V.tab!=="train")return;      /* no logging into the future */
    var was=dbGet();
    V.dnavDir=iso>was?1:iso<was?-1:0;
    if(V.tab==="food")V.fdate=(iso===today())?null:iso;
    else if(V.tab==="train")V.tdate=(iso===today())?null:iso;
    else V.pdate=iso;
  }
  function calOpen(on){
    if(V.tab==="food")V.fcal=on; else if(V.tab==="train")V.tcal=on; else V.pcal=on;}
  function calIsOpen(){return V.tab==="food"?V.fcal:V.tab==="train"?V.tcal:V.pcal;}
  /* A day card on Train moves the date navigator to that day. */
  key("tday",function(D){dbSet(D.tday);calOpen(false);render();window.scrollTo(0,0);return;});
  has("dday",function(D){
    dbSet(+D.dday===0?today():shiftDay(dbGet(),+D.dday));
    render();return;});
  has("dopen",function(D){
    calOpen(!calIsOpen());
    V.cal=0;render();return;});
  has("dmonth",function(D){V.cal+= +D.dmonth;render();return;});
  key("dpick",function(D){
    dbSet(D.dpick);
    /* Training's week rail follows the day picked in its month. */
    if(V.tab==="train")V.twkBase=null;
    calOpen(false);
    render();return;});}

export {register};
