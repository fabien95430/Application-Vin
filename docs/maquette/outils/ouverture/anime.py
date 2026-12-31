# Verre et vin sans trucage : vraie réfraction, vraie absorption, vraies ombres colorées, prises de vue de photographe.
# python anime.py AMBIANCE LARGEUR ECHANTILLONS dossier images(liste, 24 par seconde) [zone xmin,xmax,ymin,ymax]
import bpy, bmesh, math, sys, os, time, numpy as np
from mathutils import Vector
AMB, W, S, OUT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; LP, HP = (460, 1000) if AMB == 'couchantG' else (402, 874); H = round(W*HP/LP)   # couchantG : cadre élargi de 29 points de chaque côté et de 126 en haut
CH, OR, JO = (1,.80,.56), (1,.62,.32), (1,.95,.88)
PHOTOS = dict(
 allee=dict(gain=1.5, autour=(.05,.035,.022), bois=(.62,.44,.30), monde=.10, g=(12,CH), d=(8,CH), h=(110,CH)),
 voute=dict(gain=.8, autour=(.30,.24,.17), bois=(.85,.66,.48), monde=.22, g=(12,JO), d=(8,CH), h=(150,(1,.90,.74))),
 futs=dict(gain=1.5, autour=(.07,.05,.015), bois=(.60,.44,.26), monde=.09, g=(11,CH), d=(8,OR), h=(100,(1,.78,.46)), ouv=1.4),
 coteaux=dict(gain=1.0, autour=(.42,.36,.26), bois=(1.0,.84,.66), monde=.45, hdr='apartment', tour=60, g=(9,JO), d=(9,CH), h=(170,(1,.86,.64))),
 couchant=dict(gain=1.25, autour=(.16,.12,.07), bois=(.66,.50,.36), monde=.16, hdr='apartment', tour=60, g=(8,JO), d=(9,OR), h=(130,(1,.68,.36)), ph=(26,30,34)),
 couchantA=dict(photo='couchant', dessus='vieux', gain=1.25, bois=(.80,.56,.36), monde=.13, hdr='apartment', tour=60, g=(8,JO), d=(9,OR), h=(0,OR), soleil=4200, ouv=4.5),
 couchantB=dict(photo='couchant', dessus='noyer', gain=1.25, bois=(.62,.52,.44), monde=.13, hdr='apartment', tour=60, g=(8,JO), d=(9,OR), h=(0,OR), soleil=4200, ouv=4.5, poli=.30),
 couchantC=dict(photo='couchant', dessus='fut', gain=1.25, bois=(.60,.42,.27), monde=.13, hdr='apartment', tour=60, g=(8,JO), d=(9,OR), h=(0,OR), soleil=4200, ouv=4.5),
 couchantG=dict(photo='couchantL', dessus='fut', gain=1.25, bois=(.60,.42,.27), monde=.13, hdr='apartment', tour=60, g=(8,JO), d=(9,OR), h=(0,OR), soleil=4200, ouv=4.5),
 casiers=dict(gain=1.1, autour=(.22,.15,.08), bois=(.72,.54,.38), monde=.15, g=(11,CH), d=(8,CH), h=(130,(1,.84,.60))),
 rang=dict(gain=.95, autour=(.30,.30,.25), bois=(1.0,.86,.70), monde=.50, hdr='apartment', tour=60, g=(9,JO), d=(7,JO), h=(200,(1,.92,.76))),
 table=dict(gain=1.2, autour=(.25,.12,.03), bois=(.60,.38,.22), monde=.10, g=(9,CH), d=(8,OR), h=(110,(1,.72,.40))))
E = lambda n, d: float(os.environ.get(n, d)); A = '/home/user/actifs/'
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; N = 192; FPS = 24
src = open('/home/user/rendu/verre2.py').read(); exec(src[src.index('def spline'):src.index('def verre_mat')])   # même profil de verre
def mat(n):
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); return m, t, t.nodes.new('ShaderNodeOutputMaterial')
def objet(n, v, f, m, lisse=True):
    me = bpy.data.meshes.new(n); me.from_pydata([tuple(map(float, p)) for p in v], [], f); me.update()
    if lisse: me.shade_smooth()
    o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); me.materials.append(m); return o
def soude(o, d, oriente=True):
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=d)
    if oriente: bmesh.ops.recalc_face_normals(b, faces=b.faces)
    b.to_mesh(o.data); b.free()
def translucide(n, ior, coul, dens):
    m, t, o = mat(n); g = t.nodes.new('ShaderNodeBsdfGlass'); g.inputs['IOR'].default_value = ior; g.inputs['Roughness'].default_value = 0; g.inputs['Color'].default_value = (1,1,1,1); t.links.new(g.outputs[0], o.inputs['Surface'])
    v = t.nodes.new('ShaderNodeVolumeAbsorption'); v.inputs['Color'].default_value = (*coul, 1); v.inputs['Density'].default_value = dens; t.links.new(v.outputs[0], o.inputs['Volume']); return m
# --- verre et vin
v, f = revolve(prof); g = objet('verre', v, f, translucide('verre', 1.5, (.93,.97,.95), .02)); soude(g, .0008)
R_, V_, B_ = E('VR', .10 if AMB == 'noir' else .52 if AMB == 'chai' else .22 if AMB in ('cave','bordeaux') else .30 if AMB.startswith('couchant') else .25 if AMB in PHOTOS else .34), E('VV', 3.4), E('VB', 1.45)   # absorption par centimètre : le rouge passe, le vert et le bleu sont arrêtés
D_ = 3.4; vin = translucide('vin', 1.345, (1-R_/D_, max(0, 1-V_/D_), max(0, 1-B_/D_)), D_)
JR, JV, JB = E('JR', 3.4), E('JV', 11), E('JB', 9.2); DJ = 11.2; jetm = translucide('jet', E('JI', 1.345), (1-JR/DJ, 1-JV/DJ, 1-JB/DJ), DJ)   # filet fin : vin plus dense, sinon il paraît rose
gm, t_, o_ = mat('gouttes'); b_ = t_.nodes.new('ShaderNodeBsdfPrincipled'); b_.inputs['Base Color'].default_value = (.13,.006,.016,1); b_.inputs['Roughness'].default_value = .1; t_.links.new(b_.outputs[0], o_.inputs[0])
mesh = objet
# --- écoulement
zi = np.linspace(9.63, 21, 1200); ri = np.interp(zi, inner[:,1], inner[:,0]); vol = np.r_[0, np.cumsum(np.pi*ri[1:]**2*np.diff(zi))]
T0, T1 = .30, 2.55; TC, ZT, TE, TI = 2.50, 22.9, 2.72, 3.30; LARGE = float(os.environ.get('LARGE', .285)); HF = 14.25; VF = np.interp(HF, zi, vol)
sm = lambda a, b, x: (lambda u: u*u*(3-2*u))(min(max((x-a)/(b-a), 0), 1))
def level(t):
    u = min(max((t-T0)/(T1-T0), 0), 1); return float(np.interp(VF*u, vol, zi))
ONDE = float(os.environ.get('ONDE', 1)); VS = float(os.environ.get('VS', 1))
def IMP(t, h): return (.42+.05*math.sin(3.1*t), -.10+.04*math.cos(2.7*t))
def surf(x, y, t, h):
    R = np.interp(h, zi, ri); on = sm(T0, T0+.35, t); off = math.exp(-max(t-TE+.08, 0)*4.5); A = on*min(R/3.4, 1)*off
    px, py = IMP(t, h); d = np.hypot(x-px, y-py); z = A*.10*np.sin(1.57*x/R)*math.sin(7.6*t)+A*.05*np.sin(1.57*y/R)*math.cos(6.9*t+1)
    z = z+A*.085*np.exp(-d*.42)*np.cos(4.6*d-19*t)+A*.018*np.sin(2.6*x+1.3*y+9*t)*np.sin(2.1*y-1.1*x-7*t)
    p = sm(T0, T0+.15, t)*(1-sm(TE-.05, TE+.13, t)); z = z+p*(-.20*np.exp(-(d/.46)**2)+.11*np.exp(-((d-.70)/.24)**2)); s = t-TI
    if s > 0:   # dernière goutte : creux, petit rebond, puis des ronds qui gagnent le bord
        b = lambda a, c: math.sin(math.pi*min(max((s-a)/(c-a), 0), 1))
        z = z+(-.34*b(-.02,.12))*np.exp(-(d/.42)**2)+.62*b(.09,.36)*np.exp(-(d/.21)**2)+.10*b(.02,.2)*np.exp(-((d-.6)/.2)**2)
        for c0, a0, dec in ((0, .125*ONDE, 1.9), (.27, .085*ONDE, 2.1)):
            q = s-c0
            if q > 0: e = d-5.2*q; z = z+a0*min(q/.05, 1)*math.exp(-q*dec)*np.exp(-(e/(.42+.55*q))**2)*np.cos(6.2*e)
    return z
def build(t):
    for n in ('wine', 'jet'):
        o = bpy.data.objects.get(n)
        if o: me = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    h = level(t); th = np.arange(N)*2*np.pi/N
    if h > 9.72:
        nz, nr = 70, 130; v = []; R = np.interp(h, zi, ri); top = np.maximum(h+surf(R*np.cos(th), R*np.sin(th), t, h)+.11, 9.68)
        for i in range(nz+1): z = 9.622+(top-9.622)*(i/nz)**.8; r = np.interp(z, inner[:,1], inner[:,0])+.02; v.append(np.c_[r*np.cos(th), r*np.sin(th), z])
        rt = np.interp(top, inner[:,1], inner[:,0])+.02
        for j in range(1, nr+1): q = 1-(j/nr)**1.6*.9985; x = rt*q*np.cos(th); y = rt*q*np.sin(th); z = np.maximum(h+surf(x, y, t, h)+.11*np.exp(-(1-q)*rt/.13), 9.66); v.append(np.c_[x, y, z])
        v = np.concatenate(v); f = [(i*N+k, i*N+(k+1)%N, (i+1)*N+(k+1)%N, (i+1)*N+k) for i in range(nz+nr) for k in range(N)]
        soude(objet('wine', v, f, vin), .0004, False)
    G = 380; V0 = 95; Zh = 38; chute = lambda s: V0*s+.5*G*s*s
    head = Zh-chute(max(t, 0)) if t < T0+.05 else -99
    s = t-TC; tail = Zh+1 if s < 0 else ZT-(14*s+110*s*s)   # après le pincement, la fin du filet tombe dans le verre
    px, py = IMP(t, h); bot = max(head, h-.12 if h > 9.72 else 9.70); calme = 1-.85*sm(2.05, 2.36, t); pince = sm(TC-.17, TC, t)
    if tail-bot > .12:
        n, M = 260, 40; v = []; a = np.arange(M)*2*np.pi/M; L = max(.5, 3.4-9*max(s, 0))
        for i in range(n+1):
            z = bot+(tail-bot)*i/n; r = LARGE/(1+(Zh-z)*.026)**.5
            r *= 1+calme*(.13*math.sin(z*.62+t*17)+.07*math.sin(z*1.31+t*29+1)+.03*math.sin(z*2.6+t*43))
            if s < 0: r *= 1-.93*pince*math.exp(-((z-ZT)/2.1)**2)
            else: r = r*min(1, ((tail-z)/L)**.8)*.94+.075*math.exp(-((tail-.11-z)/.12)**2) if z < tail-.004 else .004
            if head > 9.7: r *= min(1, ((z-bot)/.9+.001)**.5)
            else: r *= 1+.35*math.exp(-(z-bot)/.16)
            k = min(1, (z-bot)/6); cx = px+calme*k*(.085*math.sin(z*.36+t*9.5)+.035*math.sin(z*.83+t*16+2))+((z-bot)/30)**2*.35; cy = py+.05*math.cos(z*.4+t*8)*k*calme
            tw = z*.42+t*7; el = 1+calme*.26*np.cos(2*(a-tw))+calme*.07*np.cos(3*a+z*.9+t*11); v.append(np.c_[cx+r*el*np.cos(a), cy+r*el*np.sin(a), np.full(M, z)])
        v = np.concatenate(v); f = [(i*M+k, i*M+(k+1)%M, (i+1)*M+(k+1)%M, (i+1)*M+k) for i in range(n) for k in range(M)]
        f += [tuple(range(M))[::-1], tuple(n*M+k for k in range(M))]; mesh('jet', v, f, jetm)
    for n_ in ('e0','e1','e2'):
        o = bpy.data.objects.get(n_)
        if o: me = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    s = t-TI
    for i, (vx, vy, vz, r) in enumerate(((-3.1,-.6,9.5,.075),(2.2,.5,12.2,.095),(4.0,-.9,7.4,.06))):   # trois petites gouttes projetées
        q = s-.05; z = h+vz*q-.5*48*q*q
        if q > 0 and z > h-.05:
            bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=r, location=(px+vx*q*.8, py+vy*q, z)); o = bpy.context.object; o.name = f'e{i}'; o.data.shade_smooth(); o.data.materials.append(gm)
# --- décor
def image(t, f, vecteur, donnees=False):
    i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f); i.interpolation = 'Cubic'
    if donnees: i.image.colorspace_settings.name = 'Non-Color'
    t.links.new(vecteur, i.inputs[0]); return i.outputs[0]
def surface(n, coul=None, tex=None, ech=60., rough=.5, spec=.4, tourne=0, teinte=None, normale=1., grain=0., sol=False, veines=False):
    m, t, o = mat(n); b = t.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = spec; t.links.new(b.outputs[0], o.inputs[0])
    if tex or sol:
        lp = t.nodes.new('ShaderNodeLightPath'); k_ = t.nodes.new('ShaderNodeMath'); k_.operation = 'MULTIPLY'; kd = t.nodes.new('ShaderNodeMath'); kd.operation = 'LESS_THAN'; kd.inputs[1].default_value = 9 if AMB == 'marbre' else 1.5; t.links.new(lp.outputs['Ray Depth'], kd.inputs[0]); kg = t.nodes.new('ShaderNodeMath'); kg.operation = 'MULTIPLY'; kg.inputs[1].default_value = E('BOIS', .8 if AMB == 'fenetre' else .97); t.links.new(lp.outputs['Is Glossy Ray'], kg.inputs[0]); t.links.new(kg.outputs[0], k_.inputs[0]); t.links.new(kd.outputs[0], k_.inputs[1]); df = t.nodes.new('ShaderNodeBsdfDiffuse'); df.inputs[0].default_value = (.05,.022,.026,1); mx_ = t.nodes.new('ShaderNodeMixShader'); t.links.new(k_.outputs[0], mx_.inputs[0]); t.links.new(b.outputs[0], mx_.inputs[1]); t.links.new(df.outputs[0], mx_.inputs[2]); t.links.new(mx_.outputs[0], o.inputs[0])
    if tex:
        g = t.nodes.new('ShaderNodeNewGeometry'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1/ech,)*3; mp.inputs['Rotation'].default_value = tourne if isinstance(tourne, tuple) else (0,0,tourne); mp.inputs['Location'].default_value = (.37,.21,0); t.links.new(g.outputs['Position'], mp.inputs[0]); u = mp.outputs[0]
        c = image(t, A+f'tex/{tex}_0_diff_jpg.webp', u)
        if teinte:
            hs = t.nodes.new('ShaderNodeMix'); hs.data_type = 'RGBA'; hs.blend_type = 'MULTIPLY'; hs.inputs[0].default_value = 1; hs.inputs[7].default_value = (*teinte, 1); t.links.new(c, hs.inputs[6]); c = hs.outputs[2]
        t.links.new(c, b.inputs['Base Color']); a = image(t, A+f'tex/{tex}_2_arm_jpg.webp', u, True); sp = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(a, sp.inputs[0]); k = t.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = rough*2; t.links.new(sp.outputs[1], k.inputs[0]); t.links.new(k.outputs[0], b.inputs['Roughness'])
        nm = t.nodes.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = normale; t.links.new(image(t, A+f'tex/{tex}_1_nor_gl_jpg.webp', u, True), nm.inputs[1]); t.links.new(nm.outputs[0], b.inputs['Normal'])
    else:
        b.inputs['Base Color'].default_value = (*coul, 1)
        if veines:   # marbre : veines grises fines et nuages très légers
            g = t.nodes.new('ShaderNodeNewGeometry'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0,0,.6); mp.inputs['Scale'].default_value = (.035,.075,1); mp.inputs['Location'].default_value = (.3,.9,0); t.links.new(g.outputs['Position'], mp.inputs[0]); prev = None
            for e_, larg, f_ in ((1.0,.022,.6),(2.3,.016,.28)):
                ns = t.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = e_; ns.inputs['Detail'].default_value = 7; ns.inputs['Distortion'].default_value = 1.1; t.links.new(mp.outputs[0], ns.inputs['Vector']); a1 = t.nodes.new('ShaderNodeMath'); a1.operation = 'SUBTRACT'; a1.inputs[1].default_value = .5; t.links.new(ns.outputs[0], a1.inputs[0]); a2 = t.nodes.new('ShaderNodeMath'); a2.operation = 'ABSOLUTE'; t.links.new(a1.outputs[0], a2.inputs[0]); mr = t.nodes.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHERSTEP'; mr.inputs[1].default_value = 0; mr.inputs[2].default_value = larg; mr.inputs[3].default_value = f_; mr.inputs[4].default_value = 0; t.links.new(a2.outputs[0], mr.inputs[0]); mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (*coul,1); mx.inputs[7].default_value = (.22,.21,.21,1); t.links.new(mr.outputs[0], mx.inputs[0])
                if prev: t.links.new(prev, mx.inputs[6])
                prev = mx.outputs[2]
            t.links.new(prev, b.inputs['Base Color'])
        if grain:
            ns = t.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 9; ns.inputs['Detail'].default_value = 8; g = t.nodes.new('ShaderNodeNewGeometry'); t.links.new(g.outputs['Position'], ns.inputs['Vector']); bp = t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = grain; bp.inputs['Distance'].default_value = .05; t.links.new(ns.outputs[0], bp.inputs['Height']); t.links.new(bp.outputs[0], b.inputs['Normal'])
    return m
def plan(n, x, y0, y1, m, z=0): return objet(n, [(-x,y0,z),(x,y0,z),(x,y1,z),(-x,y1,z)], [(0,1,2,3)], m, False)
def mur(n, x, y, z1, m, z0=-60): return objet(n, [(-x,y,z0),(x,y,z0),(x,y,z1),(-x,y,z1)], [(0,1,2,3)], m, False)
def cyclo(m, y=34, r=30):
    pr = [(-160,0),(y,0)]+[(y+r*math.sin(a), r-r*math.cos(a)) for a in np.linspace(.03, math.pi/2, 40)]+[(y+r, 190)]; v = []; f = []
    for yy, z in pr: v += [(-160,yy,z),(160,yy,z)]
    for i in range(len(pr)-1): f.append((2*i,2*i+1,2*i+3,2*i+2))
    return objet('cyclo', v, f, m)
def boite(loc, cible, sx, sy, force, col=(1,1,1), fondu=(.25,.25), carreaux=None, camera=False):   # boîte à lumière : centre plus vif, bords qui tombent ; carreaux = croisillons d'une fenêtre
    m, t, o = mat('boite'); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); tc = t.nodes.new('ShaderNodeTexCoord'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(tc.outputs['Generated'], sp.inputs[0]); fac = None
    def op(o_, a, b_):
        q = t.nodes.new('ShaderNodeMath'); q.operation = o_
        for i, x in enumerate((a, b_)):
            if isinstance(x, (int, float)): q.inputs[i].default_value = x
            else: t.links.new(x, q.inputs[i])
        return q.outputs[0]
    fac = 1.
    for ax in (0, 1):
        d = op('ABSOLUTE', op('SUBTRACT', sp.outputs[ax], .5), 0); r = t.nodes.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHERSTEP'; r.inputs[1].default_value = .5; r.inputs[2].default_value = .5-max(fondu[ax], .001); r.inputs[3].default_value = 0; r.inputs[4].default_value = 1; t.links.new(d, r.inputs[0]); fac = op('MULTIPLY', fac, r.outputs[0])
        if carreaux: n = carreaux[ax]; q = op('ABSOLUTE', op('SUBTRACT', op('FRACT', op('MULTIPLY', sp.outputs[ax], n), 0), .5), 0); fac = op('MULTIPLY', fac, op('LESS_THAN', q, .5-.035*n/2))
    ge = t.nodes.new('ShaderNodeNewGeometry'); fac = op('MULTIPLY', fac, op('SUBTRACT', 1., ge.outputs['Backfacing'])); t.links.new(op('MULTIPLY', fac, force), e.inputs[1]); t.links.new(e.outputs[0], o.inputs[0])
    b = objet('boite', [(-sx/2,-sy/2,0),(sx/2,-sy/2,0),(sx/2,sy/2,0),(-sx/2,sy/2,0)], [(0,1,2,3)], m, False); b.location = loc; b.rotation_euler = (Vector(cible)-Vector(loc)).to_track_quat('Z','Y').to_euler(); b.visible_camera = camera; return b
def drapeau(x, y0, y1, z0, z1, c=.01):   # panneau noir hors champ : il dessine le contour du verre
    m, t, o = mat('noir'); b = t.nodes.new('ShaderNodeBsdfDiffuse'); b.inputs[0].default_value = (c,c*.8,c*.7,1); t.links.new(b.outputs[0], o.inputs[0]); q = objet('noir', [(x,y0,z0),(x,y1,z0),(x,y1,z1),(x,y0,z1)], [(0,1,2,3)], m, False); q.visible_camera = False; q.visible_diffuse = False; q.visible_shadow = False
def monde(force, hdr=None, tourne=0, coul=(1,.95,.88)):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree; b = t.nodes['Background']; b.inputs[1].default_value = force; b.inputs[0].default_value = (*coul, 1)
    if hdr: tc = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0,0,math.radians(tourne)); t.links.new(tc.outputs['Generated'], mp.inputs[0]); i = t.nodes.new('ShaderNodeTexEnvironment'); i.image = bpy.data.images.load(hdr); t.links.new(mp.outputs[0], i.inputs[0]); t.links.new(i.outputs[0], b.inputs[0])
def soleil(dir_, force, angle=1.5, col=(1,.86,.68)):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = force; l.angle = math.radians(angle); l.color = col; o = bpy.data.objects.new('s', l); o.rotation_euler = Vector(dir_).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
def drap(y=-60, x=70, z0=.02, z1=90, c=.012, d0=-4, d1=-34):
    mt, t, o = mat('tapis'); g = t.nodes.new('ShaderNodeNewGeometry'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(g.outputs['Position'], sp.inputs[0]); mr = t.nodes.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHERSTEP'
    for i, k in ((1,d0),(2,d1),(3,0),(4,.93)): mr.inputs[i].default_value = k
    t.links.new(sp.outputs[1], mr.inputs[0]); tr = t.nodes.new('ShaderNodeBsdfTransparent'); em = t.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (c,c*.75,c*.65,1); mx = t.nodes.new('ShaderNodeMixShader'); t.links.new(mr.outputs[0], mx.inputs[0]); t.links.new(tr.outputs[0], mx.inputs[1]); t.links.new(em.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o.inputs[0])
    m, t, o = mat('drap'); b = t.nodes.new('ShaderNodeEmission'); b.inputs[0].default_value = (c,c*.75,c*.65,1); b.inputs[1].default_value = 1; t.links.new(b.outputs[0], o.inputs[0]); q = objet('drap', [(-x,y,z0),(x,y,z0),(x,y,z1),(-x,y,z1)], [(0,1,2,3)], m, False); p_ = plan('tapis', x, -170, -4, mt, .02)
    for q in (q, p_): q.visible_camera = False; q.visible_diffuse = False; q.visible_shadow = False
C = (0,0,13); FLOU = 0; OUV = 4.; LOOK, EXPO = 'AgX - Medium High Contrast', 0.
if AMB == 'studio':     # fond crème, grande lumière de fond, panneaux noirs hors champ
    cyclo(surface('fond', (.84,.755,.635), rough=.5, spec=.25)); monde(.30, coul=(1,.95,.88)); EXPO = -.75
    boite((-22,15,62), (0,0,8), 11, 11, 260, (1,.94,.86), (.1,.1)); boite((-34,2,28), C, 16, 40, 11, (1,.96,.90), (.5,.25)); boite((36,-12,20), C, 7, 44, 4, (1,.95,.88), (.5,.25)); boite((0,24,75), (0,60,14), 90, 30, 8, (1,.94,.84), (.4,.4))
    drapeau(-15, 4, 30, 15.5, 44, .03); drapeau(15, 4, 30, 15.5, 44, .03); drap()
elif AMB == 'fenetre':  # lumière du jour d'une vraie fenêtre, table en chêne, mur flou
    plan('table', 120, -160, 44, surface('bois', tex='floor.oak', ech=46, rough=.42, teinte=(.92,.86,.72))); mur('mur', 160, 92, 190, surface('mur', (.80,.71,.58), rough=.9, spec=.1, grain=.25)); monde(.38, A+'hdr/apartment.exr', E('TOUR', 60)); EXPO = -.15
    boite((-22,15,62), (0,0,8), 11, 11, 300, (1,.88,.72), (.1,.1)); boite((-50,2,32), (0,0,14), 34, 48, 9, (1,.95,.86), (.02,.02), (2,3)); FLOU = 1; drap(c=.02)
elif AMB == 'cave':     # table en noyer, lumière chaude venue de derrière, lampes floues au fond
    plan('table', 120, -160, 46, surface('bois', tex='floor.walnut', ech=52, rough=.30, teinte=(1.05,.70,.46))); monde(.17, A+'hdr/interior.exr', E('TOUR', 120)); EXPO = .3
    mur('fond', 200, 150, 190, surface('fond', (.085,.040,.026), rough=.8, spec=.1)); boite((-26,24,30), C, 12, 40, 16, (1,.82,.60), (.5,.25)); boite((30,16,22), C, 5, 40, 11, (1,.75,.50), (.5,.25)); boite((-20,12,62), (0,0,8), 11, 11, 95, (1,.80,.56), (.1,.1)); boite((0,-6,70), C, 40, 40, 1.8, (1,.84,.66), (.4,.4)); boite((0,120,70), (0,150,24), 90, 20, 9, (1,.62,.34), (.4,.4)); FLOU = 1; OUV = 6.; drap()
    m, t, o = mat('lampe'); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (1,.50,.18,1); e.inputs[1].default_value = 5; t.links.new(e.outputs[0], o.inputs[0])
    for x, z, k in ((-7.5,7.5,.42),(-4.6,4.2,.28),(6.9,6.4,.36),(8.8,1.6,.30),(-9.4,-.5,.30),(3.4,10.8,.24),(-2.0,12.6,.30),(9.6,12.2,.34)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=k, location=(x*1.25,140,z)); q = bpy.context.object; q.data.materials.append(m); q.visible_transmission = False
elif AMB == 'bordeaux': # fond du bandeau, contours dessinés par la lumière
    cyclo(surface('fond', (.085,.0062,.0125), rough=.62, spec=.12), 40, 40); monde(.10, coul=(1,.8,.75)); EXPO = .25; boite((-30,16,24), C, 13, 46, 13, (1,.94,.86), (.5,.25)); boite((31,14,22), C, 7, 46, 9, (1,.92,.82), (.5,.25)); boite((0,30,85), (0,72,16), 60, 20, 30, (1,.86,.78), (.4,.4)); boite((-20,12,62), (0,0,8), 11, 11, 120, (1,.92,.84), (.1,.1)); boite((0,0,85), C, 40, 40, 2, (1,.94,.88), (.4,.4)); drap()
elif AMB == 'page':      # couleur unie de l'application, aucun décor
    cyclo(surface('fond', (.80,.775,.735), rough=.6, spec=.15, sol=True), 40, 40); monde(.42, coul=(1,.98,.95)); EXPO = -.55; boite((-22,15,62), (0,0,8), 11, 11, 200, (1,.97,.93), (.1,.1)); boite((-34,2,28), C, 16, 40, 10, (1,.98,.95), (.5,.25)); boite((36,-12,20), C, 7, 44, 4, (1,.97,.93), (.5,.25)); drapeau(-15, 4, 30, 15.5, 44, .03); drapeau(15, 4, 30, 15.5, 44, .03); drap(d0=0, d1=-9)
elif AMB == 'noir':     # laque noire qui reflète le verre, halo doux derrière
    plan('table', 160, -170, 60, surface('laque', (.006,.0055,.0055), rough=.09, spec=.5, sol=True)); m, t, o = mat('halo'); e = t.nodes.new('ShaderNodeEmission'); ge = t.nodes.new('ShaderNodeNewGeometry'); vd = t.nodes.new('ShaderNodeVectorMath'); vd.operation = 'DISTANCE'; vd.inputs[1].default_value = (0,60,5.5); t.links.new(ge.outputs['Position'], vd.inputs[0]); mr = t.nodes.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHERSTEP'; mr.inputs[1].default_value = 19; mr.inputs[2].default_value = 0; mr.inputs[3].default_value = .006; mr.inputs[4].default_value = .15; t.links.new(vd.outputs['Value'], mr.inputs[0]); t.links.new(mr.outputs[0], e.inputs[1]); e.inputs[0].default_value = (1,.76,.58,1); t.links.new(e.outputs[0], o.inputs[0]); mur('fond', 200, 60, 190, m, 0); monde(.02, coul=(1,.9,.8)); EXPO = .1
    boite((-30,16,24), C, 13, 46, 13, (1,.94,.86), (.5,.25)); boite((31,14,22), C, 7, 46, 9, (1,.90,.78), (.5,.25)); boite((-20,12,62), (0,0,8), 11, 11, 130, (1,.90,.78), (.1,.1)); drap()
elif AMB == 'pierre':   # mur de pierre de taille éclairé en biais, dalle de pierre
    m, t, o = mat('pierre'); b = t.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = .9; t.links.new(b.outputs[0], o.inputs[0]); rg = np.random.default_rng(8); z = -30.; i = 0
    ge = t.nodes.new('ShaderNodeNewGeometry'); ns = t.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = .55; ns.inputs['Detail'].default_value = 9; t.links.new(ge.outputs['Position'], ns.inputs['Vector']); cr = t.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .3; cr.color_ramp.elements[0].color = (.22,.165,.115,1); cr.color_ramp.elements[1].position = .72; cr.color_ramp.elements[1].color = (.52,.43,.33,1); t.links.new(ns.outputs[0], cr.inputs[0]); mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; oi = t.nodes.new('ShaderNodeObjectInfo'); mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .62; mr.inputs[4].default_value = 1.1; t.links.new(oi.outputs['Random'], mr.inputs[0]); t.links.new(cr.outputs[0], mx.inputs[6]); t.links.new(mr.outputs[0], mx.inputs[7]); t.links.new(mx.outputs[2], b.inputs['Base Color']); n2 = t.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 1.6; n2.inputs['Detail'].default_value = 12; t.links.new(ge.outputs['Position'], n2.inputs['Vector']); bp = t.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = .5; t.links.new(n2.outputs[0], bp.inputs['Height']); t.links.new(bp.outputs[0], b.inputs['Normal'])
    while z < 34:
        hh = rg.uniform(2.4, 4.4); x = -40-rg.uniform(0, 6)
        while x < 40:
            ll = rg.uniform(3.2, 9.); bpy.ops.mesh.primitive_cube_add(size=1, location=(x+ll/2, 58+rg.normal(0,.12), z+hh/2)); q = bpy.context.object; q.scale = (ll-.3, 4, hh-.3); bpy.ops.object.transform_apply(location=False); bv = q.modifiers.new('b', 'BEVEL'); bv.width = .22; bv.segments = 3; q.data.materials.append(m); q.data.shade_smooth(); x += ll
        z += hh
    mur('joint', 200, 56.25, 190, surface('joint', (.40,.33,.25), rough=1, spec=0, grain=.6)); plan('table', 120, -160, 24, surface('dalle', (.24,.20,.16), rough=.5, spec=.3, grain=.5, sol=True)); monde(.10, A+'hdr/interior.exr', E('TOUR', 120)); EXPO = .1; FLOU = 1; OUV = 4.5
    boite((-26,40,48), (8,58,-4), 12, 12, 120, (1,.80,.58), (.4,.4)); boite((-26,20,30), C, 12, 40, 11, (1,.86,.68), (.5,.25)); boite((30,14,22), C, 6, 40, 8, (1,.82,.62), (.5,.25)); boite((-20,12,62), (0,0,8), 11, 11, 190, (1,.86,.66), (.1,.1)); drap()
elif AMB == 'chai':     # tonneaux empilés, flous, bandes teintées de vin
    bois = surface('douelle', tex='timber.grey-oak', ech=16, rough=.6, teinte=(.50,.34,.21)); fer = surface('cercle', (.05,.047,.045), rough=.35, spec=.6); tache = surface('tache', (.12,.012,.022), rough=.6); fondb = surface('fondb', tex='timber.grey-oak', ech=20, rough=.6, teinte=(.60,.42,.27), tourne=(math.pi/2, .2, 0)); jointf = surface('jointf', (.05,.03,.02), rough=1, spec=0); RB = 4.5; LB = 13.
    pb = lambda y: RB*(1-.17*(2*y/LB)**2)
    def tonneau(x, z, y0, rot):
        ang = np.linspace(0, 2*np.pi, 65)[:-1]
        def anneau(n, ys, dr, m_):
            v = np.concatenate([np.c_[x+(pb(y_)+dr)*np.cos(ang), np.full(64, y0+y_), z+(pb(y_)+dr)*np.sin(ang)] for y_ in ys]); objet(n, v, [(i*64+k, i*64+(k+1)%64, (i+1)*64+(k+1)%64, (i+1)*64+k) for i in range(len(ys)-1) for k in range(64)], m_)
        anneau('t', np.linspace(-LB/2, LB/2, 24), 0, bois)
        for a_, b_ in ((-6.5,-5.7),(-4.7,-4.1),(-2.6,-2.1),(2.1,2.6)): anneau('c', np.linspace(a_, b_, 3), .07, fer)
        anneau('v', np.linspace(-1.1, 1.1, 5), .03, tache); r_ = pb(-LB/2)-.18; v = [(x+r_*math.cos(q), y0-LB/2+.45, z+r_*math.sin(q)) for q in ang]; objet('f', v, [tuple(range(64))], fondb, False)
        aa = (x*7.3+z*3.1)%.5-.25
        for k_ in np.arange(-3, 4)*1.13+.2:
            L_ = math.sqrt(max(r_**2-k_**2, 0)); ca, sa = math.cos(aa), math.sin(aa); objet('j', [(x+u_*ca-w_*sa, y0-LB/2+.42, z+u_*sa+w_*ca) for u_, w_ in ((k_-.05,-L_),(k_+.05,-L_),(k_+.05,L_),(k_-.05,L_))], [(0,1,2,3)], jointf, False)
        bpy.ops.mesh.primitive_torus_add(major_radius=pb(-LB/2)-.06, minor_radius=.17, location=(x, y0-LB/2, z), rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(bois)
    for j in range(-1, 5):
        for i in range(-4, 5): tonneau(i*2*RB*1.01+(j%2)*RB+1.2, -13+j*RB*1.76, 84, 0)
    mur('fond', 200, 110, 190, surface('fond', (.03,.02,.014), rough=1, spec=0)); plan('table', 120, -160, 22, surface('bois', tex='floor.walnut', ech=52, rough=.32, teinte=(1.15,.82,.56))); monde(.13, A+'hdr/interior.exr', E('TOUR', 120)); EXPO = .3; FLOU = 1; OUV = 2.8
    boite((-34,40,50), (0,80,2), 22, 22, 42, (1,.82,.62), (.4,.4)); boite((30,50,26), (6,80,4), 12, 12, 22, (1,.74,.48), (.4,.4)); boite((-26,20,30), C, 12, 40, 13, (1,.86,.68), (.5,.25)); boite((30,14,22), C, 5, 40, 9, (1,.80,.58), (.5,.25)); boite((-20,12,62), (0,0,8), 11, 11, 150, (1,.84,.62), (.1,.1)); drap()
elif AMB == 'vignes':   # coucher de soleil sur les rangs de vigne
    m, t, o = mat('ciel'); e = t.nodes.new('ShaderNodeEmission'); tc = t.nodes.new('ShaderNodeTexCoord'); t.links.new(image(t, '/home/user/rendu/decor/vignes.exr', tc.outputs['UV']), e.inputs[0]); t.links.new(e.outputs[0], o.inputs[0]); e.inputs[1].default_value = 1.05
    lx, lz = 11.9, 51.7; q = objet('decor', [(-lx,92,-29),(lx,92,-29),(lx,92,-29+lz),(-lx,92,-29+lz)], [(0,1,2,3)], m, False); uv = q.data.uv_layers.new(); uv.data.foreach_set('uv', [0,0,1,0,1,1,0,1]); q.visible_shadow = False
    m2, t, o = mat('ciel2'); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (.95,.68,.42,1); e.inputs[1].default_value = .75; t.links.new(e.outputs[0], o.inputs[0]); q = mur('large', 220, 96, 120, m2); q.visible_shadow = False
    plan('table', 120, -160, 22, surface('bois', tex='timber.grey-oak', ech=40, rough=.55, teinte=(.50,.44,.36))); monde(.55, A+'hdr/sunrise.exr', E('TOUR', 200)); EXPO = .0; FLOU = 1; OUV = 3.4
    boite((26,30,30), (0,0,9), 10, 10, 150, (1,.72,.42), (.15,.15)); boite((-34,2,28), C, 16, 40, 6, (1,.92,.84), (.5,.25)); boite((30,16,20), C, 6, 40, 12, (1,.76,.48), (.5,.25)); drap(c=.02)
elif AMB == 'marbre':   # marbre blanc et mur vert sapin
    plan('table', 120, -160, 24, surface('marbre', (.80,.79,.77), rough=.12, spec=.5, sol=True, veines=True)); mur('fond', 200, 70, 190, surface('fond', (.020,.052,.040), rough=.85, spec=.1, grain=.3)); monde(.24, A+'hdr/apartment.exr', E('TOUR', 60)); EXPO = .1; FLOU = 1; OUV = 3.
    boite((-30,40,46), (4,70,6), 26, 26, 20, (1,.93,.82), (.45,.45)); boite((-22,15,62), (0,0,8), 11, 11, 130, (1,.95,.88), (.1,.1)); boite((-34,6,28), C, 15, 40, 10, (1,.96,.90), (.5,.25)); boite((32,12,22), C, 6, 44, 8, (1,.92,.82), (.5,.25)); drap(d0=0, d1=-9)
elif AMB in PHOTOS:     # vraie photo derrière le verre, vraie texture de bois ; lumières réglées sur la photo
    k = PHOTOS[AMB]; dp = A+'photo/'; PH = k.get('photo', AMB); DS = k.get('dessus')
    m, t, o = mat('photo'); e = t.nodes.new('ShaderNodeEmission'); tc = t.nodes.new('ShaderNodeTexCoord'); im1 = image(t, dp+PH+'.png', tc.outputs['UV']); im2 = image(t, dp+PH+'-flou.png', tc.outputs['UV'])
    px = np.array(bpy.data.images.load(dp+PH.rstrip('L')+'-flou.png', check_existing=True).pixels[:]).reshape(-1,4)[:,:3]; px = np.where(px < .04045, px/12.92, ((px+.055)/1.055)**2.4).mean(0); moy = tuple(float(x) for x in px)
    ml = t.nodes.new('ShaderNodeMix'); ml.data_type = 'RGBA'; ml.inputs[0].default_value = .35; ml.inputs[7].default_value = (*moy,1); t.links.new(im2, ml.inputs[6])   # vu à travers le vin : la photo floue, pas une miniature
    lp = t.nodes.new('ShaderNodeLightPath'); gt = t.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 4.5; t.links.new(lp.outputs['Transmission Depth'], gt.inputs[0]); mm = t.nodes.new('ShaderNodeMix'); mm.data_type = 'RGBA'; t.links.new(gt.outputs[0], mm.inputs[0]); t.links.new(im1, mm.inputs[6]); t.links.new(ml.outputs[2], mm.inputs[7]); t.links.new(mm.outputs[2], e.inputs[0]); t.links.new(e.outputs[0], o.inputs[0]); e.inputs[1].default_value = k['gain']
    if DS:   # le ciel vu à travers le bord du verre est retenu, sinon le bord brille comme un néon
        g1 = t.nodes.new('ShaderNodeMath'); g1.operation = 'GREATER_THAN'; g1.inputs[1].default_value = .5; t.links.new(lp.outputs['Transmission Depth'], g1.inputs[0]); dk = t.nodes.new('ShaderNodeMix'); dk.data_type = 'RGBA'; dk.blend_type = 'DARKEN'; t.links.new(g1.outputs[0], dk.inputs[0]); t.links.new(mm.outputs[2], dk.inputs[6]); dk.inputs[7].default_value = (*k.get('bord', (.46,.37,.26)),1); t.links.new(dk.outputs[2], e.inputs[0])
    def attenue(t, e):
        l_ = t.nodes.new('ShaderNodeLightPath'); a_ = t.nodes.new('ShaderNodeMapRange'); a_.inputs[1].default_value = .5; a_.inputs[2].default_value = 1.5; a_.clamp = True; a_.inputs[3].default_value = k['gain']; a_.inputs[4].default_value = k['gain']*k.get('reflet', .12); y_ = t.nodes.new('ShaderNodeMath'); y_.operation = 'MULTIPLY'; y_.inputs[1].default_value = 1; t.links.new(l_.outputs['Glossy Depth'], y_.inputs[0]); a_.inputs[2].default_value = 1.; t.links.new(y_.outputs[0], a_.inputs[0]); t.links.new(a_.outputs[0], e.inputs[1])
    if DS: attenue(t, e)
    lx, z0, yd = (10., -6.8, 36) if DS else (10.6, -15.2, 92); z1 = z0+2*lx/.5645
    if PH == 'couchantL': lx, z1 = 10.993, -6.8+683*20/322
    q = objet('decor', [(-lx,yd,z0),(lx,yd,z0),(lx,yd,z1),(-lx,yd,z1)], [(0,1,2,3)], m, False); uv = q.data.uv_layers.new(); uv.data.foreach_set('uv', [0,0,1,0,1,1,0,1]); q.visible_shadow = False
    m2, t, o = mat('autour'); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*moy,1); e.inputs[1].default_value = k['gain']; t.links.new(e.outputs[0], o.inputs[0]); attenue(t, e) if DS else None; q = mur('large', 160, 94, 90, m2); q.visible_shadow = False
    if not DS:
        m, t, o = mat('table'); b = t.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = k.get('poli', .38); b.inputs['Specular IOR Level'].default_value = .45; g_ = t.nodes.new('ShaderNodeNewGeometry'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1/30, 1/24, 1); mp.inputs['Location'].default_value = (.52, .36, 0); t.links.new(g_.outputs['Position'], mp.inputs[0])
        i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(dp+'bois.png'); i.interpolation = 'Cubic'; i.extension = 'MIRROR'; t.links.new(mp.outputs[0], i.inputs[0]); ga = t.nodes.new('ShaderNodeGamma'); ga.inputs[1].default_value = 1.35; t.links.new(i.outputs[0], ga.inputs[0]); mu = t.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; mu.inputs[7].default_value = (*k['bois'],1); mu.clamp_result = False; t.links.new(ga.outputs[0], mu.inputs[6]); t.links.new(mu.outputs[2], b.inputs['Base Color'])
        bw = t.nodes.new('ShaderNodeRGBToBW'); t.links.new(i.outputs[0], bw.inputs[0]); bp = t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = .12; t.links.new(bw.outputs[0], bp.inputs['Height']); t.links.new(bp.outputs[0], b.inputs['Normal'])
        lp = t.nodes.new('ShaderNodeLightPath'); c1 = t.nodes.new('ShaderNodeMath'); c1.operation = 'LESS_THAN'; c1.inputs[1].default_value = 1.5; t.links.new(lp.outputs['Ray Depth'], c1.inputs[0]); c2 = t.nodes.new('ShaderNodeMath'); c2.operation = 'MULTIPLY'; t.links.new(lp.outputs['Is Glossy Ray'], c2.inputs[0]); t.links.new(c1.outputs[0], c2.inputs[1]); nb = t.nodes.new('ShaderNodeBsdfDiffuse'); nb.inputs[0].default_value = (.03,.015,.016,1); mx = t.nodes.new('ShaderNodeMixShader'); t.links.new(c2.outputs[0], mx.inputs[0]); t.links.new(b.outputs[0], mx.inputs[1]); t.links.new(nb.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o.inputs[0]); plan('table', 120, -160, 22, m)
    else:
        def planche(nom, x0, x1, y0, y1, sens=1, dec=0., ton=1., contour=None, creux=.085, ep=.10):   # une vraie planche : photo du bois, relief calculé, chants adoucis
            hm = np.load(dp+nom+'-h.npy'); Hh, Wh = hm.shape; nx, ny = 620, max(int((y1-y0)*26), 40); X, Y = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(y0, y1, ny)); lu = 16.6; tri = lambda a: 1-abs((a%2)-1); U = tri((X*sens+dec+lu/2)/lu); V = tri((Y-y0)/max(y1-y0, .1)*.998+.001)
            ui = np.clip((U*(Wh-1)).astype(int), 0, Wh-1); vi = np.clip(((1-V)*(Hh-1)).astype(int), 0, Hh-1); Z = creux*hm[vi, ui]; bd = np.minimum(Y-y0, y1-Y); Z = Z-.16*np.clip(1-bd/ep, 0, 1)**2; f = np.arange(nx*ny).reshape(ny, nx); F_ = np.stack([f[:-1,:-1], f[:-1,1:], f[1:,1:], f[1:,:-1]], -1).reshape(-1, 4)
            if contour: cx_, cy_, r_ = contour; g_ = np.hypot(X-cx_, Y-cy_); Z = Z-.12*np.clip(1-(r_-g_)/.18, 0, 1)**2; F_ = F_[(g_.ravel()[F_] < r_).all(1)]
            me = bpy.data.meshes.new('planche'); me.vertices.add(nx*ny); me.vertices.foreach_set('co', np.stack([X, Y, Z-.05], -1).astype(np.float32).ravel()); me.loops.add(F_.size); me.loops.foreach_set('vertex_index', F_.ravel()); me.polygons.add(len(F_)); me.polygons.foreach_set('loop_start', np.arange(len(F_))*4); uv = me.uv_layers.new(); uv.data.foreach_set('uv', np.stack([U, V], -1).reshape(-1, 2)[F_.ravel()].astype(np.float32).ravel()); me.update(); me.shade_smooth()
            m, t, o = mat('planche'); b = t.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Specular IOR Level'].default_value = .45; tc = t.nodes.new('ShaderNodeTexCoord'); c = image(t, dp+nom+'.png', tc.outputs['UV']); mu = t.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; mu.inputs[7].default_value = (*[q*ton for q in k['bois']],1); t.links.new(c, mu.inputs[6]); t.links.new(mu.outputs[2], b.inputs['Base Color'])
            bw = t.nodes.new('ShaderNodeRGBToBW'); t.links.new(c, bw.inputs[0]); mr = t.nodes.new('ShaderNodeMapRange'); p_ = k.get('poli', .46); mr.inputs[1].default_value = .02; mr.inputs[2].default_value = .4; mr.inputs[3].default_value = min(p_*1.6, 1); mr.inputs[4].default_value = p_; t.links.new(bw.outputs[0], mr.inputs[0]); t.links.new(mr.outputs[0], b.inputs['Roughness'])
            lp = t.nodes.new('ShaderNodeLightPath'); c1 = t.nodes.new('ShaderNodeMath'); c1.operation = 'LESS_THAN'; c1.inputs[1].default_value = 1.5; t.links.new(lp.outputs['Ray Depth'], c1.inputs[0]); c2 = t.nodes.new('ShaderNodeMath'); c2.operation = 'MULTIPLY'; t.links.new(lp.outputs['Is Glossy Ray'], c2.inputs[0]); t.links.new(c1.outputs[0], c2.inputs[1]); c1.inputs[1].default_value = E('NBD', 1.5); nb = t.nodes.new('ShaderNodeBsdfDiffuse'); nb.inputs[0].default_value = (.03,.015,.016,1); mx = t.nodes.new('ShaderNodeMixShader'); t.links.new(c2.outputs[0], mx.inputs[0]); t.links.new(b.outputs[0], mx.inputs[1]); t.links.new(nb.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o.inputs[0]); me.materials.append(m); ob = bpy.data.objects.new('planche', me); sc.collection.objects.link(ob)
        plan('dessous', 60, -60, 14, surface('ombre', (.006,.004,.003), rough=1, spec=0), -1.2)
        if DS == 'vieux':
            for i_, (y0_, y1_, n_, s_, d_, to_) in enumerate(((-26,-15.2,'vieux1',-1,3.,.9),(-15.,-4.6,'vieux2',1,1.,1.),(-4.4,6.3,'vieux0',1,-2.5,1.06),(6.5,16.5,'vieux1',1,5.,.92))): planche(n_, -15, 15, y0_, y1_, s_, d_, to_)
        elif DS == 'noyer':
            for y0_, y1_, s_, d_, to_ in ((-32,-14.05,-1,5.,.95),(-14.,3.9,1,0.,1.),(3.95,17.,-1,-4.,.93)): planche('noyer0', -15, 15, y0_, y1_, s_, d_, to_, creux=.018, ep=.06)
        elif DS == 'fut':
            RF = 15.; cy_ = -4.5; y_ = cy_-RF; i_ = 0
            for l_ in (4.2,5.1,4.6,5.4,4.9,4.4,5.2): planche(('gris0','gris1','gris2')[i_%3], -15, 15, y_, min(y_+l_, cy_+RF), (1,-1)[i_%2], (0,4.,-3.,7.,2.,-5.,1.)[i_], (1.,.88,1.08,.94,1.04,.9,1.)[i_], (0,cy_,RF-.05)); y_ += l_+.05; i_ += 1
            rg0 = np.random.default_rng(3); bois_d = [surface(f'douelle{q}', tuple(x*c_ for x in (.20,.125,.075)), rough=.62, spec=.35, grain=1.1) for q, c_ in enumerate((1.,.78,1.2))]; fer = surface('fer', (.10,.085,.075), rough=.42, spec=.6, grain=.25); fer.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .85; an = np.linspace(0, 2*np.pi, 361)[:-1]; pr = ((RF-.02,-.5),(RF-.02,1.05),(RF+.05,1.18),(RF+1.35,1.18),(RF+1.45,1.05),(RF+1.45,-3.)); bo = [(ii*360+q, ii*360+(q+1)%360, (ii+1)*360+(q+1)%360, (ii+1)*360+q) for ii in range(len(pr)-1) for q in range(360)]
            for q_ in range(40):   # les douelles qui dépassent tout autour, avec leurs joints
                aa = np.linspace(q_*2*np.pi/40+.0035, (q_+1)*2*np.pi/40-.0035, 14); ec = rg0.uniform(-.05,.05); P_ = np.concatenate([np.c_[r_*np.cos(aa), cy_+r_*np.sin(aa), np.full(14, z_+ec*(z_ > 0))] for r_, z_ in pr]); q = objet('douelle', P_, [(ii*14+w_, ii*14+w_+1, (ii+1)*14+w_+1, (ii+1)*14+w_) for ii in range(len(pr)-1) for w_ in range(13)], bois_d[q_%3], False)
            pr = ((RF+1.45,.75),(RF+1.62,.72),(RF+1.75,-3.)); objet('cercle', np.concatenate([np.c_[r_*np.cos(an), cy_+r_*np.sin(an), np.full(360, z_)] for r_, z_ in pr]), bo[:720], fer)
        q = boite((24,78,27), (0,0,2), 9, 9, k['soleil'], (1,.60,.27), (.5,.5)); q.visible_transmission = False; rg = np.random.default_rng(5); mf, t, o = mat('feuille'); b = t.nodes.new('ShaderNodeBsdfDiffuse'); b.inputs[0].default_value = (.02,.02,.01,1); t.links.new(b.outputs[0], o.inputs[0])
        for _ in range(26):   # quelques feuilles hors champ : le soleil arrive par taches, comme dans une vigne
            tt = rg.uniform(.45,.62); px_, py_ = rg.uniform(-13,13), rg.uniform(-16,14); c0 = np.array([px_+(24-px_)*tt, py_+(78-py_)*tt, 27*tt]); a1 = rg.uniform(0, 6.28); e1 = np.array([math.cos(a1), .3, math.sin(a1)])*rg.uniform(.8,1.7); e2 = np.array([-math.sin(a1), .3, math.cos(a1)])*rg.uniform(.8,1.7); q = objet('feuille', [c0+e1, c0+e2, c0-e1, c0-e2], [(0,1,2,3)], mf, False); q.visible_camera = False; q.visible_glossy = False; q.visible_transmission = False
    monde(k['monde'], A+'hdr/'+k.get('hdr','interior')+'.exr', E('TOUR', k.get('tour',120))); EXPO = k.get('expo', 0); FLOU = 1; OUV = k.get('ouv', 2.2)
    cg, cd, ch = k['g'], k['d'], k['h']; q1 = boite((-26,20,30), C, 10, 40, cg[0], cg[1], (.5,.25)); q2 = boite((30,16,22), C, 5, 40, cd[0], cd[1], (.5,.25)); q2.visible_transmission = q1.visible_transmission = not DS; boite(k.get('ph',(-20,12,62)), (0,0,8), 11, 11, ch[0], ch[1], (.12,.12)) if ch[0] else None; drap(c=k.get('drap',.012)) if E('DRAP', 1) else None
if AMB in PHOTOS and PHOTOS[AMB].get('dessus'):   # le soleil traverse le verre (ombre claire) et le vin (ombre rouge)
    for n_, cc in (('verre',(.93,.92,.90)),('vin',(.42,.03,.05))):
        t = bpy.data.materials[n_].node_tree; o = next(x for x in t.nodes if x.type == 'OUTPUT_MATERIAL'); g_ = o.inputs['Surface'].links[0].from_socket; tr = t.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (*cc,1); lp = t.nodes.new('ShaderNodeLightPath'); mx = t.nodes.new('ShaderNodeMixShader'); t.links.new(lp.outputs['Is Shadow Ray'], mx.inputs[0]); t.links.new(g_, mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o.inputs['Surface'])
# --- appareil photo : même point de vue que l'animation
DIST, ELEV = 320, math.radians(10); cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
co.location = (0, -DIST*math.cos(ELEV), 13.6+DIST*math.sin(ELEV)); cam.clip_end = 3000; co.rotation_euler = (Vector((0,0,13.6))-co.location).to_track_quat('-Z','Y').to_euler(); cam.sensor_fit = 'HORIZONTAL'; cam.sensor_width = 36; cam.lens = 36/(2*math.tan(math.atan(7.9*LP/402/DIST))); cam.shift_y = (38+(HP-874)/2)/LP
if FLOU: cam.dof.use_dof = True; cam.dof.focus_distance = DIST; cam.dof.aperture_fstop = cam.lens*.001/OUV   # diaphragme : ouverture de OUV cm
sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = S; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 24; c.transmission_bounces = 24; c.glossy_bounces = 10; c.diffuse_bounces = 3; c.transparent_max_bounces = 8
c.caustics_refractive = True; c.caustics_reflective = True; c.blur_glossy = .3; c.sample_clamp_indirect = 12; c.use_adaptive_sampling = True; c.adaptive_threshold = .015; c.seed = 3
sc.render.resolution_x = W; sc.render.resolution_y = H; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = LOOK; sc.view_settings.exposure = E('EXPO', EXPO); im_ = sc.render.image_settings; im_.file_format = 'OPEN_EXR'; im_.color_depth = '16'; im_.exr_codec = 'ZIP'; os.makedirs(OUT, exist_ok=True); open(OUT+'/expo','w').write(str(E('EXPO', EXPO))); sc.render.use_persistent_data = True
if len(sys.argv) > 6: sc.render.use_border = True; sc.render.use_crop_to_border = True; sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = [float(x) for x in sys.argv[6].split(',')]
for fr in [float(x) for x in sys.argv[5].split(',')]:
    t0 = time.time(); build(fr/FPS); sc.render.filepath = f'{OUT}/{round(fr*10):04d}.exr'; bpy.ops.render.render(write_still=True); print('FR', fr, round(time.time()-t0, 1), flush=True)
