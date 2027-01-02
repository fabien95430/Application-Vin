# Couleur du vin. Dessous : le fond rond du verre, vu à travers le vin, y dessine un anneau clair ; il est effacé pour un vin uni, le même sur toutes les images.
# Surface : le calcul 3D la rend grise, car elle reflète le ciel. Ici elle prend la couleur du vin ; reflets, ronds et gouttes restent.
# python surface.py app/interface/img/ouverture   (une seule fois, après assemble.py : reprend plein.webp et images.bin sur place)
import sys, io, struct, numpy as np
from PIL import Image
D = sys.argv[1]
CX, CY, RX, RY = 459.4, 1167, 213.5, 37   # ellipse de la surface, en pixels de plein.webp
COIN = (220, 916)                          # place des images de la goutte dans plein.webp
lisse = lambda a, b, x: (lambda u: u*u*(3-2*u))(np.clip((x-a)/(b-a), 0, 1))
def corps(im):   # le vin sous la surface, sans détail : moyenne large, prise seulement dans le vin
    p = np.asarray(im.convert('RGB'), float)[1100:1440, 220:700]; y, x = np.mgrid[1100:1440, 220:700]
    large = lambda m: 213.5*np.maximum(1-np.clip((y-CY)/253, 0, 1)**2.1, 0)**.62-m-abs(x-CX)   # distance au bord du verre
    bord = CY+RY*np.sqrt(np.maximum(1-((x-CX)/RX)**2, 0)); dans = ((large(12) > 0) & (y > bord+12) & (y < 1385)).astype(float)
    n = np.exp(-.5*(np.arange(-150, 151)/50)**2); n /= n.sum()
    def flou(a):
        for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 150), n, 'valid'), ax, a)
        return a
    k = flou(dans); net = np.stack([flou(p[..., i]*dans)/np.maximum(k, 1e-4) for i in range(3)], -1)
    return net, lisse(0, 16, large(5))*lisse(3, 16, y-bord)*(1-lisse(1368, 1392, y))
def teinte(im, x0=0, y0=0, vin_net=None):
    alpha = im.getchannel('A') if im.mode == 'RGBA' else None; p = np.asarray(im.convert('RGB'), float)
    y, x = np.mgrid[y0:y0+p.shape[0], x0:x0+p.shape[1]]; e = np.hypot((x-CX)/RX, (y-CY)/RY)
    if vin_net:
        net, m = (np.zeros((2100, 1000)+a.shape[2:]) for a in vin_net); net[1100:1440, 220:700] = vin_net[0]; m[1100:1440, 220:700] = vin_net[1]
        h, w = p.shape[:2]; m = m[y0:y0+h, x0:x0+w, None]; p = p*(1-m)+net[y0:y0+h, x0:x0+w]*m
    dans = 1-lisse(.985, 1.03, e); l = p@[.3, .59, .11]; gris = lisse(.18, .5, p[..., 1]/np.maximum(p[..., 0], 8))   # le vin déjà rouge ne change pas
    vin = np.clip(l/31, 0, 3)[..., None]**.6*np.array([60, 6, 13]); clair = lisse(48, 110, l)[..., None]
    k = (dans*gris)[..., None]; r = Image.fromarray(np.clip(p*(1-k)+(vin*(1-clair)+p*[1, .9, .87]*clair)*k+.5, 0, 255).astype('uint8'))
    if alpha: r.putalpha(alpha)
    return r
def centre(im, fixe):   # la goutte du calcul 3D tombe 23 pixels trop à droite : ce qui bouge est ramené au milieu du verre, sans sortir du vin ni du verre
    p = np.asarray(im.convert('RGB'), float); h, w = p.shape[:2]; b = np.asarray(fixe.convert('RGB'), float)[COIN[1]:COIN[1]+h, COIN[0]:COIN[0]+w]
    d = np.zeros_like(p); d[:, :-23] = (p-b)[:, 23:]; y, x = np.mgrid[COIN[1]:COIN[1]+h, COIN[0]:COIN[0]+w]; e = np.hypot((x-CX)/RX, (y-CY)/RY)
    m = np.maximum(1-lisse(.93, 1, e), (y < CY)*(1-lisse(120, 150, abs(x-CX)))); return Image.fromarray(np.clip(b+d*m[..., None]+.5, 0, 255).astype('uint8'))
def webp(im, q): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return b.getvalue()
if __name__ == '__main__':
    im = Image.open(f'{D}/plein.webp'); im.load(); V = corps(im); net = teinte(im, vin_net=V); fixe = webp(net, 92)
    b = open(f'{D}/images.bin', 'rb').read(); n = struct.unpack('<I', b[:4])[0]; t = struct.unpack(f'<{n}I', b[4:4+4*n]); o = 4+4*n; l = []
    for k in t: l.append(webp(centre(teinte(Image.open(io.BytesIO(b[o:o+k])), *COIN, V), net), 88)); o += k
    open(f'{D}/plein.webp', 'wb').write(fixe); open(f'{D}/images.bin', 'wb').write(struct.pack('<I', n)+struct.pack(f'<{n}I', *map(len, l))+b''.join(l))
