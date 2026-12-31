/* Mouv : le petit moteur des accueils en mouvement.
   Une scène = un geste relié au défilement (axe « y » : la page ; axe « x » : on fait glisser).
   Le calcul s'arrête hors de l'écran ; « réduire les animations » donne une version sans inertie. */
window.Mouv = (() => {
  const bor = (x) => Math.max(0, Math.min(1, x)), lis = (a) => a * a * (3 - 2 * a), mel = (a, b, k) => a + (b - a) * k;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  function scene(host, o) {
    const y = o.axe === 'y', x = o.axe === 'x', c = { host, n: o.n, k: -1, s: o.depart || 0, v: 0, o };
    let raf = 0, vu = true, t0 = 0, mort = false, repos = 0, dx, doigt = false, largeur = 0, ro = null;
    c.q = (s) => host.querySelector(s); c.qa = (s) => [...host.querySelectorAll(s)];
    c.calme = mq.matches;
    function batir() {
      c.D = innerWidth >= (o.seuil || 900);
      host.classList.add('mv', 'mv-' + (o.axe || 'z')); host.classList.toggle('mv-d', c.D);
      host.innerHTML = `<div class="mv-st">${o.html(c)}${x ? `<div class="mv-sc" tabindex="0" role="group" aria-label="${esc(o.nom || '')}"><i></i></div>` : ''}</div>`;
      if (ro) { ro.disconnect(); }
      c.st = host.firstElementChild; ro = new ResizeObserver(() => { if (!mort && (c.st.clientWidth !== c.W || (c.D && c.st.clientHeight !== c.H))) mesurer(); }); ro.observe(c.st); c.sc = x ? c.st.lastElementChild : null;
      if (c.sc) brancherX();
      mesurer(); c.k = -1; o.init && o.init(c);
    }
    function mesurer() {
      const etait = c.W || 0;
      c.W = c.st.clientWidth; c.H = c.st.clientHeight; c.pas = o.pas ? o.pas(c) : 1; largeur = innerWidth;
      if (y) host.style.height = c.H + c.pas * (c.n - 1) + 'px';
      if (x) { c.sc.firstElementChild.style.width = c.W + c.pas * (c.n - 1) + 'px'; const k = Math.max(0, c.k); if (!etait || Math.abs(c.sc.scrollLeft - k * c.pas) > c.pas) c.sc.scrollLeft = (etait ? k : Math.max(k, o.depart || 0)) * c.pas; }
    }
    c.haut = () => parseFloat(getComputedStyle(c.st).top) || 0;
    const brut = () => y ? (c.haut() - host.getBoundingClientRect().top) / c.pas : x ? c.sc.scrollLeft / c.pas : 0;
    c.va = (i, sec) => { i = Math.max(0, Math.min(c.n - 1, i)); const b = c.calme || sec ? 'auto' : 'smooth';
      if (x) c.sc.scrollTo({ left: i * c.pas, behavior: b });
      if (y) scrollTo({ top: scrollY + host.getBoundingClientRect().top - c.haut() + i * c.pas, behavior: b }); };
    c.passer = () => scrollTo({ top: scrollY + host.getBoundingClientRect().bottom - c.haut(), behavior: c.calme ? 'auto' : 'smooth' });
    function brancherX() {
      const sc = c.sc;
      sc.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) { dx = e.clientX; c.tire = 0; sc.setPointerCapture(e.pointerId); } });
      sc.addEventListener('pointermove', (e) => { if (dx !== undefined) { const d = e.clientX - dx; c.tire += Math.abs(d); sc.scrollLeft -= d; dx = e.clientX; } });
      const fin = () => { if (dx !== undefined) { dx = undefined; if (c.tire > 4) c.va(Math.round(sc.scrollLeft / c.pas)); } };
      sc.addEventListener('pointerup', fin); sc.addEventListener('pointercancel', fin);
      sc.addEventListener('scroll', () => { clearTimeout(repos); repos = setTimeout(poser, 170); }, { passive: true });
      sc.addEventListener('click', (e) => { if ((c.tire || 0) < 6 && o.clic) o.clic(c, e); });
      sc.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); c.va(c.k + d); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); c.va(e.key === 'Home' ? 0 : c.n - 1); } else if (e.key === 'Enter' && o.clic) o.clic(c, e); });
    }
    // À l'arrêt, on se pose sur l'élément le plus proche, jamais entre deux.
    function poser() { if (mort || doigt || dx !== undefined || c.calme) return; const b = brut(), p = Math.round(b);
      if (b <= 0 || b >= c.n - 1 || Math.abs(b - p) < .015) return; if (y && o.libre) return; c.va(p); }
    const surDefil = () => { if (!y) return; clearTimeout(repos); repos = setTimeout(poser, 260); };
    const pose = () => { doigt = true; }, leve = () => { doigt = false; clearTimeout(repos); repos = setTimeout(poser, 420); };
    const surTaille = () => { if (mort) return; if ((innerWidth >= (o.seuil || 900)) !== c.D) batir(); else if (innerWidth !== largeur || c.D) mesurer(); };
    const clic = (e) => { const b = e.target.closest('[data-mv]'); if (!b || !host.contains(b)) return; const a = b.dataset.mv;
      if (a === 'suiv') c.va(c.k + 1); else if (a === 'prec') c.va(c.k - 1); else if (a === 'boucle') c.va((c.k + 1) % c.n); else if (a === 'passer') c.passer(); else if (/^\d+$/.test(a)) c.va(+a); };
    function image(t) {
      raf = 0; if (mort) return; if (!host.isConnected) return c.fin();
      if (!vu || document.hidden) { t0 = 0; return; }
      raf = requestAnimationFrame(image);
      const dt = t0 ? Math.max(.001, Math.min(.1, (t - t0) / 1000)) : .016; t0 = t;
      const cib = Math.max(0, Math.min(c.n - 1, brut())), av = c.s;
      c.s += (cib - c.s) * (c.calme ? 1 : 1 - Math.exp(-dt * (o.vif || 7))); if (Math.abs(cib - c.s) < .0004) c.s = cib;
      c.v += (Math.max(-1, Math.min(1, (c.s - av) / dt / 3)) * (c.calme ? 0 : 1) - c.v) * (1 - Math.exp(-dt * 6));
      const k = Math.max(0, Math.min(c.n - 1, Math.round(c.s)));
      if (k !== c.k) { c.k = k; o.surK && o.surK(c, k); }
      o.frame && o.frame(c, c.s, c.v, dt, t);
    }
    const marche = () => { if (!raf && !mort) raf = requestAnimationFrame(image); };
    const io = new IntersectionObserver((e) => { vu = e[e.length - 1].isIntersecting; if (vu) marche(); }, { rootMargin: '80px' });
    const surMq = () => { c.calme = mq.matches; };
    c.fin = () => { mort = true; cancelAnimationFrame(raf); clearTimeout(repos); io.disconnect(); ro && ro.disconnect(); removeEventListener('scroll', surDefil); removeEventListener('resize', surTaille); removeEventListener('touchstart', pose); removeEventListener('touchend', leve); removeEventListener('touchcancel', leve); document.removeEventListener('visibilitychange', marche); host.removeEventListener('click', clic); mq.removeEventListener('change', surMq); };
    c.refaire = (n) => { c.n = o.n = n ?? c.n; batir(); marche(); };
    c.mesurer = mesurer;
    batir(); io.observe(host); marche();
    addEventListener('scroll', surDefil, { passive: true }); addEventListener('resize', surTaille); addEventListener('touchstart', pose, { passive: true }); addEventListener('touchend', leve, { passive: true }); addEventListener('touchcancel', leve, { passive: true });
    document.addEventListener('visibilitychange', marche); host.addEventListener('click', clic); mq.addEventListener('change', surMq);
    return c;
  }
  return { scene, bor, lis, mel, esc };
})();
