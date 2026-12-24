"""Sit-up: the arm is led behind the head in steps, so the solver takes the way a person takes. Writes js_v/V.json; keep its last frame after ik.py. lead.py ID "dict(...)" """
import sys,json;sys.path.insert(0,'.');import poser as g,numpy as np
i=sys.argv[1];end=dict(g.SU,**eval(sys.argv[2]));st=dict(pos=(-.030,1.665,.130),f=(-.20,.95,-.15),n=(.05,0,-1),pole=(-.45,.35,.75),crl=.6);g.EX2={'3_4_Sit-Up':g.EX2['3_4_Sit-Up']};fr=[];NF=9
for k in range(NF):
    t=k/(NF-1);L=lambda a,b:tuple(np.array(a)*(1-t)+np.array(b)*t);SL=lambda a,b:tuple(g.nz(np.array(L(g.nz(np.array(a,float)),g.nz(np.array(b,float))))));g.SU.update(pos=L(st['pos'],end['pos']),f=SL(st['f'],end['f']),n=SL(st['n'],end['n']),pole=L(st['pole'],end['pole']),crl=end['crl']);g.stills('js_v'+i);x=json.load(open('js_v%s/3_4_Sit-Up.json'%i));fr+=x['frames']
_,D=g.build.__globals__.get('LAST',(0,0)) if 0 else (0,0)
x['frames']=fr;json.dump(x,open('js_v%s/V%s.json'%(i,i),'w'))
