// Données de la maquette : tous les vins ci-dessous sont fictifs (sauf les deux références).
// Le futur fichier JSON d'analyse aura la même forme.
window.DONNEES = {
  analyse: { date: '27 décembre 2026', source: 'Vente d’exemple' },
  // gout : 0 à 100
  vins: {
    croquis:  { nom: 'Clos du Croquis', mil: 2019, app: 'Lalande-de-Pomerol', region: 'Bordeaux', couleur: 'Rouge', cepages: [['Merlot', 80], ['Cabernet franc', 20]], aromes: ['prune', 'violette', 'truffe'], gout: { tanins: 62, rondeur: 80, structure: 66, fruit: 72, boise: 48 }, garde: [2025, 2025, 2031], note: 4.2, avis: 312, cuvee: 4.0, avisCuvee: 1840 },
    ebauche:  { nom: 'Château l’Ébauche', mil: 2020, app: 'Haut-Médoc', region: 'Bordeaux', couleur: 'Rouge', cepages: [['Cabernet sauvignon', 60], ['Merlot', 40]], aromes: ['cassis', 'cèdre', 'graphite'], gout: { tanins: 78, rondeur: 56, structure: 80, fruit: 64, boise: 58 }, garde: [2026, 2028, 2036], note: 4.1, avis: 486, cuvee: 3.9, avisCuvee: 2210 },
    maquette: { nom: 'Château Maquette', mil: 2020, app: 'Montagne-Saint-Émilion', region: 'Bordeaux', couleur: 'Rouge', cepages: [['Merlot', 85], ['Cabernet franc', 15]], aromes: ['cerise noire', 'réglisse', 'vanille'], gout: { tanins: 64, rondeur: 76, structure: 70, fruit: 74, boise: 52 }, garde: [2024, 2026, 2032], note: 4.0, avis: 198, cuvee: 3.9, avisCuvee: 1120 },
    esquisse: { nom: 'Domaine de l’Esquisse', mil: 2021, app: 'Côtes-du-Rhône Villages', region: 'Rhône', couleur: 'Rouge', cepages: [['Grenache', 60], ['Syrah', 40]], aromes: ['fraise', 'garrigue', 'poivre'], gout: { tanins: 46, rondeur: 74, structure: 50, fruit: 86, boise: 18 }, garde: [2023, 2024, 2027], note: 3.9, avis: 254, cuvee: 3.8, avisCuvee: 1390 },
    epures:   { nom: 'Les Épures', mil: 2022, app: 'Pic Saint-Loup', region: 'Languedoc', couleur: 'Rouge', cepages: [['Syrah', 70], ['Grenache', 30]], aromes: ['mûre', 'olive noire', 'thym'], gout: { tanins: 60, rondeur: 58, structure: 64, fruit: 78, boise: 24 }, garde: [2025, 2026, 2030], note: null, avis: 0, cuvee: 3.8, avisCuvee: 640 },
    canevas:  { nom: 'Château Canevas', mil: 2018, app: 'Saint-Émilion Grand Cru', region: 'Bordeaux', couleur: 'Rouge', cepages: [['Merlot', 75], ['Cabernet franc', 25]], aromes: ['prune', 'cacao', 'tabac blond'], gout: { tanins: 68, rondeur: 78, structure: 74, fruit: 66, boise: 60 }, garde: [2024, 2026, 2034], note: 4.1, avis: 530, cuvee: 4.0, avisCuvee: 2760 },
    trait:    { nom: 'Blanc de Trait', mil: 2023, app: 'Entre-deux-Mers', region: 'Bordeaux', couleur: 'Blanc', cepages: [['Sauvignon', 70], ['Sémillon', 30]], aromes: ['citron', 'buis', 'pêche'], gout: { tanins: 0, rondeur: 45, structure: 35, fruit: 80, boise: 10 }, garde: [2024, 2024, 2026], note: 3.8, avis: 143, cuvee: 3.7, avisCuvee: 890 }
  },
  offres: [
    { vin: 'croquis', lot: 6, prix: 59.40 }, { vin: 'ebauche', lot: 6, prix: 53.40 },
    { vin: 'maquette', lot: 6, prix: 47.40 }, { vin: 'esquisse', lot: 3, prix: 25.50 },
    { vin: 'epures', lot: 6, prix: 41.40 }, { vin: 'canevas', lot: 6, prix: 77.40 },
    { vin: 'trait', lot: 6, prix: 35.40 }
  ],
  references: [
    { nom: 'Château Le Maine', mil: 2020, app: 'Saint-Émilion Grand Cru', cepages: 'Assemblage du 2020 à vérifier', texte: 'Fiche à compléter : je n’ai pas trouvé de description fiable de ce millésime.', gout: { tanins: 66, rondeur: 80, structure: 72, fruit: 70, boise: 54 } },
    { nom: 'Fleur de Pédesclaux', mil: 2022, app: 'Pauillac', cepages: 'Merlot, cabernet sauvignon, petit verdot', texte: 'Fruits noirs et épices, tanins fins selon un caviste, fermes selon un autre.', gout: { tanins: 74, rondeur: 66, structure: 80, fruit: 70, boise: 58 } }
  ],
  criteres: { rouge: true, lots: [3, 6], prixMax: 10 },
  etat: {
    liste: ['croquis'],
    attente: [],
    cave: ['canevas','canevas','canevas','canevas',null,'croquis', 'ebauche','ebauche','ebauche','ebauche','ebauche','ebauche', 'maquette','maquette','maquette',null,null,null, 'esquisse','esquisse',null,null,'epures','epures', null,null,null,null,null,null],
    prix: { canevas: 12.9, croquis: 9.9, ebauche: 8.9, maquette: 7.9, esquisse: 8.5, epures: 6.9 },
    notes: [
      { vin: 'maquette', note: 4, texte: 'Rond et gourmand, parfait sur une entrecôte.', date: '2026-12-13' },
      { vin: 'esquisse', note: 3, texte: 'Agréable, un peu léger pour moi.', date: '2026-11-21' }
    ],
    histo: [
      { t: 'degustation', vin: 'maquette', n: 1, date: '2026-12-13' },
      { t: 'achat', vin: 'ebauche', n: 6, date: '2026-11-28' },
      { t: 'degustation', vin: 'esquisse', n: 1, date: '2026-11-21' },
      { t: 'ajout', vin: 'canevas', n: 4, date: '2026-10-17' }
    ]
  }
};
