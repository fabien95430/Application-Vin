# Meuble allongé : la partie droite du meuble (parois, porte, poignée) est étirée, le haut et le bas restent intacts.
# Usage : python3 cave-allonge.py cabinet.webp sortie.webp   (à partir du meuble de 1737 pixels produit par cave-meuble.py)
import sys
from PIL import Image
HAUT, BAS, AJOUT = 400, 1240, 380
im = Image.open(sys.argv[1]).convert('RGBA'); L, H = im.size
assert H == 1737, 'meuble déjà allongé'
o = Image.new('RGBA', (L, H + AJOUT))
o.paste(im.crop((0, 0, L, HAUT)), (0, 0))
o.paste(im.crop((0, HAUT, L, BAS)).resize((L, BAS - HAUT + AJOUT), Image.BICUBIC), (0, HAUT))
o.paste(im.crop((0, BAS, L, H)), (0, BAS + AJOUT))
o.save(sys.argv[2], quality=90, method=6)
