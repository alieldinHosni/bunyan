# views.sh SIZE SAMPLES OUT : the master standing, front, three-quarter, side, back
cd /tmp/claude-0/s/778878865129/scratchpad/studio
for v in 0:front 40:three 90:side 180:back; do echo $v; done | OMP_NUM_THREADS=2 xargs -P 2 -I{} sh -c 'y=$(echo {} | cut -d: -f1); n=$(echo {} | cut -d: -f2); YAW=$y timeout 280 ../bl/v/bin/python photo.py Master '$1' '$2' '$3'/$n >/dev/null 2>'$3'.$n.err'
../bl/v/bin/python - $3 <<'P'
from PIL import Image
import sys,os
O=sys.argv[1];ims=[]
for n in('front','three','side','back'):
    p='%s/%s/Master.png'%(O,n)
    if not os.path.exists(p):print('missing',n);continue
    q=Image.open(p).convert('RGBA');w=q.width;ims.append(q.crop((int(w*.24),0,int(w*.76),w)))
o=Image.new('RGB',(sum(i.width for i in ims),ims[0].height),(248,250,255));x=0
for i in ims:o.paste(i,(x,0),i);x+=i.width
o.save(O+'_sheet.png');print(o.size)
P
