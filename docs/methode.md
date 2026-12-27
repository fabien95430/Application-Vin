# Méthode de travail

## Branches

`main` contient uniquement ce qui a été validé. Chaque sujet part de la dernière version de `main`, dans sa propre branche :

| Préfixe | Usage | Exemple |
|---|---|---|
| `feat/` | Nouvelle fonctionnalité | `feat/onglet-cave` |
| `fix/` | Correction | `fix/prix-du-lot` |
| `docs/` | Documentation | `docs/import-json` |
| `chore/` | Organisation, outils | `chore/tests-automatiques` |
| `data/` | Nouvelle analyse de vente | `data/veepee-2026-12-27` |

## Pull requests

1. Une pull request par sujet, avec l'objectif, les tests effectués et une capture si l'écran change.
2. Fabien valide, puis la fusion se fait en un seul commit (« squash »).
3. La branche est supprimée après la fusion.

Pas de push direct sur `main` ni de force push.

## Messages de commit

Même préfixe que la branche, puis une phrase courte en français : `feat: ajoute le retrait d'une bouteille`.

## Versions

Chaque version installée sur l'iPhone reçoit une étiquette `v0.1.0`, `v0.2.0`, etc. En cas de problème, on revient à l'étiquette précédente.

## Ce qui ne va jamais dans Git

Mots de passe, clés, fichiers `.env`, sauvegardes personnelles et vidéos des ventes.
