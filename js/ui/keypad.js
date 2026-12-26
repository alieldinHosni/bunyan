/* Bunyan — the app's own number keypad
   Owner, 10 Nov: sheets with a field "struggle with the keyboard … the app bounces when it
   closes and vice versa". iOS's keyboard tells the page its height only after it has
   finished moving, so whatever makes room for it moves late or twice. A number is typed
   here instead: a keypad the app draws, at the foot of the screen, that it slides in and
   out itself, with the sheet making room in the same motion (--vvh and --kbh, the
   variables every sheet already sizes from, set here to the keypad's height and eased
   with it). The phone's keyboard does not come up for these fields at all
   (inputmode="none" while one is being typed into).

   A number field in a sheet (type=number, or inputmode decimal or numeric) takes it on a
   touch device; a mouse and a hardware keyboard keep typing as they always did. Each key
   writes into the field and sends the input event the field's own handlers listen for,
   so what saves and checks a field is unchanged. "Next" moves to the following number
   field of the sheet; "Done" puts the keypad away. Arabic: the digits are the app's
   (western), as the fields show them. */
import {t} from "../i18n/dict.js";
import {tap} from "./view.js";

var TOUCH=("ontouchstart" in window)||navigator.maxTouchPoints>0;
/* virt: the field is being typed into without the browser's focus (a touch: owner, 21 Dec,
   the fourth time — on iPhone any focus of a field scrolls the page for a keyboard, even one
   asked not to scroll). It wears .kpf as its focus ring instead. */
var pad=null,field=null,H=0,fresh=false,lastKey=0,down=null,virt=false;
function ring(el,on){if(el&&el.classList){el.classList.toggle("kpf",on);if(!on)el.classList.remove("kpsel");}}

function isNum(el){
  if(!el||!el.matches||el.disabled||el.readOnly)return false;
  /* A sheet's fields, and the assessment's (a page, js/ui/views/assess.js: WP-6). */
  if(!box(el))return false;
  if(el.hasAttribute("data-im"))return true;
  var m=(el.getAttribute("inputmode")||"").toLowerCase();
  return el.matches("input")&&(el.type==="number"||m==="decimal"||m==="numeric");}
/* Marked for the keypad before the browser can bring its own keyboard up. A number field
   becomes a text field while it is: a number field throws away "12." as it is typed. */
function mark(el){
  if(!el.hasAttribute("data-im"))el.setAttribute("data-im",el.getAttribute("inputmode")||(el.type==="number"?"decimal":""));
  if(el.type==="number"){el.setAttribute("data-type","number");el.type="text";}
  if(el.getAttribute("inputmode")!=="none")el.setAttribute("inputmode","none");}
function whole(el){var m=(el.getAttribute("data-im")||el.getAttribute("inputmode")||"").toLowerCase();
  return m==="numeric"||el.getAttribute("step")==="1";}
function box(el){return el&&el.closest&&(el.closest("#sheet .sheetbox")||el.closest("#app .as"));}
/* The number fields beside the one typed into: its sheet's, or its page's. */
function fields(){var b=box(field)||document.querySelector("#sheet .sheetbox");
  return b?[].slice.call(b.querySelectorAll("input")).filter(isNum):[];}

function build(){
  pad=document.createElement("div");pad.className="kpad";pad.setAttribute("role","group");pad.setAttribute("aria-label",t("Number keypad"));
  var k=function(v,l,cls,aria){return '<button type="button" class="kp'+(cls?" "+cls:"")+'" data-kp="'+v+'"'+(aria?' aria-label="'+aria+'"':'')+'>'+l+'</button>';};
  pad.innerHTML='<div class="kpad-g">'
   +k("1","1")+k("2","2")+k("3","3")+k("bs",'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11v12H9l-6-6z"/><path d="M12 10l4 4M16 10l-4 4"/></svg>',"fn",t("Delete"))
   +k("4","4")+k("5","5")+k("6","6")+k("next",t("Next"),"fn kp-next")
   +k("7","7")+k("8","8")+k("9","9")+k("done",t("Done"),"fn kp-done")
   +k(".",".","kp-dot")+k("0","0","kp-zero")
   +'</div>';
  document.body.appendChild(pad);
  /* The key presses its key on touch, not on the click after it: quick to type, and
     the field keeps the focus. */
  pad.addEventListener("pointerdown",function(ev){
    var b=ev.target.closest&&ev.target.closest("[data-kp]");ev.preventDefault();if(!b)return;
    press(b.getAttribute("data-kp"));});
  /* Owner, 29 Nov (iPhone): the assessment's fields kept one digit, the last typed.
     Safari can move the focus on a tap even when its pointerdown is cancelled; cancelled
     at the touch and the mouse press too, a key never takes the focus from the field. */
  pad.addEventListener("touchstart",function(ev){ev.preventDefault();},{passive:false});
  pad.addEventListener("mousedown",function(ev){ev.preventDefault();});}

function setVal(v){
  if(!field)return;
  field.value=v;
  field.dispatchEvent(new Event("input",{bubbles:true}));}
function press(k){
  if(!field||!field.isConnected){hide();return;}
  /* a key that types (not Next or Done, which move the focus on purpose) */
  lastKey=k!=="next"&&k!=="done"?Date.now():0;
  tap("light");
  var v=String(field.value||"");
  /* The first digit or point on a field just opened replaces what it held (shown selected),
     as typing over a selection does; Delete edits it instead. */
  if(fresh&&(k==="."||/^[0-9]$/.test(k)))v="";
  if(k!=="next"&&k!=="done"){fresh=false;field.classList.remove("kpsel");}
  if(k==="bs")setVal(v.slice(0,-1));
  else if(k==="done"){field.dispatchEvent(new Event("change",{bubbles:true}));if(virt)hide();else field.blur();}
  else if(k==="next"){var f=fields(),i=f.indexOf(field);field.dispatchEvent(new Event("change",{bubbles:true}));
    if(i>=0&&i<f.length-1)open(f[i+1],virt);else if(virt)hide();else field.blur();}
  else if(k==="."){if(whole(field)||v.indexOf(".")>=0)return;setVal((v||"0")+".");}
  else{if(v==="0")v="";if(v.replace(".","").length>=7)return;setVal(v+k);}}

/* The room the keypad takes, given to the sheet in the same motion it rises in. */
var moveT=0;
/* A tall sheet stays where it is (owner, 21 Dec: Measurements "jumps up when I click on
   it"): lifted by the keypad's whole height it moved the whole sheet up the screen. It keeps
   its height and place, the keypad covers its foot, and it makes room inside itself, so the
   field scrolls into view above the keys. Owner, 21 Dec (3.41): it still jumped, as a sheet
   that fit above the keypad was lifted all the same. Any sheet that leaves room above the
   keys for a field stays put; only one whose top is down by the keys is lifted. */
var ROOM=160,LIFT=0;
function over(on){
  var r=document.documentElement,bx=document.querySelector("#sheet .sheetbox"),ih=window.innerHeight;
  if(!on){r.classList.remove("kpad-over");if(bx&&bx.getAttribute("data-kpfix")){bx.style.height="";bx.removeAttribute("data-kpfix");}return false;}
  if(!bx||!field||!bx.contains(field)||bx.classList.contains("srch"))return false;
  /* The place it stands in, not where a slide has it this moment. */
  var top=ih-bx.offsetHeight;
  if(top>ih-H-ROOM&&(bx.classList.contains("dlgbox")||top-LIFT>=12))return false;
  if(!r.classList.contains("kpad-over")){bx.style.height=bx.offsetHeight+"px";bx.setAttribute("data-kpfix","1");r.classList.add("kpad-over");}
  return true;}
function room(on){
  var r=document.documentElement,ih=window.innerHeight,bx=document.querySelector("#sheet .sheetbox");
  var plain=on&&!!(bx&&field&&bx.contains(field)&&!bx.classList.contains("srch")&&!bx.classList.contains("dlgbox"));
  if(on&&over(true)){r.classList.add("kpad-on");r.style.setProperty("--kbh",H+"px");return;}
  over(false);
  /* The sheet eases to its new room only while the keypad moves, with the keypad. */
  r.classList.add("kpad-move");clearTimeout(moveT);moveT=setTimeout(function(){r.classList.remove("kpad-move");},700);
  r.classList.toggle("kpad-on",on);
  /* A short sheet (weight, steps) is lifted whole, by moving it and nothing else (owner,
     26 Dec: "make sure opening and closing these works smoothly"): resizing the space it
     stands in laid the page out again on every frame, and anything else that set that space
     mid-way dropped the sheet behind the keys. Its empty foot goes behind the keypad. */
  if(plain||r.classList.contains("kpad-lift")){
    r.classList.toggle("kpad-lift",on);
    if(on)r.style.setProperty("--kplift",-LIFT+"px");
    r.style.setProperty("--kbh",(on?H:0)+"px");return;}
  r.style.setProperty("--vvh",Math.round(on?ih-H:ih)+"px");
  r.style.setProperty("--kbh",(on?H:0)+"px");
  if(!on)r.style.setProperty("--vvt","0px");}
function show(){
  if(!pad)build();
  pad.querySelector(".kp-next").hidden=fields().length<2;
  pad.querySelector(".kp-dot").disabled=!!(field&&whole(field));
  if(pad.classList.contains("on"))return;
  /* Measured (and so drawn once, down) before it rises: made and raised in the same moment,
     the first time it came up with no slide. */
  H=pad.offsetHeight;var cs=getComputedStyle(pad);
  LIFT=Math.round(H-Math.max(0,parseFloat(cs.paddingBottom)-parseFloat(cs.paddingTop)));
  pad.classList.add("on");room(true);}
function hide(){
  if(!pad||!pad.classList.contains("on"))return;
  ring(field,false);virt=false;
  pad.classList.remove("on");field=null;room(false);}
/* A field put in sight above the keypad, by scrolling only the sheet: clear of the
   sheet's own floating footer (its Save) and of its sticky head, once the sheet has made
   its room. */
function reveal(){
  setTimeout(function(){
    /* The field typed into now: a sheet redrawn in the meantime has put a new one in. */
    var el=field;if(!el||!el.isConnected)return;
    /* On a page (the assessment) the window scrolls; the page's Next stays above the keypad. */
    if(!el.closest(".sheetbox")){var nav=document.querySelector("#app .as-nav"),
        lim=window.innerHeight-H-(nav?nav.getBoundingClientRect().height:0)-24,
        /* With what is said under the fields, if anything is. */
        er=document.getElementById("as_err"),bot=el.getBoundingClientRect().bottom;
      if(er&&er.textContent)bot=Math.max(bot,er.getBoundingClientRect().bottom);
      if(bot>lim)window.scrollBy({top:bot-lim,behavior:"smooth"});return;}
    var box=el.closest(".sheetbox");
    var r=el.getBoundingClientRect(),limit=window.innerHeight-H,top=box.getBoundingClientRect().top;
    [].forEach.call(box.querySelectorAll(".sfoot,.wu-foot"),function(f){var fr=f.getBoundingClientRect();
      if(fr.height)limit=Math.min(limit,fr.top);});
    var hd=box.querySelector(".sheethead");if(hd)top=Math.max(top,hd.getBoundingClientRect().bottom);
    limit-=12;top+=12;
    if(r.bottom>limit)box.scrollBy({top:r.bottom-limit,behavior:"smooth"});
    else if(r.top<top)box.scrollBy({top:r.top-top,behavior:"smooth"});},
    /* A sheet that stays put scrolls with the keypad as it rises; one that is lifted, once it has its room. */
    document.documentElement.classList.contains("kpad-over")?30:460);}
function open(el,noFocus){
  /* The same field focused again while the keypad is up (a focus that left and came
     back): it goes on as it was. Only a field newly opened is typed over. */
  var again=el===field&&!!pad&&pad.classList.contains("on");
  if(field&&field!==el)ring(field,false);
  field=el;mark(el);virt=!!noFocus;
  if(virt){var ae=document.activeElement;if(ae&&ae!==document.body&&ae!==el&&ae.blur)ae.blur();ring(el,true);}
  else if(document.activeElement!==el){try{el.focus({preventScroll:true});}catch(e){el.focus();}}
  if(again)return;
  /* What it holds selected: the first key types over it (a focused field shows it as a
     selection; one typed into without focus, as .kpsel). */
  fresh=true;if(virt)el.classList.add("kpsel");else{try{el.select();}catch(e){}}
  show();reveal();}

/* A tap that leaves the field. On a button (Save, the X) or the dimmed page, the keypad waits
   for the tap to have done its work: put away at the end of the touch, the sheet moved
   under the finger before the tap was counted, so Save was missed, and a sheet that was
   closing jumped down first. Closed by it, the sheet and the keypad go down together. */
function leaveOn(at){
  var acts=at&&at.closest&&(at.closest("button,a,label,summary,select,[role=button],[data-close]")||(at.classList.contains("sheet")?at:null));
  if(!acts){hide();return;}
  var f=field,T=0,go=function(){clearTimeout(T);document.removeEventListener("click",late);if(field===f)hide();},
    late=function(){setTimeout(go,0);};
  document.addEventListener("click",late);T=setTimeout(go,400);}

/* The number field under a tap: the field itself, or the one whose label (its name, its tile) was tapped. */
function fieldAt(n){
  if(!n||!n.closest)return null;
  var i=n.closest("input");if(i)return i;
  if(n.closest("button,a"))return null;
  var l=n.closest("label");return l&&isNum(l.control)?l.control:null;}
function initKeypad(){
  if(!TOUCH)return;
  /* Before the browser can bring its own keyboard up: the field is marked first. */
  document.addEventListener("touchstart",function(ev){
    var el=fieldAt(ev.target);
    var t0=ev.touches[0];
    if(isNum(el)){mark(el);down={el:el,x:t0.clientX,y:t0.clientY};}else down={el:null,x:t0.clientX,y:t0.clientY,t:ev.target};},{passive:true,capture:true});
  /* The tap on a number field is the app's, not the phone's (owner, 21 Dec, the third time:
     Measurements "bounces up and gets back" before the keypad comes). A field the phone
     focuses itself is scrolled into view for the keyboard it expects, with no keyboard
     coming, and then let go: the bounce. The end of the touch is cancelled, so the phone
     never focuses it, and the keypad's own open() focuses it without a scroll. A touch
     that moved is a scroll and is left alone. */
  document.addEventListener("touchend",function(ev){
    var d=down;down=null;if(!d||!ev.cancelable)return;
    var t1=ev.changedTouches&&ev.changedTouches[0];if(!t1||Math.abs(t1.clientX-d.x)>10||Math.abs(t1.clientY-d.y)>10)return;
    /* A tap anywhere else while a field is typed into without focus: it is left, as a
       focused field is left by a tap elsewhere (not by the keypad's own keys). */
    if(!d.el){if(virt&&field&&!(d.t&&d.t.closest&&d.t.closest(".kpad,.stp"))){field.dispatchEvent(new Event("change",{bubbles:true}));leaveOn(d.t);}return;}
    var el=fieldAt(ev.target);if(el!==d.el||!isNum(el))return;
    ev.preventDefault();open(el,true);},{passive:false,capture:true});
  document.addEventListener("focusin",function(ev){if(isNum(ev.target))open(ev.target);});
  /* A hardware keyboard on a touch screen (an iPad's): with the field typed into without
     focus, its digits, point, Delete and Return go to the field as the keypad's would;
     Return reaches the field as its own, so whatever it does there (save, next) still does. */
  document.addEventListener("keydown",function(ev){
    if(!virt||!field||!field.isConnected||ev.metaKey||ev.ctrlKey||ev.altKey)return;
    var tg=ev.target;if(tg&&tg!==field&&tg.matches&&tg.matches("input,textarea,select,[contenteditable]"))return;
    var k=ev.key;
    if(/^[0-9]$/.test(k)||k==="."||k===","){ev.preventDefault();press(k===","?".":k);}
    else if(k==="Backspace"){ev.preventDefault();press("bs");}
    else if(k==="Enter"&&tg!==field){ev.preventDefault();var f=field;f.dispatchEvent(new Event("change",{bubbles:true}));
      f.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",code:"Enter",bubbles:true,cancelable:true}));if(field===f)hide();}},true);
  /* The field's own − and + (view.js stepperInput) with the keypad up: the focus the tap
     takes is given back to the field, so the keypad stays and the sheet does not move. */
  document.addEventListener("pointerdown",function(ev){
    var b=field&&ev.target&&ev.target.closest&&ev.target.closest(".stp");
    if(b&&box(b)===box(field))lastKey=Date.now();},true);
  document.addEventListener("focusout",function(ev){
    if(ev.target!==field)return;
    var el=field;
    setTimeout(function(){
      if(isNum(document.activeElement))return;
      /* lost to a key just pressed (the phone moved the focus anyway): given back */
      if(el&&el.isConnected&&Date.now()-lastKey<500){try{el.focus({preventScroll:true});}catch(e){el.focus();}return;}
      hide();},0);});
  /* The sheet gone (closed, or redrawn without the field): the keypad goes with it. */
  /* A sheet redrawn while one is typed into puts the field back as it was written: marked
     again at once, so the phone's keyboard never takes over from the keypad. */
  /* A number field is marked as soon as it is drawn, not at the touch: made a text field
     under the finger, the browser lost the touch (its end went nowhere) and focused the
     field its own way, scrolling for a keyboard (owner, 21 Dec). */
  var premark=function(){[].forEach.call(document.querySelectorAll("#sheet input,#app .as input"),function(i){if(!i.hasAttribute("data-im")&&isNum(i))mark(i);});};
  var mo=new MutationObserver(function(){
    premark();
    if(!field)return;
    if(!field.isConnected){var id=field.id,f=id?document.getElementById(id):null;
      if(f&&isNum(f)){field=f;mark(f);if(virt)ring(f,true);}else hide();return;}
    if(field.getAttribute("inputmode")!=="none"||field.type==="number")mark(field);});
  [document.getElementById("sheet"),document.getElementById("app")].forEach(function(n){if(n)mo.observe(n,{childList:true,subtree:true,attributes:true,attributeFilter:["inputmode","type"]});});}

/* For the tests. */
function keypadOn(){return !!(pad&&pad.classList.contains("on"));}
export {initKeypad, keypadOn};
