/* A meal over, and the rest of the day (engine/refit.js, 5.00). */
import {refit} from "../refit.js";
import {foodById} from "../nutrition.js";
import {itemOf} from "../mealplan.js";
function run(t){
  var it=function(id,g){return itemOf({f:foodById(id),g:g});},food=function(x){return foodById(x.fid);},sum=function(l,k){return l.reduce(function(a,x){return a+x[k];},0);},
    din=[it("chicken_breast_ck",200),it("rice_egyptian",250),it("cucumber",150),it("olive_oil",15)],sn=[it("banana",120),it("almonds",30)],left=sum(din,"kcal")+sum(sn,"kcal"),
    go=function(ate,p,o){return refit(Object.assign({eaten:{kcal:ate,p:p},goal:{kcal:2200,p:150},meals:[{id:"Dinner",items:din},{id:"Snack",items:sn}],food:food},o));},fit=2200-left;
  t.eq([go(fit,100),go(fit+100,100),go(0,0),go(fit+500,100,{hold:true}),go(fit+500,100,{meals:[]})],[null,null,null,null,null],"on plan, a little over, nothing eaten, not to eat less, nothing left: nothing said");
  var a=go(fit+250,100);t.ok(a&&a.over>=245&&a.over<=255&&a.cut>=180&&a.cut<=330,"250 over: about that taken back, "+JSON.stringify(a&&[a.over,a.cut]));
  [150,250,400,700,1500].forEach(function(x){[60,100,200].forEach(function(p){var r=go(fit+x,p);if(!r)return;
    var now=0;r.meals.forEach(function(m){m.items.forEach(function(q){var id=q[0].fid,k=q[1].grams/q[0].grams;now+=q[0].kcal-q[1].kcal;
      t.ok(id!=="cucumber"&&k>=.44&&k<1&&(id!=="chicken_breast_ck"||p>=100&&k>=.7),x+" over, "+p+" g protein: "+id+" to "+k.toFixed(2));});});
    t.ok(now<=left*.42&&r.cut<=r.over+60,"never more than about a third of what was planned, nor more than went over: "+now+" of "+left+", "+r.over);});});
  t.eq(JSON.stringify(din[0].grams),"200","what was planned is not touched");}
export {run};
