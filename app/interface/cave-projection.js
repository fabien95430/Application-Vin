// Géométrie validée de la LS117BLACK, en unités de l'image du meuble (pas des cotes constructeur).
// Les quatre grandes clayettes ont un pas vertical constant ; les deux niveaux du bas sont plus bas.
// Les 11 colonnes sont des intervalles entre 12 tiges fines ; les rails latéraux ne sont pas des colonnes.
// La même géométrie de bouteille est utilisée partout, quel que soit le remplissage.
window.CAVEMODELE = {
  width: 1120, height: 1745, marge: [98, 4], meuble: [905, 1737],
  centre: 414, plafond: 175, planches: [446, 735, 1024, 1313, 1439, 1566],
  pas: 105.81818181818181, etage: 65.2428394475099,
  rangs: [[6, 5, 1], [6, 5, 1], [6, 5, 1], [6, 5, 1], [5], [5]], fixe: 5,
  recul: 5000, oeil: 735, sortie: 380,
  planche: [630, 33, 22], axe: 36.5, rayon: 42, capsule: 14, longueur: 330,
  etiquette: [158, 267], retraitGrille: 24
};
