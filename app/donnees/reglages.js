// Les vins de référence de départ (modifiables dans Goûts) et les critères par défaut.
// Le goût des références (0 à 100) est une estimation de départ.
window.REGLAGES = {
  // Fonction qui lit les étiquettes. L'adresse est publique ; la clé et le code restent dans les secrets Supabase.
  etiquette: 'https://tbzcvyxvoxburuuoodvh.supabase.co/functions/v1/lire-etiquette',
  references: [
    { nom: 'Château Le Maine', mil: 2020, app: 'Saint-Émilion Grand Cru', cepages: 'Assemblage du 2020 à vérifier', texte: 'Fiche à compléter : je n’ai pas trouvé de description fiable de ce millésime.', gout: { tanins: 66, rondeur: 80, structure: 72, fruit: 70, boise: 54 } },
    { nom: 'Fleur de Pédesclaux', mil: 2022, app: 'Pauillac', cepages: 'Merlot, cabernet sauvignon, petit verdot', texte: 'Fruits noirs et épices, tanins fins selon un caviste, fermes selon un autre.', gout: { tanins: 74, rondeur: 66, structure: 80, fruit: 70, boise: 58 } }
  ],
  criteres: { rouge: true, lots: [3, 6], prixMax: 10 }
};
