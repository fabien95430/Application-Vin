{
const R = window.REGLAGES, X0 = window.EXEMPLES, S = window.SAUVEGARDE, L = window.LOGIQUE, CLE = 'macave-1', AN = new Date().getFullYear();
const $ = s => document.querySelector(s), dlg = $('#fiche');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Deux modes : mes données (enregistrées) et les exemples (jamais enregistrés).
let demo = false, E, illisible = false;
const lit = () => { let t = null; try { t = localStorage.getItem(CLE); } catch {} if (!t) return S.vide(R.criteres); try { const b = JSON.parse(t); if (S.ancienne(b?.cave)) try { if (!localStorage.getItem(CLE + '-30-places')) localStorage.setItem(CLE + '-30-places', t); } catch {} return S.nettoie(b, R.criteres); } catch { illisible = true; try { localStorage.setItem(CLE + '-abimee', t); } catch {} return S.vide(R.criteres); } };
// Ventes lues dans le dépôt. La liste d'achats peut mélanger plusieurs ventes.
let ventes = [], illisibles = [], lecture = 'encours', choisie = null;
const vente = () => ventes.find(v => v.dossier === choisie) || ventes[0];
const D = { analyse: X0.analyse,
  get references() { return E.references || R.references; },
  get vins() { return demo ? X0.vins : Object.assign({}, ...ventes.map(v => v.vins)); },
  get offres() { return demo ? X0.offres : vente()?.offres || []; },
  get toutes() { return demo ? X0.offres : ventes.flatMap(v => v.offres); } };
E = lit();
const garde = () => { if (demo) return true; try { localStorage.setItem(CLE, JSON.stringify(E)); return true; } catch { dit('Enregistrement impossible : la mémoire du téléphone est pleine'); return false; } };
const V = () => ({ ...D.vins, ...E.vins });
const eur = n => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const dec = n => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nbr = n => n.toLocaleString('fr-FR'), pl = (n, m) => `${nbr(n)} ${m}${n > 1 ? 's' : ''}`;
const jour = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// « 27 déc. » : une phrase qui finit par cette date n'a pas besoin d'un second point.
const court = s => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
// Bouteille dessinée pour un vin sans photo : le verre suit sa couleur, l'étiquette porte son nom, son millésime et son appellation.
const TYPES = { Rouge: ['rouge', 572, '#4a1020'], Blanc: ['blanc', 627, '#3a3a1c'], Rosé: ['rose', 572, '#6b2a22'], Effervescent: ['effervescent', 645, '#1f3323'] };
const lignesNom = nom => { for (const max of [13, 16, 20, 26, 40]) { const l = []; for (const m of nom.replace(/(^|\s)(de la|de|du|des|la|le|les|et)\s+/gi, '$1$2\u00a0').split(/[ \t]+/)) if (l.length && (l[l.length - 1] + ' ' + m).length <= max) l[l.length - 1] += ' ' + m; else l.push(m); if (l.length <= 3 || max === 40) return l.slice(0, 4); } };
const dessin = (v, c = 'b') => { const [type, haut, encre] = TYPES[v.couleur] || TYPES.Rouge, l = lignesNom(String(v.nom || '')), app = /non précisée/i.test(v.app || '') ? '' : String(v.app || '');
  const t = Math.min(35, 186 / (.52 * Math.max(...l.map(x => x.length), 1)), 104 / l.length), y0 = haut + 156 - (l.length - 1) * t * .52, p = Math.min(17, 182 / (.47 * Math.max(app.length, 1)));
  return `<svg class="${c} dessin" viewBox="0 0 330 1100" aria-hidden="true"><image href="interface/img/type-${type}.webp" width="330" height="1100"/><g text-anchor="middle" font-family="'Playfair Display',Georgia,serif" fill="${encre}">${l.map((x, i) => `<text x="165" y="${(y0 + i * t * 1.04 + t * .3).toFixed(1)}" font-size="${t.toFixed(1)}" font-weight="500">${esc(x)}</text>`).join('')}${v.mil ? `<text x="165" y="${haut + 243}" font-size="25" font-weight="500" fill="#8f6c2c">${esc(v.mil)}</text>` : ''}${app ? `<text x="165" y="${haut + 278}" font-size="${p.toFixed(1)}">${esc(app)}</text>` : ''}</g></svg>`; };
const img = (id, c = 'b') => { const v = V()[id]; return v?.photo ? `<img class="${c} photo" src="${esc(v.photo)}" alt="" width="330" height="1100">` : demo && X0.vins[id] ? `<img class="${c}" src="interface/img/${id}.webp" alt="" width="330" height="1100">` : dessin(v || {}, c); };
const imgRef = r => V()[r.vin] ? img(r.vin) : dessin({ ...r, couleur: 'Rouge' });
const profil = () => L.profil(D.references, E.notes.filter(n => V()[n.vin]?.gout), V());
let vue = 'achats', tri = 'note', neufs = [], filtre = null, rep = 'region', volet = 'gouts', sceneCave = null, clayette = -1;
// À l'arrivée, la porte de la cave est fermée : elle s'ouvre quand on la touche.
const FERMEE = { porte: 0, ouverte: false }; let reprisePorte = FERMEE;

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 3 1.1-6.1L3.200 9.600l6.1-.8z"/></svg>';
const etoiles = n => `<span class="et2" role="img" aria-label="${n} sur 5">${[1, 2, 3, 4, 5].map(i => STAR.replace('<svg', `<svg class="${i <= n ? 'p' : ''}"`)).join('')}</span>`;
const barres = (g, p) => L.AXES.map(([k, n]) => `<div class="axe"><span>${n}</span><span class="rail"><i style="width:${g[k]}%"></i>${p ? `<s style="left:${p[k]}%"></s>` : ''}</span></div>`).join('');

// Une ligne par offre, avec la note et le goût. Le lot, la capture et l'ajout à la liste sont dans la fiche.
const ligneOffre = (o, v, p) => `<button class="offre" data-a="vin" data-v="${o.vin}">${img(o.vin)}<span><h2>${esc(v.nom)}</h2><p class="app">${eur(L.unitaire(o))} la bouteille</p>${E.liste.includes(o.vin) ? '<p class="pris">Dans ma liste</p>' : ''}</span>
  <span class="did ${tri === 'note' ? 'on' : ''}">${v.note ? `<span class="cache">Note Vivino </span>${dec(v.note)}` : '<span class="cache">Pas de note Vivino</span><span aria-hidden="true">–</span>'}</span><span class="did ${tri === 'gout' ? 'on' : ''}">${v.gout ? L.ressemblance(v, p) : '<span class="cache">Goût non renseigné</span><span aria-hidden="true">–</span>'}</span></button>`;
// Même bandeau bordeaux que la page Cave, avec son verre sous le titre. Il reste en place.
const HAUT_ACHATS = '<header class="achats-haut"><h1>Achats</h1></header>';
function achats() {
  const choix = !demo && ventes.length > 1 ? `<label class="choix"><span class="cache">Vente affichée</span><select id="choixvente">${ventes.map(v => `<option value="${esc(v.dossier)}" ${v === vente() ? 'selected' : ''}>${esc(v.nom)}, ${court(v.date)}</option>`).join('')}</select></label>` : '';
  if (!D.offres.length) { $('#barre').classList.add('off');
    const vide = lecture !== 'encours' && lecture !== 'echec' && !ventes.length && !illisibles.length;
    const [t, m] = lecture === 'encours' ? ['', ''] : lecture === 'echec' ? ['Analyses indisponibles', 'Vérifiez votre connexion, puis réessayez.'] : illisibles.length && !ventes.length ? ['Analyse illisible', `Le fichier ${illisibles[0]} ne respecte pas le format attendu.`] : ventes.length ? ['Aucune offre lisible', vente().erreurs.slice(0, 5).join('. ')] : ['', ''];
    $('#achats').innerHTML = `${HAUT_ACHATS}${choix}${vide ? `<p class="sous">Aucune vente pour le moment.</p><ol class="etapes"><li><h2>Envoyez la vidéo</h2><p>Filmez une vente Veepee et envoyez-la à ChatGPT.</p></li><li><h2>Choisissez vos vins</h2><p>Les offres s’affichent ici, de la mieux notée à la moins bien notée.</p></li><li><h2>Confirmez l’achat</h2><p>Après la commande sur Veepee, les bouteilles entrent dans votre cave.</p></li></ol><button class="btn creux large" data-a="demo" data-v="1">Voir avec des exemples</button>`
      : t ? `<div class="rien">${dessin({ nom: 'Ma Cave' })}<h2>${t}</h2><p>${esc(m)}</p>${lecture === 'echec' ? '<button class="btn" data-a="relire">Réessayer</button>' : ''}<button class="btn creux" data-a="demo" data-v="1">Voir avec des exemples</button></div>` : '<p class="sous" role="status">Lecture des analyses</p>'}`; return; }
  const vins = V(), p = profil(), c = E.criteres;
  const tout = D.offres.map(o => ({ ...o, rejet: L.motifsRejet(o, vins[o.vin], c) }));
  const valides = tout.filter(o => !o.rejet.length), non = tout.filter(o => o.rejet.length), sansGout = tri === 'gout' ? valides.filter(o => !vins[o.vin].gout) : [], ok = valides.filter(o => !sansGout.includes(o));
  ok.sort(tri === 'note' ? L.parNote(vins) : (a, b) => L.ecart(vins[a.vin], p) - L.ecart(vins[b.vin], p));
  const erreurs = demo ? [] : vente().erreurs, ecartes = non.length + sansGout.length + erreurs.length;
  let h = `${HAUT_ACHATS}
  ${choix || (demo ? '' : `<p class="sous">${esc(vente().nom)}, ${court(vente().date)}</p>`)}
  <div class="colonnes" role="group" aria-label="Classer les vins"><button data-a="tri" data-v="note" aria-pressed="${tri === 'note'}" aria-label="Mieux notés">Note</button><button data-a="tri" data-v="gout" aria-pressed="${tri === 'gout'}" aria-label="Proches de mes goûts">Goût</button></div>`;
  h += ok.length ? ok.map(o => ligneOffre(o, vins[o.vin], p)).join('') : `<p class="ecart">${valides.length ? 'Le goût de ces vins n’est pas renseigné.' : 'Aucune offre ne correspond à vos critères.'}</p>${valides.length ? '' : '<button class="btn creux" data-a="criteres">Changer les critères</button>'}`;
  if (ecartes) h += `<details class="ecart"><summary>${pl(ecartes, 'offre')} non affichée${ecartes > 1 ? 's' : ''}</summary><ul>${non.map(o => `<li>${esc(vins[o.vin].nom)} : ${o.rejet.join(', ')}</li>`).join('')}${sansGout.map(o => `<li>${esc(vins[o.vin].nom)} : goût non renseigné</li>`).join('')}${erreurs.map(x => `<li>À corriger dans l’analyse. ${esc(x)}</li>`).join('')}</ul></details>`;
  $('#achats').innerHTML = h;
  const sel = D.toutes.filter(o => E.liste.includes(o.vin)), b = $('#barre'), vis = vue === 'achats' && sel.length;
  b.classList.toggle('off', !vis); $('#achats').classList.toggle('liste-ouverte', !!sel.length);
  if (sel.length) b.innerHTML = `<b>Voir ma liste</b><span>${pl(sel.length, 'lot')}, ${eur(sel.reduce((s, o) => s + o.prix, 0))}</span>`;
}
const phaseDe = id => { const g = V()[id].garde; return g ? L.phase(g, AN) : 'Période à compléter'; };
// Étiquette posée sur la bouteille en volume : la zone d'étiquette de la vraie photo, sinon le nom enregistré.
const etiquette = (id, v) => { const base = { lignes: lignesNom(String(v.nom || '')), mil: v.mil, app: /non précisée/i.test(v.app || '') ? '' : v.app };
  if (v.photo) return { ...base, src: v.photo, zone: [.17, .51, .66, .30] };
  return demo && X0.vins[id] ? { ...base, src: `interface/img/${id}.webp`, zone: [.155, ['esquisse', 'epures'].includes(id) ? .573 : .524, .675, .274] } : base; };
const nomNiveau = r => r === S.NIVEAUX.length - 1 ? 'Bas du meuble' : `Clayette ${r + 1}`;
// La cave ne se dessine pas derrière le verre pendant l'ouverture.
let accueil = true;
const montreCave = () => sceneCave?.visible(vue === 'cave' && !accueil);
const ouverture = () => { accueil = true; $('#cave').scrollTop = 0; va(Object.keys(E.vins).length || demo ? 'cave' : 'achats');
  window.LANCEMENT.joue({ cave: vue === 'cave', prepare: () => sceneCave?.visible(true, true), prete: () => !sceneCave || sceneCave.prete(), finie: () => { accueil = false; montreCave(); if (illisible) { illisible = false; setTimeout(() => dit('Données illisibles : une copie a été mise de côté'), 1200); } } }); };
function cave() {
  reprisePorte=sceneCave?.state?.()??reprisePorte; sceneCave?.dispose(); sceneCave = null;
  const vins = V(), tous = [...E.cave, ...E.attente].filter(Boolean), c = L.compte(tous), libre = E.cave.filter(x => !x).length;
  const phases = [...new Set(Object.keys(c).map(phaseDe))]; if (filtre && !phases.includes(filtre)) filtre = null;
  // Affichage simple, quand le téléphone ne sait pas dessiner les volumes.
  const cases = S.NIVEAUX.map((n, r) => `<p class="sous">${nomNiveau(r)}</p><div class="etage">${E.cave.slice(S.debut(r), S.debut(r) + n).map((id, k) => { const i = S.debut(r) + k;
    return `<button class="case ${id ? (filtre && phaseDe(id) !== filtre ? '' : 'ok') : 'vide'} ${neufs.includes(i) ? 'neuf' : ''}" data-a="${id ? 'vin' : 'placer'}" data-v="${id || i}" aria-label="${id ? esc(vins[id].nom) + ' ' + vins[id].mil : `Emplacement libre, ${nomNiveau(r).toLowerCase()}`}">${id ? `<img src="interface/img/col-${demo && X0.vins[id] ? id : 'vierge'}.webp" alt="">` : ''}</button>`; }).join('')}</div>`).join('');
  // Sur une ligne sous le meuble : nombre de bouteilles, filtres et ajout. Toucher le filtre choisi, ou le nombre, remontre tout.
  const pied = `<div class="cave-pied"><button class="nombre" data-a="filtre" data-v="" aria-pressed="${!filtre}" aria-label="${pl(tous.length, 'bouteille')}, ${pl(libre, 'place')} libre${libre > 1 ? 's' : ''}, tout montrer"><b>${tous.length}</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2.500h4M10.300 2.500v6C8.300 10 7.500 11 7.500 13v8.500h9V13c0-2-.8-3-2.800-4.500v-6M7.500 14.500h9M7.500 18.500h9"/></svg></button>
  <div class="tri" role="group" aria-label="Filtrer les bouteilles">${phases.map(x => `<button data-a="filtre" data-v="${filtre === x ? '' : x}" aria-pressed="${filtre === x}"><span>${x} <i>${tous.filter(id => phaseDe(id) === x).length}</i></span></button>`).join('')}</div>
  <button class="rond" data-a="nouveau" aria-label="Ajouter une bouteille"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>`;
  const hauteur = $('#cave').scrollTop, lu = $('#cave .defile')?.scrollTop;
  $('#cave').innerHTML = `<div class="cave-haut"></div><div class="cave-fond"></div><h1 class="cave-titre">Ma Cave</h1>
  <div class="cave3d" id="cave3d"><div class="cave3d-scene"><img class="cave3d-base" src="interface/img/cave3d/caisson-fixe.webp" alt=""><canvas role="img" aria-label="Cave La Sommelière LS117BLACK, cinq clayettes et le bas du meuble"></canvas><div class="cave3d-hits" role="group" aria-label="Clayettes"></div></div>
  <div class="meuble ${filtre ? 'filtre' : ''}">${cases}</div></div>
  <div class="feuille">${pied}<div class="defile"><div class="cave3d-detail" hidden aria-live="polite"></div>
  ${E.attente.length ? `<p class="sous" style="margin-top:20px">À ranger : ${Object.entries(L.compte(E.attente)).map(([id, n]) => `${n} ${esc(vins[id].nom)}`).join(', ')}. Touchez un emplacement libre pour les placer.</p>` : ''}
  <h2 class="sec">Mes vins</h2>${Object.entries(c).filter(([id]) => !filtre || phaseDe(id) === filtre).map(([id, n]) => `<button class="lig" data-a="vin" data-v="${id}">${img(id)}<span><h3>${esc(vins[id].nom)}</h3><p class="app">${esc(vins[id].app)}, ${vins[id].mil}<br>${phaseDe(id)}</p></span><span class="q" aria-label="${pl(n, 'bouteille')}">${n}</span></button>`).join('') || '<p class="ecart" style="padding-top:6px">Votre cave est vide. Touchez un emplacement ou le bouton + pour ranger votre première bouteille.</p>'}</div></div>`;
  // Le filtre choisi reste visible quand la rangée dépasse l'écran.
  const tri = $('#cave .tri'), pris = tri.querySelector('[aria-pressed=true]'); if (pris) tri.scrollLeft = pris.offsetLeft - tri.offsetLeft - 40;
  const host = $('#cave3d'), detail = $('#cave .cave3d-detail');
  // Hauteur prise par le titre et la ligne du dessous : le reste de l'écran lui revient, pour le voir en entier sans défiler.
  $('#cave').style.setProperty('--entete', $('.cave-titre').offsetHeight + parseFloat(getComputedStyle(host).marginTop) + $('.cave-pied').offsetHeight + 'px');
  const afficheClayette = r => {
    clayette = r; detail.hidden = r < 0; if (r < 0) { detail.innerHTML = ''; return; }
    const d0=S.debut(r), places=E.cave.slice(d0,d0+S.NIVEAUX[r]);
    detail.innerHTML=`<div class="cave3d-detail-tete"><div><h2>${nomNiveau(r)}</h2><p class="sous">${pl(places.filter(Boolean).length,'bouteille')} · ${pl(places.filter(x=>!x).length,'place')} libre${places.filter(x=>!x).length>1?'s':''}</p></div><button class="lien" type="button" data-a="clayette-fermer">Fermer</button></div><div class="cave3d-bouteilles">${places.map((id,k)=>{
      if(!id)return `<button class="cave3d-place-libre" data-a="placer" data-v="${d0+k}" aria-label="Emplacement libre ${k+1}"><span class="cave3d-plus">+</span><span>Place ${k+1}</span></button>`;
      const vin=vins[id], photo=img(id,'cave3d-vin-image');
      return `<button class="cave3d-vin" data-a="vin" data-v="${id}" aria-label="${esc(vin.nom)} ${vin.mil}">${photo}<b>${esc(vin.nom)}</b><span>${vin.mil}</span></button>`;
    }).join('')}</div>`;
  };
  if(window.CAVE3D&&window.CAVEMODELE){
    const vus={...vins,...(apercu?{[NOUVEAU]:B||{}}:{})},slots=(apercu||E.cave).map(id=>id?{couleur:vus[id].couleur,actif:!filtre||phaseDe(id)===filtre,etiquette:etiquette(id,vus[id])}:null);
    sceneCave=window.CAVE3D.mount(host,slots,{initial:clayette,reprise:reprisePorte,onShelf:afficheClayette,onSlot:i=>{const id=E.cave[i];if(id)fiche(id);}});
    montreCave();
  } else host.querySelector('.cave3d-scene').hidden=true;
  neufs = [];
  // Un filtre ou une bouteille en plus redessine la page : la feuille reste où elle était.
  if (hauteur) { $('#cave').scrollTop = hauteur; feuille(); $('#cave .defile').scrollTop = lu; }
}
// Goûts et statistiques partagent une page : un volet à la fois, sous le même titre.
function gouts() {
  $('#gouts').innerHTML = `<header class="tete"><h1>Goûts</h1><button class="btn" data-a="noter">Noter un vin</button></header>
  <div class="onglets2">${[['gouts', 'Mes goûts'], ['stats', 'Statistiques']].map(([k, n]) => `<button data-a="volet" data-v="${k}" aria-pressed="${volet === k}">${n}</button>`).join('')}</div>${volet === 'stats' ? stats() : mesGouts()}`;
}
function mesGouts() {
  const vins = V(), p = profil(), acc = (f) => { const m = {}; E.notes.filter(n => vins[n.vin]).forEach(n => f(vins[n.vin]).forEach(([k, w]) => { (m[k] ??= { s: 0, w: 0 }); m[k].s += n.note * (w || 1); m[k].w += w || 1; })); return Object.entries(m).map(([k, x]) => [k, x.s / x.w]).sort((a, b) => b[1] - a[1]).slice(0, 4); };
  const lst = a => a.map(([k, n]) => `<div class="pref"><span>${esc(k)}</span><span>${dec(n)} sur 5</span><span class="rail"><i style="width:${n * 20}%"></i></span></div>`).join('') || '<p class="ecart" style="padding:6px 0">À découvrir avec vos premières notes.</p>';
  return `<p class="sous expl">Mes vins de référence. Ils décident du classement « Proches de mes goûts » dans Achats.</p>
  <div class="ref">${D.references.map((r, i) => `<article>${imgRef(r)}<h3>${esc(r.nom)}</h3><p>${esc(r.app)}, ${r.mil}</p><button class="lien" data-a="ref" data-v="${i}" aria-label="Changer ${esc(r.nom)}">Changer</button></article>`).join('')}</div>
  ${D.references.length < S.MAX_REFERENCES ? '<button class="btn creux large" style="margin-top:16px" data-a="choisirref" data-v="">Ajouter un vin de référence</button>' : ''}
  <h2 class="sec">Mon profil</h2>${barres(p)}<p class="ex" style="margin-top:8px">Estimation calculée à partir de vos vins de référence, puis des vins que vous notez.</p>
  <h2 class="sec">Cépages préférés</h2>${lst(acc(v => (v.cepages || []).map(([k, w]) => [k, w])))}
  <h2 class="sec">Appellations préférées</h2>${lst(acc(v => v.app === 'Appellation non précisée' ? [] : [[v.app, 1]]))}
  <h2 class="sec">Mes dégustations</h2>${E.notes.map(n => `<div class="deg"><div class="h"><h3>${esc(vins[n.vin].nom)} ${vins[n.vin].mil}</h3><span class="app">${court(n.date)}</span></div>${etoiles(n.note)}${n.texte ? `<p>${esc(n.texte)}</p>` : ''}</div>`).join('') || '<p class="ecart" style="padding:6px 0">Aucune dégustation notée.</p>'}`;
}
const VERBE = { achat: 'Achat', degustation: 'Dégustation', ajout: 'Ajout', correction: 'Correction' };
const lignesHisto = l => { const vins = V(); return l.map(x => `<div class="his"><time>${court(x.date)}</time><span><b>${esc(vins[x.vin].nom)} ${vins[x.vin].mil}</b><br>${VERBE[x.t]}</span><span>${x.t === 'degustation' || x.t === 'correction' ? '−' : '+'}${x.n}</span></div>`).join(''); };
// Bouteilles entrées en cave, par année : achats confirmés et ajouts à la main. Un achat garde le prix payé ce jour-là ; un ajout suit le prix de sa fiche.
const entrees = () => { const l = []; for (const h of E.histo) if (h.t === 'achat' || h.t === 'ajout') { const prix = h.t === 'achat' ? h.prix : E.prix[h.vin], d = l.find(x => x.t === h.t && x.vin === h.vin && x.date === h.date && x.prix === prix); if (d) d.n += h.n; else l.push({ ...h, prix }); } return l; };
// Page ouverte depuis Réglages : la barre du bas reste là, la flèche ramène à Réglages.
function historique() { const vins = V(), l = entrees(), an = x => x.date.slice(0, 4);
  $('#historique').innerHTML = `<header class="tete"><button class="retour" data-a="onglet" data-v="reglages" aria-label="Retour aux réglages"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4M11 5l-7 7 7 7"/></svg></button><h1>Historique d’achat</h1></header>${[...new Set(l.map(an))].sort().reverse().map(a => `<h2 class="sec">${a}</h2>${l.filter(x => an(x) === a).map(x => `<div class="lig">${img(x.vin)}<span><h3>${esc(vins[x.vin].nom)}</h3><p class="app">${esc(vins[x.vin].app)}, ${vins[x.vin].mil}<br>${pl(x.n, 'bouteille')}${x.prix != null ? ` à ${eur(x.prix)}` : ''}<br>${VERBE[x.t]}, ${court(x.date)}</p></span><span class="q">${x.prix != null ? eur(x.n * x.prix) : ''}</span></div>`).join('')}`).join('') || '<p class="sous">Les bouteilles achetées ou ajoutées à votre cave s’affichent ici.</p>'}`; }
const FLECHE = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M5 2l5 5-5 5"/></svg>';
const reglage = (balise, nom, detail) => `<${balise} class="reg"><span>${nom}${detail ? `<small>${detail}</small>` : ''}</span>${FLECHE}</${balise.split(' ')[0]}>`;
function stats() {
  const vins = V(), t = [...E.cave, ...E.attente].filter(Boolean), pr = t.filter(id => E.prix[id] != null), val = pr.reduce((s, id) => s + E.prix[id], 0), nt = t.filter(id => vins[id].note);
  const ligne = (nom, n, total, x) => `<div class="pref"><span>${nom}</span><span>${x || n}</span><span class="rail"><i style="width:${n / total * 100}%"></i></span></div>`;
  // Une moyenne partielle dit toujours sur combien de bouteilles elle porte.
  const sur = l => l.length && l.length < t.length ? `<small>Sur ${pl(l.length, 'bouteille')}, ${t.length - l.length} non renseignée${t.length - l.length > 1 ? 's' : ''}</small>` : '';
  const chiffre = (nom, l, x) => `<div class="chiffre"><span>${nom}${sur(l)}</span>${l.length ? `<b>${x()}</b>` : '<em>À compléter</em>'}</div>`;
  let h = '';
  if (t.length) {
    const ph = L.compte(t.map(phaseDe)), grp = Object.entries(L.compte(t.map(id => String(vins[id][rep] || 'Non précisé')))).sort((a, b) => rep === 'mil' ? a[0] - b[0] : b[1] - a[1]), mx = Math.max(...grp.map(x => x[1]));
    h += `<div class="total"><div><div class="did">${t.length}</div><p>bouteille${t.length > 1 ? 's' : ''}<br>en cave</p></div><div class="flacons">${[...new Set(t)].slice(0, 3).map(id => img(id)).join('')}</div></div>
    ${chiffre('Valeur d’achat', pr, () => eur(val))}${chiffre('Prix moyen d’une bouteille', pr, () => eur(val / pr.length))}${chiffre('Note Vivino moyenne', nt, () => dec(nt.reduce((s, id) => s + vins[id].note, 0) / nt.length))}
    <h2 class="sec">Quand les boire</h2>${['À son apogée', 'Prêt à boire', 'À attendre', 'Passé', 'Période à compléter'].filter(k => ph[k]).map(k => `<button class="versfiltre" data-a="versphase" data-v="${k}" aria-label="${k}, ${pl(ph[k], 'bouteille')}, voir dans la cave">${ligne(k, ph[k], t.length, ph[k] + FLECHE)}</button>`).join('')}
    <h2 class="sec">Répartition</h2><div class="onglets2 trois">${[['region', 'Région'], ['app', 'Appellation'], ['mil', 'Millésime']].map(([k, n]) => `<button data-a="rep" data-v="${k}" aria-pressed="${rep === k}">${n}</button>`).join('')}</div>
    <div style="margin-top:8px">${grp.map(([k, n]) => ligne(esc(k), n, mx)).join('')}</div>`;
  } else h += `<div class="depart"><div class="flacons">${['Blanc', 'Rouge', 'Rosé'].map(couleur => dessin({ nom: 'Ma Cave', couleur })).join('')}</div><h2>${E.histo.length ? 'Votre cave est vide' : 'Votre cave commence ici'}</h2><p>Ajoutez une bouteille pour suivre sa valeur, sa note et le bon moment pour la boire.</p><button class="btn" data-a="nouveau">Ajouter une bouteille</button></div>`;
  if (E.histo.length) h += `<h2 class="sec">Derniers mouvements</h2>${lignesHisto(E.histo.slice(0, 3))}${E.histo.length > 3 ? '<button class="lien" data-a="histo">Voir tout l’historique</button>' : ''}`;
  return h;
}
function reglages() {
  const c = E.criteres;
  $('#reglages').innerHTML = `<header class="tete"><h1>Réglages</h1></header>
  <h2 class="sec">Achats</h2>${reglage('button data-a="criteres"', 'Critères de sélection', `${c.prixMax} € maximum, lots de ${c.lots.join(' ou ')}, ${c.rouge ? 'vins rouges' : 'toutes les couleurs'}`)}${reglage('button data-a="achetes"', 'Historique d’achat', entrees().length ? pl(entrees().reduce((s, x) => s + x.n, 0), 'bouteille') : 'Aucune bouteille pour le moment')}
  ${demo ? '' : '<h2 class="sec">Sauvegarde</h2>' + reglage('button data-a="exporter"', 'Enregistrer une copie', E.exporte ? `Dernière copie : ${court(E.exporte)}` : 'Vos données sont seulement sur ce téléphone')
    + reglage('label for="restau"', 'Restaurer une copie', 'Depuis Fichiers ou iCloud Drive') + '<input type="file" id="restau" accept=".json,application/json" class="cache" aria-label="Restaurer une copie">'}
  ${demo ? '<h2 class="sec">Exemples</h2>' + reglage('button data-a="demo" data-v=""', 'Revenir à ma cave', 'Exemples inventés, rien n’est enregistré') : ''}`;
}
const rendre = () => { achats(); cave(); gouts(); reglages(); historique(); return garde(); };
// Pages Achats et Cave : le bandeau du titre reste en place, la zone de l'heure reste donc bordeaux.
const bandeau = () => document.documentElement.classList.toggle('bandeau', vue === 'cave' || vue === 'achats');
// La feuille des vins monte sur le meuble : ses coins s'arrondissent au départ, puis s'effacent à l'arrivée, quand le bandeau du titre prend le filet doré.
const feuille = () => { const v = $('#cave'), f = v.querySelector('.feuille'); if (!f) return;
  const reste = f.getBoundingClientRect().top - v.getBoundingClientRect().top - (parseFloat(getComputedStyle(v).scrollPaddingTop) || 0), borne = x => Math.max(0, Math.min(1, x));
  v.style.setProperty('--leve', borne(v.scrollTop / 40)); v.style.setProperty('--arrive', borne(1 - (reste - 1) / 90));
  // Montée, sa liste défile ; redescendue, elle repart du début.
  v.classList.toggle('montee', reste < 2); if (!v.scrollTop) f.querySelector('.defile').scrollTop = 0; };
$('#cave').addEventListener('scroll', feuille, { passive: true });
const va = n => { vue = n; const o = n === 'historique' ? 'reglages' : n; bandeau(); montreCave(); $('nav').style.setProperty('--onglet', ['achats', 'cave', 'gouts', 'reglages'].indexOf(o)); document.querySelectorAll('.vue').forEach(s => s.classList.toggle('on', s.id === n)); document.querySelectorAll('nav button').forEach(b => b.dataset.v === o ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); achats(); };
// Application installée : iOS peut annoncer une hauteur trop courte alors que la page passe sous l'heure.
// La marge du haut n'existe que dans ce cas ; on prend alors la hauteur réelle de l'écran.
const ecran = () => { const t = document.createElement('div'); t.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-top,0px)'; document.body.append(t); const haut = t.offsetHeight; t.remove();
  const plein = haut > 0 && innerWidth < innerHeight && innerWidth < 500 && (navigator.standalone || matchMedia('(display-mode:standalone)').matches);
  document.documentElement.style.setProperty('--ecran', plein ? Math.max(screen.width, screen.height) + 'px' : '100%'); };
ecran(); addEventListener('resize', ecran);
let tDit; const dit = m => { const d = $('#dit'); d.textContent = m; d.classList.add('on'); clearTimeout(tDit); tDit = setTimeout(() => d.classList.remove('on'), 2400); };
const X = '<button class="ferme" data-a="fermer" aria-label="Fermer"><svg viewBox="0 0 18 18"><path d="M3 3l12 12M15 3L3 15"/></svg></button>';
// Popup non modal : son voile est dans l'application, seul moyen de couvrir aussi la zone de l'heure sur iPhone.
const FOND = ['main', '#barre', 'nav'];
let retour = null; // élément à reprendre au clavier après la fermeture
// La fiche glisse depuis le bas, puis prend le focus une fois en place. Lui donner le focus plus tôt (ce que fait « show ») obligerait
// le navigateur à faire défiler l'écran pour aller la chercher : tout monterait, puis redescendrait.
let arrivee = 0;
const pose = () => { clearTimeout(arrivee); arrivee = 0; dlg.style.transition = ''; if (dlg.open && !dlg.contains(document.activeElement)) dlg.focus({ preventScroll: true }); };
const montre = () => { const neuve = !dlg.open; if (neuve) { retour = document.activeElement; retour?.blur?.(); dlg.style.transition = 'none'; dlg.style.transform = 'translateY(100%)'; dlg.setAttribute('open', ''); }
  FOND.forEach(q => { $(q).inert = true; }); dlg.scrollTop = 0;
  if (neuve) { dlg.getBoundingClientRect(); dlg.style.transition = 'transform .38s cubic-bezier(.2,.8,.2,1)'; dlg.style.transform = ''; arrivee = setTimeout(pose, 420); } else if (!arrivee) dlg.focus({ preventScroll: true }); };
dlg.addEventListener('close', () => { if (dlg.open) return; if (apercu) { apercu = null; clayette = -1; cave(); $('#cave').scrollTop = 0; } if (edite) B = edite = null; clearTimeout(arrivee); arrivee = 0; FOND.forEach(q => { $(q).inert = false; }); if (retour?.isConnected) retour.focus({ preventScroll: true }); });
const ouvre = h => { dlg.className = ''; dlg.innerHTML = X + `<div class="int">${h}</div>`;
  // Popups de même hauteur : les actions se placent en bas.
  const bas = [...dlg.lastChild.children].find(e => e.matches('.btn.large') || e.querySelector(':scope > .btn.large') && e.tagName === 'DIV');
  if (bas) { bas.style.marginTop = 0; bas.insertAdjacentHTML('beforebegin', '<div class="pousse"></div>'); }
  // Le popup prend le focus, pas la croix : iOS l'entourerait d'un cercle.
  montre(); };

// Fiche d'un vin : tout se lit d'un coup, le nom et les actions restent fixes.
const enCave = id => [...E.cave, ...E.attente].filter(x => x === id).length;
const maj = t => t ? t[0].toUpperCase() + t.slice(1) : '', min = t => t ? t[0].toLowerCase() + t.slice(1) : '';
// Les dates de garde, celle du moment en bordeaux. Sans année d'apogée, on ne l'invente pas.
const dates = g => { const [deb, top, fin] = g, monte = top > deb;
  const cles = [[deb, top && !monte ? 'Apogée' : 'Prêt'], ...(monte ? [[top, 'Apogée']] : []), ...(fin > (top || deb) ? [[fin, 'Fin']] : [])], ici = AN > fin ? cles.length - 1 : cles.findLastIndex(([y, t]) => AN >= y && (t !== 'Fin' || cles.length < 2));
  return `<div class="chiffres dates">${cles.map(([y, t], i) => `<p${i === ici ? ' class="ici"' : ''}><span>${t}</span><b>${y}</b></p>`).join('')}</div>`; };
function fiche(id) {
  const v = V()[id], q = enCave(id), o = vue === 'achats' && D.toutes.find(x => x.vin === id), prix = o ? L.unitaire(o) : E.prix[id];
  const modifier = E.vins[id] ? `<button class="lien" data-a="modifier" data-v="${id}">Modifier la fiche</button>` : '';
  const actions = o ? (E.liste.includes(id) ? `<button class="btn creux large" data-a="oter" data-v="${id}">Supprimer de ma liste</button>` : `<button class="btn large" data-a="ajouter" data-v="${id}">Ajouter à ma liste</button>`) + `<div><button class="lien" data-a="capture" data-v="${id}">Voir la capture Veepee</button>${modifier}</div>`
    : q ? `<div class="compte" style="--q:${Math.min(q, 14)}"><button data-a="boire" data-v="${id}" aria-label="Retirer une bouteille"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>Retirer</button><p><b>${q}</b> en cave</p><button data-a="remettre" data-v="${id}" aria-label="Ajouter une bouteille"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>Ajouter</button></div><div><button class="lien" data-a="rangement" data-v="${id}">Choisir la place</button>${modifier}</div>` : modifier && `<div>${modifier}</div>`;
  const chiffre = (nom, x, vide) => `<p><span>${nom}</span>${x ? `<b>${x}</b>` : `<em>${vide}</em>`}</p>`, ligne = (nom, x, c = '') => `<div><dt>${nom}</dt><dd${c}>${x || 'À compléter'}</dd></div>`;
  dlg.className = 'fixe';
  dlg.innerHTML = X + `<header class="fhaut">${img(id)}<div><h2>${esc(v.nom)}</h2><p class="app">${esc(v.app)}, ${v.mil}</p></div></header>
  <div class="corps"><div class="chiffres">${chiffre(o ? `Prix, lot de ${o.lot}` : 'Prix', prix != null && eur(prix), 'À compléter')}${v.note || !v.cuvee ? chiffre('Note Vivino', v.note && dec(v.note), 'Pas de note') : chiffre('Vivino, tous millésimes', dec(v.cuvee))}</div>
  <dl class="infos">${ligne('Cépages', v.cepages.map(([n, x], i) => `${esc(i ? min(n) : n)}${x ? `\u00a0${x}\u00a0%` : ''}`).join(', '))}${ligne('Arômes', esc(maj(v.aromes.join(', '))))}${ligne('À table', L.plats(v).map((x, i) => `<span>${i ? ', ' + esc(min(x)) : esc(maj(x))}</span>`).join(''), ' class="une"')}</dl>
  ${v.garde ? dates(v.garde) : '<div class="chiffres dates"><p><span>Dates</span><em>À compléter</em></p></div>'}</div>${actions ? `<footer>${actions}</footer>` : ''}`;
  montre();
}
const champNote = () => `<p class="sous">Ma note</p><div class="et" id="et">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-a="etoile" data-v="${i}" aria-label="${i} sur 5">${STAR}</button>`).join('')}</div><label for="avis">Mes impressions<textarea id="avis" rows="3" placeholder="Tanins, arômes, accord à table"></textarea></label>`;
let note = 0, enCours = null;
const poser = (id, n) => { neufs = []; for (let i = 0; i < E.cave.length && n; i++) if (!E.cave[i]) { E.cave[i] = id; neufs.push(i); n--; } while (n-- > 0) E.attente.push(id); };
const REGIONS = ['Alsace', 'Beaujolais', 'Bordeaux', 'Bourgogne', 'Champagne', 'Corse', 'Jura', 'Languedoc', 'Loire', 'Provence', 'Rhône', 'Roussillon', 'Savoie', 'Sud-Ouest', 'Étranger'];
const opt = (l, x) => l.map(o => `<option ${o === x ? 'selected' : ''}>${o}</option>`).join('');
// Ajouter ou modifier un vin : un panneau de verre posé sur la cave, qui reste visible derrière.
// B : la fiche en cours de saisie. Rien n'entre en cave avant « Ranger ici ».
let edite = null, B = null, photo = null; // photo : en attente du code personnel
const neuve = () => ({ nom: '', mil: '', app: '', couleur: 'Rouge', region: '', prix: '', q: 1, deb: '', fin: '', plats: '', plus: false, lu: '' });
// Même hauteur à chaque étape : seul le milieu défile, le nom reste en haut et les boutons en bas.
const verre = (vin, tete, h, pied, form = false) => { const t = form ? 'form id="f"' : 'div'; dlg.className = 'verre'; dlg.innerHTML = `<div class="flacon" id="flacon">${dessin(vin)}</div>${VX}<${t} class="vint"><div class="vhaut">${tete}</div><div class="vmil">${h}</div><div class="vpied">${pied}</div></${t.split(' ')[0]}>`; montre(); };
const VX = '<button class="ferme" data-a="abandon" aria-label="Fermer"><svg viewBox="0 0 18 18"><path d="M3 3l12 12M15 3L3 15"/></svg></button>';
const surCave = () => { if (vue !== 'cave') va('cave'); $('#cave').scrollTop = 0; };
const formulaire = (i, id = null) => { enCours = i; edite = id;
  if (id) { const v = V()[id], val = x => x == null || /non précisée/.test(x) ? '' : String(x); B = { ...neuve(), nom: v.nom, mil: v.mil, app: val(v.app), couleur: v.couleur, region: val(v.region), prix: E.prix[id] != null ? String(E.prix[id]).replace('.', ',') : '', deb: v.garde?.[0] || '', fin: v.garde?.[2] || '', plats: val(v.plats), plus: true }; return saisir(); }
  surCave(); if (B) return saisir(); B = neuve(); if (demo) return saisir();
  verre({ couleur: 'Rouge' }, `<h2>Ajouter un vin</h2><p class="app">${i != null ? `${nomNiveau(S.place(i).niveau)}, place ${S.place(i).rang + 1}` : 'Photographiez l’étiquette, la fiche se remplit.'}</p>`, `${E.attente.length && i != null ? `<p class="vnom">Déjà en attente</p>${Object.keys(L.compte(E.attente)).map(k => `<button class="vlig" data-a="ranger" data-v="${k}"><span>${esc(V()[k].nom)} ${V()[k].mil}</span><u>Placer</u></button>`).join('')}` : ''}
  <p id="lu" role="status"></p><form id="fcode" hidden><label for="code">Code personnel<input id="code" type="password" autocomplete="off" required></label></form>`, `<div id="photo"><label class="go" for="fphoto"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.500"/></svg>Prendre une photo</label><input type="file" id="fphoto" accept="image/*" class="cache" aria-label="Photo de l’étiquette"></div><button class="go" id="bcode" form="fcode" hidden>Lire la photo</button><button class="vlien" data-a="main">Saisir à la main</button>`); };
const champ = (id, nom, attr, x) => `<label for="${id}">${nom}<input id="${id}" autocomplete="off" ${attr} value="${esc(x)}"></label>`;
const ANNEE = 'inputmode="numeric" pattern="(19|20)[0-9]{2}" maxlength="4"';
const saisir = () => { const b = B;
  verre(b, `<textarea id="fnom" required maxlength="120" rows="1" aria-label="Nom du vin" placeholder="Nom du vin" autocomplete="off">${esc(b.nom)}</textarea><input id="fapp" class="app" maxlength="120" aria-label="Appellation" placeholder="Appellation" autocomplete="off" value="${esc(b.app)}">`, `<p id="lu" role="status">${esc(b.lu)}</p>
  <div class="vtrois">${champ('fmil', 'Millésime', `${ANNEE} title="Quatre chiffres, par exemple 2020" required placeholder="Année"`, b.mil)}
  ${edite ? '' : `<div class="vq"><span id="lq">Quantité</span><div><button type="button" data-a="moins" aria-label="Une bouteille de moins"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg></button><output id="fq" aria-labelledby="lq">${b.q}</output><button type="button" data-a="plus" aria-label="Une bouteille de plus"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg></button></div></div>`}
  ${champ('fprix', 'Prix (€)', 'inputmode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" title="Par exemple 12,50" placeholder="Ajouter"', b.prix)}</div>
  <div id="details" ${b.plus ? '' : 'hidden'}><div class="vdeux"><label for="fcoul">Couleur<select id="fcoul">${opt(['Rouge', 'Blanc', 'Rosé', 'Effervescent'], b.couleur)}</select></label><label for="freg">Région<select id="freg"><option value="">Non précisée</option>${opt(REGIONS, b.region)}</select></label>
  ${champ('fdeb', 'À boire dès', `${ANNEE} title="Une année, par exemple 2027" placeholder="Année"`, b.deb)}${champ('ffin', 'À boire avant', `${ANNEE} title="Une année, par exemple 2034" placeholder="Année"`, b.fin)}</div>
  ${edite ? champ('fplats', 'À table', `maxlength="120" placeholder="${esc(L.plats({ ...V()[edite], plats: '' }).join(', '))}"`, b.plats) : ''}</div>
`, `<p id="ferr" role="alert"></p><button class="go">${edite ? 'Enregistrer la fiche' : 'Choisir la clayette'}</button>${b.plus ? '' : '<button type="button" class="vlien" data-a="details">Couleur, région, à boire</button>'}`, true); hauteurNom(); };
const hauteurNom = () => { const t = $('#fnom'); t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
// Recopie l'écran dans B, pour retrouver la saisie après le choix de la clayette ou une fermeture.
const retiens = () => { if (B && $('#f')) for (const [k, i] of [['nom', 'fnom'], ['mil', 'fmil'], ['app', 'fapp'], ['couleur', 'fcoul'], ['region', 'freg'], ['prix', 'fprix'], ['deb', 'fdeb'], ['fin', 'ffin'], ['plats', 'fplats']]) if ($('#' + i)) B[k] = $('#' + i).value.replace(/\s+/g, ' ').trim(); };
const ditPhoto = (m, encours = false) => { $('#lu').textContent = m; $('#photo').classList.toggle('encours', encours); dlg.classList.toggle('lecture', encours); $('#fphoto').disabled = encours; };
const montreCode = oui => { $('#fcode').hidden = $('#bcode').hidden = !oui; $('#photo').hidden = oui; };
const demandeCode = m => { ditPhoto(m); montreCode(true); $('#code').value = ''; $('#code').focus({ preventScroll: true }); };
const litPhoto = async () => { const zone = $('#photo'), T = window.ETIQUETTE; if (!photo || !zone) return; if (!T.code()) return demandeCode('Code choisi dans Supabase, demandé une seule fois.');
  montreCode(false); ditPhoto('Lecture de l’étiquette…', true);
  try { const v = await T.lis(await T.reduit(photo), R.etiquette, REGIONS); if (!zone.isConnected || !dlg.open) return; photo = null;
    const vides = [[v.nom, 'le nom'], [v.mil, 'le millésime'], [v.app, 'l’appellation'], [v.couleur, 'la couleur'], [v.region, 'la région']].filter(x => !x[0]).map(x => x[1]);
    B = { ...neuve(), nom: v.nom, mil: v.mil || '', app: v.app, couleur: v.couleur || 'Rouge', region: v.region, plus: !v.couleur || !v.region, lu: vides.length ? `À vérifier, non lu : ${vides.join(', ')}.` : 'Étiquette lue. Vérifiez avant de ranger.' }; saisir(); }
  catch (x) { if (!zone.isConnected) return; if (x.type === 'code') demandeCode(x.message); else ditPhoto(x.message); } };
// Choisir la clayette d'un nouveau vin (P.id nul) ou d'un vin déjà en cave. La cave montre le résultat avant de valider.
const NOUVEAU = '*'; let P = null, apercu = null;
const libresDe = r => [...Array(S.NIVEAUX[r]).keys()].map(k => S.debut(r) + k).filter(i => !P.cave[i]);
const niveaux = () => S.NIVEAUX.map((_, r) => P.choix.filter(i => S.place(i).niveau === r).length);
const lieu = r => r === S.NIVEAUX.length - 1 ? 'en bas du meuble' : `sur la clayette ${r + 1}`;
const ouRange = () => { const l = niveaux().map((n, r) => [n, r]).filter(x => x[0]), reste = P.n - P.choix.length;
  // Au-delà de deux niveaux, une phrase courte : le détail se voit dans la cave.
  if (l.length > 2) return `${pl(P.choix.length, 'bouteille')} sur les niveaux ${new Intl.ListFormat('fr').format(l.map(([, r]) => r === S.NIVEAUX.length - 1 ? 'bas' : String(r + 1)))}${reste ? `, ${reste} à ranger plus tard` : ''}`;
  return new Intl.ListFormat('fr').format([...l.map(([n, r], k) => `${k ? n : pl(n, 'bouteille')} ${lieu(r)}`), ...(reste ? [`${reste} à ranger plus tard`] : [])]); };
const choisir = () => { if (!apercu) monte = 0; surCave(); filtre = null; const n = niveaux();
  const v = P.id ? V()[P.id] : B;
  verre(v, `<h2>${esc(v.nom)}</h2><p class="app vou" role="status">${ouRange()}</p>`, `<div class="cap" role="group" aria-label="Clayette">${n.map((k, r) => `<button data-a="clayette" data-v="${r}" aria-pressed="${k > 0}" ${libresDe(r).length ? '' : 'disabled'} aria-label="${nomNiveau(r)}${libresDe(r).length ? '' : ', complet'}">${r === n.length - 1 ? 'Bas' : r + 1}</button>`).join('')}</div>`, `<button class="go" data-a="rangerici">Ranger ici</button><button class="vlien" data-a="${P.id ? 'fermer' : 'retour'}">${P.id ? 'Annuler' : 'Revenir à la fiche'}</button>`);
  apercu = P.cave.map((x, i) => P.choix.includes(i) ? P.id || NOUVEAU : x); clayette = P.r; cave(); degage(); };
// La clayette choisie reste visible au-dessus du panneau : le meuble, fixe, monte derrière le titre. La cave redessinée le remet en place.
let monte = 0;
const degage = () => { const c = $('#cave canvas'), q = c?.getBoundingClientRect(), M = window.CAVEMODELE, avant = monte; monte = 0; if (!q?.height || P.r < 0) return;
  const y = q.top + (M.planches[P.r] + 60) * q.height / M.height, haut = dlg.parentElement.getBoundingClientRect().bottom - dlg.offsetHeight - 24, m = $('#cave3d'); monte = Math.max(0, y - haut); m.style.transform = `translateY(${-monte}px)`;
  if (avant !== monte && !matchMedia('(prefers-reduced-motion:reduce)').matches) m.animate([{ transform: `translateY(${-avant}px)` }, {}], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
const nouveauRang = n => { P = { id: null, n, cave: E.cave, choix: [], r: -1 }; const tout = E.cave.map((x, i) => x ? -1 : i).filter(i => i >= 0), assez = S.NIVEAUX.findIndex((_, r) => libresDe(r).length >= n);
  if (enCours != null && !E.cave[enCours]) { const r = S.place(enCours).niveau, suite = [enCours, ...libresDe(r), ...tout]; P.choix = [...new Set(suite)].slice(0, n); } else P.choix = (assez >= 0 ? libresDe(assez) : tout).slice(0, n);
  P.r = P.choix.length ? S.place(P.choix[0]).niveau : -1; choisir(); };
const deplacer = id => { P = { id, n: enCave(id), cave: E.cave.map(x => x === id ? null : x), choix: E.cave.map((x, i) => x === id ? i : -1).filter(i => i >= 0), r: -1 }; if (P.choix.length) P.r = S.place(P.choix[0]).niveau; choisir(); };
const ligneListe = () => { const s = D.toutes.filter(o => E.liste.includes(o.vin)); if (!s.length) { dlg.close(); return; }
  const n = s.reduce((a, o) => a + o.lot, 0); ouvre(`<h2 class="tp">Ma liste d’achats</h2>${s.map(o => `<div class="lig">${img(o.vin)}<span><h3>${esc(V()[o.vin].nom)}</h3><p class="app">Lot de ${o.lot}, ${eur(o.prix)}</p></span><button class="lien" data-a="oter" data-v="${o.vin}" data-l="1">Supprimer</button></div>`).join('')}
  <p class="prix" style="display:flex;justify-content:space-between;align-items:baseline;margin:20px 0"><span style="font-size:15px">${pl(n, 'bouteille')}</span><b style="font-size:22px">${eur(s.reduce((a, o) => a + o.prix, 0))}</b></p>
  <button class="btn large" data-a="confirmer">J’ai acheté, mettre en cave</button><p class="nl" style="text-align:center">La commande se passe sur Veepee. Ici, vous confirmez seulement l’achat.</p>`); };
// Vins de référence : choisis dans mes vins ou saisis, avec le goût décrit par Fabien s'il n'est pas connu.
let place = null, saisie = null; // place : référence à remplacer, null pour un ajout
const memeVin = (a, b) => cle(a) === cle(b);
const refDe = (id, v) => ({ vin: id, nom: v.nom, mil: v.mil, app: v.app, cepages: (v.cepages || []).map(c => c[0]).join(', '), texte: v.aromes?.length ? `Arômes de ${v.aromes.join(', ')}.` : '', gout: v.gout });
const candidats = () => { const l = Object.entries(demo ? V() : E.vins).filter(([, v]) => v.couleur === 'Rouge').map(([id, v]) => refDe(id, v)).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  return [...l, ...R.references.filter(r => !l.some(x => memeVin(x, r)))].filter(x => !D.references.some(r => memeVin(r, x))); };
let choixRef = [];
const donneesB = () => ({ nom: B.nom, mil: +B.mil, app: B.app, region: B.region, couleur: B.couleur, garde: B.deb && B.fin ? [+B.deb, null, +B.fin] : null });
const poseRef = r => { const l = JSON.parse(JSON.stringify(D.references)); if (place == null) l.push(r); else l[place] = r; E.references = l; dlg.close(); if (rendre()) dit('Vin de référence enregistré'); };
const listeRef = () => { choixRef = candidats(); ouvre(`<h2 class="tp">${place == null ? 'Ajouter une référence' : 'Remplacer ce vin'}</h2><p class="sous">Choisissez un vin rouge que vous aimez.</p>${choixRef.map((r, i) => `<button class="lig" data-a="prendreref" data-v="${i}">${imgRef(r)}<span><h3>${esc(r.nom)}</h3><p class="app">${esc(r.app)}, ${r.mil}</p></span><span class="lien">Choisir</span></button>`).join('')}<button class="btn large" data-a="saisirref">Saisir un autre vin</button>`); };
const formRef = r => { saisie = r; ouvre(`<h2 class="tp">${r ? 'Décrire ce vin' : 'Saisir un vin'}</h2>${r ? `<p class="sous">${esc(r.nom)} ${r.mil}. Son goût n’est pas encore renseigné.</p>` : ''}
  <form id="fref">${r ? '' : `<label for="rnom">Nom du vin<input id="rnom" required maxlength="120" autocomplete="off" placeholder="Château, domaine ou cuvée"></label><div class="duo"><label for="rmil">Millésime<input id="rmil" inputmode="numeric" pattern="(19|20)[0-9]{2}" title="Quatre chiffres, par exemple 2020" required placeholder="2020"></label><label for="rapp">Appellation<input id="rapp" maxlength="120" autocomplete="off" placeholder="Facultatif"></label></div>`}
  <h3 class="b2">Son goût, selon vous</h3>${[['tanins', 'Souples', 'Puissants'], ['rondeur', 'Vif', 'Rond'], ['structure', 'Léger', 'Corsé'], ['fruit', 'Discret', 'Très fruité'], ['boise', 'Sans bois', 'Très boisé']].map(([k, a, b]) => `<label class="curs" for="r-${k}"><span>${L.AXES.find(x => x[0] === k)[1]}</span><input type="range" id="r-${k}" min="0" max="100" step="5" value="50"><small><span>${a}</span><span>${b}</span></small></label>`).join('')}
  <button class="btn large" style="margin-top:20px">Enregistrer ce vin</button></form>`); };
const ficheRef = i => { const r = D.references[i]; if (!r) return; place = i; ouvre(`<div class="refhaut">${imgRef(r)}<div><h2>${esc(r.nom)}</h2><p class="app">${esc(r.app)}<br>${r.mil}</p></div></div>
  ${r.cepages ? `<h3 class="b2">Cépages</h3><p>${esc(r.cepages)}</p>` : ''}<h3 class="b2">En bouche</h3>${barres(r.gout)}<p class="ex" style="margin-bottom:8px">Goût estimé.</p>${r.texte ? `<p class="sous">${esc(r.texte)}</p>` : ''}
  <div style="display:grid;gap:10px"><button class="btn large" data-a="choisirref" data-v="${i}">Remplacer par un autre vin</button>${D.references.length > 1 ? `<button class="btn creux large" data-a="oterref" data-v="${i}">Retirer de mes références</button>` : '<p class="ex" style="text-align:center">Gardez au moins un vin de référence.</p>'}</div>`); };
const crit = () => { const c = E.criteres; ouvre(`<h2 class="tp">Critères de sélection</h2>
  <h3 class="b2">Prix maximum par bouteille</h3><div class="qte"><button data-a="cp" data-v="-1" aria-label="Baisser">−</button><output>${c.prixMax} €</output><button data-a="cp" data-v="1" aria-label="Augmenter">+</button></div>
  <h3 class="b2">Taille des lots</h3><div class="puces" style="margin-top:0">${[3, 6].map(n => `<button class="puce" data-a="cl" data-v="${n}" aria-pressed="${c.lots.includes(n)}">${n} bouteilles</button>`).join('')}</div>
  <h3 class="b2">Couleur</h3><div class="puces" style="margin-top:0"><button class="puce" data-a="cr" data-v="1" aria-pressed="${c.rouge}">Rouges</button><button class="puce" data-a="cr" data-v="" aria-pressed="${!c.rouge}">Toutes</button></div>
  <button class="btn large" style="margin-top:28px" data-a="fermer">${vue === 'achats' ? 'Voir les offres' : 'Terminé'}</button>`); };

const A = {
  'clayette-fermer': () => sceneCave?.close(),
  onglet: v => { if (v === 'cave') $('#cave').scrollTo({ top: 0, behavior: vue === 'cave' && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant' }); va(v); }, tri: v => { tri = v; achats(); $('#achats').scrollTop = 0; }, vin: fiche, fermer: () => dlg.close(), liste: ligneListe, criteres: crit,
  ajouter: v => { if (!E.liste.includes(v)) E.liste.push(v); rendre(); if (dlg.open) dlg.close(); dit('Ajouté à votre liste'); },
  oter: (v, el) => { E.liste = E.liste.filter(x => x !== v); rendre(); if (el.dataset.l) ligneListe(); else if (dlg.open) dlg.close(); },
  confirmer: () => { const s = D.toutes.filter(o => E.liste.includes(o.vin)), av = E.cave.map(Boolean); let n = 0;
    s.forEach(o => { const id = demo ? o.vin : adopte(o.vin); poser(id, o.lot); n += o.lot; E.prix[id] = Math.round(L.unitaire(o) * 100) / 100; E.histo.unshift({ t: 'achat', vin: id, n: o.lot, date: jour(), prix: E.prix[id] }); });
    neufs = E.cave.map((x, i) => x && !av[i] ? i : -1).filter(i => i >= 0); E.liste = []; filtre = null; dlg.close(); const ok = rendre(); va('cave'); $('#cave').scrollTop = 0; if (ok) dit(`${pl(n, 'bouteille')} en cave`); },
  capture: v => { const o = D.toutes.find(x => x.vin === v), w = V()[v]; ouvre(`<h2 class="tp">Capture de l’offre</h2><p class="sous">${esc(w.nom)} ${w.mil}, lot de ${o.lot} à ${eur(o.prix)}</p>
    ${demo ? `<div class="capt">${img(v)}<div><b>${esc(w.nom)} ${w.mil}</b><p class="app">${esc(w.app)}<br>Lot de ${o.lot}</p><p style="margin-top:8px"><b>${eur(o.prix)}</b></p></div></div><p class="ex" style="margin-top:10px">Image d’exemple, ce n’est pas une capture Veepee.</p>` : o.capture ? `<img class="vraie" src="${esc(o.capture)}" alt="Capture Veepee de l’offre ${esc(w.nom)}">` : '<p class="ecart">Cette analyse ne contient pas de capture pour cette offre.</p>'}<button class="btn creux large" style="margin-top:20px" data-a="vin" data-v="${v}">Revenir à la fiche</button>`); },
  vente: v => { choisie = v; achats(); $('#achats').scrollTop = 0; }, relire: () => relis(),
  filtre: v => { filtre = v || null; cave(); }, rep: v => { rep = v; gouts(); }, volet: v => { volet = v; gouts(); $('#gouts').scrollTop = 0; },
  versphase: v => { filtre = v; cave(); va('cave'); $('#cave').scrollTop = 0; }, histo: () => ouvre(`<h2 class="tp">Historique</h2>${lignesHisto(E.histo)}`), achetes: () => { $('#historique').scrollTop = 0; va('historique'); }, nouveau: () => formulaire(null), placer: v => formulaire(+v),
  ranger: v => { E.attente.splice(E.attente.indexOf(v), 1); E.cave[enCours] = v; neufs = [enCours]; dlg.close(); rendre(); },
  remettre: v => { poser(v, 1); E.histo.unshift({ t: 'ajout', vin: v, n: 1, date: jour() }); rendre(); fiche(v); dlg.querySelector('[data-a=remettre]').focus({ preventScroll: true }); /* la fiche reste ouverte : la bouteille apparaît dans la rangée */ },
  boire: v => { const i = E.attente.indexOf(v), j = E.cave.lastIndexOf(v); if (i >= 0) E.attente.splice(i, 1); else if (j >= 0) E.cave[j] = null;
    const h = { t: 'degustation', vin: v, n: 1, date: jour() }; E.histo.unshift(h); rendre(); note = 0; enCours = v;
    ouvre(`<h2 class="tp">Bouteille retirée</h2><p class="sous">${esc(V()[v].nom)} ${V()[v].mil}. Qu’en avez-vous pensé ?</p>${champNote()}<button class="btn large" style="margin-top:20px" data-a="enregistrer">Enregistrer ma note</button><button class="btn creux large" style="margin-top:10px" data-a="annuler" data-v="${i >= 0 ? 'a' : j}">Annuler le retrait</button>`); },
  annuler: v => { if (v === 'a') E.attente.push(enCours); else E.cave[+v] = enCours; E.histo.shift(); dlg.close(); rendre(); dit('Bouteille remise en cave'); },
  noter: () => { note = 0; enCours = null; const vins = demo ? V() : E.vins, l = Object.entries(vins).sort((a, b) => a[1].nom.localeCompare(b[1].nom, 'fr'));
    ouvre(`<h2 class="tp">Noter un vin</h2>${l.length ? `<label for="nv">Vin dégusté<select id="nv">${l.map(([k, x]) => `<option value="${esc(k)}">${esc(x.nom)} ${x.mil}</option>`).join('')}<option value="">Un autre vin</option></select></label>` : ''}
    <div id="autre" ${l.length ? 'hidden' : ''}><label for="nnom">Nom du vin<input id="nnom" maxlength="120" autocomplete="off"></label><div class="duo"><label for="nmil">Millésime<input id="nmil" inputmode="numeric" maxlength="4" placeholder="2020"></label><label for="napp">Appellation<input id="napp" maxlength="120" autocomplete="off"></label></div></div>
    <div style="height:14px"></div>${champNote()}<button class="btn large" style="margin-top:20px" data-a="enregistrer">Enregistrer ma note</button>`); },
  etoile: v => { note = +v; document.querySelectorAll('#et button').forEach((b, i) => b.classList.toggle('p', i < note)); },
  enregistrer: () => { if (!note) return dit2('Choisissez une note de 1 à 5 étoiles.'); let id = enCours || $('#nv')?.value;
    if (!id) { const nom = $('#nnom').value.trim(), mil = $('#nmil').value.trim(); if (!nom || !/^(19|20)\d\d$/.test(mil)) return dit2('Indiquez le nom du vin et son millésime.'); id = trouve({ nom, mil: +mil, app: $('#napp').value.trim(), couleur: 'Rouge' }); }
    E.notes.unshift({ vin: id, note, texte: $('#avis').value.trim(), date: jour() }); dlg.close(); if (rendre()) dit('Note enregistrée'); },
  ref: v => ficheRef(+v), choisirref: v => { place = v === '' ? null : +v; listeRef(); }, saisirref: () => formRef(null),
  prendreref: v => { const r = choixRef[+v]; if (r.gout) poseRef(r); else formRef(r); },
  oterref: v => { E.references = D.references.filter((_, i) => i !== +v); dlg.close(); if (rendre()) dit('Vin retiré de vos références'); },
  modifier: v => formulaire(null, v), rangement: deplacer, main: () => saisir(),
  abandon: () => { B = edite = photo = null; dlg.close(); }, retour: () => { apercu = null; clayette = -1; cave(); $('#cave').scrollTop = 0; saisir(); },
  details: (_, b) => { B.plus = true; $('#details').hidden = false; b.remove(); $('#details').scrollIntoView({ block: 'start', behavior: 'smooth' }); $('#fcoul').focus({ preventScroll: true }); },
  moins: () => { B.q = Math.max(1, B.q - 1); $('#fq').textContent = B.q; }, plus: () => { B.q = Math.min(48, B.q + 1); $('#fq').textContent = B.q; },
  clayette: v => { P.r = +v; P.choix = L.toutIci(P.choix, libresDe(P.r), P.n); choisir(); $(`.cap [data-v="${v}"]`).focus({ preventScroll: true }); },
  rangerici: () => { const ou = ouRange(); let id = P.id; apercu = null;
    if (id) { const x = L.range(E.cave, E.attente, id, P.choix); E.cave = x.cave; E.attente = x.attente; }
    else { const d = donneesB(), pr = parseFloat(B.prix.replace(',', '.')); id = trouve(d); if (d.garde && !E.vins[id]?.garde && E.vins[id]) E.vins[id].garde = d.garde; if (!isNaN(pr)) E.prix[id] = pr;
      E.cave = E.cave.map((x, i) => P.choix.includes(i) ? id : x); for (let k = P.choix.length; k < P.n; k++) E.attente.push(id); E.histo.unshift({ t: 'ajout', vin: id, n: P.n, date: jour() }); B = null; }
    dlg.close(); const ok = rendre(); $('#cave').scrollTop = 0; if (ok) { dit(ou); navigator.storage?.persist?.().catch(() => {}); } },
  demo: v => { clayette = -1; demo = !!v; E = demo ? JSON.parse(JSON.stringify({ ...S.vide(R.criteres), ...X0.etat, cave: S.enPlaces(X0.etat.cave) })) : lit(); filtre = null; tri = 'note'; rendre(); document.querySelectorAll('.vue').forEach(x => { x.scrollTop = 0; }); if (demo) dit('Exemples affichés. Pour en sortir : Réglages'); },
  exporter: async () => { const j = jour(), nom = `ma-cave-${j}.json`, avant = E.exporte; E.exporte = j; const f = new File([S.enFichier(E, j)], nom, { type: 'application/json' });
    try { if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); } rendre(); dit('Copie prête'); }
    catch (e) { E.exporte = avant; if (e.name !== 'AbortError') dit('La copie n’a pas pu être créée'); } },
  restaurer: () => { if (!attenteRestau) return; try { localStorage.setItem(CLE + '-avant', JSON.stringify(E)); } catch {} E = attenteRestau; attenteRestau = null; filtre = null; dlg.close(); if (rendre()) dit('Copie restaurée'); },
  cp: v => { E.criteres.prixMax = Math.max(5, Math.min(40, E.criteres.prixMax + +v)); rendre(); crit(); },
  cl: v => { const l = E.criteres.lots, n = +v; E.criteres.lots = l.includes(n) ? (l.length > 1 ? l.filter(x => x !== n) : l) : [...l, n].sort(); rendre(); crit(); },
  cr: v => { E.criteres.rouge = !!v; rendre(); crit(); }
};
const dit2 = m => { let p = $('#manque'); if (!p) { p = document.createElement('p'); p.id = 'manque'; p.setAttribute('role', 'alert'); p.style.cssText = 'color:var(--vin);font-size:15px'; $('#et').after(p); } p.textContent = m; };
addEventListener('keydown', e => { if (e.key === 'Escape' && dlg.open) dlg.close(); if (e.key === 'Tab') document.documentElement.classList.add('clavier'); }); addEventListener('pointerdown', () => document.documentElement.classList.remove('clavier'));
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset.v, b); });
// Même nom et même millésime : c'est le même vin, on complète sa fiche au lieu d'en créer une deuxième.
const cle = x => (x.nom + x.mil).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const trouve = d => { const k = Object.entries(demo ? V() : E.vins).find(([, x]) => cle(x) === cle(d))?.[0]; if (k) return k; const id = 'v' + Date.now().toString(36);
  E.vins[id] = { nom: d.nom, mil: d.mil, app: d.app || 'Appellation non précisée', region: d.region || 'Non précisée', couleur: d.couleur, note: null, avis: 0, cuvee: null, avisCuvee: 0, cepages: [], aromes: [], ...(d.garde ? { garde: d.garde } : {}) }; return id; };
// À l'achat, le vin de l'offre rejoint mes vins. S'il y est déjà, sa fiche reçoit seulement ce qui lui manque.
const adopte = o => { const v = JSON.parse(JSON.stringify(D.vins[o])), k = Object.entries(E.vins).find(([, x]) => cle(x) === cle(v))?.[0]; if (!k) { E.vins[o] = v; return o; }
  const x = E.vins[k]; if (v.note) { x.note = v.note; x.avis = v.avis; } if (v.cuvee) { x.cuvee = v.cuvee; x.avisCuvee = v.avisCuvee; }
  for (const c of ['garde', 'gout', 'photo']) if (!x[c] && v[c]) x[c] = v[c]; for (const c of ['cepages', 'aromes']) if (!x[c].length) x[c] = v[c]; for (const c of ['app', 'region']) if (/non précisée/i.test(x[c])) x[c] = v[c]; return k; };
const relis = async () => { if (!ventes.length) { lecture = 'encours'; achats(); } try { ({ ventes, illisibles } = await window.ANALYSES.charge()); lecture = 'ok'; } catch { if (!ventes.length) lecture = 'echec'; } if (!demo) achats(); };
let vuLe = Date.now(); document.addEventListener('visibilitychange', () => { if (document.hidden) vuLe = Date.now(); else if (Date.now() - vuLe > 60000) relis(); });
let attenteRestau = null;
document.addEventListener('change', async e => { if (e.target.id === 'choixvente') return A.vente(e.target.value);
  if (e.target.id === 'fphoto') { photo = e.target.files[0] || null; e.target.value = ''; return litPhoto(); }
  if (e.target.id === 'nv') $('#autre').hidden = !!e.target.value;
  if (e.target.id !== 'restau' || !e.target.files[0]) return; const f = e.target.files[0]; e.target.value = '';
  try { const { date, etat } = S.depuisFichier(await f.text(), R.criteres); attenteRestau = etat;
    ouvre(`<h2 class="tp">Restaurer cette copie ?</h2><p class="sous">${date ? `Copie du ${court(date)} : ` : ''}${pl(S.bouteilles(etat), 'bouteille')} et ${pl(etat.notes.length, 'dégustation')}.</p><p style="margin-top:12px">Elle remplacera la cave actuelle, qui contient ${pl(S.bouteilles(E), 'bouteille')} et ${pl(E.notes.length, 'dégustation')}.</p><div style="display:grid;gap:10px;margin-top:22px"><button class="btn large" data-a="restaurer">Remplacer par la copie</button><button class="btn creux large" data-a="fermer">Garder ma cave actuelle</button></div>`); }
  catch (x) { ouvre(`<h2 class="tp">Copie non restaurée</h2><p class="sous">${esc(x.message)}</p><button class="btn large" style="margin-top:20px" data-a="fermer">Fermer</button>`); } });
document.addEventListener('submit', e => { e.preventDefault();
  if (e.target.id === 'fcode') { window.ETIQUETTE.retiens($('#code').value.trim()); return litPhoto(); }
  if (e.target.id === 'fref') { const x = i => $('#' + i).value.trim(), r = saisie || { nom: x('rnom'), mil: +x('rmil'), app: x('rapp') || 'Appellation non précisée', cepages: '', texte: '' };
    if (!saisie && D.references.some((y, i) => i !== place && memeVin(y, r))) { $('#rnom').setCustomValidity('Ce vin est déjà dans vos références.'); $('#rnom').reportValidity(); $('#rnom').oninput = q => q.target.setCustomValidity(''); return; }
    return poseRef({ ...r, gout: Object.fromEntries(L.AXES.map(([k]) => [k, +$('#r-' + k).value])) }); }
  retiens(); const d = donneesB(), pr = parseFloat(B.prix.replace(',', '.')); if (!d.nom) { $('#ferr').textContent = 'Indiquez le nom du vin.'; return; }
  if (!!B.deb !== !!B.fin || +B.deb > +B.fin) { $('#details').hidden = false; $('#ferr').textContent = 'Indiquez les deux années de dégustation, la première avant la seconde.'; $('#fdeb').scrollIntoView({ block: 'center' }); return; }
  if (!edite) return nouveauRang(B.q);
  const v = E.vins[edite], deb = +B.deb, fin = +B.fin; Object.assign(v, { nom: d.nom, mil: d.mil, app: d.app || 'Appellation non précisée', region: d.region || 'Non précisée', couleur: d.couleur }); if (d.garde) v.garde = [deb, v.garde?.[1] >= deb && v.garde?.[1] <= fin ? v.garde[1] : null, fin]; else delete v.garde;
  if (B.plats) v.plats = B.plats; else delete v.plats;
  if (isNaN(pr)) delete E.prix[edite]; else E.prix[edite] = pr; dlg.close(); if (rendre()) dit('Fiche enregistrée'); });
// Le nom et l'étiquette de la bouteille suivent la saisie.
document.addEventListener('input', e => { if (!B || !e.target.closest?.('#f')) return; retiens(); if (e.target.id === 'fnom') hauteurNom(); if (['fnom', 'fmil', 'fapp', 'fcoul'].includes(e.target.id)) $('#flacon').innerHTML = dessin(B); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'fnom') { e.preventDefault(); $('#fapp').focus(); } });
rendre(); ouverture(); relis();
}
