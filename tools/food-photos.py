#!/usr/bin/env python3
"""Puts new food photos in the app, and lets the foods waiting for one in.

  python3 tools/food-photos.py SRC_DIR

SRC_DIR: checked photos named by food id. Each is made at the app's two sizes (img/food,
at most 480 px wide), its id joins FOOD_PHOTOS (js/data/foodicons.js) and the offline list
(sw.js), and leaves docs/design/food-photo-list.md. A new food is shown only once it has
its photo (owner, 26 Dec; 36 home dishes came first, 31 Dec, foodicons.js DRAWN): until then it waits in tools/foods-waiting.json, and moves from
there to foods.json here."""
import json, os, re, subprocess, sys, tempfile, textwrap
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
at = lambda p: os.path.join(R, p)
read = lambda p: open(at(p), encoding="utf-8").read()
def write(p, s): open(at(p), "w", encoding="utf-8").write(s)
pack = lambda j: json.dumps(j, ensure_ascii=False, separators=(",", ":"))

src = sys.argv[1]
new = sorted(f[:-5] for f in os.listdir(src) if f.endswith(".webp"))
foods, wait = json.loads(read("foods.json")), json.loads(read("tools/foods-waiting.json"))
known = {f["id"] for f in foods["foods"] + wait["foods"]}
# A pack (part 8 of the list) is a picture of a kind of product, not of a food: js/engine/products.js asks for it by name.
strange = [i for i in new if i not in known and not i.startswith("pack_")]
if strange: sys.exit("not a food: " + " ".join(strange))

with tempfile.TemporaryDirectory() as tmp:
    for i in new:
        im = Image.open(os.path.join(src, i + ".webp")).convert("RGB")
        if im.width > 480: im = im.resize((480, round(im.height * 480 / im.width)), Image.LANCZOS)
        im.save(os.path.join(tmp, i + ".png"))
    subprocess.run([sys.executable, at("tools/images.py"), "photos", tmp, at("img/food")], check=True)

foods["foods"] += [f for f in wait["foods"] if f["id"] in new]
wait["foods"] = [f for f in wait["foods"] if f["id"] not in new]
write("foods.json", pack(foods)); write("tools/foods-waiting.json", pack(wait))

s = read("js/data/foodicons.js"); a = s.index("var FOOD_PHOTOS={};\n") + len("var FOOD_PHOTOS={};\n"); b = s.index(').split(" ")', a)
ids = sorted(set(re.findall(r"[a-z0-9_]+", " ".join(re.findall(r'"([^"]*)"', s[a:b])))) | set(new))
lines = textwrap.wrap(" ".join(ids), 92, break_on_hyphens=False)
write("js/data/foodicons.js", s[:a] + '("' + ' "\n  +"'.join(lines) + '"' + s[b:])

w = read("sw.js"); out = [l for l in w.split("\n")]
first = next(n for n, l in enumerate(out) if '"./img/food/' in l)
out = [l for l in out if '"./img/food/' not in l]
fs = [f'"./img/food/{i}-{z}.webp"' for i in ids for z in "sl"]
out[first:first] = [" " * 15 + ", ".join(fs[n:n + 4]) + "," for n in range(0, len(fs), 4)]
write("sw.js", "\n".join(out))

L = read("docs/design/food-photo-list.md")
write("docs/design/food-photo-list.md", "\n".join(l for l in L.split("\n") if not (l.startswith("- `") and l[3:].split("`")[0] in ids)))
print(f"{len(new)} photos in, {len(ids)} foods with one; {len(foods['foods'])} foods, {len(wait['foods'])} waiting")
