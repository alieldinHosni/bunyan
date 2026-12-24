# ink.sh N : the drawn look, close up (front delts lit) and the face
cd /tmp/claude-0/s/778878865129/scratchpad/studio; export HUM=1 JD=js OMP_NUM_THREADS=2; rm -f out/m/ink.png; for f in "" _cloth; do cp dump/Master$f.npz dump/MasterS$f.npz; done
(YAW=40 ZOOM=0,1.42,0,2.35 timeout 112 ../bl/v/bin/python photo.py MasterS 800 $1 out/ink/a 2>&1 | grep -E "Error|line [0-9]")& (YAW=30 ZOOM=.05,1.69,0,.78 timeout 112 ../bl/v/bin/python photo.py Head 700 $1 out/ink/b 2>&1 | grep -E "Error|line [0-9]")& wait; ../bl/v/bin/python grid.py out/m/ink.png out/ink/a/MasterS out/ink/b/Head
