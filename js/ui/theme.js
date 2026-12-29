/* Bunyan — themes
   The two BUNYAN themes (Blue, the default; Black) and the one place that puts the
   chosen one on screen.

   Every colour lives in index.html's theme blocks; this module only names the themes
   and applies the choice. A theme (data-palette: blue, mono) and a mode
   (data-theme: dark, light) go on html, and every token block keys off the pair. Both
   are the profile's own, so each person on the phone keeps theirs. */
import {S} from "../state.js";
import {isReduced} from "./motion.js";

/* sw: the reference colours each theme is built from. Blue is the default. */
var THEMES=[
  {id:"blue",name:"BUNYAN Blue",sw:["#070B1A","#8AB0EC","#82FC4F"]},
  /* Once Monochrome, then Sage; since 19 Dec black and white (owner: "the colour palette
     … that looks like Uber"). Its id stays "mono", so a stored choice still finds it. */
  {id:"mono",name:"Black",sw:["#000000","#3A3A3C","#FFFFFF"]}];

/* Pink, and Red (owner, 29 Dec), are gone; a profile that chose one is shown Blue (schema's
   tidy() also rewrites the stored choice on the next load). */
function themeOf(){
  var p=S.prefs&&S.prefs.palette;
  return THEMES.some(function(x){return x.id===p;})?p:"blue";}
function modeOf(){return S.theme==="light"?"light":"dark";}
function themeName(id){return (THEMES.filter(function(x){return x.id===id;})[0]||THEMES[0]).name;}

/* The theme's icon (tools/images.py icons): the mark in the theme's colours on its
   ground. Blue's is icon-180.png, the one the manifest and the page start with. */
function iconOf(pal){return pal==="blue"?"icon-180.png":"icon-"+pal+"-180.png";}
/* Which theme's icon the app wears: the theme's own, unless one was chosen in
   Profile → App → App icon ("auto", or no choice, follows the theme). */
function iconPal(){var c=S.prefs&&S.prefs.icon;return /^(blue|mono)$/.test(c)?c:themeOf();}

/* Called by every render. Cheap when nothing changed. The pair is also kept under its
   own small key, which index.html reads before the first paint of the next launch: the
   profile's full record is far too big to parse that early, and without it someone
   on Black saw the default blue for a moment on every start. The status bar
   (theme-color) takes the theme's ground, and the tab's icon and the Home Screen's the
   theme's own, or the one chosen in Settings (the third part of the key). A phone keeps the icon it was given when the app was added to its Home
   Screen; this one is what it is given the next time. */
var last="";
/* The size of the words: 0, 1 or 2 (index.html --tx). Kept under a key of its own too, read before the first paint. */
function textSize(){var n=+(S.prefs||{}).text;return n===1||n===2?n:0;}
var lastT=null;
function applyText(){
  var n=textSize();if(n===lastT)return;lastT=n;
  if(n)document.documentElement.setAttribute("data-text",n);else document.documentElement.removeAttribute("data-text");
  try{localStorage.setItem("bunyan:text",n);}catch(e){}}
function applyLook(){
  applyText();
  /* the fifth part, "a": the mode goes with the phone's; the fourth: the intro next launch, "0" none, "b" short, "f" full (index.html) */
  var pr=S.prefs||{},intro=pr.splash===false?"0":(pr.anim===false||isReduced())?"b":"f";
  var de=document.documentElement,pal=themeOf(),mode=modeOf(),icon=iconPal(),look=pal+"|"+mode+"|"+icon+"|"+intro+(pr.autoLook?"|a":"");
  if(de.getAttribute("data-palette")!==pal)de.setAttribute("data-palette",pal);
  if(de.getAttribute("data-theme")!==mode)de.setAttribute("data-theme",mode);
  if(look===last)return;
  last=look;
  /* "only": this mode as it is, no browser's own dark laid over it (index.html color-scheme). */
  var cs=document.querySelector('meta[name="color-scheme"]');if(cs)cs.setAttribute("content","only "+mode);
  try{localStorage.setItem("bunyan:look",look);}catch(e){}
  var meta=document.querySelector('meta[name="theme-color"]');
  /* Not while the intro shows: it keeps the status bar dark (js/app.js liftSplash). */
  if(meta&&!de.classList.contains("splashing")){
    var bg=getComputedStyle(de).getPropertyValue("--bg").trim();
    if(bg)meta.setAttribute("content",bg);}
  var ic=iconOf(icon),links=document.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]');
  for(var i=0;i<links.length;i++)if(links[i].getAttribute("href")!==ic)links[i].setAttribute("href",ic);}

/* A change of theme or mode cross-fades the whole screen where the browser can (the View
   Transitions API), so it reads as one deliberate change rather than every surface
   switching on its own. Reduced motion, or no support, and it simply changes. */
function changeLook(fn){
  if(document.startViewTransition&&!isReduced()){
    try{document.startViewTransition(fn);return;}catch(e){}}
  fn();}

/* Samsung's browser can lay its own dark over every page whatever the page says; nothing tells the
   app that it does, so the Look sheet says where to turn it off, on that browser only. */
function recolours(){return /SamsungBrowser/.test((typeof navigator!=="undefined"&&navigator.userAgent)||"");}

export {textSize, applyLook, recolours, changeLook, iconOf, iconPal, modeOf, themeName, themeOf, THEMES};
