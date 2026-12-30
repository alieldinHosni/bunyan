/* Bunyan — a program built for the person, from nothing (owner, 2 Nov: "the food and
   workout plan are not customised based on each person … you have ready templates,
   which shouldn't be the case: everything should be tailored to the user's input and
   assessment")

   The templates gave every lifter one of a dozen weeks, adjusted. This builds the week:

   1. How much each muscle gets. Hard sets a week from the range for the person's
      experience (js/coach/landmarks.js RANGE): the middle of it, the top for the muscles
      they asked to bring up, the bottom when sleep is short or stress high (recovery is
      slower; js/knowledge/adherence.js on sleep). A goal not trained for size keeps
      every muscle trained at the bottom of the range; the textbook's adaptation table
      sets its sets and reps per exercise afterwards.
   2. How often. Each big muscle twice a week where the days allow, more when its sets
      would not fit in two sessions (SESSION sets a session, a working limit, not a
      sourced figure); small ones as often as their sets need.
   3. On which days. The training days sit where the person trains them (the weekdays
      they gave, or spread evenly), and a muscle's sessions are placed at least two days
      apart: the textbook's rule, a rest day between sessions on the same muscles
      (acute-variables · frequency). Among the placements that keep it, the one that
      puts it with the muscles it works with (a press trains chest, shoulders and
      triceps; a row back and biceps) and on the lighter days wins. With few days this
      comes out as the whole body each time; with more, halves and then parts of the
      body, because that is what the rest rule and the grouping leave, not because a
      template said so.
   4. Which exercises. For each muscle on each day, the movement it has not had yet this
      week first (a vertical pull, then a row; a squat, then a lunge), compound before
      isolation; only what the person owns, nothing that loads a sore spot, nothing they
      hid, the ones they starred first, then the familiar ones.
      Among those, the ones that suit the person best (suit, below).
   5. In order: the muscles they asked for first, compounds before isolation (the
      textbook's order: the priority first, multi-joint before single-joint).

   What comes out is the week's skeleton: days, their exercises, a set count per
   exercise. js/engine/plan.js then doses it (sets, reps, rest and effort from the goal,
   experience and the textbook's adaptation table), fits each day to the session length
   and balances the weekly volume, as it does for any program.

   buildWeek(p, gear, h) → {name, days:[{name, wd, ex:[{name, muscle, sets}]}], why[]}
     p: the profile (days, mins, level, goal, sleep, stress, focus, wd);
     h: the plan engine's helpers, passed in so this file imports nothing above it:
        usable(name, gear), avoids(name, limits), familiar() → {name:1} they have logged,
        pool {name:1} the app's programs use, dose(name) → {sets, rest}, train(goal),
        favs[], skip[], skilled, weekdays(n) → ISO weekdays. */
import {needsOf, onOwn} from "../data/gearart.js";
import {exRec, EXDB, isCompound, LIB, movementOfEx, muscleOf, secondaryOf} from "../data/exercises.js";
import {isActivity} from "../data/activities.js";
import {liftMins, RANGE, recoverOf, statusOf} from "../coach/landmarks.js";
import {focusMuscles, focusParts, works} from "../data/parts.js";

var BIG=["Chest","Back","Quads","Shoulders","Hamstrings","Glutes"];
var GROUP={Chest:"push",Shoulders:"push",Triceps:"push",Back:"pull",Biceps:"pull",Forearms:"pull",
  Quads:"legs",Hamstrings:"legs",Glutes:"legs",Calves:"legs",Adductors:"legs",Core:"core"};
var SESSION=10;
var TIMED=/plank|hold|hang|wall sit|bridge hold|isometric|stretch/i;

/* Weekly hard sets each muscle is built to. */
function targets(p,train){
  var r=RANGE[statusOf(p)],lo=r[0],hi=r[1],mid=Math.round((lo+hi)/2);
  var rec=recoverOf(p),slow=rec===-1,focus=focusMuscles(p.focus),out={};
  BIG.concat(["Biceps","Triceps"]).forEach(function(m){
    var t=train==="hyp"?(rec===-0.5?Math.round((lo+mid)/2):rec===1?mid+Math.max(1,Math.round((hi-mid)/3)):mid):lo;
    if(slow)t=lo;
    if(focus.indexOf(m)>=0)t=train==="hyp"?hi:mid;
    out[m]=t;});
  /* The arms get much of their work from presses and rows (half a set each); their own
     exercises make up the rest, so they are built to less of their own. */
  out.Biceps=Math.max(4,Math.round(out.Biceps*(focus.indexOf("Biceps")>=0?0.7:0.5)));
  out.Triceps=Math.max(4,Math.round(out.Triceps*(focus.indexOf("Triceps")>=0?0.7:0.5)));
  out.Calves=focus.indexOf("Calves")>=0?8:6;
  out.Core=focus.indexOf("Core")>=0?8:6;
  /* Forearms and the inner thighs get work from every pull and every squat; their own
     exercises go in only when they are asked for (js/engine/volume.js counts them, does
     not judge them), at the calves' figure. */
  if(focus.indexOf("Forearms")>=0)out.Forearms=6;
  if(focus.indexOf("Adductors")>=0)out.Adductors=6;
  return out;}

/* Days apart on the weekly cycle, both ways round. */
function gap(a,b){var d=Math.abs(a-b)%7;return Math.min(d,7-d);}
function combos(n,k){
  var out=[];
  (function rec(start,acc){
    if(acc.length===k){out.push(acc.slice());return;}
    for(var i=start;i<n;i++){acc.push(i);rec(i+1,acc);acc.pop();}})(0,[]);
  return out;}

/* The day sets a muscle can be trained on: every pair at least two days apart, all round
   the week (the textbook's rest day between sessions on the same muscles). */
function spaced(pos,k){
  return combos(pos.length,k).filter(function(c){
    for(var i=0;i<c.length;i++)for(var j=i+1;j<c.length;j++)if(gap(pos[c[i]],pos[c[j]])<2)return false;
    return true;});}
/* Where each muscle's sessions go: [{muscle, days:[i…], sets}] and, per day, its muscles.
   The muscles that work together go together (UNITS: a press trains chest, shoulders
   and triceps; a row back and biceps; the legs as one), so a unit is placed as one, and
   every way of placing the three is tried: each on as many days as its sets need (two
   at least, three at most), the rest day kept for each, every training day used, the
   days' work as even as it can be, and with four days or more, an upper day not also a
   leg day. The core goes on the lightest days. */
var UNITS={push:["Chest","Shoulders","Triceps"],pull:["Back","Biceps","Forearms"],legs:["Quads","Hamstrings","Glutes","Calves","Adductors"]};
function place(T,pos,p){
  var n=pos.length,focus=focusMuscles(p.focus),names=Object.keys(UNITS);
  var opts=names.map(function(u){
    var f=2,top;UNITS[u].forEach(function(m){if(T[m])f=Math.max(f,Math.ceil(T[m]/SESSION));});
    /* Three days or fewer, each a rest day apart: every muscle every session, the whole
       body each time, as the rest rule allows. */
    if(n<=3)f=n;
    /* Nothing to pull on: pressing and legs take the days between them. */
    if(n>3&&!UNITS.pull.some(function(m){return T[m];}))f=Math.max(f,Math.ceil(n/2));
    f=Math.min(f,3,n);
    var c=[];while(f>=1&&!(c=spaced(pos,f)).length)f--;
    /* Fixed days next to each other (3.88: Wed, Thu, Fri left Thursday empty): fewer
       sessions for a muscle are tried too, so every day asked for has its work. */
    top=f;if(n<=3&&c.length&&top<n)for(var g=top-1;g>=1;g--)c=c.concat(spaced(pos,g));
    var w=0;UNITS[u].forEach(function(m){w+=T[m]||0;});
    return {u:u,c:c.length?c:[[0]],w:w,top:top};});
  var best=null;
  (function rec(i,pick){
    if(i===names.length){
      var load=pos.map(function(){return 0;}),has=pos.map(function(){return {};}),sc=0;
      pick.forEach(function(c,k){sc-=Math.max(0,opts[k].top-c.length)*2;c.forEach(function(d){load[d]+=opts[k].w/c.length;has[d][opts[k].u]=1;});});
      for(var d=0;d<n;d++){
        if(!load[d])sc-=10;
        if(n>=4&&has[d].legs&&(has[d].push||has[d].pull))sc-=2;
        if(has[d].push&&has[d].pull&&!has[d].legs)sc+=0.5;}
      sc-=(Math.max.apply(null,load)-Math.min.apply(null,load))*0.1;
      if(!best||sc>best.sc+1e-9)best={sc:sc,pick:pick.slice()};
      return;}
    opts[i].c.forEach(function(c){pick.push(c);rec(i+1,pick);pick.pop();});})(0,[]);
  var on=pos.map(function(){return {};}),load=pos.map(function(){return 0;}),plan=[];
  best.pick.forEach(function(c,k){
    UNITS[opts[k].u].forEach(function(m){
      if(!T[m])return;
      c.forEach(function(d){on[d][m]=T[m]/c.length;load[d]+=T[m]/c.length;});
      plan.push({muscle:m,days:c,sets:T[m]/c.length});});});
  if(T.Core){
    var k=n>=3?2:1,cs=spaced(pos,k);while(!cs.length&&k>1)cs=spaced(pos,--k);
    var lc=cs.sort(function(a,b){
      var la=0,lb=0;a.forEach(function(d){la+=load[d];});b.forEach(function(d){lb+=load[d];});return la-lb;})[0]||[0];
    lc.forEach(function(d){on[d].Core=T.Core/lc.length;});
    plan.push({muscle:"Core",days:lc,sets:T.Core/lc.length});}
  /* Built in this order: the priority first, then the big muscles, the most work first. */
  plan.sort(function(a,b){
    var fa=focus.indexOf(a.muscle)>=0?1:0,fb=focus.indexOf(b.muscle)>=0?1:0;
    if(fa!==fb)return fb-fa;
    var ba=BIG.indexOf(a.muscle)>=0?1:0,bb=BIG.indexOf(b.muscle)>=0?1:0;
    return bb-ba||T[b.muscle]-T[a.muscle];});
  return {plan:plan,on:on};}

/* The exercises a muscle may be trained with, best first. The pool is the movements the
   app's own programs are written with (js/data/splits.js: the presses, rows, squats,
   hinges and curls a coach would write), plus what the person starred or has logged.
   The library holds far more (slams, olympic lifts, strongman, jumps); those are kept
   for anyone who picks them, never put in a week on their own. Only when the person's
   equipment leaves a muscle nothing from that pool does the wider library fill in, and
   then only plain strength movements at a beginner or intermediate level. */
/* ---- which of them suits this person (owner, 26 Dec: "different exercises might be added for
   different people … put a really good algorithm behind it") ------------------------------
   Every muscle has several movements that train it. Which one comes first was the alphabet's
   choice: a barbell squat for a first week, for a 70-year-old and for an advanced lifter alike.
   Now each is scored against the answers, one line of the knowledge base (js/knowledge) at a
   time. A score only orders what is already allowed: kit, sore spots, conditions and lifts left
   out are ruled out before this, and what the person starred or has logged still comes first.
     modalities.js · machines        "new clients, people lacking stability"; "may not suit
                                      athletic-performance goals"; for a higher body weight "prefer
                                      dumbbells, cables, tubing"
     modalities.js · free weights    "may be too hard for beginners until technique is mastered";
                                      "challenge the core stabilisation system"
     modalities.js · elastic         not for maximal strength or hypertrophy: heavy loads are needed
     conditions.js · older adults    "guard against falls": "seated machines, progressing to standing"
     conditions.js · youth           "progress by postural control, not by weight lifted"
     acute-variables.js              strength and size need stable conditions; stabilisation and
                                      endurance want "standing, single-leg"
     imbalances.js · sitting         rounded shoulders: more pulling; MOVEMENT_FAULTS: the
                                      underactive muscles of what their squat check showed
   The size of each step is ours (the book ranks, it does not score). Their sex changes nothing
   here, on purpose: the book finds the same methods work for both, and the gap narrows or goes
   once body composition is counted (conditions.js, pregnancy.sexDifferences). Nor is anything
   read into their weight: only the box they tick themselves (conditions.js in this folder). */
/* Knees that cave in or feet that turn out: the outer hip (gluteus medius) is named weak in both. */
function weakHip(p){return ((p&&p.faults)||[]).some(function(x){return x==="ohsa_knees_in"||x==="ohsa_feet_turn_out";});}
var HUNG=/pull-?up|chin-?up|\bdips?\b/i,NOT_HUNG=/machine|assisted|bench dip/i;
var SEATED=/seated|machine|leg press|leg curl|leg extension|pulldown|chest-supported|lying t-bar/i,ONE_LEG=/lunge|split squat|step[- ]?up|single-leg/i;
function suit(c,m,p,h){
  var eq=c.eq,mv=c.mv,lv=statusOf(p),train=h.train?h.train(p.goal):"hyp",g=p.goal,age=+p.age||0,cond=p.conds||[],fl=p.faults||[],
      mach=eq==="Machine",cable=eq==="Cable",bar=eq==="Barbell"&&!ONE_LEG.test(c.n),db=eq==="Dumbbell"||eq==="Kettlebell",band=eq==="Band",bw=eq==="Bodyweight",
      leg=ONE_LEG.test(c.n),old=age>=65,young=age>0&&age<18,big=cond.indexOf("obesity")>=0,sc=0;
  /* How long they have trained: guided and simple first, the bar once it has been learned. */
  if(lv==="new"){sc+=mach?2:cable?1.5:db?1:0;if(bar&&c.c)sc-=3;if(leg)sc-=2;}
  else if(lv==="some"){if(bar&&c.c)sc+=0.5;if(db)sc+=0.5;}
  else{if(bar&&c.c)sc+=1.5;if(mach&&c.c)sc-=0.5;}
  /* What they train for. */
  if(g==="strength"&&lv!=="new"){if(bar&&c.c)sc+=3;if(mach&&c.c)sc-=2;if(leg)sc-=1.5;}
  else if(g==="athletic"){if(mach)sc-=2;if((bar||db)&&c.c)sc+=1.5;if(leg)sc+=1;}
  else if(g==="endurance"){if(mach||(bar&&c.c))sc-=1.5;if(db||bw||band)sc+=1;if(leg)sc+=1.5;}
  else if(g==="mobility"){if(bar&&c.c)sc-=1.5;if(db||cable)sc+=1;if(leg)sc+=1.5;}
  else if(g==="lose"){if(c.c)sc+=1;if(c.c&&(db||cable))sc+=1;if(mach&&c.c)sc-=0.5;}
  else if(g==="gain"){if(!c.c&&(mach||cable)&&mv!=="hip"&&m!=="Back")sc+=1.5;if(c.c&&(bar||mach))sc+=0.5;}
  else if(g==="recomp"){if(c.c)sc+=0.5;if(!c.c&&cable)sc+=1;}
  else if(g==="maintain"){if(db||cable)sc+=1;}
  if(train==="hyp"&&band)sc-=1;
  /* Your own weight held up by the arms is a load that cannot be made lighter: not where the
     first pull-up or dip may be months away. A decline needs a bench of its own. */
  var hung=HUNG.test(c.n)&&!NOT_HUNG.test(c.n);
  if(hung&&(lv==="new"||old||big||g==="endurance"))sc-=4;
  if(/decline/i.test(c.n))sc-=1;
  /* Who they are. */
  /* "Seated machines, progressing to standing": someone who has trained for years has progressed. */
  if(old){var sk=lv==="experienced"||lv==="advanced";sc+=SEATED.test(c.n)?(sk?1.5:3):0;if(bar&&c.c)sc-=sk?1.5:3;if(leg)sc-=sk?1:4;}
  if(young){if(bw||db)sc+=1.5;if(bar&&c.c)sc-=2;}
  if(big){if(mach)sc-=3;if(db||cable||band)sc+=2;if(leg)sc-=4;}
  /* What their day and their squat check show. */
  if(h.sits&&m==="Shoulders"&&mv==="hpull")sc+=2;
  if(weakHip(p)&&m==="Glutes"&&mv==="hip")sc+=3;
  if(fl.indexOf("ohsa_forward_lean")>=0&&((m==="Glutes"&&mv==="thrust")||(m==="Hamstrings"&&mv==="hinge")))sc+=2;
  if(fl.indexOf("ohsa_low_back_arch")>=0&&((m==="Glutes"&&mv==="thrust")||/dead bug|pallof|plank/i.test(c.n)))sc+=3;
  if(fl.some(function(x){return /arms_forward|shoulders_elevate|head_forward/.test(x);})&&mv==="hpull"&&(m==="Shoulders"||m==="Back"))sc+=2;
  return sc;}
var NOT_MV={cardio:1,jump:1,mobility:1};
var ODD=/muscle up|keg|log lift|london bridges|power stairs|crucifix|slam|throw|clean|snatch|jerk|atlas|stone|sled|drag|battling|rope (climb|jump|pull)|tire|yoke|farmer|carry|swing|balance|reach|around the world|flutter|butt-ups|bent press|superman|pullover|hops|burpee|climber|curtsy|shrimp|walkout|banded clamshell/i;
var GENTLE=/pelvic floor|^Lying Pelvic Tilt$|^Heel Slide$/i;
function candidates(m,gear,p,h){
  var fam=h.familiar(),favs=h.favs||[],skip=h.skip||[],pool=h.pool||{},out=[],wide=[];
  LIB.forEach(function(l){
    var n=l[0];
    /* The deadlift is filed under the back: a strength plan has it, as the hinge of a leg day. */
    var dl=m==="Hamstrings"&&p.goal==="strength"&&statusOf(p)!=="new"&&/^(Barbell|Trap Bar) Deadlift$/.test(n);
    if((l[1]!==m&&!dl)||isActivity(n)||skip.indexOf(n)>=0||!h.usable(n,gear)||h.avoids(n,h.limits||p.limits||[]))return;
    var v=exRec(n)||{},mv=movementOfEx(n),fav=favs.indexOf(n)>=0;
    if(NOT_MV[mv]||v.p==="Mobility"||v.p==="Conditioning")return;
    if(TIMED.test(n)&&m!=="Core")return;
    /* A deadlift is a leg day's hinge, not a back exercise: the back gets rows and pulls. */
    if(mv==="hinge"&&(m==="Back"||m==="Quads"))return;
    /* Never a stretch or a warm-up drill filed under a muscle, and no exercise made for the
       side of a program (a shin raise, a manual curl held by a partner). */
    /* The first exercises after a birth are for then, or for someone who asked for the pelvic floor. */
    if(GENTLE.test(n)&&!fav)return;
    if(/manual/i.test(n)&&!fav)return;
    /* A shrug is the traps' exercise, not a back exercise. */
    if(mv==="shrug"&&!fav)return;
    if(ODD.test(n)&&!fav&&!fam[n])return;
    /* A first pull-up is months away for most (4.97: at home, someone new was given five sets of them, with heart disease
       too): the row under the bar until then, unless they do them already or starred them. */
    if(HUNG.test(n)&&!NOT_HUNG.test(n)&&!fav&&!fam[n]&&(statusOf(p)==="new"||(+p.age||0)>=65))return;
    if((v.d==="Advanced"||/nordic|glute.?ham|pistol/i.test(n))&&!h.skilled&&!fav)return;
    var sc=0;
    if(fav)sc+=8;
    if(fam[n])sc+=4;
    if(pool[n])sc+=3;
    if(gear&&gear.length&&gear.indexOf(v.e)>=0)sc+=0.5;
    /* With weights to hand, your own body weight is the lighter choice, not the first. */
    if(v.e==="Bodyweight"&&(!gear||gear.some(function(g){return g!=="Bodyweight";})))sc-=2;
    if(dl)sc+=1;
    var c={n:n,sc:sc,c:isCompound(n),mv:mv,x:(secondaryOf(n)||[]).filter(function(o){return o!==m;}),eq:v.e,k:+pool[n]||0};
    /* A hip thrust adds little to the back or the knees: it can follow squats as a single-joint
       lift does. */
    c.i=!c.c||mv==="thrust";
    c.sc+=suit(c,m,p,h)-(v.d==="Advanced"&&!fav&&!fam[n]?3:0);
    /* On something of theirs that does one thing: in the running, and first among equals. */
    var mine=h.kit&&v.d!=="Advanced"&&v.d!=="Expert"&&onOwn(needsOf(n,v),h.kit);
    /* Straps, rings, a ball or a loop are the lighter way where there are weights to load, but for the
       core; a Smith machine does what the free weights do. */
    if(mine)c.sc+=m!=="Core"&&/(^|[ \/])(trx|rings|ball|loop|smith)/.test(needsOf(n,v))&&gear&&gear.some(function(g){return /^(Dumbbell|Barbell|Cable|Kettlebell)$/.test(g);})?1:4;
    if(fav||pool[n]||fam[n]||mine)out.push(c);
    else if(v.d!=="Advanced"&&v.d!=="Expert"&&!/ - |\(/.test(n))wide.push(c);});
  /* Equal: the one the app's own programs reach for most, then the alphabet. */
  var by=function(a,b){return b.sc-a.sc||b.k-a.k||(a.n<b.n?-1:1);};
  out.sort(by);wide.sort(by);
  /* Two kinds of movement at least for a big muscle, so the wider library tops up a
     pool the equipment has thinned. */
  var kinds={};out.forEach(function(c){kinds[c.mv]=1;});
  if(out.length<2||(BIG.indexOf(m)>=0&&Object.keys(kinds).length<2))
    out=out.concat(wide.filter(function(c){return !kinds[c.mv];}).slice(0,3));
  return out;}

/* The exercises for one part of a muscle ("Shoulders.side": js/data/parts.js), from the
   whole library whichever muscle it files them under, with the same rules as above. */
function partCandidates(pid,gear,p,h){
  var fam=h.familiar(),favs=h.favs||[],skip=h.skip||[],pool=h.pool||{},out=[],core=pid.indexOf("Core.")===0;
  LIB.forEach(function(l){
    var n=l[0];
    if(isActivity(n)||skip.indexOf(n)>=0||!works(n,pid)||!h.usable(n,gear)||h.avoids(n,h.limits||p.limits||[]))return;
    var v=exRec(n)||{},mv=movementOfEx(n),fav=favs.indexOf(n)>=0;
    if(NOT_MV[mv]||v.p==="Mobility"||v.p==="Conditioning")return;
    if(TIMED.test(n)&&!core)return;
    if(ODD.test(n)&&!fav&&!fam[n])return;
    if((v.d==="Advanced"||v.d==="Expert")&&!h.skilled&&!fav)return;
    var sc=(fav?8:0)+(fam[n]?4:0)+(pool[n]?3:0)+(v.d==="Beginner"?0.5:0)-(/ - |\(/.test(n)&&!pool[n]&&!fam[n]?1:0);
    if(v.e==="Bodyweight"&&(!gear||gear.some(function(g){return g!=="Bodyweight";})))sc-=2;
    var c={n:n,sc:sc,c:isCompound(n),mv:mv,x:secondaryOf(n)||[],m:muscleOf(n),eq:v.e,k:+pool[n]||0};
    /* The same person: a part asked for is not a way round their age or their first year. */
    c.sc+=suit(c,c.m,p,h);out.push(c);});
  return out.sort(function(a,b){return b.sc-a.sc||b.k-a.k||(a.n<b.n?-1:1);});}

function dayName(muscles){
  var g={};muscles.forEach(function(m){g[GROUP[m]]=1;});
  var push=g.push,pull=g.pull,legs=g.legs;
  if(push&&pull&&legs)return "Full Body";
  if(push&&pull)return "Upper";
  if(legs&&!push&&!pull)return "Lower";
  if(push&&!pull)return legs?"Full Body":"Push";
  if(pull&&!push)return legs?"Full Body":"Pull";
  return "Full Body";}

/* How long they take beside what a day is reckoned at (engine/watch.js overrun): 1 until their own
   workouts have said otherwise. */
function paceOf(p){var k=+((p||{}).pace)||1;return Math.max(1,Math.min(1.6,k));}

/* ---- why this one ----------------------------------------------------------------------
   Every exercise of a week the coach built can say why it is there (owner, 26 Dec: traceable after
   it is made): the strongest of the reasons suit() scored, as a sentence for t() and what fills it.
   null where nothing about the person chose it. */
function whyFor(n,p,h){
  var v=exRec(n)||{},m=muscleOf(n),c={n:n,c:isCompound(n),mv:movementOfEx(n),eq:v.e},lv=statusOf(p),g=p.goal,mach=v.e==="Machine"||v.e==="Cable",
      bar=v.e==="Barbell",leg=ONE_LEG.test(n),fl=p.faults||[],age=+p.age||0,cond=p.conds||[];
  var part=focusParts(p.focus).filter(function(x){return works(n,x);})[0];
  if(part||focusMuscles(p.focus).indexOf(m)>=0)return ["You asked to bring up your {m}.",{m:m}];
  if((h.favs||[]).indexOf(n)>=0)return ["You starred it.",{}];
  if(weakHip(p)&&c.mv==="hip")return ["Your squat check showed the outer hip needs work: this trains it.",{}];
  if(fl.indexOf("ohsa_arms_forward")>=0&&c.mv==="hpull")return ["Your squat check showed your arms drift forward: pulling back trains what holds them.",{}];
  if(age>=65&&SEATED.test(n))return ["Seated and steady: your strength is tested, not your balance.",{}];
  if(cond.indexOf("obesity")>=0&&(v.e==="Dumbbell"||v.e==="Cable"))return ["Comfortable to get into and easy to adjust.",{}];
  if(lv==="new"&&mach)return ["Guided and simple: right for learning the movement.",{}];
  if(g==="strength"&&bar&&c.c)return ["A big barbell lift: strength is built by practising these.",{}];
  if(h.sits&&m==="Shoulders"&&c.mv==="hpull")return ["You sit for much of the day: this pulls the shoulders back.",{}];
  if(g==="athletic"&&c.c&&(bar||v.e==="Dumbbell"))return ["Free weights through the whole body carry over to sport.",{}];
  if(g==="endurance"&&(leg||v.e==="Dumbbell"||v.e==="Bodyweight"))return ["On your own feet, so what holds you steady works too.",{}];
  if(g==="lose"&&c.c)return ["Works several muscles at once: more done in the time you have.",{}];
  if(g==="gain"&&!c.c&&mach)return ["Loads one muscle steadily after the big lifts.",{}];
  if(bar&&c.c)return ["You have the experience for it, and it can grow heavier for years.",{}];
  if(h.familiar()[n])return ["You have done it before, so your numbers carry on.",{}];
  return null;}

function buildWeek(p,gear,h){
  var n=Math.max(1,Math.min(6,+p.days||3));
  var pos=(p.wd&&p.wd.length?p.wd.slice(0,7).map(Number):h.weekdays(n)).slice().sort(function(a,b){return a-b;});
  n=pos.length;
  var train=h.train(p.goal),T=targets(p,train),CANDS={},focus=focusMuscles(p.focus);
  Object.keys(T).forEach(function(m){CANDS[m]=candidates(m,gear,p,h);});
  /* A muscle nothing they have can train gets no day of its own (4.62: with no kit and no bar, a
     "pull" day held one plank). The back keeps its lower half, from the floor. */
  var SUP="Superman";
  /* Raises done lying down (Reverse Snow Angel, 5.36) are not something to pull on either: they join it. */
  if(T.Back&&!CANDS.Back.some(function(c){return c.c||c.eq!=="Bodyweight";})){
    if(CANDS.Back.every(function(c){return c.n!==SUP;})&&(h.skip||[]).indexOf(SUP)<0&&!h.avoids(SUP,h.limits||p.limits||[])&&exRec(SUP))
      CANDS.Back.push({n:SUP,sc:0,c:false,i:true,mv:movementOfEx(SUP),x:[],eq:"Bodyweight",k:0});
    if(CANDS.Back.length){var floor=1;delete T.Back;}}
  Object.keys(T).forEach(function(m){if(!CANDS[m].length)delete T[m];});
  var pl=place(T,pos,p);
  /* Not a day of its own: with the days that press, two or three a week. */
  if(floor){var fd=pos.map(function(x,i){return i;}).filter(function(i){return n<=3||!pl.on[i].Quads;}).slice(0,3);if(!fd.length)fd=[0];
    T.Back=3*fd.length;fd.forEach(function(i){pl.on[i].Back=3;});pl.plan.splice(Math.max(0,pl.plan.length-1),0,{muscle:"Back",days:fd,sets:3});}
  var used={},usedMv={},credit={},ex=pos.map(function(){return [];}),mins=pos.map(function(){return 0;});
  var budget=liftMins(p)/paceOf(p)*(h.pairs?1.25:1),T0=statusOf(p);
  Object.keys(T).forEach(function(m){usedMv[m]={};credit[m]=0;});
  /* Muscle by muscle, in the order they were placed (the priority first, then the big
     ones), each gets the exercises its weekly sets still need after what the earlier
     ones gave it: a press already gives the triceps half a set for each of its sets, a
     squat the glutes, so they are built to less of their own. Sets per exercise are the
     plan engine's (doseFor), so what is built here is what the week will hold. */
  var onDay=pos.map(function(){return {};});
  function add(m,d,first){
    var list=CANDS[m]||[];
    /* A muscle the day's presses or rows already work (the shoulders after a bench
       press) gets the exercise that works what they miss, a raise, not another press. */
    var worked=0;ex[d].forEach(function(e){(secondaryOf(e.name)||[]).forEach(function(o){if(o===m&&e.c)worked+=e.sets/2;});});
    if(worked>=1.5&&!first){var iso=list.filter(function(c){return c.i&&!used[c.n];});list=iso.concat(list.filter(function(c){return iso.indexOf(c)<0;}));}
    /* A strength goal practises its lifts: the day's first one is the best for them again (a
       second squat day squats), not a new movement each time (goals.js: "the big lifts come
       round often enough to practise them"). */
    var again=first&&p.goal==="strength"&&T0!=="new"?list.filter(function(c){return c.c&&c.mv!=="lunge"&&ex[d].every(function(e){return e.name!==c.n;});})[0]:null;
    /* A movement the week has not had yet, but not one that suits them much worse than what is
       left (a beginner's second leg day is another machine, not a split squat). */
    var free=list.filter(function(c){return !used[c.n]&&(!first||c.c);}),top=free.reduce(function(a,c){return Math.max(a,c.sc);},-99);
    var pick=again||free.filter(function(c){return !usedMv[m][c.mv]&&c.sc>=top-2;})[0]
      /* Nor the same movement twice in a day for one muscle, while another is as good. */
      ||free.filter(function(c){return c.sc>=top-3&&ex[d].every(function(e){return e.muscle!==m||e.mv!==c.mv;});})[0]
      ||list.filter(function(c){return !used[c.n]&&(!first||c.c);})[0]
      ||list.filter(function(c){return !used[c.n];})[0]
      /* Every option already in the week (a small kit: bodyweight, a pair of dumbbells):
         the same exercise again on another day, never twice in one, so a day they asked
         to train is not left empty (owner, 21 Dec, the assessment's audit). */
      ||list.filter(function(c){return (!first||c.c)&&ex[d].every(function(e){return e.name!==c.n;});})[0]
      ||list.filter(function(c){return ex[d].every(function(e){return e.name!==c.n;});})[0];
    if(!pick)return false;
    var dose=h.dose(pick.n),t=dose.sets*((dose.rest||75)+35)/60;
    if(!first&&mins[d]+t>budget)return false;
    used[pick.n]=1;usedMv[m][pick.mv]=1;mins[d]+=t;
    ex[d].push({name:pick.n,muscle:m,sets:dose.sets,c:pick.c,mv:pick.mv,f:focus.indexOf(m)>=0});
    credit[m]+=dose.sets;onDay[d][m]=(onDay[d][m]||0)+dose.sets;
    pick.x.forEach(function(o){if(o!==m&&credit[o]!=null)credit[o]+=dose.sets/2;});
    return true;}
  /* First, one exercise for each muscle on each of its days, the priority and the big
     ones first: a muscle the others' work already covers (the triceps after the
     presses, the glutes after squats and hinges) gets none of its own, unless they
     asked to bring it up. Then, while a day has time, more for the muscles still short
     of their share, up to three exercises a muscle a day. */
  pl.plan.forEach(function(x){
    var m=x.muscle,isF=focus.indexOf(m)>=0,big=BIG.indexOf(m)>=0;
    x.days.forEach(function(d,k){
      var share=(T[m]-credit[m])/(x.days.length-k);
      if(share<1.5&&!isF&&!(big&&!k&&credit[m]<T[m]*0.5))return;
      var covered=ex[d].some(function(e){return e.c&&(secondaryOf(e.name)||[]).indexOf(m)>=0;});
      var first=(big||isF)&&!covered;
      if(!add(m,d,first)&&first)add(m,d,false);});});
  for(var round=0;round<2;round++)pl.plan.forEach(function(x){
    var m=x.muscle;
    x.days.forEach(function(d){
      if(T[m]-credit[m]<1.5)return;
      /* A muscle asked for is filled to its share more closely (owner, 21 Dec: bring-up must
         change the plan; a core asked for stayed at the 6 sets it had unasked). */
      var gap=focus.indexOf(m)>=0?0.5:1.5;
      if((onDay[d][m]||0)<x.sets-gap&&ex[d].filter(function(e){return e.muscle===m;}).length<3)add(m,d,false);});});
  /* Each part they asked for (the side of the shoulder, the upper chest) has an exercise
     that works it, first in its day: on the day that trains its muscle with the most time
     left, else the lightest day. One that the week already holds is marked first instead. */
  focusParts(p.focus).forEach(function(pid){
    var m=pid.split(".")[0],have=null;
    ex.forEach(function(list){list.forEach(function(e){if(!have&&works(e.name,pid))have=e;});});
    if(have){have.f=true;return;}
    var pick=partCandidates(pid,gear,p,h).filter(function(c){return !used[c.n];})[0];
    if(!pick)return;
    var ds=pos.map(function(_,i){return i;}).filter(function(i){return onDay[i][m];});
    if(!ds.length)ds=pos.map(function(_,i){return i;});
    var d=ds.sort(function(a,b){return mins[a]-mins[b];})[0];
    var dose=h.dose(pick.n);used[pick.n]=1;mins[d]+=dose.sets*((dose.rest||75)+35)/60;
    ex[d].push({name:pick.n,muscle:pick.m&&pick.m!=="Other"?pick.m:m,sets:dose.sets,c:pick.c,f:true});});
  /* The squat check's weak outer hip has its own exercise in the week: squats and hinges cover the
     glutes' sets, so the slot for it never came (the coach audit, 26 Dec). On a leg day with room. */
  if(weakHip(p)&&!ex.some(function(l){return l.some(function(e){return e.mv==="hip";});})){
    var hp=(CANDS.Glutes||[]).filter(function(c){return c.mv==="hip"&&!used[c.n];})[0],hd=pos.map(function(_,i){return i;}).filter(function(i){return onDay[i].Quads||onDay[i].Hamstrings;}).sort(function(a,b){return mins[a]-mins[b];})[0];
    if(hp&&hd!=null){var hs=h.dose(hp.n);used[hp.n]=1;ex[hd].push({name:hp.n,muscle:"Glutes",sets:Math.min(3,hs.sets),c:false,mv:"hip",f:false});}}
  /* With nothing to pull on, five days leave some with a lunge and little else: at least three
     exercises each, from what that day trains already, the least trained first. */
  if(floor)ex.forEach(function(l,d){for(var k=0;l.length<3&&k<3;k++){
    var ms=pl.plan.map(function(x){return x.muscle;}).filter(function(m,i,all){return all.indexOf(m)===i&&pl.on[d][m]&&(credit[m]||0)<=T[m]*1.3;}).sort(function(a,b){return credit[a]/T[a]-credit[b]/T[b];});
    if(!ms.some(function(m){return add(m,d,false);}))return;}});
  /* Still under two: the few moves there are, done again on that day (4.97: strength with no equipment had a day of
     nothing). What the day trains first, the fewest sets before the most, and no exercise twice in a day. */
  ex.forEach(function(l,d){if(l.length>(floor?2:1))return;
    var all={};ex.forEach(function(o){o.forEach(function(e){var a=all[e.name]=all[e.name]||{e:e,n:0};a.n++;});});
    Object.keys(all).map(function(k){return all[k];}).filter(function(a){return !l.some(function(e){return e.name===a.e.name;});})
      .sort(function(a,b){return (pl.on[d][b.e.muscle]?1:0)-(pl.on[d][a.e.muscle]?1:0)||a.n-b.n;}).slice(0,3-l.length)
      .forEach(function(a){l.push(Object.assign({},a.e,{sets:Math.min(3,a.e.sets)}));});});
  var days=pos.map(function(wd,i){
    var e=ex[i];
    /* The priority first, then multi-joint before single-joint (the textbook's order). */
    /* Of two multi-joint lifts, the two-legged squat or hinge before the lunge: the heavier and
       the more tiring one while fresh. */
    e.sort(function(a,b){return (b.f?1:0)-(a.f?1:0)||(b.c?1:0)-(a.c?1:0)||(BIG.indexOf(a.muscle)>=0?0:1)-(BIG.indexOf(b.muscle)>=0?0:1)||(a.mv==="lunge"?1:0)-(b.mv==="lunge"?1:0);});
    var mus=[];e.forEach(function(x){if(mus.indexOf(x.muscle)<0)mus.push(x.muscle);});
    return {name:dayName(mus),wd:wd,ex:e.map(function(x){return {name:x.name,muscle:x.muscle,sets:x.sets};})};});
  /* For strength, each leg day leads with a lift of its own: squat one, hinge the next. */
  if(p.goal==="strength"){var led={};days.forEach(function(d,i){var f=d.ex[0];if(!f)return;
    if(led[f.name]){var k=d.ex.findIndex(function(e){return !led[e.name]&&movementOfEx(e.name)==="hinge"&&isCompound(e.name);});
      if(k>0){d.ex.unshift(d.ex.splice(k,1)[0]);f=d.ex[0];}}
    led[f.name]=1;});}
  /* "Upper A", "Upper B": a name used twice gets its letter. */
  var count={},seen={};
  days.forEach(function(d){count[d.name]=(count[d.name]||0)+1;});
  days.forEach(function(d){if(count[d.name]>1){seen[d.name]=(seen[d.name]||0)+1;d.name=d.name+" "+"ABCDEF".charAt(seen[d.name]-1);}});
  var freq={};pl.plan.forEach(function(x){freq[x.muscle]=x.days.length;});
  return {name:"Built for you",days:days,targets:T,freq:freq};}

export {paceOf, whyFor, buildWeek, candidates, partCandidates, targets as buildTargets};
