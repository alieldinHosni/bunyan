/* Bunyan — what is different between two plans, one thing at a time (5.35)
   "Program: Upper/Lower → Upper/Lower" says nothing to whoever sends it or gets it. This says which exercise, in which
   workout, and what about it; the words are the screen's (js/ui/trainerplan.js sayDiff).

   → [{k, d: the workout or the meal, n: what it is about, a: what it was, b: what it is}]. k: swap, add, rm, dose, rest,
   amt, day+, day-, wd, name. Pure. */
function same(a,b){return JSON.stringify(a)===JSON.stringify(b);}
/* Two lists of things with a name: what went, what came, and one in another's place (da, db: its sets and reps, when those are others too). */
function lists(A,B,name,d,out,of){
  var inA={},inB={};A.forEach(function(x){inA[name(x)]=x;});B.forEach(function(x){inB[name(x)]=x;});
  B.forEach(function(x,i){
    if(inA[name(x)]){of(inA[name(x)],x);return;}
    var o=A[i];
    if(o&&!inB[name(o)]&&!o._t){o._t=1;var z={k:"swap",d:d,a:name(o),b:name(x)};if(o.sets&&(o.sets!==x.sets||o.lo!==x.lo||o.hi!==x.hi)){z.da=[o.sets,o.lo,o.hi];z.db=[x.sets,x.lo,x.hi];}out.push(z);}
    else out.push({k:"add",d:d,n:name(x),b:x});});
  A.forEach(function(x){if(x._t)delete x._t;else if(!inB[name(x)])out.push({k:"rm",d:d,n:name(x)});});}
function diffProg(p,q){
  var out=[];if(!p||!q)return out;
  var ex=function(e){return e.name;},gone=p.days.length-q.days.length,at=function(d,i){
    /* The same workout: by its name, else in the same place when none was added or taken out. */
    var y=q.days.filter(function(z){return z.name===d.name;});return y.length===1?y[0]:!gone&&q.days[i]&&!p.days.some(function(z){return z.name===q.days[i].name;})?q.days[i]:null;},met=[];
  p.days.forEach(function(d,i){
    var y=at(d,i);if(!y){if(d.ex.length)out.push({k:"day-",n:d.name});return;}
    met.push(y);
    if(y.name!==d.name)out.push({k:"name",a:d.name,b:y.name});
    if(!same((d.wd||[]).slice().sort(),(y.wd||[]).slice().sort()))out.push({k:"wd",d:y.name,b:(y.wd||[]).slice()});
    lists(d.ex.slice(),y.ex.slice(),ex,y.name,out,function(a,b){
      if(a.sets!==b.sets||a.lo!==b.lo||a.hi!==b.hi)out.push({k:"dose",d:y.name,n:b.name,a:[a.sets,a.lo,a.hi],b:[b.sets,b.lo,b.hi]});
      if((a.rest||0)!==(b.rest||0))out.push({k:"rest",d:y.name,n:b.name,a:a.rest||0,b:b.rest||0});});});
  q.days.forEach(function(d){if(met.indexOf(d)<0)out.push({k:"day+",n:d.name});});
  return out;}
function diffMeals(p,q){
  var out=[];if(!p||!q||p.concat(q).some(function(m){return m.week;}))return out;
  var nm=function(m){return m.name||m.id;};
  p.forEach(function(m){
    var y=q.filter(function(z){return z.id===m.id;})[0];if(!y){out.push({k:"day-",n:nm(m)});return;}
    lists(m.plan.slice(),y.plan.slice(),function(i){return i.n;},nm(y),out,function(a,b){if(Math.round(a.grams)!==Math.round(b.grams))out.push({k:"amt",d:nm(y),n:b.n,a:Math.round(a.grams),b:Math.round(b.grams)});});});
  q.forEach(function(m){if(!p.some(function(z){return z.id===m.id;}))out.push({k:"day+",n:nm(m)});});
  return out;}
export {diffMeals, diffProg};
