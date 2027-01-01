# image de démarrage d'iOS (402 × 874 points, 3 pixels par point) : exactement la première image de l'ouverture, avec 62 points bordeaux pour l'heure, plus la marge du flou d'iOS
#   python demarrage-ios.py app/interface/img/ouverture/plein.webp app/icones/ouverture-1206x2622.png
import sys; from PIL import Image
W, H, HAUT = 402, 874, 62; bas = HAUT+167; s = max(W/460, H/1000, (H-bas-104)/613); x, y = (W-460*s)/2, H-1000*s
k = 2/s; im = Image.open(sys.argv[1]).convert('RGB').transform((W*3, H*3), Image.AFFINE, (k/3, 0, -x*k, 0, k/3, -y*k), Image.BICUBIC)
im.paste((74, 14, 26), (0, 0, W*3, HAUT*3))
im.quantize(palette=im.quantize(256), dither=Image.FLOYDSTEINBERG).save(sys.argv[2], optimize=True)   # 256 couleurs, en pointillés trop fins pour se voir
