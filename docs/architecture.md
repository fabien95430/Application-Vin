# Architecture

## Principes retenus

- Trois parties séparées : interface, logique métier, données. La logique se teste sans écran.
- Les analyses sont faites par ChatGPT, hors de l'application, et arrivent en JSON par GitHub. Aucun abonnement à l'API OpenAI.
- L'application ne suppose aucune API publique Vivino ou Veepee.
- La note du millésime et la note générale de la cuvée sont deux champs distincts. Une note absente reste vide : elle n'est jamais remplacée ni estimée.
- La ressemblance avec les vins de référence est toujours présentée comme une estimation, avec son explication.
- Home Assistant n'est jamais obligatoire.
- La scène LS117BLACK utilise des rendus de véritables maillages 3D, avec leurs cartes de profondeur et des ombres physiques. Les ressources haute définition (1250 × 1700 pour le meuble, 440 × 1000 pour les bouteilles debout) sont optimisées en WebP et le rendu GPU exploite jusqu’à trois pixels par point sur mobile. Elle est composée localement, en WebGL 2 ou dans Canvas 2D selon l’appareil, sans serveur ni transfert de l’inventaire. La couleur et les emplacements suivent la cave enregistrée. Les bouteilles du meuble sont des modèles génériques selon leur couleur : le détail de la clayette affiche les vraies fiches et les photos disponibles. L’ouverture des clayettes est une animation virtuelle, dans un axe frontal constant avec agrandissement perspectif de la clayette qui avance.

## Hébergement

L'application est publiée par GitHub Pages depuis `main`, comme Mes Courses : https://fabien95430.github.io/Application-Vin/. Le dépôt et les analyses de ventes sont donc publics. La cave et les notes personnelles restent sur l'iPhone et ne sont jamais envoyées dans le dépôt. Les fichiers sont statiques et pourront aussi être servis par le mini-PC.

À chaque publication, changer `VERSION` dans `app/sw.js`.

## Données personnelles

- La cave, les notes et l'historique sont enregistrés dans le navigateur de l'iPhone (`localStorage`, clé `macave-1`).
- « Enregistrer une copie » produit un fichier JSON avec un numéro de version. « Restaurer une copie » vérifie le fichier et demande confirmation avant de remplacer la cave.
- Le mode exemples utilise des vins fictifs et n'enregistre rien.

## Questions ouvertes

- Faut-il une sauvegarde automatique hors de l'iPhone, par exemple sur le mini-PC, en plus de la copie manuelle.
- La LS117BLACK comporte cinq clayettes fixes. L'interface conserve les 30 emplacements actuels (cinq fois six), sans migration de sauvegarde ; la représentation des bouteilles empilées reste à définir.

**Vue LS117BLACK premium.** La caméra est orthographique et orientée exclusivement de face, sans plongée ni rotation. Le corps est modélisé selon les dimensions 55 × 56,5 × 127,7 cm. Les capsules sont texturées avec une gravure générique et les bouteilles debout ont des étiquettes illustrées originales ; photos et noms réels restent ceux de l'inventaire. La sélection conserve les six emplacements de chaque clayette.
