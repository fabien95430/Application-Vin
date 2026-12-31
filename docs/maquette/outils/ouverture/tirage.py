# Tirage : de la lumière calculée à la photo (exposition, courbe, rouges, grain léger). python tirage.py entree.exr sortie.png [expo] [contraste]
import bpy, sys, numpy as np, os
from PIL import Image
def lit(p):
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)[::-1, :, :3].copy()
def tire(a, expo=0., noir=.004, sat=1.06, chaud=(1.,1.,1.), epaule=.72, grain=0.):
    x = np.maximum(a*2**expo*np.array(chaud, np.float32)-noir, 0); l = x.max(-1, keepdims=True)
    f = lambda v: np.where(v < epaule, v, epaule+(1-epaule)*(1-np.exp(-(v-epaule)/(1-epaule))))   # linéaire puis épaule douce : pas de blanc brûlé d'un coup
    y = f(x)*.6+x*(f(l)/np.maximum(l, 1e-6))*.4; g = (y*np.array([.2126,.7152,.0722])).sum(-1, keepdims=True); y = np.clip(g+(y-g)*sat, 0, 1)
    s = np.where(y <= .0031308, 12.92*y, 1.055*y**(1/2.4)-.055); s = s+(s*(1-s)*(2*s-1))*.18   # contraste léger
    r = np.clip((s[...,0]-np.maximum(s[...,1], s[...,2]))/np.maximum(s[...,0], .05)*2.6-.7, 0, 1); s[...,1] *= 1-.35*r; s[...,2] = s[...,2]*(1-.2*r)+.10*r*s[...,0]   # rouge vin plutôt qu'orangé
    if grain: s = s+np.random.default_rng(2).normal(0, grain, s.shape[:2])[...,None]*(1-abs(2*s-1))**.5
    return Image.fromarray((np.clip(s, 0, 1)*255+.5).astype('uint8'))
if __name__ == '__main__':
    p, o = sys.argv[1:3]; e = float(open(p+'.expo').read()) if os.path.exists(p+'.expo') else 0; e += float(sys.argv[3]) if len(sys.argv) > 3 else 0; tire(lit(p), e).save(o)
