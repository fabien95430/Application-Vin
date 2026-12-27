// Lit les analyses de ventes publiées dans le dossier « analyses » du dépôt.
// Chaque fichier est vérifié : une offre incomplète est écartée et signalée, jamais complétée.
window.ANALYSES = (() => {
  const FORMAT = 'ma-cave-analyse', VERSION = 1, RACINE = '../analyses/', MAX = 6;
  const DOSSIER = /^\d{4}-\d{2}-\d{2}-[a-z0-9-]{1,60}$/, FICHIER = /^(captures|bouteilles)\/[a-z0-9][a-z0-9_-]{0,80}\.(webp|jpe?g|png)$/i;
  const nb = (x, min, max) => typeof x === 'number' && isFinite(x) && x >= min && x <= max ? x : null;
  const txt = x => typeof x === 'string' ? x.trim().slice(0, 160) : '';
  const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  const note = x => { const n = nb(obj(x).note, 1, 5); return n === null ? [null, 0] : [n, nb(obj(x).avis, 0, 1e9) || 0]; };
  const lisOffre = (brut, dossier) => {
    const o = obj(brut), manque = [], nom = txt(o.nom), mil = nb(o.millesime, 1900, 2100), lot = nb(o.lot, 1, 60), prix = nb(o.prix_lot, .01, 1e5);
    if (!nom) manque.push('nom'); if (!mil) manque.push('millésime'); if (!lot || lot % 1) manque.push('lot'); if (!prix) manque.push('prix du lot');
    if (!/^[a-z0-9-]{1,60}$/.test(o.id)) manque.push('identifiant');
    if (!['Rouge', 'Blanc', 'Rosé', 'Effervescent'].includes(o.couleur)) manque.push('couleur');
    if (manque.length) return { erreur: `${nom || 'Offre sans nom'} : ${manque.join(', ')} à vérifier` };
    const [n, avis] = note(obj(o.vivino).millesime), [cuvee, avisCuvee] = note(obj(o.vivino).cuvee), g = obj(o.garde);
    const brutVin = { nom, mil, app: txt(o.appellation), region: txt(o.region), couleur: o.couleur, note: n, avis, cuvee, avisCuvee, gout: o.gout, aromes: o.aromes,
      cepages: (Array.isArray(o.cepages) ? o.cepages : []).map(c => [obj(c).nom, obj(c).part]), garde: [g.des, g.apogee, g.avant], photo: FICHIER.test(o.bouteille) ? RACINE + dossier + '/' + o.bouteille : '' };
    return { vin: window.SAUVEGARDE.vin(brutVin), offre: { lot, prix, capture: FICHIER.test(o.capture) ? RACINE + dossier + '/' + o.capture : null, remarque: txt(o.remarque) } };
  };
  const lisVente = (brut, dossier) => {
    const f = obj(brut); if (f.format !== FORMAT || !(f.version <= VERSION) || !Array.isArray(f.offres)) throw new Error('format inconnu');
    const v = { dossier, date: dossier.slice(0, 10), nom: txt(f.vente) || 'Vente sans nom', offres: [], vins: {}, erreurs: [] };
    f.offres.slice(0, 300).forEach(o => { const r = lisOffre(o, dossier); if (r.erreur) return v.erreurs.push(r.erreur); const id = `o-${dossier}--${o.id}`;
      if (v.vins[id]) return v.erreurs.push(`${r.vin.nom} : identifiant en double`); v.vins[id] = r.vin; v.offres.push({ vin: id, ...r.offre }); });
    return v;
  };
  const dossiers = x => (Array.isArray(x) ? x : []).filter(d => typeof d === 'string' && DOSSIER.test(d)).sort().reverse();
  const charge = async (va = (...a) => fetch(...a)) => {
    const json = async u => { const r = await va(RACINE + u, { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
    const l = dossiers(await json('index.json')).slice(0, MAX);
    const r = await Promise.allSettled(l.map(async d => lisVente(await json(d + '/analyse.json'), d)));
    return { ventes: r.filter(x => x.status === 'fulfilled').map(x => x.value), illisibles: l.filter((_, i) => r[i].status === 'rejected') };
  };
  return { lisVente, dossiers, charge, FICHIER, DOSSIER };
})();
