// Verre qui se remplit : 101 images calculées en 3D, réparties en planches de 6, dessinées dans un canvas.
window.LANCEMENT = (() => {
  const N = 101, PAR = 6, FPS = 24, FW = 362, FH = 1220, PW = 603, PH = 1311, X = 121;
  const el = document.getElementById('lance'), cv = el.querySelector('canvas'), cx = cv.getContext('2d');
  const nb = Math.ceil(N / PAR); let jeu = 0, planches = [], fond;
  const charge = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = ko; i.src = src; });
  const dessine = n => {
    const d = Math.min(devicePixelRatio || 1, 3), w = el.clientWidth, h = el.clientHeight;
    if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    const s = Math.max(cv.width / PW, cv.height / PH), ox = (cv.width - PW * s) / 2, oy = (cv.height - PH * s) * .5;
    cx.drawImage(fond, ox, oy, PW * s, PH * s);
    const p = planches[Math.floor(n / PAR)]; if (!p) return false;
    cx.drawImage(p, (n % PAR) * FW, 0, FW, FH, ox + X * s, oy, FW * s, FH * s); return true;
  };
  async function joue() {
    const moi = ++jeu; el.hidden = false; el.style.display = ''; el.className = '';
    const fin = (vite) => { if (moi !== jeu) return; jeu++; el.classList.add('fin'); setTimeout(() => { if (el.classList.contains('fin')) { el.style.display = 'none'; planches = []; } }, vite ? 1000 : 1300); };
    el.onclick = () => fin(true);
    const garde = setTimeout(() => { if (!planches[0]) fin(true); }, 9000);
    try {
      fond = fond || await charge('interface/img/verre-fond.webp');
      const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
      const lots = Array.from({ length: nb }, (_, i) => charge(`interface/img/verre-${String(i).padStart(2, '0')}.webp`).then(p => { planches[i] = p; }));
      lots.forEach(l => l.catch(() => {}));
      await Promise.all(lots.slice(0, calme ? nb : 9)); clearTimeout(garde); if (moi !== jeu) return;
      dessine(calme ? N - 1 : 0); el.classList.add('pret');
      if (calme) { el.classList.add('nom'); return setTimeout(fin, 1200); }
      let n = 0, der = performance.now() + 250;
      const pas = t => {
        if (moi !== jeu) return;
        if (t - der >= 1000 / FPS - 2) { if (dessine(n)) { n++; der = t - Math.min((t - der) % (1000 / FPS), 12); } }
        if (n === 84) el.classList.add('nom');
        if (n < N) requestAnimationFrame(pas); else setTimeout(fin, 900);
      };
      requestAnimationFrame(pas);
    } catch (e) { fin(true); }
  }
  return { joue };
})();
