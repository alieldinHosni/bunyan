#!/usr/bin/env python3
"""Writes setup.json from tools/setup/*.txt: how each exercise is set up, and its steps, in Bunyan's own words.

  # Exercise name (as in exercises.json); another one set up the same way
  Label: English = Arabic        a setup line (labels are translated in js/i18n/ar.js)
  - English = Arabic             a step; every exercise has some, for the library's own text is no longer shipped

  python3 tools/setup/build.py"""
import glob, json, os, re
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(H))
names, out, late = json.load(open(R + "/exercises.json")), {}, []
for f in sorted(glob.glob(H + "/*.txt")):
    for l in open(f, encoding="utf-8").read().split("\n"):
        if not l: continue
        if l[0] == "#":
            v = {"u": [], "h": [], "U": [], "H": []}
            for n in l[2:].split("; "):
                # g-steps.txt: the steps of one whose setup is in another file.
                if n in out and not out[n]["h"]: late.append((n, v)); continue
                assert n not in out, "twice: " + n
                out[n] = v
            continue
        en, ar = l.split(" = ")
        assert re.search("[\u0600-\u06ff]", ar) and not re.search("[\u0600-\u06ff]", en), l
        if en.startswith("- "): v["h"].append(en[2:]); v["H"].append(ar)
        else:
            k, w = en.split(": ", 1); v["u"].append([k, w]); v["U"].append([k, ar])
for n, v in late: out[n] = dict(out[n], h=v["h"], H=v["H"])
# Steps only (no setup lines), as the app expects; and what tools/exercise-photos.py put in stays.
out = {n: ({"h": v["h"], "H": v["H"]} if not v["u"] else v) for n, v in out.items()}
for n, v in json.load(open(R + "/setup.json", encoding="utf-8")).items(): out.setdefault(n, v)
json.dump(out, open(R + "/setup.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "exercises; not in exercises.json (added by js/data/extra.js):", [n for n in out if n not in names])
