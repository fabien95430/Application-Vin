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
  // Avec quoi le boire : mes plats s'ils sont saisis, sinon une suggestion d'après le cépage principal, puis l'appellation, la région et la couleur.
  const ACCORDS = { merlot: ['Magret de canard', 'rôti de veau', 'brie'], cabernet: ['Entrecôte', 'gigot d’agneau', 'cantal'], syrah: ['Agneau rôti', 'grillades', 'olives'], grenache: ['Grillades', 'ratatouille', 'tajine'], pinot: ['Poulet rôti', 'bœuf bourguignon', 'brie'], gamay: ['Charcuterie', 'poulet rôti', 'saint-marcellin'], malbec: ['Confit de canard', 'cassoulet', 'cantal'],
    sauvignon: ['Poisson grillé', 'chèvre frais', 'asperges'], chardonnay: ['Volaille à la crème', 'saint-jacques', 'comté'], alsace: ['Choucroute', 'poisson', 'munster'], liquoreux: ['Foie gras', 'roquefort', 'tarte aux fruits'],
    Rouge: ['Viande rouge', 'volaille rôtie', 'fromage affiné'], Blanc: ['Poisson', 'fruits de mer', 'fromage de chèvre'], Rosé: ['Grillades', 'salade composée', 'tapas'], Effervescent: ['Apéritif', 'saint-jacques', 'comté'] };
  const INDICES = { Rouge: [[/merlot/, 'merlot'], [/cabernet/, 'cabernet'], [/syrah|mourvedre/, 'syrah'], [/grenache|carignan|cinsault/, 'grenache'], [/pinot noir/, 'pinot'], [/gamay/, 'gamay'], [/malbec|tannat|^cot$/, 'malbec'],
      [/pomerol|saint-emilion|fronsac|castillon/, 'merlot'], [/medoc|pauillac|margaux|saint-julien|saint-estephe|graves|pessac/, 'cabernet'], [/cahors|madiran/, 'malbec'], [/cornas|cote-rotie|hermitage|saint-joseph/, 'syrah'], [/chinon|bourgueil|saumur/, 'cabernet'], [/beaujolais|morgon|brouilly|fleurie/, 'gamay'], [/bourgogne/, 'pinot'], [/bordeaux/, 'cabernet'], [/rhone|languedoc|roussillon|provence|corse/, 'grenache']],
    Blanc: [[/sauternes|barsac|monbazillac|cadillac|loupiac/, 'liquoreux'], [/sauvignon/, 'sauvignon'], [/chardonnay/, 'chardonnay'], [/riesling|gewurztraminer|pinot gris|sylvaner/, 'alsace'], [/sancerre|pouilly-fume|entre-deux-mers/, 'sauvignon'], [/bourgogne|chablis|macon|meursault/, 'chardonnay'], [/alsace/, 'alsace']] };
  const simple = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const plats = v => { const miens = String(v.plats || '').split(',').map(x => x.trim()).filter(Boolean); if (miens.length) return miens;
    const regles = INDICES[v.couleur] || [], cepage = [...(v.cepages || [])].sort((a, b) => (b[1] || 0) - (a[1] || 0))[0]?.[0];
    // Les liquoreux d'abord : leur appellation compte plus que leur cépage.
    const cle = (v.couleur === 'Blanc' && regles[0][0].test(simple(v.app)) && 'liquoreux') || [cepage, v.app, v.region].map(simple).map(t => t && regles.find(([r]) => r.test(t))?.[1]).find(Boolean);
    return ACCORDS[cle || v.couleur] || ACCORDS.Rouge; };
  const compte = l => l.reduce((m, x) => (x && (m[x] = (m[x] || 0) + 1), m), {});
  // Choix des places d'un vin. Toucher une place prise la libère ; quand toutes les bouteilles sont placées, la plus ancienne change de place.
  const bascule = (choix, i, max) => choix.includes(i) ? choix.filter(x => x !== i) : [...choix, i].slice(-max);
  // Met le plus de bouteilles possible sur un niveau ; celles qui n'y tiennent pas gardent leur place.
  const toutIci = (choix, places, max) => { const ici = places.slice(0, max); return [...choix.filter(i => !ici.includes(i)).slice(0, max - ici.length), ...ici]; };
  // Déplace un vin sur ses places choisies. Les autres vins ne bougent pas ; le surplus attend d'être rangé.
  const range = (cave, attente, id, choix) => { const n = [...cave, ...attente].filter(x => x === id).length, pris = choix.filter(i => !cave[i] || cave[i] === id).slice(0, n);
    return { cave: cave.map((x, i) => pris.includes(i) ? id : x === id ? null : x), attente: [...attente.filter(x => x !== id), ...Array(n - pris.length).fill(id)] }; };
  return { bascule, toutIci, range, AXES, unitaire, motifsRejet, parNote, profil, ecart, ressemblance, phase, plats, compte };
})();
