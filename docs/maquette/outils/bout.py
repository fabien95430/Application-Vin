import bpy,math,sys,numpy as np
from mathutils import Vector
MODE=sys.argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
def mat(n,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def spline(p,n):
    p=np.array(p,float);out=[];P=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]])
    for i in range(len(p)-1):
        a,b,c,d=P[i:i+4]
        for u in np.linspace(0,1,n,endpoint=False): out.append(.5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
    out.append(p[-1]);return np.array(out)
root=bpy.data.objects.new('root',None);sc.collection.objects.link(root)
def rev(n,p,m,a0=0,a1=2*math.pi,uv=False):
    N=160;v=[];f=[]
    for r,z in p:
        for k in range(N+1):
            a=a0+(a1-a0)*k/N;v.append((r*math.sin(a),-r*math.cos(a),z))
    for i in range(len(p)-1):
        for k in range(N): f.append((i*(N+1)+k,i*(N+1)+k+1,(i+1)*(N+1)+k+1,(i+1)*(N+1)+k))
    me=bpy.data.meshes.new(n);me.from_pydata(v,[],f)
    if uv:
        l=me.uv_layers.new();z0,z1=p[0][1],p[-1][1]
        for lo in me.loops:
            i,k=divmod(lo.vertex_index,N+1);l.data[lo.index].uv=(k/N,(p[i][1]-z0)/(z1-z0))
    me.update();me.shade_smooth();me.materials.append(m)
    o=bpy.data.objects.new(n,me);sc.collection.objects.link(o);o.parent=root;return o
W=[('croquis','c',(.16,.008,.02)),('ebauche','b',(.45,.27,.09)),('maquette','b',(.09,.006,.016)),('esquisse','r',(.012,.012,.014)),('epures','r',(.30,.02,.03)),('canevas','b',(.55,.36,.13)),('trait','b',(.62,.60,.50)),('vierge','b',(.16,.008,.02)),
 # Bouteilles de l'application : blason gravé, le nom du vin est écrit par l'application
 ('type-rouge','b',(.09,.006,.016)),('type-blanc','r',(.55,.36,.13)),('type-rose','b',(.55,.36,.13)),('type-effervescent','e',(.55,.36,.13))]
VERRE={'type-blanc':(.25,.225,.045,1),'type-rose':(.66,.25,.20,1),'type-effervescent':(.012,.034,.012,1)}
def bottle(id,shape,cap):
    for o in list(root.children): bpy.data.objects.remove(o)
    wh=id=='trait'; root.scale=(1,1,.95 if shape=='e' else 1)
    g=mat('g',Base_Color=VERRE[id] if id in VERRE else (.10,.115,.03,1) if wh else ((.004,.007,.003,1) if MODE=='debout' else (.010,.017,.007,1)),Roughness=.05 if MODE=='debout' else .09,IOR=1.5)
    if shape in 're': b=[(0.01,.25),(3.4,.02),(3.95,.35),(4.0,1.2),(4.0,11),(4.0,13.2),(3.86,15.6),(3.3,18.6),(2.4,21.0),(1.72,23.4),(1.46,25.6),(1.42,27),(1.42,29.2)]
    else: b=[(0.01,.25),(3.2,.02),(3.72,.35),(3.78,1.2),(3.8,15),(3.8,17.4),(3.76,18.6),(3.5,19.8),(2.85,20.9),(2.1,21.8),(1.62,22.8),(1.45,24.2),(1.42,26),(1.42,29.2)]
    p=np.vstack([spline(b[3:],9)]);p=np.vstack([spline(b[:4],8)[:-1],p]);p[:,0]=np.minimum(p[:,0],max(x[0] for x in b));rev('b',p,g)
    c=mat('c',Base_Color=(*cap,1),Metallic=.75,Roughness=.33)
    if shape=='e':
        # habillage long et muselet arrondi
        q=[(x+.035,z) for x,z in p if 20.6<=z<=27.6]
        rev('cap',q+[(1.62,27.9),(1.78,28.2),(1.80,28.7),(1.62,29.0),(1.60,29.5),(1.66,30.1),(1.50,30.6),(1.0,30.85),(.01,30.9)],c)
    else: rev('cap',[(1.50,24.0),(1.53,24.05),(1.53,28.2),(1.56,28.3),(1.60,28.4),(1.60,29.1),(1.55,29.3),(1.42,29.42),(.01,29.46)],c)
    if shape!='e': rev('fil',[(1.545,24.5),(1.55,24.52),(1.55,24.66),(1.545,24.68)],mat('f',Base_Color=(.75,.55,.25,1),Metallic=1,Roughness=.25))
    m=mat('l',Roughness=.62,Specular_IOR_Level=.25);t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(f'rendus/lab/{id}.png');m.node_tree.links.new(t.outputs[0],m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    R=(4.0 if shape in 're' else 3.8)+.025;h=8.6;a=h*760/900/R/2;z=4.1 if shape in 're' else 5.6
    rev('lab',[(R,z),(R,z+h)],m,-a,a,True)
def area(loc,to,sx,sy,p,col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=p;l.color=col
    o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o);return o
def world(c,s):
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(*c,1);w.node_tree.nodes['Background'].inputs[1].default_value=s
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co
def aim(loc,to): co.location=loc;co.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
sc.render.engine='CYCLES';c=sc.cycles;c.device='CPU';c.use_denoising=True;c.max_bounces=6
sc.view_settings.view_transform='Standard';sc.render.image_settings.file_format='PNG';sc.render.film_transparent=True;sc.render.image_settings.color_mode='RGBA'
def go(o,w,h,s): sc.render.resolution_x=w;sc.render.resolution_y=h;c.samples=s;sc.render.filepath=o;bpy.ops.render.render(write_still=True);print('OK',o,flush=True)
sel=sys.argv[2].split(',') if len(sys.argv)>2 else [w[0] for w in W]
if MODE=='debout':
    world((1,.94,.86),.16)
    area((-24,-20,20),(0,0,15),7,36,7500,(1,.96,.9));area((26,-10,18),(0,0,15),4,34,3600,(1,.93,.85));area((4,-40,40),(0,0,12),20,20,4200,(1,.95,.88))
    cam.type='PERSP';cam.lens=120;cam.sensor_width=36;cam.sensor_fit='VERTICAL';cam.sensor_height=36;aim((0,-104,17),(0,0,14.75))
    for w in W:
        if w[0] in sel: bottle(*w);go(f'rendus/b/{w[0]}.png',330,1100,56)
else:
    # couchée, col vers l'avant, caméra orthographique plongeante ; pas de 9.6 x 11.5 cm
    TILT=math.radians(4.5);PX,PZ=9.6,12.4;COL,ROW=6,5
    bois=mat('bois',Roughness=.42,Specular_IOR_Level=.4)
    n=bois.node_tree;tc=n.nodes.new('ShaderNodeTexCoord');mp=n.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.045,1.1,1.6)
    no=n.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=1.6;no.inputs['Detail'].default_value=9;no.inputs['Distortion'].default_value=.7
    cr=n.nodes.new('ShaderNodeValToRGB');e=cr.color_ramp.elements;e[0].position=.33;e[0].color=(.085,.034,.014,1);e[1].position=.68;e[1].color=(.33,.155,.066,1)
    n.links.new(tc.outputs['Object'],mp.inputs[0]);n.links.new(mp.outputs[0],no.inputs[0]);n.links.new(no.outputs[0],cr.inputs[0]);n.links.new(cr.outputs[0],n.nodes['Principled BSDF'].inputs['Base Color'])
    boisv=bois.copy();[x for x in boisv.node_tree.nodes if x.type=='MAPPING'][0].inputs['Scale'].default_value=(1.6,1.1,.045)
    fond=mat('fond',Base_Color=(.035,.016,.010,1),Roughness=.7)
    def box(x0,x1,y0,y1,z0,z1,m,bev=.12):
        me=bpy.data.meshes.new('x');me.from_pydata([(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)],[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]);me.update();me.materials.append(m)
        o=bpy.data.objects.new('x',me);sc.collection.objects.link(o);b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=3;return o
    LW,LH=COL*PX,ROW*PZ
    def etagere(k,z,x0,x1):
        # clayette : façade festonnée + lattes
        N=240;xs=np.linspace(x0,x1,N+1);v=[];f=[]
        for x in xs:
            d=((x-x0)/PX%1-.5)*PX;top=z+1.15-(max(0,1-(d/2.3)**2)**.5)*.75
            v+=[(x,-1.2,z-1.0),(x,-1.2,top),(x,.4,top),(x,.4,z-1.0)]
        for i in range(N):
            for a in range(4): f.append((4*i+a,4*i+(a+1)%4,4*i+4+(a+1)%4,4*i+4+a))
        me=bpy.data.meshes.new('s');me.from_pydata(v,[],f);me.update();me.materials.append(bois);o=bpy.data.objects.new('s',me);sc.collection.objects.link(o)
        r=[o]
        for y in (3,9,15,21,27): r.append(box(x0,x1,y,y+3.4,z-.9,z-.2,bois))
        return r
    world((1,.8,.6),.05)
    cam.type='ORTHO';cam.sensor_fit='HORIZONTAL'
    c.samples=64
    if MODE=='cave':
        for r in range(ROW):
            z=(ROW-1-r)*PZ;etagere(r,z,0,LW)
            area((LW/2,-.2,z+PZ-1.5),(LW/2,12,z),LW-1,1.2,3600,(1,.70,.42))
        box(-3.2,0,-2.2,34,-3.6,LH+3.2,boisv,.3);box(LW,LW+3.2,-2.2,34,-3.6,LH+3.2,boisv,.3)
        box(-3.2,LW+3.2,-2.4,34,LH-.4,LH+3.4,bois,.3);box(-3.2,LW+3.2,-2.4,34,-4.2,-1.0,bois,.3);box(0,LW,33,34,-2,LH,fond)
        area((LW/2-20,-70,LH+30),(LW/2,0,LH/2),70,40,80000,(1,.92,.82))
        TW,TH=LW+6.4,LH+7.8
        cam.ortho_scale=TW;C=Vector((LW/2,0,LH/2-.4));D=Vector((0,-math.cos(TILT),math.sin(TILT)))*150;aim(C+D,C)
        go('rendus/b/cave.png',1072,round(1072*TH/TW),72);print('DIM',TW,TH)
    else:
        # un seul casier, le bois éclaire et ombre sans être visible
        for o in etagere(0,0,-PX*2.5,PX*3.5): o.visible_camera=False
        area((PX/2,-.2,PZ-1.5),(PX/2,12,0),LW-1,1.2,3600,(1,.70,.42));area((PX/2-20,-70,PZ+45),(PX/2,0,PZ/2),70,40,80000,(1,.92,.82))
        b=box(-PX*2.5,PX*3.5,33,34,-2,PZ,fond);b.visible_camera=False
        cam.ortho_scale=PX;C=Vector((PX/2,0,PZ/2-1));D=Vector((0,-math.cos(TILT),math.sin(TILT)))*150;aim(C+D,C)
        for w in W:
            if w[0] in sel:
                bottle(*w);root.rotation_euler=(math.radians(90),0,0);root.location=(PX/2,26.5,.05+4.2);go(f'rendus/b/col-{w[0]}.png',176,round(176*PZ/PX),96)
