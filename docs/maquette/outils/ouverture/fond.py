# fond 16 élargi : même photo, même échelle, plus de ciel en haut et un peu plus de chaque côté ; le fil tendu en haut est effacé
from PIL import Image, ImageFilter
import numpy as np
D='/home/user/actifs/photo/'; a=np.asarray(Image.open('img/ae6db7ec2b6c39ca.jpg').convert('RGB')).astype(np.float32)
c=a[:,194:548].copy()
# où est le fil, colonne par colonne
g=c.mean(2); L=[int(np.argmin(g[90:112,x]))+90 for x in range(c.shape[1])]; print(L[::30], g[88:114,100].round())
fit=np.polyval(np.polyfit(range(0,300),L[:300],1),range(c.shape[1])); rg=np.random.default_rng(1)
for x in range(c.shape[1]):
    y0,y1=int(round(fit[x]))-6,int(round(fit[x]))+6; y1=min(y1,682); t=np.linspace(0,1,y1-y0+1)[:,None]; h=c[max(0,y0-6):y0,x].mean(0); b=c[y1:y1+3,x].mean(0) ; c[y0:y1+1,x]=h*(1-t)+b*t
m=Image.fromarray(c.clip(0,255).astype('uint8')); s=1600/571; m=m.resize((round(354*s),round(683*s)),Image.LANCZOS); m.save(D+'couchantL.png'); print(m.size)
# version floue : même flou que l'ancienne, retrouvé par comparaison
o=Image.open(D+'couchant.png').convert('RGB'); f=np.asarray(Image.open(D+'couchant-flou.png').convert('RGB')).astype(np.float32); best=None
for r in (4,6,8,10,12,14,16,20,24,28,32):
    e=float(abs(np.asarray(o.resize((226,400),Image.LANCZOS).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)-f)[30:-30,30:-30].mean()); best=min(best or (9e9,0),(e,r))
print('flou',best); k=400/1600; m.resize((round(m.size[0]*k),round(m.size[1]*k)),Image.LANCZOS).filter(ImageFilter.GaussianBlur(best[1])).save(D+'couchantL-flou.png')
