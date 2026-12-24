# full.sh N : every picture the judges see, into review/mN
cd /tmp/claude-0/s/778878865129/scratchpad/studio; export HUM=1 JD=js; mkdir -p ../review/m$1
bash views.sh 1100 9 out/st1; bash shots.sh 10; export OMP_NUM_THREADS=1; printf '0\n40\n90\n' | xargs -P 2 -I{} sh -c 'SKEL=1 YAW={} timeout 150 ../bl/v/bin/python photo.py Master 1100 4 out/s0/{} >/dev/null 2>&1'
../bl/v/bin/python sheets.py m$1; ../bl/v/bin/python - $1 <<'P'
import sys
from PIL import Image
for y,n in((0,'front'),(40,'three')):
    b=Image.open('out/up/%d/Master.png'%y).convert('RGBA');c=Image.new('RGBA',b.size,(248,250,255,255));c.alpha_composite(b);c.convert('RGB').save('../review/m%s/upper_%s.png'%(sys.argv[1],n))
P
touch out/done1
