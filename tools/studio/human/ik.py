import sys,json,time;sys.path[:0]=['/tmp/claude-0/s/778878865129/scratchpad/mhr','/tmp/claude-0/s/778878865129/scratchpad/studio']
import os;os.chdir('/tmp/claude-0/s/778878865129/scratchpad/studio')
import numpy as np,body as b
from scipy.optimize import least_squares
import poser as P,grip
S=lambda v:np.asarray(v,float)[...,[2,1,0]]*100;U=lambda v:np.asarray(v,float)[...,[2,1,0]]/100
fz=np.load('../mhr/fit0.npz');th0=fz['th'];s0,_=b.skel(th0);JN=b.JN;K=P.K
MAP=[('root','root',1.4),('c_spine0','spine04',.6),('c_spine1','spine03',.6),('c_spine2','spine02',.6),('c_spine3','spine01',1),('c_neck','neck01',.8),('c_head','head',1)]
for s,q in(('l','.L'),('r','.R')):
    MAP+=[(s+'_clavicle','spine01',.6),(s+'_uparm','upperarm01'+q,.25),(s+'_lowarm','lowerarm01'+q,.4),(s+'_wrist','wrist'+q,2.2),(s+'_upleg','upperleg01'+q,1),(s+'_lowleg','lowerleg01'+q,1.2),(s+'_foot','foot'+q,3),(s+'_transversetarsal','foot'+q,3),(s+'_ball','foot'+q,4)]
    for f,n in((2,'index'),(3,'middle'),(5,'pinky'),(4,'ring')):
        for i in(1,2,3):MAP.append(('%s_%s%d'%(s,n,i),'finger%d-%d%s'%(f,i,q),1.6))
        MAP.append(('%s_%s_null'%(s,n),'finger%d-3%s'%(f,q),1.2))
    for i in(1,2,3):MAP.append(('%s_thumb%d'%(s,i),'finger1-%d%s'%(i,q),1.2))
    MAP.append((s+'_thumb_null','finger1-3'+q,1))
ORI=['root','c_spine3','c_head','l_wrist','r_wrist','l_transversetarsal','r_transversetarsal','l_upleg','r_upleg']
jj=[];off=[];bk=[];w=[]
for a,k,g in MAP:
    j=JN.index(a);jj.append(j);off.append([0,0,0]);bk.append(K.index(k));w.append(g)
    if a in ORI:
        for e in np.eye(3)*(9. if 'wrist' in a else 14.):jj.append(j);off.append(e);bk.append(K.index(k));w.append(g*(.25 if 'upleg' in a else 1. if 'tarsal' in a else .6))
jj=np.array(jj);off=np.array(off);bk=np.array(bk);w=np.array(w);ID=dict(scale_shoulder_width=-.03,scale_uparms=.55,scale_lowarms=-.02,scale_lowlegs=.46);pt=lambda s:s[jj,:3]+b.rv(s[jj,3:7],off)
p0=U(pt(s0));th0=th0.copy()
for _k,_v in ID.items():th0[b.PN.index(_k)]=_v   # who he is: measured from the reference photographs, the same in every pose
PI=np.array([i for i,n in enumerate(b.PN[:204]) if not n.startswith('scale') and not n.endswith('length_flexible') and not n.endswith('width_flexible') and i!=b.PN.index('spine_length_flexible')]);PI=PI[[('_flexible' not in b.PN[i]) or 'spine' in b.PN[i] for i in PI]]
PI=PI[~((np.isfinite(b.lo[PI]))&(b.hi[PI]-b.lo[PI]<.002))]
lo=np.where(np.isfinite(b.lo[PI]),b.lo[PI],-300)-1e-4;hi=np.where(np.isfinite(b.hi[PI]),b.hi[PI],300)+1e-4
reg=np.where(PI<6,0,[(3. if 'flexible' in b.PN[i] else 1.6 if 'clavicle' in b.PN[i] else .5) for i in PI])
def solve(M,x,nf=25):
    A=M[bk];g=S(np.einsum('nij,nj->ni',A,np.c_[p0,np.ones(len(p0))])[:,:3])
    def f(y):
        t=th0.copy();t[PI]=y;return np.concatenate([((pt(b.skel(t)[0])-g)*w[:,None]).ravel(),(y-th0[PI]*0)*reg*.5])
    # damped steps that never leave the joint's own range
    y=np.clip(x,lo,hi).astype(float);r=f(y);c=r@r;lam=1e-2;h=np.where(PI<3,1e-3,1e-5)
    for it in range(nf):
        Jm=np.empty((len(r),len(y)))
        for i in range(len(y)):
            q=y.copy();sg=1 if q[i]+h[i]<=hi[i] else -1;q[i]+=sg*h[i];Jm[:,i]=(f(q)-r)/(sg*h[i])
        g_=Jm.T@r;H=Jm.T@Jm;fr=~(((y<=lo+1e-9)&(g_>0))|((y>=hi-1e-9)&(g_<0)));ok=False
        for _ in range(7):
            d=np.zeros(len(y));Hf=H[np.ix_(fr,fr)];d[fr]=-np.linalg.solve(Hf+lam*np.diag(np.diag(Hf)+1e-6),g_[fr]);d[6:]=np.clip(d[6:],-.5,.5);d[3:6]=np.clip(d[3:6],-.5,.5);z=np.clip(y+d,lo,hi);rz=f(z);cz=rz@rz
            if cz<c:ok=True;break
            lam*=5
        if not ok:break
        done=(c-cz)<c*2e-5;y,r,c=z,rz,cz;lam=max(lam*.3,1e-6)
        if done:break
    t=th0.copy();t[PI]=y;return t,y,np.linalg.norm(pt(b.skel(t)[0])-g,axis=1)
if __name__=='__main__':
    src=sys.argv[1]
    for n in sys.argv[2:]:
        X=json.load(open('%s/%s.json'%(src,n)));x=th0[PI];t0=time.time();E=[]
        for f in X['frames']:
            M=np.array(grip.fix(f['M'],f['s'],P.J,K)).reshape(-1,4,4).transpose(0,2,1);t,x,e=solve(M,x,90 if f is X['frames'][0] or len(X['frames'])<9 else 60);f['th']=np.round(t,5).tolist();E.append(e)
        E=np.array(E);o=lambda a:round(E[:,[i for i,(m) in enumerate(jj) if JN[m]==a]].max(),1);json.dump(X,open('%s/%s.json'%(src,n),'w'));print(n,len(X['frames']),round(time.time()-t0,1),'s  worst cm: wrist',o('l_wrist'),'foot',o('l_foot'),'elbow',o('l_lowarm'),'shoulder',o('l_uparm'),'knee',o('l_lowleg'),'finger',o('l_middle2'))
