# The exercise studio (a trial, not used by the app)

Draws an exercise as a video in Blender: one anatomical figure with its muscles carved on
MakeHuman's CC0 body, lit orange-red where the exercise works. First trial: the barbell
back squat. Nothing here runs in the app, and no picture of anyone else's is used or kept.

Set up in an empty folder: these files, `m/js/data/mannequin/` (a copy of the app's, with
`thumb.patch` applied, and `{"type":"module"}` in `m/package.json`), folders `j` and `out`,
`pip install bpy==5.3.1 numpy pillow`, and MakeHuman's `makehuman/data` (3dobjs, rigs, targets).

1. `python bake_hd.py MAKEHUMAN_DATA body.bin m/js/data/mannequin/body.js` the body and skeleton
2. `python hd.py` the mesh at high resolution (214,050 points)
3. `python muscles.py` the muscles, each grown until it meets its neighbour
4. `BF=.0925 node squat.mjs 41` the movement, solved, with its own checks printed
5. `python chk.py` depth, bar path and clearances
6. `python render.py SQ 900 900 24 all out/sq` the frames (about 11 s each); `YAW`, `ZOOM` move the camera
7. `python encode.py` the video

## stills/ : exercise pictures (draft, not in the app)
Body: Blender Human Base Meshes v1.4.1 (CC0), fitted to the studio skeleton by newbody.py, reg.py, nr.py, eyes.py.
poser.py sets each movement from photographs of its start and end and published technique notes; grip.py closes the hands.
mkart.py patches base_render.py (named render.py in the working folder) into art.py, the renderer. Needs bpy, scipy, Pillow.
