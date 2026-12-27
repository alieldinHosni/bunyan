#!/usr/bin/env python3
"""Writes setup.json from tools/setup/*.txt: how each exercise is set up, and its steps, in Bunyan's own words.

  # Exercise name (as in exercises.json); another one set up the same way
  Label: English = Arabic        a setup line (labels are translated in js/i18n/ar.js)
  - English = Arabic             a step; without any, the library's own steps are shown

  python3 tools/setup/build.py"""
import glob, json, os, re
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(H))
names, out = json.load(open(R + "/exercises.json")), {}
for f in sorted(glob.glob(H + "/*.txt")):
    for l in open(f, encoding="utf-8").read().split("\n"):
        if not l: continue
        if l[0] == "#":
            v = {"u": [], "h": [], "U": [], "H": []}
            for n in l[2:].split("; "):
                assert n not in out, "twice: " + n
                out[n] = v
            continue
        en, ar = l.split(" = ")
        assert re.search("[\u0600-\u06ff]", ar) and not re.search("[\u0600-\u06ff]", en), l
        if en.startswith("- "): v["h"].append(en[2:]); v["H"].append(ar)
        else:
            k, w = en.split(": ", 1); v["u"].append([k, w]); v["U"].append([k, ar])
json.dump(out, open(R + "/setup.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "exercises; not in exercises.json (added by js/data/extra.js):", [n for n in out if n not in names])
