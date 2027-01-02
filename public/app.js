'use strict';
/* Lutin — gestion de cadeaux toute l'année. Données 100 % locales (localStorage), chiffrées si un code est défini. */
const VERSION = '1.0.0';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const LANGS = { fr: 'Français', en: 'English', es: 'Español', de: 'Deutsch', pt: 'Português' };
const CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF', 'CAD', 'BRL', 'MXN'];
const INTERESTS = { tech: '💻', cooking: '🍳', books: '📚', sport: '🏃', music: '🎵', travel: '✈️', fashion: '👗', beauty: '💄', games: '🎲', garden: '🌱', art: '🎨', wellness: '🧘', home: '🛋️', film: '🎬', kids: '🧸' };
const OCC = { christmas: '🎄', birthday: '🎂', wedding: '💍', mothers: '💐', fathers: '👔', valentine: '❤️', anniversary: '🥂', graduation: '🎓', housewarming: '🏡', baby: '🍼', other: '🎁' };
const STATUSES = ['idea', 'bought', 'wrapped', 'given'];
const ST_ICON = { idea: '💡', bought: '🛍️', wrapped: '🎀', given: '✅' };
const INT_I = { tech: 'laptop', cooking: 'chef-hat', books: 'book-open', sport: 'bike', music: 'music', travel: 'plane', fashion: 'shirt', beauty: 'sparkles', games: 'dices', garden: 'sprout', art: 'palette', wellness: 'leaf', home: 'sofa', film: 'clapperboard', kids: 'blocks' };
const OCC_I = { christmas: 'snowflake', birthday: 'cake', wedding: 'gem', mothers: 'flower-2', fathers: 'heart-handshake', valentine: 'heart', anniversary: 'wine', graduation: 'graduation-cap', housewarming: 'house', baby: 'baby', other: 'gift' };
const ST_I = { idea: 'lightbulb', bought: 'shopping-bag', wrapped: 'gift', given: 'check' };
const oi = (type, s) => ic(OCC_I[type] || 'gift', s);
const KEY = 'lutin.data', LOCKKEY = 'lutin.lock', LANGKEY = 'lutin.lang';
const te = new TextEncoder(), td = new TextDecoder();

let stamped = null, state = null, cryptoKey = null, route = 'home', deferredInstall = null, hiddenAt = 0, failedTries = 0;
const ui = { heroG: {}, sceneId: null, giftsTab: 'active', giftOcc: 'all', wishTab: 'mine', calY: null, calM: null, calSel: null, recSeed: 0, histPerson: '' };

/* ---------- i18n ---------- */
function detectLang() { const l = (navigator.language || 'en').slice(0, 2).toLowerCase(); return LANGS[l] ? l : 'en'; }
function curLang() { return state?.lang || localStorage.getItem(LANGKEY) || detectLang(); }
function t(k, v) {
  const L = I18N[curLang()] || I18N.en;
  let s = L[k] ?? I18N.en[k] ?? k;
  if (v) for (const a in v) s = s.split('{' + a + '}').join(v[a]);
  return s;
}

/* ---------- stockage & chiffrement ---------- */
function b64(buf) { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(s) { const b = atob(s); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
async function deriveKey(pin, salt) {
  const base = await crypto.subtle.importKey('raw', te.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
function defaults() {
  const y = new Date().getFullYear();
  return {
    v: 1, lang: detectLang(), currency: 'EUR', onboarded: false,
    me: { name: '', interests: [] },
    settings: { yearBudget: 0, remindDays: 14, notif: false },
    people: [], gifts: [], wishes: [], notified: {},
    occasions: [{ id: uid(), type: 'christmas', title: '', date: `${y}-12-25`, recurring: true, budget: 0, remind: 21 }]
  };
}
function migrate(s) {
  const d = defaults();
  if (!s || typeof s !== 'object') return d;
  const out = { ...d, ...s };
  out.me = { ...d.me, ...(s.me || {}) };
  out.settings = { ...d.settings, ...(s.settings || {}) };
  for (const k of ['people', 'gifts', 'wishes', 'occasions']) if (!Array.isArray(out[k])) out[k] = [];
  if (!out.notified || typeof out.notified !== 'object') out.notified = {};
  if (!LANGS[out.lang]) out.lang = 'en';
  if (!CURRENCIES.includes(out.currency)) out.currency = 'EUR';
  return out;
}
let saveTimer;
function persist() { clearTimeout(saveTimer); saveTimer = setTimeout(writeNow, 100); }
async function writeNow() {
  if (!state) return;
  clearTimeout(saveTimer);
  localStorage.setItem(LANGKEY, state.lang);
  const raw = JSON.stringify(state);
  try {
    if (cryptoKey) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cryptoKey, te.encode(raw));
      localStorage.setItem(KEY, JSON.stringify({ enc: 1, iv: b64(iv), ct: b64(ct) }));
    } else localStorage.setItem(KEY, raw);
  } catch (e) { toast(t('saveError')); }
}
async function unlock(pin) {
  try {
    const lock = JSON.parse(localStorage.getItem(LOCKKEY));
    const box = JSON.parse(localStorage.getItem(KEY));
    const key = await deriveKey(pin, unb64(lock.salt));
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct));
    cryptoKey = key; state = migrate(JSON.parse(td.decode(pt)));
    return true;
  } catch { return false; }
}
async function setPin(pin) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  cryptoKey = await deriveKey(pin, salt);
  localStorage.setItem(LOCKKEY, JSON.stringify({ salt: b64(salt) }));
  await writeNow();
}
async function removePin() { cryptoKey = null; localStorage.removeItem(LOCKKEY); await writeNow(); }
function commit() { persist(); render(); }

/* ---------- utilitaires ---------- */
function money(n) {
  const v = +n || 0;
  try { return new Intl.NumberFormat(curLang(), { style: 'currency', currency: state.currency, maximumFractionDigits: v % 1 ? 2 : 0, minimumFractionDigits: 0 }).format(v); }
  catch { return v + ' ' + state.currency; }
}
function fdate(d, opt = { day: 'numeric', month: 'long' }) { return new Intl.DateTimeFormat(curLang(), opt).format(d); }
function parseD(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(y || 2000, (m || 1) - 1, d || 1); }
function today0() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
function iso(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function daysUntil(d) { return Math.round((d - today0()) / 864e5); }
function nextDate(o) {
  const d = parseD(o.date);
  if (!o.recurring) return d;
  const td0 = today0();
  let n = new Date(td0.getFullYear(), d.getMonth(), d.getDate());
  if (n < td0) n = new Date(td0.getFullYear() + 1, d.getMonth(), d.getDate());
  return n;
}
function countdown(days) {
  if (days === 0) return t('today');
  if (days === 1) return t('tomorrow');
  if (days < 0) return t('daysAgo', { n: -days });
  return t('inDays', { n: days });
}
function safeUrl(u) { try { const x = new URL(String(u).trim()); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } }
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 2); }
function similar(a, b) {
  const A = new Set(norm(a)), B = new Set(norm(b));
  if (!A.size || !B.size) return false;
  let i = 0; for (const w of A) if (B.has(w)) i++;
  return i / Math.min(A.size, B.size) >= 0.6;
}
function initials(n) { return String(n || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase(); }
function hue(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
function avatar(p, size = '') { return `<span class="avatar ${size}" data-m="${mondeP(p.id)}">${esc(initials(p.name))}</span>`; }
function person(id) { return state.people.find(p => p.id === id); }
function empty(ico, msg, cta = '') { return `<div class="empty"><div class="empty-ico">${ico}</div><p>${msg}</p>${cta}</div>`; }
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2600); }
function download(name, content, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function num(v) { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0; }
function clip(s, n) { return String(s ?? '').trim().slice(0, n); }

/* ---------- occasions & budgets ---------- */
function occTitle(o) { if (o.virtual) return t('birthdayOf', { name: o.personName }); return o.title || t('type_' + o.type); }
function allOccasions() {
  const list = state.occasions.map(o => ({ ...o }));
  for (const p of state.people) if (p.birthday) list.push({ id: 'bday:' + p.id, type: 'birthday', virtual: true, personId: p.id, personName: p.name, date: p.birthday, recurring: true, budget: p.budget || 0, remind: state.settings.remindDays });
  return list.map(o => { const n = nextDate(o); return { ...o, next: n, days: daysUntil(n) }; }).sort((a, b) => a.next - b.next);
}
function findOcc(id) { return allOccasions().find(o => o.id === id); }
function giftsForOcc(o) { return state.gifts.filter(g => g.occasionId === o.id && g.cycle === o.next.getFullYear()); }
function sums(gifts) { let spent = 0, planned = 0; for (const g of gifts) { const p = +g.price || 0; if (g.status === 'idea') planned += p; else spent += p; } return { spent, planned }; }
function budgetBar(s, p, b) {
  if (!b) return `<div class="bud-line"><span>${t('spent')} ${money(s)}</span>${p ? `<span class="muted">+ ${money(p)} ${t('planned')}</span>` : ''}</div>`;
  const over = s + p > b, ws = Math.min(100, s / b * 100), wp = Math.max(0, Math.min(100 - ws, p / b * 100));
  return `<div class="bar ${over ? 'over' : ''}" role="img" aria-label="${esc(money(s + p))} / ${esc(money(b))}"><i class="b-s" style="width:${ws}%"></i><i class="b-p" style="width:${wp}%"></i></div>
  <div class="bud-line"><span>${money(s)} ${t('spent')}${p ? ` · ${money(p)} ${t('planned')}` : ''}</span><span class="${over ? 'neg' : 'pos'}">${over ? t('overBy', { n: money(s + p - b) }) : t('left', { n: money(b - s - p) })}</span></div>`;
}
function nextOccFor(pid) {
  const occ = allOccasions().filter(o => o.days >= 0);
  return occ.find(o => o.personId === pid || o.type === 'christmas') || occ[0];
}

/* ---------- recommandations ---------- */
function seeded(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; }
function recommend(p, n = 6) {
  const L = curLang(), cap = +p.budget || 0;
  const past = state.gifts.filter(g => g.personId === p.id);
  const out = state.wishes.filter(w => w.ownerId === p.id && !w.reserved).map(w => ({ title: w.title, price: w.price, src: 'wish', wishId: w.id }));
  const ints = p.interests || [];
  let c = CATALOG.filter(x => !ints.length || ints.includes(x[0]) || x[0] === 'any').map(x => ({ title: x[2][L] || x[2].en, price: x[1], src: x[0], score: ints.includes(x[0]) ? 2 : 0.6 }));
  for (const x of c) {
    if (cap) x.score += x.price > cap * 1.2 ? -3 : 1 - Math.abs(cap - x.price) / cap * 0.6;
    x.score += seeded(x.title + ui.recSeed + p.id) * 1.2;
  }
  c = c.filter(x => !past.some(g => similar(g.title, x.title))).sort((a, b) => b.score - a.score);
  const picked = [], used = {};
  for (const x of c) { if ((used[x.src] || 0) < 1) { picked.push(x); used[x.src] = 1; } }
  for (const x of c) if (!picked.includes(x)) picked.push(x);
  return out.concat(picked).slice(0, n);
}
function recCard(r, p) {
  const ico = ic(r.src === 'wish' ? 'star' : (INT_I[r.src] || 'gift'));
  return `<div class="rec">
    <div class="rec-ico">${ico}</div>
    <div class="rec-body"><div class="rec-title">${esc(r.title)}</div>
    <div class="rec-sub">${r.src === 'wish' ? `<span class="tag gold">${t('onTheirList')}</span>` : ''}${r.price ? `<span>${r.src === 'wish' ? '' : '≈ '}${money(r.price)}</span>` : ''}</div></div>
    <button class="round-btn" data-action="recAdd" data-pid="${p.id}" data-title="${esc(r.title)}" data-price="${+r.price || ''}" data-wish="${r.wishId || ''}" aria-label="${t('addIdea')}">${ic('plus', 18)}</button>
  </div>`;
}

/* ---------- rendu ---------- */
function segmented(key, opts) {
  return `<div class="seg" role="tablist">${opts.map(([v, l]) => `<button role="tab" aria-selected="${ui[key] === v}" class="${ui[key] === v ? 'on' : ''}" data-action="seg" data-key="${key}" data-val="${v}">${l}</button>`).join('')}</div>`;
}
function occRow(o) {
  const g = giftsForOcc(o), s = sums(g);
  const act = o.virtual ? `data-action="openPerson" data-id="${o.personId}"` : `data-action="editOcc" data-id="${o.id}"`;
  return `<div class="card occ-row m${mondeO(o)}" ${act} role="button" tabindex="0">
    ${paquet(g[0], g[0]?.personId ? undefined : mondeO(o))}
    <div class="occ-main"><div class="occ-title">${esc(occTitle(o))}</div><div class="muted small">${esc(fdate(o.next, { weekday: 'short', day: 'numeric', month: 'long' }))} · ${g.length} ${t(g.length > 1 ? 'giftsLc' : 'giftLc')}</div>
    ${o.budget || g.length ? budgetBar(s.spent, s.planned, o.budget) : ''}</div>
    <div class="pill-count ${o.days <= 7 ? 'hot' : ''}">${esc(countdown(o.days))}</div>
  </div>`;
}
// Un mot long (« Anniversaire ») doit tenir sur une ligne : le titre rétrécit au lieu de couper le mot
function longWord(s) { const n = Math.max(...String(s).split(/[\s-]+/).map(w => w.length)); return n > 13 ? ' class="mot-xl"' : n > 8 ? ' class="mot-l"' : ''; }
// Chaque proche a son monde : une couleur et une forme de boîte, les mêmes partout. Les fêtes sans destinataire ont le leur.
const MONDE_OCC = { christmas: 3, mothers: 0, fathers: 1, valentine: 0, wedding: 4, anniversary: 2, graduation: 5, housewarming: 5, baby: 1, other: 2 };
const mondeP = id => { const i = state.people.findIndex(p => p.id === id); return i < 0 ? 3 : i % 6; };
const mondeO = o => o.personId && person(o.personId) ? mondeP(o.personId) : MONDE_OCC[o.type] ?? 2;
const IMG_ST = { idea: 'idee', bought: 'achete', wrapped: 'emballe', given: 'offert' };
const boite = (m, st) => `/img/b${m}-${IMG_ST[st] || 'idee'}.webp`;
function paquet(g, m) {
  m ??= g?.personId ? mondeP(g.personId) : 3;
  return `<span class="boite${g && stamped === g.id ? ' frais' : ''}" aria-hidden="true"><img src="${boite(m, g ? g.status : 'idea')}" alt="" loading="lazy"></span>`;
}
const dansJ = n => n === 0 ? t('today') : n === 1 ? t('tomorrow') : t('inDaysLong', { n });

/* ---------- la scène d'accueil (voir scene.js) ---------- */
function sceneOccs() { return allOccasions().filter(o => o.days >= 0).slice(0, 14); }
function sceneGift(o) {
  const g = [...giftsForOcc(o)].sort((a, b) => STATUSES.indexOf(b.status) - STATUSES.indexOf(a.status));
  return { g, m: g.find(x => x.id === ui.heroG[o.id]) || g.find(x => x.status !== 'given') || g[0] };
}
const sceneNom = o => o.personId && person(o.personId) ? person(o.personId).name : occTitle(o);
// si un cadeau de Noël est pour quelqu'un, sa boîte prend la couleur de cette personne
const sceneImg = (o, m) => boite(!o.personId && m?.personId ? mondeP(m.personId) : mondeO(o), m ? m.status : 'idea');
function sceneBas(L, k) {
  const o = L[k], { g, m } = sceneGift(o), q = m && !o.personId && person(m.personId), p = o.personId && person(o.personId), av = L[k - 1], ap = L[k + 1];
  const fl = (d, o2) => `<button class="s-fl" data-action="sceneVa" data-k="${k + d}" ${o2 ? `aria-label="${esc(t(d > 0 ? 'nextOne' : 'prevOne', { n: sceneNom(o2) }))}"` : 'disabled aria-hidden="true"'}><span>${o2 ? esc(t(d > 0 ? 'nextOne' : 'prevOne', { n: sceneNom(o2) })) : ''}</span><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d > 0 ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'}"/></svg></button>`;
  return `<div class="s-panneau">${m ? `<button class="s-titre" data-action="editGift" data-id="${m.id}"><span>${esc(m.title)}${q ? `<small>${esc(q.name)}</small>` : ''}</span>${m.price ? `<b>${money(m.price)}</b>` : ''}</button>
    <div class="s-etapes" role="group" aria-label="${t('changeStatus')}">${STATUSES.map(st => `<button data-action="setStatus" data-id="${m.id}" data-st="${st}" aria-pressed="${m.status === st}">${t('st_' + st)}</button>`).join('')}</div>`
    : `<p class="s-titre"><span>${t('noIdeaYet')}</span></p><div class="s-deux"><button class="btn primary" data-action="newGift" data-occ="${o.id}">${t('addIdea')}</button></div>`}
    <div class="s-rang${m ? '' : ' vide'}"><div class="s-minis">${g.map(x => `<button data-action="heroGift" data-occ="${o.id}" data-id="${x.id}" aria-pressed="${x === m}" aria-label="${esc(x.title)}, ${t('st_' + x.status)}"><img src="${sceneImg(o, x)}" alt=""></button>`).join('')}${m ? `<button class="s-plus" data-action="newGift" data-occ="${o.id}" aria-label="${t('addIdea')}">+</button>` : ''}</div></div></div>
    ${ap || av ? `<div class="s-nav">${fl(1, ap)}${fl(-1, av)}</div>` : ''}`;
}
function sceneListe() {
  const L = sceneOccs(); if (!L.length) return { L, k: 0 };
  const k = Math.max(0, L.findIndex(o => o.id === ui.sceneId)); ui.sceneId = L[k].id; return { L, k };
}
function sceneLiens(o) {
  const p = o.personId && person(o.personId);
  return (p ? `<button data-action="openPerson" data-id="${p.id}">${esc(t('ideasFor', { name: p.name }))}</button>${o.days <= 14 && ACTIONS.makeCard ? `<button data-action="makeCard" data-id="${p.id}">${ct('makeCard')}</button>` : ''}`
    : `<button data-action="editOcc" data-id="${o.id}">${t('editOccasion')}</button>`) + (state.people.length ? '' : `<button class="fort" data-action="newPerson">${t('addPerson')}</button>`);
}
const sceneCle = L => JSON.stringify([curLang(), iso(new Date()), L.map(o => [o.id, sceneNom(o), mondeO(o), +o.next])]) + state.people.length;
function scene() {
  const { L, k } = sceneListe();
  if (!L.length) return empty(ic('calendar-days', 30), t('noOccasions'), `<button class="btn primary" data-action="newOcc">${t('addOccasion')}</button>`);
  return `<section class="scene" data-cle="${esc(sceneCle(L))}"><div class="s-lueur"></div>
    ${L.map((o, i) => `<div class="s-nom${i === k ? ' ici' : ''}" ${i === k ? '' : 'inert'}><h1>${esc(sceneNom(o))}</h1><p class="s-date">${esc(dansJ(o.days))}, ${esc(t('onDate', { d: fdate(o.next, { day: 'numeric', month: 'long' }) }))}</p><div class="s-liens">${sceneLiens(o)}</div></div>`).join('')}
    <div class="s-prof" aria-hidden="true">${L.map((o, i) => `<div class="s-cad" data-action="sceneVa" data-k="${i}"><img src="${sceneImg(o, sceneGift(o).m)}" alt="" draggable="false"></div>`).join('')}</div>
    <div class="s-bas">${sceneBas(L, k)}</div></section>`;
}
function sceneMonte() {
  const { L, k } = sceneListe(), h = $('.scene'); if (!h) return;
  LutinScene.monte(h, L.map(o => ({ id: o.id, j: o.days, m: mondeO(o) })), k, { change: i => { ui.sceneId = L[i].id; sceneMaj(true); } });
}
// met à jour la scène sans la reconstruire : les images ne clignotent pas
function sceneMaj(doux) {
  const { L, k } = sceneListe(), h = $('.scene'); if (!h || h.dataset.cle !== sceneCle(L)) return false;
  const f = document.activeElement?.closest?.('.s-bas [data-action]'), sel = f && `[data-action="${f.dataset.action}"]` + (f.dataset.st ? `[data-st="${f.dataset.st}"]` : f.dataset.action === 'heroGift' ? `[data-id="${f.dataset.id}"]` : '');
  $('.s-bas').innerHTML = sceneBas(L, k); if (sel) $('.s-bas ' + sel)?.focus({ preventScroll: true });
  $$('.s-nom').forEach((n, i) => { n.classList.toggle('ici', i === k); n.inert = i !== k; });
  LutinScene.va(k); LutinScene.mesure();
  L.forEach((o, i) => LutinScene.pose(i, sceneImg(o, sceneGift(o).m), doux && i === k));
  return true;
}
function budgetAnnee() {
  // Quand toutes les fêtes de l'année sont passées, on prépare déjà l'année suivante.
  const now = new Date().getFullYear(), next = allOccasions().filter(o => o.days >= 0).map(o => o.next.getFullYear());
  const y = next.length && Math.min(...next) > now ? now + 1 : now;
  return { y, b: +state.settings.yearBudget || 0, ...sums(state.gifts.filter(g => g.cycle === y)) };
}
function yearBudgetCard() {
  const { y, b, spent, planned } = budgetAnnee();
  return `<section class="card">
    <div class="sec-head"><h3>${t('yearBudget', { y })}</h3><button class="link" data-action="openSettings">${b ? t('edit') : t('define')}</button></div>
    ${budgetBar(spent, planned, b)}
  </section>`;
}
function giftItem(g, showOcc = false) {
  const p = person(g.personId), o = showOcc && g.occasionId ? findOcc(g.occasionId) : null;
  const link = safeUrl(g.link);
  return `<div class="item" data-action="editGift" data-id="${g.id}" role="button" tabindex="0">
    ${paquet(g)}
    <div class="item-main"><div class="item-title">${esc(g.title)}</div>
      <div class="item-sub">${p ? esc(p.name) : t('forMe')}${o ? ' · ' + esc(occTitle(o)) : ''}${link ? ` · <a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${t('link')} ↗</a>` : ''}</div></div>
    <div class="item-right">${g.price ? `<div class="price">${money(g.price)}</div>` : ''}
      <button class="st st-${g.status}${stamped === g.id ? ' stamp' : ''}" data-action="cycleStatus" data-id="${g.id}" aria-label="${t('st_' + g.status)}, ${t('changeStatus')}">${ic(ST_I[g.status], 14)}${t('st_' + g.status)}</button></div>
  </div>`;
}
function historyList(gifts) {
  if (ui.histPerson) gifts = gifts.filter(g => g.personId === ui.histPerson);
  const opts = `<select class="select-inline" data-action-change="histPerson"><option value="">${t('everyone')}</option>${state.people.map(p => `<option value="${p.id}" ${ui.histPerson === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`;
  if (!gifts.length) return opts + empty(ic('history', 30), t('noHistory'));
  const byY = {};
  for (const g of gifts) (byY[g.cycle] ??= []).push(g);
  return opts + Object.keys(byY).sort((a, b) => b - a).map(y => {
    const tot = byY[y].reduce((a, g) => a + (+g.price || 0), 0);
    return `<section><div class="sec-head"><h2>${y}</h2><span class="muted">${byY[y].length} · ${money(tot)}</span></div><div class="list">${byY[y].map(g => giftItem(g, true)).join('')}</div></section>`;
  }).join('');
}

const VIEWS = {
  home: scene,

  gifts() {
    let h = `<h1 class="page-title">${t('nav_gifts')}</h1>` + segmented('giftsTab', [['active', t('inProgress')], ['history', t('history')]]);
    if (ui.giftsTab === 'history') return h + historyList(state.gifts.filter(g => g.status === 'given'));
    const occ = allOccasions();
    const active = state.gifts.filter(g => g.status !== 'given' || (g.occasionId && occ.find(o => o.id === g.occasionId && o.next.getFullYear() === g.cycle && o.days >= 0)));
    if (!active.length) return h + empty(ic('gift', 30), t('noGifts'), `<button class="btn primary" data-action="newGift">${ic('plus', 16)}${t('addGift')}</button>`);
    const c = { idea: 0, bought: 0, wrapped: 0 };
    state.gifts.forEach(g => { if (g.status in c) c[g.status]++; });
    h += `<section class="grid3">${['idea', 'bought', 'wrapped'].map((s, i) => `<div class="stat">${paquet({ status: s }, i)}<b>${c[s]}</b><span>${t('st_' + s + '_pl')}</span></div>`).join('')}</section>` + yearBudgetCard();
    const groups = new Map();
    for (const g of active) { const k = g.occasionId && occ.find(o => o.id === g.occasionId) ? g.occasionId : 'none'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(g); }
    const time = k => { const o = occ.find(x => x.id === k); return o ? o.next.getTime() : 9e15; };
    const keys = [...groups.keys()].sort((a, b) => time(a) - time(b));
    if (ui.giftOcc !== 'all' && !groups.has(ui.giftOcc)) ui.giftOcc = 'all';
    h += `<div class="chips scroll-x"><button class="chip ${ui.giftOcc === 'all' ? 'on' : ''}" data-action="filterOcc" data-id="all">${t('all')}</button>${keys.map(k => { const o = occ.find(x => x.id === k); return `<button class="chip ${ui.giftOcc === k ? 'on' : ''}" data-action="filterOcc" data-id="${k}">${o ? oi(o.type, 15) + esc(occTitle(o)) : t('noOccasion')}</button>`; }).join('')}</div>`;
    for (const k of keys) {
      if (ui.giftOcc !== 'all' && ui.giftOcc !== k) continue;
      const o = occ.find(x => x.id === k), list = groups.get(k).sort((a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status));
      const s = o ? sums(giftsForOcc(o)) : sums(list);
      h += `<section class="group bande m${o ? mondeO(o) : 3}"><div class="group-head"><div><h2 class="with-ic">${o ? oi(o.type, 20) + esc(occTitle(o)) : t('noOccasion')}</h2>${o ? `<p class="muted small">${esc(fdate(o.next, { day: 'numeric', month: 'long', year: 'numeric' }))} · ${esc(countdown(o.days))}</p>` : ''}</div>
        <button class="round-btn" data-action="newGift" data-occ="${o ? o.id : ''}" aria-label="${t('addGift')}">${ic('plus', 18)}</button></div>
        ${budgetBar(s.spent, s.planned, o?.budget || 0)}<div class="list">${list.map(g => giftItem(g)).join('')}</div></section>`;
    }
    return h;
  },

  calendar() {
    const now = new Date();
    if (ui.calY == null) { ui.calY = now.getFullYear(); ui.calM = now.getMonth(); ui.calSel = now.getDate(); }
    const y = ui.calY, m = ui.calM, occ = allOccasions();
    const first = new Date(y, m, 1), start = (first.getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
    const ev = {};
    for (const o of occ) {
      const d = parseD(o.date); let dd;
      if (o.recurring) { if (d.getMonth() !== m) continue; dd = Math.min(d.getDate(), dim); }
      else { if (d.getFullYear() !== y || d.getMonth() !== m) continue; dd = d.getDate(); }
      (ev[dd] ??= []).push(o);
    }
    const wd = [...Array(7)].map((_, i) => fdate(new Date(2024, 0, 1 + i), { weekday: 'narrow' }));
    let cells = '';
    for (let i = 0; i < start; i++) cells += '<span></span>';
    for (let d = 1; d <= dim; d++) {
      const isToday = y === now.getFullYear() && m === now.getMonth() && d === now.getDate();
      cells += `<button class="day ${isToday ? 'today' : ''} ${ui.calSel === d ? 'sel' : ''} ${ev[d] ? 'has' : ''}" data-action="calDay" data-d="${d}"><span>${d}</span>${ev[d] ? `<i aria-hidden="true">${ev[d].slice(0, 3).map(o => `<b class="m${mondeO(o)}"></b>`).join('')}</i>` : ''}</button>`;
    }
    const sel = ev[ui.calSel] || [];
    const title = fdate(first, { month: 'long', year: 'numeric' });
    const up = occ.filter(o => o.days >= 0);
    return `<h1 class="page-title">${t('nav_calendar')}</h1>
      <section class="card cal">
        <div class="cal-head"><button class="icon-btn" data-action="calMove" data-dir="-1" aria-label="${t('prev')}">‹</button><h2>${esc(title)}</h2><button class="icon-btn" data-action="calMove" data-dir="1" aria-label="${t('next')}">›</button></div>
        <div class="cal-grid wd">${wd.map(w => `<span>${esc(w)}</span>`).join('')}</div>
        <div class="cal-grid">${cells}</div>
        ${ui.calSel ? `<div class="cal-sel"><p class="muted small">${esc(fdate(new Date(y, m, ui.calSel), { weekday: 'long', day: 'numeric', month: 'long' }))}</p>${sel.length ? sel.map(o => `<button class="mini-ev m${mondeO(o)}" data-action="${o.virtual ? 'openPerson' : 'editOcc'}" data-id="${o.virtual ? o.personId : o.id}">${oi(o.type, 16)}${esc(occTitle(o))}</button>`).join('') : `<button class="link" data-action="newOcc" data-date="${iso(new Date(y, m, ui.calSel))}">${ic('plus', 16)}${t('addOccasionHere')}</button>`}</div>` : ''}
      </section>
      <div class="row-btns"><button class="btn primary" data-action="newOcc">${ic('plus', 16)}${t('addOccasion')}</button><button class="btn ghost" data-action="exportIcs">${ic('smartphone', 16)}${t('addToPhoneCal')}</button></div>
      <section><div class="sec-head"><h2>${t('upcoming')}</h2></div><div class="stack">${up.length ? up.map(occRow).join('') : empty(ic('calendar-days', 30), t('noOccasions'))}</div></section>`;
  },

  people() {
    const occ = allOccasions();
    let h = `<h1 class="page-title">${t('nav_people')}</h1>`;
    if (!state.people.length) return h + empty(ic('users', 30), t('noPeople'), `<button class="btn primary" data-action="newPerson">${ic('plus', 16)}${t('addPerson')}</button>`);
    const ps = [...state.people].sort((a, b) => a.name.localeCompare(b.name, curLang()));
    return h + `<div class="stack">${ps.map(p => {
      const b = occ.find(o => o.id === 'bday:' + p.id);
      const planned = state.gifts.filter(g => g.personId === p.id && g.status !== 'given').length;
      return `<div class="card person-row bande m${mondeP(p.id)}" data-action="openPerson" data-id="${p.id}" role="button" tabindex="0">${paquet(state.gifts.filter(g => g.personId === p.id && g.status !== 'given').sort((a, b) => STATUSES.indexOf(b.status) - STATUSES.indexOf(a.status))[0], mondeP(p.id))}
        <div class="occ-main"><div class="occ-title">${esc(p.name)} ${p.relation ? `<span class="muted small">${esc(p.relation)}</span>` : ''}</div>
        <div class="muted small">${b ? `${esc(fdate(b.next))} · ${esc(countdown(b.days))}` : t('noBirthday')}${planned ? ` · ${planned} ${t(planned > 1 ? 'giftsLc' : 'giftLc')}` : ''}</div>
        <div class="ints">${(p.interests || []).slice(0, 6).map(i => INT_I[i] ? ic(INT_I[i], 15) : '').join('')}</div></div><span class="chev">${ic('chevron-right', 18)}</span></div>`;
    }).join('')}</div>`;
  },

  wishes() {
    let h = `<h1 class="page-title">${t('nav_wishes')}</h1>` + segmented('wishTab', [['mine', t('myList')], ['others', t('theirLists')]]);
    if (ui.wishTab === 'mine') {
      const mine = state.wishes.filter(w => w.ownerId === 'me');
      h += `<div class="row-btns"><button class="btn primary" data-action="newWish" data-owner="me">${ic('plus', 16)}${t('addWish')}</button>${mine.length ? `<button class="btn ghost" data-action="shareWishes" data-owner="me">🔗 ${t('share')}</button>` : ''}</div>`;
      return h + (mine.length ? `<div class="list">${mine.sort((a, b) => (b.priority || 1) - (a.priority || 1)).map(wishItem).join('')}</div>` : empty('⭐', t('noWishesMine')));
    }
    h += `<div class="row-btns"><button class="btn primary" data-action="newWish">${ic('plus', 16)}${t('addWish')}</button><button class="btn ghost" data-action="importHelp">${ic('inbox', 16)}${t('importList')}</button></div>`;
    const others = state.people.filter(p => state.wishes.some(w => w.ownerId === p.id));
    if (!others.length) return h + empty(ic('notebook-pen', 30), t('noWishesOthers'));
    return h + others.map(p => `<section class="group bande m${mondeP(p.id)}"><div class="group-head"><div class="flex">${avatar(p, 'sm')}<h2>${esc(p.name)}</h2></div><button class="link" data-action="shareWishes" data-owner="${p.id}">🔗 ${t('share')}</button></div>
      <div class="list">${state.wishes.filter(w => w.ownerId === p.id).map(wishItem).join('')}</div></section>`).join('');
  }
};
function wishItem(w) {
  const link = safeUrl(w.link);
  const pr = ic('heart', 13, 'on').repeat(w.priority || 1) + ic('heart', 13, 'dim').repeat(3 - (w.priority || 1));
  return `<div class="item ${w.reserved ? 'done' : ''}" data-action="editWish" data-id="${w.id}" role="button" tabindex="0">
    <span class="prio" aria-label="${t('priority')} ${w.priority || 1}/3">${pr}</span>
    <div class="item-main"><div class="item-title">${esc(w.title)}</div><div class="item-sub">${w.price ? money(w.price) : ''}${link ? `${w.price ? ' · ' : ''}<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${t('link')} ↗</a>` : ''}${w.reserved ? ` · <span class="tag green">${t('planned_tag')}</span>` : ''}</div></div>
    ${w.ownerId !== 'me' && !w.reserved ? `<button class="st st-idea" data-action="planWish" data-id="${w.id}">${ic('gift', 14)}${t('plan')}</button>` : ''}
  </div>`;
}

let lastRoute = null;
function render() {
  if (!state) return;
  document.documentElement.lang = curLang(); document.body.dataset.route = route;
  $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.route === route));
  $$('[data-i18n]').forEach(el => el.textContent = t(el.dataset.i18n));
  $$('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  const v = $('#view'), changed = lastRoute !== route, { b, spent } = budgetAnnee();
  $('#bud').innerHTML = b ? `<span>${esc(t('yearBudget', { y: budgetAnnee().y }))}, </span>${money(spent)} / ${money(b)}` : esc(t('budget'));
  if (route === 'home' && !changed && sceneMaj(true)) { stamped = null; return; }
  v.innerHTML = VIEWS[route]();
  stamped = null;
  if (route === 'home') sceneMonte(); else LutinScene.quitte();
  if (changed) { window.scrollTo(0, 0); lastRoute = route; }
  if (window.LutinMotion) LutinMotion.view(v, changed);
  $('#fab').setAttribute('aria-label', t({ home: 'addGift', gifts: 'addGift', calendar: 'addOccasion', people: 'addPerson', wishes: 'addWish' }[route]));
}

/* ---------- feuilles (modales) ---------- */
function openSheet(html, onMount) {
  const old = $('.sheet-wrap'); if (old) old.remove();
  const w = document.createElement('div');
  w.className = 'sheet-wrap';
  w.innerHTML = `<div class="sheet-backdrop" data-action="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true"><button class="sheet-x" data-action="closeSheet" aria-label="${t('close')}">${ic('x', 18)}</button>${html}</div>`;
  document.body.appendChild(w);
  document.body.classList.add('noscroll');
  requestAnimationFrame(() => w.classList.add('open'));
  const sh = w.querySelector('.sheet');
  if (onMount) onMount(sh);
  if (window.LutinMotion) LutinMotion.sheet(sh);
  const first = sh.querySelector('input:not([type=hidden]):not([type=radio]):not([type=checkbox]), select, textarea');
  if (first && !matchMedia('(pointer:coarse)').matches) first.focus();
  return sh;
}
function closeSheet() {
  const w = $('.sheet-wrap'); if (!w) return;
  document.body.classList.remove('noscroll');
  w.classList.remove('open'); setTimeout(() => w.remove(), 220);
}
function confirmSheet(msg, yesLabel, onYes, back) {
  openSheet(`<div class="form"><h2>${t('areYouSure')}</h2><p>${esc(msg)}</p><div class="form-actions"><button class="btn ghost" data-k="no">${t('cancel')}</button><button class="btn danger" data-k="yes">${esc(yesLabel)}</button></div></div>`, sh => {
    sh.querySelector('[data-k=no]').onclick = () => back ? back() : closeSheet();
    sh.querySelector('[data-k=yes]').onclick = onYes;
  });
}
function interestChips(sel = []) {
  return `<div class="chips wrap">${Object.entries(INTERESTS).map(([k, e]) => `<label class="chip-check"><input type="checkbox" name="interests" value="${k}" ${sel.includes(k) ? 'checked' : ''}><span>${ic(INT_I[k], 15)}${t('int_' + k)}</span></label>`).join('')}</div>`;
}

/* Cadeau */
function giftForm(id, preset = {}, back) {
  const g = id ? state.gifts.find(x => x.id === id) : { title: '', personId: '', price: '', status: 'idea', link: '', notes: '', ...preset };
  if (!id && g.occasionId === undefined) g.occasionId = (g.personId ? nextOccFor(g.personId) : allOccasions().find(o => o.days >= 0))?.id || '';
  let occTouched = !!id || !!preset.occasionId;
  if (!g) return;
  const occ = allOccasions().filter(o => o.days >= 0 || o.id === g.occasionId);
  const html = `<form class="form" novalidate>
    <h2>${id ? t('editGift') : t('newGift')}</h2>
    <label>${t('giftName')}<input name="title" required maxlength="120" value="${esc(g.title)}" placeholder="${t('giftPh')}" autocomplete="off"></label>
    <label>${t('forWhom')}<select name="personId"><option value="">${t('forMe')} / ${t('noOne')}</option>${state.people.map(p => `<option value="${p.id}" ${g.personId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}<option value="__new">${ic('plus', 16)}${t('newPerson')}</option></select></label>
    <label class="newp" hidden>${t('name')}<input name="newPerson" maxlength="60"></label>
    <label>${t('occasion')}<select name="occasionId"><option value="">${t('noOccasion')}</option>${occ.map(o => `<option value="${o.id}" ${g.occasionId === o.id ? 'selected' : ''}>${OCC[o.type]} ${esc(occTitle(o))} — ${esc(fdate(o.next))}</option>`).join('')}</select></label>
    <div class="row2"><label>${t('price')} (${state.currency})<input name="price" type="text" inputmode="decimal" value="${g.price || ''}" placeholder="0"></label>
    <label>${t('link')}<input name="link" type="url" value="${esc(g.link)}" placeholder="https://" autocomplete="off"></label></div>
    <div class="radio-row" role="radiogroup" aria-label="${t('status')}">${STATUSES.map(s => `<label><input type="radio" name="status" value="${s}" ${g.status === s ? 'checked' : ''}><span>${ic(ST_I[s], 20)}<small>${t('st_' + s)}</small></span></label>`).join('')}</div>
    <label>${t('notes')}<textarea name="notes" rows="2" maxlength="500">${esc(g.notes)}</textarea></label>
    <div class="warn" hidden></div>
    <div class="form-actions">${id ? `<button type="button" class="btn ghost danger" data-k="del">${t('delete')}</button>` : `<span></span>`}<button class="btn primary" type="submit">${t('save')}</button></div>
  </form>`;
  openSheet(html, sh => {
    const f = sh.querySelector('form'), warn = sh.querySelector('.warn');
    const update = () => {
      sh.querySelector('.newp').hidden = f.personId.value !== '__new';
      const msgs = giftWarnings(f, id);
      warn.hidden = !msgs.length; warn.innerHTML = msgs.map(m => `<p>${esc(m)}</p>`).join('');
    };
    f.occasionId.addEventListener('change', () => { occTouched = true; });
    f.personId.addEventListener('change', () => { if (!occTouched && f.personId.value && f.personId.value !== '__new') { const n = nextOccFor(f.personId.value); if (n) f.occasionId.value = n.id; } });
    f.addEventListener('input', update); f.addEventListener('change', update); update();
    if (id) sh.querySelector('[data-k=del]').onclick = () => confirmSheet(t('confirmDelGift', { title: g.title }), t('delete'), () => {
      state.gifts = state.gifts.filter(x => x.id !== id); commit(); toast(t('deleted')); back ? back() : closeSheet();
    }, () => giftForm(id, {}, back));
    f.onsubmit = e => {
      e.preventDefault();
      const title = clip(f.title.value, 120);
      if (!title) { f.title.focus(); f.title.classList.add('err'); return; }
      let pid = f.personId.value;
      if (pid === '__new') {
        const n = clip(f.newPerson.value, 60);
        if (!n) { f.newPerson.focus(); return; }
        const p = { id: uid(), name: n, relation: '', birthday: '', interests: [], budget: 0, notes: '' };
        state.people.push(p); pid = p.id;
      }
      const oid = f.occasionId.value, o = oid ? findOcc(oid) : null;
      const status = f.status.value || 'idea';
      const data = { title, personId: pid, occasionId: oid, price: num(f.price.value), status, link: safeUrl(f.link.value), notes: clip(f.notes.value, 500) };
      if (id) {
        const cur = state.gifts.find(x => x.id === id);
        if (cur.occasionId !== oid) data.cycle = o ? o.next.getFullYear() : new Date().getFullYear();
        if (status === 'given' && !cur.givenAt) data.givenAt = iso(new Date());
        Object.assign(cur, data);
      } else {
        state.gifts.push({ id: uid(), ...data, cycle: o ? o.next.getFullYear() : new Date().getFullYear(), createdAt: iso(new Date()), givenAt: status === 'given' ? iso(new Date()) : '', wishId: preset.wishId || '' });
        if (preset.wishId) { const w = state.wishes.find(x => x.id === preset.wishId); if (w) w.reserved = true; }
        // l'accueil montre ce qu'on vient d'ajouter
        if (o) { ui.sceneId = o.id; ui.heroG[o.id] = state.gifts.at(-1).id; }
      }
      commit(); toast(t('saved'));
      back ? back() : closeSheet();
    };
  });
}
function giftWarnings(f, id) {
  const title = f.title.value, pid = f.personId.value, oid = f.occasionId.value, price = num(f.price.value), msgs = [];
  if (pid && pid !== '__new' && title.trim().length > 2) {
    const d = state.gifts.find(g => g.personId === pid && g.id !== id && similar(g.title, title));
    if (d) msgs.push(d.status === 'given' ? t('dupGiven', { title: d.title, year: d.cycle }) : t('dupPlanned', { title: d.title }));
  }
  if (oid && price) {
    const o = findOcc(oid);
    if (o && o.budget) {
      const tot = giftsForOcc(o).filter(g => g.id !== id).reduce((a, g) => a + (+g.price || 0), 0) + price;
      if (tot > o.budget) msgs.push(t('overBudget', { occ: occTitle(o), n: money(tot - o.budget) }));
    }
  }
  const yb = +state.settings.yearBudget;
  if (yb && price) {
    const y = oid && findOcc(oid) ? findOcc(oid).next.getFullYear() : new Date().getFullYear();
    const tot = state.gifts.filter(g => g.cycle === y && g.id !== id).reduce((a, g) => a + (+g.price || 0), 0) + price;
    if (tot > yb) msgs.push(t('overYear', { y, n: money(tot - yb) }));
  }
  return msgs;
}

/* Occasion */
function occForm(id, preset = {}) {
  const o = id ? state.occasions.find(x => x.id === id) : { type: 'other', title: '', date: preset.date || iso(new Date()), recurring: true, budget: 0, remind: state.settings.remindDays };
  if (!o) return;
  openSheet(`<form class="form" novalidate>
    <h2>${id ? t('editOccasion') : t('newOccasion')}</h2>
    <div class="type-grid">${Object.keys(OCC).filter(k => k !== 'birthday').map(k => `<label><input type="radio" name="type" value="${k}" ${o.type === k ? 'checked' : ''}><span>${oi(k, 20)}<small>${t('type_' + k)}</small></span></label>`).join('')}</div>
    <label>${t('titleOpt')}<input name="title" maxlength="80" value="${esc(o.title)}" placeholder="${t('titlePh')}"></label>
    <div class="row2"><label>${t('date')}<input name="date" type="date" required value="${esc(o.date)}"></label>
    <label>${t('budget')} (${state.currency})<input name="budget" inputmode="decimal" value="${o.budget || ''}" placeholder="0"></label></div>
    <label class="switch"><input type="checkbox" name="recurring" ${o.recurring ? 'checked' : ''}><span>${t('everyYear')}</span></label>
    <label>${t('remindBefore')}<select name="remind">${[0, 3, 7, 14, 21, 30, 45].map(n => `<option value="${n}" ${+o.remind === n ? 'selected' : ''}>${n ? t('nDaysBefore', { n }) : t('noReminder')}</option>`).join('')}</select></label>
    <p class="hint">${t('birthdayHint')}</p>
    <div class="form-actions">${id ? `<button type="button" class="btn ghost danger" data-k="del">${t('delete')}</button>` : '<span></span>'}<button class="btn primary">${t('save')}</button></div>
  </form>`, sh => {
    const f = sh.querySelector('form');
    if (id) sh.querySelector('[data-k=del]').onclick = () => confirmSheet(t('confirmDelOcc'), t('delete'), () => {
      state.occasions = state.occasions.filter(x => x.id !== id);
      state.gifts.forEach(g => { if (g.occasionId === id) g.occasionId = ''; });
      commit(); closeSheet(); toast(t('deleted'));
    }, () => occForm(id));
    f.onsubmit = e => {
      e.preventDefault();
      if (!f.date.value) { f.date.focus(); return; }
      const data = { type: f.type.value || 'other', title: clip(f.title.value, 80), date: f.date.value, recurring: f.recurring.checked, budget: num(f.budget.value), remind: +f.remind.value };
      if (id) Object.assign(state.occasions.find(x => x.id === id), data); else state.occasions.push({ id: uid(), ...data });
      commit(); closeSheet(); toast(t('saved'));
    };
  });
}

/* Proche */
function personForm(id, back) {
  const p = id ? person(id) : { name: '', relation: '', birthday: '', interests: [], budget: 0, notes: '' };
  if (!p) return;
  openSheet(`<form class="form" novalidate>
    <h2>${id ? t('editPerson') : t('newPerson')}</h2>
    <div class="row2"><label>${t('name')}<input name="name" required maxlength="60" value="${esc(p.name)}" autocomplete="off"></label>
    <label>${t('relation')}<input name="relation" maxlength="40" value="${esc(p.relation)}" placeholder="${t('relationPh')}" list="rels"></label></div>
    <datalist id="rels">${t('relList').split(',').map(r => `<option value="${esc(r)}">`).join('')}</datalist>
    <div class="row2"><label>${t('birthday')}<input name="birthday" type="date" value="${esc(p.birthday)}"></label>
    <label>${t('usualBudget')} (${state.currency})<input name="budget" inputmode="decimal" value="${p.budget || ''}" placeholder="0"></label></div>
    <fieldset><legend>${t('interests')}</legend>${interestChips(p.interests)}</fieldset>
    <label>${t('notesPerson')}<textarea name="notes" rows="2" maxlength="500" placeholder="${t('notesPersonPh')}">${esc(p.notes)}</textarea></label>
    <div class="form-actions">${id ? `<button type="button" class="btn ghost danger" data-k="del">${t('delete')}</button>` : '<span></span>'}<button class="btn primary">${t('save')}</button></div>
  </form>`, sh => {
    const f = sh.querySelector('form');
    if (id) sh.querySelector('[data-k=del]').onclick = () => confirmSheet(t('confirmDelPerson', { name: p.name }), t('delete'), () => {
      state.people = state.people.filter(x => x.id !== id);
      state.wishes = state.wishes.filter(w => w.ownerId !== id);
      state.gifts.forEach(g => { if (g.personId === id) g.personId = ''; if (g.occasionId === 'bday:' + id) g.occasionId = ''; });
      commit(); closeSheet(); toast(t('deleted'));
    }, () => personForm(id, back));
    f.onsubmit = e => {
      e.preventDefault();
      const name = clip(f.name.value, 60);
      if (!name) { f.name.focus(); f.name.classList.add('err'); return; }
      const data = { name, relation: clip(f.relation.value, 40), birthday: f.birthday.value, budget: num(f.budget.value), notes: clip(f.notes.value, 500), interests: $$('input[name=interests]:checked', f).map(i => i.value) };
      let pid = id;
      if (id) Object.assign(p, data); else { pid = uid(); state.people.push({ id: pid, ...data }); if (data.birthday) ui.sceneId = 'bday:' + pid; }
      commit(); toast(t('saved'));
      openPerson(pid);
    };
  });
}
function openPerson(id) {
  const p = person(id); if (!p) return;
  const back = () => openPerson(id);
  const b = allOccasions().find(o => o.id === 'bday:' + id);
  const wishes = state.wishes.filter(w => w.ownerId === id);
  const planned = state.gifts.filter(g => g.personId === id && g.status !== 'given');
  const given = state.gifts.filter(g => g.personId === id && g.status === 'given').sort((a, b) => b.cycle - a.cycle);
  const recs = recommend(p, 6).filter(r => r.src !== 'wish');
  openSheet(`<div class="person-sheet">
    <div class="ps-head">${avatar(p, 'lg')}<div><h2>${esc(p.name)}</h2><p class="muted">${esc(p.relation || '')}${b ? `${p.relation ? ' · ' : ''}${esc(fdate(b.next))} (${esc(countdown(b.days))})` : ''}</p></div></div>
    ${p.interests?.length ? `<div class="chips wrap">${p.interests.map(i => `<span class="chip static">${ic(INT_I[i], 14)}${t('int_' + i)}</span>`).join('')}</div>` : `<p class="hint">${t('addInterestsHint')}</p>`}
    ${p.notes ? `<p class="note">${esc(p.notes)}</p>` : ''}
    <div class="row-btns"><button class="btn ghost sm" data-k="edit">${ic('pencil', 15)}${t('edit')}</button><button class="btn primary sm" data-k="gift">${ic('plus', 16)}${t('addGift')}</button></div>
    <h3>${t('plannedGifts')} <span class="muted">${planned.length}</span></h3>
    ${planned.length ? `<div class="list">${planned.map(g => giftItem(g, true)).join('')}</div>` : `<p class="muted small">${t('nothingPlanned')}</p>`}
    <h3>⭐ ${t('theirWishlist')} <span class="muted">${wishes.length}</span></h3>
    ${wishes.length ? `<div class="list">${wishes.map(wishItem).join('')}</div>` : `<p class="muted small">${t('noWishYet')}</p>`}
    <div class="row-btns"><button class="btn ghost sm" data-k="wish">${ic('plus', 16)}${t('addWish')}</button>${wishes.length ? `<button class="btn ghost sm" data-k="share">${ic('share-2', 15)}${t('share')}</button>` : ''}</div>
    <div class="sec-head"><h3>${t('ideasFor', { name: esc(p.name) })}</h3><button class="link" data-k="shuffle">${ic('shuffle', 15)}${t('otherIdeas')}</button></div>
    <div class="stack">${recs.map(r => recCard(r, p)).join('')}</div>
    <h3>${t('alreadyGiven')} <span class="muted">${given.length}</span></h3>
    ${given.length ? `<div class="list">${given.map(g => giftItem(g, true)).join('')}</div>` : `<p class="muted small">${t('noHistoryPerson')}</p>`}
  </div>`, sh => {
    sh.dataset.person = id;
    sh.querySelector('[data-k=edit]').onclick = () => personForm(id);
    sh.querySelector('[data-k=gift]').onclick = () => giftForm(null, { personId: id, occasionId: nextOccFor(id)?.id || '' }, back);
    sh.querySelector('[data-k=wish]').onclick = () => wishForm(null, { ownerId: id }, back);
    sh.querySelector('[data-k=shuffle]').onclick = () => { ui.recSeed++; openPerson(id); };
    const s = sh.querySelector('[data-k=share]'); if (s) s.onclick = () => shareSheet(id);
  });
}

/* Envie */
function wishForm(id, preset = {}, back) {
  const w = id ? state.wishes.find(x => x.id === id) : { title: '', price: '', link: '', priority: 2, notes: '', ownerId: preset.ownerId || (state.people[0]?.id || 'me') };
  if (!w) return;
  openSheet(`<form class="form" novalidate>
    <h2>${id ? t('editWish') : t('newWish')}</h2>
    <label>${t('whoseList')}<select name="ownerId"><option value="me" ${w.ownerId === 'me' ? 'selected' : ''}>${t('myList')}</option>${state.people.map(p => `<option value="${p.id}" ${w.ownerId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
    <label>${t('wishName')}<input name="title" required maxlength="120" value="${esc(w.title)}" placeholder="${t('wishPh')}" autocomplete="off"></label>
    <div class="row2"><label>${t('price')} (${state.currency})<input name="price" inputmode="decimal" value="${w.price || ''}" placeholder="0"></label>
    <label>${t('link')}<input name="link" type="url" value="${esc(w.link)}" placeholder="https://"></label></div>
    <div class="radio-row" role="radiogroup" aria-label="${t('priority')}">${[1, 2, 3].map(n => `<label><input type="radio" name="priority" value="${n}" ${+w.priority === n ? 'checked' : ''}><span><b class="hearts">${ic('heart', 15).repeat(n)}</b><small>${t('prio' + n)}</small></span></label>`).join('')}</div>
    <label>${t('notes')}<textarea name="notes" rows="2" maxlength="500" placeholder="${t('wishNotesPh')}">${esc(w.notes)}</textarea></label>
    ${id && w.ownerId !== 'me' ? `<label class="switch"><input type="checkbox" name="reserved" ${w.reserved ? 'checked' : ''}><span>${t('alreadyPlanned')}</span></label>` : ''}
    <div class="form-actions">${id ? `<button type="button" class="btn ghost danger" data-k="del">${t('delete')}</button>` : '<span></span>'}<button class="btn primary">${t('save')}</button></div>
  </form>`, sh => {
    const f = sh.querySelector('form');
    const done = () => back ? back() : closeSheet();
    if (id) sh.querySelector('[data-k=del]').onclick = () => confirmSheet(t('confirmDelWish', { title: w.title }), t('delete'), () => { state.wishes = state.wishes.filter(x => x.id !== id); commit(); done(); toast(t('deleted')); }, () => wishForm(id, preset, back));
    f.onsubmit = e => {
      e.preventDefault();
      const title = clip(f.title.value, 120);
      if (!title) { f.title.focus(); f.title.classList.add('err'); return; }
      const data = { ownerId: f.ownerId.value, title, price: num(f.price.value), link: safeUrl(f.link.value), priority: +f.priority.value || 2, notes: clip(f.notes.value, 500) };
      if (f.reserved) data.reserved = f.reserved.checked;
      if (id) Object.assign(w, data); else state.wishes.push({ id: uid(), reserved: false, ...data });
      commit(); toast(t('saved')); done();
    };
  });
}

/* Partage de listes */
function encodeShare(obj) { return b64(te.encode(JSON.stringify(obj))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function decodeShare(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return JSON.parse(td.decode(unb64(s))); }
function shareSheet(owner) {
  const name = owner === 'me' ? (state.me.name || t('someone')) : person(owner)?.name || '';
  const items = state.wishes.filter(w => w.ownerId === owner);
  const payload = { v: 1, n: name, i: items.map(w => [w.title, w.price || 0, w.link || '', w.priority || 2, w.notes || '']) };
  const url = location.origin + '/#w=' + encodeShare(payload);
  const msg = owner === 'me' ? t('shareMsgMine') : t('shareMsgOf', { name });
  openSheet(`<div class="form"><h2>${t('shareTitle')}</h2>
    <p class="muted">${esc(owner === 'me' ? t('shareIntroMine', { n: items.length }) : t('shareIntroOf', { name, n: items.length }))}</p>
    <input class="share-url" readonly value="${esc(url)}" aria-label="URL">
    <div class="share-grid">
      ${navigator.share ? `<button class="btn primary" data-k="native">${ic('send', 16)}${t('share')}</button>` : ''}
      <a class="btn ghost" href="https://wa.me/?text=${encodeURIComponent(msg + ' ' + url)}" target="_blank" rel="noopener noreferrer">${ic('message-circle', 16)}WhatsApp</a>
      <a class="btn ghost" href="mailto:?subject=${encodeURIComponent(t('shareSubject', { name }))}&body=${encodeURIComponent(msg + '\n\n' + url)}">${ic('mail', 16)}${t('email')}</a>
      <a class="btn ghost" href="sms:?&body=${encodeURIComponent(msg + ' ' + url)}">${ic('smartphone', 16)}SMS</a>
      <button class="btn ghost" data-k="copy">${ic('copy', 16)}${t('copyLink')}</button>
    </div>
    <p class="hint with-ic">${ic('lock', 14)}${t('sharePrivacy')}</p></div>`, sh => {
    const n = sh.querySelector('[data-k=native]');
    if (n) n.onclick = () => navigator.share({ title: t('shareSubject', { name }), text: msg, url }).catch(() => {});
    sh.querySelector('[data-k=copy]').onclick = async () => { try { await navigator.clipboard.writeText(url); toast(t('copied')); } catch { sh.querySelector('.share-url').select(); } };
  });
}
function handleHash() {
  const m = location.hash.match(/^#w=([A-Za-z0-9_-]+)/);
  if (!m) return;
  history.replaceState(null, '', location.pathname);
  let data;
  try { data = decodeShare(m[1]); } catch { return toast(t('badLink')); }
  if (!data || !Array.isArray(data.i)) return toast(t('badLink'));
  const name = clip(data.n, 60) || t('someone');
  const items = data.i.slice(0, 200).map(x => ({ title: clip(x[0], 120), price: num(x[1]), link: safeUrl(x[2] || ''), priority: Math.min(3, Math.max(1, +x[3] || 2)), notes: clip(x[4], 500) })).filter(x => x.title);
  const match = state.people.find(p => p.name.toLowerCase() === name.toLowerCase());
  openSheet(`<form class="form"><h2>${esc(t('importTitle', { name }))}</h2>
    <div class="list">${items.map(w => `<div class="item"><span class="prio">${ic('heart', 13, 'on').repeat(w.priority)}</span><div class="item-main"><div class="item-title">${esc(w.title)}</div><div class="item-sub">${w.price ? money(w.price) : ''}</div></div></div>`).join('')}</div>
    <label>${t('saveFor')}<select name="target">${state.people.map(p => `<option value="${p.id}" ${match?.id === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}<option value="__new" ${match ? '' : 'selected'}>${ic('plus', 16)}${esc(t('newPersonNamed', { name }))}</option></select></label>
    <div class="form-actions"><button type="button" class="btn ghost" data-action="closeSheet">${t('cancel')}</button><button class="btn primary">${t('importBtn')}</button></div></form>`, sh => {
    sh.querySelector('form').onsubmit = e => {
      e.preventDefault();
      let pid = e.target.target.value;
      if (pid === '__new') { pid = uid(); state.people.push({ id: pid, name, relation: '', birthday: '', interests: [], budget: 0, notes: '' }); }
      let added = 0;
      for (const w of items) if (!state.wishes.some(x => x.ownerId === pid && similar(x.title, w.title))) { state.wishes.push({ id: uid(), ownerId: pid, reserved: false, ...w }); added++; }
      route = 'wishes'; ui.wishTab = 'others'; commit(); closeSheet(); toast(t('imported', { n: added }));
    };
  });
}

/* Calendrier téléphone (.ics) */
function icsEsc(s) { return String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n'); }
function exportIcs() {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lutin//Gifts//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Lutin'];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  for (const o of allOccasions()) {
    if (o.days < 0) continue;
    const d = o.next, e = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    L.push('BEGIN:VEVENT', `UID:${o.id.replace(/[^a-z0-9:]/gi, '')}@lutin.app`, 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + iso(d).replace(/-/g, ''), 'DTEND;VALUE=DATE:' + iso(e).replace(/-/g, ''), 'SUMMARY:' + icsEsc(OCC[o.type] + ' ' + occTitle(o)));
    if (o.recurring) L.push('RRULE:FREQ=YEARLY');
    const r = +(o.remind ?? state.settings.remindDays);
    if (r > 0) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(t('icsReminder', { occ: occTitle(o) })), `TRIGGER:-P${r}D`, 'END:VALARM');
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  download('lutin-occasions.ics', L.join('\r\n'), 'text/calendar');
  toast(t('icsDone'));
}

/* Rappels */
async function checkNotifications() {
  if (!state.settings.notif || !('Notification' in window) || Notification.permission !== 'granted') return;
  const reg = navigator.serviceWorker ? await navigator.serviceWorker.getRegistration() : null;
  let changed = false;
  for (const o of allOccasions()) {
    const r = +(o.remind ?? state.settings.remindDays);
    if (o.days < 0 || o.days > r) continue;
    const k = o.id + ':' + o.next.getFullYear();
    if (state.notified[k]) continue;
    state.notified[k] = 1; changed = true;
    const n = giftsForOcc(o).length;
    const body = `${OCC[o.type]} ${occTitle(o)} — ${countdown(o.days)}. ${n ? t('notifHasGifts', { n }) : t('notifNoGift')}`;
    try { reg ? reg.showNotification('Lutin', { body, icon: '/icons/icon-192.png', badge: '/icons/favicon.png', tag: k }) : new Notification('Lutin', { body, icon: '/icons/icon-192.png' }); } catch {}
  }
  if (changed) persist();
}

/* Réglages */
function settingsSheet() {
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const locked = !!localStorage.getItem(LOCKKEY);
  openSheet(`<form class="form settings" novalidate>
    <h2>${t('settings')}</h2>
    <h3>${t('profile')}</h3>
    <div class="row2"><label>${t('yourName')}<input name="name" maxlength="60" value="${esc(state.me.name)}"></label>
    <label>${t('language')}<select name="lang">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" ${state.lang === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <fieldset><legend>${t('yourInterests')}</legend>${interestChips(state.me.interests)}</fieldset>
    <h3>${t('budgetAndReminders')}</h3>
    <div class="row2"><label>${t('yearBudgetLabel')}<input name="yearBudget" inputmode="decimal" value="${state.settings.yearBudget || ''}" placeholder="0"></label>
    <label>${t('currency')}<select name="currency">${CURRENCIES.map(c => `<option ${state.currency === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label></div>
    <label>${t('defaultRemind')}<select name="remindDays">${[3, 7, 14, 21, 30].map(n => `<option value="${n}" ${+state.settings.remindDays === n ? 'selected' : ''}>${t('nDaysBefore', { n })}</option>`).join('')}</select></label>
    ${'Notification' in window ? `<label class="switch"><input type="checkbox" name="notif" ${state.settings.notif && Notification.permission === 'granted' ? 'checked' : ''}><span>${t('notifications')}</span></label>` : ''}
    <p class="hint">${t('notifHint')}</p>
    <button type="button" class="btn ghost" data-action="exportIcs">${ic('smartphone', 16)}${t('addToPhoneCal')}</button>
    <h3>${t('security')}</h3>
    <p class="hint">${t('securityHint')}</p>
    <div class="row-btns">${locked ? `<button type="button" class="btn ghost" data-k="pin">${t('changePin')}</button><button type="button" class="btn ghost danger" data-k="unpin">${t('removePin')}</button>` : `<button type="button" class="btn ghost" data-k="pin">🔐 ${t('setPin')}</button>`}</div>
    <h3>${t('backup')}</h3>
    <div class="row-btns"><button type="button" class="btn ghost" data-k="export">⬇️ ${t('exportData')}</button><label class="btn ghost file-btn">⬆️ ${t('importData')}<input type="file" accept="application/json,.json" data-k="import" hidden></label></div>
    ${standalone ? '' : `<h3>${t('install')}</h3>${deferredInstall ? `<button type="button" class="btn ghost" data-k="install">${t('installBtn')}</button>` : `<p class="hint">${isIOS ? t('installIOS') : t('installOther')}</p>`}`}
    <div class="form-actions"><button type="button" class="btn ghost danger" data-k="wipe">${t('wipe')}</button><button class="btn primary">${t('save')}</button></div>
    <p class="hint center">Lutin v${VERSION} · ${t('madeOffline')}</p>
  </form>`, sh => {
    const f = sh.querySelector('form');
    const k = s => sh.querySelector(`[data-k=${s}]`);
    k('pin').onclick = pinSetup;
    if (k('unpin')) k('unpin').onclick = async () => { await removePin(); toast(t('pinRemoved')); settingsSheet(); };
    k('export').onclick = () => { download(`lutin-backup-${iso(new Date())}.json`, JSON.stringify(state, null, 1), 'application/json'); toast(t('exportDone')); };
    k('import').onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      try { const s = JSON.parse(await file.text()); if (!s || !Array.isArray(s.gifts)) throw 0; confirmSheet(t('confirmImport'), t('importData'), () => { state = migrate(s); commit(); closeSheet(); toast(t('restored')); }, settingsSheet); }
      catch { toast(t('badFile')); }
    };
    if (k('install')) k('install').onclick = async () => { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; closeSheet(); };
    k('wipe').onclick = () => confirmSheet(t('confirmWipe'), t('wipe'), () => { localStorage.removeItem(KEY); localStorage.removeItem(LOCKKEY); location.reload(); }, settingsSheet);
    f.onsubmit = async e => {
      e.preventDefault();
      state.me.name = clip(f.name.value, 60);
      state.me.interests = $$('input[name=interests]:checked', f).map(i => i.value);
      state.lang = f.lang.value; state.currency = f.currency.value;
      state.settings.yearBudget = num(f.yearBudget.value);
      state.settings.remindDays = +f.remindDays.value;
      if (f.notif) {
        if (f.notif.checked && Notification.permission !== 'granted') { const r = await Notification.requestPermission(); state.settings.notif = r === 'granted'; if (r !== 'granted') toast(t('notifDenied')); }
        else state.settings.notif = f.notif.checked;
      }
      commit(); closeSheet(); toast(t('saved')); checkNotifications();
    };
  });
}
function pinSetup() {
  openSheet(`<form class="form" novalidate><h2>${t('setPin')}</h2><p class="muted">${t('pinExplain')}</p>
    <label>${t('newPin')}<input name="a" type="password" inputmode="numeric" pattern="[0-9]*" minlength="4" maxlength="8" autocomplete="new-password"></label>
    <label>${t('confirmPin')}<input name="b" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="new-password"></label>
    <div class="warn" hidden></div>
    <div class="form-actions"><button type="button" class="btn ghost" data-k="back">${t('cancel')}</button><button class="btn primary">${t('activate')}</button></div></form>`, sh => {
    const f = sh.querySelector('form'), w = sh.querySelector('.warn');
    sh.querySelector('[data-k=back]').onclick = settingsSheet;
    f.onsubmit = async e => {
      e.preventDefault();
      const a = f.a.value, b = f.b.value;
      if (!/^\d{4,8}$/.test(a)) { w.hidden = false; w.textContent = t('pinFormat'); return; }
      if (a !== b) { w.hidden = false; w.textContent = t('pinMismatch'); return; }
      await setPin(a); toast(t('pinSet')); settingsSheet();
    };
  });
}
function showLock() {
  const el = $('#lock'); el.hidden = false; $('#app').hidden = true;
  el.innerHTML = `<form class="lock-box" novalidate><img src="/icons/icon-192.png" width="72" height="72" alt=""><h1>Lutin</h1><p>${t('enterPin')}</p>
    <input name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="current-password" aria-label="${t('enterPin')}" autofocus>
    <p class="lock-err" aria-live="polite"></p><button class="btn light">${t('unlock')}</button>
    <button type="button" class="link light" data-k="forgot">${t('forgotPin')}</button></form>`;
  const f = el.querySelector('form'), err = el.querySelector('.lock-err');
  f.onsubmit = async e => {
    e.preventDefault();
    const btn = f.querySelector('button'); btn.disabled = true;
    const ok = await unlock(f.pin.value);
    if (ok) { failedTries = 0; el.hidden = true; el.innerHTML = ''; start(); return; }
    failedTries++; f.pin.value = '';
    const wait = failedTries >= 5 ? Math.min(60, 2 ** (failedTries - 4)) : 0;
    err.textContent = wait ? t('pinWait', { n: wait }) : t('pinWrong');
    f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
    setTimeout(() => { btn.disabled = false; err.textContent = ''; }, wait * 1000 || 800);
  };
  el.querySelector('[data-k=forgot]').onclick = () => { if (confirm(t('confirmWipe'))) { localStorage.removeItem(KEY); localStorage.removeItem(LOCKKEY); location.reload(); } };
}
function onboarding() {
  openSheet(`<form class="form onboard" novalidate>
    <div class="ob-hero">${ic('gift', 34)}</div><h2>${t('welcome')}</h2><p class="muted">${t('welcomeText')}</p>
    <button class="link" type="button" data-guide>${t('guide')}</button>
    <div class="chips wrap center">${Object.entries(LANGS).map(([k, v]) => `<label class="chip-check"><input type="radio" name="lang" value="${k}" ${curLang() === k ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div>
    <label>${t('yourName')}<input name="name" maxlength="60" autocomplete="given-name"></label>
    <div class="row2"><label>${t('yearBudgetLabel')}<input name="yearBudget" inputmode="decimal" placeholder="0"></label>
    <label>${t('xmasBudget')}<input name="xmasBudget" inputmode="decimal" placeholder="0"></label></div>
    <ul class="ob-list"><li><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17"/><path d="M8 3v4M16 3v4"/></svg>${t('ob1')}</li><li><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="6" width="17" height="13" rx="2.5"/><path d="M3.5 10h17"/><circle cx="16" cy="14.5" r="1.1" fill="currentColor"/></svg>${t('ob2')}</li><li><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>${t('ob3')}</li><li><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/></svg>${t('ob4')}</li></ul>
    <button class="btn primary block">${t('start')}</button></form>`, sh => {
    const f = sh.querySelector('form');
    f.addEventListener('change', e => { if (e.target.name === 'lang') { state.lang = e.target.value; render(); onboarding(); } });
    f.onsubmit = e => {
      e.preventDefault();
      state.me.name = clip(f.name.value, 60);
      state.settings.yearBudget = num(f.yearBudget.value);
      const x = state.occasions.find(o => o.type === 'christmas'); if (x) x.budget = num(f.xmasBudget.value);
      state.onboarded = true; commit(); closeSheet();
    };
  });
}

/* ---------- actions ---------- */
const ACTIONS = {
  go: d => { if (d.route === route) return render(); route = d.route; closeSheet(); window.LutinMotion ? LutinMotion.swap(render) : render(); },
  seg: d => { ui[d.key] = d.val; render(); },
  fab: () => ({ home: () => giftForm(null), gifts: () => giftForm(null, ui.giftOcc !== 'all' && ui.giftOcc !== 'none' ? { occasionId: ui.giftOcc } : {}), calendar: () => occForm(null), people: () => personForm(null), wishes: () => wishForm(null, { ownerId: ui.wishTab === 'mine' ? 'me' : undefined }) }[route])(),
  newGift: d => giftForm(null, d.occ ? { occasionId: d.occ } : {}),
  editGift: d => { const sh = $('.sheet[data-person]'); giftForm(d.id, {}, sh ? (pid => () => openPerson(pid))(sh.dataset.person) : null); },
  cycleStatus: d => {
    const g = state.gifts.find(x => x.id === d.id); if (!g) return;
    g.status = STATUSES[(STATUSES.indexOf(g.status) + 1) % STATUSES.length];
    if (g.status === 'given' && !g.givenAt) g.givenAt = iso(new Date());
    stamped = g.id; commit(); toast(t('st_' + g.status));
    const sh = $('.sheet[data-person]'); if (sh) openPerson(sh.dataset.person);
  },
  setStatus: d => {
    const g = state.gifts.find(x => x.id === d.id); if (!g || g.status === d.st) return;
    g.status = d.st;
    if (g.status === 'given' && !g.givenAt) g.givenAt = iso(new Date());
    stamped = g.id; for (const o of allOccasions()) if (giftsForOcc(o).includes(g)) ui.heroG[o.id] = g.id; commit(); if (route !== 'home') toast(t('st_' + g.status));
  },
  heroGift: d => { ui.heroG[d.occ] = d.id; sceneMaj(true); },
  sceneVa: d => { if (+d.k !== LutinScene.k) return LutinScene.va(+d.k); const o = sceneOccs()[+d.k], m = o && sceneGift(o).m; if (o) giftForm(m ? m.id : null, m ? {} : { occasionId: o.id }); },
  filterOcc: d => { route = 'gifts'; ui.giftsTab = 'active'; ui.giftOcc = d.id; render(); },
  newOcc: d => occForm(null, { date: d.date }),
  editOcc: d => occForm(d.id),
  openPerson: d => openPerson(d.id),
  newPerson: () => personForm(null),
  newWish: d => wishForm(null, { ownerId: d.owner }),
  editWish: d => { const sh = $('.sheet[data-person]'); wishForm(d.id, {}, sh ? (pid => () => openPerson(pid))(sh.dataset.person) : null); },
  planWish: d => {
    const w = state.wishes.find(x => x.id === d.id); if (!w) return;
    const sh = $('.sheet[data-person]');
    giftForm(null, { title: w.title, price: w.price, link: w.link, personId: w.ownerId, occasionId: nextOccFor(w.ownerId)?.id || '', wishId: w.id }, sh ? () => openPerson(w.ownerId) : null);
  },
  recAdd: d => giftForm(null, { title: d.title, price: d.price, personId: d.pid, occasionId: nextOccFor(d.pid)?.id || '', wishId: d.wish || '' }, $('.sheet[data-person]') ? () => openPerson(d.pid) : null),
  shareWishes: d => shareSheet(d.owner),
  importHelp: () => openSheet(`<div class="form"><h2>${t('importList')}</h2><p>${t('importHelp')}</p></div>`),
  calDay: d => { ui.calSel = +d.d; render(); },
  calMove: d => { ui.calM += +d.dir; if (ui.calM < 0) { ui.calM = 11; ui.calY--; } if (ui.calM > 11) { ui.calM = 0; ui.calY++; } ui.calSel = null; render(); },
  exportIcs: () => exportIcs(),
  openSettings: () => settingsSheet(),
  closeSheet: () => closeSheet()
};

function bindGlobal() {
  document.addEventListener('click', e => {
    if (e.target.closest('a[href]')) return;
    const el = e.target.closest('[data-action]');
    if (!el || !ACTIONS[el.dataset.action]) return;
    e.preventDefault();
    ACTIONS[el.dataset.action](el.dataset, el);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeSheet();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-action]')) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('change', e => {
    if (e.target.dataset.actionChange === 'histPerson') { ui.histPerson = e.target.value; render(); }
  });
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
  window.addEventListener('hashchange', () => state && handleHash());
  const net = () => { const o = $('#offline'); if (o) o.hidden = navigator.onLine; };
  window.addEventListener('online', net); window.addEventListener('offline', net); net();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); writeNow(); }
    else if (localStorage.getItem(LOCKKEY) && state && Date.now() - hiddenAt > 120000) { state = null; cryptoKey = null; closeSheet(); showLock(); }
    else if (state) { render(); checkNotifications(); }
  });
  window.addEventListener('pagehide', () => writeNow());
}
function start() {
  $('#app').hidden = false;
  render();
  handleHash();
  if (!state.onboarded && !$('.sheet-wrap')) onboarding();
  else if (new URLSearchParams(location.search).get('new') === 'gift') { history.replaceState(null, '', '/'); giftForm(null); }
  checkNotifications();
}
function boot() {
  document.documentElement.lang = curLang();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  bindGlobal();
  if (localStorage.getItem(LOCKKEY)) return showLock();
  let s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
  state = migrate(s && !s.enc ? s : null);
  start();
}
boot();
