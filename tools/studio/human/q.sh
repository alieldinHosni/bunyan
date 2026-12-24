# q.sh SAMPLES YAW YAW : two quick full-body views with the delts lit
cd /tmp/claude-0/s/778878865129/scratchpad/studio; for f in "" _cloth; do cp dump/Master$f.npz dump/MasterS$f.npz; done; export HUM=1 JD=js OMP_NUM_THREADS=2
for v in $2 $3; do (YAW=$v timeout 100 ../bl/v/bin/python photo.py MasterS 1000 $1 out/q/$v 2>&1 | grep -E "Error|line [0-9]")& done; wait
../bl/v/bin/python - $2 $3 <<'P'
import sys
from PIL import Image
o=Image.new('RGB',(1160,1000),(248,250,255))
for i,v in enumerate(sys.argv[1:]):
    a=Image.open('out/q/%s/MasterS.png'%v).convert('RGBA').crop((210,0,790,1000));o.paste(a,(i*580,0),a)
o.save('out/m/q.png')
P
