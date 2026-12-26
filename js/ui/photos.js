/* Bunyan — progress photos
   What the Body view and the photo sheet need: the current profile's photos as
   object URLs, adding one from a picked file, removing one. Storage is
   js/photostore.js; this is the part that knows about images. */
import {delPhoto, loadPhotos, photoGen, putPhoto} from "../photostore.js";
import {CUR} from "../state.js";
import {today, uid} from "../util.js";

/* The list is read once per profile and per write, and its URLs are revoked when it
   is replaced, so paging through Progress does not leak a blob URL per render.
   list: null while loading, false where this browser cannot store photos. */
/* byId keeps each photo's URL across reloads. A reload after adding one used to mint
   fresh URLs for every photo, which changed every <img src> and repainted the grid —
   the whole-surface rebuild Round 2 Phase 1 exists to prevent, by another route. */
var C={key:null,pid:null,list:null,loading:null,byId:{}};

function photoList(onLoad){
  var key=CUR+"#"+photoGen();
  if(C.key===key)return C.list;
  if(C.loading!==key){
    C.loading=key;
    loadPhotos(CUR,function(rows){
      if(C.loading!==key)return;
      C.loading=null;
      var keep=C.pid===CUR?C.byId:{},next={};
      if(C.pid!==CUR)for(var id0 in C.byId)try{URL.revokeObjectURL(C.byId[id0]);}catch(e){}
      C.list=rows===null?false:rows.map(function(r){
        var u=keep[r.id]||"";
        if(!u)try{u=URL.createObjectURL(r.b);}catch(e){}
        if(u)next[r.id]=u;
        return {id:r.id,d:r.d,t:r.t,w:r.w,h:r.h,url:u};}).filter(function(p){return p.url;});
      for(var id1 in keep)if(!next[id1])try{URL.revokeObjectURL(keep[id1]);}catch(e){}
      C.byId=next;C.pid=CUR;C.key=key;
      onLoad&&onLoad();});
  }
  /* While a reload runs, the list already on screen stays on screen. Only a profile
     seen for the first time shows the loading placeholder. */
  return C.pid===CUR?C.list:null;}
function photoById(id){
  return (C.list||[]).filter(function(p){return p.id===id;})[0]||null;}

/* A phone photo is 3–12 MB. Stored as taken, a year of weekly photos would be over
   a gigabyte on the device. 1280px on the long side, as JPEG, is about 200 KB and
   still sharper than the screen it is shown on. Orientation is applied by the
   browser when the image is drawn. */
var LONG=1280;
function shrink(file,cb){
  var url;
  try{url=URL.createObjectURL(file);}catch(e){return cb(null);}
  var img=new Image();
  img.onload=function(){
    var w=img.naturalWidth,h=img.naturalHeight,s=Math.min(1,LONG/Math.max(w,h));
    var c=document.createElement("canvas");
    c.width=Math.max(1,Math.round(w*s));c.height=Math.max(1,Math.round(h*s));
    try{c.getContext("2d").drawImage(img,0,0,c.width,c.height);}catch(e){URL.revokeObjectURL(url);return cb(null);}
    URL.revokeObjectURL(url);
    if(!c.toBlob)return cb(null);
    c.toBlob(function(b){cb(b?{b:b,w:c.width,h:c.height}:null);},"image/jpeg",0.82);};
  img.onerror=function(){URL.revokeObjectURL(url);cb(null);};
  img.src=url;}

/* cb(ok). The date is the day it was added, which is the day it is about. */
function addPhoto(file,cb){
  if(!file||!/^image\//.test(file.type||"image/"))return cb(false);
  shrink(file,function(out){
    if(!out)return cb(false);
    putPhoto(CUR,{id:uid(),d:today(),t:Date.now(),w:out.w,h:out.h,b:out.b},cb);});}
function removePhoto(id,cb){delPhoto(CUR,id,cb);}

/* A profile picture: the middle square of a photo, 256 px a side, as a JPEG data URL
   (about 15–30 KB). It is kept with the profile itself, so it goes into a backup and
   needs no photo store. cb(dataUrl) or cb(null). */
var AV=256;
function avatarFrom(file,cb){squareFrom(file,AV,cb);}
/* A picture of their own exercise (3.77): the machine as their gym has it. Kept with the
   exercise, so in a backup too; a square big enough for the exercise's page, about 35 KB. */
function exPhotoFrom(file,cb){squareFrom(file,400,cb);}
/* A picture of a food they made (owner, 26 Dec): with the food, so in a backup too. Smaller than
   an exercise's, there being more of them: about 20 KB, sharp at a plate's size. */
function foodPhotoFrom(file,cb){squareFrom(file,320,cb);}
function squareFrom(file,AV,cb){
  if(!file||!/^image\//.test(file.type||"image/"))return cb(null);
  var url;
  try{url=URL.createObjectURL(file);}catch(e){return cb(null);}
  var img=new Image();
  img.onload=function(){
    var w=img.naturalWidth,h=img.naturalHeight,side=Math.min(w,h);
    var c=document.createElement("canvas");c.width=AV;c.height=AV;
    var out=null;
    try{
      c.getContext("2d").drawImage(img,(w-side)/2,(h-side)/2,side,side,0,0,AV,AV);
      out=c.toDataURL("image/jpeg",0.84);}catch(e){out=null;}
    URL.revokeObjectURL(url);
    cb(out&&out.indexOf("data:image/jpeg")===0?out:null);};
  img.onerror=function(){URL.revokeObjectURL(url);cb(null);};
  img.src=url;}

export {addPhoto, avatarFrom, exPhotoFrom, foodPhotoFrom, photoById, photoList, removePhoto};
