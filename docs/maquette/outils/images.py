from PIL import Image,ImageFilter
import glob,os
B='rendus/b/';O='../img/'
for n in ['croquis','ebauche','maquette','esquisse','epures','canevas','trait','vierge']:
    p=Image.open(B+n+'.png');p=p.crop((0,0,330,1100));bb=p.getchannel('A').getbbox();print(n,bb);p.save(O+n+'.webp',quality=86,method=6)
    Image.open(B+f'col-{n}.png').save(O+f'col-{n}.webp',quality=86,method=6)
Image.open(B+'cave.png').convert('RGBA').save(O+'cave.webp',quality=84,method=6)
for t in ['rouge','blanc','rose','effervescent']:
    Image.open(B+f'type-{t}.png').save(O+f'type-{t}.webp',quality=86,method=6)
