/* Bunyan — a meal as a plate seen from above
   The food on it is the meal's protein, carbs and fat by their share of its calories (4,
   4 and 9 a gram), in the app's macro colours; the fork at its left, the knife at its
   right. Food draws its meals with it (views/food.js mealPlate, which puts the meal's own
   sign on an empty plate) and the assessment its planned meals (views/assess.js). */
function plateSvg(tot){
  tot=tot||{};var kp=(+tot.p||0)*4,kc=(+tot.c||0)*4,kf=(+tot.f||0)*9,all=kp+kc+kf,h='';
  if(all>0){var at=0;[[kp,"p"],[kc,"c"],[kf,"f"]].forEach(function(m){var v=m[0]/all*100;if(v<=0)return;
    h+='<circle class="fpl-'+m[1]+'" cx="32" cy="24" r="6.5" pathLength="100" stroke-dasharray="'+v.toFixed(2)+' 100" stroke-dashoffset="'+(-at).toFixed(2)+'" transform="rotate(-90 32 24)"/>';at+=v;});}
  return {all:all,svg:'<svg viewBox="0 0 64 48"><circle class="fpl-rim" cx="32" cy="24" r="20"/><circle class="fpl-in" cx="32" cy="24" r="14.5"/>'+h
   +'<path class="fpl-cut" d="M4 8v8a2.5 2.5 0 0 0 5 0V8M6.5 8v32M60 8c-3 2.4-3.6 9-3.6 15H60M60 8v32"/></svg>'};}
export {plateSvg};
