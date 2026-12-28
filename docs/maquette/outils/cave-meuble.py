# Meuble vide tiré de l'image validée : clayettes et bouteilles effacées, tout le reste inchangé.
import sys;from PIL import Image,ImageFilter;import numpy as np
from scipy import ndimage as nd
im=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float);H,W,_=im.shape;o=im.copy();rng=np.random.default_rng(3)
def fond(x0,x1,ya,yb,h=(332,368),b=(1482,1528)):
    a=np.median(im[h[0]:h[1],x0:x1],0);c=np.median(im[b[0]:b[1],x0:x1],0)
    y=np.arange(ya,yb)[:,None,None];t=np.clip((y-(h[0]+h[1])/2)/((b[0]+b[1])/2-(h[0]+h[1])/2),0,1);t=1-(1-t)**3
    n=rng.normal(0,.8,(yb-ya,x1-x0,1));r=a*(1-t)+c*t+n
    # raccord progressif avec les pixels d'origine
    e=np.minimum(np.clip((y-ya)/14,0,1),np.clip((yb-1-y)/14,0,1));o[ya:yb,x0:x1]=r*e+im[ya:yb,x0:x1]*(1-e)
fond(85,741,352,1500)
fond(48,85,560,880,(520,556),(884,930));fond(741,768,560,880,(520,556),(884,930))
fond(768,806,352,1500,(332,366),(1484,1528))
L=im.mean(2);m=L<np.where((np.arange(H)[:,None]<45)|(np.arange(W)[None]>846)&(np.arange(H)[:,None]<1650),205,120);m=nd.binary_closing(m,iterations=3);m=nd.binary_fill_holes(m);l,n=nd.label(m);m=l==1+np.argmax(nd.sum(m,l,range(1,n+1)))
# ombre au sol : hors du meuble, elle devient un noir transparent
bg=np.array([254,247,237.]);feet=(np.arange(H)[:,None]>1677)&(np.arange(W)[None]>122)&(np.arange(W)[None]<694)
m&=~feet;m=nd.binary_opening(m,iterations=1)
al=np.where(m,1.,0);al=np.asarray(Image.fromarray((al*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7)))/255.
sh=np.clip(1-L/247,0,1);sh=np.where(np.arange(H)[:,None]>1660,sh,0);
A=np.maximum(al,sh*(1-al));C=np.where((al>.02)[...,None],o,[40,26,18])
# bords : couleur prise à l'intérieur pour éviter le liseré clair
i=nd.distance_transform_edt(~nd.binary_erosion(m,iterations=2),return_distances=False,return_indices=True);edge=(al>.02)&~nd.binary_erosion(m,iterations=2);C[edge]=o[i[0],i[1]][edge]
r=Image.fromarray(np.dstack([C,A*255]).clip(0,255).astype('uint8'),'RGBA');r.save('cabinet.png');r.save('cabinet.webp',quality=90,method=6)
v=Image.new('RGB',(W*2,H),(247,241,230));v.paste(r,(0,0),r);v.paste(Image.new('RGB',(W,H),(120,200,120)),(W,0));v.paste(r,(W,0),r);v.save('v.png')

# Matières : bois de la clayette et gravure de capsule, pris dans les rendus fournis.
b=Image.open(sys.argv[2]+'/clayette-ouverte.webp').convert('RGB');k=b.width/1220.
b.crop((round(12*k),round(138*k),round(1206*k),round(186*k))).resize((1024,48),Image.LANCZOS).save('bois.png')
c=Image.open(sys.argv[2]+'/rouge.webp').convert('RGB').crop((184-60,298-60,184+60,298+60)).resize((128,128),Image.LANCZOS);c.save('sceau.png')
q=np.asarray(c).astype(float);g=np.clip((q[...,1]-52)/70,0,1);lum=np.clip(q.mean(2)/60,0,1.6)
t=Image.new('RGB',(1024,192));t.paste(Image.open('bois.png'),(0,0));t.paste(Image.fromarray(np.dstack([g*255,np.clip(lum*128,0,255),g*0]).astype('uint8')),(0,56));t.save('matieres.png');t.save('matieres.webp',quality=92,method=6)
