import numpy as np
"""A hand that holds what it holds: the bar in the palm at the base of the fingers, each finger laid round it
by its own lengths, the thumb the other way over them; the arm follows by its two bones."""
def nz(v):return v/(np.linalg.norm(v)+1e-12)
def rot(a,b):
    a,b=nz(a),nz(b);v=np.cross(a,b);c=a@b
    if c>.999999:return np.eye(3)
    if c<-.9999:
        q=nz(np.cross(a,[1,0,0]) if abs(a[0])<.9 else np.cross(a,[0,1,0]));return 2*np.outer(q,q)-np.eye(3)
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def fix(flat,solids,J,KEEP):
    M=np.array(flat,float).reshape(-1,4,4).transpose(0,2,1).copy();I=KEEP.index;P=lambda k,e=0:(M[I(k)]@np.r_[J[k][e],1])[:3]
    def turn(ks,R,about,to):
        for k in ks:
            i=I(k);M[i,:3,:3]=R@M[i,:3,:3];M[i,:3,3]=to+R@(M[i,:3,3]-about)
    held={}
    for s in('.L','.R'):
        hand=[k for k in KEEP if k.endswith(s) and k.startswith(('wrist','metac','finger'))];kn=np.mean([P('finger%d-1'%f+s) for f in(2,3,4,5)],0);best=None
        for q in solids:
            if q['k'] not in(1,4) or q.get('bg'):continue
            r=q.get('r') or q.get('ra')
            if not r or r>.024:continue
            a,b=np.array(q['a'],float),np.array(q['b'],float);t=np.clip((kn-a)@(b-a)/((b-a)@(b-a)),0,1);c=a+t*(b-a);e=np.linalg.norm(kn-c)
            if e<.075 and np.linalg.norm(b-a)>.08 and (best is None or e<best[0]-.002):best=(e,c,nz(b-a),r)
        if not best:continue
        _,c,ax,r=best;wr=P('wrist'+s);al=nz(kn-wr);al=nz(al-ax*(al@ax));w=c-kn;w=w-ax*(w@ax);n=w-al*(w@al)
        side=np.cross(ax,al);n=nz(n) if np.linalg.norm(n)>.004 else side
        d=w-(al*-.002+n*(r+.0155));sh,el=P('upperarm01'+s),P('lowerarm01'+s);nw=wr+d;L1,L2=np.linalg.norm(el-sh),np.linalg.norm(wr-el);D=np.linalg.norm(nw-sh);D2=min(D,(L1+L2)*.9995);u=nz(nw-sh);d=d-u*(D-D2);nw=sh+u*D2
        x_=(L1*L1-L2*L2+D2*D2)/(2*D2);h=np.sqrt(max(L1*L1-x_*x_,0));po=(el-sh)-u*((el-sh)@u);ne=sh+u*x_+(nz(po)*h if np.linalg.norm(po)>1e-4 else 0)
        turn(['upperarm01'+s,'upperarm02'+s],rot(el-sh,ne-sh),sh,sh);turn(['lowerarm01'+s,'lowerarm02'+s],rot(wr-el,nw-ne),el,ne)
        for k in hand:M[I(k),:3,3]+=d
        cen=c
        def at(p):
            v=p-cen;return v-ax*(v@ax),v@ax
        kn=np.mean([P('finger%d-1'%f+s) for f in(2,3,4,5)],0);e1=nz(at(kn)[0]);e2=nz(al-e1*(al@e1)-ax*(al@ax))
        def pt(th,R,z):return cen+ax*z+R*(np.cos(th)*e1+np.sin(th)*e2)
        for f,th_ in((2,.0095),(3,.0095),(4,.009),(5,.0085)):
            ks=['finger%d-%d'%(f,j)+s for j in(1,2,3)];q=P(ks[0]);v,z=at(q);th=np.arctan2(v@e2,v@e1);R=np.linalg.norm(v)
            for j in range(3):
                q0=P(ks[j]);q1=P(ks[j+1]) if j<2 else P(ks[2],1);L=np.linalg.norm(q1-q0);R2=r+th_-(.0015 if j==2 else 0);co=(R*R+R2*R2-L*L)/(2*R*R2);dt=np.arccos(np.clip(co,-1,1));dt=min(dt,2.0)
                goal=pt(th+dt,R2,z);rt=rot(q1-q0,goal-q0);turn(ks[j:],rt,q0,q0);th+=dt;R=R2
        zs=at(P('finger2-1'+s))[1];z3=at(P('finger3-1'+s))[1];ks=['finger1-%d'%j+s for j in(1,2,3)]
        for j,(th,R2,m) in enumerate(((-.95,r+.0165,-.15),(-1.95,r+.0175,.20),(-2.75,r+.0185,.55))):
            q0=P(ks[j]);q1=P(ks[j+1]) if j<2 else P(ks[2],1);goal=pt(th,R2,zs+(z3-zs)*m);turn(ks[j:],rot(q1-q0,goal-q0),q0,q0)
        held[s]=(c,r)
    return M.transpose(0,2,1).reshape(-1,16)
