import sys,subprocess,os
from PIL import Image
"""One controlled rep, spaced as a body moves: speed rises and falls smoothly (minimum-jerk), the lowering slower than the lift."""
n,out,down,up=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]);first=sys.argv[5]  # 'down' : frame 0 is the top and the rep starts by lowering
N=32;mj=lambda s:10*s**3-15*s**4+6*s**5;fps=30;seq=[]
a,b=(down,up) if first=='down' else (up,down)
seq+=[0]*int(.45*fps);k=int(a*fps);seq+=[round(mj((i+1)/k)*N) for i in range(k)];seq+=[N]*int(.2*fps);k=int(b*fps);seq+=[round((1-mj((i+1)/k))*N) for i in range(k)]
os.makedirs('out/f',exist_ok=True)
for i in range(N+1):
    a_=Image.open('out/mh/%s_%03d.png'%(n,i));o=Image.new('RGB',a_.size,(247,249,253));o.paste(a_,(0,0),a_);o.save('out/f/%s_%03d.png'%(n,i))
L=[]
for i in seq*3:L.append("file '%s/out/f/%s_%03d.png'\nduration %.5f"%(os.getcwd(),n,i,1/fps))
open('out/f/l.txt','w').write('\n'.join(L));subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i','out/f/l.txt','-vf','fps=30,format=yuv420p','-c:v','libx264','-crf','17','-preset','slow','-movflags','+faststart',out],check=True);print(out,len(seq)/fps,'s a rep')
