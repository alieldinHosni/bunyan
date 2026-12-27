/* Bunyan — height against a wall (owner, 21 Dec: "the figure they choose and a wall ruler
   that I move to set the height … like when people stand by the wall to measure").
   The assessment's height screen: the figure picked (male or female) stands on the floor
   beside a tape that runs up the wall in centimetres, drawn to one scale, so the head
   is where the height is. A finger anywhere on the wall sets the height where it is;
   − and + step it by one; the number above is still the field (the keypad types into
   it, js/ui/keypad.js), and the wall follows what is typed.
   Nothing here re-renders: the field's value is set and an input event sent, as typing
   would (handlers/fields.js keeps the draft, in centimetres); the drawing moves by
   style alone. */
import {t} from "../i18n/dict.js";
import {tap} from "./view.js";

var MIN=120,MAX=230,drag=null;
function wallOf(el){return el&&el.closest?el.closest(".ashw"):null;}
function inches(w){return w.getAttribute("data-unit")==="in";}
function field(){return document.getElementById("as_height");}
/* The height in the field, in centimetres (empty: the usual figure the wall was drawn at). */
function cmOf(w){var f=field(),v=f?parseFloat(f.value):NaN;
  if(!isFinite(v)||v<=0)return +w.getAttribute("data-def")||170;
  return inches(w)?v*2.54:v;}
/* The drawing at a height: the figure that tall, the head line and its figure there. */
function draw(w,cm){
  var wall=w.querySelector(".ashw-wall");if(!wall)return;
  var px=wall.clientHeight/MAX,h=Math.max(MIN,Math.min(MAX,cm))*px;
  w.style.setProperty("--hpx",h.toFixed(1)+"px");
  /* The badge on the head line says it, in the unit picked. */
  var b=w.querySelector(".ashw-b");if(b){var c=Math.round(Math.max(MIN,Math.min(MAX,cm)));
    var txt=inches(w)?(function(i){return Math.floor(i/12)+"\u2032 "+(i%12)+"\u2033";})(Math.round(c/2.54)):c+" "+t("cm");
    if(b.textContent!==txt)b.innerHTML=inches(w)?'<span class="num">'+txt+'</span>':'<span class="num">'+c+'</span> '+t("cm");}}
function setCm(w,cm,quiet){
  cm=Math.max(MIN,Math.min(MAX,cm));
  var f=field();if(!f)return;
  var v=inches(w)?Math.round(cm/2.54):Math.round(cm);
  if(String(v)!==f.value){f.value=String(v);f.dispatchEvent(new Event("input",{bubbles:true}));if(!quiet)tap("light");}
  draw(w,inches(w)?v*2.54:v);}
function fromY(w,y){var wall=w.querySelector(".ashw-wall"),r=wall.getBoundingClientRect();
  return (r.bottom-y)/(r.height/MAX);}

if(typeof document!=="undefined"){
  document.addEventListener("pointerdown",function(ev){
    var w=wallOf(ev.target);if(!w)return;
    var st=ev.target.closest("[data-hstep]");
    if(st){var d=+st.getAttribute("data-hstep"),c=cmOf(w);setCm(w,inches(w)?(Math.round(c/2.54)+d)*2.54:Math.round(c)+d);ev.preventDefault();return;}
    if(!ev.target.closest(".ashw-wall"))return;
    drag={w:w,id:ev.pointerId};ev.preventDefault();w.classList.add("drag");
    try{ev.target.closest(".ashw-wall").setPointerCapture(ev.pointerId);}catch(e){}
    setCm(w,fromY(w,ev.clientY));});
  document.addEventListener("pointermove",function(ev){if(!drag||ev.pointerId!==drag.id)return;setCm(drag.w,fromY(drag.w,ev.clientY));});
  var end=function(ev){if(drag&&ev.pointerId===drag.id){drag.w.classList.remove("drag");drag=null;}};
  document.addEventListener("pointerup",end);document.addEventListener("pointercancel",end);
  /* Typed (the keypad): the wall follows. */
  document.addEventListener("input",function(ev){if(!ev.target||ev.target.id!=="as_height")return;
    var w=document.querySelector(".ashw");if(w)draw(w,cmOf(w));},true);}

/* After a render: the wall drawn at the field's height. */
function syncWall(){var w=document.querySelector(".ashw[data-def]");if(w)draw(w,cmOf(w));}

/* The markup: the figure, the tape and the head line; the tape's marks every 5 cm, a
   figure every 10, from 100 up (below it is the floor's business, not the person's). */
function wallHtml(o){
  /* In feet and inches, a mark every 2 inches and the feet named (4′ … 7′). */
  var marks="",mk=function(cm,big,lab){var y=(1-cm/MAX)*100;
    return '<i class="ashw-m'+(big?' b':'')+'" style="top:'+y.toFixed(2)+'%"></i>'+(lab?'<b class="ashw-n" style="top:'+y.toFixed(2)+'%">'+lab+'</b>':'');};
  if(o.inches)for(var n=40;n*2.54<=MAX;n+=2)marks+=mk(n*2.54,n%12===0,n%12===0?(n/12)+"\u2032":"");
  else for(var c=100;c<=MAX;c+=5)marks+=mk(c,c%10===0,c%10===0?String(c):"");
  return '<div class="ashw" data-unit="'+(o.inches?"in":"cm")+'" data-def="'+(o.def||170)+'">'
   +'<div class="ashw-wall" aria-hidden="true"><div class="ashw-tape">'+marks+'</div>'
   +'<div class="ashw-fig">'+o.fig+'</div>'
   +'<div class="ashw-shadow"></div><div class="ashw-head"><span></span><b class="ashw-b"></b></div><div class="ashw-floor"></div></div>'
   +'<div class="ashw-steps"><button type="button" class="btn g" data-hstep="-1" aria-label="'+o.less+'">−</button>'
   +'<button type="button" class="btn g" data-hstep="1" aria-label="'+o.more+'">+</button></div></div>';}

export {syncWall, wallHtml};
