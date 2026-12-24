# hands.sh OUT SAMPLES : a close look at the near hand in every picture
cd /tmp/claude-0/s/778878865129/scratchpad/studio; rm -rf out/hc; 
while read n c; do echo "$n $c"; done < ../hz.txt | OMP_NUM_THREADS=1 xargs -P 4 -L1 sh -c 'ZOOM=$1 timeout 115 ../bl/v/bin/python photo.py $0 420 '${2:-6}' out/hc >/dev/null 2>&1'
../bl/v/bin/python - <<'P'
from PIL import Image
import os
o=Image.new('RGB',(1800,1200),(248,250,255))
for i,n in enumerate(['Bodyweight_Squat','Incline_Dumbbell_Press','Pullups','Pushups','3_4_Sit-Up','Single-Leg_Calf_Raise']):
    p='out/hc/%s.png'%n
    if os.path.exists(p):q=Image.open(p).convert('RGBA').resize((600,600),Image.LANCZOS);o.paste(q,(i%3*600,i//3*600),q)
o.save('out/m/hands.png')
P
