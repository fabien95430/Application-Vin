# Format d'une analyse

Une analyse est un dossier `analyses/AAAA-MM-JJ-nom-de-la-vente/` :

```
analyses/
  index.json                       liste des dossiers publiés
  2026-12-27-grands-bordeaux/
    analyse.json                   les offres
    captures/chateau-x-2020.webp   image extraite de la vidéo
    bouteilles/chateau-x-2020.webp photo de la bouteille recadrée (facultatif)
```

`analyse.json` contient `format: "ma-cave-analyse"`, `version: 1`, `vente` (nom affiché) et `offres`. Un exemple complet se trouve dans [tests/exemples](../tests/exemples/2026-12-27-vente-exemple/analyse.json).

## Champs d'une offre

| Champ | Obligatoire | Contenu |
|---|---|---|
| `id` | oui | Minuscules, chiffres et tirets, unique dans la vente |
| `nom`, `millesime`, `couleur` | oui | Couleur : `Rouge`, `Blanc`, `Rosé` ou `Effervescent` |
| `lot`, `prix_lot` | oui | Nombre de bouteilles et prix total du lot en euros |
| `appellation`, `region` | non | Texte |
| `vivino.millesime` | non | `note` et `avis` de ce millésime précis, sinon `null` |
| `vivino.cuvee` | non | `note` et `avis` de la cuvée, tous millésimes, sinon `null` |
| `cepages` | non | Liste de `nom` et `part` (en %, ou `null`) |
| `aromes` | non | Liste de textes |
| `gout` | non | `tanins`, `rondeur`, `structure`, `fruit`, `boise`, de 0 à 100. Les cinq, ou `null` |
| `garde` | non | Années `des`, `apogee` (ou `null`) et `avant` |
| `capture`, `bouteille` | non | Chemin de l'image dans le dossier |

Une offre à laquelle il manque un champ obligatoire est écartée et signalée dans l'onglet Achats. Toutes les offres lues doivent figurer dans le fichier, même hors critères : l'application fait le tri.
