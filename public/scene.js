/* Lutin · la scène d'accueil : un cadeau par occasion. Plus la date est loin, plus le cadeau est loin dans l'espace.
   On avance en glissant (vers le haut ou la gauche), à la molette, au clavier, avec les flèches ou en touchant un cadeau au loin. */
(function () {
  'use strict';
  const MONDES = [['#FF8FB1', '#4A0616'], ['#9CC4FF', '#0A1559'], ['#FFE08A', '#3F2500'], ['#C9F06B', '#06351F'], ['#D9C2FF', '#2A0E5C'], ['#A4EFE2', '#033B3B']];
  const root = document.documentElement, calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let el = null, S = [], Z = [], p = 0, but = 0, raf = 0, opt = null, mes = {};
  const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function teinte(fond, encre) {
    root.style.setProperty('--fond', fond); root.style.setProperty('--encre', encre);
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = fond;
  }
  function mesure() {
    if (!el) return;
    const r = el.getBoundingClientRect(), large = r.width >= 900 || (r.width > r.height && r.height < 560), bas = el.querySelector('.s-bas').getBoundingClientRect(), haut = el.querySelector('.s-nom.ici .s-liens');
    // le prénom prend toute la largeur disponible, sans jamais dépasser ; un titre très long passe sur deux lignes
    el.querySelectorAll('.s-nom h1').forEach(h => {
      const max = large ? r.width * .56 : r.width - 40, t = large ? Math.min(r.width * .16, r.height * (r.height < 560 ? .21 : .27)) : Math.min(r.width * .24, r.height * .125);
      h.style.whiteSpace = 'nowrap'; h.style.width = ''; h.style.fontSize = t + 'px';
      let f = Math.min(t, t * max / h.scrollWidth);
      if (f < t * .5 && /\s/.test(h.textContent.trim())) { h.style.whiteSpace = 'normal'; h.style.width = max + 'px'; f = t * .56; h.style.fontSize = f + 'px'; if (h.scrollWidth > max + 2) f *= max / h.scrollWidth; }
      h.style.fontSize = f + 'px';
    });
    if (large) mes = { large, W: Math.min(r.height * .86, r.width * .54), x: r.width * .665, y: r.height * .5 };
    else {
      const y0 = haut ? haut.parentNode.offsetTop + haut.offsetTop + haut.offsetHeight - 12 : r.height * .24, y1 = bas.top - r.top, h = y1 - y0;
      const W = Math.min(r.width * 1.03, h * 1.5); mes = { large, W, y0, x: r.width / 2, y: y0 + h * .53 - W * .075 };
    }
    el.querySelectorAll('.s-cad').forEach(c => { c.style.width = c.style.height = mes.W + 'px'; c.style.left = mes.x + 'px'; c.style.top = mes.y + 'px'; });
    dessine();
  }
  function dessine() {
    if (!el) return;
    const n = S.length, a = Math.floor(p), b = Math.min(n - 1, a + 1), f = p - a, z = Z[a] + (Z[b] - Z[a]) * f, W = mes.W;
    teinte(mix(MONDES[S[a].m][0], MONDES[S[b].m][0], f), MONDES[S[f < .5 ? a : b].m][1]);
    const C = mes.large ? [.38, .13, .34, .2] : [.23, -.25, .19, -.2];
    el.querySelectorAll('.s-cad').forEach((c, i) => {
      const r = i - p, d = Z[i] - z; let e, x, y, o;
      if (r > 3.2 || r < -1.05) { c.style.visibility = 'hidden'; return; }
      if (r >= 0) { e = 1 / (1 + Math.pow(d, .8) * 1.75); x = C[(i + 3) % 4] * W * Math.min(1, r) * (1 + Math.max(0, r - 1) * .25); y = -(1 - e) * W * (mes.large ? .48 : .5); if (!mes.large && r > 0) y = Math.max(y, mes.y0 + 8 - mes.y + .29 * W * e); o = r > 2.3 ? Math.max(0, 1 - (r - 2.3) * 1.3) : 1; }
      else { const t = Math.min(1, -r); e = 1 + t * 1.5; x = (mes.large ? .38 : -.33) * W * t; y = .8 * W * t; o = Math.max(0, 1 - t * 1.25); }
      c.style.visibility = o ? 'visible' : 'hidden'; c.style.opacity = o.toFixed(3); c.style.zIndex = 60 - i;
      c.style.filter = r > .5 ? `blur(${Math.min(2.2, (r - .5) * 1.1).toFixed(2)}px)` : 'none';
      c.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${e.toFixed(4)})`;
    });
    el.querySelectorAll('.s-nom').forEach((c, i) => {
      const r = i - p, o = Math.max(0, 1 - Math.abs(r) * 2.2);
      c.style.opacity = o.toFixed(3); c.style.visibility = o ? 'visible' : 'hidden';
      c.style.transform = o === 1 ? 'none' : `translate3d(0,${(-r * 70).toFixed(1)}px,0) scale(${(1 - Math.max(0, r) * .25).toFixed(3)})`;
    });
  }
  function anime() {
    cancelAnimationFrame(raf);
    if (calme()) { p = but; return dessine(); }
    let t0 = 0;
    const pas = t => { const dt = Math.min(.05, t0 ? (t - t0) / 1000 : .016); t0 = t; p += (but - p) * (1 - Math.exp(-dt * 5.2)); if (Math.abs(but - p) < .002) p = but; else raf = requestAnimationFrame(pas); dessine(); };
    raf = requestAnimationFrame(pas);
  }
  function va(k) { k = clamp(k, 0, S.length - 1); if (!el || k === but) return; but = k; opt.change(k); anime(); }

  let x0 = null, y0 = 0, lock = 0, bouge = false;
  function branche(e) {
    e.addEventListener('pointerdown', v => { if (v.button || v.target.closest('.s-minis')) return; x0 = v.clientX; y0 = v.clientY; bouge = false; });
    e.addEventListener('pointermove', v => { if (x0 !== null && Math.hypot(v.clientX - x0, v.clientY - y0) > 12) bouge = true; });
    e.addEventListener('pointerup', v => { if (x0 === null) return; const dx = v.clientX - x0, dy = v.clientY - y0, d = Math.abs(dy) > Math.abs(dx) ? -dy : -dx; x0 = null; if (Math.abs(d) > 36) va(but + (d > 0 ? 1 : -1)); });
    e.addEventListener('pointercancel', () => { x0 = null; });
    e.addEventListener('click', v => { if (bouge) { v.stopPropagation(); v.preventDefault(); bouge = false; } }, true);
    e.addEventListener('wheel', v => { if (v.ctrlKey) return; v.preventDefault(); const t = Date.now(), d = Math.abs(v.deltaY) > Math.abs(v.deltaX) ? v.deltaY : v.deltaX; if (t - lock < 650 || Math.abs(d) < 8) return; lock = t; va(but + (d > 0 ? 1 : -1)); }, { passive: false });
    e.addEventListener('dragstart', v => v.preventDefault());
  }
  document.addEventListener('keydown', v => {
    if (!el || !el.isConnected || document.querySelector('.sheet-wrap') || /INPUT|SELECT|TEXTAREA/.test(v.target.tagName)) return;
    const d = { ArrowUp: 1, ArrowRight: 1, PageUp: 1, ArrowDown: -1, ArrowLeft: -1, PageDown: -1 }[v.key]; if (d) { v.preventDefault(); va(but + d); }
  });
  addEventListener('resize', () => { if (el && el.isConnected) mesure(); });
  if (document.fonts) document.fonts.ready.then(() => el && el.isConnected && mesure());

  /* data : [{ id, j (jours), m (monde), etat }] ; k : occasion affichée */
  function monte(hote, data, k, o) {
    const meme = S.length === data.length && S.every((s, i) => s.id === data[i].id);
    el = hote; S = data; opt = o; Z = [0];
    for (let i = 1; i < S.length; i++) Z[i] = Z[i - 1] + clamp((S[i].j - S[i - 1].j) / 30, .5, 1.5);
    if (!meme) p = k; p = clamp(p, 0, S.length - 1); but = k;
    branche(el); mesure(); if (p !== but) anime();
  }
  // le cadeau change d'état sous les yeux : l'ancienne image s'efface, la nouvelle se pose
  function pose(i, src, doux) {
    const c = el && el.querySelectorAll('.s-cad')[i], im = c && c.querySelector('img:not(.part)'); if (!im || im.getAttribute('src') === src) return;
    if (!doux || calme()) { im.src = src; return; }
    const v = im.cloneNode(); v.className = ''; v.src = src; im.className = 'part'; im.addEventListener('animationend', () => im.remove());
    const met = () => { v.className = 'arrive'; c.appendChild(v); }; v.decode ? v.decode().then(met, met) : met();
  }
  window.LutinScene = { monte, va, pose, mesure, quitte() { el = null; cancelAnimationFrame(raf); }, MONDES, teinte, get k() { return but; } };
})();
