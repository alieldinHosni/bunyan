import json,pickle,sys,re,numpy as np
"""Poses set from photographs of each movement: hips, trunk and head placed, legs and arms by their two bones."""
d=pickle.load(open('body.pkl','rb'));K=d['KEEP'];J={k:(np.array(v[0]),np.array(v[1])) for k,v in d['J'].items()};I=K.index
js=open('m/js/data/mannequin/body.js').read();PAR=[b['parent'] for b in json.loads(js[js.index('{'):js.rindex(';\nexport')])['bones']]
A=np.array;nz=lambda v:v/(np.linalg.norm(v)+1e-12)
def Rz(a):a=np.radians(a);c,s=np.cos(a),np.sin(a);return A([[c,-s,0],[s,c,0],[0,0,1.]])
def ax_(v,a):
    v=nz(A(v,float));a=np.radians(a);k=A([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+np.sin(a)*k+(1-np.cos(a))*k@k
def fr(a,b):a=nz(a);b=nz(b-a*(a@b));return np.stack([a,b,np.cross(a,b)],1)
def lerp(a,b,t):return A(a,float)*(1-t)+A(b,float)*t
def build(p):
    """p: hip(x,y) lean curl look legs{foot x,z,yaw,knee} arms: grip point(L), axis(index side), pole, ext, clav(up,back)"""
    M=np.tile(np.eye(4),(len(K),1,1));L=[np.eye(3)]*len(K);done={}
    def setR(k,R,at):M[I(k),:3,:3]=R;M[I(k),:3,3]=at-R@J[k][0]
    P=lambda k,q:(M[I(k)]@np.r_[q,1])[:3]
    mid=A([0,1.005,0]);R0=Rz(-p['lean']);M[I('root'),:3,:3]=R0;M[I('root'),:3,3]=A([*p['hip'],0])-R0@mid
    def kids(k,R=None):
        q=PAR[I(k)];setR(k,(R if R is not None else M[q,:3,:3]),(M[q]@np.r_[J[k][0],1])[:3])
    share={'spine05':.0,'spine04':.2,'spine03':.25,'spine02':.3,'spine01':.25};acc=0;ang=p['lean']
    for k in('spine05','spine04','spine03','spine02','spine01'):acc+=share[k];kids(k,Rz(-(p['lean']+p.get('curl',0)*acc)))
    top=p['lean']+p.get('curl',0);lk=p.get('look',0)
    for k,f in(('neck01',.25),('neck02',.5),('neck03',.75),('head',1)):kids(k,Rz(-(top+(lk-top)*f)))
    T=M[I('spine01'),:3,:3]
    for s,sz in(('.L',1),('.R',-1)):
        mir=A([1,1,sz]);up,bk=p.get('clav',(0,0))
        C=T@ax_((1,0,0),-up*sz)@ax_((0,1,0),bk*-sz) if 1 else T
        kids('clavicle'+s,C);_u=A(p.get('arm'+s,p['arm'])['at'],float)*mir-P('clavicle'+s,J['upperarm01'+s][0]);_e=np.degrees(np.arccos(np.clip(nz(_u)@(T@A([0,-1,0])),-1,1)));sr=np.clip((_e-30)/5.5,0,24)
        kids('shoulder01'+s,T@ax_((1,0,0),-sr*sz)@T.T@C)
        sh=P('shoulder01'+s,J['upperarm01'+s][0]);a=p.get('arm'+s,p['arm']);g=A(a['at'],float)*mir;bar=nz(A(a['ax'],float)*mir);pole=nz(A(a['pole'],float)*mir)
        ua,la,wr=J['upperarm01'+s][0],J['lowerarm01'+s][0],J['wrist'+s][0];L1,L2=np.linalg.norm(la-ua),np.linalg.norm(wr-la)
        kn=np.mean([J['finger%d-1'%f+s][0] for f in(2,3,4,5)],0);ha=nz(kn-wr);hb=J['finger2-1'+s][0]-J['finger5-1'+s][0];hb=nz(hb-ha*(hb@ha))
        tip=np.mean([J['finger%d-3'%f+s][1] for f in(2,3,4,5)],0)-kn;pn=nz(np.cross(ha,hb));pn*=np.sign(pn@tip);sgn=np.sign(np.cross(ha,hb)@pn);hl=np.linalg.norm(kn-wr);r=a.get('r',.014)
        f_=nz(g-sh)
        for _ in range(30):
            h=nz(f_-bar*(f_@bar));n=np.cross(h,bar)*sgn;e=np.radians(a.get('ext',8));h2=h*np.cos(e)-n*np.sin(e);n2=np.cross(h2,bar)*sgn
            w=g-n2*(r+.0155)-h2*(hl-.002)
            if 'hd' in a:   # an open hand, laid where it is told
                h2=nz(A(a['hd'][0],float)*mir);n2=nz(A(a['hd'][1],float)*mir);n2=nz(n2-h2*(n2@h2));bar=np.cross(n2,h2)*sgn;w=g
            D=w-sh;dd=np.linalg.norm(D);D2=min(dd,(L1+L2)*.997);u=nz(D);w=sh+u*D2
            x=(L1*L1-L2*L2+D2*D2)/(2*D2);hh=np.sqrt(max(L1*L1-x*x,0));po=nz(pole-u*(pole@u));el=sh+u*x+po*hh;f_=nz(f_*.5+nz(w-el)*.5)
        if dd-D2>.004:print('   reach short',s,round(dd-D2,3))
        U=nz(el-sh);F=nz(w-el);H=nz(np.cross(po,u));rH=nz(np.cross(la-ua,wr-la))
        Ru=fr(U,H)@fr(la-ua,rH).T;Rl=fr(F,H)@fr(wr-la,rH).T;Rh=fr(h2,bar)@fr(ha,hb).T
        q=Ru@C.T;sw_=nz(C@(la-ua));v=np.cross(sw_,U);c_=sw_@U;k=A([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);sw=(np.eye(3)+k+k@k/(1+c_))@C
        tw=lambda Ra,Rb,ax,f:ax_(ax,f*np.degrees((lambda Q:np.arctan2(A([Q[2,1]-Q[1,2],Q[0,2]-Q[2,0],Q[1,0]-Q[0,1]])@ax,(np.trace(Q)-1)))(Rb@Ra.T)))@Ra
        setR('upperarm01'+s,tw(sw,Ru,U,.5),sh);setR('upperarm02'+s,Ru,P('upperarm01'+s,J['upperarm02'+s][0]))
        setR('lowerarm01'+s,tw(Rl,Rh,F,.12),el);setR('lowerarm02'+s,tw(Rl,Rh,F,.6),P('lowerarm01'+s,J['lowerarm02'+s][0]));setR('wrist'+s,Rh,w)
        for k_ in K:
            if k_.endswith(s) and k_.startswith(('metac','finger')):kids(k_)
        if 'hd' in a and a.get('flat',1):
            from grip import rot
            for f in(2,3,4,5):
                b_=J['finger%d-1'%f+s][0];q_=Rh@(b_-wr);q_=q_-n2*(q_@n2);q_=nz(nz(q_)*(.35 if a.get('fl') else .16)+h2*(.65 if a.get('fl') else .84));q_=nz(q_*A([1,.0,1])) if a.get('fl') else q_;prev=w+Rh@(b_-wr)
                for j_ in(1,2,3):
                    k_='finger%d-%d'%(f,j_)+s;v_=J[k_][1]-J[k_][0];R_=rot(Rh@v_,q_+n2*((.13 if j_<3 else .10) if a.get('fl') else a.get('crl',1)*((.0,.10,.30,.46)[j_]+.05*(f-2))))@Rh;setR(k_,R_,prev);prev=prev+R_@v_
            if a.get('fl') or a.get('th'):   # the thumb lies on the floor beside the hand
                b_=J['finger1-1'+s][0];q_=Rh@(b_-wr);q_=q_-n2*(q_@n2);q_=nz(nz(nz(q_)-h2*(nz(q_)@h2))*(.75 if a.get('fl') else .30)+h2*(.65 if a.get('fl') else .95));q_=nz(q_*A([1,.0,1])) if a.get('fl') else q_;prev=w+Rh@(b_-wr)
                for j_ in(1,2,3):
                    k_='finger1-%d'%j_+s;v_=J[k_][1]-J[k_][0];R_=rot(Rh@v_,q_+n2*((.42,.36,.22) if a.get('fl') else (.22,.14,.08))[j_-1])@Rh;setR(k_,R_,prev);prev=prev+R_@v_
        done['g'+s]=g;done['ax'+s]=bar;done['el'+s]=el;done['sh'+s]=sh;done['w'+s]=w
        kids('pelvis'+s);hp=P('pelvis'+s,J['upperleg01'+s][0]);l=p.get('leg'+s,p['leg']);an=A([l['foot'][0],l.get('y',.076),l['foot'][1]*sz]);yaw=l.get('yaw',12);out=l.get('knee',yaw)
        ha_,ka,aa=J['upperleg01'+s][0],J['lowerleg01'+s][0],J['foot'+s][0];L1,L2=np.linalg.norm(ka-ha_),np.linalg.norm(aa-ka);D=an-hp;dd=np.linalg.norm(D);D2=min(dd,(L1+L2)*.999);u=nz(D)
        if dd-D2>.004:print('   leg short',round(dd-D2,3))
        o=np.radians(out);po=A([np.cos(o),l.get('up',0),np.sin(o)*sz]);po=nz(po-u*(po@u));x=(L1*L1-L2*L2+D2*D2)/(2*D2);ke=hp+u*x+po*np.sqrt(max(L1*L1-x*x,0));an=hp+u*D2;H=nz(np.cross(po,u));rf=nz(np.cross(A([1,0,.12*sz]),aa-ha_))
        Rt=fr(ke-hp,H)@fr(ka-ha_,rf).T;Rs=fr(an-ke,H)@fr(aa-ka,rf).T
        setR('upperleg01'+s,Rt,hp)
        for k_ in('upperleg02',):kids(k_+s,Rt)
        setR('lowerleg01'+s,Rs,ke);kids('lowerleg02'+s,Rs);ty=np.degrees(np.arctan2(J['foot'+s][1][2]*sz-aa[2]*sz,J['foot'+s][1][0]-aa[0]));setR('foot'+s,ax_((0,1,0),-(yaw-ty*0)*sz)@Rz(-l.get('pitch',0)),an)
        for k_ in K:
            if k_.endswith(s) and k_.startswith('toe'):kids(k_)
        done['kn'+s]=ke
    return M,done
def bar(x,y,r,half=1.05,at=.64):
    q=[dict(k=1,m=4,tag='barbell',a=[x,y,-half],b=[x,y,half],ra=.014,rb=.014)]
    for s in(1,-1):q+=[dict(k=4,m=2,tag='barbell',a=[x,y,s*at],b=[x,y,s*(at+.055)],rr=.008,r=r),dict(k=4,m=2,tag='barbell',a=[x,y,s*(at+.055)],b=[x,y,s*(at+.10)],rr=.008,r=r*.8),dict(k=4,m=4,tag='barbell',a=[x,y,s*(at-.03)],b=[x,y,s*(at-.005)],rr=.004,r=.043)]
    return q
def bells(D,r=.075):
    q=[]
    for s in('.L','.R'):
        c,a=D['g'+s],D['ax'+s];q.append(dict(k=1,m=4,tag='dumbbell',a=(c-a*.07).tolist(),b=(c+a*.07).tolist(),ra=.016,rb=.016))
        for t in(1,-1):q.append(dict(k=4,m=2,tag='dumbbell',a=(c+a*.066*t).tolist(),b=(c+a*.135*t).tolist(),rr=.012,r=r))
    return q
def box(m,tag,c,hs,ex=(1,0,0),ey=(0,1,0),ez=(0,0,1),rr=.009):return dict(k=3,m=m,tag=tag,c0=list(c),hs=list(hs),ex=list(ex),ey=list(ey),ez=list(ez),rr=rr)
STAND=dict(hip=(-.01,1.0),lean=0,curl=0,look=0,leg=dict(foot=(0,.13),yaw=12))
LA=(np.linalg.norm(J['lowerarm01.L'][0]-J['upperarm01.L'][0]),np.linalg.norm(J['wrist.L'][0]-J['lowerarm01.L'][0])+.122)
LG=(np.linalg.norm(J['lowerleg01.L'][0]-J['upperleg01.L'][0]),np.linalg.norm(J['foot.L'][0]-J['lowerleg01.L'][0]))
def span(L,b):b=np.radians(b);return np.sqrt(L[0]**2+L[1]**2+2*L[0]*L[1]*np.cos(b))
def reach(p,bend,dr=None,fix=None):
    """the grip where the arm truly is when the elbow bends this much: along dr, or on the line x,z above/below (fix)"""
    p=dict(p,arm=dict(p['arm']));R=span(LA,bend)
    for _ in range(5):
        sh=build(p)[1]['sh.L']
        if dr is not None:p['arm']['at']=sh+nz(A(dr,float))*R
        else:
            x,z,sg=fix;p['arm']['at']=A([x,sh[1]+sg*np.sqrt(max(R*R-(x-sh[0])**2-(z-sh[2])**2,1e-6)),z])
    return p
def hipat(knee,hx,foot):   # hip height from the bend of the knee, so the knee turns evenly
    return .076+np.sqrt(max(span(LG,knee)**2-(hx-foot[0])**2-(foot[1]-.114)**2,.01))
def lat(t):
    e=np.radians(7+82*t);f=np.radians(25);dr=A([np.sin(e)*np.sin(f)+.06*(1-t),-np.cos(e),np.sin(e)*np.cos(f)+.05*(1-t)]);dr=nz(dr);h=A([1,0,-.42*t])
    p=reach(dict(STAND,arm=dict(at=(0,1,.5),ax=nz(h-dr*(h@dr)),pole=lerp((-1,0,.35),(-.8,-.35,-.2),t),r=.016,ext=2),clav=(2*t,0)),14+4*t,dr);M,D=build(p);return M,bells(D)
def pull(t):
    bd=12+105*t;p=dict(hip=(-.07,.583),lean=-9-12*t,curl=2-6*t,look=-6-3*t,clav=(12-14*t,10*t),leg=dict(foot=(.37,.17),yaw=8,knee=8),arm=dict(at=(0,1.6,.43),ax=(0,0,-1),pole=lerp((.35,-.7,.6),(-.05,-1,.35),t),r=.017,ext=5))
    p=reach(p,bd,None,(.055-.035*t,.43,1))
    x,y=p['arm']['at'][0],p['arm']['at'][1]
    M,D=build(p);q=[s for s in BASE['Wide-Grip_Lat_Pulldown'] if s['tag'] not in('grip','tube','disc') and not(s['tag']=='beam' and s['c0'][1]>2)]
    q=[s for s in q if s['tag']!='beam'];q+=[dict(k=1,m=4,tag='tube',a=[x+.01,2.6,0],b=[x,y+.03,0],ra=.005,rb=.005),dict(k=1,m=3,tag='pad',a=[.33,.70,-.24],b=[.33,.70,.24],ra=.05,rb=.05),box(2,'beam',(.52,.70,0),(.18,.026,.026)),dict(k=1,m=4,tag='tube',a=[x,y,-.56],b=[x,y,.56],ra=.013,rb=.013)]
    for s in(1,-1):q.append(dict(k=1,m=3,tag='grip',a=[x,y,s*.33],b=[x-.0,y-.0,s*.52],ra=.017,rb=.017))
    return M,q
def bench(t):
    x=-.30+.11*t+.03*np.sin(np.pi*t);p=dict(hip=(.17,.548),lean=-84,curl=-14,look=-88,clav=(0,16),leg=dict(foot=(.55,.29),yaw=20,knee=26,up=1),arm=dict(at=(x,1,.41),ax=(0,0,-1),pole=lerp((.5,-.5,1),(.42,-1,.75),t),ext=4))
    p=reach(p,8+111*t,None,(x,.41,1));y=p['arm']['at'][1];M,_=build(p);bench.y=y
    return M,bar(x,y,.225,1.08,.70)+[s for s in BASE['Barbell_Bench_Press_-_Medium_Grip'] if s['tag']=='bench']
def curl(t):
    e=np.radians(8+124*t);sh=A([.02,1.475,.23]);el=sh+A([.0+.035*t,-.285,.015]);g=el+A([np.sin(e),-np.cos(e),.03])*.345
    M,_=build(dict(STAND,arm=dict(at=g,ax=(0,0,1),pole=(-1,-.35,.12),ext=2)));return M,bar(g[0],g[1],.15,.78,.50)
def press(t):
    p=dict(hip=(-.02,.612),lean=-9,curl=3,look=-3,clav=(4+16*t,0),leg=dict(foot=(.42,.20),yaw=10,knee=12),arm=dict(at=lerp((.07,1.275,.405),(-.02,1.80,.265),t)+A([0,0,.03*np.sin(np.pi*t)]),ax=nz(lerp((.25,0,-1),(.1,0,-1),t)),pole=lerp((.35,-1,.42),(.7,-.2,1),t),r=.016,ext=4))
    M,D=build(p);th=Rz(9);bx=lambda *a,**k:box(*a,**k);u=th@A([0,1,0]);v=th@A([1,0,0]);c=A([-.105,.60,0])+u*.36-v*.06
    q=[box(3,'adjBench',c,(.36,.034,.14),u,v,(0,0,1),.03),box(3,'adjBench',(.06,.49,0),(.20,.036,.16),rr=.03),box(2,'adjBench',(.06,.24,0),(.035,.22,.035)),box(2,'adjBench',(-.06,.022,0),(.26,.022,.045)),box(2,'adjBench',(-.29,.022,0),(.032,.022,.2)),box(2,'adjBench',(.18,.022,0),(.032,.022,.2))]
    a,b=A([-.05,.43,0]),c-v*.045+u*.12;w=nz(b-a);q.append(box(2,'adjBench',(a+b)/2-v*.02,(np.linalg.norm(b-a)/2,.022,.028),w,nz(np.cross((0,0,1),w))));return M,q+bells(D,.082)
def dead(t):
    s_=t;kn=60*(1-s_)**1.15+7;hx=-.355*np.sin(np.pi/2*(1-s_));foot=(0,.12);hy=hipat(kn,hx,foot);z=.27
    bx=.105+.02*np.sin(np.pi*s_)*0;lean=58*(1-s_)**1.05
    for _ in range(3 if t else 16):
        p=dict(hip=(hx,hy),lean=lean,curl=9*(1-s_),look=22*(1-s_),clav=(-4,0),leg=dict(foot=foot,yaw=14,knee=18),arm=dict(at=(bx,.5,z),ax=(0,0,-1),pole=(-1,0,.5),ext=0));p=reach(p,3.5,None,(bx,z,-1))
        if t==0:lean=np.clip(lean+(p['arm']['at'][1]-.225)*-0+ (p['arm']['at'][1]-.225)*90,30,75);dead.l=lean
        else:lean=dead.l*(1-s_)**1.05
    p.update(lean=lean);p=reach(p,3.5,None,(bx,z,-1));by=p['arm']['at'][1];M,_=build(p);return M,bar(bx,by,.225,.95,.56)
def squat(t):
    foot=(0,.165);bx=.06;hx=-.20*np.sin(np.pi/2*t);hy=hipat(8+99*t,hx,foot);lean=getattr(squat,'l',6) if t else 4
    mk=lambda at:dict(hip=(hx,hy),lean=lean*.86,curl=lean*.14,look=lean*.35,clav=(3,14),leg=dict(foot=foot,yaw=20,knee=22),arm=dict(at=at,ax=(0,0,-1),pole=(-.5,-1,.25),ext=16))
    for _ in range(25):   # the trunk leans exactly as far as keeps the bar over mid-foot
        M,D=build(mk((-.1,1.4,.42)));c7=(M[I('spine01')]@np.r_[J['spine01'][1]+A([-.095,-.062,0]),1])[:3];lean=float(np.clip(lean+(bx-c7[0])*70,0,55))
    squat.l=lean;M,D=build(mk((c7[0],c7[1],.42)));return M,bar(c7[0],c7[1],.225,1.08,.70)
def bwsq(t):
    foot=(0,.165);hx=-.27;hy=hipat(113,hx,foot);p=dict(hip=(hx,hy),lean=35,curl=5,look=6,clav=(6,-10),leg=dict(foot=foot,yaw=20,knee=23),arm=dict(at=(.665,.885,.225),crl=.42,th=1,hd=((1,-.02,-.06),(-.02,-1,.05)),pole=(-.1,-1,.6),ax=(0,0,-1)))
    return build(p)[0],[]
def incl(t):
    th=52;u=A([-np.sin(np.radians(th)),np.cos(np.radians(th)),0]);v=A([u[1],-u[0],0]);h=A([0,.565,0]);sh=h+u*.485+v*.03
    g=sh+v*.20+u*(-.05)+A([0,.035,0]);p=dict(hip=(h[0],h[1]),lean=-th,curl=4,look=-th+11,clav=(0,10),leg=dict(foot=(.40,.235),yaw=16,knee=18),arm=dict(at=(g[0],g[1],.412),ax=(.16,0,-1),pole=(u[0]*-.75,-1,.42),r=.016,ext=4))
    M,D=build(p);c=h+u*.47-v*.145;q=[box(3,'adjBench',c,(.54,.040,.150),u,v,(0,0,1),.03),box(3,'adjBench',(.115,.445,0),(.185,.040,.165),nz(A([1,.10,0])),nz(A([-.10,1,0])),(0,0,1),.03),box(2,'adjBench',(.10,.225,0),(.03,.205,.03)),box(2,'adjBench',(-.16,.024,0),(.44,.022,.04)),box(2,'adjBench',(-.59,.022,0),(.03,.022,.22)),box(2,'adjBench',(.27,.022,0),(.03,.022,.22))]
    q+=[box(2,'adjBench',(-.02,.415,0),(.055,.030,.045),rr=.006),dict(k=4,m=4,tag='pin',a=[-.02,.415,.045],b=[-.02,.415,.082],r=.013),box(2,'adjBench',(.285,.022,.205),(.036,.026,.018),rr=.008),box(2,'adjBench',(.285,.022,-.205),(.036,.026,.018),rr=.008)]
    a=A([-.42,.045,0]);b=c-v*.05+u*.02;w=nz(b-a);q.append(box(2,'adjBench',(a+b)/2,(np.linalg.norm(b-a)/2,.024,.026),w,nz(np.cross((0,0,1),w))));return M,q+bells(D,.078)
def pullup(t):
    by=1.92;hy=by-.66;p=dict(hip=(-.02,hy),lean=-13,curl=-6,look=-8,clav=(8,12),leg=dict(foot=(-.17,.070),y=hy-.835,yaw=4,knee=6,pitch=34,up=0),arm=dict(at=(.10,by,.40),ax=(0,0,-1),pole=(-.10,-1,.35),r=.016,ext=6))
    p['leg.R']=dict(foot=(-.23,-.005),y=hy-.815,yaw=2,knee=6,pitch=38)
    M,_=build(p);q=[dict(k=1,m=4,tag='bar',a=[.10,by,-.63],b=[.10,by,.63],ra=.016,rb=.016)]
    for s in(1,-1):q+=[dict(k=1,m=3,tag='grip',a=[.10,by,s*.315],b=[.10,by,s*.485],ra=.0185,rb=.0185),box(2,'rack',(.10,1.02,s*.655),(.034,1.02,.030)),box(2,'base',(.10,.022,s*.655),(.34,.022,.034)),box(2,'rack',(.10,by,s*.618),(.028,.034,.008),rr=.004)]
    return M,q
def pushup(t):
    L=.915;sh=A([.53,.405,0]);an=A([-.84,.166,0]);d_=nz(sh-an);h=an+d_*(L+.0)+A([0,.006,0]);le=np.degrees(np.arctan2(d_[0],d_[1]))
    p=dict(hip=(h[0],h[1]),lean=le+.5,curl=0,look=le-24,clav=(0,6),leg=dict(foot=(an[0],.10),y=an[1],yaw=0,knee=0,pitch=58,up=-1),arm=dict(at=(.40,.054,.345),hd=((1,-.30,.12),(-.30,-1,0)),fl=1,pole=(-.8,.55,.62),ax=(0,0,-1)))
    return build(p)[0],[]
SU=dict(pos=(-.074,1.685,.090),f=(-.18,.30,-.93),n=(.93,0,-.18),pole=(-.35,.40,.8),crl=1.5,low=(.004,-.045,0))
def situp(t):   # the palms cup the back of the skull, fingers towards each other, elbows wide
    h=A([0,.115,0]);le=-44;p=dict(hip=(h[0],h[1]),lean=le-14,curl=34,look=4,clav=(6,4),leg=dict(foot=(.58,.14),yaw=6,knee=6,up=1),arm=dict(at=(.2,.6,.15),hd=((-.45,.72,-.45),(-.1,0,-1)),pole=SU['pole'],crl=SU['crl'],th=1,ax=(0,0,-1),flat=1))
    M,D=build(p);H=M[I('head')];w=(H@np.r_[A([SU['pos'][0],SU['pos'][1],0]),1])[:3];R=H[:3,:3];p['arm'].update(at=w+A([0,0,SU['pos'][2]]),hd=(tuple(R@A(SU['f'])),tuple(R@A(SU['n']))));o=R@A(SU.get('low',(0,0,0)));p['arm.R']=dict(p['arm'],at=p['arm']['at']+A([o[0],o[1],0]));return build(p)[0],[]
def calf(t):
    st=.12;an=(0,.055);p=dict(hip=(.035,1.0+st+.085),lean=2,curl=0,look=0,leg=dict(foot=(-.03,.045),y=st+.150,yaw=3,knee=4,pitch=40),arm=dict(at=(.03,.96+st,.36),hd=((.10,-1,.03),(0,.03,-1)),pole=(-1,0,.4),ax=(1,0,0),flat=0))
    p['leg.R']=dict(foot=(-.40,-.050),y=st+.52,yaw=4,knee=8,pitch=100);p['arm.R']=dict(at=(.52,1.34,.004),ax=(0,1,0),pole=(-.3,-1,.7),r=.024,ext=2);p['arm']=dict(at=(.045,.985+st,.345),hd=((.16,-1,.04),(0,.04,-1)),pole=(-1,-.1,.35),ax=(1,0,0),crl=.9,th=1);return build(p)[0],[dict(k=1,m=2,tag='post',a=[.52,0,0],b=[.52,1.62,0],ra=.024,rb=.024),box(2,'post',(.60,.014,0),(.24,.014,.24),rr=.006),box(2,'post',(.52,.045,0),(.045,.030,.045),rr=.006),box(3,'step',(.284,st/2,0),(.18,st/2,.24),rr=.016),box(2,'step',(.284,.010,0),(.195,.010,.255),rr=.006)]
EX2={'Bodyweight_Squat':(bwsq,dict(quads=1),(55,10)),'Incline_Dumbbell_Press':(incl,dict(chest=1,frontdelt=.5,triceps=.5),(27,13)),'Pullups':(pullup,dict(lats=1,midback=.5),(157,2)),'Pushups':(pushup,dict(chest=1,frontdelt=.5,triceps=.5),(49,8)),'3_4_Sit-Up':(situp,dict(abs=1,obliques=.5),(58,24)),'Single-Leg_Calf_Raise':(calf,dict(calves=1,soleus=.5),(152,5))}
EX={'Barbell_Squat':(squat,dict(quads=1,glutes=1,adductors=.5,hams=.5,lowerback=.5),(38,8)),'Side_Lateral_Raise':(lat,dict(sidedelt=1,frontdelt=.95),(16,6)),'Wide-Grip_Lat_Pulldown':(pull,dict(lats=1,biceps=.5,reardelt=.5),(148,8)),'Barbell_Bench_Press_-_Medium_Grip':(bench,dict(chest=1,frontdelt=.5,triceps=.5),(38,20)),
 'Barbell_Curl':(curl,dict(biceps=1,forearms=.5),(28,6)),'Dumbbell_Shoulder_Press':(press,dict(frontdelt=1,sidedelt=.95,triceps=.5),(36,7)),'Barbell_Deadlift':(dead,dict(lowerback=1,glutes=1),(122,9))}
BASE={}
def hands(M):return[np.mean([(M[I('finger%d-2'%f+s)]@np.r_[J['finger%d-2'%f+s][0],1])[:3] for f in(2,3,4,5)],0) for s in('.L','.R')]
EXT={'Bodyweight_Squat':dict(hem=.30,logo=.100,at=21),'Incline_Dumbbell_Press':dict(key=(-.3,3.0,1.5),at=17,logo=.088,upper=1,gaze=-.12),'Pullups':dict(at=35,logo=.095),'Pushups':dict(ease=.8,fill=.93,toe=dict(L=58,R=58),at=24,logo=.095),'Single-Leg_Calf_Raise':dict(side='L',toe=dict(L=40,R=0),at=32,logo=.095),'3_4_Sit-Up':dict(hem=.53,at=19,logo=.085)}
def stills(o='js'):
    import os;os.makedirs(o,exist_ok=True)
    for n,(f,hl,cam) in EX2.items():
        M,q=f(1);c=[];w=lambda k,p:(M[I(k)]@np.r_[p,1])[:3]
        for k in K:
            if 'finger' in k:continue
            for e in(0,1):c.append([*w(k,J[k][e]).tolist(),.12 if k in('head','spine02','spine03','root') else .07])
        q=[{**{'bg':0},**{a:(np.asarray(b).tolist() if isinstance(b,(tuple,np.ndarray)) else b) for a,b in s.items()}} for s in q];json.dump(dict(EXT.get(n,{}),name=n,id=n,hl=hl,cam=dict(yaw=cam[0],pitch=cam[1]),tempo=[1,1,1,1],path=[],frames=[dict(M=np.round(M.transpose(0,2,1).reshape(-1),5).tolist(),s=q,b=c)]),open(o+'/%s.json'%n,'w'))
if __name__=='__main__':
    N=int(sys.argv[1]);O=sys.argv[2];only=sys.argv[3:]
    for n,(f,hl,cam) in EX.items():
        if only and not any(o in n for o in only):continue
        x=json.load(open('j/%s.json'%n));BASE[n]=[q for q in x['frames'][0]['s']];fs=[];pa=[]
        for i in range(N):
            M,q=f(i/(N-1));q=[{**{'bg':0},**{a:(np.asarray(b).tolist() if isinstance(b,(tuple,np.ndarray)) else b) for a,b in s.items()}} for s in q]
            c=[];w=lambda k,p:(M[I(k)]@np.r_[p,1])[:3]
            for k in K:
                if 'finger' in k:continue
                r_=.12 if k in('head','spine02','spine03','root') else .07
                for e in(0,1):c.append([*w(k,J[k][e]).tolist(),r_])
            pa.append([P0.tolist() for P0 in hands(M)]);fs.append(dict(M=np.round(M.transpose(0,2,1).reshape(-1),5).tolist(),s=q,b=c))
        x.update(path=pa,frames=fs,hl=hl,cam=dict(yaw=cam[0],pitch=cam[1]));json.dump(x,open(O+'/%s.json'%n,'w'));print(n)
def stand(name='Master',N=1):
    a=dict(at=(.045,.795,.335),ax=nz(A([1,0,.25])),pole=(-1,0,.35),r=.012,ext=0)
    M,D=build(dict(STAND,hip=(0,1.0),leg=dict(foot=(.0,.125),yaw=14),arm=a));x=json.load(open('j/Barbell_Curl.json'));c=[]
    for k in K:
        if 'finger' in k:continue
        for e in(0,1):c.append([*((M[I(k)]@np.r_[J[k][e],1])[:3]).tolist(),.12 if k in('head','root','spine02') else .07])
    x.update(id=name,name=name,frames=[dict(M=np.round(M.transpose(0,2,1).reshape(-1),5).tolist(),s=[],b=c)],path=[hands(M)[0].tolist()]*0,hl={},cam=dict(yaw=0,pitch=3));json.dump(x,open('jp/%s.json'%name,'w'))

def master():   # the neutral pose: weight on both feet, arms hanging, palms to the thighs
    arm=dict(at=(.012,.870,.300),hd=((.12,-1,.03),(-.10,.03,-1)),pole=(-1,-.1,.45),ax=(1,0,0),crl=.95,th=1)
    M,D=build(dict(STAND,hip=(-.006,1.008),lean=-1,curl=-3,look=2,leg=dict(foot=(.0,.115),yaw=10,knee=10),arm=arm));x=json.load(open('js/Master.json'));c=[]
    for k in K:
        if 'finger' in k:continue
        for e in(0,1):c.append([*((M[I(k)]@np.r_[J[k][e],1])[:3]).tolist(),.12 if k in('head','root','spine02') else .07])
    x.update(frames=[dict(M=np.round(M.transpose(0,2,1).reshape(-1),5).tolist(),s=[],b=c)],hl={},hem=.42,at=12,logo=.10,cam=dict(yaw=0,pitch=3));json.dump(x,open('js/Master.json','w'))
