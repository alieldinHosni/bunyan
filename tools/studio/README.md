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

## human/ : the human rig (draft, not in the app)
Joints and flesh: Momentum Human Rig, github.com/facebookresearch/MHR (Apache-2.0), LOD 1 assets, evaluated in numpy (body.py).
fit.py lays the athletic body (CC0) on it; bind.py makes skin, cloth, eyes and shoes ride it; ik.py solves each movement
inside the rig's own joint limits; vh.py checks every frame (limits, planted feet, sudden changes); ench.py times one rep.
Muscle outlines: Ecorche, github.com/Charleeh/ecorche (CC BY-SA 4.0, from BodyParts3D CC BY 4.0 and Z-Anatomy CC BY-SA 4.0).
Before anything ships, take the outlines from BodyParts3D alone and draw the parts it lacks (latissimus, rectus abdominis),
so the pictures carry credit only and no share-alike term. Rejected look: the flayed anatomical body ("a robot, not a human").
