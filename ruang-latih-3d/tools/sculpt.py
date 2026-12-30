from body import *
def smooth(t):
    s=np.clip(t,0,1);return s*s*(3-2*s)
def ramp(t,a,b):return smooth((t-a)/(b-a))
def sculpt(level=1):
    p,f,w,b,j=body()
    # Smooth the face into a neutral cast. Preserve the ear and profile.
    p[:,2]-=.10*np.exp(-((abs(p[:,0])-.92)/.22)**2-((p[:,1]-4.45)/.22)**2)*ramp(p[:,2],1,1.2)
    pos=stand(p,w,b,j)
    a=np.column_stack((pos,w[:,[i for i,k in enumerate(b) if k.startswith(('arm','forearm','hand'))]].sum(axis=1)))
    for k in range(level):a,f=subdiv(a,f)
    f=triang(f)
    v=a[:,:3].copy()
    x,y,z=v.T;x=abs(x);arm=a[:,3]
    def gauss(x,dx):return np.exp(-(x/dx)**2)
    # Stylised, expressionless head with reduced facial features
    # Smooth eyelids and lips of the cast and tip head down slightly.
    eye=gauss(x-.313,.19)*gauss(y-7.939,.105)*ramp(z,1.13,1.31)
    v[:,2]+=(1.477-.34*x*x-z)*eye
    v[:,2]-=.038*gauss(y-7.27,.195)*ramp(z,1.33,1.49)
    v[:]+=(spin(v,[0,6.88,.4],[4.6,0,0])-v)*ramp(y,6.23,7.05)[:,None]
    v[:,0]*=1-.025*ramp(y,6.5,7.2)
    # Balance the waist, pelvis and calves
    v[:,0]*=1-.057*gauss(y-.45,1.75)*(1-arm)
    v[:,1]-=.085*ramp(y,6.15,7.4)
    # Smooth the original pectoral topology before sculpting.
    ii=f.reshape(-1);jj=np.roll(f,1,axis=1).reshape(-1)
    adj=coo_matrix((np.ones(len(ii)),(ii,jj)),shape=(len(v),len(v))).tocsr()
    div=np.maximum(1,np.bincount(ii,minlength=len(v))[:,None])
    def relax(a):return adj@a/div
    strength=ramp(z,1.14,1.36)*gauss(y-4.5,.36)*gauss(x-.9,.45)
    for k in range(12):v+=(relax(v)-v)*(.7*strength)[:,None]
    norm=normals(v,f)
    x,y,z=v.copy().T;x=abs(x)
    region=np.zeros(len(x));amount=np.zeros(len(x));shade=np.full(len(x),.755)
    inflate=np.zeros(len(x))
    def mark(mask,i):
        sel=mask>amount;region[sel]=i;amount[sel]=mask[sel]
    def belly(cx,cy,rx,ry,k=0,power=2):
        return 1-((abs((x-cx-(y-cy)*k)/rx))**power+abs((y-cy)/ry)**power)**(1/power)
    def muscle(d,height,blend=1,edge=.12):
        # Domed belly and a shallow groove around the line of attachment.
        t=ramp(d,-edge,.32)
        inflate[:]+=height*blend*(t*(.63+.44*ramp(d,0,.78))-.13*gauss(d,edge))
        shade[:]*=1-.26*gauss(d+.015,edge*1.16)*blend
        return blend*ramp(d,-edge,edge)
    front=ramp(z,.35,.84)*(1-arm)
    back=ramp(z,.1,-.42)*(1-arm)
    # Pectoralis major, connected to the upper humerus
    u=x-.96
    hi=5.93-.12*gauss(x-.15,.29)+.04*u-.20*u*u
    lo=4.28-.044*gauss(x-.8,.51)+.067*gauss(x,.17)+1.22*ramp(x,1.045,2.34)
    d=1-(abs((x-1.025-.136*np.maximum(0,y-5))/(.997+.135*np.maximum(0,y-5)))**5+abs((y-(hi+lo)*.5)/np.maximum(.28,(hi-lo)*.5))**3.4)**(1/3.4)
    pc=ramp(z,.28,.66)*ramp(arm,.86,.18)
    mark(muscle(d,.115,pc,.092),1)
    inflate[:]-=.061*gauss(x,.082)*ramp(y,4,4.32)*ramp(y,6.04,5.8)*front
    # Sternocleidomastoid, clavicle, neck extensors
    muscle(belly(.397,6.59,.094,.84,.35),.052,ramp(z,.32,.57),.24)
    inflate[:]+=.064*gauss(y-(5.93+.13*x),.092)*ramp(x,0,.24)*ramp(x,2.05,1.65)*ramp(z,.07,.66)
    # Rectus abdominis, obliques and serratus
    core=np.zeros(len(x))
    for i,(yc,rx,ry) in enumerate([(3.948,.492,.32),(3.43,.49,.312),(2.895,.455,.318),(2.255,.42,.434)]):
        d=1-(abs((x-rx-.026)/rx)**2.7+abs((y-yc+(.072 if i<2 else .02)*x)/ry)**2.6)**(1/2.7)
        core=np.maximum(core,muscle(d,.137 if i<3 else .086,front,.18))
    inflate[:]-=.035*gauss(x,.076)*ramp(y,1.95,2.6)*ramp(y,4.44,3.96)*front
    for yc in [4.02,3.75,3.48]:
        muscle(belly(1.315+(yc-3.75)*.31,yc,.185,.32,.85),.067,front,.24)
    muscle(belly(1.079,2.92,.20,.87,.215),.085,front,.29)
    mark(np.maximum(core,.85*ramp(y,1.91,2.17)*ramp(y,4.23,3.89)*ramp(x,1.41,1.06)*front),5)
    # Scapular spine, upper and lower trapezius and lats
    trap=1-(x/(.24+1.59*gauss(y-5.76,.93)))**1.5-abs((y-5.15)/1.85)**2
    mask=muscle(trap,.16,back,.17)*ramp(y,6.89,6.5)
    for cx,cy,rx,ry,k,h in [(1.08,4.16,.524,1.53,.53,.186),(1.54,5.27,.336,.59,.70,.108),(1.57,4.90,.256,.546,.9,.084),(.378,3.34,.226,1.44,.1,.09)]:
        mask=np.maximum(mask,muscle(belly(cx,cy,rx,ry,k),h*1.21,back,.18))
    inflate[:]-=.058*gauss(x,.093)*ramp(y,1.85,2.62)*ramp(y,6.8,6.1)*back
    mark(np.maximum(mask,back*ramp(y,1.88+.47*x,2.31+.5*x)*ramp(y,6.39,5.94)*ramp(x,.01,.12)*ramp(x,2.14,1.755)) *ramp(x,.0,.12),2)
    # Deltoid caps, including the rear head
    dx=x-2.33+.29*(y-5.5)
    d=1-((abs(dx/.58))**2.2+abs((y-5.52+.18*dx)/.815)**2)**(1/2.2)
    shoulder=muscle(d,.148,ramp(x,1.825,2.11),.18)
    mark(shoulder,3)
    # Biceps, brachialis, triceps and forearm
    am=ramp(arm,.3,.81);fwd=ramp(z,.04,.47)
    biceps=muscle(belly(2.49,4.11,.41,1.01,-.30),.126,am*fwd,.2)
    triceps=muscle(belly(2.605,4.16,.453,.96,-.30),.115,am*(1-fwd),.2)
    muscle(belly(2.956,4.16,.157,.84,-.267),.071,am,.19)
    muscle(belly(3.178,2.193,.259,1.065,-.417),.1,am,.24)
    muscle(belly(2.844,2.106,.176,.836,-.34),.068,am*fwd,.2)
    mark(np.maximum(biceps,triceps)*ramp(shoulder,.65,.1),4)
    mark(am*ramp(y,.9,1.37)*ramp(y,5.05,4.68)*ramp(shoulder,.6,.18)*.81,4)
    # Quadriceps, hamstrings, gastrocnemius and tibialis anterior
    lower=(1-am)*ramp(y,.27,-.24)
    quad=ramp(z,.19,.87)*lower; ham=ramp(z,.64,.06)*lower
    for cx,cy,rx,ry,k,h in [(.977,-1.11,.42,1.60,.1,.139),(.605,-1.78,.252,1.01,.13,.104),(1.41,-1.33,.244,1.39,.11,.136),(.39,-.815,.187,1.18,-.26,.09)]:
        muscle(belly(cx,cy,rx,ry,k),h*1.26,quad,.18)
    for cx,cy,rx,ry,k in [(.607,-1.33,.349,1.56,-.06),(1.242,-1.35,.331,1.52,-.052),(.925,-4.46,.263,1.25,-.038),(1.356,-4.337,.23,1.04,-.045)]:
        muscle(belly(cx,cy,rx,ry,k),.095,ham,.2)
    muscle(belly(1.351,-4.756,.175,1.49,.038),.075,lower*ramp(z,.12,.45),.17)
    muscle(belly(1.055,-2.98,.27,.367,-.014),.071,quad,.25)
    mark(lower*ramp(y,-6.72,-5.14)*ramp(y,-.39,-.55)*(1-.84*gauss(y+3.1,.336)),7)
    # Compression shorts, hip muscle area and cuffs
    waist=1.829+.066*x
    hem=-.54+.095*x
    short=(1-am)*ramp(y,waist+.07,waist-.064)*ramp(y,hem-.055,hem+.043)
    inflate[:]+=short*.044+.024*(gauss(y-waist+.09,.062)+gauss(y-hem-.03,.05))*(1-am)
    shade[:]*=1-.63*short-.074*gauss(y-waist+.125,.12)*(1-am)
    mark(muscle(belly(.806,.901,.777,.758,.24),.084,back,.144)*short,6)
    v+=norm*inflate[:,None]
    # Prevent faceting in the gym lighting while retaining separation of heads.
    mix=(.345*ramp(y,6.5,5.83)+.26*ramp(y,5.83,6.5))[:,None]
    for k in range(2):v+=mix*(relax(v)-v)
    for k in range(1):shade=relax(shade[:,None])[:,0]
    angle=12*np.sign(v[:,0])*ramp(y,-6.0,-7.6)
    xyz=np.column_stack((np.sign(v[:,0])*1.25,np.zeros(len(x)),np.zeros(len(x))))
    v=R.from_euler('y',angle[:,None],degrees=True).apply(v-xyz)+xyz
    shade*=1-.17*ramp(y,6.25,7.05)+.36*eye

    return v,f,np.column_stack((region,amount*255,shade*255,255+np.zeros_like(x)))
if __name__=='__main__':
    v,f,c=sculpt(int(sys.argv[1]) if len(sys.argv)>1 else 1)
    v.astype('<f4').tofile('.work/vertex');f.astype('<u4').tofile('.work/index');c.round().clip(0,255).astype('u1').tofile('.work/color')
    print(len(v),len(f),v.min(axis=0),v.max(axis=0))
