// Permet d'ouvrir l'application sans connexion. Changer VERSION à chaque publication.
const VERSION = 'macave-0.5.3';
const CODE = ['./', 'manifest.webmanifest', 'interface/style.css', 'interface/lancement.js', 'interface/interface.js', 'interface/cave-projection.js', 'interface/cave3d.js', 'logique/regles.js', 'donnees/reglages.js', 'donnees/exemples.js', 'donnees/sauvegarde.js', 'donnees/analyses.js'];
const IMAGES = [
  'interface/img/cave3d/cabinet.webp',
  'interface/img/cave3d/cabinet-z.png',
  'interface/img/cave3d/clayette.webp',
  'interface/img/cave3d/clayette-z.png',
  'interface/img/cave3d/rouge.webp',
  'interface/img/cave3d/rouge-z.png',
  'interface/img/cave3d/blanc.webp',
  'interface/img/cave3d/blanc-z.png',
  'interface/img/cave3d/rose.webp',
  'interface/img/cave3d/rose-z.png',
  'interface/img/cave3d/effervescent.webp',
  'interface/img/cave3d/effervescent-z.png',
  'interface/img/cave3d/debout-rouge.webp',
  'interface/img/cave3d/debout-blanc.webp',
  'interface/img/cave3d/debout-rose.webp',
  'interface/img/cave3d/debout-effervescent.webp',

  'icones/icone-180.png',
  'icones/icone-192.png',
  'icones/icone-512.png',
  'interface/img/canevas.webp',
  'interface/img/cave.webp',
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
  'interface/img/verre-00.webp',
  'interface/img/verre-01.webp',
  'interface/img/verre-02.webp',
  'interface/img/verre-03.webp',
  'interface/img/verre-04.webp',
  'interface/img/verre-05.webp',
  'interface/img/verre-06.webp',
  'interface/img/verre-07.webp',
  'interface/img/verre-08.webp',
  'interface/img/verre-09.webp',
  'interface/img/verre-10.webp',
  'interface/img/verre-11.webp',
  'interface/img/verre-12.webp',
  'interface/img/verre-13.webp',
  'interface/img/verre-14.webp',
  'interface/img/verre-15.webp',
  'interface/img/verre-16.webp',
  'interface/img/verre-fond.webp',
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
  if (police || /\.(webp|png|jpe?g)$/.test(u.pathname)) e.respondWith(caches.match(r).then(x => x || fetch(r).then(garde)));
  else e.respondWith(fetch(r).then(garde).catch(() => caches.match(r, { ignoreSearch: true }).then(x => x || (r.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
