# Ma Cave

Application personnelle pour choisir des vins en vente privée, gérer ma cave et mieux connaître mes goûts. Elle s'installe sur iPhone depuis le navigateur (PWA) et peut être hébergée sur un mini-PC.

**État : maquette en cours de validation.** Le code de l'application commence une fois la maquette validée.

## Organisation prévue

| Dossier | Contenu |
|---|---|
| `maquette/` | Maquette interactive, gardée comme référence visuelle |
| `app/interface/` | Écrans, styles et images |
| `app/logique/` | Règles métier : sélection, classements, cave, profil de goût. Aucun lien avec l'affichage |
| `app/donnees/` | Lecture des analyses et sauvegarde |
| `analyses/` | Un fichier JSON par vente analysée, avec ses captures |
| `tests/` | Tests automatiques |
| `docs/` | Décisions et explications |

Les dossiers sont créés au fur et à mesure, quand ils ont un contenu.

## Documentation

- [Méthode de travail](docs/methode.md) : branches, pull requests, versions
- [Architecture](docs/architecture.md) : principes et questions ouvertes
