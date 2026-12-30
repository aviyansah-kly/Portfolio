"""Prepare MakeHuman's hm08 mesh from original CC0 data. Coordinates in decimetres, Y up."""
from pathlib import Path
import numpy as np, json,sys,os
from scipy.sparse import coo_matrix
from scipy.spatial.transform import Rotation as R
source=Path(os.getenv("MH_DATA",".work/mh"))
def body():
    v=[]; f=[]; group=''
    for l in (source/'base.obj').read_text().splitlines():
        if l.startswith('v '): v.append(list(map(float,l.split()[1:])))
        if l.startswith('g '): group=l.split()[1]
        if l.startswith('f ') and group=='body': f.append([int(a.split('/')[0])-1 for a in l.split()[1:]])
    v=np.array(v); f=np.array(f)
    def shape(name,s):
        t=np.loadtxt(source/(name+'.target'));v[t[:,0].astype(int)]+=s*t[:,1:]
    for region,w in zip(['caucasian','asian','african'],[.4,.35,.25]):shape(region+'-male-young',w)
    shape('universal-male-young-maxmuscle-averageweight',.95)
    shape('universal-male-young-maxmuscle-minweight',.2)
    shape('male-young-maxmuscle-averageweight-idealproportions',.7)
    shape('torso-muscle-pectoral-incr',.55);shape('torso-muscle-dorsi-incr',.43)
    shape('torso-vshape-incr',.32);shape('stomach-tone-incr',.95)
    for s in ['l-','r-']:
        for p,a in zip(['upperarm-shoulder','upperarm','lowerarm','upperleg','lowerleg'],[.42,.52,.38,.5,.4]):shape(s+p+'-muscle-incr',a)
    rig=json.loads((source/'default.mhskel').read_text())
    weights=json.loads((source/'default_weights.mhw').read_text())['weights']
    joints={k.split('____')[0]:v[ids].mean(axis=0) for k,ids in rig['joints'].items() if k.endswith('____head') and len(ids)}
    n=f.max()+1
    bones=['hips','back','chest','neck','head']+[a+'.'+s for s in ['L','R'] for a in ['arm','forearm','hand','thigh','shin','foot']]
    wts=np.zeros((n,len(bones)))
    for bone,rows in weights.items():
        name,_,side=bone.partition('.')
        part='head'
        for starts,region in [('root pelvis spine05','hips'),('spine03 spine04','back'),('breast spine01 spine02 shoulder clavicle','chest'),('neck','neck'),('upperarm','arm.'+side),('lowerarm','forearm.'+side),('metacarpal finger wrist','hand.'+side),('upperleg','thigh.'+side),('lowerleg','shin.'+side),('toe foot','foot.'+side)]:
            if name.startswith(tuple(starts.split())):part=region
        for idx,w in rows:
            if idx<n:wts[idx,bones.index(part)]+=w
    wts/=np.maximum(1e-6,wts.sum(axis=1,keepdims=True))
    return v[:n],f,wts,bones,joints
def spin(v,pivot,angles):
    return R.from_euler("xyz",angles,degrees=True).apply(v-pivot)+pivot
def stand(v,w,b,j):
    posed=v.copy()
    for side,sign in [('L',1),('R',-1)]:
        joint=j['upperarm01.'+side]
        elbow=j['lowerarm01.'+side]
        hip=j['upperleg01.'+side]
        ang=[0,0,-sign*20.3]
        elbow2=spin(elbow,joint,ang)
        for group,rotated in [
            (['arm'],spin(v,joint,ang)),
            (['forearm','hand'],spin(v,elbow,[40,0,-sign*11.5])+elbow2-elbow),
            (['thigh','shin','foot'],spin(v,hip,[0,0,-sign*4.6]))]:
            amt=w[:,[b.index(i+'.'+side) for i in group]].sum(axis=1)
            posed+=amt[:,None]*(rotated-v)
    return posed
def subdiv(v,f):
    n=len(v);m=len(f)
    e,ei=np.unique(np.sort(np.stack([f,np.roll(f,-1,axis=1)],axis=2).reshape(-1,2),axis=1),axis=0,return_inverse=True)
    def average(a,n,x):
        return coo_matrix((np.ones(len(a)),(a,np.arange(len(a)))),shape=(n,len(a))).tocsr()@x/np.maximum(1,np.bincount(a,minlength=n))[:,None]
    face=v[f].mean(axis=1)
    half=v[e].mean(axis=1)
    edge=(average(ei,len(e),face.repeat(4,axis=0))+half)*.5
    counts=np.bincount(f.ravel(),minlength=n)[:,None]
    vert=v+(average(f.ravel(),n,face.repeat(4,axis=0))+2*average(e.ravel(),n,half.repeat(2,axis=0))-3*v)/np.maximum(1,counts)
    vert[counts[:,0]<3]=v[counts[:,0]<3]
    a=ei.reshape(-1,4)+n+m
    return np.vstack([vert,face,edge]),np.stack((f,a,np.repeat(np.arange(m)+n,4).reshape(-1,4),np.roll(a,1,axis=1)),axis=2).reshape(-1,4)
def normals(v,f):
    v0,v1,v2=v[f].transpose(1,0,2)
    face=np.cross(v1-v0,v2-v0)
    nv=np.array([np.bincount(f.ravel(),np.repeat(a,3),minlength=len(v)) for a in face.T]).T
    return nv/np.maximum(1e-9,np.linalg.norm(nv,axis=1,keepdims=True))
def triang(f):return f[:,[0,1,2,2,3,0]].reshape(-1,3)
