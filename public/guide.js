window.GUIDE_CONF = {slot:".top-actions",
before:"[data-action=openSettings]",
store:"local",
t:{
 "fr": {
  "title": "Lutin, tes cadeaux sans oubli",
  "what": "Lutin garde tes idées cadeaux, tes budgets et les dates importantes au même endroit, pour Noël et toute l’année.",
  "steps": [
   "Ajoute tes proches : leurs anniversaires arrivent dans l’agenda.",
   "Note une idée dès qu’elle te vient, avec son prix. Touche son statut quand tu l’achètes, l’emballes, l’offres.",
   "Dans « Envies », partage ta liste avec un simple lien."
  ],
  "note": "Tout reste sur ton téléphone. Pense à exporter une sauvegarde dans Réglages."
 },
 "en": {
  "title": "Lutin, no gift forgotten",
  "what": "Lutin keeps your gift ideas, budgets and important dates in one place, for Christmas and all year round.",
  "steps": [
   "Add your people: their birthdays go into the calendar.",
   "Note an idea as soon as you have it, with its price. Tap its status when you buy, wrap or give it.",
   "In “Wishlists”, share your list with a simple link."
  ],
  "note": "Everything stays on your phone. Remember to export a backup in Settings."
 },
 "de": {
  "title": "Lutin, kein Geschenk vergessen",
  "what": "Lutin sammelt deine Geschenkideen, Budgets und wichtigen Termine an einem Ort.",
  "steps": [
   "Füge deine Liebsten hinzu: Ihre Geburtstage landen im Kalender.",
   "Notiere eine Idee sofort, mit Preis. Tippe auf den Status, wenn du sie kaufst, einpackst oder verschenkst.",
   "Teile deine Wunschliste mit einem einfachen Link."
  ],
  "note": "Alles bleibt auf deinem Handy. Exportiere ab und zu eine Sicherung in den Einstellungen."
 },
 "es": {
  "title": "Lutin, ningún regalo olvidado",
  "what": "Lutin guarda tus ideas de regalo, tus presupuestos y las fechas importantes en un solo lugar.",
  "steps": [
   "Añade a tus seres queridos: sus cumpleaños llegan a la agenda.",
   "Anota una idea en cuanto la tengas, con su precio. Toca su estado al comprarla, envolverla o regalarla.",
   "En «Deseos», comparte tu lista con un enlace."
  ],
  "note": "Todo se queda en tu teléfono. Recuerda exportar una copia en Ajustes."
 },
 "pt": {
  "title": "Lutin, nenhum presente esquecido",
  "what": "O Lutin guarda suas ideias de presente, orçamentos e datas importantes em um só lugar.",
  "steps": [
   "Adicione as pessoas próximas: os aniversários entram na agenda.",
   "Anote uma ideia assim que ela surgir, com o preço. Toque no status ao comprar, embrulhar ou entregar.",
   "Compartilhe sua lista de desejos com um simples link."
  ],
  "note": "Tudo fica no seu telefone. Lembre-se de exportar um backup nos ajustes."
 }
}};
/* Guide de l'appli : à quoi ça sert, comment ça marche, comment la mettre sur l'écran d'accueil.
   Ouvert par le bouton « ? », par tout élément [data-guide], et une fois à la première visite si auto est vrai. */
(function () {
  'use strict';
  var C = window.GUIDE_CONF, KEY = 'guide-vu', ua = navigator.userAgent, prompt = null, dlg = null, back = null;
  var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/.test(ua);
  var inApp = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Snapchat|LinkedInApp|Line\//.test(ua);
  var iosOther = ios && /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo/.test(ua);
  var installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  var T = {
    fr: { open: 'À quoi ça sert, comment ça marche', how: 'Comment ça marche', home: 'La mettre sur ton écran d’accueil', homeV: 'La mettre sur votre écran d’accueil', done: 'C’est déjà fait : tu utilises l’appli installée.', go: 'C’est parti', goV: 'Commencer', close: 'Fermer', install: 'Installer l’appli', copy: 'Copier le lien', copied: 'Lien copié', others: 'Autre appareil', iph: 'iPhone, iPad (Safari)', and: 'Android (Chrome)', pc: 'Ordinateur',
      app: ['Tu es dans le navigateur d’une autre appli, qui ne permet pas l’installation.', 'Copie le lien, puis ouvre-le dans Safari (iPhone) ou Chrome (Android).'],
      appV: ['Vous êtes dans le navigateur d’une autre appli, qui ne permet pas l’installation.', 'Copiez le lien, puis ouvrez-le dans Safari (iPhone) ou Chrome (Android).'],
      ios: ['Touche les trois points •••, à côté de l’adresse, puis « Partager ». Si tu vois déjà le carré avec une flèche vers le haut, touche-le.', 'Fais défiler et touche « Sur l’écran d’accueil ».', 'Touche « Ajouter ». L’icône apparaît parmi tes applis.'],
      iosV: ['Touchez les trois points •••, à côté de l’adresse, puis « Partager ». Si vous voyez déjà le carré avec une flèche vers le haut, touchez-le.', 'Faites défiler et touchez « Sur l’écran d’accueil ».', 'Touchez « Ajouter ». L’icône apparaît parmi vos applis.'],
      ioc: ['Touche le bouton Partager (carré avec une flèche vers le haut).', 'Fais défiler et touche « Sur l’écran d’accueil ». S’il n’y est pas, ouvre ce lien dans Safari.', 'Touche « Ajouter ».'],
      iocV: ['Touchez le bouton Partager (carré avec une flèche vers le haut).', 'Faites défiler et touchez « Sur l’écran d’accueil ». S’il n’y est pas, ouvrez ce lien dans Safari.', 'Touchez « Ajouter ».'],
      android: ['Touche les trois points ⋮ en haut à droite de Chrome.', 'Touche « Ajouter à l’écran d’accueil ».', 'Choisis « Installer ».'],
      androidV: ['Touchez les trois points ⋮ en haut à droite de Chrome.', 'Touchez « Ajouter à l’écran d’accueil ».', 'Choisissez « Installer ».'],
      desk: ['Chrome ou Edge : clique sur l’icône d’installation, à droite de l’adresse. Safari sur Mac : menu Fichier, puis « Ajouter au Dock ».'],
      deskV: ['Chrome ou Edge : cliquez sur l’icône d’installation, à droite de l’adresse. Safari sur Mac : menu Fichier, puis « Ajouter au Dock ».'],
      local: 'Fais-le avant de commencer : sur iPhone, l’appli installée démarre vide, sans ce que tu as déjà saisi dans Safari.', localV: 'À faire avant de commencer : sur iPhone, l’appli installée démarre vide.', account: 'Tu te connecteras une fois dans l’appli installée, et tu retrouveras tout ton compte.' },
    en: { open: 'What it’s for, how it works', how: 'How it works', home: 'Put it on your home screen', done: 'Already done: you’re using the installed app.', go: 'Let’s go', close: 'Close', install: 'Install the app', copy: 'Copy the link', copied: 'Link copied', others: 'Another device', iph: 'iPhone, iPad (Safari)', and: 'Android (Chrome)', pc: 'Computer',
      app: ['You’re in another app’s browser, which can’t install apps.', 'Copy the link, then open it in Safari (iPhone) or Chrome (Android).'],
      ios: ['Tap the three dots •••, next to the address, then “Share”. If you already see the square with an upward arrow, tap that.', 'Scroll and tap “Add to Home Screen”.', 'Tap “Add”. The icon appears with your apps.'],
      ioc: ['Tap the Share button (square with an upward arrow).', 'Scroll and tap “Add to Home Screen”. If it isn’t there, open this link in Safari.', 'Tap “Add”.'],
      android: ['Tap the three dots ⋮ at the top right of Chrome.', 'Tap “Add to Home screen”.', 'Choose “Install”.'],
      desk: ['Chrome or Edge: click the install icon at the right of the address bar. Safari on Mac: File menu, then “Add to Dock”.'],
      local: 'Do this before you start: on iPhone, the installed app starts empty, without what you already entered in Safari.', account: 'You’ll sign in once in the installed app and find everything in your account.' },
    de: {"open": "Wofür es ist und wie es funktioniert", "how": "So funktioniert es", "home": "Auf deinen Startbildschirm legen", "done": "Schon erledigt: Du nutzt die installierte App.", "go": "Los geht’s", "close": "Schließen", "install": "App installieren", "copy": "Link kopieren", "copied": "Link kopiert", "others": "Anderes Gerät", "iph": "iPhone, iPad (Safari)", "and": "Android (Chrome)", "pc": "Computer", "app": ["Du bist im Browser einer anderen App, dort geht die Installation nicht.", "Kopiere den Link und öffne ihn in Safari (iPhone) oder Chrome (Android)."], "ios": ["Tippe auf die drei Punkte ••• neben der Adresse, dann auf „Teilen“. Siehst du schon das Quadrat mit Pfeil nach oben, tippe darauf.", "Scrolle und tippe auf „Zum Home-Bildschirm“.", "Tippe auf „Hinzufügen“."], "ioc": ["Tippe auf Teilen (Quadrat mit Pfeil nach oben).", "Scrolle und tippe auf „Zum Home-Bildschirm“. Fehlt der Eintrag, öffne den Link in Safari.", "Tippe auf „Hinzufügen“."], "android": ["Tippe in Chrome oben rechts auf die drei Punkte ⋮.", "Tippe auf „Zum Startbildschirm hinzufügen“.", "Wähle „Installieren“."], "desk": ["Chrome oder Edge: Klicke rechts in der Adressleiste auf das Installationssymbol. Safari am Mac: Menü Ablage, „Zum Dock hinzufügen“."], "local": "Am besten vor dem Start: Auf dem iPhone beginnt die installierte App leer.", "account": "In der installierten App meldest du dich einmal an und findest dein Konto wieder."},
    es: {"open": "Para qué sirve y cómo funciona", "how": "Cómo funciona", "home": "Ponla en tu pantalla de inicio", "done": "Ya está: usas la app instalada.", "go": "Vamos", "close": "Cerrar", "install": "Instalar la app", "copy": "Copiar el enlace", "copied": "Enlace copiado", "others": "Otro dispositivo", "iph": "iPhone, iPad (Safari)", "and": "Android (Chrome)", "pc": "Ordenador", "app": ["Estás en el navegador de otra app, que no permite instalar.", "Copia el enlace y ábrelo en Safari (iPhone) o Chrome (Android)."], "ios": ["Toca los tres puntos •••, junto a la dirección, y luego «Compartir». Si ya ves el cuadrado con una flecha hacia arriba, tócalo.", "Desplázate y toca «Añadir a pantalla de inicio».", "Toca «Añadir»."], "ioc": ["Toca el botón Compartir (cuadrado con una flecha hacia arriba).", "Desplázate y toca «Añadir a pantalla de inicio». Si no aparece, abre este enlace en Safari.", "Toca «Añadir»."], "android": ["Toca los tres puntos ⋮ arriba a la derecha en Chrome.", "Toca «Añadir a pantalla de inicio».", "Elige «Instalar»."], "desk": ["Chrome o Edge: haz clic en el icono de instalación, a la derecha de la dirección. Safari en Mac: menú Archivo, «Añadir al Dock»."], "local": "Hazlo antes de empezar: en iPhone, la app instalada empieza vacía.", "account": "Entrarás una vez en la app instalada y encontrarás tu cuenta."},
    pt: {"open": "Para que serve e como funciona", "how": "Como funciona", "home": "Coloque na sua tela de início", "done": "Já está feito: você usa o app instalado.", "go": "Vamos lá", "close": "Fechar", "install": "Instalar o app", "copy": "Copiar o link", "copied": "Link copiado", "others": "Outro aparelho", "iph": "iPhone, iPad (Safari)", "and": "Android (Chrome)", "pc": "Computador", "app": ["Você está no navegador de outro app, que não permite instalar.", "Copie o link e abra no Safari (iPhone) ou no Chrome (Android)."], "ios": ["Toque nos três pontos •••, ao lado do endereço, e depois em “Compartilhar”. Se já vir o quadrado com uma seta para cima, toque nele.", "Role e toque em “Adicionar à Tela de Início”.", "Toque em “Adicionar”."], "ioc": ["Toque em Compartilhar (quadrado com uma seta para cima).", "Role e toque em “Adicionar à Tela de Início”. Se não aparecer, abra este link no Safari.", "Toque em “Adicionar”."], "android": ["Toque nos três pontos ⋮ no canto superior direito do Chrome.", "Toque em “Adicionar à tela inicial”.", "Escolha “Instalar”."], "desk": ["Chrome ou Edge: clique no ícone de instalação à direita do endereço. Safari no Mac: menu Arquivo, “Adicionar ao Dock”."], "local": "Faça isso antes de começar: no iPhone, o app instalado começa vazio.", "account": "Você entrará uma vez no app instalado e encontrará sua conta."}
  };
  function lang() { var l = (typeof C.lang === 'function' ? C.lang() : document.documentElement.lang) || 'fr'; l = l.slice(0, 2); return T[l] && C.t[l] ? l : (C.t.en && l !== 'fr' ? 'en' : 'fr'); }
  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function list(items) { var o = el('ol', 'gd-steps'); items.forEach(function (x) { o.appendChild(el('li', '', x)); }); return o; }
  function build() {
    var l = lang(), t = T[l], c = C.t[l], v = function (k) { return C.vous && l === 'fr' && t[k + 'V'] || t[k]; };
    if (!dlg) {
      dlg = el('dialog', 'gd no-i18n'); dlg.setAttribute('translate', 'no'); dlg.setAttribute('data-nt', '1'); dlg.setAttribute('aria-labelledby', 'gd-t');
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener('close', function () { mark(); if (back && back.focus) back.focus(); });
      document.body.appendChild(dlg);
    }
    dlg.textContent = ''; dlg.lang = l;
    var box = el('div', 'gd-in');
    var x = el('button', 'gd-x', '×'); x.type = 'button'; x.setAttribute('aria-label', t.close); x.onclick = function () { dlg.close(); };
    var h = el('h2', 'gd-t', c.title); h.id = 'gd-t'; h.tabIndex = -1;
    box.append(x, h, el('p', 'gd-lead', c.what));
    box.append(el('h3', '', t.how), list(c.steps));
    if (c.note) box.append(el('p', 'gd-note', c.note));
    var s = el('section', 'gd-home'); s.append(el('h3', '', v('home')));
    if (installed) s.append(el('p', '', t.done));
    else {
      var main = inApp ? 'app' : ios ? (iosOther ? 'ioc' : 'ios') : android ? 'android' : 'desk';
      if (prompt) { var b = el('button', 'gd-b', t.install); b.type = 'button'; b.onclick = function () { var p = prompt; prompt = null; p.prompt(); p.userChoice.then(function (r) { if (r.outcome === 'accepted') dlg.close(); else { build(); } }); }; s.append(b); }
      else s.append(main === 'desk' ? el('p', '', v('desk')[0]) : list(v(main)));
      if (C.store && ios) s.append(el('p', 'gd-note', C.store === 'local' ? v('local') : t.account));
      if (inApp || main === 'desk') { var k = el('button', 'gd-b gd-b2', t.copy); k.type = 'button'; k.onclick = function () { copy(k, t); }; s.append(k); }
      var d = el('details', 'gd-more'); d.append(el('summary', '', t.others));
      [['ios', t.iph], ['android', t.and], ['desk', t.pc]].forEach(function (p) { if (p[0] === main) return; d.append(el('h4', '', p[1])); d.append(p[0] === 'desk' ? el('p', '', v('desk')[0]) : list(v(p[0]))); });
      s.append(d);
    }
    box.append(s);
    var f = el('div', 'gd-foot'), g = el('button', 'gd-b', v('go')); g.type = 'button'; g.onclick = function () { dlg.close(); }; f.append(g);
    dlg.append(box, f);
  }
  function copy(b, t) {
    var u = location.origin + (C.path || '/');
    var ok = function () { b.textContent = t.copied; setTimeout(function () { b.textContent = t.copy; }, 1800); };
    var alt = function () { var i = el('input', 'gd-url'); i.value = u; i.readOnly = true; b.after(i); i.focus(); i.select(); };
    try { navigator.clipboard.writeText(u).then(ok, alt); } catch (e) { alt(); }
  }
  function mark() { try { localStorage.setItem(KEY, '1'); } catch (e) {} }
  function seen() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return true; } }
  function open() { if (dlg && dlg.open) return; back = document.activeElement; build(); dlg.showModal(); dlg.scrollTop = 0; var h = dlg.querySelector('.gd-t'); if (h) h.focus({ preventScroll: true }); }
  function button() {
    if (document.querySelector('.gd-btn')) return;
    var slot = document.querySelector(C.slot); if (!slot) return;
    var b = el('button', 'gd-btn' + (C.label ? ' gd-long' : ''), C.label ? C.label[lang()] || C.label.fr : '?'); b.type = 'button';
    if (!C.label) b.setAttribute('aria-label', T[lang()].open); b.title = T[lang()].open; b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('data-guide', ''); b.setAttribute('translate', 'no');
    var before = C.before && slot.querySelector(C.before);
    if (before) before.parentNode.insertBefore(b, before); else slot.appendChild(b);
  }
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); prompt = e; if (dlg && dlg.open) build(); });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-guide]'); if (b) { e.preventDefault(); e.stopPropagation(); open(); } }, true);
  function start() {
    button();
    new MutationObserver(function () { button(); }).observe(document.body, { childList: true, subtree: true });
    if (C.auto && !seen() && !installed && (typeof C.auto !== 'function' || C.auto())) setTimeout(function () { if (!document.querySelector('dialog[open]')) open(); }, 700);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.ouvrirGuide = open;
})();
