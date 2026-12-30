/* Bunyan — typing and choosing
   What fields do as they change: the input, change and keydown listeners, which app.js
   wires to the document. Values are captured as they are typed; redraws wait for a
   pause. */
import {typedKm} from "../run.js";
import {remindAt} from "./common.js";
import * as W from "../workout.js";
import {kitFrom} from "../../data/gearart.js";
import {kitFilter} from "../exfilters.js";
import {actKcal} from "../../data/activities.js";
import {lastWeight} from "../../engine/formulas.js";
import {mealName, mealSlots} from "../../engine/meals.js";
import {loadFoods, recalcItem, roundUnit, UNIT_STEP, unitGrams} from "../../engine/nutrition.js";
import {parsePlan} from "../../engine/planparse.js";
import {t, tl, tu} from "../../i18n/dict.js";
import {dayOf, editSplit, S, saveDB} from "../../state.js";
import {toDisp, toKg} from "../../units.js";
import {fmtN, num} from "../../util.js";
import {ftIn, hInches, liftsFilter, likesFilter} from "../views/assess.js";
import {fold} from "../../coach/intent.js";
import {plateDraw, plateLine, plateWords} from "../views/session.js";
import {openSheet, runAct, val} from "../actions.js";
import {exPhotoFrom, foodPhotoFrom, addPhoto} from "../photos.js";
import {foodCam} from "../newex.js";
import {startCrop} from "../avcrop.js";
import {COVER_SHAPE, DAY_SHAPE} from "../../data/gearart.js";
import {closeCoach} from "../coachfab.js";
import {onType} from "../liveread.js";
import {render} from "../render.js";
import {mealNow, toast, V} from "../view.js";
import {fitCh, pickAmount, servs} from "../views/addfood.js";
import {finderIn, loadFinder} from "../exfind.js";
import {builderId, chatSend, ibPhoto, editedEx, moveRow, readTraining, requestCloseSheet, setExField, toReview, topOfResults, withNotes} from "./common.js";

/* A field the assessment marked (views/assess.js youBad) is unmarked once typed into; the
   message under the fields goes with the last of them. Only those elements change. */
var FOOD_PH_MAX=2e6;
function asFixed(el){
  var a=V.asd,k=el.id.slice(3),b=a.bad||[];if(b.indexOf(k)<0)return;
  a.bad=b.filter(function(x){return x!==k;});el.removeAttribute("aria-invalid");el.removeAttribute("aria-describedby");
  if(!a.bad.length){a.err="";var m=document.getElementById("as_err");if(m)m.textContent="";}}
/* A weekday holds one thing: a day of the program, an activity, or rest. */
function assignWd(n,val){
  var tp=V.tp;if(!tp)return;
  tp.days.forEach(function(d){d.wd=d.wd.filter(function(x){return x!==n;});});
  (tp.acts||[]).forEach(function(a){a.wd=(a.wd||[]).filter(function(x){return x!==n;});});
  var m=/^([da]):(\d+)$/.exec(val||"");if(!m)return;
  var it=m[1]==="d"?tp.days[+m[2]]:(tp.acts||[])[+m[2]];
  if(it){(it.wd=it.wd||[]).push(n);it.wd.sort();}}
/* Every keystroke used to re-render the whole screen, which meant a linear scan of 873
   exercises plus a full innerHTML rebuild per character. The value is captured
   immediately; the redraw waits for a pause in typing. */
var exqTimer=null;
function onInput(ev){
  /* Progress's photo comparison: the slider moves the line and what of each photo shows,
     nothing else (not a render). */
  if(ev.target.id==="pgcmpr"){var cv=num(ev.target.value),cb=document.getElementById("pgcmpb"),cl=document.getElementById("pgcmpl");
    if(cb)cb.style.clipPath="inset(0 0 0 "+cv+"%)";if(cl)cl.style.left=cv+"%";return;}
  var id=ev.target.id||"";
  if(id==="chatq"){onType(ev.target);return;}
  if(id==="pi_text"){V.pitext=ev.target.value;return;}
  if(id==="ti_text"){V.titext=ev.target.value;return;}
  var ptk=/^pt_(kcal|p|c|f|water|steps)$/.exec(id);
  if(ptk&&V.ptargets){var pv=num(ev.target.value,0);V.ptargets[ptk[1]]=ptk[1]==="water"?Math.round(pv*1000):Math.round(pv);return;}
  var pmn=/^pm_n_(\d+)$/.exec(id);
  if(pmn&&V.pparse&&V.pparse[+pmn[1]]){var nmv=ev.target.value.trim();(V.pweek&&V.pgen?Object.keys(V.pweek).map(function(w){return V.pweek[w];}):[V.pparse]).forEach(function(l){if(l[+pmn[1]])l[+pmn[1]].custom=nmv||null;});return;}
  if(id==="ti_name"&&V.tp){V.tp.name=ev.target.value;return;}
  /* The assessment's numbers, kept as typed; weight in kilograms whatever is shown. */
  /* Height in inches is kept in centimetres, to the centimetre; its feet-and-inches readout follows. */
  if(V.asd&&id==="as_height"&&hInches()){var hi=num(ev.target.value,0);V.asd.height=hi?Math.round(hi*2.54):"";
    var ft=document.getElementById("as_hft");if(ft)ft.textContent=ftIn(V.asd.height);asFixed(ev.target);return;}
  if(V.asd&&(id==="as_age"||id==="as_height")){V.asd[id.slice(3)]=num(ev.target.value,0)||"";asFixed(ev.target);return;}
  if(V.asd&&id==="as_due"){(V.asd.preg=V.asd.preg||{}).due=ev.target.value;V.asd.err="";render();return;}
  if(V.asd&&id==="as_birth"){(V.asd.birth=V.asd.birth||{}).at=ev.target.value;V.asd.err="";render();return;}
  /* The likes step's search: kept, and only the list under it drawn again. */
  if(V.asd&&id==="as_lq"){V.asd.lq=ev.target.value;likesFilter();return;}
  if(V.asd&&id==="as_nq"){V.asd.nq=ev.target.value;liftsFilter(V.asd);return;}
  if(V.asd&&id==="as_protein"){(V.asd.medi=V.asd.medi||{}).protein=num(ev.target.value,0)||"";asFixed(ev.target);return;}
  if(V.asd&&id==="as_weight"){V.asd.weight=toKg(num(ev.target.value,0))||"";asFixed(ev.target);return;}
  var dnm=/^ti_dn_(\d+)$/.exec(id);if(dnm&&V.tp&&V.tp.days[+dnm[1]]){V.tp.days[+dnm[1]].name=ev.target.value;return;}
  if(id==="kitq"){V.kitq=ev.target.value;kitFilter(document.getElementById("sheet"),S.kit||kitFrom(S.gear,(S.profile||{}).bar),V.kitq,V.kitmine);return;}
  if(V.asd&&id==="as_kq"){V.asd.kq=ev.target.value;kitFilter(document.getElementById("app"),V.asd.kit||[],V.asd.kq);return;}
  if(id==="exq"){
    V.exq=ev.target.value;
    clearTimeout(exqTimer);
    exqTimer=setTimeout(function(){exqTimer=null;render();topOfResults();
      /* Typed before the search was in: drawn once more when it is. */
      if(!finderIn())loadFinder().then(function(){if(V.exq&&document.getElementById("exq"))render();});},140);
    return;}
  /* The number tiles are sized to their content so the unit stays beside the figure;
     this keeps them sized as it changes. */
  if(ev.target.closest&&ev.target.closest(".aftile-v,.ngbig,.afamt")){
    ev.target.style.width=fitCh(ev.target.value,ev.target.placeholder)+"ch";}
  /* The servings screen's typed amount. Captured now, drawn after a pause; the
     patcher leaves the focused field's value alone, so the caret stays put. */
  if(id==="afamt"&&V.food&&V.food.pick){
    /* A cleared field is zero, not the last amount: adding then asks for one rather
       than logging a figure no longer on screen. */
    var a0=parseFloat(ev.target.value);
    V.food.pick.amt=isFinite(a0)&&a0>0?a0:0;
    clearTimeout(exqTimer);
    exqTimer=setTimeout(function(){exqTimer=null;render();},140);
    return;}
  /* Food search, the same way: captured now, drawn after a pause. Typing on another
     tab means searching, so it moves to Search. */
  if(id==="fq"&&V.food){
    V.food.sq=ev.target.value;V.food.tab="search";
    clearTimeout(exqTimer);
    exqTimer=setTimeout(function(){exqTimer=null;render();topOfResults();
      /* Products by name or brand, under the foods (4.93). Drawn only while it is still what is typed. */
      var bq=(V.food.sq||"").trim();if(bq.length<3)return;
      var brand=false;import("../../engine/products.js").then(function(m){brand=m.isBrand(bq);return m.find(bq,brand?20:8);}).then(function(l){
        if(!V.food||(V.food.sq||"").trim()!==bq||!l.length&&!(V.food.br&&V.food.br.list.length))return;
        V.food.br={q:bq,list:l,first:brand};render();}).catch(function(){});},140);
    return;}
  /* Chat history search: each exchange shown or hidden in place, a day with none left
     hidden with it. */
  if(id==="chhq"){
    var hq=fold(ev.target.value).trim(),any=false;
    [].forEach.call(document.querySelectorAll("#sheet .chh-day"),function(sec){var seen=false;
      [].forEach.call(sec.querySelectorAll(".chat-x"),function(x){var hit=!hq||fold(x.textContent).indexOf(hq)>=0;x.hidden=!hit;if(hit)seen=true;});
      sec.hidden=!seen;if(seen)any=true;});
    var nn=document.getElementById("chhNone");if(nn)nn.hidden=any;
    return;}
  /* The new exercise's name (3.67): kept as typed; Save waits for a name and a muscle. */
  if(id==="nx_n"&&V.sd&&V.sheet==="newex"){V.sd.n=ev.target.value;
    var nb=document.getElementById("nxSave");if(nb)nb.disabled=!(ev.target.value.trim()&&V.sd.m);return;}
  /* A tracked run's distance, where the GPS had none (js/ui/run.js vRunEnd). */
  if(id==="run_km"){typedKm(ev.target.value);return;}
  if(id.indexOf("in_")===0){
    var k=id.slice(3),v=parseFloat(ev.target.value);
    if((k==="w"||k==="r")&&V.draftSg){V.draftSg=false;
      [].forEach.call(document.querySelectorAll("#in_w,#in_r"),function(f){f.classList.remove("sg");});
      /* Touched, the numbers are the lifter's own, not the app's suggestion. */
      var sgt=document.getElementById("sgTag");if(sgt)sgt.hidden=true;}
    /* The set card's boxes are as wide as their figure, with the unit beside it. */
    if(ev.target.classList.contains("val-n")){ev.target.style.width=(Math.max(1,ev.target.value.length)+0.4)+"ch";
      ev.target.classList.toggle("long",ev.target.value.length>3);ev.target.classList.toggle("xl",ev.target.value.length>4);}
    /* The field shows the user's unit; the draft is always kilograms. A cleared steps
       field is nought, so Save never keeps a figure no longer on screen. */
    if(isFinite(v))V.draft[k]=(k==="w")?toKg(v):v;
    else if(k==="st"||k==="km"||k==="hr"||k.indexOf("iv")===0)V.draft[k]=0;
    else if(k==="bw"||k==="gw")V.draft[k]=null;
    /* A barbell's plates follow the figure as it is typed, that line alone. */
    /* A held set's button says the seconds it will count: that figure alone. */
    if(k==="r"){var hg=document.getElementById("holdGo"),hn=hg&&hg.querySelector(".num");
      if(hg&&isFinite(v)){if(hn)hn.textContent=String(v);var hl=hg.querySelector(".hapt-in")||hg;hl.setAttribute("aria-label",t("Start {n} s").replace("{n}",v));}}
    if(k==="w"){var pe=document.getElementById("scPl");if(pe){var pd=pe.hasAttribute("data-draw"),pw=isFinite(v)?V.draft.w:0,ph=pd?plateDraw(pw):plateLine(pw);if(pd)pe.setAttribute("aria-label",plateWords(pw));pe.innerHTML=ph;pe.hidden=!ph;}}
    if(k==="min"){var ak=document.getElementById("actKcal"),ae2=S.active&&S.active.entries[V.logIdx];
      if(ak&&ae2)ak.textContent=fmtN(actKcal(ae2.name,num(V.draft.min),V.draft.rpe||6,lastWeight()))+tu(" kcal")+"";}
    return;}}
/* Keyboard: Escape closes any sheet, Enter submits the ask sheet. Sheets were
   previously unreachable by keyboard entirely. */
function onKeydown(ev){
  if(ev.key==="Escape"&&V.sheet){ev.preventDefault();requestCloseSheet();return;}
  if(ev.key==="Escape"&&V.coach){ev.preventDefault();closeCoach(render);return;}
  /* The complete-set switch is announced as a button, so Enter works on it as on one
     (Space toggles a switch natively). */
  if(ev.key==="Enter"&&ev.target.classList&&ev.target.classList.contains("hapt-in")){ev.preventDefault();ev.target.click();return;}
  /* Done on the number pad saves the steps typed. */
  if(ev.key==="Enter"&&ev.target.id==="in_st"){ev.preventDefault();var svb=document.querySelector("[data-savesteps]");if(svb)svb.click();return;}
  /* And a first weight typed into the weigh-in. */
  if(ev.key==="Enter"&&ev.target.id==="in_bw"){ev.preventDefault();var swb=document.querySelector("[data-saveweight]");if(swb)swb.click();return;}
  /* Arrow keys move along any tablist (the segmented controls), as they do natively. */
  /* The grip moves its row with the arrow keys too, so reordering never needs a drag. */
  var gp=(ev.key==="ArrowUp"||ev.key==="ArrowDown")&&ev.target.closest&&ev.target.closest("[data-grip]");
  if(gp){
    ev.preventDefault();
    var gid=gp.getAttribute("data-grip"),gl=V.sheet==="exlist"&&S.active?S.active.entries.map(function(x,i){return {id:"le"+i};}):V.tab==="food"&&V.reorder==="ms"?mealSlots()
      :builderId()?(editSplit(builderId())||{days:[]}).days:((dayOf(V.dayId)||{ex:[]}).ex);
    var gi=gl.findIndex(function(x){return x.id===gid;});
    if(gi<0)return;
    moveRow(gid,gi+(ev.key==="ArrowUp"?-1:1));
    var ng=document.querySelector('[data-grip="'+gid+'"]');if(ng)ng.focus();
    return;}
  var tlist=(ev.key==="ArrowRight"||ev.key==="ArrowLeft")&&ev.target.closest&&ev.target.getAttribute("role")==="tab"
    &&ev.target.closest('[role="tablist"]');
  if(tlist){
    var tl=[].slice.call(tlist.querySelectorAll('[role="tab"]')),ti=tl.indexOf(ev.target);
    var fw=(ev.key==="ArrowRight")!==(document.documentElement.dir==="rtl");
    var nx=tl[(ti+(fw?1:-1)+tl.length)%tl.length];
    if(nx){ev.preventDefault();nx.click();}
    return;}
  if(ev.key==="Enter"&&ev.target.id==="chatq"){ev.preventDefault();chatSend();return;}
  /* A name typed on a sheet with choices under it: Enter puts the keyboard away. */
  if(ev.key==="Enter"&&(ev.target.id==="np_n"||ev.target.id==="nx_n")){ev.preventDefault();ev.target.blur();return;}
  if(ev.key==="Enter"&&V.sheet==="ask"&&ev.target.id==="askv"){
    ev.preventDefault();
    var ao=V.sd||{},av2=val("askv");
    if(ao.required!==false&&!String(av2).trim()){toast(t("Enter something first."));return;}
    runAct(ao.act,av2);}}
function onChange(ev){
  /* Progress's photo comparison: which photo is before, which after. */
  if(ev.target.getAttribute&&(ev.target.hasAttribute("data-pca")||ev.target.hasAttribute("data-pcb"))){
    V.sd=V.sd||{};V.sd[ev.target.hasAttribute("data-pca")?"a":"b"]=ev.target.value;render();return;}
  /* The InBody sheet's photo, shown in the sheet and read on the phone; kept in memory
     only, never stored. */
  if(ev.target.id==="ib_img"){var ibf=ev.target.files&&ev.target.files[0];if(!ibf)return;
    if(V.sd&&V.sd.img)try{URL.revokeObjectURL(V.sd.img);}catch(e){}
    openSheet("inbody",{img:URL.createObjectURL(ibf),ib:(V.sd&&V.sd.ib)||{}});ibPhoto(ibf);return;}
  var ek=/^e_(sets|rest|lo|hi|min|km)$/.exec(ev.target.id||"");
  if(ek){var ee=editedEx();if(ee){setExField(ee,ek[1],ev.target.value);saveDB();render();}return;}
  /* A progress photo, picked from the camera or the library. Shrunk and stored on
     this phone by js/ui/photos.js; the Body view re-reads the list once it lands. */
  /* A plan from a file: read as text into the box, then read as a plan straight away. */
  var wdm=/^ti_wd_(\d)$/.exec(ev.target.id||"");
  if(wdm&&V.tp){assignWd(+wdm[1],ev.target.value);render();return;}
  /* A training program from a file: a PDF is read on the phone, a text file as text. */
  if(ev.target.id==="ti_file"){
    var tf=ev.target.files&&ev.target.files[0];ev.target.value="";if(!tf)return;
    if(tf.type==="application/pdf"||/\.pdf$/i.test(tf.name||"")){
      V.tibusy=true;V.tierr="";render();
      import("../../engine/pdfplan.js").then(function(m){return m.readPdfLines(tf);})
        .then(function(src){V.tibusy=false;readTraining(src);})
        .catch(function(){V.tibusy=false;V.tierr="That PDF could not be read. Copy its text and paste it instead.";render();});
      return;}
    var tfr=new FileReader();
    tfr.onload=function(){V.titext=String(tfr.result||"");readTraining(V.titext);};
    tfr.readAsText(tf);return;}
  if(ev.target.id==="pi_file"){
    var pfile=ev.target.files&&ev.target.files[0];if(!pfile)return;
    /* A PDF is read on the phone (js/engine/pdfplan.js, loaded only when one is opened):
       its meals become the text in the box, and its targets and supplements ride along
       for the review below it. */
    if(pfile.type==="application/pdf"||/\.pdf$/i.test(pfile.name||"")){
      ev.target.value="";V.pibusy=true;V.pparse=null;render();
      import("../../engine/pdfplan.js").then(function(m){return m.readPdfPlan(pfile);}).then(function(r){
        V.pibusy=false;V.pitext=r.text;V.ptargets=r.targets;V.psupps=r.supps;V.papplyT=true;
        var box=document.getElementById("pi_text");
        if(!r.text&&!Object.keys(r.targets||{}).length){render();if(box)box.value="";
          toast(t("No meals were found in that PDF. If it is a training program, import it under Training → Plan → Programs."));return;}
        loadFoods(function(){V.pparse=withNotes(parsePlan(V.pitext));toReview();});
      }).catch(function(){V.pibusy=false;render();
        toast(t("That PDF could not be read. Copy its text and paste it instead."));});
      return;}
    V.ptargets=null;V.psupps=null;
    var pfr=new FileReader();
    pfr.onload=function(){V.pitext=String(pfr.result||"");
      loadFoods(function(){V.pparse=withNotes(parsePlan(V.pitext));toReview();});};
    pfr.readAsText(pfile);ev.target.value="";return;}
  /* A profile picture from the camera or the gallery. */
  if(ev.target.id==="av_file"){
    var avf=ev.target.files&&ev.target.files[0];
    ev.target.value="";
    if(!avf)return;
    /* Placed in its circle before it is kept (owner, 21 Dec): js/ui/avcrop.js. */
    startCrop(avf,function(ok){
      if(!ok){toast(t("That photo could not be used. Try another."));return;}
      render();});
    return;}
  /* Their own photo for a program's cover: placed in the cover's own shape first. */
  if(ev.target.id==="cv_file"){
    var cvf=ev.target.files&&ev.target.files[0];ev.target.value="";if(!cvf)return;
    startCrop(cvf,function(ok){if(!ok){toast(t("That photo could not be used. Try another."));return;}render();},(V.sd||{}).day?DAY_SHAPE:COVER_SHAPE);
    return;}
  /* A photo of their own exercise: one being made, or one in the library (3.77). */
  if(ev.target.id==="nx_ph"||ev.target.id==="ex_ph"){
    var exf=ev.target.files&&ev.target.files[0],exn=ev.target.getAttribute("data-ex"),nf=document.getElementById("nx_n");
    ev.target.value="";if(!exf)return;
    if(nf&&V.sd)V.sd.n=nf.value;
    exPhotoFrom(exf,function(ph){
      if(!ph){toast(t("That photo could not be used. Try another."));return;}
      if(!exn){if(V.sheet==="newex"&&V.sd)V.sd.ph=ph;}
      else{var mx=(S.myEx||[]).filter(function(x){return x.n===exn;})[0];if(!mx){toast(t("That photo could not be used. Try another."));return;}mx.ph=ph;saveDB();toast(t("Photo saved on this phone."));}
      render();});
    return;}
  /* A photo of a food they made: in its form (kept when the form is saved; only the camera is
     drawn again, what is typed stays) or on its page, straight away. */
  if(ev.target.id==="fd_ph"){
    var fdf=ev.target.files&&ev.target.files[0],fdi=ev.target.getAttribute("data-ex");
    ev.target.value="";if(!fdf)return;
    foodPhotoFrom(fdf,function(ph){
      if(!ph){toast(t("That photo could not be used. Try another."));return;}
      var mine=(S.myFoods||[]).filter(function(x){return x.id===(fdi||(V.sd||{}).id);})[0];
      /* They sit with the settings on the phone, which hold about 5 MB in all. */
      if((S.myFoods||[]).reduce(function(n,x){return n+(x!==mine&&x.ph?x.ph.length:0);},ph.length)>FOOD_PH_MAX){
        toast(t("No room for more food photos. Remove one first."));return;}
      if(fdi){if(!mine)return;
        var was=mine.ph;mine.ph=ph;saveDB();render();
        toast(t("Photo saved on this phone."),function(){if(was)mine.ph=was;else delete mine.ph;saveDB();render();});return;}
      if(!V.sd||!/^(myfood|manual)$/.test(V.sheet))return;
      V.sd.ph=ph;var cam=document.querySelector("#sheet .fdcam"),kp=document.getElementById("mf_save");
      if(cam)cam.innerHTML=foodCam(ph);
      /* A photo belongs to a food that is kept. */
      if(kp)kp.checked=true;});
    return;}
  if(ev.target.id==="pg_photo"){
    var file=ev.target.files&&ev.target.files[0];
    ev.target.value="";
    if(!file)return;
    toast(t("Saving photo…"));
    addPhoto(file,function(ok){
      render();
      toast(ok?t("Photo saved on this phone."):t("That photo could not be saved."));});
    return;}
  /* The meal in the add-food header. */
  if(ev.target.id==="kitsort"){V.kitsort=ev.target.value;render();var kb=document.querySelector("#sheet .srch-body");if(kb)kb.scrollTop=0;return;}
  if(ev.target.id==="afmeal"&&V.sd){V.sd.meal=ev.target.value;render();return;}
  /* The chooser holds servings ("s2") and measures ("uml"). Moving between them keeps
     the amount: a mug (250 g) becomes 250 ml, 0.25 L, or back to one mug. */
  if(ev.target.id==="afsrv"&&V.food&&V.food.pick){
    var pk3=V.food.pick,v3=ev.target.value,g3=pickAmount(pk3).g;
    if(v3.charAt(0)==="u"){
      var k3=v3.slice(1),per3=unitGrams(pk3.food,k3);
      pk3.u=k3;pk3.amt=per3?Math.max(UNIT_STEP[k3]/10,roundUnit(k3,g3/per3)):UNIT_STEP[k3];
    }else{
      var si3=+v3.slice(1),sv3=servs(pk3.food),s3=sv3[si3]||sv3[0];
      /* From a measure back to a serving: the nearest half serving. Serving to
         serving keeps the count, as it always has. */
      if(pk3.u)pk3.n=Math.max(0.5,Math.round(g3/s3[1]*2)/2);
      pk3.u=null;pk3.amt=null;pk3.si=si3;}
    render();return;}
  /* Quick Add's unit chooser: the same conversion, on a parsed item. */
  if(ev.target.dataset&&ev.target.dataset.qunit!==undefined&&V.food&&V.food.items){
    var it9=V.food.items[+ev.target.dataset.qunit];if(!it9||!it9.food)return;
    var k9=ev.target.value,per9=k9?unitGrams(it9.food,k9):0;
    if(k9&&per9){it9.parsed.unit=k9;it9.parsed.qty=Math.max(UNIT_STEP[k9]/10,roundUnit(k9,it9.grams/per9));}
    else{var s9=servs(it9.food)[0];
      it9.parsed.unit=null;it9.parsed.qty=Math.max(0.5,Math.round(it9.grams/s9[1]*2)/2);}
    recalcItem(it9);render();return;}
  /* A backup file picked on the Restore sheet fills the text box; Restore then checks
     it like pasted text. */
  if(ev.target.id==="rsfile"&&ev.target.files&&ev.target.files[0]){
    var fr=new FileReader();
    fr.onload=function(){var ta=document.getElementById("rs");if(ta)ta.value=String(fr.result||"");
      toast(t("Backup loaded. Tap Restore to continue."));};
    fr.readAsText(ev.target.files[0]);return;}
  /* The manual sheet's button says what it will do. Changed in place rather than by
     re-rendering, which would put the typed values back to what the sheet opened with. */
  if(ev.target.id==="mf_save"){
    var go=document.getElementById("mf_go");
    if(go)go.textContent=t(ev.target.checked?"Save and add to":"Add to")+" "
      +mealName((V.sd&&V.sd.meal)||mealNow());
    return;}
  /* All weigh-ins: a figure changed where it stands. One no body has is put back as it was. */
  if(ev.target.dataset&&ev.target.dataset.wat){var we=S.body.filter(function(b){return b.date===ev.target.dataset.wat;})[0],wv=toKg(ev.target.value);
    if(!we)return;if(!(wv>=30&&wv<=300)){ev.target.value=toDisp(we.weight);toast(t("That does not look like a body weight. Check it and save again."));return;}
    if(Math.abs(wv-we.weight)<.01)return;var ww=we.weight;we.weight=wv;saveDB();render();
    toast(t("Weight saved."),function(){we.weight=ww;saveDB();render();});return;}
  if(ev.target.dataset&&ev.target.dataset.remat){remindAt(+ev.target.dataset.remat,ev.target.value);return;}
  var pi=ev.target.dataset?ev.target.dataset.prei:undefined;
  if(pi!==undefined&&S.active){W.planRow(+pi,ev.target.dataset.pk,ev.target.value,ev.target);return;}
  var si=ev.target.dataset?ev.target.dataset.setidx:undefined;
  if(si!==undefined&&S.active)W.editLoggedSet(+si,ev.target.dataset.k,ev.target.value);}

export {onChange, onInput, onKeydown};
