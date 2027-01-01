# Ma Cave

Application personnelle pour choisir des vins en vente privée, gérer ma cave et mieux connaître mes goûts. Elle s'installe sur iPhone depuis le navigateur (PWA) et peut être hébergée sur un mini-PC.

**État : maquette validée, application installable, avec une cave vide à remplir et une sauvegarde à exporter.** Les analyses de ventes publiées dans `analyses/` s'affichent dans l'onglet Achats.

Pour l'essayer sur ordinateur : `npm start`, puis http://localhost:8123/app/. Tests : `npm test`.

## Organisation

| Dossier | Contenu |
|---|---|
| `app/` | Application installable : page, icônes et fonctionnement hors connexion |
| `app/interface/` | Écrans, styles et images |
| `app/logique/` | Règles métier : sélection, classements, cave, profil de goût. Aucun lien avec l'affichage |
| `app/donnees/` | Lecture des analyses et sauvegarde |
| `supabase/` | Fonction qui lit une étiquette en photo |
| `analyses/` | Un fichier JSON par vente analysée, avec ses captures |
| `tests/` | Tests automatiques |
| `docs/` | Décisions, explications et captures de la maquette validée |

Les dossiers sont créés au fur et à mesure, quand ils ont un contenu.

## Documentation

- [Méthode de travail](docs/methode.md) : branches, pull requests, versions
- [Format d'une analyse](docs/format-analyse.md) et [consignes pour ChatGPT](analyses/CONSIGNES-CHATGPT.md)
- [Remplir une fiche avec une photo](docs/photo-etiquette.md) : fonctionnement et installation
- [Architecture](docs/architecture.md) : principes et questions ouvertes

## Crédits

Photos de l'ouverture, recadrées et retouchées : [Vineyard Sunset](https://www.flickr.com/photos/jimfischer/17848971645) de Jim Fischer et [Dragon Flies Mating?](https://www.flickr.com/photos/9832554@N02/757028360) d'albemar78, licence [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
