// Envoi de la cave à HIE, pour que la tablette de la maison propose un vin. Facultatif : rien ne part sans adresse.
// L'adresse est saisie sur le téléphone et y reste. Elle ne va ni dans ce dépôt, qui est public, ni dans les copies de sauvegarde.
window.MAISON = (() => {
  const CLE = 'macave-hie', lis = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch { return {}; } }, ecris = x => { try { localStorage.setItem(CLE, JSON.stringify(x)); } catch {} };
  const valide = a => { try { const u = new URL(String(a).trim()); return u.protocol === 'https:' && /^\/api\/webhook\/[\w-]{16,}$/.test(u.pathname) ? u.origin + u.pathname : null; } catch { return null; } };
  // Les vins rangés, leur place et ce que montre leur fiche (cépages, arômes, à table, goût, période, note Vivino).
  // Ni prix, ni mes notes de dégustation, ni historique.
  const contenu = e => { const vins = {};
    for (const id of e.cave) if (id && !vins[id]) { const v = e.vins[id], r = vins[id] = { nom: v.nom, mil: v.mil, app: v.app, couleur: v.couleur }; for (const c of ['garde', 'gout', 'photo', 'note']) if (v[c]) r[c] = v[c];
      if (v.cepages?.length) r.cepages = v.cepages; if (v.aromes?.length) r.aromes = v.aromes; r.plats = window.LOGIQUE.plats(v); if (v.plats) r.platsSaisis = true; r.style = window.LOGIQUE.style(v); }
    return { format: 'ma-cave-hie', version: 2, vins, cave: e.cave }; };
  let attente = 0, suivant = null;
  // Renvoie true si la maison a répondu. Une cave déjà envoyée n'est pas renvoyée, sauf si on le demande.
  const envoie = async (e, force = false) => { const m = lis(), corps = JSON.stringify(contenu(e)); if (!m.adresse || (!force && m.envoye === corps)) return null;
    try { const r = await fetch(m.adresse, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: corps, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(r.status); }
    catch { return false; }
    if (lis().adresse === m.adresse) ecris({ adresse: m.adresse, envoye: corps, le: Date.now() }); return true; };
  // Plusieurs changements à la suite ne font qu'un envoi. Sans réseau, l'envoi repart au prochain changement ou à la prochaine ouverture.
  const programme = e => { suivant = e; clearTimeout(attente); if (lis().adresse) attente = setTimeout(() => envoie(suivant), 1500); };
  return { valide, contenu, envoie, programme, etat: lis, relie: a => ecris({ adresse: valide(a) }), coupe: () => { clearTimeout(attente); ecris({}); } };
})();
