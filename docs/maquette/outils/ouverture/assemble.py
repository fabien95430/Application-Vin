# assemble l'ouverture : les deux images fixes, puis toutes les images de la coulée (84) et des ronds (68) dans un seul fichier
#   python assemble.py dossier sortie [test]     (« test » : seulement le calage)
import sys, os, glob, io, struct, subprocess; from tirage import *; from ruby import rubis
D, O = sys.argv[1], sys.argv[2]; F = np.float32; os.makedirs(O, exist_ok=True); EX = 0.
dev = lambda p: rubis(np.asarray(tire(lit(p), EX)).astype(F)/255)*255
A = B = None; X, YR = 220, 916   # coin des zones, en pixels de l'image de 920 × 2000
def pose(f, a, x, y, haut, e=16.):   # bords fondus : la zone se raccorde à l'image fixe
    h, w = a.shape[:2]; i = np.arange(w); j = np.arange(h); m = np.minimum(np.minimum(i/e, i[::-1]/e), 1)[None]*np.ones((h, 1), F); m = np.minimum(m, np.clip(j[::-1]/e, 0, 1)[:, None])
    if haut: m = np.minimum(m, np.clip(j/e, 0, 1)[:, None])
    m = m[..., None]; f[y:y+h, x:x+w] = a*m+f[y:y+h, x:x+w]*(1-m)
def web(f, q):
    b = io.BytesIO(); Image.fromarray((f+.5).clip(0, 255).astype('uint8')).save(b, 'WEBP', quality=q, method=6); return b.getvalue()
def init():
    global A, B; A, B = dev(D+'/vide/0000.exr'), dev(D+'/plein/1400.exr')
def coulee(j):
    n = j if j <= 56 else 56+(j-56)*.5; u = min(max((n/24-.30)/2.25, 0), 1); f = A*(1-u)+B*u; a = dev(f'{D}/s/{round(n*10):04d}.exr'); pose(f, a, X, 0, False); return web(f[:a.shape[0], X:X+a.shape[1]], 86)
def ronds(j):
    f = B.copy(); a = dev(f'{D}/r/{round((70+.5*j)*10):04d}.exr'); pose(f, a, X, YR, True); return web(f[YR:YR+a.shape[0], X:X+a.shape[1]], 88)
def cale(p, bande, X0, Y0):
    a = dev(p); h, w = a.shape[:2]; return a.shape, min((float(abs(a[bande, 8:-8]-B[y+bande.start:y+bande.stop, x+8:x+w-8]).mean()), x, y) for x in range(X0-2, X0+3) for y in range(max(0, Y0-3), Y0+4))
if __name__ == '__main__':
    init(); print('coulée', cale(sorted(glob.glob(D+'/s/*.exr'))[-1], slice(100, 700), X, 0)); R = sorted(glob.glob(D+'/r/*.exr')); print('ronds', cale(R[-1], slice(8, 60), X, YR)) if R else None
    if sys.argv[-1] == 'test': sys.exit()
    os.makedirs(D+'/w', exist_ok=True); T = [(coulee, j) for j in range(1, 85)]+[(ronds, j) for j in range(1, 69)]
    if len(sys.argv) > 3:   # un quart des images : 0, 1, 2 ou 3
        for k in range(int(sys.argv[3]), len(T), 4): open(f'{D}/w/{k:03d}', 'wb').write(T[k][0](T[k][1]))
        sys.exit()
    P = [subprocess.Popen([sys.executable, *sys.argv, str(i)], stdout=subprocess.DEVNULL) for i in range(4)]; assert not any([p.wait() for p in P])
    for n, x in (('vide', A), ('plein', B)): open(f'{O}/{n}.webp', 'wb').write(web(x, 90))
    L = [open(f'{D}/w/{k:03d}', 'rb').read() for k in range(len(T))]
    open(O+'/images.bin', 'wb').write(struct.pack(f'<I{len(L)}I', len(L), *map(len, L))+b''.join(L)); print('Ko', sum(map(len, L[:84]))//1024, sum(map(len, L[84:]))//1024, [os.path.getsize(f'{O}/{n}')//1024 for n in ('vide.webp','plein.webp','images.bin')])
