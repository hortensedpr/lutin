/* Lutin · animations (Web Animations API, sans dépendance, hors ligne).
   Arrivée en cascade des cartes, étiquette du héros qui se balance sur son œillet, compteurs qui défilent,
   barres de budget qui se remplissent, apparition au défilement, feuilles en cascade, boutons aimantés à la souris.
   Tout est coupé si l'appareil demande moins d'animations. */
(function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: fine)');
  const EASE = 'cubic-bezier(.16,1,.3,1)';
  const SPRING = 'cubic-bezier(.2,1.35,.4,1)';
  const off = () => reduce.matches;

  function rise(el, delay, dist = 14) {
    el.animate([{ opacity: 0, transform: `translateY(${dist}px)` }, { opacity: 1, transform: 'none' }],
      { duration: 620, delay, easing: EASE, fill: 'backwards' });
  }
  function countUp(el, delay) {
    const end = parseInt(el.textContent, 10);
    if (!isFinite(end) || end <= 0 || end > 999) return;
    const t0 = performance.now() + delay, dur = Math.min(1100, 500 + end * 20);
    el.textContent = '0';
    const step = now => {
      const p = Math.min(1, Math.max(0, (now - t0) / dur));
      el.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 4))));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function fillBars(root, delay) {
    root.querySelectorAll('.bar i').forEach((i, k) => {
      const w = i.style.width; if (!w || w === '0%') return;
      i.animate([{ width: '0%' }, { width: w }], { duration: 900, delay: delay + k * 120, easing: EASE, fill: 'backwards' });
    });
  }

  let io = null;
  function revealLater(els) {
    if (!('IntersectionObserver' in window)) return;
    io = io || new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) { io.unobserve(e.target); e.target.style.opacity = ''; rise(e.target, 0, 18); }
    }, { rootMargin: '0px 0px -6% 0px' });
    els.forEach(el => { el.style.opacity = '0'; io.observe(el); });
  }

  let enteredAt = -1e9;
  function view(v, changed) {
    if (off()) return;
    // l'appli peut redessiner l'écran juste après l'arrivée : on rejoue alors l'entrée au lieu de la couper
    if (changed) enteredAt = performance.now();
    else if (performance.now() - enteredAt > 400) return;
    if (io) io.disconnect(), io = null;
    const vh = innerHeight;
    const targets = [];
    for (const child of v.children) {
      const leaves = child.matches('.grid3') ? [...child.children] : [...child.querySelectorAll('.list > .item, .stack > .card, .stack > .rec')];
      if (leaves.length) { if (!child.matches('.grid3')) targets.push([child, 'head']); leaves.forEach(l => targets.push([l, 'leaf'])); }
      else targets.push([child, 'block']);
    }
    const later = [];
    let i = 0;
    for (const [el, kind] of targets) {
      const top = el.getBoundingClientRect().top;
      if (kind === 'leaf' && top > vh) { later.push(el); continue; }
      const d = Math.min(i * 55, 520); i++;
      if (kind === 'head') el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: d, easing: EASE, fill: 'backwards' });
      else if (el.matches('.hero')) hero(el, d);
      else rise(el, d);
    }
    revealLater(later);
    v.querySelectorAll('.stat b').forEach((b, k) => countUp(b, 260 + k * 90));
    fillBars(v, 380);
  }

  function hero(el, d) {
    // l'étiquette pend à son œillet : elle arrive inclinée et se balance jusqu'au repos
    el.style.transformOrigin = '30px 50%';
    el.animate([
      { opacity: 0, transform: 'rotate(-7deg) translateY(-10px)' },
      { opacity: 1, transform: 'rotate(2.2deg)', offset: .55 },
      { transform: 'rotate(-.9deg)', offset: .8 },
      { transform: 'none' }
    ], { duration: 1300, delay: d, easing: 'cubic-bezier(.33,1,.68,1)', fill: 'backwards' });
    const n = el.querySelector('.hero-count b'); if (n) countUp(n, d + 250);
  }

  function swap(render) {
    if (off() || !document.startViewTransition) return render();
    document.startViewTransition(render);
  }

  function sheet(sh) {
    if (off()) return;
    const kids = [...sh.querySelectorAll(':scope > :not(.sheet-x), :scope > .form > *, :scope > .person-sheet > *')]
      .filter(el => !el.matches('.form, .person-sheet')).slice(0, 14);
    kids.forEach((el, k) => el.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
      { duration: 520, delay: 120 + k * 35, easing: EASE, fill: 'backwards' }));
  }

  // boutons aimantés (souris seulement) : le bouton suit légèrement le curseur puis revient en ressort
  const MAG = '.fab, .btn.primary, .btn.light, .round-btn';
  document.addEventListener('pointermove', e => {
    if (off() || !fine.matches) return;
    const b = e.target.closest && e.target.closest(MAG); if (!b) return;
    const r = b.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) * .22, y = (e.clientY - r.top - r.height / 2) * .3;
    b.style.transition = 'transform .15s ' + EASE;
    b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }, { passive: true });
  document.addEventListener('pointerout', e => {
    const b = e.target.closest && e.target.closest(MAG); if (!b || b.contains(e.relatedTarget)) return;
    b.style.transition = 'transform .6s ' + SPRING; b.style.transform = '';
  });

  // le ruban : un ruban rose qui se déroule sur toute la page d'accueil au fil du défilement
  function ribbon(v) {
    var old = v.querySelector('.ribbon'); if (old) old.remove();
    if (!v.querySelector('.hero')) return;
    var w = v.clientWidth, h = Math.max(v.scrollHeight, innerHeight);
    var pts = [], y = 40, x = w * .85, k = 0;
    var d = 'M ' + (w + 40) + ' 20 C ' + (w * .9) + ' 10, ' + x + ' 60, ' + x + ' ' + y;
    while (y < h - 80) { var ny = y + 260, nx = k++ % 2 ? w * .88 : w * .1; d += ' S ' + (k % 2 ? w * .2 : w * .8) + ' ' + (y + 160) + ', ' + nx + ' ' + ny; y = ny; }
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'ribbon'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d);
    svg.appendChild(p); v.insertBefore(svg, v.firstChild);
    var len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
    var upd = function () { if (!p.isConnected) return removeEventListener('scroll', upd); var r = v.getBoundingClientRect(), prog = Math.min(1, Math.max(0, (innerHeight * .9 - r.top) / (h))); p.style.strokeDashoffset = (len * (1 - Math.min(1, prog * 1.15))).toFixed(1); };
    addEventListener('scroll', upd, { passive: true }); upd();
  }
  var _view = view;
  view = function (v, changed) { _view(v, changed); if (!off()) setTimeout(function () { ribbon(v); }, 60); };
  window.LutinMotion = { view, swap, sheet };
})();
