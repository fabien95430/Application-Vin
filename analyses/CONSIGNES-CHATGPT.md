# Consignes à donner à ChatGPT avec la vidéo

> Analyse cette vidéo d'une vente privée de vins et publie le résultat dans mon dépôt GitHub `fabien95430/Application-Vin`, sur une nouvelle branche `data/AAAA-MM-JJ-nom-de-la-vente`, avec une pull request.
>
> 1. Relève chaque offre visible : nom exact, millésime, couleur, appellation, nombre de bouteilles et prix du lot. Garde toutes les offres, même les blancs et les plus chères.
> 2. Cherche sur Vivino la note et le nombre d'avis du millésime exact, puis séparément ceux de la cuvée tous millésimes. Si tu ne trouves pas l'un des deux, mets `null`. N'invente, n'arrondis et ne remplace jamais une note.
> 3. Renseigne cépages, arômes et période de garde seulement si une source les donne. Le bloc `gout` est ton estimation de 0 à 100 à partir de ces sources ; mets `null` si tu n'en as pas assez.
> 4. Extrais de la vidéo une véritable image nette de chaque offre, sans la retoucher ni la recréer, et recadre si possible la bouteille seule, en hauteur. N'utilise aucune image générée. Masque toute information personnelle visible : nom, adresse, compte.
> 5. Crée le dossier et `analyse.json` en suivant exactement `docs/format-analyse.md`, puis ajoute le nom du dossier dans `analyses/index.json`. Ne modifie aucun autre fichier.
> 6. À la fin, liste-moi ce qui était illisible ou introuvable.

Si ChatGPT ne peut pas écrire dans GitHub, demande-lui un fichier ZIP du dossier et envoie-le à Claude dans le projet.

Le dépôt est public : ne publie jamais la vidéo elle-même.
