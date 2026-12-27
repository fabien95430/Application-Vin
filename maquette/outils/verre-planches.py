# Assemble les images du verre : étalonnage du vin, bords fondus, planches de 6.
from PIL import Image,ImageFilter
import numpy as np,glob,os,sys
O='../img/'
def grade(im):
    a=np.asarray(im.convert('RGB')).astype(np.float32)/255
    r,g,b=a[...,0],a[...,1],a[...,2]
    red=np.clip((r-np.maximum(g,b))/np.maximum(r,.05)*3.2,0,1)*np.clip((.62-g)/.3,0,1)
    o=a.copy();o[...,0]*=1-.10*red;o[...,1]*=1-.50*red;o[...,2]*=1-.40*red
    return Image.fromarray((o*255+.5).astype(np.uint8))
W=362;H=1220
fond=np.asarray(Image.open('rendus/plate/100.png').convert('RGB')).astype(np.float32)[:H,121:121+W]
def lisse(c): # moyenne glissante verticale
    k=61;p=np.pad(c,((k//2,k//2),(0,0)),'edge');q=np.cumsum(np.vstack([np.zeros((1,3)),p]),0);return (q[k:]-q[:-k])/k
def raccord(im): # aligne la lumière des bords sur l'image de fond
    a=np.asarray(im.convert('RGB')).astype(np.float32)
    g=lisse(fond[:,:6].mean(1)/a[:,:6].mean(1));d=lisse(fond[:,-6:].mean(1)/a[:,-6:].mean(1));u=np.linspace(0,1,W)[None,:,None]
    return Image.fromarray(np.clip(a*(g[:,None]*(1-u)+d[:,None]*u)+.5,0,255).astype(np.uint8))
n=int(sys.argv[1]) if len(sys.argv)>1 else 101
m=np.minimum(1,np.minimum(np.arange(W),np.arange(W)[::-1])/14.)[None,:]*np.minimum(1,(np.arange(H)[::-1])/14.)[:,None]
M=Image.fromarray((m*255).astype(np.uint8))
if n==101: grade(Image.open('rendus/plate/100.png')).save(O+'verre-fond.webp',quality=88,method=6)
for s in range(0,n,6):
    S=Image.new('RGBA',(W*6,H))
    for k in range(6):
        if s+k<n:
            f=grade(raccord(Image.open(f'rendus/f/{s+k:03d}.png')));f.putalpha(M);S.paste(f,(k*W,0))
    S.save(O+f'verre-{s//6:02d}.webp',quality=80,method=5)
