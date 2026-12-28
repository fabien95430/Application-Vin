# Architecture

## Principes retenus

- Trois parties séparées : interface, logique métier, données. La logique se teste sans écran.
- Les analyses sont faites par ChatGPT, hors de l'application, et arrivent en JSON par GitHub. Aucun abonnement à l'API OpenAI.
- L'application ne suppose aucune API publique Vivino ou Veepee.
- La note du millésime et la note générale de la cuvée sont deux champs distincts. Une note absente reste vide : elle n'est jamais remplacée ni estimée.
- La ressemblance avec les vins de référence est toujours présentée comme une estimation, avec son explication.
- Home Assistant n'est jamais obligatoire.
- La cave LS117BLACK reprend l’image validée : le meuble vide est une image fixe (`docs/maquette/outils/cave-meuble.py`, puis `cave-allonge.py` pour la hauteur), les clayettes et les bouteilles sont de vrais volumes dessinés en WebGL 2 sur le téléphone, sans serveur ni transfert de l’inventaire. Une clayette et ses bouteilles avancent ensemble, sans se déformer. L’angle de vue est fixe : le bout des bouteilles, caché par la clayette du dessus, se découvre quand la clayette sort. La forme, la couleur et l’emplacement suivent la cave enregistrée ; l’étiquette vient de la photo du vin quand elle existe, sinon de son nom, de son millésime et de son appellation. Sans WebGL 2, un affichage simple prend le relais. L’ouverture des clayettes est une animation virtuelle.

## Hébergement

L'application est publiée par GitHub Pages depuis `main`, comme Mes Courses : https://fabien95430.github.io/Application-Vin/. Le dépôt et les analyses de ventes sont donc publics. La cave et les notes personnelles restent sur l'iPhone et ne sont jamais envoyées dans le dépôt. Les fichiers sont statiques et pourront aussi être servis par le mini-PC.

À chaque publication, changer `VERSION` dans `app/sw.js`.

## Données personnelles

- La cave, les notes et l'historique sont enregistrés dans le navigateur de l'iPhone (`localStorage`, clé `macave-1`).
- La cave a 58 places : 12 empilées (5, 4, 3) sur chacune des quatre clayettes du haut, 5 sur la cinquième, 5 en bas du meuble. Une cave de 30 places (version 1) est convertie à la lecture, chaque bouteille gardant sa clayette ; l'original reste sous la clé `macave-1-30-places`.
- Une bouteille empilée sans appui est dessinée plus bas, dans le creux ; sa place enregistrée ne change pas.
- « Enregistrer une copie » produit un fichier JSON avec un numéro de version. « Restaurer une copie » vérifie le fichier et demande confirmation avant de remplacer la cave.
- Le mode exemples utilise des vins fictifs et n'enregistre rien.

## Questions ouvertes

- Faut-il une sauvegarde automatique hors de l'iPhone, par exemple sur le mini-PC, en plus de la copie manuelle.
