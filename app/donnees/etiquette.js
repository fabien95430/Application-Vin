// Lecture d'une étiquette : réduit la photo, l'envoie à la fonction « lire-etiquette » et vérifie sa réponse.
// La cave n'est jamais envoyée. Le code personnel reste sur le téléphone, hors des copies de sauvegarde.
window.ETIQUETTE = (() => {
  const CLE = 'macave-code', COTE = 1600;
  const COULEURS = ['Rouge', 'Blanc', 'Rosé', 'Effervescent'];
  const MESSAGES = { code: 'Ce code personnel n’est pas le bon.', reglage: 'La lecture de photo n’est pas encore réglée dans Supabase.', quota: 'Limite OpenAI atteinte ou crédit épuisé. Remplissez la fiche à la main ou réessayez plus tard.',
    photo: 'Cette photo n’est pas lisible. Essayez-en une autre.', taille: 'Cette photo est trop lourde. Essayez-en une autre.', reseau: 'La lecture de photo ne répond pas. Vérifiez votre connexion et le réglage dans Supabase.', lecture: 'L’étiquette n’a pas pu être lue. Réessayez ou remplissez la fiche à la main.' };
  const erreur = type => Object.assign(new Error(MESSAGES[type] || MESSAGES.lecture), { type });
  const code = () => { try { return localStorage.getItem(CLE) || ''; } catch { return ''; } };
  const retiens = c => { try { if (c) localStorage.setItem(CLE, c); else localStorage.removeItem(CLE); } catch {} };
  const texte = x => typeof x === 'string' ? x.trim().slice(0, 120) : '';
  // Ce qui n'a pas été lu reste vide, pour être complété à la main.
  const nettoie = (x, regions) => { const r = x && typeof x === 'object' ? x : {}, m = r.millesime;
    return { nom: texte(r.nom), mil: Number.isInteger(m) && m >= 1900 && m <= 2099 ? m : null, app: texte(r.appellation), couleur: COULEURS.includes(r.couleur) ? r.couleur : '', region: regions.includes(r.region) ? r.region : '' }; };
  // Redessiner la photo l'allège et retire aussi le lieu et la date de prise de vue.
  const reduit = async fichier => { const u = URL.createObjectURL(fichier);
    try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, COTE / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .85); }
    catch { throw erreur('photo'); } finally { URL.revokeObjectURL(u); } };
  const lis = async (photo, adresse, regions, va = (...a) => fetch(...a)) => { let r, j;
    try { r = await va(adresse, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-code': encodeURIComponent(code()) }, body: JSON.stringify({ photo }), signal: AbortSignal.timeout(60000) }); } catch { throw erreur('reseau'); }
    try { j = await r.json(); } catch { throw erreur('lecture'); }
    if (!r.ok) { if (r.status === 401) retiens(''); throw erreur(j?.erreur); }
    const f = nettoie(j, regions); if (!f.nom && !f.mil && !f.app) throw erreur('lecture'); return f; };
  return { code, retiens, nettoie, reduit, lis };
})();
