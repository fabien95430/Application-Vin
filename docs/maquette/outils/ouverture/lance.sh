# toute l'animation, cadre élargi : lance7.sh dossier   (4 calculs en parallèle ; reprend là où il s'est arrêté)
cd /home/user/rendu; A=couchantG; D=$1; export ONDE=1.6; mkdir -p $D
Z=0.2391305,0.7608695,0.297,1; Y=0.2391305,0.7608695,0.297,0.542
liste() { python3 - "$@" <<'P'
import sys, os
D, s, a, b, p, i = sys.argv[1], sys.argv[2], *map(float, sys.argv[3:6]), int(sys.argv[6]); L = []; x = a
while x <= b: L.append(x); x += p
L = [x for x in L[i::4] if not os.path.exists(f'{D}/{s}/{round(x*10):04d}.exr')]; print(','.join(f'{x:g}' for x in L))
P
}
for i in 0 1 2 3; do ( B="nice ./env/bin/python anime.py $A 920"
 [ $i = 0 ] && [ ! -e $D/plein/1400.exr ] && $B 56 $D/plein 140; [ $i = 1 ] && [ ! -e $D/vide/0000.exr ] && $B 56 $D/vide 0
 for t in "s 1 56 1 $Z" "s 56.5 70 .5 $Z" "r 70.5 104 .5 $Y"; do set -- $t; L=$(liste $D $1 $2 $3 $4 $i); [ -n "$L" ] && $B 26 $D/$1 $L $5; done ) > $D/log$i 2>&1 & done; wait; echo fini > $D/fini
