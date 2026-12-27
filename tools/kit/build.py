#!/usr/bin/env python3
"""What each exercise needs (tools/kit/needs.tsv: name, ids; js/data/gearart.js) → "k" in exercises.json,
and EXTRAK in js/data/gearart.js for the app's own additions (js/data/extra.js). Run from the root."""
import json, re, sys
need = dict(l.split("\t") for l in open("tools/kit/needs.tsv", encoding="utf8").read().splitlines() if l)
js = open("js/data/gearart.js", encoding="utf8").read()
ids = set(re.findall(r'^  \["(\w+)",', js, re.M))
bad = {n: k for n, k in need.items() if k != "-" and any(i not in ids for i in re.split(r"[ /]", k))}
if bad: sys.exit("unknown ids: %s" % bad)
lib = json.load(open("exercises.json", encoding="utf8"))
for n, r in lib.items():
    if n not in need: sys.exit("no line for " + n)
    r["k"] = need[n]
json.dump(lib, open("exercises.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
own = {n: k for n, k in need.items() if n not in lib}
js = re.sub(r"/\*EXTRAK\*/.*?/\*END\*/", lambda m: "/*EXTRAK*/var EXTRAK=" + json.dumps(own, ensure_ascii=False, separators=(",", ":")) + ";/*END*/", js, flags=re.S)
open("js/data/gearart.js", "w", encoding="utf8").write(js)
print(len(lib), "in the library,", len(own), "of ours")
