/* Bunyan — placing a profile picture (owner, 21 Dec: "before I select the picture I should
   have the option to move it and place it in the right fit").
   The photo chosen is shown in the frame it will fill, a circle, or a wide one for a program's
   cover (shape: its width over its height): dragged with a finger to move it,
   pinched or slid to zoom, then saved as the square the circle shows (photos.js keeps
   the size and the format). It always covers the circle: it cannot be moved or shrunk so
   far that an edge shows.

   Where it sits is kept in the circle's own units (x, y from the middle, as a share of
   the circle's width; s its zoom over the smallest that covers), so the picture drawn and
   the picture saved agree whatever size the circle is drawn at. A drag moves the picture
   alone (its style), never redraws the sheet. */
import {t} from "../i18n/dict.js";
import {esc} from "../util.js";

var C=null;
var SMAX=4;

/* The photo read from the file; cb(ok). */
function startCrop(file,cb,shape){
  clearCrop();
  if(!file||!/^image\//.test(file.type||"image/"))return cb(false);
  var url;try{url=URL.createObjectURL(file);}catch(e){return cb(false);}
  var img=new Image();
  img.onload=function(){var w=img.naturalWidth,h=img.naturalHeight;
    if(!w||!h){URL.revokeObjectURL(url);return cb(false);}
    var r=shape||1,k=Math.max(r/(w/h),1);
    /* wr, hr: the photo's sides at zoom 1, in frame widths, the smallest that covers. */
    C={img:img,url:url,r:r,wr:w/h/r*k,hr:k/r,s:1,x:0,y:0};cb(true);};
  img.onerror=function(){URL.revokeObjectURL(url);cb(false);};
  img.src=url;}
function clearCrop(){if(C&&C.url){try{URL.revokeObjectURL(C.url);}catch(e){}}C=null;}
function cropping(){return !!C;}

/* Kept covering the circle. */
function clamp(){
  C.s=Math.max(1,Math.min(SMAX,C.s));
  var mx=(C.wr*C.s-1)/2,my=(C.hr*C.s-1/C.r)/2;
  C.x=Math.max(-mx,Math.min(mx,C.x));C.y=Math.max(-my,Math.min(my,C.y));}
function style(){
  return "width:"+(C.wr*100)+"%;transform:translate(-50%,-50%) translate("+(C.x/C.wr*100)+"%,"+(C.y/C.hr*100)+"%) scale("+C.s+")";}
function paint(){
  var im=document.querySelector("#sheet .avcrop-img");if(im)im.setAttribute("style",style());
  var z=document.getElementById("av_zoom");if(z&&+z.value!==C.s)z.value=String(C.s);}

function cropHtml(){
  if(!C)return "";
  return '<div class="avcrop"><div class="avcrop-f'+(C.r===1?'':' wide')+'" aria-label="'+esc(t("Place your photo"))+'">'
   +'<img class="avcrop-img" src="'+esc(C.url)+'" alt="" draggable="false" style="'+style()+'"></div>'
   +'<input id="av_zoom" class="avcrop-z" type="range" min="1" max="'+SMAX+'" step="0.01" value="'+C.s+'" aria-label="'+esc(t("Zoom"))+'">'
   +'<div class="sacts"><button class="btn g" data-avcancel="1">'+esc(t("Cancel"))+'</button>'
   +'<button class="btn" data-avsave="1">'+esc(t("Save"))+'</button></div></div>';}

/* What the frame shows, side px wide, as a JPEG data URL, or null. */
function cropTo(side){
  if(!C)return null;
  var k=C.s,L=0.5+C.x-C.wr*k/2,T=0.5/C.r+C.y-C.hr*k/2,w=C.img.naturalWidth,h=C.img.naturalHeight,high=Math.round(side/C.r);
  var sx=-L/(C.wr*k)*w,sy=-T/(C.hr*k)*h,sw=w/(C.wr*k),sh=h/(C.r*C.hr*k);
  var c=document.createElement("canvas");c.width=side;c.height=high;
  try{c.getContext("2d").drawImage(C.img,sx,sy,sw,sh,0,0,side,high);
    var out=c.toDataURL("image/jpeg",0.84);return out.indexOf("data:image/jpeg")===0?out:null;}catch(e){return null;}}

/* The finger: one moves it, two pinch it. */
var P={},start=null;
function frameOf(ev){return ev.target&&ev.target.closest&&ev.target.closest("#sheet .avcrop-f");}
function pts(){return Object.keys(P).map(function(k){return P[k];});}
function begin(f){var p=pts();
  start={F:f.clientWidth||1,x:C.x,y:C.y,s:C.s,
    cx:p.reduce(function(a,q){return a+q.x;},0)/p.length,cy:p.reduce(function(a,q){return a+q.y;},0)/p.length,
    d:p.length>1?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0};}
if(typeof document!=="undefined"){
  document.addEventListener("pointerdown",function(ev){var f=frameOf(ev);if(!f||!C)return;
    ev.preventDefault();P[ev.pointerId]={x:ev.clientX,y:ev.clientY};
    try{f.setPointerCapture(ev.pointerId);}catch(e){}begin(f);});
  document.addEventListener("pointermove",function(ev){if(!C||!start||!P[ev.pointerId])return;
    P[ev.pointerId]={x:ev.clientX,y:ev.clientY};var p=pts();
    var cx=p.reduce(function(a,q){return a+q.x;},0)/p.length,cy=p.reduce(function(a,q){return a+q.y;},0)/p.length;
    C.x=start.x+(cx-start.cx)/start.F;C.y=start.y+(cy-start.cy)/start.F;
    if(p.length>1&&start.d)C.s=start.s*Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)/start.d;
    clamp();paint();});
  var end=function(ev){if(!P[ev.pointerId])return;delete P[ev.pointerId];
    var f=document.querySelector("#sheet .avcrop-f");if(Object.keys(P).length&&f&&C)begin(f);else start=null;};
  document.addEventListener("pointerup",end);document.addEventListener("pointercancel",end);
  document.addEventListener("input",function(ev){if(!C||!ev.target||ev.target.id!=="av_zoom")return;
    C.s=+ev.target.value||1;clamp();paint();});}

/* For the tests: where it sits. */
function cropState(){return C?{s:C.s,x:C.x,y:C.y,wr:C.wr,hr:C.hr}:null;}

export {startCrop, clearCrop, cropping, cropHtml, cropTo, cropState};
