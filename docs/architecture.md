# Architecture

## Principes retenus

- Trois parties séparées : interface, logique métier, données. La logique se teste sans écran.
- Les analyses sont faites par ChatGPT, hors de l'application, et arrivent en JSON par GitHub. Aucun abonnement à l'API OpenAI.
- L'application ne suppose aucune API publique Vivino ou Veepee.
- La note du millésime et la note générale de la cuvée sont deux champs distincts. Une note absente reste vide : elle n'est jamais remplacée ni estimée.
- La ressemblance avec les vins de référence est toujours présentée comme une estimation, avec son explication.
- Home Assistant n'est jamais obligatoire.
- La cave LS117BLACK reprend l’image validée : le meuble vide est une image fixe (`docs/maquette/outils/cave-meuble.py`), les clayettes et les bouteilles sont de vrais volumes dessinés en WebGL 2 sur le téléphone, sans serveur ni transfert de l’inventaire. Une clayette et ses bouteilles avancent ensemble, sans se déformer. L’angle de vue est fixe : le bout des bouteilles, caché par la clayette du dessus, se découvre quand la clayette sort. La forme, la couleur et l’emplacement suivent la cave enregistrée ; l’étiquette vient de la photo du vin quand elle existe, sinon de son nom, de son millésime et de son appellation. Sans WebGL 2, un affichage simple prend le relais. L’ouverture de la porte et des clayettes est virtuelle. Le caisson et ses pieds sont une seule image fixe transparente; la porte est un volume rigide à charnière droite dessiné par un second shader dans le même canvas, avec ses quatre textures de verre et cadre. La porte s’ouvre en 1,05 s, la clayette sort de 380 unités en 650 ms, rentre en 900 ms et la porte se referme en 1,4 s; aucune clayette ne sort avant l’ouverture et la porte ne se ferme qu’après la rentrée. En position ouverte, le montant de la porte est derrière le rebord de la clayette. La poignée commande la porte, et le mouvement est réduit si le système le demande.
- L’ouverture dure 2,5 secondes, puis attend qu’on touche le vin : le bandeau descend d’un seul bloc, zone de l’heure comprise, « Ma Cave » s’écrit, une goutte tombe dans le verre déjà servi, et rien d’autre ne bouge avant ce geste. De petits ronds s’écartent alors sur le vin, puis la page apparaît en fondu (1,5 seconde en tout). La zone à toucher est un vrai bouton posé sur le verre ; les mots « Toucher le vin » marchent aussi. Les ronds de la goutte sont une suite de 51 images calculées en 3D, rangées dans un seul fichier (`interface/img/ouverture/images.bin`) et décodées au fur et à mesure pour ménager la mémoire. Le bandeau, la goutte et les lettres sont dessinés par `interface/lancement.js`, à la place exacte du bandeau et du titre de la page Cave. Les ronds du toucher sont calculés sur la seule surface du vin (`frisson`). Le fondu découvre la vraie page Cave, déjà dessinée dessous, la cave éclairée dedans. Sa porte reste fermée à l’arrivée : on la touche pour l’ouvrir. Le verre se place sous le bandeau en tenant compte de la zone de l’heure (`mesure`). Sans vin enregistré, l’ouverture finit en fondu sur Achats ; avec « Réduire les animations », elle montre seulement l’image finale, qui attend aussi le toucher, puis la page. Scripts de calcul : `docs/maquette/outils/ouverture/`.
- Quatre onglets, dans cet ordre : Cave, Goûts, Achats et Réglages. Les quatre ont le même bandeau bordeaux. Goûts montre les vins de référence, puis un volet à la fois : le profil et les préférences, les chiffres de la cave, ou les dégustations. Réglages regroupe les critères de sélection des achats (aussi ouverts par « Filtrer »), l’historique d’achat et la sauvegarde. Ce qui s’ouvre depuis Réglages est une page sans bandeau, avec la barre du bas et une flèche retour. L’historique montre les achats confirmés, avec leur prix du jour, et les bouteilles ajoutées à la main.

## Hébergement

L'application est publiée par GitHub Pages depuis `main`, comme Mes Courses : https://fabien95430.github.io/Application-Vin/. Le dépôt et les analyses de ventes sont donc publics. La cave et les notes personnelles restent sur l'iPhone et ne sont jamais envoyées dans le dépôt. Seul l'envoi facultatif à HIE, décrit plus bas, fait sortir la cave du téléphone. Les fichiers sont statiques et pourront aussi être servis par le mini-PC.

À chaque publication, changer `VERSION` dans `app/sw.js`.

## Données personnelles

- La cave, les notes et l'historique sont enregistrés dans le navigateur de l'iPhone (`localStorage`, clé `macave-1`).
- La cave a 58 places : 12 empilées (6, 5, 1) sur chacune des quatre clayettes du haut, 5 sur la cinquième, 5 en bas du meuble. Une cave de 30 places (version 1) est convertie à la lecture, chaque bouteille gardant sa clayette ; l'original reste sous la clé `macave-1-30-places`.
- Une bouteille empilée sans appui est dessinée plus bas, dans le creux ; sa place enregistrée ne change pas.
- « Enregistrer une copie » produit un fichier JSON avec un numéro de version. « Restaurer une copie » vérifie le fichier et demande confirmation avant de remplacer la cave.
- « Relier à HIE » (facultatif, page Réglages) envoie à Home Assistant les vins rangés, leur place et leur fiche (cépages, arômes, plats, goût, période, note Vivino), après chaque changement et à l'ouverture, pour que la tablette propose un vin. Ni prix, ni notes de dégustation, ni historique. L'adresse est saisie sur l'iPhone, gardée sous la clé `macave-hie`, et ne doit jamais être écrite dans ce dépôt (`app/donnees/maison.js`). Home Assistant répond aussi « reçu » à une adresse inconnue : l'application ne peut donc pas détecter une adresse périmée.
- Le mode exemples utilise des vins fictifs et n'enregistre rien.

## Questions ouvertes

- Faut-il une sauvegarde automatique hors de l'iPhone, par exemple sur le mini-PC, en plus de la copie manuelle.
