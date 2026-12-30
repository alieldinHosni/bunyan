/* Bunyan — the workout as a list (3.72)
   The same live workout as the one-exercise view (js/ui/views/session.js vLogger), all on
   one page: every exercise with its picture and how much of it is done, the one being
   done opened into a table. The two views share everything but the drawing: the exercise
   open here is V.logIdx, the row being done is the same V.draft in the same two fields
   (in_w, in_r), and every control is one the handlers already answer. So a workout can
   change view at any moment with nothing lost, and neither can say something the other
   does not.

   The look is the one-exercise view's (owner, 26 Dec: "from the same spirit"): its header, no
   card round each exercise, large numbers, the sets as dots until an exercise is open. The
   switch between the two is the first line of ⋯.

   What is this view's own: a row still to do takes numbers ahead of time (entry.pre, by
   working set; actions.js syncDraft reads them when the row's turn comes), and an exercise can
   be folded shut (V.lvShut).

   listOn(a): which view this workout is in: the one picked in it (a.view), else the
   profile's last choice (S.prefs.wkview); a workout with nothing in it yet is a list.
   vList(a,H): the page. H is what it borrows from views/session.js. */
import {t, tm} from "../i18n/dict.js";
import {exMedia, isUnilateral, muscleOfEntry, thumb} from "../data/exercises.js";
import {bwShare, dbTotal, prevPerf, sessionVolume} from "../engine/formulas.js";
import {isActivity} from "../data/activities.js";
import {exName} from "../i18n/exnames.js";
import {S} from "../state.js";
import {toDisp, wUnit} from "../units.js";
import {esc, fmtN, num} from "../util.js";
import {V} from "./view.js";
import {glyph} from "./glyphs.js";
import {hb} from "./haptic.js";
import {isReduced} from "./motion.js";
import {goBtn} from "./plate.js";

function listOn(a){
  if(!a)return false;
  if(!a.entries.length)return true;
  return (a.view||(S.prefs&&S.prefs.wkview)||"focus")==="list";}

/* The workout so far, over the exercises. A tap opens the live stats. */
function strip(a,H){
  var done=0,all=0;
  a.entries.forEach(function(e){if(isActivity(e.name))return;H.rowPlan(e).forEach(function(r){if(r.wu)return;all++;if(r.done)done++;});});
  var one=function(v,l,k){return '<span class="wkl-s"><b class="num"'+(k||'')+' dir="ltr">'+v+'</b><small>'+esc(l)+'</small></span>';};
  return '<button class="wkl-sum" data-k="lvsum" data-sheet="lstats" aria-label="'+esc(t("Live stats"))+'">'
   +(a.past?'':one(H.mmss(H.clock.ms/1000),t("Duration"),' id="lvDur"'))
   +one(fmtN(toDisp(Math.round(sessionVolume(a)))),wUnit())
   +one(done+(all?'<i>/'+all+'</i>':''),t("sets"))+'</button>';}
/* A folded exercise's sets, as dots: the ones done filled. */
function dots(dn,rows){
  var h='';for(var i=0;i<Math.min(rows,10);i++)h+='<i'+(i<dn?' class="did"':'')+'></i>';
  return '<span class="wkl-dots" role="img" aria-label="'+esc(dn+" "+t("of")+" "+rows+" "+t("done"))+'">'+h+'</span>';}

/* ---- the open exercise's table ----------------------------------------------------- */
function field(id,k,val,lbl,o){
  return '<input class="wkl-in num'+(o.sg?' sg':'')+'" '+id+' type="number" inputmode="'+(k==="w"?'decimal':'numeric')+'" step="any" min="0" enterkeyhint="done" '
   +(o.ph!=null?'placeholder="'+o.ph+'" ':'')+'value="'+val+'" aria-label="'+esc(lbl)+'"'+(o.dis?' disabled':'')+'>';}
/* What that set was last time: the column beside it says the unit. */
function lastText(x,timed){
  return timed?'<span class="num">'+num(x.r)+'</span>':'<span class="num" dir="ltr">'+(num(x.w)?toDisp(x.w)+' × ':'× ')+num(x.r)+'</span>';}
function table(e,plan,active,o,H){
  var timed=o.timed,secs=timed||o.loaded,p=prevPerf(e.name),was=p&&p.sets?p.sets.filter(function(x){return !x.wu;}):[];
  var med=exMedia(e.name),wl=bwShare(e.name)>0?t("Added weight"):t("Weight"),rl=secs?t("Duration"):t("Reps");
  var hold=S.active.hold&&S.active.hold.x===V.logIdx;
  var h='<div class="wkl-t'+(timed?' one':'')+'" data-k="lvt" role="table" aria-label="'+esc(t("Sets"))+'">'
   +'<div class="wkl-r wkl-h" role="row"><span role="columnheader" aria-label="'+esc(t("Set"))+'">#</span><span role="columnheader">'+esc(t("Last time"))+'</span>'
   +(timed?'':'<span role="columnheader">'+(bwShare(e.name)>0?'+':'')+esc(wUnit())+'</span>')
   +'<span role="columnheader">'+esc(secs?t("sec"):t("Reps"))+'</span><span></span></div>';
  plan.forEach(function(r){
    var lbl=r.wu?t("Warm-up"):t("Set")+' '+r.n,k='set:'+r.i;
    if(r.done&&V.askDel&&V.askDel.x===V.logIdx&&V.askDel.i===r.i){
      h+='<div class="wsr ask" role="row" data-k="'+k+'"><span>'+esc(r.wu?t("Delete warm-up?"):t("Delete set {n}?").replace("{n}",r.n))+'</span>'
       +hb('<button class="del" data-delok="'+r.i+'">'+esc(t("Delete"))+'</button>')+'<button class="keep" data-delno="1">'+esc(t("Cancel"))+'</button></div>';
      return;}
    var now=r.i===active,ps=r.wu?null:was[r.n-1],pre=!r.wu&&(e.pre||{})[r.n]||{},w="",rp,tick;
    if(r.done){
      if(!timed)w=field('data-setidx="'+r.i+'" data-k="w"',"w",toDisp(r.set.w),lbl+", "+wl+" "+wUnit(),{});
      rp=field('data-setidx="'+r.i+'" data-k="r"',"r",num(r.set.r),lbl+", "+rl,{});
      tick='<button class="wtick" data-unlog="'+r.i+'" aria-label="'+esc(t("Undo set")+" "+lbl)+'">'+glyph("check")+'</button>';}
    else if(now){
      if(!timed)w=field('id="in_w"',"w",toDisp(V.draft.w),lbl+", "+wl+", "+wUnit()+(V.draftSg?", "+t("suggested"):""),{sg:V.draftSg,dis:hold});
      rp=field('id="in_r"',"r",num(V.draft.r),lbl+", "+rl+(V.draftSg?", "+t("suggested"):""),{sg:V.draftSg,dis:hold});
      /* A set held for seconds is counted by its own button under the table. */
      tick=secs&&!r.wu&&!S.active.past?'<span class="wtick cur" aria-hidden="true"></span>'
        :hb('<button class="wtick go" data-logset="1" aria-label="'+esc(r.wu?t("Log warm-up"):t("Complete set")+" "+r.n)+'">'+glyph("check")+'</button>');}
    else if(r.wu){if(!timed)w='<span class="wkl-p">–</span>';rp='<span class="wkl-p">–</span>';tick='<span class="wtick off" aria-hidden="true"></span>';}
    else{
      /* Still to do: what it will start from, faint, until a number is typed ahead. A queued
         warm-up keeps its own weights, so it takes none. */
      if(!timed)w=field('id="pre_w_'+r.i+'" data-prei="'+r.n+'" data-pk="w"',"w",pre.w!=null?toDisp(pre.w):"",lbl+", "+wl+" "+wUnit(),{ph:o.wuNow?"–":toDisp(V.draft.w)});
      rp=field('id="pre_r_'+r.i+'" data-prei="'+r.n+'" data-pk="r"',"r",pre.r!=null?pre.r:"",lbl+", "+rl,{ph:o.wuNow?"–":num(V.draft.r)});
      tick='<span class="wtick off" aria-hidden="true"></span>';}
    h+='<div class="wkl-r'+(r.done?' did':now?' on':'')+(r.done&&V.fresh===r.i?' fresh':'')+'" role="row" data-k="'+k+'">'
     +'<span class="wkl-n">'+(r.wu?'<span class="wub" role="img" aria-label="'+esc(t("Warm-up"))+'">W</span>':'<span class="num">'+r.n+'</span>')+'</span>'
     +'<span class="wkl-p">'+(ps?lastText(ps,timed):'–')+'</span>'+w+rp+tick+'</div>';});
  h+='</div>';
  var last=plan.length-1;
  h+='<div class="wkl-rows" data-k="lvrows"><button data-addrow="1">'+glyph("plus")+'<span>'+esc(t("Add a set"))+'</span></button>'
   +(plan.length>1?'<button class="off" data-delset="'+last+'">'+glyph("minus")+'<span>'+esc(t("Remove a set"))+'</span></button>':'')+'</div>';
  /* How a dumbbell's weight reads, as the one-exercise view says over its field. */
  if(!timed&&med&&med.e==="Dumbbell")h+='<p class="wkl-note" data-k="lvdb">'+esc(t("Weight")+" · "+t(dbTotal()&&!isUnilateral(e.name)?"both together":"per hand"))+'</p>';
  return h;}

/* What there is to say before the first set, where it is read: today's weight against last time, then the notes (a pain
   flag, the plan's own words), opening the rest. */
function sayRow(e,H,n){
  /* It hurt: only that is said. */
  var s=n&&n.pain?"":H.say(e),h=s?'<p class="wkl-say" data-k="lvsay">'+glyph("spark")+'<span>'+s+'</span></p>':"";
  if(n&&n.html)h+='<button class="wkl-say nt'+(n.pain?' pain':'')+'" data-k="fwnote" data-sheet="fwnotes">'+glyph(n.pain?"plaster":"msg")+'<span>'+esc(t(n.pain?"It hurt recently. See what to do":"Notes for today"))+'</span><span class="ico ico-chev" aria-hidden="true"></span></button>';
  return h;}
function openBody(a,e,H,n){
  if(isActivity(e.name))return '<div class="wkl-b wb" data-k="lvb">'+sayRow(e,H,n)+H.actBody()+'</div>';
  var o=H.kind(e),plan=H.rowPlan(e),active=e.sets.length<plan.length?e.sets.length:-1,row=active>=0?plan[active]:null;
  o.wuNow=!!(row&&row.wu);
  var work=plan.filter(function(r){return !r.wu;}).length;
  /* How to do it, the reserve and the tempo are behind the picture; replacing it, its rest and
     skipping it are in ⋯; what there is to say about it is behind ⓘ, as in the other view. */
  return '<div class="wkl-b wb" data-k="lvb">'+sayRow(e,H,n)+H.cue(row)
   +table(e,plan,active,o,H)
   +(row&&!row.wu?H.plates(e,o.timed):'')
   +(H.rpeAsk(e,work)||(row&&(o.timed||o.loaded)&&!row.wu&&!a.past?H.logControl(e,row,true):''))
   +'</div>';}

/* ---- the page ------------------------------------------------------------------------ */
function vList(a,H){
  if(!a.entries.length)
    return '<div class="wkl wb"><div class="wkl-0" data-k="lv0">'+H.figure()+'<h2>'+esc(t("What are you training?"))+'</h2>'
     +'<p>'+esc(t("Pick the exercises yourself, or let Bunyan pick from what has recovered."))+'</p>'
     +goBtn('data-addlive="1"',esc(t("Add exercises")))
     +'<button class="tlink" data-gen="1">'+esc(t("Make one from what's recovered"))+'</button></div></div>';
  var h='<div class="wkl wb">'+strip(a,H),left=0;
  a.entries.forEach(function(e,i){
    var rows=H.rowsFor(e),dn=Math.min(rows,e.sets.length),cur=i===V.logIdx,open=cur&&!V.lvShut,fin=dn>=rows,sp=H.spot(a.entries,i),nm=exName(e.name),n=open?H.notes(e):null;
    if(!fin)left++;
    var about='data-exdetail="'+esc(e.name)+'"'+H.tempo(e)+' aria-label="'+esc(t("About {ex}").replace("{ex}",nm))+'"';
    h+='<section class="wkl-x'+(open?' open':'')+(fin?' fin':'')+[""," ss ss1"," ss ss2"," ss ss3"][sp]+'" data-k="lvx:'+i+':'+esc(e.name)+'">'
     /* Done together (owner, 30 Dec: "so we can understand they are supersets"): one frame round them, headed once, a link
        between their pictures. */
     +(sp===1?'<p class="wkl-ss">'+glyph("swap")+'<b>'+esc(t("Superset"))+'</b><span>'+esc(t("back to back, then rest"))+'</span></p>':'')
     /* A folded row is one thing to tap, picture and all: it opens. Open, the picture and ⓘ are the exercise's page. */
     +'<div class="wkl-xh"><button class="wkl-pic" '+(open?about:'data-lvopen="'+i+'" tabindex="-1" aria-hidden="true"')+'>'+thumb(e.name,56,true)+'</button>'
     +'<button class="wkl-go" data-lvopen="'+i+'" aria-expanded="'+open+'"><b>'+esc(nm)+'</b>'
     +'<small>'+(open?H.ask(e):esc(tm(muscleOfEntry(e)).trim())+(fin?'':dots(dn,rows)))+'</small></button>'
     /* Beside what is asked, under the name: the name has the same room open and folded. */
     +(open?'<span class="wkl-ms">':'')+(open?'<button class="wkl-m" data-k="lvi" '+about+'>'+glyph("info")+'</button>':'')
     +(fin&&!open?'<span class="wkl-ok" role="img" aria-label="'+esc(t("Done"))+'">'+glyph("check")+'</span>':'')
     +(open?'<button class="wkl-m" data-lvmore="'+i+'" aria-label="'+esc(t("More")+": "+nm)+'">'+glyph("more")+'</button></span>':'')+'</div>'
     +(open?openBody(a,e,H,n):'')+'</section>';});
  /* Every set done: finishing is the next thing. Before that it is a quiet line. */
  h+='<div class="wkl-end" data-k="lvend"><button class="tlink wkl-add" data-addlive="1">'+esc(t("Add exercises"))+'</button>'
   +(left?'<button class="tlink" data-sessfinish="1">'+esc(t("Finish workout"))+'</button>':goBtn('data-sessfinish="1"',esc(t("Finish workout")),"check"))+'</div>';
  var rest=H.rest();
  if(rest)h+='<div class="wkdock" data-k="lvdock">'+rest+'</div>';
  return h+'</div>';}

/* The exercise being done, brought under the header when it is off the screen: on coming to
   the list, or picking the one already open. Opening and closing keep their own place
   (motion.js glideRows). */
function showRow(i){
  var r=document.querySelectorAll("#app .wkl-x")[i],hd=document.querySelector("#app .ss-top");if(!r)return;
  var top=(hd?hd.getBoundingClientRect().bottom:0)+8,y=r.getBoundingClientRect().top;
  if(y<top-1||y>window.innerHeight*0.6)window.scrollBy({top:y-top,behavior:isReduced()?"auto":"smooth"});}

export {listOn, showRow, vList};
