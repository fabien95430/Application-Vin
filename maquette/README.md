# Maquette interactive

Référence visuelle de l'application : écran de lancement et quatre onglets. Les vins, prix, notes et avis sont fictifs, sauf les deux vins de référence, dont le profil gustatif est une estimation à corriger.

Pour l'ouvrir : `python3 -m http.server 8123 --directory maquette`, puis http://localhost:8123.

| Fichier | Rôle |
|---|---|
| `donnees.js` | Données d'exemple |
| `logique.js` | Critères, classements, profil, période de dégustation |
| `interface.js`, `style.css` | Écrans |
| `lancement.js` | Animation du verre |
| `img/` | Images 3D calculées avec Blender |
| `outils/` | Scripts ayant servi à créer les images et à parcourir la maquette, gardés pour mémoire. Leurs chemins sont à adapter avant de les relancer |
