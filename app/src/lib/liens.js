// Liens entre les 3 applis santé (Effet placebo, Carence en fer, Combat le rhume).
// Module commun : copie identique dans les 3 dépôts (avec liens.json et liens.css). Le modifier partout à la fois.
// Source : /workspace/liens-sante/shared (repris du module du 13 déc. 2026, /workspace/liens-3-applis/shared).
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Vibration légère, seulement après un premier geste (Chrome la bloque avant et l’écrit dans la console).
export const buzz = () => { try { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; navigator.vibrate?.(10); } catch { /* non pris en charge */ } };
const typo = (s) => String(s).replace(/ ([;!?])/g, '\u202F$1').replace(/ ([:»])/g, '\u00A0$1').replace(/« /g, '«\u00A0');
export const esc = (s) => typo(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SVG = (p, s = 20) => '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>';
export const APP_ICON = {
  placebo: (s) => SVG('<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>', s),
  fer: (s) => SVG('<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7Z"/><path d="M9.5 15.5a2.5 2.5 0 0 0 2.5 2.5"/>', s),
  rhume: (s) => SVG('<path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/><path d="M12 11v6"/>', s),
};
const I = { x: '<path d="M18 6 6 18M6 6l12 12"/>', back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', go: '<path d="M5 12h14M13 6l6 6-6 6"/>', link: '<path d="M9 17H7A5 5 0 0 1 7 7h2M15 7h2a5 5 0 1 1 0 10h-2M8 12h8"/>', info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>', book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>', eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>' };

// liens.json : à la racine de l’appli. Vite remplace import.meta.env.BASE_URL au build ; sans build, chemin relatif à ce fichier (js/liens.js).
const LJ = import.meta.env?.BASE_URL ? import.meta.env.BASE_URL + 'liens.json' : '../liens.json';
let D = { applis: {}, etiquettes: {}, liens: [], pied: {} };
// Combat le rhume (Vite) fournit les données dans le paquet (globalThis.__LIENS__) : pas de requête avant le premier affichage.
if (globalThis.__LIENS__) D = globalThis.__LIENS__;
else try { const r = await fetch(new URL(LJ, import.meta.url)); if (r.ok) D = await r.json(); } catch { /* hors ligne sans cache : aucune section de liens */ }
export const DATA = D;
let APP = '', SLOT = '';
const ancres = (e) => e.ancres || [e.cible];

// URL d'une autre appli : chemin relatif à la racine sur le même site (GitHub Pages ou serveur local), sinon adresse complète.
function baseOf(app) { const a = D.applis[app]; if (!a) return '#'; return /(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname) ? a.chemin : a.base; }
export function urlTo(app, cible, retour) {
  const q = retour !== undefined ? '?de=' + APP + '&retour=' + encodeURIComponent(retour) : '';
  return baseOf(app) + '#/' + cible + q;
}
// Hash : #/<vue>/<élément>[/<sous-élément>][?de=<appli>&retour=<chemin>]  ou  ?lk=retour (retour depuis une autre appli)
export function parseHash(h = location.hash) {
  const s = h.replace(/^#\/?/, ''), i = s.indexOf('?');
  const path = i < 0 ? s : s.slice(0, i), params = new URLSearchParams(i < 0 ? '' : s.slice(i + 1));
  return { path, parts: path.split('/').filter(Boolean), params };
}
function sideOf(l, ancre) { if (l.a.app === APP && ancres(l.a).includes(ancre)) return ['a', 'b']; if (l.b.app === APP && ancres(l.b).includes(ancre)) return ['b', 'a']; return null; }
export function linksFor(ancre) { return D.liens.filter((l) => sideOf(l, ancre)); }

function chip(l, there, from) {
  const t = l[there], ap = D.applis[t.app];
  return '<li><button type="button" class="lk-chip" data-lk="' + l.id + '" data-lk-from="' + esc(from) + '" aria-haspopup="dialog"><span class="lk-ico lk-' + t.app + '">' + APP_ICON[t.app](22) + '</span><span class="lk-txt"><span class="lk-app">' + esc(ap.nom) + '</span><span class="lk-t">' + esc(t.court) + '</span></span><span class="lk-badge lk-' + l.etiquette + '">' + esc(D.etiquettes[l.etiquette]) + '</span></button></li>';
}
// Section « Liens avec les autres applis » pour un élément (chaîne vide s'il n'a aucun lien).
export function section(ancre) {
  const ls = linksFor(ancre); if (!ls.length) return '';
  return '<div class="lk-sec" data-lk-ancre="' + esc(ancre) + '"><p class="lk-h">' + SVG(I.link, 18) + '<span>' + esc('Liens avec les autres applis') + '</span></p><ul class="lk-list">' + ls.map((l) => chip(l, sideOf(l, ancre)[1], ancre)).join('') + '</ul></div>';
}
// Élément DOM prêt à insérer (applis sans framework).
export function sectionNode(ancre) { const h = section(ancre); if (!h) return null; const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; }
const countWith = (k) => D.liens.filter((l) => (l.a.app === APP && l.b.app === k) || (l.b.app === APP && l.a.app === k)).length;
// Pied « constellation » : les 3 applis reliées.
export function constellation(from = parseHash().path) {
  const others = Object.keys(D.applis).filter((k) => k !== APP); if (!others.length || !D.applis[APP]) return '';
  const pos = { [APP]: [60, 22] }; pos[others[0]] = [22, 88]; pos[others[1]] = [98, 88];
  const node = (k) => { const [x, y] = pos[k]; return '<g class="lk-node' + (k === APP ? ' lk-here' : '') + '"><circle cx="' + x + '" cy="' + y + '" r="15"/><g transform="translate(' + (x - 10) + ' ' + (y - 10) + ')">' + APP_ICON[k](20) + '</g></g>'; };
  return '<section class="lk-const" aria-labelledby="lk-const-h"><h2 id="lk-const-h" class="lk-const-h">' + esc(D.pied?.titre || 'Les 3 applis') + '</h2><p class="lk-const-p">' + esc(D.pied?.texte || '') + '</p>'
    + '<svg class="lk-const-svg" viewBox="0 0 120 110" aria-hidden="true"><path class="lk-edge" d="M60 22 22 88M60 22 98 88"/><path class="lk-edge lk-edge-far" d="M22 88h76"/>' + Object.keys(pos).map(node).join('') + '</svg>'
    + '<ul class="lk-const-list"><li class="lk-const-here">' + APP_ICON[APP](20) + '<span>' + esc('Tu es ici : ' + D.applis[APP].nom) + '</span></li>' + others.map((k) => '<li><button type="button" class="lk-chip lk-node-b" data-lk-app="' + k + '" data-lk-from="' + esc(from) + '" aria-haspopup="dialog"><span class="lk-ico lk-' + k + '">' + APP_ICON[k](22) + '</span><span class="lk-txt"><span class="lk-app">' + esc(D.applis[k].nom) + '</span><span class="lk-t">' + esc(countWith(k) + (countWith(k) > 1 ? ' liens' : ' lien') + ' avec cette appli') + '</span></span>' + SVG(I.go, 20) + '</button></li>').join('') + '</ul></section>';
}
export function constellationNode(from) { const h = constellation(from); if (!h) return null; const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; }
// Pied de page commun (court) : liens directs vers les 2 autres applis, sur chaque page.
export function piedApps(from = parseHash().path) {
  const others = Object.keys(D.applis).filter((k) => k !== APP); if (!others.length) return '';
  return '<nav class="lk-pied" aria-label="' + esc(D.pied?.titre || 'Les 3 applis') + '"><p class="lk-pied-h">' + esc(D.pied?.titre || 'Les 3 applis') + '</p><ul>' + others.map((k) => '<li><a href="' + esc(urlTo(k, '', from)) + '" data-lk-pied="' + k + '" data-lk-to="' + k + '"><span class="lk-ico lk-' + k + '">' + APP_ICON[k](18) + '</span><span>' + esc(D.applis[k].court) + '</span></a></li>').join('') + '</ul></nav>';
}
export function piedNode(from) { const h = piedApps(from); if (!h) return null; const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; }

// ---- Tiroir du bas des liens
let sheet, body, opener = null;
// Avis « hors ligne » sous le bouton « Ouvrir dans … » (caché tant qu’il n’est pas utile).
const OFF = '<p class="lk-off" role="status" hidden></p>';
function detailHTML(l, from, back) {
  const [h, t] = sideOf(l, from) || (l.a.app === APP ? ['a', 'b'] : ['b', 'a']), T = l[t], ap = D.applis[T.app];
  return (back ? '<button type="button" class="lk-back" data-lk-app="' + back + '" data-lk-from="' + esc(from) + '">' + SVG(I.back, 18) + '<span>' + esc('Tous les liens') + '</span></button>' : '')
    + '<p class="lk-eyebrow"><span class="lk-ico lk-' + T.app + '">' + APP_ICON[T.app](20) + '</span>' + esc(ap.nom) + '</p><h2 id="lk-t" class="lk-title">' + esc(T.court) + '</h2>'
    + '<p class="lk-meta"><span class="lk-badge lk-' + l.etiquette + '">' + esc(D.etiquettes[l.etiquette]) + '</span><span class="lk-from">' + esc('Depuis : ' + l[h].court) + '</span></p>'
    + '<h3 class="lk-h3">' + esc('Pourquoi ce lien ?') + '</h3><p class="lk-why">' + esc(l.raison) + '</p>'
    + (l.prudence ? '<p class="lk-care">' + SVG(I.info, 18) + '<span>' + esc(l.prudence) + '</span></p>' : '')
    + '<h3 class="lk-h3">' + esc(l.sources.length > 1 ? 'Sources' : 'Source') + '</h3><ul class="lk-src">' + l.sources.map((s) => '<li>' + SVG(I.book, 16) + (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.t) + '</a>' : '<span>' + esc(s.t) + '</span>') + '</li>').join('') + '</ul>'
    + '<a class="lk-go" data-lk-to="' + T.app + '" href="' + esc(urlTo(T.app, T.cible, from)) + '">' + APP_ICON[T.app](20) + '<span>' + esc('Ouvrir dans ' + ap.court) + '</span>' + SVG(I.go, 20) + '</a>' + OFF;
}
function listHTML(k, from) {
  const ls = D.liens.filter((l) => (l.a.app === APP && l.b.app === k) || (l.b.app === APP && l.a.app === k));
  return '<p class="lk-eyebrow"><span class="lk-ico lk-' + k + '">' + APP_ICON[k](20) + '</span>' + esc(D.pied?.titre || 'Les 3 applis') + '</p><h2 id="lk-t" class="lk-title">' + esc('Liens avec ' + D.applis[k].nom) + '</h2>'
    + '<ul class="lk-list">' + ls.map((l) => { const mine = l.a.app === APP ? 'a' : 'b', t = mine === 'a' ? 'b' : 'a'; return '<li><button type="button" class="lk-chip" data-lk="' + l.id + '" data-lk-list="' + k + '" data-lk-from="' + esc(l[mine].cible) + '"><span class="lk-ico lk-' + k + '">' + APP_ICON[k](22) + '</span><span class="lk-txt"><span class="lk-app">' + esc(l[mine].court) + '</span><span class="lk-t">' + esc('→ ' + l[t].court) + '</span></span><span class="lk-badge lk-' + l.etiquette + '">' + esc(D.etiquettes[l.etiquette]) + '</span></button></li>'; }).join('') + '</ul>'
    + '<a class="lk-go" data-lk-to="' + k + '" href="' + esc(urlTo(k, '', from)) + '">' + APP_ICON[k](20) + '<span>' + esc('Ouvrir ' + D.applis[k].nom) + '</span>' + SVG(I.go, 20) + '</a>' + OFF;
}
function show(html) {
  body.innerHTML = html; body.scrollTop = 0;
  const slot = document.querySelector(SLOT); if (slot) slot.style.visibility = body.querySelector('.lk-retour-in') ? 'hidden' : '';
  if (!sheet.open) { opener = document.activeElement; sheet.classList.remove('lk-leaving'); sheet.style.transform = ''; sheet.showModal(); buzz(); }
  else if (!reduced()) body.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' });
  sheet.querySelector('.lk-close').focus({ preventScroll: true });
}
export function openLink(id, from, back) { const l = D.liens.find((x) => x.id === id); if (l) show(detailHTML(l, from, back)); }
export function openList(k, from) { show(listHTML(k, from)); }
// Fiche en lecture seule dans le même tiroir (ex. Combat le rhume en Mode Combat). html : contenu déjà échappé par l’appelant (esc).
export function showCard(html) { show('<div class="lk-card">' + retourInline() + html + '</div>'); }
let closing = 0;
export function closeLinks() {
  if (!sheet?.open || closing) return;
  if (reduced()) { sheet.close(); return; }
  sheet.classList.add('lk-leaving'); sheet.style.transform = 'translateY(100%)';
  closing = setTimeout(() => { closing = 0; sheet.close(); sheet.classList.remove('lk-leaving'); sheet.style.transform = ''; }, 220);
}
function initSwipe() {
  let y0 = 0, t0 = 0, dy = 0, on = false, drag = false, fromTop = false;
  const start = (y, top) => { y0 = y; t0 = performance.now(); dy = 0; on = true; drag = false; fromTop = top; };
  const move = (y) => { if (!on) return false; dy = y - y0; if (!drag && dy > 8 && (fromTop || body.scrollTop <= 0)) { drag = true; sheet.classList.add('lk-drag'); } if (drag) { sheet.style.transform = 'translateY(' + Math.max(0, dy) + 'px)'; return true; } return false; };
  const end = () => { if (!on) return; on = false; sheet.classList.remove('lk-drag'); if (!drag) return; const v = dy / Math.max(1, performance.now() - t0); if (dy > 90 || (dy > 30 && v > 0.6)) closeLinks(); else sheet.style.transform = ''; drag = false; };
  for (const [el, top] of [[sheet.querySelector('.lk-top'), true], [body, false]]) {
    el.addEventListener('touchstart', (e) => { if (e.touches.length === 1 && !e.target.closest('.lk-close')) start(e.touches[0].clientY, top); else on = false; }, { passive: true });
    el.addEventListener('touchmove', (e) => { if (e.touches.length === 1 && move(e.touches[0].clientY) && e.cancelable) e.preventDefault(); }, { passive: false });
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  }
  const top = sheet.querySelector('.lk-top');
  top.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.target.closest('.lk-close')) return; start(e.clientY, true); top.setPointerCapture(e.pointerId); });
  top.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') move(e.clientY); });
  top.addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') end(); });
}

// ---- Pastille « ← Retour à … » : dans la barre du haut (collante), donc toujours visible, même après défilement.
const RKEY = 'liens.retour.' + location.pathname;
const readR = () => { try { const r = JSON.parse(sessionStorage.getItem(RKEY) || 'null'); return r && D.applis[r.de] && r.de !== APP ? r : null; } catch { return null; } };
const dropR = () => { try { sessionStorage.removeItem(RKEY); } catch { /* rien */ } };
const backHref = (r) => baseOf(r.de) + '#/' + r.retour + (r.retour.includes('?') ? '&' : '?') + 'lk=retour';
function slotH() { const s = document.querySelector(SLOT); document.documentElement.style.setProperty('--lk-slot-h', (s && s.firstElementChild ? s.offsetHeight : 0) + 'px'); }
function renderRetour() {
  const slot = document.querySelector(SLOT), r = readR();
  if (!slot) return;
  if (!r) { slot.replaceChildren(); slotH(); return; }
  slot.innerHTML = '<div class="lk-retour"><a class="lk-retour-a" href="' + esc(backHref(r)) + '">' + SVG(I.back, 18) + '<span class="lk-ico lk-' + r.de + '">' + APP_ICON[r.de](18) + '</span><span>' + esc('Retour à ' + D.applis[r.de].court) + '</span></a><button type="button" class="lk-retour-x" aria-label="' + esc('Masquer le retour') + '">' + SVG(I.x, 18) + '</button></div>';
  slot.querySelector('.lk-retour-x').onclick = () => { dropR(); slot.replaceChildren(); slotH(); buzz(); };
  slot.querySelector('.lk-retour-a').onclick = () => { buzz(); dropR(); };
  slotH();
}
// Pastille de retour dans le flux (fiche en lecture seule ouverte dans le tiroir modal : la barre est alors inerte derrière).
export function retourInline() {
  const r = readR(); if (!r) return '';
  return '<div class="lk-retour lk-retour-in"><a class="lk-retour-a" href="' + esc(backHref(r)) + '">' + SVG(I.back, 18) + '<span class="lk-ico lk-' + r.de + '">' + APP_ICON[r.de](18) + '</span><span>' + esc('Retour à ' + D.applis[r.de].court) + '</span></a></div>';
}
// À appeler à chaque changement de hash : mémorise ?de=…&retour=… et affiche la pastille.
export function noteRetour() {
  const { params } = parseHash();
  if (params.get('de') && D.applis[params.get('de')] && params.get('de') !== APP) { try { sessionStorage.setItem(RKEY, JSON.stringify({ de: params.get('de'), retour: params.get('retour') || '' })); } catch { /* rien */ } }
  renderRetour();
}
// Mise en évidence d'un élément atteint par lien profond.
const topOf = () => { let b = 0; for (const h of document.querySelectorAll('header, .bar, ' + (SLOT || '#lk-retour-slot'))) { const cs = getComputedStyle(h); if (cs.position === 'sticky' || cs.position === 'fixed') { const r = h.getBoundingClientRect(); if (r.top <= 1 && r.bottom > b) b = r.bottom; } } return Math.min(b, innerHeight * 0.65); };
let settle = 0;
function keepInView(el) {
  clearInterval(settle); let n = 0, user = false;
  const stop = () => { user = true; };
  addEventListener('wheel', stop, { once: true, passive: true }); addEventListener('touchstart', stop, { once: true, passive: true }); addEventListener('keydown', stop, { once: true });
  settle = setInterval(() => {
    if (user || !el.isConnected || ++n > 12) { clearInterval(settle); return; }
    const r = el.getBoundingClientRect(), t = topOf();
    const want = r.height > innerHeight - t - 24 ? t + 12 : Math.max(t + 12, (innerHeight + t - r.height) / 2);
    if (r.top < t || r.top > innerHeight - Math.min(r.height, 80) - 16) scrollBy({ top: r.top - want, behavior: 'auto' });
  }, 160);
}
export function highlight(el) {
  if (!el) return false;
  const t = topOf(), r0 = el.getBoundingClientRect();
  const tall = r0.height > (innerHeight - t) * 0.7;
  const want = tall ? t + 12 : Math.max(t + 12, (innerHeight + t - r0.height) / 2);
  scrollBy({ top: r0.top - want, behavior: reduced() ? 'auto' : 'smooth' });
  setTimeout(() => keepInView(el), reduced() ? 0 : 450);
  el.classList.remove('lk-hl'); void el.offsetWidth; el.classList.add('lk-hl');
  setTimeout(() => el.classList.remove('lk-hl'), 2400);
  return true;
}
// Retour depuis une autre appli (?lk=retour) : montre la section de liens de l’élément d’origine. Renvoie true si traité.
export function arrive() {
  const { path, params } = parseHash();
  if (params.get('lk') !== 'retour') return false;
  const el = [...document.querySelectorAll('.lk-sec[data-lk-ancre]')].find((e) => e.dataset.lkAncre === path && e.getClientRects().length);
  return highlight(el);
}

// ---- Hors ligne : ne jamais envoyer vers une appli jamais ouverte (sinon page d’erreur du navigateur).
// Les 3 applis sont sur le même site : les caches des autres applis sont visibles d’ici (caches.match).
async function cachedApp(app) {
  if (!('caches' in window)) return false;
  try { const p = new URL(baseOf(app), location.href).pathname; return !!(await caches.match(p, { ignoreSearch: true }) || await caches.match(p + 'index.html', { ignoreSearch: true })); } catch { return false; }
}
// En ligne mais sans réseau réel (wifi sans Internet) : petite vérification avant de partir.
async function reachable(href) {
  if (navigator.onLine === false) return false;
  try { await fetch(href.split('#')[0], { method: 'HEAD', mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout?.(3000) }); return true; } catch { return false; }
}
function offNotice(a, app) {
  const msg = 'Hors ligne : ouvre ' + D.applis[app].court + ' une fois avec Internet pour l’avoir aussi hors ligne. Ce lien marchera ensuite sans réseau.';
  const box = a.closest('.lk-body') && a.parentElement.querySelector('.lk-off');
  if (box) { box.innerHTML = SVG(I.info, 18) + '<span>' + esc(msg) + '</span>'; box.hidden = false; buzz(); return; }
  show('<p class="lk-eyebrow"><span class="lk-ico lk-' + app + '">' + APP_ICON[app](20) + '</span>' + esc(D.applis[app].nom) + '</p><h2 id="lk-t" class="lk-title">' + esc('Pas de connexion') + '</h2><p class="lk-off">' + SVG(I.info, 18) + '<span>' + esc(msg) + '</span></p>');
}
let going = false;
function offlineGuard(e) {
  const a = e.target.closest('a[data-lk-to]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || going) return;
  e.preventDefault();
  const app = a.dataset.lkTo, href = a.href;
  going = true;
  cachedApp(app).then((c) => c || reachable(href)).then((ok) => { going = false; if (ok) location.href = href; else offNotice(a, app); }, () => { going = false; location.href = href; });
}

// Appli courante, à fixer avant le premier rendu (React rend avant initLiens, appelé dans un effet).
export function setApp(app) { APP = app; }
export function initLiens({ app, slot = '#lk-retour-slot' }) {
  APP = app; SLOT = slot;
  sheet = document.createElement('dialog'); sheet.className = 'lk-sheet'; sheet.id = 'lk-sheet'; sheet.setAttribute('aria-labelledby', 'lk-t');
  sheet.innerHTML = '<div class="lk-top"><span class="lk-grip" aria-hidden="true"></span><button type="button" class="lk-close" aria-label="Fermer">' + SVG(I.x, 22) + '</button></div><div class="lk-body"></div>';
  document.body.append(sheet); body = sheet.querySelector('.lk-body');
  sheet.querySelector('.lk-close').addEventListener('click', closeLinks);
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); closeLinks(); });
  sheet.addEventListener('click', (e) => { if (e.target === sheet) closeLinks(); if (e.target.closest('a[href^="#"]')) closeLinks(); });
  sheet.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
  sheet.addEventListener('close', () => { const slot = document.querySelector(SLOT); if (slot) slot.style.visibility = ''; if (opener && opener.isConnected) opener.focus({ preventScroll: true }); opener = null; });
  initSwipe();
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lk], [data-lk-app]'); if (!b) return;
    e.stopPropagation();
    if (b.dataset.lk) openLink(b.dataset.lk, b.dataset.lkFrom || '', b.dataset.lkList || ''); else openList(b.dataset.lkApp, b.dataset.lkFrom || '');
  }, true);
  document.addEventListener('click', offlineGuard);
  addEventListener('resize', slotH);
  noteRetour();
}
