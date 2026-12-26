/* Builds js/data/quick.js, the everyday answers, from tools/brain/quick.jsonl:
   {"id","en","ar","q":[how people ask it in English],"qa":[in Arabic]}. The ways of asking train the chat's reader
   (train.mjs, label q:<id>) and stay out of the app; the first of each is the question as a button shows it. */
import {readFileSync, writeFileSync} from "fs";
const R=readFileSync(new URL("./quick.jsonl",import.meta.url),"utf8").split("\n").filter(Boolean).map(x=>JSON.parse(x));
const up=s=>{s=s.trim();s=s[0].toUpperCase()+s.slice(1);return s;};
const ids=new Set();for(const r of R){if(ids.has(r.id))throw new Error("twice: "+r.id);ids.add(r.id);if(!r.en||!r.ar||!/[\u0600-\u06ff]/.test(r.ar))throw new Error("incomplete: "+r.id);}
const o={};for(const r of R)o[r.id]=[r.en.trim(),r.ar.trim(),up(r.te||r.q[0]),(r.ta||r.qa.find(x=>/[\u0600-\u06ff]/.test(x))).trim()];
writeFileSync(new URL("../../js/data/quick.js",import.meta.url),"/* Bunyan — everyday answers: the simple and unexpected questions any trainer answers in a line (27 Dec). Common\n   knowledge, no figures about the person, nothing medical. Built by tools/brain/quick.mjs; do not edit by hand.\n   id: [English, Arabic, the question in English, in Arabic] */\nvar QUICK="+JSON.stringify(o).replace(/"\],"/g,'"],\n"')+";\nexport {QUICK};\n");
console.log(R.length,"answers");
