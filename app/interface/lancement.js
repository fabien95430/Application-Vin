// Ouverture : devant le verre et le coucher de soleil, le bandeau de la page Cave descend et une goutte tombe dans le vin.
// L'image attend alors qu'on touche le vin : de petits ronds s'écartent à sa surface, puis la vraie page Cave apparaît en fondu, porte fermée.
// Les ronds de la goutte sont une suite d'images calculées en 3D (docs/maquette/outils/ouverture) ; le bandeau, la goutte, les lettres et les ronds du toucher sont dessinés ici.
window.LANCEMENT = (() => {
  // Image du verre, en points : sa taille, le haut du verre, la surface du vin, et là où tombe la goutte.
  const IL = 460, IH = 1000, BORD = 387, VIN = 584.5, FILET = 229.7, COIN_RONDS = [110, 458], NR = 51, MILIEU = 229.7, RX = 106.5, RY = 17;
  // Instants, en secondes : début du bandeau, goutte dans le vin, attente du toucher ; puis, après le toucher, début du fondu et fin de tout.
  const DB = .3, IMPACT = 1.357, C0 = 2.5, FONDU = .7, FIN = 1.5;
  const el = document.getElementById('lance'), cv = el.querySelector('canvas'), ouvrir = el.querySelector('button'), mot = el.querySelector('label'), c = cv.getContext('2d');
  const page = document.getElementById('cave'); const voile = document.createElement('canvas'); let jeu = 0, plein, ronds, g, nom, redessine;
  const borne = x => Math.max(0, Math.min(1, x)), part = (t, a, b) => borne((t - a) / (b - a));
  const pose = x => 1 - (1 - x) ** 4, lisse = x => x * x * (3 - 2 * x), doux = x => x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;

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
    const r = await fetch('interface/img/ouverture/images.bin'); if (!r.ok) throw Error(r.status); const b = await r.arrayBuffer(), d = new DataView(b), n = d.getUint32(0, true), l = []; if (n !== NR) throw Error('images');
    for (let i = 0, o = 4 + 4 * n; i < n; i++) { const t = d.getUint32(4 + 4 * i, true); l.push(new Blob([new Uint8Array(b, o, t)], { type: 'image/webp' })); o += t; } return l;
  }

  /* Mise en place : le bandeau arrive exactement sur celui de la page Cave, et le verre reste toujours dessous. */
  function mesure() {
    const w = el.clientWidth, h = el.clientHeight, titre = page.querySelector('.cave-titre'), d = Math.min(devicePixelRatio || 1, 2);
    const fond = page.querySelector('.cave-fond'), haut = titre.offsetTop, bas = fond.offsetTop - parseFloat(getComputedStyle(fond, '::before').bottom) - 1;
    const s = Math.max(w / IL, h / IH, (h - bas - 104) / (IH - BORD)), y0 = h - IH * s, dy = Math.max(0, Math.min(40 * s, IH * s - h, bas + 40 - y0 - BORD * s));
    g = { w, h, d, s, bas, haut, x: (w - IL * s) / 2, y: y0 + dy }; g.fx = g.x + FILET * s; g.bosse = Math.max(10, Math.min(68, g.y + BORD * s - 17 - 1.12 * bas));
    g.sorti = 0; while (g.sorti < .4 && Math.min(bord(0, g.sorti), bord(w, g.sorti)) < 4) g.sorti += .01;
    cv.width = Math.round(w * d); cv.height = Math.round(h * d); c.imageSmoothingQuality = 'high';
    mot.style.top = bas - 30 + 'px';
    // La zone à toucher couvre le vin, avec un peu de marge.
    Object.assign(ouvrir.style, { left: g.x + (MILIEU - 117) * s + 'px', top: g.y + (VIN - 49) * s + 'px', width: 234 * s + 'px', height: 188 * s + 'px' });
    el.style.backgroundSize = `100% 110px, auto ${IH * s}px`; el.style.backgroundPosition = `0 0, ${g.x}px ${g.y}px`;
  }
  const place = (i, x = 0, y = 0) => c.drawImage(i, g.x + x * g.s, g.y + y * g.s, i.width / 2 * g.s, i.height / 2 * g.s);

  /* iOS n'affiche qu'une couleur unie derrière l'heure. Au départ c'est celle du ciel, où se fond le haut de l'image : elle semble monter jusqu'en haut de l'écran.
     Le bordeaux y vient en même temps et avec la même force que le bandeau, quand son bord est sorti sur toute la largeur : on ne voit qu'un seul bloc qui descend. */
  const force = u => lisse(part(u, g.sorti, g.sorti + .16));
  function ciel(t) {
    const k = force(t - DB), z = [209, 207, 204].map((v, i) => Math.round(v + ([74, 14, 26][i] - v) * k)).join(); document.documentElement.style.setProperty('--zone', `rgb(${z})`);
    const f = c.createLinearGradient(0, 0, 0, 110); f.addColorStop(0, '#d1cfcc'); f.addColorStop(1, 'rgba(209,207,204,0)'); c.fillStyle = f; c.fillRect(0, 0, g.w, 110);
  }

  /* Le verre, immobile, puis les ronds de la goutte : 48 images par seconde. */
  function verre(t) {
    const j = 1 + Math.floor((t - IMPACT) * 48); place(plein); ciel(t);
    if (j > 0 && j <= NR) { const b = ronds.image(j); if (b) place(b, ...COIN_RONDS); }
  }

  /* Le bandeau descend du haut, le milieu d'abord, dépasse un peu, puis se pose à sa place dans la page. */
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
    const ombre = .16 * borne((u - .1) / .2); if (ombre) { nappe(u); c.strokeStyle = `rgba(40,12,12,${ombre / 14})`; for (let k = 1; k <= 14; k++) { c.lineWidth = 4 * k; c.stroke(); } }
    if (u < 1.5) { nappe(u + .013); c.fillStyle = `rgba(140,26,46,${.85 * (1 - part(u, .8, 1.4))})`; c.fill(); }
    const f = c.createLinearGradient(0, g.bas - 213, 0, g.bas - 1); f.addColorStop(0, '#4a0e1a'); f.addColorStop(1, '#5a1120'); nappe(u); c.fillStyle = f; c.fill();
    const a = .5 * (1 - part(u, .5, 1.5)); if (a > 0) { c.save(); c.clip(); c.translate(g.fx, bord(g.fx, u) - 26); c.scale(1, 34 / 150); const l = c.createRadialGradient(0, 0, 0, 0, 0, 150); l.addColorStop(0, `rgba(190,50,70,${a})`); l.addColorStop(.55, `rgba(190,50,70,${a * .45})`); l.addColorStop(1, 'rgba(190,50,70,0)'); c.fillStyle = l; c.fillRect(-150, -150, 300, 300); c.restore(); }
    // Filet doré : il se trace du centre vers les bords, puis un éclat le parcourt.
    const l = (W / 2 + 13) * doux(part(u, .35, 1.15)), k = part(u, 1.05, 1.75); if (l <= 0) return;
    const e = c.createLinearGradient(0, 0, W, 0); e.addColorStop(0, '#c9a25a'); if (k > 0 && k < 1) { e.addColorStop(Math.max(.001, k - .14), '#c9a25a'); e.addColorStop(k, '#fff3d0'); e.addColorStop(Math.min(.999, k + .14), '#c9a25a'); } e.addColorStop(1, '#c9a25a');
    c.strokeStyle = e; c.lineWidth = 2; c.beginPath(); for (let x = Math.max(0, g.fx - l); x <= Math.min(W, g.fx + l); x += 3) c.lineTo(x, bord(x, u)); if (g.fx + l >= W) c.lineTo(W, bord(W, u)); c.stroke();
  }

  // La goutte sort de sous le bandeau et tombe dans le verre.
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

  /* Le toucher : des ronds doux partent du milieu du vin et s'éteignent au bord du verre. Seule sa surface est redessinée, à partir de l'image posée. */
  function surface() {
    const k = g.d * g.s, x = Math.round((g.x + (MILIEU - RX) * g.s) * g.d), y = Math.round((g.y + (VIN - RY) * g.s) * g.d), l = Math.ceil(2 * RX * k), h = Math.ceil(2 * RY * k), m = Math.ceil(4 * k);
    return { x, y, l, h, m, k, de: c.getImageData(x, y - m, l, h + 2 * m).data, vers: c.getImageData(x, y, l, h) };
  }
  function frisson({ x, y, l, h, m, k, de, vers }, t) {
    const calme = Math.exp(-1.15 * t) * lisse(part(t, 0, .25)), o = vers.data;
    for (let j = 0, p = 0; j < h; j++) for (let i = 0; i < l; i++, p += 4) {
      const e = Math.hypot((i + .5) / (RX * k) - 1, (j + .5) / (RY * k) - 1); if (e >= 1) continue;
      const w = Math.sin(17 * e - 10 * t) * calme * (1 - lisse(part(e, .9 * t - .12, .9 * t + .12))) * (1 - lisse(part(e, .86, 1)));
      const v = j + m + 2.7 * k * w, a = Math.floor(v), f = v - a, q = 4 * (a * l + i), s = q + 4 * l;
      o[p] = de[q] + (de[s] - de[q]) * f + 53 * w; o[p + 1] = de[q + 1] + (de[s + 1] - de[q + 1]) * f + 23 * w; o[p + 2] = de[q + 2] + (de[s + 2] - de[q + 2]) * f + 21 * w;
    }
    c.putImageData(vers, x, y);
  }

  function image(t) {
    cv.style.opacity = 1; c.setTransform(g.d, 0, 0, g.d, 0, 0); verre(t); goutte(t);
    // Le bloc apparaît d'un seul tenant : l'image sans lui, posée par-dessus, s'efface.
    const k = force(t - DB); if (k > 0 && k < 1) { voile.width = cv.width; voile.height = cv.height; voile.getContext('2d').drawImage(cv, 0, 0); }
    if (k > 0) bandeau(t); if (k > 0 && k < 1) { c.globalAlpha = 1 - k; c.drawImage(voile, 0, 0, cv.width / g.d, cv.height / g.d); c.globalAlpha = 1; }
    lettres(t);
  }

  // « suite » vient de la page : cave (elle s'ouvre sur la cave), prepare, prete, finie (la page prend la main).
  async function joue({ cave: avecCave = false, prepare = () => {}, prete = () => true, finie = () => {} } = {}) {
    const moi = ++jeu; let sortie = 0; nom?.remove(); nom = null; redessine = null; el.className = ''; el.style.display = ''; cv.style.opacity = 0; mesure();
    const fin = () => { if (moi !== jeu) return; const n = sortie = ++jeu; clearTimeout(garde); finie(); el.classList.add('fin'); setTimeout(() => { if (n !== jeu) return; el.style.display = 'none'; ronds?.vide(); plein = ronds = redessine = null; }, (FIN - FONDU) * 1000 + 50); };
    const garde = setTimeout(() => { if (!plein) fin(); }, 9000);
    // Un vrai bouton posé sur le vin : il sert au doigt, au clavier et à VoiceOver. Touché avant la fin de la goutte, il supprime seulement l'attente.
    let t = 0, voulu = false, reprend = null;
    ouvrir.onclick = () => { if (voulu) return; voulu = true; el.classList.remove('attend'); reprend?.(); };
    const attend = suite => { reprend = suite; el.classList.add('attend'); ouvrir.focus({ preventScroll: true }); };
    try {
      let blobs; [plein, blobs] = await Promise.all([charge('interface/img/ouverture/plein.webp'), paquet()]); if (moi !== jeu) return;
      ronds = suite(blobs);
      if (matchMedia('(prefers-reduced-motion:reduce)').matches) { redessine = () => image(C0); redessine(); return voulu ? fin() : attend(fin); }
      await ronds.prete(1); if (moi !== jeu) return;
      let der, pret = false;
      // Les ronds, puis le fondu ; la page n'apparaît que la cave dessinée, et si elle tarde, le verre l'attend un peu.
      const touche = () => {
        let h0, vin; redessine = () => { image(C0); vin = surface(); }; redessine();
        const pas = h => {
          if (jeu !== (sortie || moi)) return; h0 ??= h; const t = (h - h0) / 1000; frisson(vin, t);
          if (!sortie && t >= FONDU && (!avecCave || prete() || t > FONDU + 2.5)) fin();
          if (redessine) requestAnimationFrame(pas);
        };
        requestAnimationFrame(pas);
      };
      const pas = h => {
        if (moi !== jeu) return; const dt = Math.min(.1, (h - (der ?? h)) / 1000); der = h;
        t = Math.min(C0, t + dt); if (avecCave && !pret && t > C0 - .5) { pret = true; prepare(); }
        if (t < C0) { image(t); return requestAnimationFrame(pas); }
        // Tout est posé : plus rien ne bouge jusqu'au toucher.
        if (voulu) return touche();
        redessine = () => image(C0); redessine(); attend(touche);
      };
      requestAnimationFrame(pas);
    } catch (e) { console.warn('Ouverture passée', e); fin(); }
  }
  addEventListener('resize', () => { if (el.style.display !== 'none') { mesure(); redessine?.(); } });
  return { joue };
})();
