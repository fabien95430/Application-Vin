# Architecture

## Principes retenus

- Trois parties séparées : interface, logique métier, données. La logique se teste sans écran.
- Les analyses sont faites par ChatGPT, hors de l'application, et arrivent en JSON par GitHub. Aucun abonnement à l'API OpenAI.
- L'application ne suppose aucune API publique Vivino ou Veepee.
- La note du millésime et la note générale de la cuvée sont deux champs distincts. Une note absente reste vide : elle n'est jamais remplacée ni estimée.
- La ressemblance avec les vins de référence est toujours présentée comme une estimation, avec son explication.
- Home Assistant n'est jamais obligatoire.

## Questions ouvertes

À trancher après la validation de la maquette :

- Où sauvegarder la cave et les goûts : sur le mini-PC ou seulement sur l'iPhone.
- Faut-il une connexion par mot de passe, selon l'accès au mini-PC depuis l'extérieur.
- Comment l'application lit les JSON d'un dépôt privé sans exposer de clé sur l'iPhone.
- Nombre de clayettes et d'emplacements de la véritable cave.
