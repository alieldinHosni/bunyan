/* Bunyan — a rule about what a coach leaves to a doctor, by its id (js/knowledge/scope.js)
   Apart from kb.js since 5.23: only the chat asks, and the 21 KB of rules came with every start of the app. */
import {RULES} from "../knowledge/scope.js";

function scopeRule(id){var r=RULES.filter(function(x){return x.id===id;})[0];return r?{id:r.id,src:"scope "+r.src}:null;}
export {scopeRule};
