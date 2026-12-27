'use strict';
/* Lutin — cartes d'anniversaire animées.
   lutinCard() est autonome (aucune dépendance) : elle sert dans l'appli ET dans les fichiers .html téléchargés. */
function lutinCard(root, d) {
  const T = {
    fr: { title: 'Joyeux anniversaire', tap: 'Touche l’écran ✨', blow: 'Touche le gâteau pour souffler les bougies 🕯️', pop: 'Éclate les ballons ! 🎈', from: 'De la part de', age: '{a} ans !', replay: 'Rejouer', made: 'Créé avec Lutin' },
    en: { title: 'Happy birthday', tap: 'Tap the screen ✨', blow: 'Tap the cake to blow out the candles 🕯️', pop: 'Pop the balloons! 🎈', from: 'From', age: 'Turning {a}!', replay: 'Replay', made: 'Made with Lutin' },
    es: { title: 'Feliz cumpleaños', tap: 'Toca la pantalla ✨', blow: 'Toca la tarta para soplar las velas 🕯️', pop: '¡Revienta los globos! 🎈', from: 'De parte de', age: '¡{a} años!', replay: 'Repetir', made: 'Creado con Lutin' },
    de: { title: 'Alles Gute zum Geburtstag', tap: 'Tippe auf den Bildschirm ✨', blow: 'Tippe auf den Kuchen, um die Kerzen auszupusten 🕯️', pop: 'Lass die Ballons platzen! 🎈', from: 'Von', age: '{a} Jahre!', replay: 'Nochmal', made: 'Erstellt mit Lutin' },
    pt: { title: 'Feliz aniversário', tap: 'Toque na tela ✨', blow: 'Toque no bolo para apagar as velas 🕯️', pop: 'Estoure os balões! 🎈', from: 'Com carinho de', age: '{a} anos!', replay: 'Repetir', made: 'Criado com Lutin' }
  };
  const L = T[d.l] || T.en;
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const tpl = ['confetti', 'balloons', 'cake', 'fireworks'].indexOf(d.t) >= 0 ? d.t : 'confetti';
  const title = d.h || L.title;
  const COL = ['#C8423B', '#E2A93B', '#2C7A5F', '#5B5BA8', '#F48FB1', '#4FC3F7', '#FFD54F', '#FF8A65'];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  const letters = Array.from(title).map((ch, i) => ch === ' ' ? ' ' : '<span style="animation-delay:' + (0.2 + i * 0.05).toFixed(2) + 's">' + E(ch) + '</span>').join('');
  const textHTML = '<p class="lc-title" role="heading" aria-level="1" aria-label="' + E(title) + '"><span aria-hidden="true" class="lc-letters">' + letters + '</span></p>' +
    '<p class="lc-name">' + E(d.n) + '</p>' +
    (d.a ? '<p class="lc-age">' + E(L.age.replace('{a}', d.a)) + '</p>' : '') +
    (d.m ? '<p class="lc-msg">' + E(d.m) + '</p>' : '') +
    (d.f ? '<p class="lc-from">' + E(L.from) + ' ' + E(d.f) + '</p>' : '');

  let cake = '';
  const n = Math.max(1, Math.min(9, +d.a || 5));
  const gap = Math.min(22, 110 / n);
  const cx0 = i => 120 + (i - (n - 1) / 2) * gap;
  if (tpl === 'cake') {
    let candles = '';
    for (let i = 0; i < n; i++) {
      const x = cx0(i);
      candles += '<rect x="' + (x - 4) + '" y="46" width="8" height="32" rx="3" fill="' + COL[i % COL.length] + '"/>' +
        '<rect x="' + (x - 4) + '" y="54" width="8" height="4" fill="rgba(255,255,255,.55)"/><rect x="' + (x - 4) + '" y="66" width="8" height="4" fill="rgba(255,255,255,.55)"/>' +
        '<g class="lc-flame"><ellipse cx="' + x + '" cy="36" rx="5" ry="9" fill="#FFB300"/><ellipse cx="' + x + '" cy="38" rx="2.5" ry="5" fill="#FFF59D"/></g>';
    }
    let drips = '', drips2 = '', sprinkles = '';
    for (let i = 0; i < 9; i++) drips += '<circle cx="' + (40 + i * 20) + '" cy="130" r="9" fill="#FCE4EC"/>';
    for (let i = 0; i < 8; i++) drips2 += '<circle cx="' + (62 + i * 16.6) + '" cy="86" r="7" fill="#FFF8E1"/>';
    for (let i = 0; i < 14; i++) sprinkles += '<rect x="' + (45 + (i * 37) % 150) + '" y="' + (145 + (i * 23) % 38) + '" width="7" height="3" rx="1.5" fill="' + COL[i % COL.length] + '" transform="rotate(' + ((i * 47) % 180) + ' ' + (48 + (i * 37) % 150) + ' ' + (146 + (i * 23) % 38) + ')"/>';
    cake = '<svg class="lc-cakesvg" viewBox="0 0 240 210" role="img" aria-label="🎂">' +
      '<ellipse cx="120" cy="197" rx="112" ry="11" fill="rgba(255,255,255,.22)"/>' +
      '<rect x="30" y="122" width="180" height="72" rx="14" fill="#F06292"/><rect x="30" y="122" width="180" height="12" rx="6" fill="#FCE4EC"/>' + drips + sprinkles +
      '<rect x="55" y="78" width="130" height="50" rx="12" fill="#FFCA28"/><rect x="55" y="78" width="130" height="10" rx="5" fill="#FFF8E1"/>' + drips2 +
      candles + '</svg>';
  }

  root.innerHTML = '<div class="lc lc-' + tpl + '"><style>' +
    '.lc{position:absolute;inset:0;overflow:hidden;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;-webkit-user-select:none;user-select:none;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.lc *{box-sizing:border-box}.lc-bg{position:absolute;inset:0}' +
    '.lc-confetti .lc-bg{background:radial-gradient(circle at 25% 15%,rgba(255,236,179,.55),transparent 55%),linear-gradient(160deg,#D94F46,#E2A93B)}' +
    '.lc-balloons{color:#2E2347}.lc-balloons .lc-bg{background:linear-gradient(180deg,#A6D4FA 0%,#F3D9FA 70%,#FFE9D6 100%)}' +
    '.lc-cake .lc-bg{background:radial-gradient(circle at 50% 35%,#6B2F6E,#24122B 72%)}' +
    '.lc-fireworks .lc-bg{background:radial-gradient(ellipse at 50% 120%,#22336B,#070B1C 62%)}' +
    '.lc-fireworks .lc-bg:after{content:"";position:absolute;inset:0;background-image:radial-gradient(1.5px 1.5px at 12% 18%,#fff,transparent),radial-gradient(1px 1px at 32% 8%,#fff,transparent),radial-gradient(1.5px 1.5px at 58% 22%,#fff,transparent),radial-gradient(1px 1px at 78% 12%,#fff,transparent),radial-gradient(1.2px 1.2px at 90% 35%,#fff,transparent),radial-gradient(1px 1px at 22% 42%,#fff,transparent),radial-gradient(1.3px 1.3px at 68% 48%,#fff,transparent),radial-gradient(1px 1px at 45% 60%,#fff,transparent);animation:lc-tw 2.5s ease-in-out infinite alternate}' +
    '@keyframes lc-tw{from{opacity:.4}to{opacity:1}}' +
    '.lc-cv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}' +
    '.lc-sky{position:absolute;inset:0;z-index:1;pointer-events:none}' +
    '.lc-card{position:relative;z-index:2;padding:24px 22px 90px;max-width:580px;pointer-events:none}' +
    '.lc-title{font-family:Fraunces,Georgia,"Times New Roman",serif;font-weight:700;font-size:clamp(30px,8vw,58px);line-height:1.1;margin:0 0 4px;text-shadow:0 2px 14px rgba(0,0,0,.18)}' +
    '.lc-letters span{display:inline-block;opacity:0;transform:translateY(30px) scale(.5) rotate(-10deg);animation:lc-pop .65s cubic-bezier(.2,1.6,.4,1) forwards}' +
    '@keyframes lc-pop{to{opacity:1;transform:none}}' +
    '.lc-name{font-family:Fraunces,Georgia,"Times New Roman",serif;font-size:clamp(42px,13vw,92px);font-weight:800;line-height:1.05;margin:0;padding:0 .05em;background:linear-gradient(90deg,#FFF3C4,#FFB4A2,#FFF3C4);background-size:200% auto;-webkit-background-clip:text;background-clip:text;color:transparent;animation:lc-in .8s .9s both,lc-shine 3s 1.7s linear infinite}' +
    '.lc-balloons .lc-name{background-image:linear-gradient(90deg,#C8423B,#5B5BA8,#C8423B)}' +
    '.lc-fireworks .lc-name{background-image:linear-gradient(90deg,#FFE082,#FFFFFF,#FFE082)}' +
    '.lc-age{display:inline-block;margin:12px 0 0;padding:6px 16px;border-radius:99px;background:rgba(255,255,255,.2);font-weight:700;animation:lc-in .6s 1.3s both}' +
    '.lc-balloons .lc-age{background:rgba(255,255,255,.6)}' +
    '.lc-msg{font-size:clamp(16px,4.4vw,21px);line-height:1.5;margin:18px auto 8px;max-width:460px;white-space:pre-line;animation:lc-in .8s 1.6s both}' +
    '.lc-from{opacity:.85;font-style:italic;margin:0;animation:lc-in .8s 2s both}' +
    '@keyframes lc-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}' +
    '@keyframes lc-shine{to{background-position:200% center}}' +
    '.lc-hint{position:absolute;z-index:4;bottom:62px;left:16px;right:16px;margin:0;font-size:14px;font-weight:600;opacity:.9;animation:lc-in .6s 1s both,lc-pulse 2s 2s ease-in-out infinite;pointer-events:none}' +
    '@keyframes lc-pulse{50%{opacity:.45}}' +
    '.lc-foot{position:absolute;z-index:5;bottom:max(14px,env(safe-area-inset-bottom));left:0;right:0;display:flex;justify-content:center;gap:14px;align-items:center;font-size:12px}.lc-foot span{opacity:.85}' +
    '.lc-replay{font:inherit;font-weight:600;color:inherit;background:rgba(255,255,255,.2);border:0;border-radius:99px;padding:8px 15px;cursor:pointer}.lc-balloons .lc-replay{background:rgba(255,255,255,.85)}' +
    '.lc-cakesvg{width:min(250px,64vw);height:auto;display:block;margin:0 auto 14px;pointer-events:auto;cursor:pointer;animation:lc-in .8s both;filter:drop-shadow(0 18px 30px rgba(0,0,0,.35))}' +
    '.lc-flame{transform-box:fill-box;transform-origin:50% 100%;animation:lc-flick .14s ease-in-out infinite alternate;filter:drop-shadow(0 0 6px #FFB300)}' +
    '@keyframes lc-flick{from{transform:scale(1,1) rotate(-3deg)}to{transform:scale(.88,1.12) rotate(3deg)}}' +
    '.lc-out .lc-flame{animation:none;transform:scale(0);opacity:0;transition:transform .35s,opacity .35s}' +
    '.lc-b{position:absolute;bottom:-150px;pointer-events:auto;cursor:pointer;animation:lc-rise linear infinite}' +
    '.lc-bs{animation:lc-sway 3s ease-in-out infinite alternate}.lc-b svg{width:100%;height:auto;display:block;filter:drop-shadow(0 6px 10px rgba(0,0,0,.12))}' +
    '@keyframes lc-rise{to{transform:translateY(calc(-100vh - 260px))}}' +
    '@keyframes lc-sway{from{transform:rotate(-6deg) translateX(-8px)}to{transform:rotate(6deg) translateX(8px)}}' +
    '@media (prefers-reduced-motion:reduce){.lc *{animation-duration:.01s!important;animation-iteration-count:1!important}.lc-b{display:none}}' +
    '</style><div class="lc-bg"></div><div class="lc-sky"></div><canvas class="lc-cv" aria-hidden="true"></canvas>' +
    '<main class="lc-card">' + cake + '<div class="lc-text">' + (tpl === 'cake' ? '' : textHTML) + '</div></main>' +
    '<p class="lc-hint">' + E(tpl === 'cake' ? L.blow : tpl === 'balloons' ? L.pop : L.tap) + '</p>' +
    '<div class="lc-foot"><button class="lc-replay" type="button">↻ ' + E(L.replay) + '</button><span>' + E(L.made) + ' 🎁</span></div></div>';

  const lc = root.querySelector('.lc'), cv = root.querySelector('.lc-cv'), cx = cv.getContext('2d');
  let W = 0, H = 0;
  const fit = () => { const r = lc.getBoundingClientRect(); W = r.width; H = r.height; const p = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.max(1, W * p); cv.height = Math.max(1, H * p); cx.setTransform(p, 0, 0, p, 0, 0); };
  fit(); window.addEventListener('resize', fit);
  const alive = () => cv.isConnected;
  const P = [];
  const burst = (x, y, k, o) => {
    o = o || {}; const sp = o.spread == null ? Math.PI * 2 : o.spread, dir = o.dir == null ? -Math.PI / 2 : o.dir, v = o.v || 9;
    if (reduce) k = Math.ceil(k / 3);
    for (let i = 0; i < k; i++) { const a = dir + rnd(-sp / 2, sp / 2), s = rnd(v * 0.4, v); P.push({ k: 'c', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, w: rnd(6, 11), h: rnd(4, 8), r: rnd(0, 6.28), vr: rnd(-0.25, 0.25), c: o.c || COL[i % COL.length], l: 1, d: rnd(0.003, 0.007) }); }
  };
  const sparks = (x, y, k, c) => { for (let i = 0; i < k; i++) { const a = rnd(0, 6.28), s = rnd(1, 6.5); P.push({ k: 's', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c: c || pick(COL), l: 1, d: rnd(0.011, 0.02), z: rnd(1.4, 2.8) }); } };
  const rocket = (x, ty) => { ty = Math.max(H * 0.08, Math.min(ty, H * 0.6)); P.push({ k: 'r', x, y: H + 8, vx: rnd(-0.5, 0.5), vy: -Math.sqrt(2 * 0.14 * (H + 8 - ty)), c: pick(['#FFD54F', '#FF8A65', '#4FC3F7', '#F48FB1', '#81C784', '#FFFFFF', '#B39DDB']), l: 1 }); };
  const smoke = (x, y) => { for (let i = 0; i < 6; i++) P.push({ k: 'm', x: x + rnd(-3, 3), y, vx: rnd(-0.3, 0.3), vy: rnd(-1.2, -0.6), z: rnd(3, 6), l: 1 }); };
  const frame = () => {
    if (!alive()) { window.removeEventListener('resize', fit); return; }
    if (tpl === 'fireworks') { cx.globalCompositeOperation = 'destination-out'; cx.fillStyle = 'rgba(0,0,0,.22)'; cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = 'lighter'; }
    else { cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, W, H); }
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      if (p.k === 'c') {
        p.vy += 0.16; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx + Math.sin(p.r) * 0.6; p.y += p.vy; p.r += p.vr; p.l -= p.d;
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.globalAlpha = Math.max(0, Math.min(1, p.l * 2)); cx.fillStyle = p.c;
        cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.max(0.2, Math.abs(Math.cos(p.r * 2)))); cx.restore();
      } else if (p.k === 's') {
        p.vy += 0.05; p.vx *= 0.97; p.vy *= 0.97; p.x += p.vx; p.y += p.vy; p.l -= p.d;
        cx.globalAlpha = Math.max(0, p.l); cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.z, 0, 7); cx.fill();
      } else if (p.k === 'r') {
        p.vy += 0.14; p.x += p.vx; p.y += p.vy;
        cx.globalAlpha = 1; cx.fillStyle = '#FFF8E1'; cx.beginPath(); cx.arc(p.x, p.y, 2.3, 0, 7); cx.fill();
        if (p.vy >= -0.4) { sparks(p.x, p.y, reduce ? 30 : 85, p.c); if (Math.random() < 0.5) sparks(p.x, p.y, 25, '#FFFFFF'); p.l = 0; }
      } else if (p.k === 'm') {
        p.x += p.vx; p.y += p.vy; p.z += 0.22; p.l -= 0.014;
        cx.globalAlpha = Math.max(0, p.l * 0.45); cx.fillStyle = '#E0E0E0'; cx.beginPath(); cx.arc(p.x, p.y, p.z, 0, 7); cx.fill();
      }
      if (p.l <= 0 || p.y > H + 40) P.splice(i, 1);
    }
    cx.globalAlpha = 1;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  const every = (ms, fn, until) => { const t0 = Date.now(); const id = setInterval(() => { if (!alive() || (until && Date.now() - t0 > until)) return clearInterval(id); fn(); }, ms); };
  const pos = e => { const r = lc.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

  let blown = false;
  const blow = () => {
    if (blown) return; blown = true;
    const svg = lc.querySelector('.lc-cakesvg'), r = svg.getBoundingClientRect(), rr = lc.getBoundingClientRect();
    for (let i = 0; i < n; i++) smoke(r.left - rr.left + cx0(i) / 240 * r.width, r.top - rr.top + 34 / 210 * r.height);
    lc.classList.add('lc-out');
    lc.querySelector('.lc-hint').textContent = L.tap;
    setTimeout(() => {
      if (!alive()) return;
      burst(W / 2, r.top - rr.top + r.height * 0.2, 120, { v: 14 });
      burst(0, H, 60, { dir: -Math.PI / 3, spread: 0.8, v: 17 }); burst(W, H, 60, { dir: -2 * Math.PI / 3, spread: 0.8, v: 17 });
      lc.querySelector('.lc-text').innerHTML = textHTML;
    }, 550);
  };

  if (tpl === 'confetti') {
    setTimeout(() => { burst(0, H, 80, { dir: -Math.PI / 3, spread: 0.8, v: 18 }); burst(W, H, 80, { dir: -2 * Math.PI / 3, spread: 0.8, v: 18 }); }, 250);
    every(140, () => burst(rnd(0, W), -10, 2, { dir: Math.PI / 2, spread: 0.8, v: 3 }), 4500);
  } else if (tpl === 'fireworks') {
    setTimeout(() => rocket(W * 0.5, H * 0.25), 300);
    every(650, () => rocket(rnd(W * 0.12, W * 0.88), rnd(H * 0.12, H * 0.45)), 6500);
    setTimeout(() => every(1800, () => rocket(rnd(W * 0.12, W * 0.88), rnd(H * 0.12, H * 0.45))), 6500);
  } else if (tpl === 'balloons') {
    const sky = lc.querySelector('.lc-sky');
    const add = delay => {
      const b = document.createElement('div'), c = pick(COL), w = rnd(54, 82);
      b.className = 'lc-b';
      b.style.cssText = 'left:' + rnd(1, 86).toFixed(1) + '%;width:' + w.toFixed(0) + 'px;animation-duration:' + rnd(9, 15).toFixed(1) + 's;animation-delay:' + delay.toFixed(2) + 's';
      b.innerHTML = '<div class="lc-bs"><svg viewBox="0 0 60 110" aria-hidden="true"><path d="M30 2C14 2 4 16 4 32c0 20 16 36 26 40 10-4 26-20 26-40C56 16 46 2 30 2z" fill="' + c + '"/><path d="M19 15c-5 4-8 10-8 17" stroke="rgba(255,255,255,.6)" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M26 72h8l-4 6z" fill="' + c + '"/><path d="M30 78c-6 10 6 18 0 30" stroke="rgba(0,0,0,.35)" fill="none" stroke-width="1.2"/></svg></div>';
      b.addEventListener('click', e => {
        e.stopPropagation();
        const r = b.getBoundingClientRect(), rr = lc.getBoundingClientRect();
        const x = r.left - rr.left + r.width / 2, y = r.top - rr.top + r.width * 0.55;
        burst(x, y, 26, { v: 7, c }); burst(x, y, 14, { v: 6 }); b.remove();
        setTimeout(() => alive() && add(0), 1400);
      });
      sky.appendChild(b);
    };
    for (let i = 0; i < 14; i++) add(i < 7 ? rnd(0, 2.5) : rnd(2.5, 8));
    setTimeout(() => burst(W / 2, H * 0.35, 50, { v: 9 }), 900);
  } else if (tpl === 'cake') {
    lc.querySelector('.lc-cakesvg').addEventListener('click', e => { e.stopPropagation(); if (blown) { const p = pos(e); burst(p[0], p[1], 40); } else blow(); });
  }
  lc.addEventListener('click', e => {
    if (e.target.closest('.lc-replay')) return;
    const p = pos(e);
    if (tpl === 'fireworks') rocket(p[0], p[1]);
    else if (tpl === 'cake' && !blown) blow();
    else burst(p[0], p[1], tpl === 'balloons' ? 24 : 45);
  });
  lc.querySelector('.lc-replay').addEventListener('click', e => { e.stopPropagation(); lutinCard(root, d); });
}

/* ---------- Intégration dans l'appli Lutin ---------- */
const CARD_TPL = { confetti: 'party-popper', balloons: 'balloon', cake: 'cake', fireworks: 'sparkles' };
const CARD_LANGS = ['fr', 'en', 'es', 'de', 'pt'];
const CI18N = {
  fr: { makeCard: 'Carte animée', cardTitle: 'Carte d’anniversaire animée', tpl_confetti: 'Confettis', tpl_balloons: 'Ballons', tpl_cake: 'Gâteau', tpl_fireworks: 'Feu d’artifice', to: 'Pour', age: 'Âge (facultatif)', heading: 'Titre (facultatif)', defTitle: 'Joyeux anniversaire', message: 'Message', suggest: '✨ Suggérer un message', from: 'De la part de', cardLang: 'Langue de la carte', preview: 'Aperçu', send: 'Envoyer', shareTitle: 'Envoyer la carte', shareIntro: 'La carte s’ouvre en plein écran dans le navigateur, sans rien installer.', shareMsg: '🎉 Une surprise pour toi, {name} !', subject: 'Une carte pour {name} 🎂', html: 'Télécharger en .html', htmlHint: 'Le fichier .html s’ouvre dans n’importe quel navigateur, même sans connexion. Le lien reste plus simple à ouvrir sur un téléphone.', edit: 'Modifier', downloaded: 'Carte téléchargée', soon: '🎂 {name} fête son anniversaire {when} : prépare-lui une carte animée', go: 'Créer', closeCard: 'Fermer',
    sug: ['Joyeux anniversaire {name} ! Que cette nouvelle année t’apporte plein de belles surprises 🎁', 'Bon anniversaire {name} ! Merci d’être toi. Je t’embrasse très fort ❤️', '{name}, une année de plus et toujours aussi génial·e ! Profite bien de ta journée 🥳', 'Plein de bonheur, de rires et de projets fous pour cette nouvelle année, {name} ✨'] },
  en: { makeCard: 'Animated card', cardTitle: 'Animated birthday card', tpl_confetti: 'Confetti', tpl_balloons: 'Balloons', tpl_cake: 'Cake', tpl_fireworks: 'Fireworks', to: 'For', age: 'Age (optional)', heading: 'Title (optional)', defTitle: 'Happy birthday', message: 'Message', suggest: '✨ Suggest a message', from: 'From', cardLang: 'Card language', preview: 'Preview', send: 'Send', shareTitle: 'Send the card', shareIntro: 'The card opens full screen in the browser, nothing to install.', shareMsg: '🎉 A little surprise for you, {name}!', subject: 'A card for {name} 🎂', html: 'Download as .html', htmlHint: 'The .html file opens in any browser, even offline. The link is easier to open on a phone.', edit: 'Edit', downloaded: 'Card downloaded', soon: '🎂 {name}’s birthday is {when}: make them an animated card', go: 'Create', closeCard: 'Close',
    sug: ['Happy birthday {name}! May this year bring you lots of lovely surprises 🎁', 'Happy birthday {name}! Thanks for being you. Big hugs ❤️', '{name}, another year older and still as awesome! Enjoy your day 🥳', 'Wishing you joy, laughter and wild adventures this year, {name} ✨'] },
  es: { makeCard: 'Tarjeta animada', cardTitle: 'Tarjeta de cumpleaños animada', tpl_confetti: 'Confeti', tpl_balloons: 'Globos', tpl_cake: 'Tarta', tpl_fireworks: 'Fuegos artificiales', to: 'Para', age: 'Edad (opcional)', heading: 'Título (opcional)', defTitle: 'Feliz cumpleaños', message: 'Mensaje', suggest: '✨ Sugerir un mensaje', from: 'De parte de', cardLang: 'Idioma de la tarjeta', preview: 'Vista previa', send: 'Enviar', shareTitle: 'Enviar la tarjeta', shareIntro: 'La tarjeta se abre a pantalla completa en el navegador, sin instalar nada.', shareMsg: '🎉 ¡Una sorpresa para ti, {name}!', subject: 'Una tarjeta para {name} 🎂', html: 'Descargar en .html', htmlHint: 'El archivo .html se abre en cualquier navegador, incluso sin conexión. El enlace es más fácil de abrir en un móvil.', edit: 'Editar', downloaded: 'Tarjeta descargada', soon: '🎂 {name} cumple años {when}: prepárale una tarjeta animada', go: 'Crear', closeCard: 'Cerrar',
    sug: ['¡Feliz cumpleaños, {name}! Que este año te traiga muchas sorpresas bonitas 🎁', '¡Feliz cumpleaños, {name}! Gracias por ser como eres. Un abrazo enorme ❤️', '{name}, un año más y sigues siendo genial. ¡Disfruta tu día! 🥳', 'Mucha felicidad, risas y aventuras locas este año, {name} ✨'] },
  de: { makeCard: 'Animierte Karte', cardTitle: 'Animierte Geburtstagskarte', tpl_confetti: 'Konfetti', tpl_balloons: 'Ballons', tpl_cake: 'Torte', tpl_fireworks: 'Feuerwerk', to: 'Für', age: 'Alter (optional)', heading: 'Titel (optional)', defTitle: 'Alles Gute zum Geburtstag', message: 'Nachricht', suggest: '✨ Nachricht vorschlagen', from: 'Von', cardLang: 'Sprache der Karte', preview: 'Vorschau', send: 'Senden', shareTitle: 'Karte senden', shareIntro: 'Die Karte öffnet sich im Vollbild im Browser, ohne Installation.', shareMsg: '🎉 Eine Überraschung für dich, {name}!', subject: 'Eine Karte für {name} 🎂', html: 'Als .html herunterladen', htmlHint: 'Die .html-Datei öffnet sich in jedem Browser, auch offline. Auf dem Handy ist der Link einfacher.', edit: 'Bearbeiten', downloaded: 'Karte heruntergeladen', soon: '🎂 {name} hat {when} Geburtstag: mach eine animierte Karte', go: 'Erstellen', closeCard: 'Schließen',
    sug: ['Alles Gute zum Geburtstag, {name}! Möge dir das neue Jahr viele schöne Überraschungen bringen 🎁', 'Happy Birthday, {name}! Danke, dass es dich gibt. Fühl dich gedrückt ❤️', '{name}, ein Jahr älter und immer noch großartig! Genieß deinen Tag 🥳', 'Viel Glück, Lachen und verrückte Abenteuer im neuen Lebensjahr, {name} ✨'] },
  pt: { makeCard: 'Cartão animado', cardTitle: 'Cartão de aniversário animado', tpl_confetti: 'Confete', tpl_balloons: 'Balões', tpl_cake: 'Bolo', tpl_fireworks: 'Fogos', to: 'Para', age: 'Idade (opcional)', heading: 'Título (opcional)', defTitle: 'Feliz aniversário', message: 'Mensagem', suggest: '✨ Sugerir uma mensagem', from: 'Com carinho de', cardLang: 'Idioma do cartão', preview: 'Prévia', send: 'Enviar', shareTitle: 'Enviar o cartão', shareIntro: 'O cartão abre em tela cheia no navegador, sem instalar nada.', shareMsg: '🎉 Uma surpresa para você, {name}!', subject: 'Um cartão para {name} 🎂', html: 'Baixar em .html', htmlHint: 'O arquivo .html abre em qualquer navegador, mesmo offline. O link é mais fácil de abrir no celular.', edit: 'Editar', downloaded: 'Cartão baixado', soon: '🎂 {name} faz aniversário {when}: prepare um cartão animado', go: 'Criar', closeCard: 'Fechar',
    sug: ['Feliz aniversário, {name}! Que este ano traga muitas surpresas boas 🎁', 'Parabéns, {name}! Obrigado por ser quem você é. Um abraço apertado ❤️', '{name}, mais um ano e cada vez mais incrível! Aproveite o seu dia 🥳', 'Muita alegria, risadas e aventuras neste novo ano, {name} ✨'] }
};
function ct(k, v, lang) {
  const D = CI18N[lang || (typeof curLang === 'function' ? curLang() : 'en')] || CI18N.en;
  let s = D[k] ?? CI18N.en[k] ?? k;
  if (v && typeof s === 'string') for (const a in v) s = s.split('{' + a + '}').join(v[a]);
  return s;
}
function cardClean(x) {
  const cl = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
  const a = parseInt(x && x.a, 10);
  return {
    v: 1,
    t: CARD_TPL[x && x.t] ? x.t : 'confetti',
    n: cl(x && x.n, 40), m: cl(x && x.m, 500), f: cl(x && x.f, 40), h: cl(x && x.h, 60),
    a: a >= 1 && a <= 120 ? a : '',
    l: CARD_LANGS.indexOf(x && x.l) >= 0 ? x.l : 'fr'
  };
}
function cardOverlay(d, closable) {
  const ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;z-index:1000;background:#111';
  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;inset:0';
  ov.appendChild(host);
  document.body.appendChild(ov);
  document.body.classList.add('noscroll');
  document.title = (d.h || ct('defTitle', null, d.l)) + ' ' + d.n + ' 🎉';
  lutinCard(host, d);
  if (closable) {
    const x = document.createElement('button');
    x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', ct('closeCard'));
    x.style.cssText = 'position:absolute;top:max(14px,env(safe-area-inset-top));right:14px;z-index:10;width:42px;height:42px;border-radius:50%;border:0;background:rgba(0,0,0,.35);color:#fff;font-size:16px;cursor:pointer';
    x.addEventListener('click', e => { e.stopPropagation(); ov.remove(); document.title = 'Lutin · Cadeaux & occasions'; if (!document.querySelector('.sheet-wrap')) document.body.classList.remove('noscroll'); });
    ov.appendChild(x);
  }
  return ov;
}

/* Lien reçu : #c=… → la carte s'affiche seule, en plein écran (avant même le démarrage de l'appli). */
(function () {
  const m = location.hash.match(/^#c=([A-Za-z0-9_-]+)/);
  if (!m) return;
  try {
    let s = m[1].replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const b = atob(s), u = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    const d = cardClean(JSON.parse(new TextDecoder().decode(u)));
    if (!d.n) return;
    history.replaceState(null, '', location.pathname);
    cardOverlay(d, false);
  } catch (e) { /* lien invalide : l'appli s'ouvre normalement */ }
})();

function cardSlug(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'carte'; }
function cardHTML(d) {
  const ttl = esc((d.h || ct('defTitle', null, d.l)) + ' ' + d.n);
  return '<!DOCTYPE html>\n<html lang="' + d.l + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>' + ttl + ' 🎉</title>' +
    '<style>html,body{margin:0;height:100%;background:#111;overflow:hidden}</style></head><body><div id="lc" style="position:fixed;inset:0"></div><script>\n' +
    lutinCard.toString() + '\nlutinCard(document.getElementById("lc"),' + JSON.stringify(d).replace(/</g, '\\u003c') + ');\n<\/script></body></html>\n';
}
function cardForm(pid, prev) {
  const p = person(pid); if (!p) return;
  let age = '';
  const b = allOccasions().find(o => o.id === 'bday:' + pid);
  if (p.birthday && b) { const by = +p.birthday.slice(0, 4); if (by > 1900) { const a = b.next.getFullYear() - by; if (a >= 1 && a <= 120) age = a; } }
  const d0 = prev || { t: 'confetti', n: p.name, a: age, h: '', m: '', f: state.me.name || '', l: curLang() };
  let sugI = 0;
  openSheet(`<form class="form" novalidate>
    <h2>${ct('cardTitle')}</h2>
    <div class="type-grid" style="grid-template-columns:repeat(4,1fr)">${Object.entries(CARD_TPL).map(([k, e]) => `<label><input type="radio" name="t" value="${k}" ${d0.t === k ? 'checked' : ''}><span>${ic(e, 20)}<small>${ct('tpl_' + k)}</small></span></label>`).join('')}</div>
    <div class="row2"><label>${ct('to')}<input name="n" maxlength="40" value="${esc(d0.n)}" required></label>
    <label>${ct('age')}<input name="a" inputmode="numeric" maxlength="3" value="${esc(d0.a)}"></label></div>
    <label>${ct('heading')}<input name="h" maxlength="60" value="${esc(d0.h)}" placeholder="${esc(ct('defTitle', null, d0.l))}"></label>
    <div class="sec-head" style="margin:0"><span class="muted small"><b>${ct('message')}</b></span><button type="button" class="link" data-k="sug">${ct('suggest')}</button></div>
    <textarea name="m" rows="3" maxlength="500" aria-label="${esc(ct('message'))}" style="margin-top:-8px">${esc(d0.m)}</textarea>
    <div class="row2"><label>${ct('from')}<input name="f" maxlength="40" value="${esc(d0.f)}"></label>
    <label>${ct('cardLang')}<select name="l">${CARD_LANGS.map(k => `<option value="${k}" ${d0.l === k ? 'selected' : ''}>${LANGS[k]}</option>`).join('')}</select></label></div>
    <div class="form-actions"><button type="button" class="btn ghost" data-k="prev">▶️ ${ct('preview')}</button><button class="btn primary">📤 ${ct('send')}</button></div>
  </form>`, sh => {
    sh.dataset.card = pid;
    const f = sh.querySelector('form');
    const data = () => cardClean({ t: f.t.value, n: f.n.value, a: f.a.value, h: f.h.value, m: f.m.value, f: f.f.value, l: f.l.value });
    f.l.addEventListener('change', () => { f.h.placeholder = ct('defTitle', null, f.l.value); });
    sh.querySelector('[data-k=sug]').onclick = () => {
      const list = ct('sug', null, f.l.value);
      f.m.value = list[sugI++ % list.length].split('{name}').join(f.n.value.trim() || p.name);
    };
    sh.querySelector('[data-k=prev]').onclick = () => { const d = data(); if (!d.n) return f.n.focus(); cardOverlay(d, true); };
    f.onsubmit = e => { e.preventDefault(); const d = data(); if (!d.n) return f.n.focus(); cardShare(pid, d); };
  });
}
function cardShare(pid, d) {
  const url = location.origin + '/#c=' + encodeShare(d);
  const msg = ct('shareMsg', { name: d.n }, d.l);
  const subject = ct('subject', { name: d.n }, d.l);
  openSheet(`<div class="form"><h2>📤 ${ct('shareTitle')}</h2>
    <p class="muted">${ct('shareIntro')}</p>
    <input class="share-url" readonly value="${esc(url)}" aria-label="URL">
    <div class="share-grid">
      ${navigator.share ? `<button class="btn primary" data-k="native">📤 ${t('share')}</button>` : ''}
      <a class="btn ghost" href="https://wa.me/?text=${encodeURIComponent(msg + ' ' + url)}" target="_blank" rel="noopener noreferrer">💬 WhatsApp</a>
      <a class="btn ghost" href="mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg + '\n\n' + url)}">✉️ ${t('email')}</a>
      <a class="btn ghost" href="sms:?&body=${encodeURIComponent(msg + ' ' + url)}">📱 SMS</a>
      <button class="btn ghost" data-k="copy">📋 ${t('copyLink')}</button>
      <button class="btn ghost" data-k="html">⬇️ ${ct('html')}</button>
    </div>
    <p class="hint">${ct('htmlHint')}</p>
    <div class="row-btns"><button class="btn ghost sm" data-k="prev">▶️ ${ct('preview')}</button><button class="btn ghost sm" data-k="edit">✏️ ${ct('edit')}</button></div></div>`, sh => {
    const k = s => sh.querySelector(`[data-k=${s}]`);
    if (k('native')) k('native').onclick = () => navigator.share({ title: subject, text: msg, url }).catch(() => {});
    k('copy').onclick = async () => { try { await navigator.clipboard.writeText(url); toast(t('copied')); } catch { sh.querySelector('.share-url').select(); } };
    k('html').onclick = () => { download('carte-' + cardSlug(d.n) + '.html', cardHTML(d), 'text/html'); toast(ct('downloaded')); };
    k('prev').onclick = () => cardOverlay(d, true);
    k('edit').onclick = () => cardForm(pid, d);
  });
}

/* Branchements : bouton dans la fiche d'un proche + rappel sur l'accueil quand un anniversaire approche. */
document.addEventListener('DOMContentLoaded', () => {
  if (typeof openPerson !== 'function' || typeof ACTIONS !== 'object') return;
  const origOpenPerson = openPerson;
  openPerson = function (id) {
    origOpenPerson(id);
    const row = document.querySelector('.sheet[data-person] .row-btns');
    if (row && !row.querySelector('.card-btn')) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn ghost sm card-btn'; b.textContent = '🎉 ' + ct('makeCard');
      b.addEventListener('click', () => cardForm(id));
      row.appendChild(b);
    }
  };
  ACTIONS.makeCard = dd => cardForm(dd.id);
  const origHome = VIEWS.home;
  VIEWS.home = function () {
    const h = origHome();
    const soon = allOccasions().filter(o => o.virtual && o.days >= 0 && o.days <= 14 && person(o.personId));
    if (!soon.length) return h;
    const cta = soon.map(o => `<button class="alert" data-action="makeCard" data-id="${o.personId}"><span>${esc(ct('soon', { name: o.personName, when: countdown(o.days) }))}</span><b>${ct('go')} →</b></button>`).join('');
    const i = h.indexOf('</section>');
    return i < 0 ? h + cta : h.slice(0, i + 10) + cta + h.slice(i + 10);
  };
  if (state && route === 'home') render();
});
