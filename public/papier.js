/* Le papier qui se déroule. Les données et les boutons viennent d'app.js ; ici, seulement le geste. */
window.Papier = (() => {
  const { bor, lis, esc } = Mouv;
  const P = [['#0C7A5E', '#fff'], ['#FFC2DC', '#4A0B2C'], ['#FF6B42', '#2A0A02'], ['#2B45F2', '#fff'], ['#FFD43B', '#2B2100'], ['#CDB4FF', '#1E0B4A']];
  let sc = null, k0 = 0;
  function pose(el, L) { // L : { nom, quand, corps }
    if (sc) { k0 = sc.k > 0 ? sc.k : 0; sc.fin(); } k0 = Math.min(k0, L.length - 1);
    sc = Mouv.scene(el, { axe: 'y', n: L.length, seuil: 1000, vif: 6, depart: k0, pas: (c) => c.D ? 420 : 340,
      html: () => L.map((x, i) => `<div class="rl"><button type="button" data-mv="${i}" aria-expanded="false"><b>${esc(x.nom)}</b><span>${esc(x.quand)}</span></button><div class="rl-p"><div class="rl-i">${x.corps}</div></div></div>`).join(''),
      init: (c) => { c.r = c.qa('.rl'); c.p = c.qa('.rl-p'); c.b = c.qa('.rl>button'); c.r.forEach((e, i) => { e.style.setProperty('--p', P[i % 6][0]); e.style.color = P[i % 6][1]; }); c.hh = 0; },
      surK: (c, k) => c.b.forEach((b, i) => { b.setAttribute('aria-expanded', i === k); }),
      frame: (c, s) => { const n = L.length, C = Math.max(44, Math.min(c.D ? 66 : 60, c.H * (n > 4 ? .092 : .11))), O = c.H - n * C; if (c.hh !== c.H) { c.hh = c.H; c.st.style.setProperty('--c', C + 'px'); c.st.style.setProperty('--o', O + 'px'); }
        let y = 0; for (let i = 0; i < n; i++) { const q = lis(bor(1 - Math.abs(s - i))), h = O * q; c.r[i].style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; c.r[i].style.zIndex = n - i; c.p[i].style.height = h.toFixed(1) + 'px'; c.p[i].style.visibility = h > 1 ? 'visible' : 'hidden'; c.r[i].style.setProperty('--r', (h * .8).toFixed(1) + 'px'); y += C + h; } } });
  }
  return { pose };
})();
