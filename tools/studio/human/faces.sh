# faces.sh SAMPLES : the head in every picture that shows a face
cd /tmp/claude-0/s/778878865129/scratchpad/studio; rm -rf out/fc; ../bl/v/bin/python - <<'P' > ../fz.txt
import numpy as np
for n in('Bodyweight_Squat','Incline_Dumbbell_Press','Pushups','3_4_Sit-Up'):
    z=np.load('dump/%s.npz'%n);c=z['P'][z['hw']>.8].mean(0);print(n,','.join('%.3f'%x for x in c)+',.8')
P
OMP_NUM_THREADS=1 xargs -P 4 -L1 sh -c 'ZOOM=$1 timeout 115 ../bl/v/bin/python photo.py $0 480 '${1:-6}' out/fc >/dev/null 2>&1' < ../fz.txt
../bl/v/bin/python - <<'P'
from PIL import Image
import os
o=Image.new('RGB',(1600,1600),(248,250,255))
for i,n in enumerate(['Bodyweight_Squat','Incline_Dumbbell_Press','Pushups','3_4_Sit-Up']):
    p='out/fc/%s.png'%n
    if os.path.exists(p):q=Image.open(p).convert('RGBA').resize((800,800),Image.LANCZOS);o.paste(q,(i%2*800,i//2*800),q)
o.save('out/m/faces.png')
P
