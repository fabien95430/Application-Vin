// Géométrie de la LS117BLACK, relevée sur l'image validée : une unité vaut un pixel de cette image.
// « centre » et « planches » situent les niveaux fermés ; « recul » et « oeil » placent la caméra, de face et au-dessus.
// « rangs » donne les bouteilles de chaque niveau, rangée par rangée en partant du bas ; le niveau « fixe » est le bas du meuble.
// Hauteurs calculées pour que chaque bouteille montre la même longueur sous la planche du dessus.
window.CAVEMODELE = {
  width: 1120, height: 2125, marge: [98, 4], meuble: [905, 2117],
  centre: 414, plafond: 175, planches: [480, 818, 1156, 1494, 1720, 1946], pas: 126, etage: 56,
  rangs: [[5, 4, 3], [5, 4, 3], [5, 4, 3], [5, 4, 3], [5], [5]], fixe: 5,
  recul: 5000, oeil: 2250, sortie: 220,
  planche: [630, 33, 22], axe: 37, rayon: 42, capsule: 14, longueur: 345, etiquette: [166, 280]
};
