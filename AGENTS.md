# Consignes pour les agents (ChatGPT, Codex, Claude…)

Ma Cave est l'application personnelle de Fabien : choisir des vins en vente privée, gérer sa cave, connaître ses goûts. Tout est en français : écrans, code, commentaires, commits, pull requests.

Pour publier l'analyse d'une vente, suivre seulement `analyses/CONSIGNES-CHATGPT.md` et `docs/format-analyse.md` : aucun fichier de `app/` n'est à modifier.

## Travailler à plusieurs en parallèle

1. Un sujet par fil, avec sa propre branche et sa propre pull request. Préfixes et messages de commit : `docs/methode.md`. Une branche imposée par l'outil (`claude/…`, `codex/…`) convient aussi.
2. Avant de modifier le code, partir de la dernière version de `main`, puis regarder les fichiers touchés par les pull requests ouvertes.
3. Si une pull request ouverte touche les mêmes fichiers, le signaler à Fabien et éviter le conflit : modifier le moins de lignes possible, ou attendre sa fusion.
4. Ne rien changer hors du sujet : pas de reformatage, de renommage ni de nettoyage au passage. `interface.js` et `style.css` ont des lignes longues et denses ; les reformater mettrait en conflit toutes les autres branches.
5. Remplir le modèle de pull request, avec une capture si l'écran change.
6. Ne jamais fusionner sans l'accord de Fabien. Pas de push direct sur `main` ni de force push.

## Architecture à respecter

Site statique en HTML, CSS et JavaScript, sans framework, sans dépendance et sans étape de compilation. Ne pas en ajouter sans l'accord de Fabien.

| Emplacement | Rôle |
|---|---|
| `app/index.html` | Page unique : quatre onglets (Achats, Cave, Goûts, Statistiques), une fiche `<dialog>`, ordre de chargement des scripts |
| `app/interface/interface.js` | Écrans et actions. Un bouton porte `data-a="action"` et l'action est ajoutée à l'objet `A` |
| `app/interface/style.css` | Tous les styles |
| `app/interface/cave3d.js`, `cave-projection.js` | Cave en volume (WebGL 2) et sa géométrie validée |
| `app/interface/lancement.js` | Animation d'ouverture |
| `app/logique/regles.js` | Règles métier, sans aucun lien avec l'affichage |
| `app/donnees/` | Réglages, exemples fictifs, sauvegarde, lecture des analyses |
| `app/sw.js` | Fonctionnement hors connexion |
| `analyses/` | Un dossier par vente analysée |
| `tests/` | Tests automatiques |

- Les scripts sont classiques, pas des modules : chacun expose un objet sur `window` (`LOGIQUE`, `SAUVEGARDE`, `CAVE3D`…).
- Un calcul ou une règle va dans `logique/`, une lecture ou un enregistrement dans `donnees/`, l'affichage dans `interface/`.
- Tout nouveau fichier de `app/` est ajouté à la liste de `app/sw.js`, sinon les tests échouent.
- Changer `VERSION` dans `app/sw.js` à chaque publication qui modifie `app/`. Si une autre pull request l'a déjà changée, prendre le numéro suivant.
- Passer par `esc()` pour afficher un texte saisi ou lu dans un fichier.
- Garder lisibles les caves déjà enregistrées (`localStorage`, clé `macave-1`) et les copies exportées : un changement de format prévoit la conversion et un test.
- Une note absente reste vide : ne jamais l'inventer ni la remplacer par celle de la cuvée.

Les décisions détaillées sont dans `docs/architecture.md`, à mettre à jour si l'une d'elles change.

## Thème visuel à respecter

Ambiance de cave élégante et claire : fond ivoire, bordeaux et filets dorés. Pas de mode sombre. Utiliser les variables en tête de `app/interface/style.css`, sans nouvelle couleur si l'une d'elles convient :

| Variable | Couleur | Usage |
|---|---|---|
| `--ivoire` | `#ece8e1` | Fond des écrans |
| `--beige`, `--sable` | `#eadfcb`, `#ddceb3` | Zones douces, filets de séparation |
| `--encre`, `--doux` | `#2a1813`, `#6b574b` | Texte principal, texte secondaire |
| `--vin`, `--vin2` | `#5a1120`, `#430a16` | Boutons, bandeaux, élément choisi |
| `--or`, `--orf` | `#c9a25a`, `#775920` | Filets et icônes dorés, petits textes dorés |

- Titres et grands chiffres en Bodoni Moda (classe `did` hors des titres), le reste en Hanken Grotesk.
- Reprendre les éléments existants avant d'en créer : `.btn`, `.btn.creux`, `.lien`, `.puce`, `.onglets2`, `.lig`, `.sec`, et la fiche qui monte du bas pour les popups.
- Icônes en SVG au trait fin, sans émoji.
- L'écran visé est celui de l'iPhone (440 px de large au plus). Tenir compte des zones de l'heure et du bas (`--haut`, `--bas`, `--nav`).
- Zones à toucher d'au moins 44 px, aucun contour au toucher, repère visible au clavier, animations réduites si le système le demande.
- Le meuble LS117BLACK, l'ouverture et la barre d'onglets ont été validés par Fabien : ne pas les modifier sans demande de sa part.

## Vérifier

- `npm test` (Node 22) doit réussir avant chaque pull request.
- `npm start`, puis http://localhost:8123/app/ : regarder l'écran modifié à la taille d'un iPhone.
- Dire dans la pull request ce qui n'a pas été testé, notamment sur un vrai iPhone.

## Confidentialité

Le dépôt est public. N'y mettre ni mot de passe, ni clé, ni fichier `.env`, ni sauvegarde personnelle, ni vidéo de vente. La cave et les notes de Fabien ne sont jamais envoyées dans le dépôt.
