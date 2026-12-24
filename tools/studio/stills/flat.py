import sys
from PIL import Image
D='/tmp/claude-0/s/778878865129/scratchpad/studio/out/art/';f=sys.argv[2:];n=len(f);w=600;c=min(n,3);o=Image.new('RGB',(w*c,w*((n+c-1)//c)),(247,249,253))
for i,p in enumerate(f):
    a=Image.open(D+p+'.png').resize((w,w),Image.LANCZOS);o.paste(a,(i%c*w,i//c*w),a)
o.save(D+sys.argv[1])
