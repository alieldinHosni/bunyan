# sheets.py DIR : the pictures the judges see
import sys
from PIL import Image
D='../review/%s/'%sys.argv[1]
s=Image.open('out/st1_sheet.png').convert('RGB');s.save(D+'turnaround.png');o=Image.new('RGB',(1716,1100))
for i,(y,n) in enumerate(((0,'front'),(40,'three'),(90,'side'))):
    b=Image.open('out/st1/%s/Master.png'%n).convert('RGBA');k=Image.open('out/s0/%d/Master.png'%y).convert('RGBA');c=Image.new('RGBA',b.size,(248,250,255,255));g=b.convert('LA').convert('RGBA');g.putalpha(b.split()[3].point(lambda v:int(v*.38)));c.alpha_composite(g);c.alpha_composite(k);o.paste(c.convert('RGB').crop((264,0,836,1100)),(i*572,0))
o.save(D+'skeleton.png')
for n in('front','three'):
    b=Image.open('out/st1/%s/Master.png'%n).convert('RGBA');c=Image.new('RGBA',b.size,(248,250,255,255));c.alpha_composite(b);c.convert('RGB').crop((300,40,800,540)).resize((1000,1000),Image.LANCZOS).save(D+'upper_%s.png'%n)
