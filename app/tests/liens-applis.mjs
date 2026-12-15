// E2E des liens entre les 3 applis santé. Usage : node tests/liens-applis.mjs [RACINE]
// RACINE : dossier qui sert les 3 applis côte à côte (défaut http://127.0.0.1:38795/ = /workspace/apps/liens-sante servi en http), ou https://passcool17.github.io/
// Même fichier dans les 3 dépôts. Vérifie : chaque lien dans les deux sens (chaque ancre), tiroir (titre, vibration, source, Ouvrir dans…), arrivée sur l’élément exact,
// pastille « Retour à … » dans la barre du haut (visible et touchable même après défilement), retour sur la section de liens d’origine,
// Combat le rhume en Mode Combat / Enfant (fiche en lecture seule, localStorage identique octet pour octet), pied commun et constellation,
// fermeture du tiroir (bouton, Échap, glisser), clair et sombre à 412x915, mouvement réduit, 0 erreur console, 0 requête externe, 0 débordement,
// hors ligne (service workers actifs) : chaque lien dans les deux sens et le retour.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const ROOT = (process.argv.find((a) => /^https?:/.test(a)) || 'http://127.0.0.1:38795/').replace(/\/?$/, '/');
const LIVE = ROOT.includes('github.io');
const SHOTS = process.env.SHOTS || '/workspace/liens-sante/shots/' + (LIVE ? 'live' : 'local');
fs.mkdirSync(SHOTS, { recursive: true });
const P = { placebo: 'effet-placebo/', fer: 'carence-en-fer/', rhume: 'combat-le-rhume/' };
const D = await (await fetch(ROOT + P.placebo + 'liens.json', { cache: 'no-store' })).json();
for (const k of Object.keys(P)) { const d2 = await (await fetch(ROOT + P[k] + 'liens.json', { cache: 'no-store' })).text(); if (d2 !== JSON.stringify(D, null, 2) + '\n') console.log('  ! liens.json de ' + k + ' différent de celui d’Effet placebo'); }
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const N = (s) => (s || '').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
async function ctxFor(scheme = 'light', opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-CA', colorScheme: scheme, serviceWorkers: 'block', reducedMotion: opts.reduced ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(() => { window.__buzz = 0; Object.defineProperty(navigator, 'vibrate', { configurable: true, value: () => { window.__buzz++; return true; } }); });
  if (opts.prefs) await ctx.addInitScript((v) => { if (location.pathname.includes('combat-le-rhume') && !sessionStorage.getItem('__seeded')) { localStorage.setItem('remedes-naturels-prefs-v1', v); sessionStorage.setItem('__seeded', '1'); } }, opts.prefs);
  const page = await ctx.newPage(); page.errs = [];
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/registration blocked by Playwright/.test(m.text())) page.errs.push(m.type() + ' ' + m.text()); });
  page.on('pageerror', (e) => page.errs.push('PAGEERROR ' + e.message));
  page.on('response', (r) => { if (r.status() >= 400) page.errs.push('HTTP ' + r.status() + ' ' + r.url()); });
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(ROOT) && !u.startsWith('data:') && !u.startsWith('blob:')) page.errs.push('EXTERNAL ' + u); });
  return { ctx, page };
}
const hashOf = (app, an) => an;
async function ready(page, app) {
  if (app === 'rhume') await page.waitForSelector('#lk-retour-slot', { state: 'attached', timeout: 15000 }); else await page.waitForSelector('#h1', { timeout: 15000 });
  await page.waitForTimeout(app === 'rhume' ? 1300 : 700);
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const inView = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); const top = document.querySelector('header')?.getBoundingClientRect().bottom || 0; return r.height > 0 && r.top < innerHeight - 60 && r.bottom > top; }, sel);
function targetSel(app, cible) {
  const p = cible.split('/');
  if (app === 'placebo') return p[2] ? '#el-' + p[2] : p[0] === 'lexique' ? '#lex-' + p[1] : '#h1';
  if (app === 'fer') return p[2] ? '#sig-' + p[2] : '#h1';
  if (p[0] === 'references') return p[1] ? '#ref-' + p[1] : '[data-clr="references"] h1';
  if (p[0] === 'symptomes') return '#symptome-' + p[1];
  if (p[0] === 'remedes') return '#remede-' + p[1];
  return 'main';
}
const ancres = (e) => e.ancres || [e.cible];
const runs = [];
for (const l of D.liens) for (const [h, t] of [['a', 'b'], ['b', 'a']]) for (const an of ancres(l[h])) runs.push({ l, h, t, an });
console.log('Racine : ' + ROOT + ' · parcours : ' + runs.length + ' (' + D.liens.length + ' liens dans liens.json)');
const shot = {};
for (const { l, h, t, an } of runs) {
  const { ctx, page } = await ctxFor();
  const H = l[h], T = l[t], tag = l.id + ' ' + H.app + ':' + an + ' -> ' + T.app;
  try {
    await page.goto(ROOT + P[H.app] + '#/' + hashOf(H.app, an)); await ready(page, H.app);
    const chip = page.locator('.lk-chip[data-lk="' + l.id + '"][data-lk-from="' + an + '"]').first();
    ok(await chip.count() === 1, tag + ' : puce présente');
    if (!(await chip.count())) { await ctx.close(); continue; }
    await chip.scrollIntoViewIfNeeded(); ok(await chip.isVisible(), tag + ' : puce visible');
    if (!shot[H.app + 'sec']) { await chip.evaluate((e) => e.closest('.lk-sec').scrollIntoView({ block: 'center' })); await page.waitForTimeout(250); await page.screenshot({ path: SHOTS + '/' + H.app + '-section.png' }); shot[H.app + 'sec'] = 1; }
    const b0 = await page.evaluate(() => window.__buzz);
    await chip.click(); await page.waitForTimeout(550);
    ok(await page.evaluate(() => document.getElementById('lk-sheet').open), tag + ' : tiroir ouvert');
    ok(await page.evaluate((b) => window.__buzz > b, b0), tag + ' : vibration légère');
    ok(N(await page.locator('#lk-t').textContent()) === N(T.court), tag + ' : titre du tiroir « ' + N(await page.locator('#lk-t').textContent()) + ' »');
    ok(N(await page.locator('#lk-sheet .lk-why').textContent()) === N(l.raison), tag + ' : raison');
    ok(await page.locator('#lk-sheet .lk-src a').count() === l.sources.length, tag + ' : ' + l.sources.length + ' sources');
    ok(N(await page.locator('#lk-sheet .lk-badge').first().textContent()) === N(D.etiquettes[l.etiquette]), tag + ' : étiquette');
    const go = page.locator('#lk-sheet .lk-go');
    ok(N(await go.textContent()).startsWith('Ouvrir dans'), tag + ' : bouton « Ouvrir dans … »');
    const href = await go.getAttribute('href');
    ok(href.includes('#/' + T.cible + '?de=' + H.app + '&retour=' + encodeURIComponent(an)), tag + ' : href ' + href);
    if (!shot[H.app + 'sheet']) { await page.screenshot({ path: SHOTS + '/' + H.app + '-tiroir.png' }); shot[H.app + 'sheet'] = 1; }
    await go.click(); await page.waitForURL((u) => u.pathname.includes(P[T.app]), { timeout: 15000, waitUntil: 'domcontentloaded' }); await ready(page, T.app); await page.waitForTimeout(600);
    const tsel = targetSel(T.app, T.cible);
    ok(await inView(page, tsel), tag + ' : arrivée sur ' + T.cible + ' (' + tsel + ' visible)');
    if (T.app === 'fer') ok(await page.evaluate((s) => document.querySelector(s)?.open === true, tsel), tag + ' : signe déplié');
    const ret = page.locator('#lk-retour-slot .lk-retour-a');
    ok(await ret.isVisible(), tag + ' : pastille retour visible');
    ok(N(await ret.textContent()).includes(N('Retour à ' + D.applis[H.app].court)), tag + ' : texte pastille');
    ok(await overflow(page) <= 0, tag + ' : pas de débordement (arrivée)');
    // La pastille reste visible et touchable après un long défilement (leçon du 13 déc.).
    await page.evaluate(() => scrollBy(0, 2500)); await page.waitForTimeout(250);
    const chk = await page.evaluate(() => { const el = document.querySelector('#lk-retour-slot .lk-retour-a'); if (!el) return { ok: false }; const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { ok: r.top >= 0 && r.bottom <= innerHeight && r.height >= 44 && !!hit && el.contains(hit), top: Math.round(r.top), h: Math.round(r.height) }; });
    ok(chk.ok, tag + ' : pastille visible et touchable après défilement ' + JSON.stringify(chk));
    if (!shot['arr' + T.app]) { await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: 'center' }), tsel); await page.waitForTimeout(200); await page.screenshot({ path: SHOTS + '/' + T.app + '-arrivee-depuis-' + H.app + '.png' }); shot['arr' + T.app] = 1; }
    await ret.click(); await page.waitForURL((u) => u.pathname.includes(P[H.app]), { timeout: 15000, waitUntil: 'domcontentloaded' }); await ready(page, H.app); await page.waitForTimeout(700);
    ok(await page.evaluate((a) => location.hash.includes('lk=retour') && location.hash.startsWith('#/' + a), an), tag + ' : retour ' + await page.evaluate(() => location.hash));
    ok(await inView(page, '.lk-sec[data-lk-ancre="' + an + '"]'), tag + ' : retour sur la section de liens de ' + an);
    ok(await page.locator('#lk-retour-slot .lk-retour').count() === 0, tag + ' : pas de pastille au retour');
    ok(page.errs.length === 0, tag + ' : console/réseau propres ' + page.errs.slice(0, 3).join(' | '));
  } catch (e) { ok(false, tag + ' exception ' + String(e.message).split('\n')[0] + ' url=' + page.url()); }
  await ctx.close();
}

// Combat le rhume : Mode Combat et Enfant → fiche en lecture seule, réglages intacts (localStorage identique).
const snap = (page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
for (const [label, prefs, hash, expectCard, cardText] of [
  ['Combat', { audience: 'adulte', favorites: ['miel'], theme: 'clair', stance: 'combat', onboarded: true, installDismissed: true }, 'symptomes/fatigue?de=fer&retour=section%2Fsignes%2Ffatigue', true, 'Fatigue'],
  ['Combat', { audience: 'adulte', favorites: [], theme: 'sombre', stance: 'combat', onboarded: true, installDismissed: true }, 'remedes/nac?de=placebo&retour=section%2Fdefinition', true, '600 mg'],
  ['Enfant', { audience: 'enfant', favorites: [], theme: 'clair', stance: 'soutien', onboarded: true, installDismissed: true }, 'remedes/nac?de=placebo&retour=section%2Fdefinition', true, 'réservée aux adultes'],
  ['Soutien', { audience: 'adulte', favorites: ['zinc'], theme: 'sombre', stance: 'soutien', onboarded: true, installDismissed: false }, 'symptomes/fatigue?de=fer&retour=section%2Fsignes%2Ffatigue', false, ''],
]) {
  const pv = JSON.stringify(prefs);
  const { ctx, page } = await ctxFor('light', { prefs: pv }); const tag = 'Rhume ' + label + ' #/' + hash.split('?')[0];
  try {
    await page.goto(ROOT + P.rhume); await ready(page, 'rhume');
    const before = await snap(page);
    ok(before.includes(JSON.stringify(pv).slice(1, -1)), tag + ' : réglages de départ en place');
    await page.goto(ROOT + P.rhume + '#/' + hash); await ready(page, 'rhume'); await page.waitForTimeout(500);
    const open = await page.evaluate(() => document.getElementById('lk-sheet').open);
    ok(open === expectCard, tag + ' : fiche en lecture seule ' + (expectCard ? 'ouverte' : 'non nécessaire'));
    if (expectCard) {
      const txt = N(await page.locator('#lk-sheet .lk-card').textContent());
      ok(txt.includes('lecture seule') && txt.includes('Tes réglages ne changent pas'), tag + ' : mention lecture seule');
      ok(txt.includes(cardText), tag + ' : contenu « ' + cardText + ' »');
      if (label === 'Enfant') ok(!txt.includes('600 mg'), tag + ' : aucune dose adulte en mode Enfant');
      ok(await page.locator('#lk-sheet .lk-retour-in .lk-retour-a').isVisible(), tag + ' : pastille retour dans la fiche');
      ok(await page.evaluate(() => getComputedStyle(document.getElementById('lk-retour-slot')).visibility === 'hidden'), tag + ' : pastille de la barre cachée pendant la fiche');
      ok(await page.locator('.lk-retour-a:visible').count() === 1, tag + ' : une seule pastille « Retour » visible');
      ok(await page.locator('#lk-sheet .lk-sec .lk-chip').count() >= 1, tag + ' : liens dans la fiche');
      await page.screenshot({ path: SHOTS + '/rhume-fiche-lecture-' + label.toLowerCase() + '-' + hash.split('/')[1].split('?')[0] + '.png' });
      // Le lien de la fiche marche (tiroir → détail du lien).
      await page.locator('#lk-sheet .lk-sec .lk-chip').first().click(); await page.waitForTimeout(400);
      ok(N(await page.locator('#lk-sheet .lk-go').textContent()).startsWith('Ouvrir dans'), tag + ' : détail du lien depuis la fiche');
      await page.keyboard.press('Escape'); await page.waitForTimeout(400);
      ok(await page.locator('#lk-retour-slot .lk-retour-a').isVisible(), tag + ' : pastille de la barre revenue après fermeture');
    } else ok(await inView(page, '#symptome-fatigue'), tag + ' : symptôme visible (Mode Soutien)');
    // Navigation dans l’appli après le lien : rien d’enregistré ne change.
    for (const b of await page.locator('nav[aria-label="Sections"] button:visible').all()) { await b.click(); await page.waitForTimeout(150); }
    await page.reload(); await ready(page, 'rhume');
    ok((await snap(page)) === before, tag + ' : localStorage identique octet pour octet');
    ok(page.errs.length === 0, tag + ' : console propre ' + page.errs.slice(0, 3).join(' | '));
  } catch (e) { ok(false, tag + ' exception ' + String(e.message).split('\n')[0]); }
  await ctx.close();
}

// Pied commun, constellation, fermeture du tiroir, clair/sombre, mouvement réduit.
for (const scheme of ['light', 'dark']) for (const app of ['placebo', 'fer', 'rhume']) {
  const prefs = app === 'rhume' ? JSON.stringify({ audience: 'adulte', favorites: [], theme: scheme === 'dark' ? 'sombre' : 'clair', stance: 'soutien', onboarded: true, installDismissed: true }) : null;
  const { ctx, page } = await ctxFor(scheme, { prefs, reduced: scheme === 'dark' }); const tag = app + ' accueil ' + scheme;
  try {
    await page.goto(ROOT + P[app]); await ready(page, app); // sans hash : premier rendu sans lien profond
    const pied = page.locator('.lk-pied a');
    ok(await pied.count() === 2, tag + ' : pied commun avec 2 autres applis');
    for (const a of await pied.all()) { const hrf = await a.getAttribute('href'); ok(/\/(effet-placebo|carence-en-fer|combat-le-rhume)\/#\/\?de=(placebo|fer|rhume)&/.test(hrf) && !hrf.includes(P[app]), tag + ' : lien pied ' + hrf); }
    const c = page.locator('.lk-const'); ok(await c.count() === 1, tag + ' : constellation');
    ok(N(await c.innerText()).includes(N('Tu es ici : ' + D.applis[app].nom)), tag + ' : constellation centrée sur ' + app);
    await c.scrollIntoViewIfNeeded(); await page.waitForTimeout(200); await c.screenshot({ path: SHOTS + '/' + app + '-constellation-' + scheme + '.png' });
    const nb = page.locator('.lk-const .lk-node-b'); ok(await nb.count() === 2, tag + ' : 2 autres applis');
    await nb.first().click(); await page.waitForTimeout(500);
    ok(await page.evaluate(() => document.getElementById('lk-sheet').open), tag + ' : liste des liens ouverte');
    const n = await page.locator('#lk-sheet .lk-chip').count(); ok(n >= 1, tag + ' : ' + n + ' liens listés');
    await page.locator('#lk-sheet .lk-chip').first().click(); await page.waitForTimeout(400);
    ok(await page.locator('#lk-sheet .lk-back').count() === 1, tag + ' : détail + « Tous les liens »');
    await page.screenshot({ path: SHOTS + '/' + app + '-tiroir-' + scheme + '.png' });
    const cs = await page.evaluate(() => { const s = document.getElementById('lk-sheet'), r = s.getBoundingClientRect(); return { b: Math.round(r.bottom), h: Math.round(r.height), bg: getComputedStyle(s).backgroundColor, fg: getComputedStyle(s).color }; });
    ok(cs.b >= 910 && cs.h > 200, tag + ' : tiroir collé en bas ' + JSON.stringify(cs));
    await page.click('#lk-sheet .lk-close'); await page.waitForTimeout(450);
    ok(!(await page.evaluate(() => document.getElementById('lk-sheet').open)), tag + ' : fermé (bouton)');
    await nb.first().click(); await page.waitForTimeout(450); await page.keyboard.press('Escape'); await page.waitForTimeout(450);
    ok(!(await page.evaluate(() => document.getElementById('lk-sheet').open)), tag + ' : fermé (Échap)');
    await nb.first().click(); await page.waitForTimeout(500);
    const top = await page.locator('#lk-sheet .lk-top').boundingBox();
    await page.mouse.move(top.x + 60, top.y + 20); await page.mouse.down(); await page.mouse.move(top.x + 60, top.y + 120, { steps: 6 }); await page.mouse.move(top.x + 60, top.y + 260, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(500);
    ok(!(await page.evaluate(() => document.getElementById('lk-sheet').open)), tag + ' : fermé (glisser vers le bas)');
    ok(await overflow(page) <= 0, tag + ' : pas de débordement');
    ok(page.errs.length === 0, tag + ' : console propre ' + page.errs.slice(0, 3).join(' | '));
  } catch (e) { ok(false, tag + ' exception ' + String(e.message).split('\n')[0]); }
  await ctx.close();
}
// Paysage 915x412 : chaque arrivée (cible et retour) visible sous la barre du haut, après la mise en page.
for (const l of D.liens) for (const [h, t] of [['a', 'b'], ['b', 'a']]) {
  const H = l[h], T = l[t], an = ancres(H)[0];
  const ctx = await browser.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'fr-CA', serviceWorkers: 'block' });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const tag = 'paysage ' + l.id + ' ' + H.app + ' -> ' + T.app;
  try {
    await page.goto(ROOT + P[T.app] + '#/' + T.cible + '?de=' + H.app + '&retour=' + encodeURIComponent(an)); await ready(page, T.app); await page.waitForTimeout(2200);
    const tsel = targetSel(T.app, T.cible);
    const pos = await page.evaluate((sl) => { const e = document.querySelector(sl); const r = e?.getBoundingClientRect(); return r ? Math.round(r.top) + '..' + Math.round(r.bottom) : 'absent'; }, tsel);
    ok(await page.evaluate((sl) => { const e = document.querySelector(sl); if (!e) return false; const r = e.getBoundingClientRect(); let t = 0; for (const h of document.querySelectorAll('header, .bar')) { const cs = getComputedStyle(h); if ((cs.position === 'sticky' || cs.position === 'fixed') && h.getBoundingClientRect().top <= 1) t = Math.max(t, h.getBoundingClientRect().bottom); } return r.top >= t - 2 && r.top < innerHeight - 40; }, tsel), tag + ' : haut de la cible ' + tsel + ' visible sous la barre (' + pos + ' / 412)');
    if (l.id === 'FC1' && T.app === 'rhume' || l.id === 'CP1' && T.app === 'rhume') await page.screenshot({ path: SHOTS + '/paysage-' + T.app + '-' + T.cible.replace(/\//g, '_') + '.png' });
    await page.goto(ROOT + P[H.app] + '#/' + an + '?lk=retour'); await ready(page, H.app); await page.waitForTimeout(2200);
    ok(await page.evaluate((a) => { const e = [...document.querySelectorAll('.lk-sec[data-lk-ancre]')].find((x) => x.dataset.lkAncre === a && x.getClientRects().length); if (!e) return false; const r = e.getBoundingClientRect(); const top = document.querySelector('header')?.getBoundingClientRect().bottom || 0; return r.top < innerHeight - 40 && r.bottom > top; }, an), tag + ' : retour sur la section de liens visible');
    ok(errs.length === 0, tag + ' : aucune erreur ' + errs.join(' | '));
  } catch (e) { ok(false, tag + ' exception ' + String(e.message).split('\n')[0]); }
  await ctx.close();
}

// Hors ligne, appli cible JAMAIS ouverte : « Ouvrir dans … » reste dans le tiroir avec un avis (pas de page d’erreur du navigateur).
for (const app of ['fer', 'placebo', 'rhume']) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-CA', serviceWorkers: 'allow' });
  const prefs = JSON.stringify({ audience: 'adulte', favorites: [], theme: 'clair', stance: 'soutien', onboarded: true, installDismissed: true });
  await ctx.addInitScript((v) => { if (location.pathname.includes('combat-le-rhume') && !localStorage.getItem('remedes-naturels-prefs-v1')) localStorage.setItem('remedes-naturels-prefs-v1', v); }, prefs);
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const tag = 'hors ligne, seule ' + app + ' ouverte';
  try {
    await page.goto(ROOT + P[app]); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(800); await page.reload(); await ready(page, app);
    if (app === 'rhume') await page.waitForTimeout(2500);
    await ctx.setOffline(true);
    let shotDone = false;
    for (const l of D.liens) for (const [h, t] of [['a', 'b'], ['b', 'a']]) {
      if (l[h].app !== app) continue;
      const H = l[h], T = l[t], an = ancres(H)[0], tg = tag + ' : ' + l.id + ' -> ' + T.app;
      if (await page.evaluate(() => document.getElementById('lk-sheet')?.open)) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
      await page.goto(ROOT + P[app] + '#/' + an); await ready(page, app);
      const chip = page.locator('.lk-chip[data-lk="' + l.id + '"][data-lk-from="' + an + '"]').first();
      await chip.scrollIntoViewIfNeeded(); await chip.click(); await page.waitForTimeout(500);
      const url0 = page.url();
      await page.locator('#lk-sheet .lk-go').click(); await page.waitForTimeout(1200);
      ok(page.url() === url0 && await page.locator('#lk-sheet').evaluate((d) => d.open), tg + ' : reste dans l’appli, tiroir ouvert');
      const off = page.locator('#lk-sheet .lk-off');
      ok(await off.isVisible() && N(await off.textContent()).includes('Hors ligne : ouvre ' + D.applis[T.app].court), tg + ' : avis hors ligne « ' + N(await off.textContent()).slice(0, 60) + ' »');
      if (!shotDone) { await page.screenshot({ path: SHOTS + '/hors-ligne-jamais-ouverte-' + app + '.png' }); shotDone = true; }
    }
    // Pied de page : même garde (avis « Pas de connexion » dans le tiroir).
    if (await page.evaluate(() => document.getElementById('lk-sheet')?.open)) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await page.goto(ROOT + P[app] + (app === 'rhume' ? '' : '#/')); await ready(page, app);
    const url1 = page.url(); const pied = page.locator('.lk-pied a').first(); await pied.scrollIntoViewIfNeeded(); await pied.click(); await page.waitForTimeout(1200);
    ok(page.url() === url1 && N(await page.locator('#lk-sheet .lk-off').textContent().catch(() => '')).includes('Hors ligne'), tag + ' : pied de page → avis, pas de page d’erreur');
    // De retour en ligne : le même bouton ouvre l’autre appli.
    await ctx.setOffline(false); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    const l0 = D.liens.find((l) => l.a.app === app || l.b.app === app), H0 = l0.a.app === app ? l0.a : l0.b, T0 = l0.a.app === app ? l0.b : l0.a;
    await page.goto(ROOT + P[app] + '#/' + ancres(H0)[0]); await ready(page, app);
    const c0 = page.locator('.lk-chip[data-lk="' + l0.id + '"][data-lk-from="' + ancres(H0)[0] + '"]').first(); await c0.scrollIntoViewIfNeeded(); await c0.click(); await page.waitForTimeout(500);
    await page.locator('#lk-sheet .lk-go').click(); await page.waitForURL((u) => u.pathname.includes(P[T0.app]), { timeout: 15000, waitUntil: 'domcontentloaded' }).catch(() => {});
    ok(page.url().includes(P[T0.app]), tag + ' : en ligne, « Ouvrir dans » ouvre ' + T0.app);
    ok(errs.length === 0, tag + ' : aucune erreur ' + errs.join(' | '));
  } catch (e) { ok(false, tag + ' exception ' + String(e.message).split('\n')[0]); }
  await ctx.close();
}

// Hors ligne : service workers actifs, 1re visite en ligne des 3 applis, puis chaque lien (deux sens) ouvert hors ligne, et le retour.
{
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-CA', serviceWorkers: 'allow' });
  const page = await ctx.newPage(); const errs = [], failed = []; let offline = false;
  page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('requestfailed', (r) => { if (offline) failed.push(r.url()); });
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(ROOT) && !u.startsWith('data:') && !u.startsWith('blob:')) errs.push('EXTERNAL ' + u); });
  const tag = 'hors ligne';
  try {
    for (const app of ['placebo', 'fer', 'rhume']) {
      await page.goto(ROOT + P[app]); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(800);
      await page.reload(); await ready(page, app);
      ok(await page.evaluate(() => !!navigator.serviceWorker.controller), tag + ' : ' + app + ' contrôlé par son service worker');
      ok(await page.evaluate(async (pre) => { for (const k of await caches.keys()) { const c = await caches.open(k); for (const r of await c.keys()) if (r.url.includes(pre) && r.url.endsWith('liens.json')) return true; } return false; }, P[app]), tag + ' : liens.json de ' + app + ' en cache');
    }
    if (P.rhume) await page.waitForTimeout(2500); // vues de Combat le rhume mises en cache au repos
    await ctx.setOffline(true); offline = true;
    let first = true;
    for (const l of D.liens) for (const [h, t] of [['a', 'b'], ['b', 'a']]) {
      const H = l[h], T = l[t], an = ancres(H)[0], tg = tag + ' ' + l.id + ' ' + H.app + ' -> ' + T.app;
      await page.goto(ROOT + P[T.app] + '#/' + T.cible + '?de=' + H.app + '&retour=' + encodeURIComponent(an)); await ready(page, T.app); await page.waitForTimeout(500);
      const tsel = targetSel(T.app, T.cible);
      ok(await inView(page, tsel) || (T.app === 'rhume' && await page.evaluate(() => document.getElementById('lk-sheet')?.open === true)), tg + ' : arrivée ' + tsel);
      const ret = page.locator('#lk-retour-slot .lk-retour-a');
      ok(await ret.isVisible(), tg + ' : pastille retour');
      if (first) { await page.screenshot({ path: SHOTS + '/hors-ligne-' + T.app + '.png' }); first = false; }
      await ret.click(); await page.waitForURL((u) => u.pathname.includes(P[H.app]), { timeout: 15000, waitUntil: 'domcontentloaded' }); await ready(page, H.app); await page.waitForTimeout(500);
      ok(await page.locator('.lk-sec').count() > 0, tg + ' : retour hors ligne sur ' + H.app + ' (sections de liens présentes)');
    }
    ok(failed.length === 0, tag + ' : 0 requête en échec ' + failed.slice(0, 3).join(' | '));
    ok(errs.length === 0, tag + ' : console propre, 0 requête externe ' + errs.slice(0, 3).join(' | '));
  } catch (e) { ok(false, tag + ' exception ' + String(e.message).split('\n')[0]); }
  await ctx.close();
}
await browser.close();
console.log((fail ? 'ÉCHEC' : 'OK') + ' : ' + pass + '/' + (pass + fail) + ' vérifications · captures ' + SHOTS);
process.exit(fail ? 1 : 0);
