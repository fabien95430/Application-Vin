# Maquette validée

Fabien a validé la maquette le 27 décembre 2026. Son code a servi de point de départ à `app/` et reste consultable dans l'historique (pull request 2).

- `captures/` : écran de lancement et quatre onglets tels que validés.
- `outils/` : scripts Blender et de test gardés pour mémoire. Leurs chemins sont à adapter avant de les relancer.
- `outils/icone.py` : calcul de l'icône de l'application avec Blender (décembre 2026).
- `outils/ouverture/` : calcul du verre de l'ouverture (décembre 2026). `fond.py` prépare la photo, `anime.py` calcule les images avec Blender, `lance.sh` les calcule toutes, `assemble.py` les range dans `app/interface/img/ouverture/`, `surface.py` donne à la surface la couleur du vin et efface le cercle du fond, `demarrage-ios.py` refait l'image de démarrage de l'iPhone. Il faut aussi les photos ci-dessous, à télécharger.

Photos de l'ouverture, licence CC BY 2.0, recadrées et retouchées : « Vineyard Sunset » de Jim Fischer (https://www.flickr.com/photos/jimfischer/17848971645) pour les vignes, « Dragon Flies Mating? » d'albemar78 (https://www.flickr.com/photos/9832554@N02/757028360) pour le bois du tonneau. Elles sont citées dans le README du dépôt.
