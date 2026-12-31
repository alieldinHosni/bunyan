/* Bunyan — view
   View state V, shared components, sound, haptics, rest timer. */
import {t} from "../i18n/dict.js";
import {S} from "../state.js";
import {esc, fmtN, num, r1, today} from "../util.js";
import {hb} from "./haptic.js";
import {nextMeal} from "../engine/meals.js";

/* ============================================================ view state */
var V={tab:"train",wbRise:false,fdate:null,food:null,range:90,exd:null,showAll:false,restPaused:false,restLeft:0,train:"days",dayId:null,sheet:null,sd:null,exq:"",exm:"All",exe:"All",exkind:"All",exrole:"primary",previewId:null,
       logIdx:0,draft:{w:0,r:0,rpe:8},restEnd:0,restTotal:0,chartEx:null,cal:0,fresh:-1,
       /* Date bar state. Progress and Food keep separate selected days on purpose —
          Food scopes its whole screen to one day, Progress scopes only the day-specific
          block while the range chips drive the charts. `cal` is the month-grid page
          offset and is shared, because only one of the two bars is ever on screen.
          pdate/pcal were previously created on first use and absent from this literal,
          which made the view state impossible to read off in one place. */
       pdate:null,pcal:false,fcal:false,
       /* Train's day (null follows the clock), its open month, and which way the date
          navigator last moved, so the new date slides in from the right side. */
       tdate:null,tcal:false,dnavDir:0,
       /* The Progress tab's view (overview, strength, body, nutrition) and whether
          Strength's top lifts list shows every lift or the first five. */
       ptab:"overview",pall:false,phalf:"all",
       /* The rest timer has three states, not two: counting, paused, and finished-and
          waiting to be acknowledged. The third is what makes the zero state visible. */
       restDone:false,
       /* When the rest ran out (ms), so the finished screen can count up how long ago:
          a lifter back from a locked phone sees "+1:40", not a frozen 0:00. */
       restOver:0,
       /* Which meal the Food tab has opened, or null for the day's dashboard. It is
          part of the nav route, so back returns to the dashboard, not to the tab. */
       meal:null,
       /* The outdoor activity picked in Log cardio, while its "track it live or log
          one" question is open (js/ui/handlers/session.js). */
       runAct:null,
       bar:20};

var AC=null,beeped=true,lastTick=99,wakeLock=null;
/* One way to end the rest state, because there are ten places that end it — logging a
   set, skipping, jumping exercise, finishing, discarding, leaving. Each of them used to
   clear restEnd and restPaused by hand, and adding a third piece of state plus an alarm
   that must be silenced would have meant getting all ten right and keeping them right.
   The alarm outliving the screen that raised it is the specific failure this prevents. */
function endRest(){
  V.restEnd=0;V.restPaused=false;V.restDone=false;V.restOver=0;
  alarmStop();
}
/* A tab of a page's views changed (Progress, the plan pages): scrolled past the views, the
   page is brought back to them, so the new view starts at its top under them; above them,
   nothing moves (owner, 19 Dec: the bar jumped between the tabs). */
function settleTabs(){
  /* Progress: the views are held at the top (.pghead, sticky). Scrolled to where they are
     held or further, the page goes to the point they are first held at: they stay put, and
     the new view starts at its top under them. */
  var st=document.querySelector("#app .pgstick"),hd=document.querySelector("#app .pghead");
  if(st&&hd){var top=parseFloat(getComputedStyle(hd).top)||0,y0=Math.max(0,st.getBoundingClientRect().top+window.scrollY-top);
    if(window.scrollY>y0)window.scrollTo(0,y0);syncStuck();return;}
  var tb=document.querySelector("#app .psecs");if(!tb)return;
  var y=Math.max(0,tb.getBoundingClientRect().top+window.scrollY-8);
  if(window.scrollY>y)window.scrollTo(0,y);}
/* The held header gets its ground only while it is held, so above that the page's picture shows. */
/* The page has been scrolled, or has nothing to scroll: what Food keeps under its first
   screen shows (index.html .fs-home~*). Said on the page itself, not on the whole app (4.87, owner:
   "it keeps flashing when I open any of the meals pages, and when I get back"): one switch for all
   of them turned as the next page came, too short to scroll, and what the page left behind keeps
   hidden showed on its way out, and again on the way back. A page moved aside or copied keeps its
   own. It fades only under a scroll: a page drawn is as it is from its first frame. */
function syncMore(scroll){
  var r=document.documentElement,a=document.getElementById("app");if(!a)return;
  var on=window.scrollY>12||r.scrollHeight-window.innerHeight<=40;
  /* Training's first screen has what it has (a taller phone shows more of it), so what lands behind the dock is found by
     where it is, once per drawing, before the page has moved (owner, 31 Dec: "doesn't disappear under the dock like Food"). */
  if(scroll!==true&&window.scrollY<=12)underDock(a);
  if(scroll!==true)a.classList.remove("fades");
  if(on!==a.classList.contains("moved")){a.classList.toggle("fades",scroll===true);a.classList.toggle("moved",on);}}
function underDock(a){
  var p=a.querySelector(":scope>.training-program"),n=p&&document.getElementById("nav"),top=n?n.getBoundingClientRect().top:0;if(!p||!top)return;
  var y=window.scrollY,hid=false,l=[];for(var e=p;e;e=e.nextElementSibling)l.push([e,e.getBoundingClientRect()]);
  l.forEach(function(x){hid=hid||x[1].height>0&&x[1].bottom+y>top;x[0].classList.toggle("under",hid);});}
function syncStuck(e){
  /* Held still under a sheet: what the finger does to the sheet is no scroll of the page. */
  if(e&&document.body.style.position==="fixed")return;
  syncMore(!!(e&&e.type==="scroll"));
  var st=document.querySelector("#app .pgstick"),hd=document.querySelector("#app .pghead");if(!st||!hd)return;
  var top=parseFloat(getComputedStyle(hd).top)||0;
  hd.classList.toggle("stuck",st.getBoundingClientRect().top<top-0.5);}
if(typeof window!=="undefined"){window.addEventListener("scroll",syncStuck,{passive:true});window.addEventListener("resize",function(){syncMore();},{passive:true});}
function startRest(e){
  V.restDone=false;V.restOver=0;alarmStop();   /* a new rest replaces the last one's alert */
  audioOn();
  /* A workout logged afterwards has no rests to time. */
  if(!S.prefs.autorest||(S.active&&S.active.past)){V.restEnd=0;return;}
  /* The rest picked for this exercise in this workout (js/ui/lstats.js restSheet), Off
     included; else the plan's. */
  if(e.restSet===0){V.restEnd=0;return;}
  V.restTotal=e.restSet>0?e.restSet:(e.rest||75);
  V.restEnd=Date.now()+V.restTotal*1000;
  beeped=false;lastTick=99;}
/* Safari has no vibration API. The one real tick an iPhone gives a web page is a native
   switch toggled by the person's own tap (tests/haptics.html, owner's iPhone, 3 Nov), so
   the complete-set control is built around one (views/session.js vLogControl). Clicking
   a hidden switch from code, which this file used to do on every tap, gave nothing on
   the same phone and is gone: no stand-in that only pretends to be haptics. tap() is the
   vibration API alone, where there is one. */
var IOS=typeof navigator!=="undefined"&&(/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1));
function canBuzz(){return typeof navigator!=="undefined"&&("vibrate" in navigator||IOS);}
function buzz(ms){
  try{if(navigator.vibrate)navigator.vibrate(ms||10);}catch(e){}}
/* A light tick is one a finger can tell from the next: a ruler thrown across asked for fifty in a
   second, which an Android phone plays as one long buzz (owner, 27 Dec). */
var TICK=0;
function tap(kind){
  if(kind==="light"){var n=Date.now();if(n-TICK<60)return;TICK=n;}
  if(S.prefs.haptic!==false)buzz(kind==="heavy"?18:kind==="ok"?[12,40,12]:9);
}
function audioOn(){
  try{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();
      if(AC.state==="suspended")AC.resume();}catch(err){}}
function tone(freq,at,dur,vol,type){
  if(!AC)return null;
  try{
    var o=AC.createOscillator(),g=AC.createGain(),t0=AC.currentTime+at;
    o.type=type||"sine";o.frequency.setValueAtTime(freq,t0);
    g.gain.setValueAtTime(0.0001,t0);
    g.gain.exponentialRampToValueAtTime(vol||0.22,t0+0.015);
    g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
    o.connect(g);g.connect(AC.destination);o.start(t0);o.stop(t0+dur+0.02);
    return o;
  }catch(err){return null;}}

/* The rest alarm. Eight seconds of a two-tone pattern rather than one beep, because it
   has to be noticed from across a gym floor by someone who is not looking at the phone.
   A single chirp is what the timer had, and it is inaudible at three metres over music.

   Every oscillator is scheduled up front against the audio clock, so the rhythm does not
   depend on setTimeout drift or on the page getting frames — the tab can be throttled
   and the pattern still plays correctly. They are kept so the whole thing can be cut
   short the moment the user acts, which is the common case: nobody waits out eight
   seconds once they have seen it.

   What this deliberately does NOT do, because it cannot: play through the iPhone's
   ring/silent switch, or play while the app is backgrounded or the phone is locked.
   iOS applies the hardware switch to all web audio and suspends the page. There is no
   workaround, so there is no setting pretending otherwise — the screen carries the
   alert on its own instead. */
var ALARM_MS=8000;
var alarmNodes=[],alarmTimer=0;
function alarmStop(){
  for(var i=0;i<alarmNodes.length;i++){try{alarmNodes[i].stop();}catch(e){}}
  alarmNodes=[];
  if(alarmTimer){clearTimeout(alarmTimer);alarmTimer=0;}
}
function alarmStart(){
  alarmStop();
  if(!S.prefs.sound)return;
  audioOn();
  if(!AC)return;
  for(var i=0;i<8;i++){
    var n1=tone(880,i,0.15,0.30,"square");
    var n2=tone(1175,i+0.22,0.15,0.30,"square");
    if(n1)alarmNodes.push(n1);
    if(n2)alarmNodes.push(n2);
  }
  /* Housekeeping only — the oscillators stop themselves. */
  alarmTimer=setTimeout(alarmStop,ALARM_MS+300);
}
var SOUNDS={
  set:     function(){tone(660,0,0.09,0.16);},
  tick:    function(){tone(1046,0,0.05,0.10);},
  /* No rest entry: the timer-zero alert is alarmStart(), which has to run for eight
     seconds and be cancellable — something a fire-and-forget SOUNDS entry cannot be. */
  pr:      function(){[523,659,784,1046].forEach(function(f,i){tone(f,i*0.09,0.20,0.20);});},
  complete:function(){[392,523,659].forEach(function(f,i){tone(f,i*0.12,0.28,0.20);});}
};
function play(name){
  if(!S.prefs.sound)return;
  audioOn();
  var f=SOUNDS[name];if(f)f();}
/* The browser drops the lock whenever the page is hidden (app switch, lock screen)
   and the old handle then stays set, so the lock was never taken again after the
   first time the phone left the app. The release listener clears it, and the
   visibility handler in app.js asks again. */
/* must: whatever the setting says (a tracked run stops being tracked when the screen sleeps). */
async function keepAwake(on,must){
  try{
    if(on&&(must||S.prefs.awake)&&"wakeLock" in navigator&&!wakeLock&&document.visibilityState==="visible"){
      wakeLock=await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release",function(){wakeLock=null;});}
    else if(!on&&wakeLock){var w=wakeLock;wakeLock=null;w.release();}
  }catch(err){wakeLock=null;}}
/* Reversible actions get an undo toast instead of a confirmation dialog. Only things
   that cannot be undone stop to ask. */
/* The part of the screen the keyboard leaves visible, as CSS variables the sheets size
   themselves from. iOS lays fixed elements out against the layout viewport, which the
   keyboard does not shrink, so without this a sheet ran on underneath the keyboard. */
function syncViewport(){
  var vv=window.visualViewport;if(!vv)return;
  var r=document.documentElement.style,ih=window.innerHeight,h=vv.height;
  /* While the keyboard is moving the way it was predicted to (kbPredict), a reading
     from before it moved is not let pull the panel back: iOS reports the new size only
     once the keyboard has finished, and an early scroll event still has the old one.
     Going down, nothing it says in between is taken (owner, 28 Oct: Done on the keyboard
     and the panel bounced): its sizes on the way, and the page's offset still held up
     until the very end, each pulled the panel back up mid-glide. It goes to the whole
     screen once, and the reading after the keyboard has gone settles it. */
  if(Date.now()<KB.until&&(KB.dir<0||h>ih-100))return;
  if(ih-h>120&&KB.hs[KB.kind]!==ih-h){KB.h=ih-h;KB.hs[KB.kind]=ih-h;try{localStorage.setItem("bunyan:kbh",JSON.stringify({ih:ih,hs:KB.hs}));}catch(e){}}
  r.setProperty("--vvh",Math.round(h)+"px");
  r.setProperty("--vvt",Math.round(vv.offsetTop)+"px");
  /* How much of the screen the keyboard covers, for what makes room for it without
     moving (a search sheet's list, js/ui/keyboard.js). */
  r.setProperty("--kbh",Math.max(0,Math.round(ih-h-vv.offsetTop))+"px");}
/* The keyboard, ahead of itself (owner, 28 Oct: the chat "jumps" as the keyboard opens
   and closes). iOS says how much it covers only after it has finished moving, so the
   panel and the sheets, sized from --vvh, moved late and then all at once. Once its
   height is known (the first time it opens), a field taking the focus sets --vvh to what
   the keyboard will leave, and losing it to the whole screen, at that moment: the panel
   glides (its own transition, --m-kb) alongside the keyboard instead of after it. The
   real reading arrives as it finishes and takes over. */
/* Each kind of keyboard is its own height: the number pad, the letters, a search field's
   (and iOS's bar of arrows and ✓ above some of them). Predicted from the last one of the
   same kind, so the real reading as it lands does not move the sheet a second time, the
   bounce (owner, 10 Nov). */
var KB={h:0,dir:0,until:0,t:0,hs:{},kind:"text"};
function kbPredict(up,kind){
  var r=document.documentElement.style,ih=window.innerHeight;
  if(up&&kind)KB.kind=kind;
  if(!KB.read){KB.read=true;
    /* This phone's keyboards, as measured before (the phone's, not a person's: one key for all profiles). */
    try{var k0=JSON.parse(localStorage.getItem("bunyan:kbh")||"null");if(k0&&k0.ih===ih)Object.keys(k0.hs||{}).forEach(function(x){if(!KB.hs[x]&&k0.hs[x]>120&&k0.hs[x]<ih*.7)KB.hs[x]=k0.hs[x];});}catch(e){}}
  /* Never measured yet: about four tenths of an upright iPhone, so the first time moves once too; the real figure puts
     the rest right as the keyboard lands. */
  var kh=KB.hs[KB.kind]||KB.h||(ih>window.innerWidth?Math.round(ih*.395):0);
  if(up&&!kh)return;
  KB.dir=up?1:-1;KB.until=Date.now()+800;
  /* Going down, the panel's room above the dock comes back in the same instant as the
     screen it fills (index.html body.kbdown), not 60ms later when the keyboard flag
     drops: two moves started apart made the glide wobble. */
  var bd=document.body;clearTimeout(KB.t);
  if(up)bd.classList.remove("kbdown");
  else{bd.classList.add("kbdown");KB.t=setTimeout(function(){bd.classList.remove("kbdown");},900);}
  r.setProperty("--vvh",Math.round(up?ih-kh:ih)+"px");
  r.setProperty("--kbh",(up?Math.round(kh):0)+"px");
  if(!up)r.setProperty("--vvt","0px");
  /* Should it never move (a hardware keyboard), the reading wins after the window. */
  setTimeout(syncViewport,820);}
/* undo: a function for the toast's button, which says Undo unless label says
   otherwise ("Show me" for a plan check). */
/* kind "rec": a record set, said with a gold eight-pointed star (the milestones' star on
   Progress) that turns in, and held a little longer than a plain word. */
var STAR8=(function(){var p=[];for(var i=0;i<16;i++){var a=Math.PI/8*i-Math.PI/2,r=i%2?7.6:10;
  p.push((12+r*Math.cos(a)).toFixed(1)+","+(12+r*Math.sin(a)).toFixed(1));}
  return '<svg class="toast-star" viewBox="0 0 24 24" aria-hidden="true"><polygon points="'+p.join(" ")+'"/></svg>';})();
/* Where a toast may sit (NEXT-PHASE.md WP-0). Its place is above the tab bar, which is
   where the Log set button, the workout dock, a sheet's buttons and the number pad also
   live: a record said over Log set hid the button the next tap was for. When its rect
   there would cross a visible primary action, or while a sheet is open, it is said at
   the top instead. In a workout every control counts: a done set's tick and Add a set
   can sit in the toast's place too. */
var TOAST_AVOID=".sess .log,.sess .wkdock,.sess button,.sess [data-logset],#sheet .sheetbox .btn,.sfoot,.kpad.on";
function cross(a,b){return a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;}
function toastAtTop(d){
  if(V.sheet)return true;
  var a=d.getBoundingClientRect(),els=document.querySelectorAll(TOAST_AVOID);
  for(var i=0;i<els.length;i++){
    var b=els[i].getBoundingClientRect();
    if(!(b.width>0&&b.height>0)||getComputedStyle(els[i]).visibility==="hidden")continue;
    if(cross(a,b))return true;}
  return false;}
function toast(msg,undo,label,kind){
  /* A change the coach made says itself in the panel, with its own Undo
     (js/ui/handlers/actions.js): no second word of it over the field. */
  if(V.quietToast)return;
  var old=document.querySelector(".toast");if(old)old.remove();
  var d=document.createElement("div");d.className="toast";d.setAttribute("role","status");
  if(kind==="rec"){d.classList.add("rec");d.insertAdjacentHTML("beforeend",STAR8);}
  var s=document.createElement("span");s.textContent=msg;d.appendChild(s);
  if(undo){
    var b=document.createElement("button");
    b.className="toast-undo";b.type="button";b.textContent=label||t("Undo");
    b.onclick=function(){d.remove();undo();};
    d.appendChild(b);}
  /* Measured where it would sit by default, unseen and without its slide (the slide
     starts it lower), then placed; the animation starts once the style is restored. */
  d.style.visibility="hidden";d.style.animation="none";
  document.body.appendChild(d);
  if(toastAtTop(d))d.classList.add("top");
  d.style.visibility="";d.style.animation="";
  /* Fade out rather than vanish. The keyframes were written for this and nothing was
     adding the class, so toasts blinked out of existence. */
  setTimeout(function(){
    if(!d.parentNode)return;
    d.classList.add("leaving");
    setTimeout(function(){if(d.parentNode)d.remove();},260);
  },undo?5200:kind==="rec"?3600:2600);}

var CUES={
 Push:["Set your shoulder blades down and back before the first rep.",
       "Lower under control, roughly two seconds down.",
       "Stop just short of locking out to keep tension on the muscle.",
       "Drive through the middle of your hand, not the fingers."],
 Pull:["Start from a full stretch, let the shoulder blade travel.",
       "Lead with the elbow, not the hand.",
       "Pause for a second at the point of peak contraction.",
       "Control the way back rather than dropping it."],
 Hinge:["Push the hips back, do not bend the knees first.",
        "Keep the bar or weight close to your legs the whole way.",
        "Back stays flat from head to hips throughout.",
        "Stop when you feel the hamstrings stretch, not when you reach the floor."],
 Squat:["Brace your core before you descend, not after.",
        "Knees track over the toes, never collapse inward.",
        "Go to the depth you can control with a flat back.",
        "Drive the floor away rather than thinking about standing up."],
 "Elbow flexion":["Keep elbows pinned at your sides.",
        "No swinging. If the body moves, the weight is too heavy.",
        "Squeeze hard at the top, lower slowly.",
        "Full range beats extra load here."],
 "Elbow extension":["Elbows stay fixed, only the forearm moves.",
        "Keep the shoulder still throughout.",
        "Full lockout at the end of each rep.",
        "Lighter and stricter works better than heavy and loose."],
 Isolation:["Light weight, slow tempo, no momentum.",
        "Lead with the elbow or the working joint.",
        "Pause at the top of every rep.",
        "Feel the target muscle, not the joints."],
 Isometric:["Brace hard before the clock starts.",
        "Breathe normally, do not hold your breath.",
        "Keep a straight line from head to heels.",
        "Stop when form breaks, not when the time is up."],
 Core:["Move slowly. Speed makes it easier, not harder.",
       "Keep the lower back pressed down.",
       "Exhale as you contract.",
       "Quality over reps."],
 Mobility:["Ease into the position, never force it.",
       "Breathe out as you deepen the stretch.",
       "Hold, do not bounce.",
       "Mild tension is fine, sharp pain is not."],
 Conditioning:["Start easier than you think you need to.",
       "Keep the effort steady rather than sprinting and stopping.",
       "Land softly if the movement involves jumping.",
       "Stop with something left in the tank."]
};
var MISTAKES={
 Push:["Bouncing the weight off the chest","Flaring the elbows straight out","Half reps at the bottom"],
 Pull:["Yanking with the lower back","Cutting the stretch short","Curling the arms instead of driving the elbows"],
 Hinge:["Rounding the lower back","Turning it into a squat","Chasing weight before the movement is learned"],
 Squat:["Knees caving inward","Heels lifting off the floor","Cutting depth to add plates"],
 "Elbow flexion":["Swinging the torso","Elbows drifting forward","Stopping halfway down"],
 "Elbow extension":["Elbows flaring out","Moving the shoulder","Loading too heavy and losing the lockout"],
 Isolation:["Using momentum","Going too heavy","Rushing the eccentric"],
 Isometric:["Hips sagging or piking","Holding the breath","Chasing time over position"],
 Core:["Pulling with the neck","Arching the lower back","Going too fast"],
 Mobility:["Bouncing","Forcing past pain","Holding the breath"],
 Conditioning:["Starting too hard","Landing stiff-legged","Ignoring form once tired"]
};
/* The pattern's list is the fallback. Where the name says which movement it is, its
   own mistakes are listed instead — "bouncing the weight off the chest" is a bench
   press fault, not an overhead press one. First match wins, so the order matters. */
var MISTAKE_BY_NAME=[
 [/overhead|shoulder press|military|arnold|push press|landmine press/i,
  ["Arching the lower back to finish the rep","Pressing forward instead of straight up","Stopping short of lockout overhead"]],
 [/push-?up/i,["Hips sagging","Flaring the elbows straight out","Half reps at the bottom"]],
 [/\bdips?\b/i,["Sinking so deep the shoulders roll forward","Swinging the legs","Shrugging at the top"]],
 [/fly|flye|pec deck/i,["Bending and straightening the elbows until it becomes a press","Stretching past what the shoulder can control","Swinging the weight together"]],
 [/lateral raise|side raise|upright row/i,["Swinging up with the hips","Shrugging the shoulders to the ears","Raising the hands above the elbows"]],
 [/face pull|rear delt|reverse fl/i,["Pulling with the lower back","Shrugging","Going too heavy to feel the back of the shoulder"]],
 [/pulldown|pull-?up|chin-?up/i,["Leaning far back and rowing it down","Cutting the stretch at the top","Pulling with the hands instead of driving the elbows down"]],
 [/\brow/i,["Standing up out of the hinge to move the weight","Shrugging instead of pulling the elbows back","Cutting the stretch short"]],
 [/hip thrust|glute bridge|\bbridge/i,["Arching the lower back at the top","Pushing through the toes","Rushing past the squeeze at the top"]],
 [/deadlift|\brdl\b|romanian|good morning/i,["Rounding the lower back","Letting the bar drift away from the legs","Turning it into a squat"]],
 [/lunge|split squat|step-?up|bulgarian/i,["Front knee caving inward","Pushing off the back foot","Stance so narrow the balance goes"]],
 [/hanging|leg raise|knee raise/i,["Swinging the legs","Dropping it on the way down","Arching the lower back"]],
 [/leg press|hack/i,["Lower back peeling off the pad","Locking the knees hard at the top","Knees caving inward"]],
 [/leg extension/i,["Kicking the weight up","Lifting the hips off the seat","Dropping it on the way down"]],
 [/leg curl/i,["Hips lifting off the pad","Swinging the weight up","Stopping short of the full curl"]],
 [/calf/i,["Bouncing at the bottom","Half range, no full stretch","Bending the knees to help"]],
 [/shrug/i,["Rolling the shoulders","Bending the elbows","A weight too heavy to hold at the top"]],
 [/curl/i,["Swinging the torso","Elbows drifting forward","Stopping halfway down"]],
 [/tricep|pushdown|skull|extension/i,["Elbows flaring out","Moving the shoulder","Losing the lockout to go heavier"]]
];
/* The library files crunches and leg raises as pulls and calf raises as pushes: the words written for a row or a
   press ("lead with the elbow", "curling the arms") are not theirs (4.54). */
function wordsOf(pattern,muscle){
  if(!/^(Pull|Push|Elbow)/.test(pattern||""))return pattern;
  if(muscle==="Core")return "Core";
  if(/^(Calves|Adductors|Glutes|Neck)$/.test(muscle)||/^(Quads|Hamstrings)$/.test(muscle)&&pattern!=="Pull")return "Isolation";
  return pattern;}
function mistakesFor(name,pattern){
  for(var i=0;i<MISTAKE_BY_NAME.length;i++)if(MISTAKE_BY_NAME[i][0].test(name||""))return MISTAKE_BY_NAME[i][1];
  return MISTAKES[pattern]||MISTAKES.Isolation;}
function head(title,sub){
  return '<div class="screen"><div><h1>'+esc(title)+'</h1>'
   +(sub?'<p class="sub">'+esc(sub)+'</p>':'')+'</div>'
   +'<span class="wm">BUNYAN</span></div>';}
function streak(){
  if(!S.sessions.length)return 0;
  var days={};S.sessions.forEach(function(x){days[x.date]=1;});
  var n=0,d=new Date();
  if(!days[today()]){d.setDate(d.getDate()-1);}
  for(var i=0;i<400;i++){
    var iso=new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
    if(days[iso]){n++;d.setDate(d.getDate()-1);}
    else break;}
  return n;}
function recentPR(){
  for(var i=0;i<S.sessions.length;i++){
    var s2=S.sessions[i],best=null;
    for(var j=0;j<s2.entries.length;j++){
      var e=s2.entries[j];
      e.sets.forEach(function(x){
        if(num(x.w)&&(!best||num(x.w)>best.w))best={n:e.name,w:num(x.w),r:num(x.r),d:s2.date};});}
    if(best)return best;}
  return null;}
/* The ring's centre number counts up: it is the one figure on Home that the user just
   changed by logging food. data-count-to is the opt-in the painter looks for, and the
   text content is already the final value, so a reduced-motion paint is correct before
   anything animates. */
function ring(pct,color,label,value){
  var R=34,C=2*Math.PI*R,off=C*(1-Math.min(1,pct));
  return '<svg viewBox="0 0 80 80" style="width:80px;height:80px">'
   +'<circle cx="40" cy="40" r="'+R+'" stroke="var(--raised)" stroke-width="7" fill="none"/>'
   +'<circle cx="40" cy="40" r="'+R+'" stroke="'+color+'" stroke-width="7" fill="none"'
   +' stroke-linecap="round" stroke-dasharray="'+C+'" stroke-dashoffset="'+off+'"'
   +' transform="rotate(-90 40 40)"/>'
   +'<text x="40" y="38" text-anchor="middle" font-size="15" font-weight="700" fill="var(--text)" data-count-to="'+value+'">'+fmtN(value)+'</text>'
   +'<text x="40" y="52" text-anchor="middle" font-size="9" fill="var(--dim)">'+label+'</text></svg>';}

function sparkline(vals,labels,color){
  if(vals.length<2)return '<p class="tiny">'+t("Log at least two entries to see a chart.")+'</p>';
  var w=320,h=110,pad=6;
  var mn=Math.min.apply(null,vals),mx=Math.max.apply(null,vals);
  if(mx===mn){mx=mn+1;mn=mn-1;}
  var pts=vals.map(function(v,i){
    var x=pad+i*(w-2*pad)/(vals.length-1);
    var y=pad+(h-2*pad)*(1-(v-mn)/(mx-mn));
    return [r1(x),r1(y)];});
  var d=pts.map(function(p,i){return (i?"L":"M")+p[0]+" "+p[1];}).join(" ");
  var area=d+" L"+pts[pts.length-1][0]+" "+h+" L"+pts[0][0]+" "+h+" Z";
  return '<svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" style="width:100%;height:110px">'
   +'<path d="'+area+'" fill="'+color+'" opacity=".13"/>'
   +'<path class="line" d="'+d+'" fill="none" stroke="'+color+'" stroke-width="2.2" stroke-linejoin="round"/>'
   +pts.map(function(p){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="2.6" fill="'+color+'"/>';}).join("")
   +'</svg><div class="row tiny" style="margin-top:2px"><span>'+esc(labels[0])
   +'</span><span>'+esc(labels[labels.length-1])+'</span></div>';}

/* Held for seconds: by its name, or because the plan said so (an imported "3 × 40s"). */
function ex_isTimed(e){
  return e.kind==="timed"||!!e.timed||!!(e.planned&&e.planned.timed)
    ||/Hold|Plank|Wall Sit|Balance|Isometric|Stretch|Dead Hang|L-Sit|Carry|Farmer/i.test(e.name);}
/* The same, with the figure a field: tap it and type any number (456 steps, not only
   what the buttons step through). Focusing it selects it, so typing replaces it.
   whole: true for a count, which brings up the plain number pad. */
/* The period a change is measured over, said the same way on every screen: the
   amount, then "in 9 days". */
function inDays(n){return n==null?"":n===1?t("in 1 day"):t("in {n} days").replace("{n}",n);}
var TOUCHED=typeof window!=="undefined"&&(("ontouchstart" in window)||navigator.maxTouchPoints>0);
function stepperInput(id,val,step,unit,whole){
  return '<div class="steps"><button class="stp" data-stp="'+id+'" data-d="-'+step+'"'
   +' aria-label="'+t("Less")+' '+esc(unit)+'">&minus;</button>'
   /* The weigh-in's and the steps' sheets (bw, st), on a touch screen: the app's keypad types
      them (js/ui/keypad.js), marked for it from the start, so the phone's keyboard can never
      come up first, even for a focus from code. The workout's fields keep the phone's. */
   +'<div class="stv"><input class="stn" id="in_'+id+'" '+(TOUCHED&&(id==="bw"||id==="st"||id==="gw")?'type="text" data-type="number" data-im="'+(whole?'numeric':'decimal')+'" inputmode="none"':'type="number" inputmode="'+(whole?'numeric':'decimal')+'"')+' enterkeyhint="done" '
   +(whole?'step="1" min="0" ':'')
   +'value="'+val+'" aria-label="'+esc(unit)+'"><div class="stu">'+unit+'</div></div>'
   +'<button class="stp" data-stp="'+id+'" data-d="'+step+'"'
   +' aria-label="'+t("More")+' '+esc(unit)+'">+</button></div>';}
/* The segmented control: the dock's sliding indicator, for any row of equal choices
   that picks one view of the same thing — Progress's sections and ranges, the
   add-food tabs, a filter. One element slides between the cells by transform, so
   the choice moves rather than blinking from one place to another, and the row never
   changes size.

   o.items   [[value, label, accessible name?, icon?], …] (an icon is inner SVG markup on
             the 24 grid, the caller's constant; with one, every cell has the icon's room)
   o.value   the selected value
   o.attr    the data attribute each button carries (the click handler's key)
   o.label   the group's accessible name
   o.tabs    true for a tablist (it switches what is shown below), else a button group
   o.soft    a secondary control: tinted indicator rather than the solid accent
   o.key     a stable data-k, so the patcher keeps the element and the slide can run
   o.row     icons beside their words rather than over them (a low control)
   o.bare    icons alone, the word only in each cell's accessible name (items[i][2]) */
/* What a note is kept with: the workout open, or the one just finished. */
function noteOf(){return S.active||V.fin&&V.fin.id&&S.sessions.filter(function(x){return x.id===V.fin.id;})[0]||null;}
function seg(o){
  var items=o.items||[],idx=0,ic=items.some(function(it){return it[3];});
  items.forEach(function(it,i){if(String(it[0])===String(o.value))idx=i;});
  return '<div class="seg'+(o.soft?' soft':'')+(ic?' ic':'')+(o.row?' row':'')+(o.bare?' bare':'')+(o.cls?' '+o.cls:'')+'" data-k="'+esc(o.key||o.attr)+'"'
   +' role="'+(o.tabs?'tablist':'group')+'" aria-label="'+esc(o.label||"")+'"'
   +' style="--n:'+items.length+';--i:'+idx+'">'
   +'<span class="seg-ind" aria-hidden="true"></span>'
   +items.map(function(it,i){
     var on=i===idx;
     /* A choice ticks under the finger (owner, 19 Dec: "the haptic touch on the button used
        very well"); a tablist stays a plain button, hb() leaves any role but a switch. */
     return hb('<button type="button" class="seg-b'+(on?' on':'')+'" data-'+o.attr+'="'+esc(it[0])+'"'
      +(o.tabs?' role="tab" aria-selected="'+on+'" tabindex="'+(on?0:-1)+'"':' aria-pressed="'+on+'"')
      +(it[2]?' aria-label="'+esc(it[2])+'"':'')+'>'
      /* it[3], an icon's inner markup on the 24 grid: the module's own constant, never text. */
      +(ic?'<svg class="seg-i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+(it[3]||'')+'</svg>'+(o.bare?'':'<span class="seg-l">'+esc(it[1])+'</span>'):esc(it[1]))
      +'</button>');}).join("")
   +'</div>';}

function progressBar(cur,goal,color){
  var p=goal?Math.min(1,cur/goal):0;
  return '<div class="bar"><i style="width:'+(p*100)+'%;background:'+color+'"></i></div>';}



/* Rest-timer bookkeeping lives here with the timer it belongs to; app.js drives it
   through these rather than assigning to an imported binding. */
function setBeeped(b){beeped=b;}
/* ---- the live workout's position and rest, kept with the workout ----------------
   V is memory only, so the exercise you were on and a running rest used to vanish on
   a reload or when iOS reclaimed the tab. They are written onto S.active whenever
   they change, and read back when the app starts. Returns true when something
   changed, so the caller knows to save. */
function syncWorkoutState(){
  var a=S.active;if(!a)return false;
  var changed=false;
  if(a.idx!==V.logIdx){a.idx=V.logIdx;changed=true;}
  var r=(V.restEnd||V.restPaused||V.restDone)
    ?{end:V.restEnd,total:V.restTotal,paused:!!V.restPaused,left:V.restLeft||0,done:!!V.restDone,over:V.restOver||0}:null;
  var was=a.rest?JSON.stringify(a.rest):"null",now=r?JSON.stringify(r):"null";
  if(was!==now){a.rest=r;changed=true;}
  return changed;
}
/* On start-up: put the workout back where it was. A rest that ran out while the app
   was closed comes back as finished, silently — the moment for the alarm has passed. */
function restoreWorkoutState(){
  var a=S.active;if(!a)return;
  V.logIdx=Math.max(0,Math.min(a.entries.length-1,Math.round(num(a.idx,0))));
  var r=a.rest;
  if(r){
    V.restTotal=num(r.total,75);
    if(r.paused){V.restPaused=true;V.restLeft=num(r.left,0);V.restEnd=0;}
    /* When it ran out is kept, so the screen can say how long ago (restOver). */
    else if(r.done||num(r.end)<=Date.now()){V.restOver=num(r.over)||num(r.end)||0;V.restEnd=0;V.restDone=true;beeped=true;}
    else{V.restEnd=num(r.end);beeped=false;lastTick=99;}
  }
}
function setLastTick(v){lastTick=v;}

/* Pinning the page while a sheet is open. overscroll-behavior stops a scroll that
   starts inside the sheet from chaining outwards, but it does nothing about a drag
   beginning on the backdrop or on a part of the sheet that does not scroll — that
   still moves the page underneath. On iOS, overflow:hidden on the body does not hold
   either. Fixing the body and putting the offset back afterwards is what works. */
var _lockY=0,_locked=false;
function lockScroll(on){
  on=!!on;
  /* Re-locking would read a scroll position of zero, because the body is already
     pinned, and the page would jump to the top when the sheet closed. */
  if(on===_locked)return;
  _locked=on;
  var b=document.body,d=document.documentElement;
  if(on){
    /* Taking the body out of flow empties the document, so its scroll height drops to
       one viewport and the page stops being scrollable. Safari reads that as "nothing
       to scroll", brings its collapsed toolbar back, and the visual viewport shrinks —
       which moves everything pinned to the bottom of it, the nav included. Closing the
       sheet makes the page scrollable again, but the toolbar stays out until something
       scrolls, so the nav is still displaced afterwards. That is the "shifted again
       after a sheet closes" report, and it is why tapping another tab fixes it.

       Holding the height the document had keeps it exactly as scrollable as it was, so
       the toolbar never changes state and nothing pinned to the viewport moves. */
    _lockY=window.pageYOffset||d.scrollTop||0;
    d.style.height=d.scrollHeight+"px";
    b.style.position="fixed";
    b.style.top=(-_lockY)+"px";
    b.style.left="0";b.style.right="0";b.style.width="100%";
  }else{
    b.style.position="";b.style.top="";
    b.style.left="";b.style.right="";b.style.width="";
    d.style.height="";
    window.scrollTo(0,_lockY);
    /* Unpinning restores the page's own height and scroll, and the visible viewport is
       measured again: a sheet that closed with the keyboard up, or after the toolbar
       moved, otherwise left --vvh at its old value and the next sheet sized from it. */
    syncViewport();
  }
}


/* Reordering is a mode you turn on. The grips used to sit on every row, at the right
   edge where a thumb scrolls, and took the touch outright — so a scroll that began on
   one moved the row. Now a list shows its grips only after Reorder; the ✕s step aside
   while it is on, and Done puts the list back. Train's days and exercises and Food's
   meals all use it. */
/* edit: the list's Edit mode (remove and move), else Reorder alone. */
function reorderBtn(key,on,edit){
  return '<button class="tlink dreorder'+(on?' on':'')+'" data-reorder="'+key+'" aria-pressed="'+on+'">'
   +esc(t(on?"Done":edit?"Edit":"Reorder"))+'</button>';}
var GRIPSVG='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/>'
  +'<circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
/* The date Food is showing: today unless another day was picked. UI state, so it
   lives here and not in the engine. */
function curDate(){return V.fdate||today();}
/* The meal a quick add goes into: the next one not yet logged on that date. */
function mealNow(d){return nextMeal(d||curDate());}

/* Sheets that come with a page loaded on demand (js/ui/team.js): name → what draws it. */
var SHEETS={};
export {noteOf, SHEETS, syncMore, settleTabs, syncStuck, buzz, canBuzz, curDate, inDays, kbPredict, mealNow, GRIPSVG, reorderBtn, mistakesFor, wordsOf, syncViewport, syncWorkoutState, restoreWorkoutState, alarmStart, alarmStop, audioOn, beeped, CUES, endRest, ex_isTimed, head, keepAwake, lastTick, lockScroll, MISTAKES, play, progressBar, recentPR, ring, seg, setBeeped, setLastTick, sparkline, STAR8, startRest, stepperInput, streak, tap, toast, V};
