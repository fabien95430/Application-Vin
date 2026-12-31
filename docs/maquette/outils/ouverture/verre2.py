# Verre et vin de l'ouverture, version réaliste. python verre2.py LARGEUR HAUTEUR ECHANTILLONS SORTIE images [zone]
import bpy, bmesh, math, sys, time, numpy as np
from mathutils import Vector
W, H, S, OUT = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
FR = [float(x) for x in sys.argv[5].split(',')]
if len(FR) == 3 and FR[2] < 0: FR = list(np.arange(FR[0], FR[1], -FR[2]))
import os; DIST, ELEV = float(os.environ.get('DIST', 320)), math.radians(float(os.environ.get('ELEV', 10))); CAM = (0, -DIST*math.cos(ELEV), 13.6+DIST*math.sin(ELEV))   # point de vue : de loin, le bord, le vin et le pied s'ouvrent presque pareil
FPS = 24; ROUGE = .16; VOILE = 1.; CLAIR = .4; BORD = .06
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
N = 160

def nmat(n):
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    return m, t, t.nodes.new('ShaderNodeOutputMaterial')
def mesh(n, v, f, m, smooth=True):
    me = bpy.data.meshes.new(n); me.from_pydata([tuple(map(float, p)) for p in v], [], f); me.update()
    if smooth: me.shade_smooth()
    o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); me.materials.append(m); return o
def fix(o, d=.0008, oriente=True):   # oriente=False : garder le sens des faces d'origine (le calcul automatique se trompe sur un volume ouvert)
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=d)
    if oriente: bmesh.ops.recalc_face_normals(b, faces=b.faces)
    b.to_mesh(o.data); b.free()
def spline(p, n):
    p = np.array(p, float); P = np.vstack([2*p[0]-p[1], p, 2*p[-1]-p[-2]]); out = []
    for i in range(len(p)-1):
        a, b, c, d = P[i:i+4]
        # centripète : pas de bosse quand les points sont inégaux
        t0 = 0; t1 = t0+np.linalg.norm(b-a)**.5; t2 = t1+np.linalg.norm(c-b)**.5; t3 = t2+np.linalg.norm(d-c)**.5
        for t in np.linspace(t1, t2, n, endpoint=False):
            A1=(t1-t)/(t1-t0)*a+(t-t0)/(t1-t0)*b; A2=(t2-t)/(t2-t1)*b+(t-t1)/(t2-t1)*c; A3=(t3-t)/(t3-t2)*c+(t-t2)/(t3-t2)*d
            B1=(t2-t)/(t2-t0)*A1+(t-t0)/(t2-t0)*A2; B2=(t3-t)/(t3-t1)*A2+(t-t1)/(t3-t1)*A3
            out.append((t2-t)/(t2-t1)*B1+(t-t1)/(t2-t1)*B2)
    out.append(p[-1]); return np.array(out)

# --- verre à bordeaux : paroi fine, buvant arrondi, jambe étirée, pied légèrement bombé
Z = 21.6
inner = spline([(.001,9.62),(.9,9.74),(2.1,10.35),(3.25,11.6),(3.98,13.2),(4.18,14.9),(4.02,16.9),(3.66,19.2),(3.30,Z-.03)], 14)
nrm = np.gradient(inner, axis=0); nrm = np.c_[nrm[:,1], -nrm[:,0]]/np.hypot(nrm[:,0], nrm[:,1])[:,None]
ep = np.interp(inner[:,1], [9.62, 10.6, 13, 18, Z], [.26, .12, .075, .058, .052])
ext = inner+nrm*ep[:,None]
ext = ext[ext[:,1] > 9.95][::-1]
lip = [(3.30+.026+.030*math.cos(a), Z-.03+.030*math.sin(a)) for a in np.linspace(math.pi*.9, .1*math.pi, 7)]
bas = spline([tuple(ext[-1]), (1.15,9.52), (.52,9.02), (.27,8.1), (.205,6.4), (.20,4.4), (.235,2.4), (.40,1.25), (.95,.66), (2.1,.36), (3.35,.17), (3.62,.105)], 9)
prof = np.vstack([inner, lip, ext[:-1], bas, [(3.655,.07),(3.64,.03),(3.58,.005),(3.2,.0),(2.2,.10),(.9,.17),(.001,.19)]])
def revolve(p):
    a = np.arange(N)*2*np.pi/N; v = np.concatenate([np.c_[r*np.cos(a), r*np.sin(a), np.full(N, z)] for r, z in p])
    f = [(i*N+k, (i+1)*N+k, (i+1)*N+(k+1)%N, i*N+(k+1)%N) for i in range(len(p)-1) for k in range(N)]
    return v, f
def verre_mat(n, ior, teinte_ombre, bord=.25, volume=None, reflet=None):
    m, t, o = nmat(n); g = t.nodes.new('ShaderNodeBsdfGlass' if reflet is None else 'ShaderNodeBsdfRefraction'); g.inputs['IOR'].default_value = ior; g.inputs['Roughness'].default_value = 0; g.inputs['Color'].default_value = (1,1,1,1)
    if reflet is not None:
        fr = t.nodes.new('ShaderNodeFresnel'); fr.inputs['IOR'].default_value = ior; ge = t.nodes.new('ShaderNodeNewGeometry'); k = t.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'
        mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value = reflet; mr.inputs[4].default_value = 1; t.links.new(ge.outputs['Backfacing'], mr.inputs[0]); t.links.new(fr.outputs[0], k.inputs[0]); t.links.new(mr.outputs[0], k.inputs[1])
        gl = t.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0; gl.inputs['Color'].default_value = (1,.50,.46,1) if reflet < 1 else (1,.86,.82,1); mm = t.nodes.new('ShaderNodeMixShader'); t.links.new(k.outputs[0], mm.inputs[0]); t.links.new(g.outputs[0], mm.inputs[1]); t.links.new(gl.outputs[0], mm.inputs[2]); g = mm
    tr = t.nodes.new('ShaderNodeBsdfTransparent'); lw = t.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .17
    mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (*teinte_ombre, 1); mx.inputs[7].default_value = (*[c*bord for c in teinte_ombre], 1)
    t.links.new(lw.outputs['Facing'], mx.inputs[0]); t.links.new(mx.outputs[2], tr.inputs[0])
    lp = t.nodes.new('ShaderNodeLightPath'); s = t.nodes.new('ShaderNodeMixShader'); t.links.new(lp.outputs['Is Shadow Ray'], s.inputs[0]); t.links.new(g.outputs[0], s.inputs[1]); t.links.new(tr.outputs[0], s.inputs[2]); t.links.new(s.outputs[0], o.inputs['Surface'])
    if n == 'verre':
        ge = t.nodes.new('ShaderNodeNewGeometry'); a = t.nodes.new('ShaderNodeSeparateXYZ'); i = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(ge.outputs['Position'], a.inputs[0]); t.links.new(ge.outputs['Incoming'], i.inputs[0])
        def op(o_, x, y):
            q = t.nodes.new('ShaderNodeMath'); q.operation = o_
            for j, z in enumerate((x, y)):
                if isinstance(z, (int, float)): q.inputs[j].default_value = z
                else: t.links.new(z, q.inputs[j])
            return q.outputs[0]
        oz = op('ADD', a.outputs[2], op('MULTIPLY', i.outputs[2], lp.outputs['Ray Length'])); k = op('MULTIPLY', op('MULTIPLY', op('LESS_THAN', a.outputs[2], 9.), op('GREATER_THAN', oz, 9.55)), op('MULTIPLY', lp.outputs['Is Glossy Ray'], lp.outputs['Is Glossy Ray']))
        PIED = t.nodes.new('ShaderNodeValue'); PIED.name = 'PIED'; k = op('MULTIPLY', k, PIED.outputs[0]); no = t.nodes.new('ShaderNodeEmission'); no.inputs[0].default_value = (.25,.03,.045,1); no.inputs[1].default_value = 1
        m2 = t.nodes.new('ShaderNodeMixShader'); t.links.new(k, m2.inputs[0]); t.links.new(s.outputs[0], m2.inputs[1]); t.links.new(no.outputs[0], m2.inputs[2]); pz = t.nodes.new('ShaderNodeMapRange'); pz.interpolation_type = 'SMOOTHSTEP'; t.links.new(a.outputs[2], pz.inputs[0])
        for j, x in ((1,1.5),(2,.55),(3,0),(4,CLAIR)): pz.inputs[j].default_value = x
        ra = op('SQRT', op('ADD', op('MULTIPLY', a.outputs[0], a.outputs[0]), op('MULTIPLY', a.outputs[1], a.outputs[1])), 0)
        pr_ = t.nodes.new('ShaderNodeMapRange'); pr_.interpolation_type = 'SMOOTHSTEP'; t.links.new(ra, pr_.inputs[0])
        for j, x in ((1,3.35),(2,3.62),(3,1),(4,.25)): pr_.inputs[j].default_value = x
        cl = t.nodes.new('ShaderNodeBsdfTransparent'); cl.inputs[0].default_value = (.975,.97,.96,1); m3 = t.nodes.new('ShaderNodeMixShader'); t.links.new(op('MULTIPLY', pz.outputs[0], pr_.outputs[0]), m3.inputs[0]); t.links.new(m2.outputs[0], m3.inputs[1]); t.links.new(cl.outputs[0], m3.inputs[2]); t.links.new(m3.outputs[0], o.inputs['Surface'])
    if volume:
        v = t.nodes.new('ShaderNodeVolumeAbsorption'); v.inputs['Color'].default_value = (*volume[0], 1); v.inputs['Density'].default_value = volume[1]
        t.links.new(v.outputs[0], o.inputs['Volume'])
    return m
glass = verre_mat('verre', 1.50, (.985,.98,.97), .30)
import os; ROBES = {'grenat': ((.75,.05,.085), 2.0), 'rubis': ((.80,.03,.07), 1.6), 'tuile': ((.76,.075,.045), 1.9)}   # absorption de la lumière
VIN = ROBES[os.environ.get('ROBE', 'grenat')]; REFLET = .07
vin = verre_mat('vin', 1.345, (.60,.15,.16), .8, VIN, REFLET)
jetm = verre_mat('jet', 1.345, (.7,.2,.22), .8, ((.66,.015,.035), 13.0), 2.2)
v, f = revolve(prof); g = mesh('glass', v, f, glass); fix(g)

# --- décor : fond continu crème, table légèrement satinée
m, t, o = nmat('decor'); b = t.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (.80,.735,.645,1); b.inputs['Roughness'].default_value = .38; b.inputs['Specular IOR Level'].default_value = .28; 
# vue dans les reflets, la table s'assombrit vers l'avant : pas de voile clair devant le vin
tc = t.nodes.new('ShaderNodeNewGeometry'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(tc.outputs['Position'], sp.inputs[0]); mr = t.nodes.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'
for i, x in ((1,-1.5),(2,-9),(3,0),(4,1)): mr.inputs[i].default_value = x
t.links.new(sp.outputs[1], mr.inputs[0]); lp = t.nodes.new('ShaderNodeLightPath'); q = t.nodes.new('ShaderNodeMath'); q.operation = 'SUBTRACT'; q.inputs[0].default_value = 1; t.links.new(lp.outputs['Is Camera Ray'], q.inputs[1])
k = t.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; t.links.new(q.outputs[0], k.inputs[0]); t.links.new(mr.outputs[0], k.inputs[1]); nr = t.nodes.new('ShaderNodeBsdfDiffuse'); nr.inputs[0].default_value = (.04,.02,.015,1); SOMBRE = nr.inputs[0]
# les reflets partis d'une paroi mouillée (origine du rayon sous le niveau du vin) ne voient pas la table claire : pas de voile gris sur le vin
def op(o, a, b):
    n = t.nodes.new('ShaderNodeMath'); n.operation = o
    for i, x in enumerate((a, b)):
        if isinstance(x, (int, float)): n.inputs[i].default_value = x
        else: t.links.new(x, n.inputs[i])
    return n.outputs[0]
si = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(tc.outputs['Incoming'], si.inputs[0]); rl = lp.outputs['Ray Length']
ox, oy, oz = [op('ADD', sp.outputs[i], op('MULTIPLY', si.outputs[i], rl)) for i in range(3)]
NIVEAU = t.nodes.new('ShaderNodeValue'); ray = op('SQRT', op('ADD', op('MULTIPLY', ox, ox), op('MULTIPLY', oy, oy)), 0)
RAYON = t.nodes.new('ShaderNodeValue'); yv = op('ADD', oy, op('DIVIDE', op('SUBTRACT', oz, NIVEAU.outputs[0]), (CAM[2]-14.)/-CAM[1]))   # à travers la paroi avant, l'œil tombe-t-il sur la surface du vin ?
vue = op('MULTIPLY', op('LESS_THAN', op('ADD', op('MULTIPLY', ox, ox), op('MULTIPLY', yv, yv)), RAYON.outputs[0]), op('GREATER_THAN', RAYON.outputs[0], 0))
mouille = op('MULTIPLY', op('MULTIPLY', op('GREATER_THAN', oz, 9.55), op('MAXIMUM', vue, op('LESS_THAN', oz, NIVEAU.outputs[0]))), op('MULTIPLY', op('LESS_THAN', ray, 5.), lp.outputs['Is Glossy Ray']))
fin = op('MAXIMUM', k.outputs[0], op('MULTIPLY', mouille, VOILE))
mx = t.nodes.new('ShaderNodeMixShader'); t.links.new(fin, mx.inputs[0]); t.links.new(b.outputs[0], mx.inputs[1]); t.links.new(nr.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o.inputs[0])
pr = [(-90,0),(26,0)]+[(26+26*math.sin(a), 26-26*math.cos(a)) for a in np.linspace(.04, math.pi/2, 30)]+[(52,110)]
v = []; f = []
for y, z in pr: v += [(-110,y,z),(110,y,z)]
for i in range(len(pr)-1): f.append((2*i,2*i+1,2*i+3,2*i+2))
mesh('decor', v, f, m)

# --- lumières. Les boîtes lumineuses ont des bords fondus : reflets longs et doux sur le verre
def area(loc, cible, sx, sy, p, col=(1,.95,.88), spec=True):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy; l.energy = p; l.color = col
    o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(cible)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
    if not spec: o.visible_glossy = False; o.visible_transmission = False
    return o
def boite(loc, cible, sx, sy, force, col=(1,.96,.9), fondu=.35):
    m, t, o = nmat('b'); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1)
    tc = t.nodes.new('ShaderNodeTexCoord'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(tc.outputs['Generated'], sp.inputs[0]); fac = None
    for ax in (0, 1):
        s = t.nodes.new('ShaderNodeMath'); s.operation = 'SUBTRACT'; s.inputs[1].default_value = .5; t.links.new(sp.outputs[ax], s.inputs[0])
        a = t.nodes.new('ShaderNodeMath'); a.operation = 'ABSOLUTE'; t.links.new(s.outputs[0], a.inputs[0])
        r = t.nodes.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs[1].default_value = .5; r.inputs[2].default_value = .5-fondu*(.5 if ax else 1); r.inputs[3].default_value = 0; r.inputs[4].default_value = 1; t.links.new(a.outputs[0], r.inputs[0])
        if fac is None: fac = r.outputs[0]
        else:
            q = t.nodes.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; t.links.new(fac, q.inputs[0]); t.links.new(r.outputs[0], q.inputs[1]); fac = q.outputs[0]
    k = t.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = force; t.links.new(fac, k.inputs[0]); t.links.new(k.outputs[0], e.inputs[1])
    tr = t.nodes.new('ShaderNodeBsdfTransparent'); mx = t.nodes.new('ShaderNodeMixShader'); t.links.new(fac, mx.inputs[0]); t.links.new(tr.outputs[0], mx.inputs[1]); t.links.new(e.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o.inputs[0])
    ob = mesh('b', [(-sx/2,-sy/2,0),(sx/2,-sy/2,0),(sx/2,sy/2,0),(-sx/2,sy/2,0)], [(0,1,2,3)], m, False)
    ob.location = loc; ob.rotation_euler = (Vector(cible)-Vector(loc)).to_track_quat('Z','Y').to_euler(); ob.visible_camera = False; ob.visible_diffuse = False; ob.visible_shadow = False; ob.visible_transmission = True
    return ob
C = (0,0,14)
boite((-30,-24,27), C, 13, 40, 6.5)                      # fenêtre à gauche
boite((34,-10,22), C, 6, 34, 3.2, (1,.93,.84))            # liseré à droite
def carte(phi, z, dist, sx, sy, force):   # lueur posée sur la paroi à la hauteur z : boîte placée dans la direction du reflet
    k = np.argmin(abs(ext[:,1]-z)); d = np.gradient(ext, axis=0)[k]; nr_, nz_ = np.array([-d[1], d[0]])/np.hypot(*d); ph = math.radians(phi)
    if nr_ < 0: nr_, nz_ = -nr_, -nz_
    P = Vector((ext[k,0]*math.cos(ph), ext[k,0]*math.sin(ph), float(z))); n = Vector((nr_*math.cos(ph), nr_*math.sin(ph), nz_)); v = (P-Vector(CAM)).normalized(); q = v-2*v.dot(n)*n
    b = boite(tuple(P+q*dist), tuple(P), sx, sy, force); b.visible_transmission = False; return b
area((-19,-7,54), (2,2,2), 7, 7, 21000, (1,.95,.88), False)   # lumière principale, ombre vers la droite
area((0,-30,70), (0,20,0), 70, 50, 9500, (1,.965,.92), False)
area((0,30,58), (0,52,18), 46, 26, 12500, (1,.945,.86), False)      # halo du fond, derrière le verre
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.92,.85,.76,1); w.node_tree.nodes['Background'].inputs[1].default_value = .30
lp = w.node_tree.nodes.new('ShaderNodeLightPath'); mr = w.node_tree.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .04; mr.inputs[4].default_value = .30; w.node_tree.links.new(lp.outputs['Is Diffuse Ray'], mr.inputs[0]); w.node_tree.links.new(mr.outputs[0], w.node_tree.nodes['Background'].inputs[1])
# panneaux sombres hors champ : ils dessinent le contour du verre
m, t, o = nmat('noir'); b = t.nodes.new('ShaderNodeBsdfDiffuse'); b.inputs[0].default_value = (.20,.13,.10,1); t.links.new(b.outputs[0], o.inputs[0])
for x in (-22, 22):
    for z0, z1 in ((20, 46),):
        q = mesh('k', [(x,2,z0),(x,30,z0),(x,30,z1),(x,2,z1)], [(0,1,2,3)], m, False); q.visible_camera = False; q.visible_diffuse = False; q.visible_shadow = False

cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
co.location = CAM; cam.clip_end = 2000; co.rotation_euler = (Vector((0,0,13.6))-co.location).to_track_quat('-Z','Y').to_euler()
cam.sensor_fit = 'HORIZONTAL'; cam.sensor_width = 36; cam.lens = 36/(2*math.tan(math.atan(7.9/DIST)))

# --- écoulement
zi = np.linspace(9.63, 21, 1200); ri = np.interp(zi, inner[:,1], inner[:,0]); vol = np.r_[0, np.cumsum(np.pi*ri[1:]**2*np.diff(zi))]
T0, T1 = .30, 2.55; HF = 14.25; VF = np.interp(HF, zi, vol)
sm = lambda a, b, x: (lambda u: u*u*(3-2*u))(min(max((x-a)/(b-a), 0), 1))
def level(t):
    u = min(max((t-T0)/(T1-T0), 0), 1); return float(np.interp(VF*u, vol, zi))
def IMP(t, h): return (.42+.05*math.sin(3.1*t), -.10+.04*math.cos(2.7*t))
def surf(x, y, t, h):
    R = np.interp(h, zi, ri); on = sm(T0, T0+.35, t); off = math.exp(-max(t-T1, 0)*2.6); A = on*min(R/3.4, 1)*off
    px, py = IMP(t, h); d = np.hypot(x-px, y-py); z = A*.10*np.sin(1.57*x/R)*math.sin(7.6*t)+A*.05*np.sin(1.57*y/R)*math.cos(6.9*t+1)
    z = z+A*.085*np.exp(-d*.42)*np.cos(4.6*d-19*t)+A*.018*np.sin(2.6*x+1.3*y+9*t)*np.sin(2.1*y-1.1*x-7*t)
    p = sm(T0, T0+.15, t)*(1-sm(T1-.05, T1+.15, t)); z = z+p*(-.20*np.exp(-(d/.40)**2)+.11*np.exp(-((d-.62)/.22)**2)); return z
lueur = bpy.data.lights.new('l', 'SPOT'); lueur.color = (1,.09,.09); lueur.spot_size = math.radians(16); lueur.spot_blend = 1; lueur.shadow_soft_size = .5; lo = bpy.data.objects.new('l', lueur); lo.location = (5.4,1.6,26); lo.visible_glossy = False; lo.visible_transmission = False; sc.collection.objects.link(lo)
def build(t):
    u = min(max((t-T0)/(T1-T0)*2.5, 0), 1); SOMBRE.default_value = (.05+ROUGE*u, .025, .02+.018*u, 1)   # le vin colore ce qu'on voit à travers lui
    lueur.energy = 3000*min(max((t-T0)/(T1-T0), 0), 1)   # lumière rouge filtrée par le vin, posée sur la table
    for n in ('wine', 'jet'):
        o = bpy.data.objects.get(n)
        if o: me = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    h = level(t); NIVEAU.outputs[0].default_value = h+BORD; RAYON.outputs[0].default_value = float(np.interp(h, zi, ri))**2 if h > 9.72 else 0; glass.node_tree.nodes['PIED'].outputs[0].default_value = float(h > 9.72); th = np.arange(N)*2*np.pi/N
    if h > 9.72:
        nz, nr = 60, 70; v = []; R = np.interp(h, zi, ri)
        top = np.maximum(h+surf(R*np.cos(th), R*np.sin(th), t, h)+.11, 9.68)     # le vin remonte un peu contre la paroi
        for i in range(nz+1):
            z = 9.622+(top-9.622)*(i/nz)**.8; r = np.interp(z, inner[:,1], inner[:,0])+.02; v.append(np.c_[r*np.cos(th), r*np.sin(th), z])
        rt = np.interp(top, inner[:,1], inner[:,0])+.02
        for j in range(1, nr+1):
            q = 1-(j/nr)**1.6*.9985; x = rt*q*np.cos(th); y = rt*q*np.sin(th); z = np.maximum(h+surf(x, y, t, h)+.11*np.exp(-(1-q)*rt/.11), 9.66); v.append(np.c_[x, y, z])
        v = np.concatenate(v); f = [(i*N+k, i*N+(k+1)%N, (i+1)*N+(k+1)%N, (i+1)*N+k) for i in range(nz+nr) for k in range(N)]
        fix(mesh('wine', v, f, vin), .0004, False)
    G = 380; V0 = 95; Zh = 38                                                          # chute du filet
    chute = lambda s: V0*s+.5*G*s*s
    head = Zh-chute(max(t, 0)) if t < T0+.05 else -99; tail = Zh+1 if t < T1-.16 else Zh-chute(t-T1+.16)
    px, py = IMP(t, h); bot = max(head, h-.12 if h > 9.72 else 9.70)
    if tail-bot > .3:
        n, M = 220, 40; v = []; a = np.arange(M)*2*np.pi/M
        for i in range(n+1):
            z = bot+(tail-bot)*i/n; r = .245/(1+(Zh-z)*.030)**.5
            r *= 1+.05*math.sin(z*.85+t*23)+.022*math.sin(z*2.3+t*39); r *= min(1, ((tail-z)/2.2+.001)**.6)
            if head > 9.7: r *= min(1, ((z-bot)/.7+.001)**.5)
            else: r *= 1+.9*math.exp(-(z-bot)/.13)
            k = min(1, (z-bot)/5); cx = px+.045*math.sin(z*.33+t*9)*k+((z-bot)/30)**2*.35; cy = py+.04*math.cos(z*.4+t*8)*k; el = 1+.13*np.cos(2*a+z*.45+t*6)
            v.append(np.c_[cx+r*el*np.cos(a), cy+r*el*np.sin(a), np.full(M, z)])
        v = np.concatenate(v); f = [(i*M+k, i*M+(k+1)%M, (i+1)*M+(k+1)%M, (i+1)*M+k) for i in range(n) for k in range(M)]
        f += [tuple(range(M))[::-1], tuple(n*M+k for k in range(M))]; mesh('jet', v, f, jetm)
sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = S; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
c.max_bounces = 16; c.transmission_bounces = 16; c.glossy_bounces = 6; c.transparent_max_bounces = 16; c.diffuse_bounces = 2; c.caustics_refractive = False; c.caustics_reflective = False; c.sample_clamp_indirect = 6
c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.seed = 3; sc.render.use_persistent_data = True
if len(sys.argv) > 6:
    q = [float(a) for a in sys.argv[6].split(',')]; sc.render.use_border = True; sc.render.use_crop_to_border = True; sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = q
sc.render.resolution_x = W; sc.render.resolution_y = H; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'
for fr in FR:
    s = time.time(); build(fr/FPS); sc.render.filepath = f'{OUT}/{int(fr):03d}.png'; bpy.ops.render.render(write_still=True); print('FR', fr, round(time.time()-s, 1), flush=True)
