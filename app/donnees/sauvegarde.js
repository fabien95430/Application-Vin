// Lecture, enregistrement, export et restauration des données personnelles.
// Tout reste dans le navigateur du téléphone. Seul l'envoi facultatif à HIE en sort (maison.js).
window.SAUVEGARDE = (() => {
  // NIVEAUX : places de chaque clayette, de haut en bas, puis du bas du meuble.
  const FORMAT = 'ma-cave', VERSION = 2, NIVEAUX = [12, 12, 12, 12, 5, 5], PLACES = NIVEAUX.reduce((a, b) => a + b), MAX_REFERENCES = 4;
  // Niveau et rang d'une place, à partir de son numéro.
  const place = i => { let niveau = 0; while (i >= NIVEAUX[niveau]) i -= NIVEAUX[niveau++]; return { niveau, rang: i }; };
  const debut = niveau => NIVEAUX.slice(0, niveau).reduce((a, b) => a + b, 0);
  // Jusqu'à la version 1, la cave avait 30 places : cinq clayettes de six. Chaque bouteille garde sa clayette ;
  // la sixième place de la dernière clayette devient la première du bas du meuble.
  const ancienne = cave => Array.isArray(cave) && cave.length <= 30;
  const enPlaces = cave => { const c = Array(PLACES).fill(null); if (!Array.isArray(cave)) return c;
    cave.slice(0, PLACES).forEach((id, i) => { const n = Math.floor(i / 6), k = i % 6; c[!ancienne(cave) ? i : n === 4 && k === 5 ? debut(5) : debut(n) + k] = id; }); return c; };
  const COULEURS = ['Rouge', 'Blanc', 'Rosé', 'Effervescent'];
  const vide = criteres => ({ vins: {}, cave: Array(PLACES).fill(null), attente: [], prix: {}, notes: [], histo: [], liste: [], criteres: JSON.parse(JSON.stringify(criteres)), references: null, exporte: null });
  const texte = (x, max = 120) => typeof x === 'string' ? x.slice(0, max) : '';
  const nombre = (x, min, max) => typeof x === 'number' && isFinite(x) && x >= min && x <= max ? x : null;
  const date = x => /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : null;
  const liste = x => Array.isArray(x) ? x : [];
  const objet = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  const vin = x => {
    const v = objet(x), mil = nombre(v.mil, 1900, 2100), nom = texte(v.nom).trim(); if (!nom || !mil) return null;
    const g = Array.isArray(v.garde) ? v.garde.map(y => nombre(y, 1900, 2200)) : [], go = objet(v.gout), axes = ['tanins', 'rondeur', 'structure', 'fruit', 'boise'].map(k => [k, nombre(go[k], 0, 100)]);
    const r = { nom, mil, app: texte(v.app) || 'Appellation non précisée', region: texte(v.region) || 'Non précisée', couleur: COULEURS.includes(v.couleur) ? v.couleur : 'Rouge', note: nombre(v.note, 0, 5), avis: nombre(v.avis, 0, 1e9) || 0, cuvee: nombre(v.cuvee, 0, 5), avisCuvee: nombre(v.avisCuvee, 0, 1e9) || 0 };
    if (g[0] && g[2] && g[0] <= g[2]) r.garde = [g[0], g[1], g[2]];
    if (axes.every(a => a[1] !== null)) r.gout = Object.fromEntries(axes);
    r.cepages = liste(v.cepages).filter(c => Array.isArray(c) && texte(c[0])).map(c => [texte(c[0], 60), nombre(c[1], 0, 100) || 0]);
    r.aromes = liste(v.aromes).map(a => texte(a, 60)).filter(Boolean);
    if (texte(v.plats).trim()) r.plats = texte(v.plats).trim();
    if (/^\.\.\/analyses\/[a-z0-9-]+\/bouteilles\/[\w-]+\.(webp|jpe?g|png)$/i.test(v.photo)) r.photo = v.photo;
    return r;
  };
  // Vin de référence : une copie complète, qui reste valable si le vin quitte la cave.
  const reference = x => { const v = vin(x); if (!v || !v.gout) return null; const r = { nom: v.nom, mil: v.mil, app: v.app, cepages: texte(x.cepages, 200), texte: texte(x.texte, 400), gout: v.gout };
    if (typeof x.vin === 'string' && /^[A-Za-z][\w-]{0,160}$/.test(x.vin)) r.vin = x.vin; return r; };
  // Ne garde que des données bien formées : un fichier abîmé ne doit pas casser l'application.
  const nettoie = (brut, criteres) => {
    const b = objet(brut), e = vide(criteres), ok = id => typeof id === 'string' && Object.hasOwn(e.vins, id);
    for (const [id, x] of Object.entries(objet(b.vins))) { const v = /^[A-Za-z][\w-]{0,160}$/.test(id) && vin(x); if (v) e.vins[id] = v; }
    enPlaces(b.cave).forEach((id, i) => { if (ok(id)) e.cave[i] = id; });
    e.attente = liste(b.attente).filter(ok);
    for (const [id, p] of Object.entries(objet(b.prix))) if (ok(id) && nombre(p, 0, 1e6) !== null) e.prix[id] = p;
    e.notes = liste(b.notes).filter(n => n && ok(n.vin) && [1, 2, 3, 4, 5].includes(n.note) && date(n.date)).map(n => ({ vin: n.vin, note: n.note, texte: texte(n.texte, 2000), date: n.date }));
    e.histo = liste(b.histo).filter(h => h && ok(h.vin) && ['achat', 'ajout', 'degustation', 'correction'].includes(h.t) && nombre(h.n, 1, 1000) && date(h.date)).map(h => ({ t: h.t, vin: h.vin, n: h.n, date: h.date, ...(h.t === 'achat' && nombre(h.prix, 0, 1e6) !== null ? { prix: h.prix } : {}) }));
    e.liste = liste(b.liste).filter(x => typeof x === 'string' && /^o-[a-z0-9-]{1,160}$/.test(x));
    const c = objet(b.criteres), lots = liste(c.lots).filter(n => n === 3 || n === 6);
    if (typeof c.rouge === 'boolean') e.criteres.rouge = c.rouge;
    if (lots.length) e.criteres.lots = lots;
    if (nombre(c.prixMax, 1, 1000)) e.criteres.prixMax = c.prixMax;
    const refs = liste(b.references).map(x => reference(x)).filter(Boolean).slice(0, MAX_REFERENCES);
    if (refs.length) e.references = refs; // null : les références de départ
    e.exporte = date(b.exporte);
    return e;
  };
  const enFichier = (etat, jour) => JSON.stringify({ format: FORMAT, version: VERSION, date: jour, donnees: etat }, null, 2);
  const depuisFichier = (contenu, criteres) => {
    let f; try { f = JSON.parse(contenu); } catch { throw new Error('Ce fichier n’est pas une sauvegarde lisible.'); }
    if (!f || f.format !== FORMAT) throw new Error('Ce fichier n’est pas une sauvegarde de Ma Cave.');
    if (!(f.version <= VERSION)) throw new Error('Cette sauvegarde vient d’une version plus récente de l’application.');
    return { date: date(f.date), etat: nettoie(f.donnees, criteres) };
  };
  const bouteilles = e => [...e.cave, ...e.attente].filter(Boolean).length;
  return { MAX_REFERENCES, NIVEAUX, place, debut, ancienne, enPlaces, vide, vin, nettoie, enFichier, depuisFichier, bouteilles };
})();
