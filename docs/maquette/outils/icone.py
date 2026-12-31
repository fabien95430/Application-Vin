# Icône de l'application, un verre en or et émail : python icone.py TAILLE ECHANTILLONS SORTIE (l'icône : 1024 128, puis réduite)
import bpy, sys, math, numpy as np
from mathutils import Vector
T,S,OUT=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def hx(h): return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (1,3,5))+(1,)
def mat(n,c,r=.4,m=0,**k):
    a=bpy.data.materials.new(n); a.use_nodes=True; b=a.node_tree.nodes['Principled BSDF'] if 'Principled BSDF' in a.node_tree.nodes else a.node_tree.nodes.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value=c if len(c)==4 else (*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    for q,v in k.items(): b.inputs[q.replace('_',' ')].default_value=v
    return a
def obj(n,v,f,m,smooth=True):
    me=bpy.data.meshes.new(n); me.from_pydata([tuple(map(float,p)) for p in v],[],f); me.update()
    if smooth: me.shade_smooth()
    o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); me.materials.append(m); return o
def lampe(p,cible,tx,ty,w,c=(1,1,1)):
    l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size=tx; l.size_y=ty; l.energy=w; l.color=c
    o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=p; o.rotation_euler=(Vector(cible)-Vector(p)).to_track_quat('-Z','Y').to_euler(); return o
def cam(p,cible,larg):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); o.location=p
    d=Vector(cible)-Vector(p); o.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); c.angle=2*math.atan(larg/2/d.length); c.clip_end=1000; sc.camera=o
def tube(pts,r,m,cyc=False):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=1; c.bevel_resolution=10; c.use_fill_caps=True
    s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=cyc
    for i,p in enumerate(pts): s.points[i].co=(*map(float,p),1); s.points[i].radius=float(r[i]) if hasattr(r,'__len__') else r
    s.use_smooth=True; o=bpy.data.objects.new('t',c); sc.collection.objects.link(o); c.materials.append(m); return o
def bez(a,b,c,d,n=30): return [tuple((1-t)**3*np.array(a)+3*(1-t)**2*t*np.array(b)+3*(1-t)*t*t*np.array(c)+t**3*np.array(d)) for t in np.linspace(0,1,n)]
def monde(c,f): 
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=(*c,1); b.inputs[1].default_value=f
OR=mat('or',(.83,.50,.17),.2,1)
CO,CX=(1,.93,.82),(1,.80,.55)
monde((1,.92,.85),.25)
fond=mat('laque',(.15,.004,.018),.62,0)
obj('fond',[(-30,-30,0),(30,-30,0),(30,30,0),(-30,30,0)],[(0,1,2,3)],fond)
e=1.62; Q=lambda x,y,z=.1:(x*e,y*e+.12,z)
d=bez(Q(1.2,2.75),Q(1.72,1.0),Q(1.62,-.55),Q(0,-.62),60); g_=[(-x,y,z) for x,y,z in d]
bol=d+g_[::-1][1:]
tube(bol,.2,OR,True)
ti=[Q(0,-.62-t*2.0) for t in np.linspace(0,1,40)]; tube(ti,[.15+.16*math.exp(-t*9)+.14*math.exp(-(1-t)*10) for t in np.linspace(0,1,40)],OR)
xs=np.linspace(-1.25,1.25,40); tube([Q(x,-2.66+.0*x) for x in xs],[.19*max(.35,1-(abs(x)/1.25)**6*.65) for x in xs],OR)
# vin : goutte d'émail bombée, surface en vague
ny,nx=90,120; Yb=np.array([p[1] for p in d]); Xb=np.array([p[0] for p in d]); o_=np.argsort(Yb); wy=lambda x:Q(0,.98)[1]+.26*math.sin(x*1.45+.3)
v=[];f=[]
for j in range(ny+1):
    for i in range(nx+1):
        s_=i/nx*2-1; t=j/ny; y=Yb.min()+(Q(0,.98)[1]-Yb.min())*(1-(1-t)**1.0); X_=np.interp(y,Yb[o_],Xb[o_])*s_; y2=y+(wy(X_)-Q(0,.98)[1])*t**2
        X_=np.interp(y2,Yb[o_],Xb[o_])*s_; b=max(0,(1-abs(s_)**4))*max(0,1-t**10)*min(1,t*6); v.append((X_,y2,.05+.38*math.sqrt(b)))
f=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]
obj('vin',v,f,mat('rubis',(.26,.004,.02),.1,0,Coat_Weight=1.,Coat_Roughness=.03,Subsurface_Weight=.15))
lampe((-7,9,9),(0,0,0),5,5,2300,CO); lampe((8,-2,6),(0,0,0),1.5,10,420,CX); lampe((-9,-5,5),(0,0,0),1.5,8,260,CX); lampe((0,8,22),(0,3,0),16,4,900,CO)
cam((0,0,60),(0,0,0),11.6)

sc.render.engine='CYCLES'; c=sc.cycles; c.samples=S; c.use_denoising=True; c.max_bounces=24; c.transmission_bounces=24; c.caustics_reflective=False; c.sample_clamp_indirect=6
sc.render.resolution_x=sc.render.resolution_y=T; sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - High Contrast'
sc.render.image_settings.file_format='PNG'; sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
