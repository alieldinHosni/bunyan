/* Bunyan — the workout as a list (3.72)
   The same live workout as the one-exercise view (js/ui/views/session.js vLogger), all on
   one page: every exercise with its picture and how much of it is done, the one being
   done opened into a table. The two views share everything but the drawing: the exercise
   open here is V.logIdx, the row being done is the same V.draft in the same two fields
   (in_w, in_r), and every control is one the handlers already answer. So a workout can
   change view at any moment with nothing lost, and neither can say something the other
   does not.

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
import {aimAt, isReduced} from "./motion.js";
import {restLabel, restOf} from "./lstats.js";

function listOn(a){
  if(!a)return false;
  if(!a.entries.length)return true;
  return (a.view||(S.prefs&&S.prefs.wkview)||"focus")==="list";}

/* The switch, drawn as what it leads to: rows for the list, one card for one exercise. */
function viewChip(to){
  var list=to==="list";
  return '<button class="rchip vchip" data-wkview="'+to+'" data-k="vchip" aria-label="'+esc(t(list?"Show every exercise":"Show one exercise at a time"))+'">'
   +'<svg class="gl" viewBox="0 0 24 24" aria-hidden="true">'+(list?'<path d="M4 6h3v3h-3zM4 15h3v3h-3zM11 7.5h9M11 16.5h9"/>'
     :'<rect x="5" y="4" width="14" height="16" rx="3"/><path d="M9 9h6M9 15h6"/>')+'</svg><span>'+esc(t(list?"List":"Focus"))+'</span></button>';}

/* The workout so far, held at the top with the header. A tap opens the live stats. */
function strip(a,H){
  var done=0,all=0;
  a.entries.forEach(function(e){if(isActivity(e.name))return;H.rowPlan(e).forEach(function(r){if(r.wu)return;all++;if(r.done)done++;});});
  return '<button class="wkl-sum" data-k="lvsum" data-sheet="lstats" aria-label="'+esc(t("Live stats"))+'">'
   +(a.past?'':'<span><small>'+esc(t("Duration"))+'</small><b class="num" id="lvDur" dir="ltr">'+H.mmss(H.clock.ms/1000)+'</b></span>')
   +'<span><small>'+esc(t("Volume"))+'</small><b><span class="num">'+fmtN(toDisp(Math.round(sessionVolume(a))))+'</span> <i>'+esc(wUnit())+'</i></b></span>'
   +'<span><small>'+esc(t("Sets"))+'</small><b class="num" dir="ltr">'+done+(all?'<i>/'+all+'</i>':'')+'</b></span></button>';}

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
  h+='<div class="wkl-rows" data-k="lvrows">'
   +(plan.length>1?'<button data-delset="'+last+'">'+glyph("minus")+'<span>'+esc(t("Remove a set"))+'</span></button>':'')
   +'<button data-addrow="1">'+glyph("plus")+'<span>'+esc(t("Add a set"))+'</span></button></div>';
  /* How a dumbbell's weight reads, as the one-exercise view says over its field. */
  if(!timed&&med&&med.e==="Dumbbell")h+='<p class="wkl-note" data-k="lvdb">'+esc(t("Weight")+" · "+t(dbTotal()&&!isUnilateral(e.name)?"both together":"per hand"))+'</p>';
  return h;}

function openBody(a,e,H){
  if(isActivity(e.name))return '<div class="wkl-b wb" data-k="lvb">'+H.actBody()+'</div>';
  var o=H.kind(e),plan=H.rowPlan(e),active=e.sets.length<plan.length?e.sets.length:-1,row=active>=0?plan[active]:null;
  o.wuNow=!!(row&&row.wu);
  var work=plan.filter(function(r){return !r.wu;}).length;
  return '<div class="wkl-b wb" data-k="lvb">'
   +'<div class="wkl-d" data-k="lvd">'+H.doseLine(e,o.timed)+'<div class="wkl-da">'
   +'<button class="ib" data-swap="1" aria-label="'+esc(t("Replace this exercise"))+'">'+glyph("swap")+'</button>'+H.restChip(e)+'</div></div>'
   +H.flags(e)+H.cue(row)
   +table(e,plan,active,o,H)
   +(row?H.plates(e,row,o.timed):'')
   +H.notes(e,row,o)
   +(H.rpeAsk(e,work)||(row&&(o.timed||o.loaded)&&!row.wu&&!a.past?H.logControl(e,row,true):''))
   +(row?'':H.next())
   +'</div>';}

/* ---- the page ------------------------------------------------------------------------ */
function vList(a,H){
  if(!a.entries.length)
    return '<div class="wkl wb"><div class="wkl-0" data-k="lv0"><h2>'+esc(t("What are you training?"))+'</h2>'
     +'<p>'+esc(t("Pick the exercises yourself, or let Bunyan pick from what has recovered."))+'</p>'
     +'<button class="btn" data-addlive="1">'+esc(t("Add exercises"))+'</button>'
     +'<button class="btn g" data-gen="1">'+esc(t("Make one from what's recovered"))+'</button></div></div>';
  var h='<div class="wkl wb">'+H.top()
   +'<div class="wkl-hd" data-k="lvhd"><h2><span class="num">'+a.entries.length+'</span> '+esc(t(a.entries.length===1?"exercise":"exercises"))+'</h2>'+viewChip("focus")+'</div>';
  a.entries.forEach(function(e,i){
    var rows=H.rowsFor(e),dn=Math.min(rows,e.sets.length),cur=i===V.logIdx,open=cur&&!V.lvShut,fin=dn>=rows,gl=H.groupLabel(a.entries,i),nm=exName(e.name);
    h+='<section class="wkl-x wglass'+(open?' open':'')+(fin?' fin':'')+'" data-k="lvx:'+i+':'+esc(e.name)+'">'
     +'<div class="wkl-xh"><button class="wkl-pic" data-exdetail="'+esc(e.name)+'"'+H.tempo(e)+' aria-label="'+esc(t("About {ex}").replace("{ex}",nm))+'">'+thumb(e.name,56,true)+'</button>'
     +'<button class="wkl-go" data-lvopen="'+i+'" aria-expanded="'+open+'"><b>'+(gl?'<span class="wkl-g">'+esc(gl)+'</span> ':'')+esc(nm)+'</b>'
     +'<small>'+esc(tm(muscleOfEntry(e)).trim())+' · <span class="num" dir="ltr">'+dn+'/'+rows+'</span> '+esc(t("done"))+'</small></button>'
     +(fin?'<span class="wkl-ok" role="img" aria-label="'+esc(t("Done"))+'">'+glyph("check")+'</span>':'')
     +'<button class="wkl-m" data-lvmore="'+i+'" aria-label="'+esc(t("More")+": "+nm)+'">'+glyph("more")+'</button></div>'
     +(open?openBody(a,e,H):'')+'</section>';});
  h+='<button class="btn g wkl-add" data-k="lvadd" data-addlive="1">'+esc(t("Add exercises"))+'</button>';
  var rest=H.rest();
  if(rest)h+='<div class="wkdock" data-k="lvdock">'+rest+'</div>';
  return h+'</div>';}

/* ---- keeping your place ---------------------------------------------------------------
   Opening one exercise folds another, and what is above changes height: the row tapped
   stays under the finger (hold), and one opened by the workout itself (the next in a
   superset, a pick from the list) is brought under the header when it is off screen. */
function rowAt(i){return document.querySelectorAll("#app .wkl-x")[i]||null;}
function holdRow(i,f){
  /* With motion: where the row ends is settled first, and all of it glides there as one
     (motion.js aimAt). */
  var r0=rowAt(i),y0=r0?r0.getBoundingClientRect().top:0;
  if(r0&&aimAt(function(){var n=rowAt(i),hd=document.querySelector("#app .ss-top");if(!n)return;
    var top=(hd?hd.getBoundingClientRect().bottom:0)+8,y=y0<top||y0>window.innerHeight*0.6?top:y0;
    window.scrollBy(0,n.getBoundingClientRect().top-y);})){f();aimAt(null);return;}
  var r=rowAt(i),y=r?r.getBoundingClientRect().top:0;f();
  var n=rowAt(i);if(r&&n){var d=n.getBoundingClientRect().top-y;if(Math.abs(d)>1)window.scrollBy(0,d);}
  showRow(i);}
function showRow(i){
  var r=rowAt(i),hd=document.querySelector("#app .ss-top");if(!r)return;
  var top=(hd?hd.getBoundingClientRect().bottom:0)+8,y=r.getBoundingClientRect().top;
  if(y<top-1||y>window.innerHeight*0.6)window.scrollBy({top:y-top,behavior:isReduced()?"auto":"smooth"});}

export {holdRow, listOn, showRow, strip, vList, viewChip};
