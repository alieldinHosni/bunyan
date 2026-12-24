import sys;from PIL import Image
o=sys.argv[1];f=sys.argv[2:];w=560;im=Image.new('RGB',(w*min(3,len(f)),w*((len(f)+2)//3)),(247,249,253))
for i,p in enumerate(f):
    a=Image.open(p+'.png').resize((w,w),Image.LANCZOS);im.paste(a,(i%3*w,i//3*w),a)
im.save(o)
