"""face_t.py : the face of the master, shaped with MakeHuman's CC0 face targets. Writes face_A.npz, face_B.npz, face_C.npz:
one small move for every point of the head, in metres, in the app's frame."""
import numpy as np
from scipy.spatial import cKDTree
T='../mh/r/makehuman/data/'
V=[];g=None;body=set()
for l in open(T+'3dobjs/base.obj'):
    if l.startswith('v '):V.append([float(t) for t in l.split()[1:4]])
    elif l.startswith('g '):g=l.split()[1]
    elif l.startswith('f ') and g=='body':body|={int(t.split('/')[0])-1 for t in l.split()[1:]}
V=np.array(V);body=np.array(sorted(body))
def tg(rel):
    a=np.array([l.split() for l in open(T+'targets/'+rel+'.target') if l.strip() and l[0]!='#'],float);d=np.zeros_like(V);d[a[:,0].astype(int)]=a[:,1:4];return d
HD=np.load('body_hd.npz')['V'].astype(float);ax=lambda v:v[...,[2,1,0]]*.1
# the base head laid on the baked head: nearest-point fit, scale and shift only
P=ax(V)[body];hb=P[:,1]>np.sort(P[:,1])[-1]-.24;hh=np.where(HD[:,1]>HD[:,1].max()-.27)[0];s=np.ones(3);o=HD[:,1].max()-P[:,1].max();o=np.array([HD[hh][:,0].mean()-P[hb][:,0].mean(),o,0]);kt=cKDTree(HD[hh])
for _ in range(60):
    Q=P[hb]*s+o;_,j=kt.query(Q);R=HD[hh][j]
    for k in range(3):A=np.c_[P[hb][:,k],np.ones(hb.sum())];x=np.linalg.lstsq(A,R[:,k],rcond=None)[0];s[k],o[k]=x
print('fit scale',s.round(3),'shift',o.round(4),'mm off',np.round(np.linalg.norm(P[hb]*s+o-R,axis=1).mean()*1000,2))
d,j=cKDTree(P[hb]*s+o).query(HD[hh],k=5);w=np.exp(-(d/.004)**2)+1e-12;w/=w.sum(1,keepdims=True);bi=np.where(hb)[0]
both=lambda n,v:[('%s/%s-%s'%(n.split('/')[0],q,n.split('/')[1]),v) for q in 'lr']
CORE=[('nose/nose-scale-horiz-decr',.35),('nose/nose-volume-decr',.35),('nose/nose-point-width-decr',.55),('nose/nose-nostrils-width-decr',.45),('nose/nose-width2-decr',.4),('nose/nose-point-up',.22),('nose/nose-scale-depth-decr',.2),
 ('mouth/mouth-lowerlip-volume-incr',.55),('mouth/mouth-upperlip-volume-incr',.40),('mouth/mouth-cupidsbow-incr',.55),('mouth/mouth-angles-up',.45),('mouth/mouth-scale-horiz-incr',.15),('mouth/mouth-lowerlip-height-incr',.3),('mouth/mouth-upperlip-height-incr',.2)]+both('cheek/cheek-bones-incr',.55)+both('cheek/cheek-volume-decr',.55)+both('eyes/eye-corner2-up',.35)+both('eyes/eye-bag-decr',.5)
SETS=dict(A=CORE+[('chin/chin-height-decr',.35),('head/head-fat-decr',.25)],
 B=CORE+[('chin/chin-height-decr',.55),('head/head-fat-decr',.45),('chin/chin-jaw-drop-decr',.5),('chin/chin-width-decr',.25),('forehead/forehead-scale-vert-decr',.3)],
 C=CORE+[('chin/chin-height-decr',.45),('head/head-fat-decr',.35),('head/head-invertedtriangular',.35),('chin/chin-triangle',.25),('chin/chin-cleft-incr',.4),('eyebrows/eyebrows-trans-down',.3)])
FIX=[('mouth/mouth-upperlip-volume-incr',-.30),('mouth/mouth-upperlip-height-incr',-.35),('mouth/mouth-lowerlip-volume-incr',.05),('nose/nose-point-up',.30),('nose/nose-base-up',.25),('nose/nose-scale-depth-decr',.25),('nose/nose-scale-vert-decr',.30),('nose/nose-hump-decr',.3)]
SETS['D']=SETS['C']+FIX;SETS['E']=SETS['D']+both('eyes/eye-height2-decr',.30)+both('eyes/eye-height1-decr',.2)+[('eyebrows/eyebrows-trans-down',.25),('chin/chin-prominent-incr',.2)]
SETS['F']=SETS['E']+[('mouth/mouth-upperlip-volume-incr',-.35),('mouth/mouth-lowerlip-volume-incr',-.45),('mouth/mouth-lowerlip-height-incr',-.25),('mouth/mouth-upperlip-height-incr',-.20),('mouth/mouth-trans-backward',.25),('nose/nose-scale-vert-decr',-.15),('nose/nose-point-width-decr',-.2)]
SETS['G']=SETS['F']+[('mouth/mouth-cupidsbow-incr',-.40),('mouth/mouth-upperlip-volume-incr',-.45),('mouth/mouth-lowerlip-volume-incr',-.35),('mouth/mouth-trans-backward',.25),('nose/nose-point-width-decr',-.15),('nose/nose-nostrils-width-decr',-.25),('chin/chin-bones-incr',.35)]
SETS['H']=[('nose/nose-point-up',.20),('nose/nose-scale-depth-decr',.25),('nose/nose-point-width-incr',.25),('nose/nose-volume-incr',.15),('nose/nose-hump-decr',.3),('chin/chin-height-decr',.35),('mouth/mouth-lowerlip-volume-incr',.45),('mouth/mouth-upperlip-volume-incr',.15),('mouth/mouth-cupidsbow-incr',.35),('mouth/mouth-angles-up',.35),('mouth/mouth-scale-horiz-decr',.15),('eyebrows/eyebrows-trans-down',.2),('head/head-fat-incr',.12)]+both('eyes/eye-bag-decr',.6)+both('eyes/eye-height2-decr',.2)
# the red of the lips: exactly the points the lip targets round out
def field(rel):
    q=np.linalg.norm(tg(rel),axis=1);q=np.clip(q/np.quantile(q[q>0],.88),0,1)[body][bi];o_=np.zeros(len(HD));o_[hh]=(q[j]*w).sum(1);return o_
LIP=np.maximum(field('mouth/mouth-upperlip-volume-incr'),np.clip(1.35*field('mouth/mouth-lowerlip-volume-incr'),0,1));print('lip points',(LIP>.4).sum())
for n,L in SETS.items():
    D=np.zeros_like(V)
    for t,v in L:D+=tg(t)*v
    m=(ax(D)*s)[body][bi];out=np.zeros_like(HD);out[hh]=(m[j]*w[...,None]).sum(1);np.savez_compressed('face_%s.npz'%n,d=out.astype('f'),lip=LIP.astype('f'));print(n,'moves up to mm',np.linalg.norm(out,axis=1).max()*1000)
