# Remplir une fiche avec une photo

« + » sous la cave, puis « Prendre une photo ». La photo est réduite sur le téléphone (ce qui retire aussi le lieu de prise de vue), envoyée à la fonction Supabase `lire-etiquette`, puis lue par OpenAI. Le formulaire se remplit et reste à vérifier : rien n'entre en cave sans validation. Ce qui n'est pas lu est signalé.

La cave, les prix et les notes ne sont jamais envoyés. La fonction n'enregistre rien et demande à OpenAI de ne pas conserver la réponse (`store: false`).

## Installation, une seule fois

1. **OpenAI**, https://platform.openai.com : créer un projet « Ma Cave ». Dans ses réglages, Limits : fixer une limite mensuelle et activer « Enforce a hard limit ». Créer ensuite une clé dans ce projet.
   L'achat minimal de crédit est de 5 $, valable un an ; désactiver la recharge automatique, active par défaut. Une photo coûte au plus environ 0,002 $ (estimation du 1er janvier 2027, à 0,10 $ et 0,50 $ par million de jetons lus et écrits par `gpt-6-luna`).
2. **Supabase**, Edge Functions, Secrets : ajouter `MACAVE_OPENAI_KEY` (la clé) et `MACAVE_CODE` (un code personnel d'au moins 12 caractères, utilisé nulle part ailleurs).
3. **Supabase**, Edge Functions : créer la fonction `lire-etiquette`, y coller tout [index.ts](../supabase/functions/lire-etiquette/index.ts), la déployer, puis désactiver « Verify JWT » pour cette fonction.
4. Dans l'application, choisir une photo et entrer le code. Il est demandé une seule fois et n'est pas dans les copies de sauvegarde.

La clé et le code ne vont jamais dans Git ni dans une conversation. Sans eux, la fonction refuse toutes les demandes.

## Changer le code

Modifier `MACAVE_CODE` dans Supabase : l'application redemandera le code à la photo suivante.
