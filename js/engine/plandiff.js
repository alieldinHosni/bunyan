/* Bunyan — what is different between two plans, one thing at a time (5.35)
   "Program: Upper/Lower → Upper/Lower" says nothing to whoever sends it or gets it. This says which exercise, in which
   workout, and what about it; the words are the screen's (js/ui/trainerplan.js sayDiff).

   → [{k, d: the workout or the meal, n: what it is about, a: what it was, b: what it is}]. k: swap, add, rm, dose, rest,
   amt, ord, day+, day-, wd, name. Pure. */
function same(a,b){return JSON.stringify(a)===JSON.stringify(b);}
/* Two lists of things with a name: what went, what came, and one in another's place (da, db: its sets and reps, when those are others too). */
function lists(A,B,name,d,out,of){
  /* The same name twice in a list is two things: the first and the second. */
  var tag=function(l){var n={};return l.map(function(x){var k=name(x);n[k]=(n[k]||0)+1;return {k:k+"|"+n[k],n:k,x:x};});},P=tag(A),Q=tag(B),has=function(l,k){return l.filter(function(y){return y.k===k;})[0];},took=[];
  Q.forEach(function(y,i){
    var o=has(P,y.k);if(o){of(o.x,y.x);return;}
    o=P[i];
    if(o&&!has(Q,o.k)&&took.indexOf(o)<0){took.push(o);var z={k:"swap",d:d,a:o.n,b:y.n};if(o.x.sets&&(o.x.sets!==y.x.sets||o.x.lo!==y.x.lo||o.x.hi!==y.x.hi)){z.da=[o.x.sets,o.x.lo,o.x.hi];z.db=[y.x.sets,y.x.lo,y.x.hi];}out.push(z);}
    else out.push({k:"add",d:d,n:y.n});});
  P.forEach(function(o){if(took.indexOf(o)<0&&!has(Q,o.k))out.push({k:"rm",d:d,n:o.n});});
  /* Those in both, one after the other as before? */
  var a=P.filter(function(y){return has(Q,y.k);}).map(function(y){return y.k;}),b=Q.filter(function(y){return has(P,y.k);}).map(function(y){return y.k;});
  if(!same(a,b))out.push({k:"ord",d:d});}
function diffProg(p,q){
  var out=[];if(!p||!q)return out;
  var ex=function(e){return e.name;},even=p.days.length===q.days.length,named=function(l,n){return l.filter(function(z){return z.name===n;});},at=function(d,i){
    /* The same workout: by its name, the first Upper with the first; else in the same place when none was added or taken out. */
    var A=named(p.days,d.name),B=named(q.days,d.name),k=A.indexOf(d);
    return A.length===B.length||B[k]?B[k]:even&&q.days[i]&&!named(p.days,q.days[i].name).length?q.days[i]:null;},met=[];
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
