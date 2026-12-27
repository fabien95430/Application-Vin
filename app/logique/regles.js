// Règles métier, sans aucun lien avec l'affichage.
window.LOGIQUE = (() => {
  const AXES = [['tanins', 'Tanins'], ['rondeur', 'Rondeur'], ['structure', 'Structure'], ['fruit', 'Fruit'], ['boise', 'Boisé']];
  const unitaire = o => o.prix / o.lot;
  const motifsRejet = (o, v, c) => {
    const m = [];
    if (c.rouge && v.couleur !== 'Rouge') m.push('vin ' + v.couleur.toLowerCase());
    if (!c.lots.includes(o.lot)) m.push('lot de ' + o.lot);
    if (unitaire(o) >= c.prixMax) m.push('10 € ou plus'.replace('10', c.prixMax));
    return m;
  };
  // Un vin sans note de millésime passe après les autres : la note de la cuvée ne la remplace jamais.
  const parNote = vins => (a, b) => (vins[b.vin].note ?? -1) - (vins[a.vin].note ?? -1) || vins[b.vin].avis - vins[a.vin].avis;
  // Profil = références (poids 2) + vins dégustés, attirés ou repoussés selon ma note.
  const profil = (refs, notes, vins) => {
    const p = {};
    for (const [k] of AXES) {
      let s = 0, w = 0;
      refs.forEach(r => { s += r.gout[k] * 2; w += 2; });
      const base = s / w;
      notes.forEach(n => { const q = (n.note - 3) / 2, v = vins[n.vin].gout[k]; if (q > 0) { s += v * q; w += q; } else if (q < 0) { s += (2 * base - v) * -q * .5; w += -q * .5; } });
      p[k] = Math.max(0, Math.min(100, Math.round(s / w)));
    }
    return p;
  };
  const ecart = (v, p) => AXES.reduce((s, [k]) => s + Math.abs(v.gout[k] - p[k]), 0) / AXES.length;
  const ressemblance = (v, p) => { const e = ecart(v, p); return e < 6 ? 'Très proche' : e < 12 ? 'Proche' : e < 20 ? 'Assez différent' : 'Différent'; };
  const phase = (g, an) => an < g[0] ? 'À attendre' : an > g[2] ? 'Passé' : g[1] && an >= g[1] ? 'À son apogée' : 'Prêt à boire';
  const compte = l => l.reduce((m, x) => (x && (m[x] = (m[x] || 0) + 1), m), {});
  return { AXES, unitaire, motifsRejet, parNote, profil, ecart, ressemblance, phase, compte };
})();
