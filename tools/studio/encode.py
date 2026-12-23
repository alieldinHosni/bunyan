import subprocess
N=41;L=[]
def add(i,t):L.append("file 'sq/SQ_%03d.png'\nduration %.4f"%(i,t))
for rep in range(2):
    add(40,.45)
    for i in range(39,0,-1):add(i,.05)     # down, 2 s
    add(0,.15)
    for i in range(1,40):add(i,1/30)       # up, 1.3 s
L.append("file 'sq/SQ_040.png'")
open('out/l.txt','w').write('\n'.join(L))
subprocess.run('ffmpeg -y -v error -f concat -safe 0 -i out/l.txt -vf "colorlevels=rimax=.90:gimax=.90:bimax=.90,fps=60,format=yuv420p" -c:v libx264 -crf 17 -preset slow -movflags +faststart out/bunyan-squat-test.mp4',shell=True,check=True)
