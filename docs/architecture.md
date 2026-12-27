# Architecture

## Principes retenus

- Trois parties séparées : interface, logique métier, données. La logique se teste sans écran.
- Les analyses sont faites par ChatGPT, hors de l'application, et arrivent en JSON par GitHub. Aucun abonnement à l'API OpenAI.
- L'application ne suppose aucune API publique Vivino ou Veepee.
- La note du millésime et la note générale de la cuvée sont deux champs distincts. Une note absente reste vide : elle n'est jamais remplacée ni estimée.
- La ressemblance avec les vins de référence est toujours présentée comme une estimation, avec son explication.
- Home Assistant n'est jamais obligatoire.

## Hébergement

L'application est publiée par GitHub Pages depuis `main`, comme Mes Courses : https://fabien95430.github.io/Application-Vin/. Le dépôt et les analyses de ventes sont donc publics. La cave et les notes personnelles restent sur l'iPhone et ne sont jamais envoyées dans le dépôt. Les fichiers sont statiques et pourront aussi être servis par le mini-PC.

À chaque publication, changer `VERSION` dans `app/sw.js`.

## Questions ouvertes

- Comment sauvegarder la cave et les goûts en dehors de l'iPhone, pour ne rien perdre en changeant de téléphone.
- Nombre de clayettes et d'emplacements de la véritable cave.
