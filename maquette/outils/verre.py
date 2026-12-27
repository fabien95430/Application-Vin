import bpy,math,sys,numpy as np
W,H,S,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
FR=[int(x) for x in sys.argv[5].split(',')]
if len(FR)==3 and FR[2]<0: FR=list(range(FR[0],FR[1],-FR[2]))
FPS=24
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def mat(n,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def mesh(n,v,f,m,smooth=True):
    me=bpy.data.meshes.new(n);me.from_pydata(v,[],f);me.update()
    if smooth: me.shade_smooth()
    o=bpy.data.objects.new(n,me);sc.collection.objects.link(o);me.materials.append(m);return o
def spline(p,n):
    p=np.array(p,float);t=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
    out=[]
    P=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]])
    for i in range(len(p)-1):
        a,b,c,d=P[i:i+4]
        for u in np.linspace(0,1,n,endpoint=False):
            out.append(.5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
    out.append(p[-1]);return np.array(out)
inner=spline([(0.001,9.35),(1.3,9.62),(2.9,10.7),(4.1,12.4),(4.5,14.1),(4.38,16.2),(3.95,18.6),(3.5,21.2)],10)
outer=spline([(3.5,21.2),(4.03,18.6),(4.47,16.2),(4.6,14.1),(4.2,12.35),(3.0,10.55),(1.4,9.3),(.55,8.6),(.36,7.4),(.32,5),(.36,2.2),(.62,1.0),(1.8,.42),(3.5,.16),(3.85,.08)],8)
prof=np.vstack([inner[:-1],outer,[(3.8,0.0),(0.001,0.0)]])
N=128
def revolve(p):
    v=[];f=[]
    for r,z in p:
        for k in range(N):
            a=2*math.pi*k/N;v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(len(p)-1):
        for k in range(N):
            k2=(k+1)%N;f.append((i*N+k,(i+1)*N+k,(i+1)*N+k2,i*N+k2))
    return v,f
glass=mat('g',Transmission_Weight=1.0,Roughness=0.0,IOR=1.48,Base_Color=(1,1,1,1))
v,f=revolve(prof);g=mesh('glass',v,f,glass)
# recalc normals
import bmesh
def fix(o):
    b=bmesh.new();b.from_mesh(o.data);bmesh.ops.remove_doubles(b,verts=b.verts,dist=.0015);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(o.data);b.free()
fix(g);g.location.z=.06;g.visible_shadow=False
wine=mat('w',Transmission_Weight=1.0,Roughness=0.0,IOR=1.34,Base_Color=(1,1,1,1))
nt=wine.node_tree;ab=nt.nodes.new('ShaderNodeVolumeAbsorption');ab.inputs['Color'].default_value=(.62,.012,.045,1);ab.inputs['Density'].default_value=.95
nt.links.new(ab.outputs[0],nt.nodes['Material Output'].inputs['Volume'])
# cyclo
cy=mat('c',Base_Color=(.93,.875,.795,1),Roughness=.75,Specular_IOR_Level=.15)
pr=[(-60,0),(18,0)]+[(18+22*math.sin(a),22-22*math.cos(a)) for a in np.linspace(.05,math.pi/2,24)]+[(40,90)]
v=[];f=[]
for y,z in pr: v+=[(-90,y,z),(90,y,z)]
for i in range(len(pr)-1): f.append((2*i,2*i+1,2*i+3,2*i+2))
cyc=mesh('cyc',v,f,cy);cyc.visible_glossy=False
def area(loc,rot,sx,sy,p,col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=p;l.color=col
    o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=rot;sc.collection.objects.link(o);return o
area((-34,-6,24),(math.radians(80),0,math.radians(-80)),12,44,10400,(1,.95,.87))
area((36,4,26),(math.radians(80),0,math.radians(98)),7,40,4200,(1,.93,.84))
area((0,-10,62),(0,0,0),60,50,21500,(1,.96,.9))
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.9,.82,.72,1);w.node_tree.nodes['Background'].inputs[1].default_value=.30
lp=w.node_tree.nodes.new('ShaderNodeLightPath');mr=w.node_tree.nodes.new('ShaderNodeMapRange');mr.inputs[3].default_value=.32;mr.inputs[4].default_value=.12;w.node_tree.links.new(lp.outputs['Is Glossy Ray'],mr.inputs[0]);w.node_tree.links.new(mr.outputs[0],w.node_tree.nodes['Background'].inputs[1])
# cartes sombres : dessinent le contour du verre
dk=mat('d',Base_Color=(.05,.03,.02,1),Roughness=1)
for x in(-23,23):
    o=mesh('k',[(x,-6,2),(x,6,2),(x,6,40),(x,-6,40)],[(0,1,2,3)],dk);o.visible_camera=False;o.visible_diffuse=False;o.visible_shadow=False
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co
co.location=(0,-88,21);tgt=(0,0,14.2)
from mathutils import Vector
co.rotation_euler=(Vector(tgt)-co.location).to_track_quat('-Z','Y').to_euler()
cam.sensor_fit='HORIZONTAL';cam.sensor_width=36;cam.lens=36/(2*math.tan(math.atan(8.0/88)))
# --- écoulement
zi=np.linspace(9.36,21,900);ri=np.interp(zi,inner[:,1],inner[:,0]);vol=np.r_[0,np.cumsum(np.pi*ri[1:]**2*np.diff(zi))]
T0,T1=.42,3.35;HF=14.35;VF=np.interp(HF,zi,vol)
def level(t):
    u=min(max((t-T0)/(T1-T0),0),1);u=u-.0*u
    e=u if u<.85 else .85+.15*(1-(1-(u-.85)/.15)**1.0)
    return float(np.interp(VF*e,vol,zi))
def surf(x,y,t,h):
    R=np.interp(h,zi,ri);on=min(max((t-T0)/.3,0),1);off=math.exp(-max(t-T1,0)*1.5);A=on*off*min(R/3.5,1)
    px,py=IMP(t,h);d=np.hypot(x-px,y-py)
    z=A*.16*np.sin(1.9*x/R*1.57/1.9+0)*math.sin(9.2*t)          # ballottement
    z=z+A*.07*np.sin(1.57*y/R)*math.cos(8.1*t+1)
    z=z+A*.10*np.exp(-d*.55)*np.cos(5.2*d-21*t)                   # rides
    p=1 if T0<t<T1+.1 else 0
    z=z+p*A*(-.32*np.exp(-(d/.42)**2)+.17*np.exp(-((d-.75)/.28)**2))
    return z
def IMP(t,h): return (.55+.10*math.sin(5*t),-.25+.05*math.cos(4*t))
def build(t):
    for n in('wine','jet'):
        o=bpy.data.objects.get(n)
        if o: me=o.data;bpy.data.objects.remove(o);bpy.data.meshes.remove(me)
    h=level(t)
    if h>9.5:
        v=[];f=[];nz=46;nr=44
        th=np.arange(N)*2*np.pi/N;R=np.interp(h,zi,ri)
        top=h+surf(R*np.cos(th),R*np.sin(th),t,h);top=np.maximum(top,9.45)
        for i in range(nz+1):
            u=i/nz;z=9.37+(top-9.37)*u;r=np.interp(z,zi,ri)+.035
            v+=list(zip(r*np.cos(th),r*np.sin(th),z))
        rt=np.interp(top,zi,ri)+.035
        for j in range(1,nr+1):
            q=1-j/nr*.998;x=rt*q*np.cos(th);y=rt*q*np.sin(th)
            men=.09*np.exp(-(1-q)*rt/.12)-.09
            z=np.maximum(h+surf(x,y,t,h),9.42)*1.0
            z=z+men*(1 if j<nr else 1)+.09*math.exp(-(1-q)*R/.12)*0
            v+=list(zip(x,y,z))
        for i in range(nz+nr):
            for k in range(N):
                k2=(k+1)%N;f.append((i*N+k,i*N+k2,(i+1)*N+k2,(i+1)*N+k))
        o=mesh('wine',v,f,wine);fix(o)
    # filet : chute libre, il s'affine en tombant
    head=36-(140*max(t-.0,0)+490*max(t-.0,0)**2*.35) if t<T0 else -1
    px,py=IMP(t,h);bot=max(head,h-.15 if h>9.5 else 9.45)
    tail=36 if t<T1-.18 else 36-(140*(t-T1+.18)+490*(t-T1+.18)**2*.35)
    if tail-bot>.4:
        n=110;v=[];f=[];M=28
        for i in range(n+1):
            z=bot+(tail-bot)*i/n;fall=36-z
            r=.30/(1+fall*.045)**.5
            r*=1+.06*math.sin(z*1.7+t*31)+.04*math.sin(z*4.1+t*47)
            r*=min(1,((tail-z)/1.4+.02)**.5)
            if head>9.5: r*=min(1,((z-bot)/.6+.02)**.5)
            else: r*=1+.7*math.exp(-(z-bot)/.18)
            cx=px+(36-z)*0-.0+.05*math.sin(z*.8+t*17)*min(1,(z-bot)/3);cy_=py+.04*math.cos(z*.9+t*15)*min(1,(z-bot)/3)
            cx+=((z-bot)/26)**2*.5
            for k in range(M):
                a=2*math.pi*k/M;el=1+.18*math.cos(2*a+z*.9+t*9);v.append((cx+r*el*math.cos(a),cy_+r*el*math.sin(a),z))
        for i in range(n):
            for k in range(M):
                k2=(k+1)%M;f.append((i*M+k,i*M+k2,(i+1)*M+k2,(i+1)*M+k))
        f.append(tuple(range(M))[::-1]);f.append(tuple(n*M+k for k in range(M)))
        o=mesh('jet',v,f,jetm)
jetm=mat('j',Transmission_Weight=1.0,Roughness=0.0,IOR=1.34,Base_Color=(1,1,1,1))
n2=jetm.node_tree;a2=n2.nodes.new('ShaderNodeVolumeAbsorption');a2.inputs['Color'].default_value=(.62,.012,.045,1);a2.inputs['Density'].default_value=8
n2.links.new(a2.outputs[0],n2.nodes['Material Output'].inputs['Volume'])
sc.render.engine='CYCLES';c=sc.cycles;c.device='CPU';c.samples=S;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE'
c.max_bounces=14;c.transmission_bounces=14;c.transparent_max_bounces=8;c.diffuse_bounces=2;c.caustics_refractive=True;c.caustics_reflective=False;c.blur_glossy=1;c.sample_clamp_indirect=4
c.use_adaptive_sampling=True;c.adaptive_threshold=.03;c.seed=3
sc.render.use_persistent_data=True
if len(sys.argv)>6:
    q=[float(a) for a in sys.argv[6].split(",")];sc.render.use_border=True;sc.render.use_crop_to_border=True;sc.render.border_min_x,sc.render.border_max_x,sc.render.border_min_y,sc.render.border_max_y=q
sc.render.resolution_x=W;sc.render.resolution_y=H;sc.view_settings.view_transform='Standard'
sc.render.image_settings.file_format='PNG'
import time
for fr in FR:
    s=time.time();build(fr/FPS);sc.render.filepath=f'{OUT}/{fr:03d}.png';bpy.ops.render.render(write_still=True);print('FR',fr,round(time.time()-s,1),flush=True)
