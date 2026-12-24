import json,numpy as np,poser as P
"""Every joint, every frame of the lift: range, smoothness, planted feet, hands on the weight, both sides equal."""
K,J,I=P.K,P.J,P.I;ang=lambda a,b:np.degrees(np.arccos(np.clip(a@b/np.linalg.norm(a)/np.linalg.norm(b),-1,1)))
LIM=dict(elbow=(0,150),knee=(0,140),hip=(-15,125),shoulder=(0,180),wrist=(0,60),ankle=(-5,38),spine=(0,20))
import sys
for n in('Barbell_Squat','Barbell_Bench_Press_-_Medium_Grip','Wide-Grip_Lat_Pulldown','Side_Lateral_Raise','Barbell_Deadlift'):
    x=json.load(open('jm/%s.json'%n));R={k:[] for k in LIM};foot=[];hand=[];sym=[];pos=[];bar=[]
    from grip import fix
    for f in x['frames']:
        M=np.array(fix(f['M'],f['s'],J,K)).reshape(-1,4,4).transpose(0,2,1);p=lambda k,e=0:(M[I(k)]@np.r_[J[k][e],1])[:3]
        T=M[I('spine01'),:3,:3];Pv=M[I('root'),:3,:3];s,e,w=p('upperarm01.L'),p('lowerarm01.L'),p('wrist.L');h,k,a=p('upperleg01.L'),p('lowerleg01.L'),p('foot.L');kn=np.mean([p('finger%d-1.L'%i) for i in(2,3,4,5)],0)
        R['elbow'].append(ang(e-s,w-e));R['knee'].append(ang(k-h,a-k));u=Pv.T@(k-h);R['hip'].append(np.degrees(np.arctan2(u[0],-u[1])));R['shoulder'].append(ang(T@[0,-1,0],e-s));R['wrist'].append(ang(w-e,kn-w));q=k-a;R['ankle'].append(np.degrees(np.arctan2(np.hypot(q[0],q[2]),q[1])));R['spine'].append(ang(Pv@[0,1,0],T@[0,1,0]))
        foot.append(np.r_[p('foot.L'),p('foot.R')]);A_=[p(z+'.L')*[1,1,-1]-p(z+'.R') for z in('upperarm01','lowerarm01','wrist','lowerleg01','foot')];sym.append(max(np.linalg.norm(v) for v in A_));pos.append(np.r_[e,w,k,h])
        b=[z for z in f['s'] if z['k']==1 and z.get('tag') in('barbell','tube','dumbbell') and abs(z['a'][2]-z['b'][2])+abs(z['a'][0]-z['b'][0])>.1 and z['ra']<.03]
        d=[];palm=np.mean([p('finger%d-2.L'%i) for i in(2,3,4,5)],0)
        for z in b:
            a_,b_=np.array(z['a']),np.array(z['b']);t=np.clip((palm-a_)@(b_-a_)/((b_-a_)@(b_-a_)),0,1);d.append(np.linalg.norm(a_+t*(b_-a_)-palm))
        hand.append(min(d));bz=min(b,key=lambda z:0);bar.append([(bz['a'][0]+bz['b'][0])/2,(bz['a'][1]+bz['b'][1])/2])
    foot=np.array(foot);pos=np.array(pos);v=np.diff(pos,axis=0);ac=np.diff(v,axis=0);bad=[]
    print('\n'+n)
    for k,(lo,hi) in LIM.items():
        r=np.array(R[k]);st=abs(np.diff(r)).max();ok=r.min()>=lo-1 and r.max()<=hi;print('  %-9s %5.0f to %4.0f   largest step %.1f %s'%(k,r.min(),r.max(),st,'' if ok else '<< outside %s-%s'%(lo,hi)))
    print('  feet move %.1f mm | hand to weight %.0f-%.0f mm | left/right differ %.1f mm | roughest change %.1f mm | bar drifts %.0f mm'%(np.ptp(foot,0).max()*1000,min(hand)*1000,max(hand)*1000,max(sym)*1000,np.linalg.norm(ac.reshape(len(ac),-1,3),axis=2).max()*1000,np.ptp(np.array(bar)[:,0])*1000))
