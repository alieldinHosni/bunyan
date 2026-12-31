/* Bunyan — coach: a missed day, rebalanced
   Why it works as it does: docs/ENGINE-NOTES.md */
import {infoOf, num} from "./util.js";

var KEY_SETS=2,MAIN_SHARE=0.25,CLASH=2;

function rebalanceWeek(o){
  var I=infoOf(o.info),comp=(o.info&&o.info.compound)||function(){return true;};
  var days=(o.days||[]).map(function(d){return Object.assign({},d,{load:Object.assign({},d.load||{}),mins:num(d.mins)});});
  var at={};days.forEach(function(d,i){at[d.date]=i;});
  var handled=o.handled||{};
  /* The latest planned day before today, this week (the first and last entries are the
     neighbours, outside it), with nothing logged and not already dealt with. */
  var missed=null;
  for(var i=days.length-2;i>=1;i--){var d=days[i];
    if(d.date<o.today&&d.dayId&&!d.done&&!handled[d.date]&&(d.ex||[]).length){missed=d;break;}}
  if(!missed)return null;
  /* It did not happen, so it tires nothing: its own load is not a neighbour's. */
  missed.load={};
  /* Its main muscles: what its exercises mainly train (not the half-sets a row gives the
     biceps), a quarter of its sets or more. */
  var pm={},tot=0;
  (missed.ex||[]).forEach(function(e){if(I.activity(e.name))return;var m=e.muscle||I.muscle(e.name),s=Math.max(1,num(e.sets)||3);pm[m]=(pm[m]||0)+s;tot+=s;});
  var mains=Object.keys(pm).filter(function(m){return pm[m]>=tot*MAIN_SHARE;});
  function clash(idx,ms){var d=days[idx];if(!d)return false;
    return ms.some(function(m){return num(d.load[m])>=CLASH;});}
  var out={missed:{date:missed.date,dayId:missed.dayId,name:missed.name},kind:"none",adds:[],left:[]};
  /* 1. A free day ahead, a rest day either side of it for those muscles. */
  for(var j=1;j<days.length-1;j++){var c=days[j];
    if(c.date<o.today||c.dayId||c.done)continue;
    if(!clash(j-1,mains)&&!clash(j+1,mains)){out.kind="move";out.to=c.date;return out;}}
  /* 2. The key lifts into the days left. */
  var left=days.filter(function(d,k){return k>0&&k<days.length-1&&d.date>=o.today&&d.dayId&&!d.done;});
  /* What the days left train, by their exercises' main muscles. */
  var ahead={};left.forEach(function(d){(d.ex||[]).forEach(function(e){if(I.activity(e.name))return;
    var m=e.muscle||I.muscle(e.name);ahead[m]=(ahead[m]||0)+Math.max(1,num(e.sets)||3);});});
  var seen={};
  (missed.ex||[]).forEach(function(e){
    if(I.activity(e.name)||!comp(e.name))return;
    var m=e.muscle||I.muscle(e.name);
    if(seen[m]||mains.indexOf(m)<0||num(ahead[m])>=pm[m]*0.5)return;
    seen[m]=1;
    var placed=false;
    for(var q=0;q<left.length&&!placed;q++){
      var d=left[q],idx=at[d.date],add=num(o.addMin?o.addMin(e.name,KEY_SETS):KEY_SETS*2.5);
      if(clash(idx-1,[m])||clash(idx+1,[m]))continue;
      if(o.budget&&d.mins+add>o.budget+5)continue;
      d.mins+=add;d.load[m]=(d.load[m]||0)+KEY_SETS;
      out.adds.push({date:d.date,dayId:d.dayId,dayName:d.name,name:e.name,muscle:m,sets:KEY_SETS});placed=true;}
    if(!placed)out.left.push(m);});
  if(out.adds.length)out.kind="fold";
  /* Nothing to carry: the days left train those muscles anyway. */
  else if(!out.left.length)out.kind="covered";
  if(out.kind==="none"||out.left.length)out.adjust=adjustWeek(o,days,missed,mains,pm,ahead,left,at,clash,I,comp);
  return out;}

/* What making the day up would take, rules bent and said so (see the head of the file). */
function adjustWeek(o,days,missed,mains,pm,ahead,left,at,clash,I,comp){
  var adj={};
  /* A free day ahead: the one whose neighbours train those muscles least. */
  var best=null;
  for(var j=1;j<days.length-1;j++){var c=days[j];
    if(c.date<o.today||c.dayId||c.done)continue;
    var near=[j-1,j+1].filter(function(k){return clash(k,mains);}).map(function(k){return {date:days[k].date,name:days[k].name};});
    if(!best||near.length<best.near.length)best={to:c.date,near:near};}
  if(best)adj.move=best;
  /* Every key lift into the days left, the time limit set aside. */
  if(left.length){
    var adds=[],mins={},seen={};
    (missed.ex||[]).forEach(function(e){
      if(I.activity(e.name)||!comp(e.name))return;
      var m=e.muscle||I.muscle(e.name);
      if(seen[m]||mains.indexOf(m)<0||num(ahead[m])>=pm[m]*0.5)return;
      seen[m]=1;
      var pick=null,pickLoad=1e9;
      left.forEach(function(d){var idx=at[d.date];
        var cl=clash(idx-1,[m])||clash(idx+1,[m]),ld=num(d.load[m])+(cl?100:0);
        if(ld<pickLoad){pick=d;pickLoad=ld;}});
      if(!pick)return;
      var add=num(o.addMin?o.addMin(e.name,KEY_SETS):KEY_SETS*2.5);
      pick.load[m]=(pick.load[m]||0)+KEY_SETS;mins[pick.date]=(mins[pick.date]||0)+add;
      adds.push({date:pick.date,dayId:pick.dayId,dayName:pick.name,name:e.name,muscle:m,sets:KEY_SETS});});
    if(adds.length)adj.fold={adds:adds,mins:Object.keys(mins).map(function(d){return {date:d,mins:Math.round(mins[d])};})};}
  return adj.move||adj.fold?adj:null;}

export {KEY_SETS, rebalanceWeek};
