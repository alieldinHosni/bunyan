import numpy as np,poser as P
"""Every muscle that crosses the shoulder is held where it is truly attached: origin on the trunk, collar bone or
shoulder blade; insertion on the upper arm; the belly between them shares the turn."""
Z=dict(np.load('eco_rest0.npz'));Z.update({k:v for k,v in np.load('eco_rest.npz').items() if k=='uvw'})
K,J,I=P.K,P.J,P.I;A=Z['A'].astype(float);W=Z['W'].astype(float);M=Z['M'];off=Z['off'];W/=W.sum(1,keepdims=True)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));pj=lambda k,e=0:(M[I(k)]@np.r_[J[k][e],1])[:3]
for i,nm in enumerate(Z['names']):
    nm=str(nm);s=slice(off[i],off[i+1]);v=A[s];w=W[s].copy();L=nm.lower();side='.L' if 'left' in L else '.R' if 'right' in L else ('.L' if v[:,2].mean()>0 else '.R')
    arm=[j for j,k in enumerate(K) if k.startswith(('upperarm','lowerarm','wrist','finger','metac'))];ua=[I('upperarm01'+side),I('upperarm02'+side)];sc_,cl=I('shoulder01'+side),I('clavicle'+side)
    jt,el=pj('upperarm01'+side),pj('lowerarm01'+side);d=P.nz(el-jt);t=(v-jt)@d;LL=np.linalg.norm(el-jt)
    aw=w[:,arm].copy();body=w.copy();body[:,arm]=0;bs=body.sum(1);z=bs<.05
    if z.any():body[z]=0;body[z,I('spine01')]=np.where(v[z,1]>1.25,1,0);body[z,I('spine02')]=np.where(v[z,1]>1.25,0,1)
    body/=body.sum(1,keepdims=True);ins=jt+d*.055+np.array([.012,0,0])
    full=np.zeros_like(w);tt=ss(.02,.09,t);full[:,ua[0]]=1-tt;full[:,ua[1]]=tt
    has=lambda *q:any(x in L for x in q);f=None
    if has('pectoralis major'):f=1-ss(.012,.150,np.linalg.norm(v-ins,axis=1))
    elif has('latissimus','teres major'):f=1-ss(.010,.150,np.linalg.norm(v-(jt+d*.045),axis=1))
    elif has('deltoid'):
        f=ss(-.030,.075,t);sh=np.zeros_like(w);sh[:,sc_]=.7;sh[:,cl]=.3;body=sh
    elif has('infraspinatus','supraspinatus','teres minor','subscapularis'):f=(1-ss(.015,.075,np.linalg.norm(v-jt,axis=1)));sh=np.zeros_like(w);sh[:,sc_]=1;body=body*.45+sh*.55
    elif has('biceps brachii','triceps brachii','coracobrachialis','brachialis'):
        f=ss(-.045,.02,t);sh=np.zeros_like(w);sh[:,sc_]=1;body=sh;lo=t>LL*.55;full[lo]=np.where(aw[lo].sum(1,keepdims=True)>.3,0,full[lo]);m=lo&(aw.sum(1)>.3);full[np.ix_(m,arm)]=aw[m]/aw[m].sum(1,keepdims=True)
    elif has('humerus'):f=np.ones(len(v));m=aw.sum(1)>.3;full[m]=0;full[np.ix_(m,arm)]=aw[m]/aw[m].sum(1,keepdims=True)
    elif has('scapula'):f=np.zeros(len(v));body=np.zeros_like(w);body[:,sc_]=1
    elif has('clavicle'):f=np.zeros(len(v));body=np.zeros_like(w);body[:,cl]=1
    elif has('trapezius','rhomboid','levator scapulae','serratus','oblique','rib','abdomin','thoracolumbar','iliocost','longissimus','spinalis','pectoralis minor','sternum','intercostal','costal','subclavius','vertebra','linea alba','splenius','sternocleido'):
        f=np.zeros(len(v))
        if has('trapezius','serratus','rhomboid','levator','pectoralis minor'):
            g=ss(.17,.02,np.linalg.norm(v-jt,axis=1))*.85;sh=np.zeros_like(w);sh[:,sc_]=.6;sh[:,cl]=.4;body=body*(1-g[:,None])+sh*g[:,None]
    if f is None or 'pollicis' in L or 'hallucis' in L:continue
    W[s]=body*(1-f[:,None])+full*f[:,None]
X=np.einsum('vk,kij->vij',W,M);Z['V']=np.einsum('vij,vj->vi',np.linalg.inv(X),np.c_[A,np.ones(len(A))])[:,:3].astype('f');Z['W']=W.astype('f');np.savez('eco_rest.npz',**Z);print('ok',Z['V'].min(0),Z['V'].max(0))
