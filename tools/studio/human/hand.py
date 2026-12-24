"""What makes a hand a hand: nails set in their folds, creases over the joints, fingers that narrow between them,
knuckles, tendons and veins. coords(): where every skin point sits on its finger. relief(): how far it stands out."""
import numpy as np
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));nz=lambda v:v/np.linalg.norm(v)
def seg(p,a,b):
    d=b-a;L=np.linalg.norm(d);d=d/L;t=np.clip((p-a)@d,0,L);return t,np.linalg.norm(p-a-t[:,None]*d,axis=1)
def chain(p,c):   # length run along a bent line, and the offset from it
    best=np.full(len(p),9.);S=np.zeros(len(p));O=np.zeros((len(p),3));D=np.zeros((len(p),3));s0=0
    for i,(a,b) in enumerate(zip(c[:-1],c[1:])):
        d=b-a;L=np.linalg.norm(d);d=d/L;t=(p-a)@d;hi=9. if i==len(c)-2 else L;t=np.clip(t,-9. if i==0 else 0,hi);o=p-a-t[:,None]*d;r=np.linalg.norm(o,axis=1);k=r<best;best[k]=r[k];S[k]=s0+t[k];O[k]=o[k];D[k]=d;s0+=L
    return S,O,best,D
def coords(V,J,armw):
    n=len(V);C=dict(tip=np.full(n,99.),lat=np.zeros(n),dor=np.zeros(n),dip=np.full(n,99.),pip=np.full(n,99.),fin=np.zeros(n),rel=np.zeros(n),nw=np.full(n,5.));info={}
    for sd,sg in(('.L',1),('.R',-1)):
        w=np.array(J['wrist'+sd][0]);el=np.array(J['lowerarm01'+sd][0]);H=np.where((V[:,2]*sg>0)&(armw>.5)&(((V-w)@nz(w-el))>-.02))[0];p=V[H];own=np.full(len(H),9.);tab={}
        base=[np.array(J['finger%d-1'%f+sd][0]) for f in(2,3,4,5)];fw=nz(np.mean(base,0)-w);ac=nz(base[0]-base[3]);bk=nz(np.cross(fw,ac))
        tips=np.mean([np.array(J['finger%d-3'%f+sd][1])-np.array(J['finger%d-1'%f+sd][0]) for f in(2,3,4,5)],0);bk*=-np.sign(tips@bk)   # fingers curl to the palm: the back is the other way
        for f in(1,2,3,4,5):
            c=[np.array(J['finger%d-1'%f+sd][0])]+[np.array(J['finger%d-%d'%(f,k)+sd][1]) for k in(1,2,3)];S,O,r,D=chain(p,c);tab[f]=[S,O,r,D,c];own=np.minimum(own,r)
        for rep in range(3):   # the middle of the flesh, found slice by slice
            nw_=np.full(len(H),9.)
            for f in(1,2,3,4,5):
                S,O,r,D,c=tab[f][:5];m=(r<=own+1e-9)&(r<(.024,.019,.0165)[rep]);tot=sum(np.linalg.norm(y-x) for x,y in zip(tab[f][4][:-1],tab[f][4][1:])) if rep==0 else tab[f][5];lo_=.012 if f>1 else .030
                g=np.arange(lo_,S[m].max()-.004,.0035);K=[]
                for t in g:
                    k=m&(abs(S-t)<.0025)
                    if k.sum()<12:continue
                    u=p[k];K.append((u.max(0)+u.min(0))/2*.0+u.mean(0))
                K=np.array(K);Q=np.vstack([K[:1]]*3+[K]+[K[-1:]]*3);K=np.stack([np.convolve(Q[:,i],np.ones(7)/7,'valid') for i in range(3)],1)
                c0=c[0] if rep==0 else tab[f][6];a0=nz(K[2]-K[0]);first=K[0]-a0*max(((K[0]-c0)@a0),.004);c2=np.vstack([first[None],K]);S,O,r,D=chain(p,c2);tab[f]=[S,O,r,D,c2,tot,c0];nw_=np.minimum(nw_,r)
            own=nw_
        for f in(1,2,3,4,5):
            S,O,r,D=tab[f][:4];c=[np.array(J['finger%d-1'%f+sd][0])]+[np.array(J['finger%d-%d'%(f,k)+sd][1]) for k in(1,2,3)];m=(r<=own+1e-9)&(r<.0190)&(S>.002);L=[np.linalg.norm(c[k+1]-c[k]) for k in range(3)]
            a=nz(c[1]-c[0]);cd=c[3]-c[0];pv=cd-a*(cd@a);dv=-nz(pv) if f==1 and np.linalg.norm(pv)>.004 else bk   # the back of this finger
            if f==1:   # the thumb is turned on its side
                ax=nz(c[3]-c[2]);u=ac*1.;dv=nz(bk*.55+ac*.83);dv=nz(dv-ax*(dv@ax))
            dl=dv-D*(D@dv)[:,None];dl/=np.linalg.norm(dl,axis=1,keepdims=True)+1e-9;la=np.cross(D,dl);k=H[m];end=S[m].max()
            C['tip'][k]=(end-S[m])*1000;C['lat'][k]=(O[m]*la[m]).sum(1)*1000;C['dor'][k]=(O[m]*dl[m]).sum(1)/np.maximum(r[m],1e-4);
            # the nail is set square on the end of the finger
            cl=tab[f][4];cs=np.r_[0,np.cumsum(np.linalg.norm(np.diff(cl,axis=0),axis=1))];at=lambda x:np.array([np.interp(x,cs,cl[:,i]) for i in range(3)]);cn=at(end-.011);an_=nz(at(end-.006)-at(end-.024));dn=nz(dv-an_*(dv@an_));ln=np.cross(an_,dn);x_=p[m]-cn;w_=ss(26,20,C['tip'][k]);C['lat'][k]=C['lat'][k]*(1-w_)+w_*(x_@ln)*1000;C['tip'][k]=C['tip'][k]*(1-w_)+w_*((x_@an_).max()-x_@an_)*1000;C['dor'][k]=C['dor'][k]*(1-w_)+w_*(x_@dn)/np.maximum(np.hypot(x_@dn,x_@ln),1e-4)
            jd,jp=(L[0]+L[1],L[0]) if f>1 else (L[0]+L[1],-.09);C['dip'][k]=(S[m]-jd)*1000;C['pip'][k]=(S[m]-jp)*1000;C['fin'][k]=ss(.004,.016,S[m])
            C['nw'][k]={1:7.9,2:6.5,3:6.9,4:6.5,5:5.5}[f];info[(f,sd)]=(end,L,np.median(r[m]))
            # thickness: fuller at the joints and the pad, slimmer between
            s=S[m]*1000;d_=C['dor'][k];g=lambda x,c0,w_:np.exp(-((x-c0)/w_)**2);mid1,mid2=(L[0]*.52*1000,(L[0]+L[1]*.5)*1000);h=-.75*g(s,mid1,9)-.70*g(s,mid2,6.5)+.55*g(s,jp*1000,5)*(.4+.6*abs(d_))+.35*g(s,jd*1000,4);C['rel'][k]+=h*ss(4,14,s)/1000
        # the back of the hand: knuckles, tendons, veins; the heel of the palm
        q=p-w;fr=q@fw;b_=(q@bk);un=ss(-.004,.006,b_);Lh=np.linalg.norm(np.mean(base,0)-w);h=np.zeros(len(H))
        for f,bs in zip((2,3,4,5),base):
            h+=.0011*np.exp(-(np.linalg.norm(p-bs-bk*.010,axis=1)/.0085)**2);t,r=seg(p,w+(bs-w)*.18+bk*.008,bs+bk*.010);x=p-(w+(bs-w)*np.clip(t/Lh,0,1)[:,None]);x=x-bk*(x@bk)[:,None];x=x-nz(bs-w)*(x@nz(bs-w))[:,None];h+=.00085*np.exp(-(np.linalg.norm(x,axis=1)/.0023)**2)*ss(.12,.45,fr/Lh)*ss(1.06,.90,fr/Lh)
        for a in range(3):   # hollows between the tendons
            mb=(base[a]+base[a+1])/2;x=p-w;t=np.clip(x@nz(mb-w),0,Lh);x=x-nz(mb-w)*t[:,None];x=x-bk*(x@bk)[:,None];h-=.0007*np.exp(-(np.linalg.norm(x,axis=1)/.0042)**2)*ss(.35,.65,fr/Lh)*ss(1.02,.88,fr/Lh)
        side=q@ac
        for pts in([(.10,.012),(.35,.004),(.55,.010),(.82,.0085)],[(.35,.004),(.58,-.008),(.85,-.011)],[(.05,-.014),(.30,-.016),(.58,-.008)],[(.55,.010),(.74,.020),(.95,.028)]):
            c=[np.array([a*Lh,b]) for a,b in pts];Q=np.c_[fr,side+.0015*np.sin(fr*260)];r=np.min([np.linalg.norm(Q-(A+np.clip(((Q-A)@(B-A))/((B-A)@(B-A)),0,1)[:,None]*(B-A)),axis=1) for A,B in zip(c[:-1],c[1:])],0);h+=.00075*np.exp(-(r/.0017)**2)
        C['rel'][H]+=h*un*(1-C['fin'][H])
    return C,info
