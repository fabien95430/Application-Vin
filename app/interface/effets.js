// Effet « Bouchon » de la fiche : le bouton rebondit, le bouchon ferme la bouteille ajoutée, et il saute au retrait.
window.EFFETS = (() => {
  const MAX = 14, LARGE = 13, FORME = 'M5 1h3v10c0 3 3 3.5 3 8v16.5a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 2 35.5V19c0-4.5 3-5 3-8z';
  const bouteille = `<svg class="flacon" viewBox="0 0 13 38" aria-hidden="true"><path d="${FORME}"/></svg>`;
  const calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches || !Element.prototype.animate;
  const joue = (e, f, o) => e.animate(f, { fill: 'both', easing: 'cubic-bezier(.2,.8,.2,1)', ...o });
  const presentes = rang => [...rang.children].filter(b => !b.dataset.part);

  // Un petit élément posé sur la fiche, le temps de l'effet.
  const grain = (dlg, classe, f, { delay = 0, ...o }) => setTimeout(() => { if (!dlg.open) return; const e = document.createElement('i'); e.className = 'grain ' + classe; dlg.append(e); joue(e, f, o).finished.then(() => e.remove(), () => {}); }, delay);
  // La place d'une bouteille dans la rangée, mesurée depuis le coin de la fiche.
  const place = (dlg, rang, i, total) => { const d = dlg.getBoundingClientRect(), r = rang.getBoundingClientRect(); return { x: r.left + r.width / 2 - d.left - dlg.clientLeft + (i - (total - 1) / 2) * LARGE, y: r.top - d.top - dlg.clientTop }; };
  const saut = (a, dx, dy, haut, tour) => Array.from({ length: 13 }, (_, k) => { const t = k / 12; return { transform: `translate(${a.x + dx * t}px,${a.y + dy * t - haut * 4 * t * (1 - t)}px) rotate(${tour * t}deg)`, opacity: t > .8 ? (1 - t) * 5 : 1 }; });
  const rebond = bouton => joue(bouton.querySelector('svg'), [{ transform: 'none' }, { transform: 'scale(.78)', offset: .22 }, { transform: 'scale(1.14)', offset: .5 }, { transform: 'scale(.96)', offset: .75 }, { transform: 'none' }], { duration: 460, easing: 'ease-out', fill: 'none' });
  const chiffre = (nombre, n, sens, delay) => setTimeout(() => { joue(nombre, [{ transform: 'none', opacity: 1 }, { transform: `translateY(${-sens * 9}px)`, opacity: 0 }], { duration: 110, easing: 'ease-in' }).finished.then(() => { nombre.textContent = nombre.dataset.n; joue(nombre, [{ transform: `translateY(${sens * 9}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260 }); }, () => {}); }, delay);

  // n est le nouveau nombre de bouteilles. Au-delà de quatorze, la rangée reste pleine et seul le bouchon bouge.
  function ajoute(dlg, n) {
    const rang = dlg.querySelector('.rang'), nombre = dlg.querySelector('.compte b'); nombre.dataset.n = n;
    const neuve = presentes(rang).length < MAX; if (neuve) rang.insertAdjacentHTML('beforeend', bouteille);
    if (calme()) { nombre.textContent = n; return; }
    const b = presentes(rang).pop(), i = presentes(rang).length - 1, p = place(dlg, rang, i, i + 1); rebond(dlg.querySelector('[data-a=remettre]'));
    if (neuve) { joue(b, [{ width: 0 }, { width: LARGE + 'px' }], { duration: 220 }); joue(b, [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320 }); }
    grain(dlg, 'bouchon', [{ transform: `translate(${p.x}px,${p.y - 54}px) rotate(-40deg)`, opacity: 0 }, { transform: `translate(${p.x}px,${p.y - 30}px) rotate(-12deg)`, opacity: 1, offset: .4 }, { transform: `translate(${p.x}px,${p.y - 2}px)`, opacity: 1, offset: .8 }, { transform: `translate(${p.x}px,${p.y + 4}px)`, opacity: 0 }], { duration: 520, delay: 200, easing: 'ease-in' });
    joue(b, [{ transform: 'none' }, { transform: 'scale(1.16,.88)', offset: .35 }, { transform: 'scale(.95,1.05)', offset: .7 }, { transform: 'none' }], { duration: 320, delay: 630, easing: 'ease-out', fill: 'none' });
    chiffre(nombre, n, 1, 600);
  }

  // Appelle la suite quand le bouchon a sauté.
  function retire(dlg, n, suite) {
    const rang = dlg.querySelector('.rang'), nombre = dlg.querySelector('.compte b'), b = rang && presentes(rang).pop();
    if (!b || calme()) { suite(); return; }
    const i = presentes(rang).length - 1, p = place(dlg, rang, i, i + 1); nombre.dataset.n = n; rebond(dlg.querySelector('[data-a=boire]'));
    // Un seul retrait à la fois : la note s'ouvre ensuite.
    dlg.querySelectorAll('.compte button').forEach(x => { x.disabled = true; });
    joue(b, [0, -6, 6, -7, 7, 0].map(a => ({ transform: `rotate(${a}deg)` })), { duration: 260, easing: 'linear', fill: 'none' });
    grain(dlg, 'bouchon', saut(p, 42, 34, 62, 620), { duration: 720, delay: 250, easing: 'linear' });
    for (let k = 0; k < 7; k++) grain(dlg, 'perle', saut(p, (k - 3) * 9, 6, 20 + k % 3 * 9, 0), { duration: 460, delay: 250 + k * 8, easing: 'linear' });
    if (n < MAX) { b.dataset.part = 1; joue(b, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.1,.9)', opacity: 1, offset: .3 }, { transform: 'translateY(14px)', opacity: 0 }], { duration: 420, delay: 290, fill: 'forwards' }); joue(b, [{ width: LARGE + 'px' }, { width: 0 }], { duration: 240, delay: 620, fill: 'forwards' }); }
    chiffre(nombre, n, -1, 300); setTimeout(() => { if (dlg.open && nombre.isConnected) suite(); }, 1000);
  }
  return { rangee: q => `<span class="rang" aria-hidden="true">${bouteille.repeat(Math.min(q, MAX))}</span>`, ajoute, retire };
})();
