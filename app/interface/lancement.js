// Ouverture : le verre se remplit devant un coucher de soleil, la coulée devient le bandeau de la page Cave,
// une dernière goutte tombe, puis la vraie cave monte et sa porte s'ouvre.
// Le verre est une suite d'images calculées en 3D (docs/maquette/outils/ouverture) ; le bandeau, la goutte et les lettres sont dessinés ici.
window.LANCEMENT = (() => {
  // Image du verre, en points : sa taille, le haut du verre, la surface du vin, et là où tombe le filet.
  const IL = 460, IH = 1000, BORD = 387, VIN = 584.5, FILET = 241, COIN = [110, 0], COIN_RONDS = [110, 458], NC = 84, NR = 68;
  // Instants, en secondes : début du bandeau, goutte dans le vin, arrivée de la cave, porte qui s'ouvre, fin.
  const DB = 2.16, IMPACT = 3.217, C0 = 4.02, PORTE = 4.85, FIN = 6;
  const el = document.getElementById('lance'), cv = el.querySelector('canvas'), c = cv.getContext('2d'), racine = document.documentElement;
  const page = document.getElementById('cave'), nav = document.querySelector('nav'); let jeu = 0, vide, plein, coule, ronds, g, nom;
  const borne = x => Math.max(0, Math.min(1, x)), part = (t, a, b) => borne((t - a) / (b - a)), souple = x => x * x * (3 - 2 * x);
  const sort = x => 1 - (1 - x) ** 3, pose = x => 1 - (1 - x) ** 4, doux = x => x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;

  /* Images */
  const charge = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = ko; i.src = src; });
  // Suite d'images gardées compressées : quelques-unes seulement sont décodées d'avance, pour ménager la mémoire du téléphone.
  function suite(blobs) {
    const vues = new Map(), n1 = blobs.length;
    const decode = n => { if (n < 1 || n > n1) return; let v = vues.get(n); if (!v) { v = {}; vues.set(n, v); v.p = createImageBitmap(blobs[n - 1]).then(b => { if (vues.get(n) === v) v.img = b; else b.close(); }); } return v.p; };
    return { prete: n => Promise.all(Array.from({ length: 9 }, (_, k) => decode(n + k))),
      image(n) { n = Math.max(1, Math.min(n1, n)); for (let k = n; k <= n + 9; k++) decode(k); let d = n; while (d > 0 && !vues.get(d)?.img) d--;
        for (const [k, v] of vues) if (k < d || k > n + 11) { v.img?.close(); vues.delete(k); } return vues.get(d)?.img; },
      vide() { for (const v of vues.values()) v.img?.close(); vues.clear(); } };
  }
  // Un seul fichier : le nombre d'images, la taille de chacune, puis les images à la suite.
  async function paquet() {
    const r = await fetch('interface/img/ouverture/images.bin'); if (!r.ok) throw Error(r.status); const b = await r.arrayBuffer(), d = new DataView(b), n = d.getUint32(0, true), l = []; if (n !== NC + NR) throw Error('images');
    for (let i = 0, o = 4 + 4 * n; i < n; i++) { const t = d.getUint32(4 + 4 * i, true); l.push(new Blob([new Uint8Array(b, o, t)], { type: 'image/webp' })); o += t; } return l;
  }

  /* Mise en place : le bandeau arrive exactement sur celui de la page Cave, et le verre reste toujours dessous. */
  function mesure() {
    const w = el.clientWidth, h = el.clientHeight, titre = page.querySelector('.cave-titre'), d = Math.min(devicePixelRatio || 1, 2);
    const haut = titre.offsetTop, bas = haut + titre.offsetHeight - (parseFloat(getComputedStyle(titre, '::before').bottom) || -64) - 1;
    const s = Math.max(w / IL, h / IH, (h - bas - 104) / (IH - BORD)), y0 = h - IH * s, dy = Math.max(0, Math.min(40 * s, IH * s - h, bas + 40 - y0 - BORD * s));
    g = { w, h, d, s, bas, haut, x: (w - IL * s) / 2, y: y0 + dy }; g.fx = g.x + FILET * s; g.bosse = Math.max(10, Math.min(68, g.y + BORD * s - 17 - 1.12 * bas));
    cv.width = Math.round(w * d); cv.height = Math.round(h * d); c.imageSmoothingQuality = 'high';
    el.style.backgroundSize = `auto ${IH * s}px`; el.style.backgroundPosition = `${g.x}px ${g.y}px`;
  }
  const place = (i, x = 0, y = 0) => c.drawImage(i, g.x + x * g.s, g.y + y * g.s, i.width / 2 * g.s, i.height / 2 * g.s);

  /* Le verre : 24 images par seconde, puis 48 quand le filet se rompt et que la goutte touche le vin. */
  const rang = t => { const n = t * 24; return n < 56.5 ? Math.floor(n) : 56 + Math.floor((n - 56) * 2 + 4 * part(t, 2.95, 3.15)); };
  function verre(t) {
    const j = rang(t), u = borne((t - .30) / 2.25);
    if (j > NC) { place(plein); if (j <= NC + NR) { const b = ronds.image(j - NC); if (b) place(b, ...COIN_RONDS); } return; }
    if (j > 72) ronds.image(1);
    place(vide); if (u > 0) { c.globalAlpha = u; place(plein); c.globalAlpha = 1; }
    if (j > 0) { const b = coule.image(j); if (b) place(b, ...COIN); }
  }

  /* Le bandeau part du filet, s'étale vers les côtés, dépasse un peu, puis se pose à sa place dans la page. */
  function bord(x, u) {
    if (u <= 0) return -20; const calme = 1 - doux(part(u, .9, 1.5)), e = x - g.fx, cote = Math.abs(e) / g.fx;
    const base = g.bas * (1 - Math.exp(-4.4 * u) * (Math.cos(6.5 * u) + .55 * Math.sin(6.5 * u)));
    const q = u / .34, bosse = g.bosse * q * Math.exp(1 - q) * Math.exp(-((e / (26 + 110 * borne(u / .7))) ** 2));
    const onde = 8 * borne(u / .3) * Math.exp(-1.6 * u) * (Math.sin(x / 46 - u * 9) + .5 * Math.sin(x / 23 + u * 7));
    return base + calme * (bosse + onde - 75 * Math.exp(-4.5 * u) * cote);
  }
  const nappe = u => { c.beginPath(); c.moveTo(-40, -30); c.lineTo(-40, bord(0, u)); for (let x = 0; x <= g.w; x += 3) c.lineTo(x, bord(x, u)); c.lineTo(g.w, bord(g.w, u)); c.lineTo(g.w + 40, bord(g.w, u)); c.lineTo(g.w + 40, -30); c.closePath(); };
  function bandeau(t) {
    const u = t - DB, W = g.w; if (u <= 0) return;
    const ombre = .16 * borne((u - .1) / .2) * (1 - part(t, C0, C0 + .4)); if (ombre) { nappe(u); c.strokeStyle = `rgba(40,12,12,${ombre / 14})`; for (let k = 1; k <= 14; k++) { c.lineWidth = 4 * k; c.stroke(); } }
    if (u < 1.5) { nappe(u + .013); c.fillStyle = `rgba(140,26,46,${.85 * (1 - part(u, .8, 1.4))})`; c.fill(); }
    const f = c.createLinearGradient(0, g.bas - 213, 0, g.bas - 1); f.addColorStop(0, '#4a0e1a'); f.addColorStop(1, '#5a1120'); nappe(u); c.fillStyle = f; c.fill();
    const a = .5 * (1 - part(u, .5, 1.5)); if (a > 0) { c.save(); c.clip(); c.translate(g.fx, bord(g.fx, u) - 26); c.scale(1, 34 / 150); const l = c.createRadialGradient(0, 0, 0, 0, 0, 150); l.addColorStop(0, `rgba(190,50,70,${a})`); l.addColorStop(.55, `rgba(190,50,70,${a * .45})`); l.addColorStop(1, 'rgba(190,50,70,0)'); c.fillStyle = l; c.fillRect(-150, -150, 300, 300); c.restore(); }
    // Filet doré : il se trace du centre vers les bords, puis un éclat le parcourt.
    const l = (W / 2 + 13) * doux(part(u, .35, 1.15)), k = part(u, 1.05, 1.75); if (l <= 0) return;
    const e = c.createLinearGradient(0, 0, W, 0); e.addColorStop(0, '#c9a25a'); if (k > 0 && k < 1) { e.addColorStop(Math.max(.001, k - .14), '#c9a25a'); e.addColorStop(k, '#fff3d0'); e.addColorStop(Math.min(.999, k + .14), '#c9a25a'); } e.addColorStop(1, '#c9a25a');
    c.strokeStyle = e; c.lineWidth = 2; c.beginPath(); for (let x = Math.max(0, g.fx - l); x <= Math.min(W, g.fx + l); x += 3) c.lineTo(x, bord(x, u)); if (g.fx + l >= W) c.lineTo(W, bord(W, u)); c.stroke();
  }

  // La dernière goutte sort de sous le bandeau et tombe dans le verre.
  function goutte(t) {
    const k = part(t, IMPACT - .38, IMPACT); if (k <= 0 || k >= 1) return; const y0 = g.bas + 11, y = y0 + (g.y + VIN * g.s - y0) * k * k, e = 1 + 1.1 * k; c.save(); c.translate(g.fx, y); c.scale(g.s, g.s);
    const f = c.createLinearGradient(-4.4, 0, 4.4, 0); f.addColorStop(0, '#74101f'); f.addColorStop(.4, '#45040e'); f.addColorStop(.75, '#640a18'); f.addColorStop(1, '#a04428'); c.fillStyle = f;
    c.beginPath(); c.moveTo(0, -9 * e); c.bezierCurveTo(1.5, -4 * e, 4.4, -1, 4.4, 2.4); c.arc(0, 2.4, 4.4, 0, Math.PI); c.bezierCurveTo(-4.4, -1, -1.5, -4 * e, 0, -9 * e); c.fill();
    c.fillStyle = 'rgba(255,220,210,.6)'; c.beginPath(); c.ellipse(-1.5, 1, .8, 1.8, 0, 0, 7); c.fill(); c.restore();
  }

  // « Ma Cave » : les lettres du vrai titre, à la même place, montent l'une après l'autre ; un reflet doré les traverse.
  function lettres(t) {
    const l0 = DB + .48; if (t < l0 || nom && t > l0 + 1.5) return;
    if (!nom) { const h = page.querySelector('.cave-titre'), txt = h.firstChild, r = document.createRange(), b = h.getBoundingClientRect(); nom = document.createElement('p'); nom.className = 'did'; nom.setAttribute('aria-hidden', 'true'); nom.style.top = g.haut + 'px';
      [...txt.data].forEach((x, i) => { if (!x.trim()) return; r.setStart(txt, i); r.setEnd(txt, i + 1); const s = document.createElement('span'); s.textContent = x; s.x = r.getBoundingClientRect().left - b.left; s.style.left = s.x - 4 + 'px'; nom.append(s); }); el.append(nom); }
    const o = part(t, l0 + .67, l0 + 1.32), milieu = nom.clientWidth / 2, x = milieu + 290 * (o - .5);
    [...nom.children].forEach((s, i) => { const k = part(t, l0 + i * .075, l0 + .62 + i * .075); s.style.opacity = borne(k * 3); s.style.transform = `translateY(${63 * (1 - pose(k))}px)`; s.style.backgroundPosition = `${o > 0 && o < 1 ? x - s.x - 31 : -200}px 0`; });
  }

  /* La vraie page Cave passe devant le verre : le meuble monte, éteint, puis il s'éclaire et sa porte s'ouvre. */
  function cave(t) {
    racine.classList.add('arrivee'); el.classList.add('page'); const l = doux(part(t, 4.78, 5.3)), p = part(t, 5, 5.5), v = { monte: `${(g.h - 98) * (1 - pose(part(t, C0, C0 + .95)))}px`, clarte: .28 + .72 * l, lueur: .34 * Math.sin(Math.PI * l), pied: souple(part(t, 5, 5.45)), glisse: `${10 * (1 - sort(p))}px` };
    for (const k in v) page.style.setProperty('--' + k, v[k]); nav.style.translate = `0 ${(nav.offsetHeight + 4) * (1 - pose(part(t, C0 + .3, C0 + .9)))}px`;
  }
  const range = () => { racine.classList.remove('arrivee'); nav.style.translate = ''; for (const k of ['monte', 'clarte', 'lueur', 'pied', 'glisse']) page.style.removeProperty('--' + k); };

  function image(t, avecCave) {
    const fond = avecCave ? souple(part(t, C0 + .12, C0 + .62)) : 0; cv.style.opacity = 1 - fond;
    if (fond < 1) { c.setTransform(g.d, 0, 0, g.d, 0, 0); verre(t); goutte(t); bandeau(t); }
    el.classList.toggle('nom', t > DB + .2); lettres(t); if (avecCave && t >= C0) cave(t);
  }

  // « suite » vient de la page : cave (elle s'ouvre sur la cave), prepare, prete, porte (la cave peut s'animer).
  async function joue({ cave: avecCave = false, prepare = () => {}, prete = () => true, porte = () => {} } = {}) {
    const moi = ++jeu; range(); nom?.remove(); nom = null; el.className = ''; el.style.display = ''; cv.style.opacity = 0; mesure();
    const fin = net => { if (moi !== jeu) return; const n = ++jeu; clearTimeout(garde); porte(); range(); el.classList.add('fin'); const cache = () => { if (n !== jeu) return; el.style.display = 'none'; coule?.vide(); ronds?.vide(); vide = plein = coule = ronds = null; }; if (net === true) cache(); else setTimeout(cache, 700); };
    const garde = setTimeout(() => { if (!plein) fin(); }, 9000); el.onclick = () => fin();
    try {
      let blobs; [vide, plein, blobs] = await Promise.all([charge('interface/img/ouverture/vide.webp'), charge('interface/img/ouverture/plein.webp'), paquet()]); if (moi !== jeu) return;
      coule = suite(blobs.slice(0, NC)); ronds = suite(blobs.slice(NC));
      if (matchMedia('(prefers-reduced-motion:reduce)').matches) { const t = C0 - .02; await ronds.prete(rang(t) - NC); if (moi !== jeu) return; image(t); return setTimeout(fin, 1200); }
      await coule.prete(1); if (moi !== jeu) return;
      let t = 0, der, retard = 0, pret = false, ouverte = false;
      const pas = h => {
        if (moi !== jeu) return; const dt = Math.min(.1, (h - (der ?? h)) / 1000); der = h;
        // La cave n'arrive que dessinée ; si elle tarde, le verre plein l'attend un peu.
        if (avecCave && t + dt >= C0 && !prete() && retard < 2.5) retard += dt; else t += dt;
        if (avecCave && !pret && t > C0 - .5) { pret = true; prepare(); }
        if (!avecCave && t >= C0) return fin();
        if (!ouverte && t >= PORTE) { ouverte = true; porte(); }
        if (t >= FIN) return fin(true); image(t, avecCave); requestAnimationFrame(pas);
      };
      requestAnimationFrame(pas);
    } catch (e) { console.warn('Ouverture passée', e); fin(); }
  }
  addEventListener('resize', () => { if (el.style.display !== 'none') mesure(); });
  return { joue };
})();
