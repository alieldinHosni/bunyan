/* Food style, one kitchen or several (3.37): which kitchens a meal plan tries first. */
import {styleToggle, stylesOf} from "../mealplan.js";
function run(t){
  t.eq(stylesOf("lev"),["lev"],"one kitchen, as before");
  t.eq(stylesOf("egy,gulf"),["egy","gulf"],"several, in the order picked");
  t.eq(stylesOf("mixed"),[],"a mix of all: none first");
  t.eq(stylesOf(""),["egy"],"nothing said: Egyptian home food, the default");
  t.eq(stylesOf("egy,nope"),["egy"],"an unknown kitchen is left out");
  t.eq([styleToggle("egy","lev"),styleToggle("egy,lev","egy"),styleToggle("lev","lev"),styleToggle("egy,lev","mixed"),styleToggle("mixed","gulf")],
    ["egy,lev","lev","lev","mixed","gulf"],"a tap adds or takes off a kitchen; the last one stays; a mix of all is on its own");
}
export {run};
