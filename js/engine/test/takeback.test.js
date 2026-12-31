/* Taking one change back, and nothing after it (engine/logfix.js; 31 Dec: Undo of a glass of water took the dinner logged after it). */
import {setsIn, takeBack} from "../logfix.js";
function run(t){
  var before={water:500,meals:{Lunch:{items:[{n:"Rice",at:1}]}}},after={water:750,meals:{Lunch:{items:[{n:"Rice",at:1}]}}},
      now={water:1000,steps:4000,meals:{Lunch:{items:[{n:"Rice",at:1}]},Dinner:{items:[{n:"Ful",at:3}]}}};
  t.eq(takeBack(now,before,after),{water:750,steps:4000,meals:{Lunch:{items:[{n:"Rice",at:1}]},Dinner:{items:[{n:"Ful",at:3}]}}},"a glass goes; the next glass, the steps and dinner stay");
  t.eq(takeBack({meals:{Lunch:{items:[{n:"a"},{n:"b"},{n:"c"}]}}},{meals:{Lunch:{items:[{n:"a"}]}}},{meals:{Lunch:{items:[{n:"a"},{n:"b"}]}}}),{meals:{Lunch:{items:[{n:"a"},{n:"c"}]}}},"the food it logged goes, the one after it stays");
  t.eq(takeBack([{n:"b"},{n:"c"}],[{n:"a"},{n:"b"}],[{n:"b"}]),[{n:"a"},{n:"b"},{n:"c"}],"what it took away comes back in its place");
  t.eq(takeBack([{d:1,w:80},{d:2,w:79}],[{d:1,w:81}],[{d:1,w:80}]),[{d:1,w:81},{d:2,w:79}],"a weigh-in it changed is as it was; a later one stays");
  t.eq(takeBack({a:2},{a:1},{a:2}),{a:1},"nothing since: just as it was");
  t.eq(setsIn({entries:[{sets:[1,2]},{sets:[]},{}]}),2,"sets logged");}
export {run};
