{
const D = window.DONNEES, L = window.LOGIQUE, CLE = 'macave-maquette-1', AN = new Date().getFullYear();
const $ = s => document.querySelector(s), dlg = $('#fiche');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const neuf = () => JSON.parse(JSON.stringify({ ...D.etat, criteres: D.criteres, perso: {} }));
let E; try { E = JSON.parse(localStorage.getItem(CLE)) || neuf(); } catch { E = neuf(); }
const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(E)); } catch {} };
const V = () => ({ ...D.vins, ...E.perso });
const eur = n => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const dec = n => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nbr = n => n.toLocaleString('fr-FR'), pl = (n, m) => `${nbr(n)} ${m}${n > 1 ? 's' : ''}`;
const jour = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const court = s => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
const img = (id, c = 'b') => `<img class="${c}" src="interface/img/${D.vins[id] ? id : 'vierge'}.webp" alt="" width="330" height="1100">`;
const profil = () => L.profil(D.references, E.notes.filter(n => V()[n.vin]?.gout), V());
let vue = 'achats', tri = 'note', neufs = [], filtre = null, rep = 'region';

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 3 1.1-6.1L3.200 9.600l6.1-.8z"/></svg>';
const etoiles = n => `<span class="et2" role="img" aria-label="${n} sur 5">${[1, 2, 3, 4, 5].map(i => STAR.replace('<svg', `<svg class="${i <= n ? 'p' : ''}"`)).join('')}</span>`;
const barres = (g, p) => L.AXES.map(([k, n]) => `<div class="axe"><span>${n}</span><span class="rail"><i style="width:${g[k]}%"></i>${p ? `<s style="left:${p[k]}%"></s>` : ''}</span></div>`).join('');
const frise = g => { const a = Math.min(g[0], AN) - 1, z = Math.max(g[2], AN) + 1, x = y => (y - a) / (z - a) * 100;
  return `<div class="garde"><div class="r"><i style="left:${x(g[0])}%;right:${100 - x(g[2])}%"></i><u style="left:${x(g[1])}%;right:${100 - x(g[2])}%"></u><em style="left:${x(AN)}%"></em></div><div class="l"><span>Dès ${g[0]}</span><span>Apogée à partir de ${g[1]}</span><span>Avant ${g[2]}</span></div></div>`; };
const pourquoi = (v, p) => { const e = L.AXES.map(([k, n]) => [n.toLowerCase(), v.gout[k] - p[k]]).sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]));
  const loin = e.filter(x => Math.abs(x[1]) >= 10).slice(-2), prep = n => /^[aeiou]/.test(n) ? 'd’' + n : 'de ' + n;
  return `Même niveau ${prep(e[0][0])} et ${prep(e[1][0])} que votre profil${loin.length ? ', avec ' + loin.map(x => (x[1] > 0 ? 'plus ' : 'moins ') + prep(x[0])).join(' et ') : ''}. ${v.cepages[0][0]} dominant, arômes de ${v.aromes.slice(0, 2).join(' et ')}.`; };
const blocNote = v => v.note ? `<div class="n did">${dec(v.note)}</div>` : `<div class="abs">Note du millésime introuvable</div>`;
const bouton = id => E.liste.includes(id) ? `<button class="btn creux" data-a="oter" data-v="${id}">Supprimer</button>` : `<button class="btn" data-a="ajouter" data-v="${id}">Ajouter</button>`;

function achats() {
  const vins = V(), p = profil(), c = E.criteres;
  const tout = D.offres.map(o => ({ ...o, rejet: L.motifsRejet(o, vins[o.vin], c) }));
  const ok = tout.filter(o => !o.rejet.length), non = tout.filter(o => o.rejet.length);
  ok.sort(tri === 'note' ? L.parNote(vins) : (a, b) => L.ecart(vins[a.vin], p) - L.ecart(vins[b.vin], p));
  const [u, ...r] = ok, prix = o => `<p class="prix"><b>${eur(L.unitaire(o))}</b> <span>la bouteille<br>${eur(o.prix)} le lot de ${o.lot}</span></p>`;
  const mil = v => v.note ? `<b>Millésime ${v.mil}</b><br>${nbr(v.avis)} avis Vivino` : `<b>Aucune note pour ${v.mil}</b>`;
  let h = `<header class="tete"><h1>Achats</h1></header><p class="sous">Analyse du ${D.analyse.date}</p><p class="ex">Vins, prix et notes d’exemple</p>
  <div class="onglets2"><button data-a="tri" data-v="note" aria-pressed="${tri === 'note'}">Mieux notés</button><button data-a="tri" data-v="gout" aria-pressed="${tri === 'gout'}">Proches de mes goûts</button></div>
  <div class="crit"><span>${c.rouge ? 'Rouges' : 'Toutes couleurs'}, lots de ${c.lots.join(' ou ')}, moins de ${c.prixMax} €</span><button class="lien" data-a="criteres">Modifier</button></div>`;
  if (u) { const v = vins[u.vin];
    h += `<article class="une"><button class="zone" data-a="vin" data-v="${u.vin}" aria-label="Fiche de ${esc(v.nom)}">${img(u.vin)}<div class="txt">
    ${tri === 'note' ? `${v.note ? `<div class="n did">${dec(v.note)}</div>` : ''}<p class="nl">${mil(v)}<br>Cuvée, tous millésimes : ${dec(v.cuvee)}</p>` : `<div class="did" style="font-size:40px;color:var(--vin)">${L.ressemblance(v, p)}</div><p class="nl">Estimation d’après votre profil<br>${v.note ? `Vivino ${v.mil} : <b>${dec(v.note)}</b>` : `Vivino ${v.mil} : introuvable`}</p>`}
    <h2>${esc(v.nom)}</h2><p class="app">${v.app}, ${v.mil}</p>${prix(u)}</div></button>
    <div class="acts txt">${bouton(u.vin)}</div>${tri === 'gout' ? `<p class="pq txt" style="width:auto">${pourquoi(v, p)}</p>` : ''}</article>`; }
  else h += `<p class="ecart">Aucune offre ne respecte ces critères. Élargissez-les avec « Modifier ».</p>`;
  h += r.map(o => { const v = vins[o.vin]; return `<article class="offre"><button data-a="vin" data-v="${o.vin}" aria-label="Fiche de ${esc(v.nom)}">${img(o.vin)}</button><div>
    <div class="haut"><div><h3>${esc(v.nom)}</h3><p class="app">${v.app}, ${v.mil}</p></div>${tri === 'note' ? `<div>${blocNote(v)}</div>` : `<div class="did" style="font-size:19px;color:var(--vin);text-align:right;max-width:92px">${L.ressemblance(v, p)}</div>`}</div>
    <p class="nl">${v.note ? `${tri === 'gout' ? `Vivino ${v.mil} : <b>${dec(v.note)}</b>, ` : ''}${nbr(v.avis)} avis sur ${v.mil}<br>` : ''}Cuvée, tous millésimes : ${dec(v.cuvee)}</p>${prix(o)}
    ${tri === 'gout' ? `<p class="pq">${pourquoi(v, p)}</p>` : ''}<div class="acts">${bouton(o.vin)}<button class="lien" data-a="vin" data-v="${o.vin}">Fiche</button></div></div></article>`; }).join('');
  if (non.length) h += `<div class="ecart">${pl(non.length, 'offre')} hors critères<ul>${non.map(o => `<li>${esc(vins[o.vin].nom)} : ${o.rejet.join(', ')}</li>`).join('')}</ul></div>`;
  $('#achats').innerHTML = h;
  const sel = D.offres.filter(o => E.liste.includes(o.vin)), b = $('#barre'), vis = vue === 'achats' && sel.length;
  b.classList.toggle('off', !vis); $('#achats').classList.toggle('liste-ouverte', !!sel.length);
  if (sel.length) b.innerHTML = `<b>Ma liste, ${pl(sel.length, 'lot')}</b><span>${eur(sel.reduce((s, o) => s + o.prix, 0))}</span>`;
}
function cave() {
  const vins = V(), tous = [...E.cave, ...E.attente].filter(Boolean), c = L.compte(tous), libre = E.cave.filter(x => !x).length;
  const ph = id => vins[id].garde ? L.phase(vins[id].garde, AN) : 'Période à compléter';
  const phases = [...new Set(Object.keys(c).map(ph))]; if (filtre && !phases.includes(filtre)) filtre = null;
  const cases = E.cave.map((id, i) => { const k = i % 6, r = Math.floor(i / 6), y = 34.9 - ((4 - r) * 12.4 + 5.2 - 30.6) * .997 - 6.2;
    return `<button class="case ${id ? (filtre && ph(id) !== filtre ? '' : 'ok') : 'vide'} ${neufs.includes(i) ? 'neuf' : ''}" style="left:${(3.2 + k * 9.6) / .64}%;top:${y / .698}%" data-a="${id ? 'vin' : 'placer'}" data-v="${id || i}" aria-label="${id ? esc(vins[id].nom) + ' ' + vins[id].mil : 'Emplacement libre, clayette ' + (r + 1)}">${id ? `<img src="interface/img/col-${D.vins[id] ? id : 'vierge'}.webp" alt="">` : ''}</button>`; }).join('');
  $('#cave').innerHTML = `<header class="tete"><h1>Cave</h1><button class="btn" data-a="nouveau">Ajouter</button></header>
  <p class="sous">${pl(tous.length, 'bouteille')}, ${pl(libre, 'place')} libre${libre > 1 ? 's' : ''}</p><p class="ex">Disposition et vins d’exemple</p>
  <div class="puces"><button class="puce" data-a="filtre" data-v="" aria-pressed="${!filtre}">Toutes</button>${phases.map(x => `<button class="puce" data-a="filtre" data-v="${x}" aria-pressed="${filtre === x}">${x}</button>`).join('')}</div>
  <div class="meuble ${filtre ? 'filtre' : ''}"><img src="interface/img/cave.webp" alt="Intérieur d’une cave à vin en bois, cinq clayettes">${cases}</div>
  ${E.attente.length ? `<p class="sous" style="margin-top:20px">À ranger : ${Object.entries(L.compte(E.attente)).map(([id, n]) => `${n} ${esc(vins[id].nom)}`).join(', ')}. Touchez un emplacement libre pour les placer.</p>` : ''}
  <h2 class="sec">Mes vins</h2>${Object.entries(c).filter(([id]) => !filtre || ph(id) === filtre).map(([id, n]) => `<button class="lig" data-a="vin" data-v="${id}">${img(id)}<span><h3>${esc(vins[id].nom)}</h3><p class="app">${esc(vins[id].app)}, ${vins[id].mil}<br>${ph(id)}</p></span><span class="q" aria-label="${pl(n, 'bouteille')}">${n}</span></button>`).join('') || '<p class="ecart">La cave est vide.</p>'}`;
  neufs = [];
}
function gouts() {
  const vins = V(), p = profil(), acc = (f) => { const m = {}; E.notes.forEach(n => f(vins[n.vin]).forEach(([k, w]) => { (m[k] ??= { s: 0, w: 0 }); m[k].s += n.note * w; m[k].w += w; })); return Object.entries(m).map(([k, x]) => [k, x.s / x.w]).sort((a, b) => b[1] - a[1]).slice(0, 4); };
  const lst = a => a.map(([k, n]) => `<div class="pref"><span>${esc(k)}</span><span>${dec(n)} sur 5</span><span class="rail"><i style="width:${n * 20}%"></i></span></div>`).join('') || '<p class="ecart">Notez un premier vin pour voir vos préférences.</p>';
  $('#gouts').innerHTML = `<header class="tete"><h1>Goûts</h1><button class="btn" data-a="noter">Noter un vin</button></header>
  <p class="sous">Mes deux vins de référence</p>
  <div class="ref">${D.references.map(r => `<article>${img('vierge')}<h3>${r.nom}</h3><p>${r.app}, ${r.mil}</p><p>${r.cepages}</p><p>${r.texte}</p></article>`).join('')}</div>
  <p class="ex" style="margin-top:10px">Bouteilles sans étiquette en attendant vos photos.</p>
  <h2 class="sec">Mon profil</h2>${barres(p)}<p class="ex" style="margin-top:8px">Valeurs de départ estimées, à corriger ensemble. Le profil bouge à chaque vin noté.</p>
  <h2 class="sec">Cépages préférés</h2>${lst(acc(v => (v.cepages || []).map(([k, w]) => [k, w])))}
  <h2 class="sec">Appellations préférées</h2>${lst(acc(v => [[v.app, 1]]))}
  <h2 class="sec">Mes dégustations</h2>${E.notes.map(n => `<div class="deg"><div class="h"><h3>${esc(vins[n.vin].nom)} ${vins[n.vin].mil}</h3><span class="app">${court(n.date)}</span></div>${etoiles(n.note)}${n.texte ? `<p>${esc(n.texte)}</p>` : ''}</div>`).join('')}`;
}
function stats() {
  const vins = V(), t = [...E.cave, ...E.attente].filter(Boolean), val = t.reduce((s, id) => s + (E.prix[id] || 0), 0), nt = t.filter(id => vins[id].note);
  const grp = L.compte(t.map(id => String(vins[id][rep] || 'Non précisé'))), l = Object.entries(grp).sort((a, b) => rep === 'mil' ? a[0] - b[0] : b[1] - a[1]), mx = Math.max(1, ...l.map(x => x[1]));
  const verbe = { achat: 'Achat', degustation: 'Dégustation', ajout: 'Ajout' };
  $('#stats').innerHTML = `<header class="tete"><h1>Statistiques</h1></header><p class="ex">Calculées sur la cave d’exemple</p>
  <div class="gros"><div class="did">${t.length}</div><span>bouteille${t.length > 1 ? 's' : ''} en cave</span><div class="tri"><div><b>${eur(val)}</b><span>valeur d’achat</span></div><div><b>${t.length ? eur(val / t.length) : '0 €'}</b><span>par bouteille</span></div><div><b>${nt.length ? dec(nt.reduce((s, id) => s + vins[id].note, 0) / nt.length) : 'Aucune'}</b><span>note Vivino</span></div></div></div>
  ${nt.length < t.length ? `<p class="ex" style="margin-top:10px">Moyenne Vivino sur ${nt.length} bouteilles : ${t.length - nt.length} n’${t.length - nt.length > 1 ? 'ont' : 'a'} pas de note pour leur millésime.</p>` : ''}
  <h2 class="sec">Répartition</h2><div class="puces">${[['region', 'Région'], ['app', 'Appellation'], ['mil', 'Millésime']].map(([k, n]) => `<button class="puce" data-a="rep" data-v="${k}" aria-pressed="${rep === k}">${n}</button>`).join('')}</div>
  <div style="margin-top:10px">${l.map(([k, n]) => `<div class="pref"><span>${esc(k)}</span><span>${pl(n, 'bouteille')}</span><span class="rail" style="height:8px;background:var(--beige)"><i style="width:${n / mx * 100}%"></i></span></div>`).join('')}</div>
  <h2 class="sec">Historique</h2>${E.histo.map(x => `<div class="his"><time>${court(x.date)}</time><span><b>${verbe[x.t]}</b><br>${esc(vins[x.vin].nom)} ${vins[x.vin].mil}</span><span>${x.t === 'degustation' ? '−' : '+'}${x.n}</span></div>`).join('')}
  <div class="pied"><p>Outils de la maquette</p><button class="lien" data-a="revoir">Revoir l’ouverture</button><button class="lien" data-a="raz">Remettre les exemples</button></div>`;
}
const rendre = () => { achats(); cave(); gouts(); stats(); garde(); };
const va = n => { vue = n; document.querySelectorAll('.vue').forEach(s => s.classList.toggle('on', s.id === n)); document.querySelectorAll('nav button').forEach(b => b.dataset.v === n ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); achats(); };
let tDit; const dit = m => { const d = $('#dit'); d.textContent = m; d.classList.add('on'); clearTimeout(tDit); tDit = setTimeout(() => d.classList.remove('on'), 2400); };
const X = '<button class="ferme" data-a="fermer" aria-label="Fermer"><svg viewBox="0 0 18 18"><path d="M3 3l12 12M15 3L3 15"/></svg></button>';
const ouvre = h => { dlg.innerHTML = X + `<div class="int">${h}</div>`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; };

function fiche(id) {
  const v = V()[id], q = [...E.cave, ...E.attente].filter(x => x === id).length, o = D.offres.find(x => x.vin === id), p = profil();
  ouvre(`<div class="fhaut">${img(id)}<div><h2>${esc(v.nom)}</h2><p class="app">${esc(v.app)}<br>${v.mil}, ${v.couleur.toLowerCase()}</p>
  ${q ? `<p class="prix" style="margin-top:14px"><b>${pl(q, 'bouteille')}</b><br><span>en cave${E.prix[id] ? ', ' + eur(E.prix[id]) + ' pièce' : ''}</span></p>` : ''}${vue === 'achats' && o ? `<p class="prix" style="margin-top:14px"><b>${eur(L.unitaire(o))}</b><br><span>la bouteille<br>${eur(o.prix)} le lot de ${o.lot}</span></p>` : ''}</div></div>
  <div class="notes"><div>${v.note ? `<div class="n did">${dec(v.note)}</div><p class="nl"><b>Vivino, millésime ${v.mil}</b><br>${nbr(v.avis)} avis</p>` : `<p class="nl"><b>Vivino, millésime ${v.mil}</b><br>Aucune note trouvée</p>`}</div><div>${v.cuvee ? `<div class="n did">${dec(v.cuvee)}</div><p class="nl"><b>Cuvée, tous millésimes</b><br>${nbr(v.avisCuvee)} avis</p>` : `<p class="nl"><b>Cuvée, tous millésimes</b><br>Aucune note trouvée</p>`}</div></div>
  ${v.garde ? `<h3 class="b2">${L.phase(v.garde, AN)} en ${AN}</h3>${frise(v.garde)}` : ''}
  ${v.gout ? `<h3 class="b2">En bouche</h3>${barres(v.gout, p)}<p class="ex">Le trait doré marque votre profil.</p><p class="sous" style="color:var(--encre)">Arômes de ${v.aromes.join(', ')}.</p>
  <h3 class="b2">Cépages</h3><p>${v.cepages.map(([n, x]) => `${n} ${x} %`).join(', ')}</p>${v.couleur === 'Rouge' ? `<h3 class="b2">${L.ressemblance(v, p)} de vos goûts</h3><p>${pourquoi(v, p)} C’est une estimation.</p>`.replace('Différent de vos', 'Différent de vos') : ''}` : '<p class="ecart">Cépages, arômes et période de dégustation à compléter.</p>'}
  <div style="display:grid;gap:10px;margin-top:26px">${vue === 'achats' && o ? `${E.liste.includes(id) ? `<button class="btn creux large" data-a="oter" data-v="${id}">Supprimer de ma liste</button>` : `<button class="btn large" data-a="ajouter" data-v="${id}">Ajouter à ma liste</button>`}<button class="btn creux large" data-a="capture" data-v="${id}">Voir la capture Veepee</button>` : q ? `<button class="btn large" data-a="boire" data-v="${id}">Retirer une bouteille</button><button class="btn creux large" data-a="remettre" data-v="${id}">Ajouter une bouteille</button>` : ''}</div>`);
}
const champNote = () => `<p class="sous">Ma note</p><div class="et" id="et">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-a="etoile" data-v="${i}" aria-label="${i} sur 5">${STAR}</button>`).join('')}</div><label for="avis">Mes impressions<textarea id="avis" rows="3" placeholder="Tanins, arômes, accord à table"></textarea></label>`;
let note = 0, enCours = null;
const poser = (id, n) => { neufs = []; for (let i = 0; i < E.cave.length && n; i++) if (!E.cave[i]) { E.cave[i] = id; neufs.push(i); n--; } while (n-- > 0) E.attente.push(id); };
const formulaire = i => { enCours = i; ouvre(`<h2 style="font-size:30px;padding-right:50px">Ajouter une bouteille</h2>
  ${i != null ? `<p class="sous">Clayette ${Math.floor(i / 6) + 1}, place ${i % 6 + 1}</p>` : ''}
  ${E.attente.length && i != null ? `<h3 class="b2">À ranger</h3>${Object.keys(L.compte(E.attente)).map(id => `<button class="lig" data-a="ranger" data-v="${id}">${img(id)}<h3>${esc(V()[id].nom)}</h3><span class="lien">Placer</span></button>`).join('')}<h3 class="b2">Ou une nouvelle</h3>` : ''}
  <form id="f"><label for="fnom">Nom du vin<input id="fnom" required placeholder="Château, domaine ou cuvée" autocomplete="off"></label><label for="fapp">Appellation<input id="fapp" autocomplete="off"></label>
  <div class="duo"><label for="fmil">Millésime<input id="fmil" inputmode="numeric" pattern="(19|20)[0-9]{2}" required placeholder="2020"></label><label for="fcoul">Couleur<select id="fcoul"><option>Rouge</option><option>Blanc</option><option>Rosé</option><option>Effervescent</option></select></label>
  <label for="fprix">Prix par bouteille (€)<input id="fprix" inputmode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" placeholder="12,50"></label><label for="fq">Quantité<input id="fq" type="number" min="1" max="24" value="1"></label></div>
  <button class="btn large" style="margin-top:22px">Ajouter à ma cave</button></form>`); };
const ligneListe = () => { const s = D.offres.filter(o => E.liste.includes(o.vin)); if (!s.length) { dlg.close(); return; }
  const n = s.reduce((a, o) => a + o.lot, 0); ouvre(`<h2 style="font-size:32px;padding-right:50px">Ma liste d’achats</h2>${s.map(o => `<div class="lig">${img(o.vin)}<span><h3>${esc(V()[o.vin].nom)}</h3><p class="app">Lot de ${o.lot}, ${eur(o.prix)}</p></span><button class="lien" data-a="oter" data-v="${o.vin}" data-l="1">Supprimer</button></div>`).join('')}
  <p class="prix" style="display:flex;justify-content:space-between;align-items:baseline;margin:20px 0"><span style="font-size:16px">${pl(n, 'bouteille')}</span><b style="font-size:30px">${eur(s.reduce((a, o) => a + o.prix, 0))}</b></p>
  <button class="btn large" data-a="confirmer">J’ai acheté, mettre en cave</button><p class="nl" style="text-align:center">La commande se passe sur Veepee. Ici, vous confirmez seulement l’achat.</p>`); };
const crit = () => { const c = E.criteres; ouvre(`<h2 style="font-size:30px;padding-right:50px">Critères de sélection</h2>
  <h3 class="b2">Prix maximum par bouteille</h3><div class="qte"><button data-a="cp" data-v="-1" aria-label="Baisser">−</button><output>${c.prixMax} €</output><button data-a="cp" data-v="1" aria-label="Augmenter">+</button></div>
  <h3 class="b2">Taille des lots</h3><div class="puces" style="margin-top:0">${[3, 6].map(n => `<button class="puce" data-a="cl" data-v="${n}" aria-pressed="${c.lots.includes(n)}">${n} bouteilles</button>`).join('')}</div>
  <h3 class="b2">Couleur</h3><div class="puces" style="margin-top:0"><button class="puce" data-a="cr" data-v="1" aria-pressed="${c.rouge}">Rouges</button><button class="puce" data-a="cr" data-v="" aria-pressed="${!c.rouge}">Toutes</button></div>
  <button class="btn large" style="margin-top:28px" data-a="fermer">Voir les offres</button>`); };

const A = {
  onglet: v => va(v), tri: v => { tri = v; achats(); }, vin: fiche, fermer: () => dlg.close(), liste: ligneListe, criteres: crit,
  ajouter: v => { if (!E.liste.includes(v)) E.liste.push(v); rendre(); if (dlg.open) dlg.close(); dit('Ajouté à votre liste'); },
  oter: (v, el) => { E.liste = E.liste.filter(x => x !== v); rendre(); if (el.dataset.l) ligneListe(); else if (dlg.open) dlg.close(); },
  confirmer: () => { const s = D.offres.filter(o => E.liste.includes(o.vin)), av = E.cave.map(Boolean); let n = 0;
    s.forEach(o => { poser(o.vin, o.lot); n += o.lot; E.prix[o.vin] = L.unitaire(o); E.histo.unshift({ t: 'achat', vin: o.vin, n: o.lot, date: jour() }); });
    neufs = E.cave.map((x, i) => x && !av[i] ? i : -1).filter(i => i >= 0); E.liste = []; filtre = null; dlg.close(); rendre(); va('cave'); $('#cave').scrollTop = 0; dit(`${pl(n, 'bouteille')} en cave`); },
  capture: v => { const o = D.offres.find(x => x.vin === v), w = V()[v]; ouvre(`<h2 style="font-size:30px;padding-right:50px">Capture de l’offre</h2><p class="sous">La véritable image tirée de votre vidéo Veepee s’affichera ici, sans retouche.</p>
    <div class="capt">${img(v)}<div><b>${esc(w.nom)} ${w.mil}</b><p class="app">${w.app}<br>Lot de ${o.lot}</p><p style="margin-top:8px"><b>${eur(o.prix)}</b></p></div></div><p class="ex" style="margin-top:10px">Image d’exemple, ce n’est pas une capture Veepee.</p><button class="btn creux large" style="margin-top:20px" data-a="vin" data-v="${v}">Revenir à la fiche</button>`); },
  filtre: v => { filtre = v || null; cave(); }, rep: v => { rep = v; stats(); }, nouveau: () => formulaire(null), placer: v => formulaire(+v),
  ranger: v => { E.attente.splice(E.attente.indexOf(v), 1); E.cave[enCours] = v; neufs = [enCours]; dlg.close(); rendre(); },
  remettre: v => { poser(v, 1); E.histo.unshift({ t: 'ajout', vin: v, n: 1, date: jour() }); rendre(); dlg.close(); dit('1 bouteille ajoutée'); },
  boire: v => { const i = E.attente.indexOf(v), j = E.cave.lastIndexOf(v); if (i >= 0) E.attente.splice(i, 1); else if (j >= 0) E.cave[j] = null;
    const h = { t: 'degustation', vin: v, n: 1, date: jour() }; E.histo.unshift(h); rendre(); note = 0; enCours = v;
    ouvre(`<h2 style="font-size:30px;padding-right:50px">Bouteille retirée</h2><p class="sous">${esc(V()[v].nom)} ${V()[v].mil}. Qu’en avez-vous pensé ?</p>${champNote()}<button class="btn large" style="margin-top:20px" data-a="enregistrer">Enregistrer ma note</button><button class="btn creux large" style="margin-top:10px" data-a="annuler" data-v="${i >= 0 ? 'a' : j}">Annuler le retrait</button>`); },
  annuler: v => { if (v === 'a') E.attente.push(enCours); else E.cave[+v] = enCours; E.histo.shift(); dlg.close(); rendre(); dit('Bouteille remise en cave'); },
  noter: () => { note = 0; enCours = null; const vins = V(); ouvre(`<h2 style="font-size:30px;padding-right:50px">Noter un vin</h2><label for="nv">Vin dégusté<select id="nv">${Object.entries(vins).map(([k, x]) => `<option value="${esc(k)}">${esc(x.nom)} ${x.mil}</option>`).join('')}</select></label><div style="height:14px"></div>${champNote()}<button class="btn large" style="margin-top:20px" data-a="enregistrer">Enregistrer ma note</button>`); },
  etoile: v => { note = +v; document.querySelectorAll('#et button').forEach((b, i) => b.classList.toggle('p', i < note)); },
  enregistrer: () => { if (!note) return dit2('Choisissez une note de 1 à 5 étoiles.'); E.notes.unshift({ vin: enCours || $('#nv').value, note, texte: $('#avis').value.trim(), date: jour() }); dlg.close(); rendre(); dit('Note enregistrée, profil mis à jour'); },
  cp: v => { E.criteres.prixMax = Math.max(5, Math.min(40, E.criteres.prixMax + +v)); rendre(); crit(); },
  cl: v => { const l = E.criteres.lots, n = +v; E.criteres.lots = l.includes(n) ? (l.length > 1 ? l.filter(x => x !== n) : l) : [...l, n].sort(); rendre(); crit(); },
  cr: v => { E.criteres.rouge = !!v; rendre(); crit(); },
  revoir: () => window.LANCEMENT.joue(), raz: () => { E = neuf(); filtre = null; rendre(); dit('Exemples remis en place'); }
};
const dit2 = m => { let p = $('#manque'); if (!p) { p = document.createElement('p'); p.id = 'manque'; p.setAttribute('role', 'alert'); p.style.cssText = 'color:var(--vin);font-size:15px'; $('#et').after(p); } p.textContent = m; };
document.addEventListener('click', e => { if (e.target === dlg) return dlg.close(); const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset.v, b); });
document.addEventListener('submit', e => { e.preventDefault(); const g = i => $('#' + i).value.trim(), id = 'p' + Date.now(), n = Math.max(1, Math.min(24, +g('fq') || 1));
  E.perso[id] = { nom: g('fnom'), mil: +g('fmil'), app: g('fapp') || 'Appellation non précisée', region: 'Non précisée', couleur: g('fcoul'), note: null, avis: 0, cuvee: null };
  const pr = parseFloat(g('fprix').replace(',', '.')); if (pr) E.prix[id] = pr;
  let r = n, pre = []; if (enCours != null && !E.cave[enCours]) { E.cave[enCours] = id; pre = [enCours]; r--; } poser(id, r); neufs = [...pre, ...neufs];
  E.histo.unshift({ t: 'ajout', vin: id, n, date: jour() }); filtre = null; dlg.close(); rendre(); dit(`${pl(n, 'bouteille')} en cave`); });
rendre(); va('achats'); window.LANCEMENT.joue();
}
