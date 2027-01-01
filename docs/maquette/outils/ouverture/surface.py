# Surface du vin : le calcul 3D la rend grise, car elle reflète le ciel. Ici elle prend la couleur du vin ; reflets, ronds et gouttes restent.
# python surface.py app/interface/img/ouverture   (une seule fois, après assemble.py : reprend plein.webp et images.bin sur place)
import sys, io, struct, numpy as np
from PIL import Image
D = sys.argv[1]
CX, CY, RX, RY = 459.4, 1167, 213.5, 37   # ellipse de la surface, en pixels de plein.webp
COIN = (220, 916)                          # place des images de la goutte dans plein.webp
lisse = lambda a, b, x: (lambda u: u*u*(3-2*u))(np.clip((x-a)/(b-a), 0, 1))
def teinte(im, x0=0, y0=0):
    alpha = im.getchannel('A') if im.mode == 'RGBA' else None; p = np.asarray(im.convert('RGB'), float)
    y, x = np.mgrid[y0:y0+p.shape[0], x0:x0+p.shape[1]]; e = np.hypot((x-CX)/RX, (y-CY)/RY)
    dans = 1-lisse(.985, 1.03, e); l = p@[.3, .59, .11]; gris = lisse(.18, .5, p[..., 1]/np.maximum(p[..., 0], 8))   # le vin déjà rouge ne change pas
    vin = np.clip(l/31, 0, 3)[..., None]**.6*np.array([60, 6, 13]); clair = lisse(48, 110, l)[..., None]
    k = (dans*gris)[..., None]; r = Image.fromarray(np.clip(p*(1-k)+(vin*(1-clair)+p*[1, .9, .87]*clair)*k+.5, 0, 255).astype('uint8'))
    if alpha: r.putalpha(alpha)
    return r
def webp(im, q): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return b.getvalue()
if __name__ == '__main__':
    im = Image.open(f'{D}/plein.webp'); im.load(); fixe = webp(teinte(im), 92)
    b = open(f'{D}/images.bin', 'rb').read(); n = struct.unpack('<I', b[:4])[0]; t = struct.unpack(f'<{n}I', b[4:4+4*n]); o = 4+4*n; l = []
    for k in t: l.append(webp(teinte(Image.open(io.BytesIO(b[o:o+k])), *COIN), 88)); o += k
    open(f'{D}/plein.webp', 'wb').write(fixe); open(f'{D}/images.bin', 'wb').write(struct.pack('<I', n)+struct.pack(f'<{n}I', *map(len, l))+b''.join(l))
