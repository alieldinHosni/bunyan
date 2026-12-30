#!/usr/bin/env python3
"""Puts reviewed exercise photos in the app (docs/design/exercise-photos/).

  python3 tools/exercise-photos.py SRC_DIR

SRC_DIR: checked sheets named by exercise id (<id>.webp or .png): one wide picture, the
start on the left half, the finish on the right. Each becomes img/exp/<id>-0.webp and
-1.webp (640 px square) and the list's <id>-s.webp (240 px, the finish), its id joins
SHOTS (js/data/exercises.js), and its line in the list says it is done. A new exercise is
shown only once it has its photo: until then it waits in tools/exercises-waiting.json, and
goes from there to exercises.json, setup.json (its steps, both languages) and tools/kit/needs.tsv here."""
import glob, json, os, re, sys
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
at = lambda p: os.path.join(R, p)
read = lambda p: open(at(p), encoding="utf-8").read()
def write(p, s): open(at(p), "w", encoding="utf-8").write(s)
files = {os.path.splitext(f)[0]: os.path.join(sys.argv[1], f) for f in sorted(os.listdir(sys.argv[1])) if f.endswith((".webp", ".png"))}
lists = {p: read(os.path.relpath(p, R)) for p in glob.glob(at("docs/design/exercise-photos/[0-9]*.md"))}
strange = [i for i in files if not any("`%s.webp`" % i in s for s in lists.values())]
if strange: sys.exit("not an exercise: " + " ".join(strange))
os.makedirs(at("img/exp"), exist_ok=True)
for i, f in files.items():
    im = Image.open(f).convert("RGB"); w = im.width // 2
    if abs(im.width / im.height - 2) > .02: sys.exit("%s is not two squares: %dx%d" % (i, *im.size))
    for n in (0, 1):
        half = im.crop((n * w, 0, n * w + w, im.height))
        half.resize((640, 640), Image.LANCZOS).save(at("img/exp/%s-%d.webp" % (i, n)), quality=82, method=6)
    half.resize((240, 240), Image.LANCZOS).save(at("img/exp/%s-s.webp" % i), quality=80, method=6)
p = "js/data/exercises.js"; s = read(p)
m = re.search(r'var SHOTS="([^"]*)"', s)
ids = sorted(set(filter(None, m[1].split(" "))) | set(files))
write(p, s.replace(m[0], 'var SHOTS="%s"' % " ".join(ids)))
load = lambda p: json.loads(read(p))
wait, lib, steps = load("tools/exercises-waiting.json"), load("exercises.json"), load("setup.json")
usual = dict(re.findall(r'(\w+):"([^"]+)"', re.search(r"var USUAL=\{(.*?)\}", read("js/data/exercises.js"))[1]))
come = [n for n, v in wait.items() if v["i"] in files]
for n in come:
    v = wait.pop(n); steps[n] = {"h": v.pop("h"), "H": v.pop("H")}
    # what js/data/exercises.js fillLib puts back is left out
    if v["i"] == re.sub(r"[^\w-]", "", n.replace(" ", "_"), flags=re.A): v.pop("i")
    lib[n] = {k: x for k, x in v.items() if not (k == "x" and not x or k == "c" and not x or k == "d" and x == "Beginner" or k == "p" and x == usual.get(v["m"]))}
if come:
    pack = lambda j: json.dumps(j, ensure_ascii=False, separators=(",", ":"))
    write("exercises.json", pack(lib)); write("setup.json", pack(steps))
    write("tools/exercises-waiting.json", "{\n" + ",\n".join(json.dumps(n) + ":" + pack(v) for n, v in wait.items()) + "\n}\n")
    write("tools/kit/needs.tsv", read("tools/kit/needs.tsv").rstrip("\n") + "\n" + "".join("%s\t%s\n" % (n, lib[n]["k"]) for n in come))
for q, s in lists.items():
    for i in files: s = s.replace("- File: `%s.webp`\n" % i, "- File: `%s.webp` · **done, in the app: do not make it again**\n" % i)
    write(os.path.relpath(q, R), s)
print(len(files), "added,", len(ids), "in the app;", len(come), "new exercises in,", len(wait), "waiting")
