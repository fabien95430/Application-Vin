// Permet d'ouvrir l'application sans connexion. Changer VERSION à chaque publication.
const VERSION = 'macave-0.10.4';
const CODE = ['./', 'manifest.webmanifest', 'interface/style.css', 'interface/lancement.js', 'interface/effets.js', 'interface/interface.js', 'interface/cave-projection.js', 'interface/cave3d.js', 'logique/regles.js', 'donnees/reglages.js', 'donnees/exemples.js', 'donnees/sauvegarde.js', 'donnees/analyses.js', 'donnees/maison.js'];
const IMAGES = [
  'interface/img/cave3d/cabinet.webp',
  'interface/img/cave3d/matieres.webp',
  'interface/img/cave3d/caisson-fixe.webp',
  'interface/img/cave3d/porte-face.webp',
  'interface/img/cave3d/porte-reflet.webp',
  'interface/img/cave3d/porte-interieur.webp',
  'interface/img/cave3d/porte-tranche.webp',

  'interface/img/ouverture/plein.webp',
  'interface/img/ouverture/images.bin',

  'interface/img/type-rouge.webp',
  'interface/img/type-blanc.webp',
  'interface/img/type-rose.webp',
  'interface/img/type-effervescent.webp',

  'icones/ma-cave-180.png',
  'icones/ma-cave-192.png',
  'icones/ma-cave-512.png',
  'interface/img/canevas.webp',
  'interface/img/col-canevas.webp',
  'interface/img/col-croquis.webp',
  'interface/img/col-ebauche.webp',
  'interface/img/col-epures.webp',
  'interface/img/col-esquisse.webp',
  'interface/img/col-maquette.webp',
  'interface/img/col-trait.webp',
  'interface/img/col-vierge.webp',
  'interface/img/croquis.webp',
  'interface/img/ebauche.webp',
  'interface/img/epures.webp',
  'interface/img/esquisse.webp',
  'interface/img/maquette.webp',
  'interface/img/trait.webp',
  'interface/img/vierge.webp',
];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll([...CODE, ...IMAGES].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('macave-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  const police = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !police) return;
  const garde = rep => { if (rep.ok) { const c = rep.clone(); e.waitUntil(caches.open(VERSION).then(x => x.put(r, c))); } return rep; };
  // Images et polices : copie locale d'abord. Code : réseau d'abord, copie locale si hors connexion.
  if (police || /\.(webp|png|jpe?g|bin)$/.test(u.pathname)) e.respondWith(caches.match(r).then(x => x || fetch(r).then(garde)));
  else e.respondWith(fetch(r).then(garde).catch(() => caches.match(r, { ignoreSearch: true }).then(x => x || (r.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
