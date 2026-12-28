// Géométrie de la LS117BLACK, relevée sur l'image validée (les hauteurs des clayettes viennent d'une photo de Fabien) : une unité vaut un pixel de cette image.
// « centre » et « planches » situent les niveaux fermés ; « recul » et « oeil » placent la caméra, de face et au-dessus.
// « rangs » donne les bouteilles de chaque niveau, rangée par rangée en partant du bas ; le niveau « fixe » est le bas du meuble.
window.CAVEMODELE = {
  width: 1120, height: 1745, marge: [98, 4], meuble: [905, 1737],
  centre: 414, plafond: 175, planches: [383, 628, 873, 1118, 1326, 1566], pas: 126, etage: 62,
  rangs: [[5, 4, 3], [5, 4, 3], [5, 4, 3], [5, 4, 3], [5], [5]], fixe: 5,
  recul: 5000, oeil: 1500, sortie: 300,
  planche: [630, 33, 22], axe: 39, rayon: 44, capsule: 14, longueur: 370, etiquette: [178, 300]
};
