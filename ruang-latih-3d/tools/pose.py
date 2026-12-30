"""Pose the CC0 base mesh using its vertex weights and local, hand-authored joint directions."""
from body import *
from sculpt import ramp
from scipy.spatial.transform import Rotation
p,f,w,b,j=body()
# Strengthen the compression fabric and keep the target muscle visible.
x,y,z=p.T;x=abs(x)
am=w[:,[i for i,k in enumerate(b) if k.startswith(('arm','forearm','hand'))]].sum(axis=1)
cloth=(1-am)*ramp(y,1.99,1.85)*ramp(y,-.5,-.39)
def u(a):return np.asarray(a)/np.linalg.norm(a)
def turn(a):return R.from_euler('x',a,degrees=True).as_matrix()
def basis(d,axis):
    e1=u(d);e2=u(np.cross(e1,axis));return np.array([e1,e2,np.cross(e1,e2)]).T
def align(a,t):
    c=np.cross(u(a),u(t));return R.from_rotvec(u(c)*np.arctan2(np.linalg.norm(c),np.dot(u(a),u(t)))).as_matrix() if np.linalg.norm(c)>1e-7 else np.eye(3)
def pose(name,step):
    end=step==1
    standing=name in ['front','lateral','triceps','squat']
    seated=name in ['machine','curl','row','legpress']
    prone=name in ['knee','plank','bird','kick']
    supine=name in ['press','crunch','bridge']
    angle=0
    if supine:angle=-90
    if name in ['bird','kick']:angle=76
    if name=='knee':angle=70 if end else 50
    if name=='plank':angle=85 if end else 81
    if name=='bridge' and end:angle=-110
    if name=='squat' and end:angle=31
    if name=='legpress':angle=-12
    out=np.zeros_like(p);point={}
    def bone(k,old,new,m):
        out[:]+=w[:,b.index(k),None]*((p-old)@m.T+new)
    base=np.array([0,1.05,.07])
    torso=turn(angle)
    hipAngle=angle if not seated else -48
    if name in ['bird','kick']:hipAngle=50
    if name=='squat' and end:hipAngle=-24
    bone('hips',base,base,turn(hipAngle))
    bone('back',base,base,torso)
    center=np.array([0,2.7,.1])
    shoulderRot=turn(angle+(30 if end and name=='crunch' else 0))
    chestPos=torso@(center-base)+base
    bone('chest',center,chestPos,shoulderRot)
    neck=j['neck01'];neckPos=shoulderRot@(neck-center)+chestPos
    nr=shoulderRot
    if name=='bridge' and end:nr=turn(-90)
    if name=='plank' and not end:nr=turn(70)
    if name=='squat' and end:nr=turn(17)
    bone('neck',neck,neckPos,nr);bone('head',neck,neckPos,nr)
    for side,s in [('L',1),('R',-1)]:
        def J(key):return j[key+'.'+side]
        def vec(a):return np.array([s*a[0],a[1],a[2]])
        hip=J('upperleg01');knee=J('lowerleg01');ankle=J('foot')
        newHip=turn(hipAngle)@(hip-base)+base
        def apply(name,orig,joint,dest,target):
            mat=align(joint-orig,target)
            bone(name+'.'+side,orig,dest,mat)
            return mat@(joint-orig)+dest,mat
        thigh=[.1,-1,.02];shin=[.07,-1,-.04];rot=0
        if seated or name=='press':thigh=[.105,0,1];shin=[0,-1,.08]
        if name=='legpress':
            thigh=[.08,.14,1] if end else [.09,1,.87]
            shin=[0,-.07,1] if end else [0,-.95,1];rot=-63
        if name in ['crunch','bridge']:
            thigh=[0,.808,1];shin=[0,-.82,1]
            if name=='bridge' and end:thigh=[0,.65,1];shin=[0,-1,.15]
        if name=='squat' and end:thigh=[.14,-.21,1];shin=[0,-1,-.32]
        if name=='triceps':thigh=[.06,-1,.14*s];shin=[.04,-1,.18*s]
        if name=='knee':thigh=[-.06,-1, -3.3 if end else -1.5];shin=[-.12,.15,-1];rot=115
        if name in ['bird','kick']:
            thigh=[0,-1,0];shin=[0,.055,-1];rot=106
            if end and s==1:
                thigh=[0,0,-1];shin=[0,.02,-1] if name=='bird' else [0,1,0];rot=112 if name=='bird' else 165
        if name=='plank':
            thigh=[0,-.079 if end else .117,-1];shin=thigh;rot=87 if end else 101
        nk,_=apply('thigh',hip,knee,newHip,vec(thigh))
        na,_=apply('shin',knee,ankle,nk,vec(shin))
        bone('foot.'+side,ankle,na,turn(rot))
        shoulder=J('upperarm01');elbow=J('lowerarm01');wrist=J('wrist')
        ns=shoulderRot@(shoulder-center)+chestPos
        upper=[.15,-1,.05];fore=[.04,-1,.15]
        if name=='lateral':
            if end:upper=[1,-.03,.05];fore=[1,-.04,.22]
        elif name=='front':
            upper=[-.1,-1,.2];fore=[-.15,-1,.4]
            if end:upper=[-.1,0,1];fore=[0,.05,1]
        elif name=='triceps':
            upper=[-.47,1,.04];fore=[-.31,1,.0] if end else [-.36,-.54,-1]
        elif name=='curl':
            upper=[.22,-1,.02];fore=[.04,.78,1] if end else [.2,-1,.16]
        elif name=='machine':
            upper=[.4,-.77,-.64] if not end else [.06,-.23,1];fore=[0,.36,1] if not end else [-.055,-.13,1]
        elif name=='row':
            upper=[.14,-.7,-.86] if end else [.08,-.12,1];fore=[0,.08,1] if end else [-.06,-.18,1]
        elif name=='legpress':upper=[.11,-1,-.04];fore=[0,-.53,1]
        elif name=='squat':
            if end:upper=[-.11,-.095,1];fore=[-.09,0,1]
        elif name=='press':
            upper=[.92,-.13,.55] if not end else [-.09,1,.12]
            fore=[0,1,0] if not end else [-.105,1,.13]
        elif name=='crunch':
            upper=[.91,.15,-.55];fore=[-1,-.02,-.32]
            upper=turn(30 if end else 0)@upper;fore=turn(30 if end else 0)@fore
        elif name=='bridge':
            upper=[.12,-.31,1] if not end else [.12,-.32,1];fore=[.08,0,1]
        elif name in ['kick','bird']:
            upper=[0,-1,-.03];fore=[0,-1,.03]
            if end and name=='bird' and s==-1:upper=[0,.03,1];fore=[0,0,1]
        elif name=='plank':
            upper=[.05,-1,0] if end else [.08,-.84,-.39];fore=[-.13,0,1]
        elif name=='knee':
            upper=[.58,-.28,-1] if end else [.08,-1,-.045];fore=[-.47,-1,.53] if end else [0,-1,.04]
        ne,ar=apply('arm',shoulder,elbow,ns,vec(upper))
        nw,fr=apply('forearm',elbow,wrist,ne,vec(fore))
        hand=vec(fore);thumb=vec([-1,0,0])
        grab=name in ['press','front','lateral','machine','row','triceps','curl','legpress']
        if name in ['bird','kick','knee','plank']:hand=vec([0,0,1])
        if name=='lateral':thumb=vec([0,0,1])
        if name=='bridge':thumb=vec([-1,0,0])
        if name=='crunch':thumb=vec([0,1,0])
        axis=J('finger2-1')-J('finger5-1')
        m=basis(hand,thumb)@basis(J('finger3-1')-wrist,axis).T
        if grab:
            handmesh=(p-wrist)@m.T
            depth=handmesh@u(hand)
            handmesh-=np.maximum(0,depth-.79)[:,None]*u(hand)*.91
            handmesh+=np.minimum(1,np.maximum(0,(depth-.67)*1.1))[:,None]*u(np.cross(thumb,hand))*s*.44
            out+=w[:,b.index('hand.'+side),None]*(handmesh+nw)
        else:bone('hand.'+side,wrist,nw,m)
        point[side]=np.stack([newHip,nk,na,ns,ne,nw,nw+u(hand)*.65])
    # Relax articulation seams while leaving fingers intact.
    t=triang(f);ii=t.reshape(-1);jj=np.roll(t,1,axis=1).reshape(-1)
    adj=coo_matrix((np.ones(len(ii)),(ii,jj)),shape=(len(p),len(p))).tocsr()
    div=np.maximum(1,np.bincount(ii,minlength=len(p))[:,None])
    strength=(.063+.76*(1-np.max(w,axis=1)))[:,None]
    for _ in range(3):out+=(adj@out/div-out)*strength
    sel=np.zeros(len(p))
    if name in ['knee','machine','press']:sel=ramp(y,4.15,4.43)*ramp(y,5.99,5.72)*ramp(x,1.995,1.736)*ramp(x,.014,.098)*ramp(z,.43,.77)
    if name in ['front','lateral']:sel=ramp(x,1.76,2.15)*ramp(y,4.8,5.12)
    if name in ['bird','row']:sel=ramp(z,.09,-.34)*ramp(y,1.86,2.52)*ramp(y,6.4,5.9)*(1-am)
    if name in ['triceps','curl']:sel=am*ramp(y,3.52,3.97)*ramp(y,5.12,4.78)
    if name in ['crunch','plank']:sel=ramp(z,.46,1.07)*ramp(y,1.91,2.083)*ramp(y,4.32,4.12)*(1-am)
    if name in ['bridge','kick']:sel=cloth*ramp(z,.035,-.55)*ramp(y,-.03,.34)
    if name in ['legpress','squat']:sel=ramp(y,-2.89,-2.16)*ramp(y,-.47,-.73)*ramp(z,.14,.52)
    colors=np.column_stack([.81-.56*cloth,sel,np.ones(len(x))])
    out2,ff=subdiv(np.column_stack((out,colors)),f)
    return out2,triang(ff),{k:v.tolist() for k,v in point.items()}
if __name__=='__main__':
    arr={}
    for name in sys.argv[1:]:
        for step in [0,1]:
            posed,faces,marks=pose(name,step)
            posed.astype('<f4').tofile('.work/'+name+str(step)+'.bin')
            arr[name+str(step)]=marks
        print(name,flush=True)
    faces.astype('<u4').tofile('.work/faces.bin')
    open('.work/joints.json','w').write(json.dumps(arr))
