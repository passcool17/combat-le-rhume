// Liens profonds par hash (1re fois dans 4.2.0) : #/<onglet>[/<élément>][?de=<appli>&retour=<élément>] ou ?lk=retour.
// Ne change jamais les préférences enregistrées (mode, public, thème, favoris) : seulement l’onglet en mémoire (useNav).
// En Mode Combat, un élément caché (onglet Symptômes, fiche hors Combat) s’ouvre en fiche de lecture seule dans le tiroir.
import { useNav } from "./nav.js";
import { usePrefs } from "./stockage.js";
import { parseHash, noteRetour, highlight, arrive, showCard, esc, section, initLiens, closeLinks, setApp } from "./liens.js";

// Avant le premier rendu : les liens (pied, constellation, sections) sont générés pour Combat le rhume.
setApp("rhume");
import { SYMPTOMES, REMEDES, GESTES_COMBAT } from "../data/contenu.js";
import { openSection } from "../components/ui.jsx";

const TABS = ["accueil", "symptomes", "remedes", "plantes", "recettes", "conseils", "suivi", "references"];
const RO = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
let run = 0;

// Attend qu’un élément soit rendu (vue chargée à la demande), puis appelle fn ; sinon appelle miss.
function waitFor(find, fn, miss, ms = 2500) {
  const id = ++run, t0 = performance.now();
  const tick = () => {
    if (id !== run) return;
    const el = find();
    if (el) return void setTimeout(() => id === run && fn(el), 90);
    if (performance.now() - t0 > ms) return void (miss && miss());
    setTimeout(tick, 50);
  };
  tick();
}
const lkSec = (path) => () => [...document.querySelectorAll(".lk-sec[data-lk-ancre]")].find((e) => e.dataset.lkAncre === path && e.getClientRects().length);

function cardSymptome(s) {
  return '<p class="lk-eyebrow">' + esc("Combat le rhume · Symptôme") + '</p><h2 id="lk-t" class="lk-title">' + esc(s.title) + "</h2>"
    + '<p class="lk-ro">' + RO + "<span>" + esc("Fiche en lecture seule. Tu es en Mode Combat : l’onglet Symptômes est caché. Tes réglages ne changent pas.") + "</span></p>"
    + '<ul class="lk-tips">' + s.tips.map((t) => "<li><strong>" + esc(t.lead) + ".</strong> " + esc(t.detail) + "</li>").join("") + "</ul>"
    + section("symptomes/" + s.id);
}
function cardRemede(r, audience, stance) {
  const why = audience === "enfant" ? "Fiche en lecture seule. Elle n’est pas montrée en mode Enfant. Tes réglages ne changent pas." : stance === "combat" ? "Fiche en lecture seule. Tu es en Mode Combat : cette fiche n’est pas dans les gestes Combat. Tes réglages ne changent pas." : "Fiche en lecture seule. Tes réglages ne changent pas.";
  const adultOnly = audience === "enfant" && r.adulteSeulement;
  return '<p class="lk-eyebrow">' + esc("Combat le rhume · Remède") + '</p><h2 id="lk-t" class="lk-title">' + esc(r.name) + "</h2>"
    + '<p class="lk-ro">' + RO + "<span>" + esc(why) + "</span></p>"
    + (adultOnly ? "<p>" + esc("Fiche réservée aux adultes : elle s’affiche en choisissant « Adulte » dans « Pour qui ».") + "</p>"
      : "<p>" + esc(r.how) + "</p>" + (r.extra || []).map((x) => "<p>" + esc(x) + "</p>").join("")
        + (r.securite ? '<h3 class="lk-h3">' + esc("Sécurité") + '</h3><ul class="lk-tips">' + r.securite.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : ""))
    + section("remedes/" + r.id);
}

export function applyHash() {
  const { parts, params, path } = parseHash();
  noteRetour();
  const [v, id] = parts;
  if (!v || !TABS.includes(v)) return;
  const nav = useNav.getState();
  const { stance, audience } = usePrefs.getState();
  const back = params.get("lk") === "retour";
  closeLinks();
  // Retour depuis une autre appli : section de liens de l’élément d’origine ; sinon l’élément visé.
  const land = (findTarget) => {
    if (back) return waitFor(lkSec(path), highlight, () => findTarget && waitFor(findTarget, highlight));
    if (findTarget) waitFor(findTarget, highlight);
  };
  if (v === "symptomes" && id) {
    const s = SYMPTOMES.find((x) => x.id === id);
    if (!s) return nav.setTab("symptomes");
    if (stance === "combat") { showCard(cardSymptome(s)); if (back) setTimeout(arrive, 350); return; }
    nav.openSymptom(id);
    return land(() => document.getElementById("symptome-" + id));
  }
  if (v === "remedes" && id) {
    const r = REMEDES.find((x) => x.id === id);
    if (!r) return nav.setTab("remedes");
    const hidden = (stance === "combat" && !GESTES_COMBAT.includes(id)) || (stance === "soutien" && GESTES_COMBAT.includes(id)) || (audience === "enfant" && r.adulteSeulement);
    if (hidden) { showCard(cardRemede(r, audience, stance)); if (back) setTimeout(arrive, 350); return; }
    nav.openRemedies("tous");
    const sid = "remede-" + id;
    return waitFor(() => document.getElementById(sid), () => { openSection(sid); land(() => document.getElementById(sid)); },
      () => { showCard(cardRemede(r, audience, stance)); if (back) setTimeout(arrive, 350); }, 1500);
  }
  if (v === "references") { nav.openReferences(id || null); return land(id ? () => document.getElementById("ref-" + id) : null); }
  nav.setTab(v);
  land(null);
}

let started = false;
export function startRoutes() {
  if (started) return; started = true;
  initLiens({ app: "rhume" });
  addEventListener("hashchange", applyHash);
  // Navigation interne : on retire le lien profond de l’adresse pour qu’un rechargement ne le rejoue pas.
  useNav.subscribe((s, p) => {
    if (s.tab === p.tab || !location.hash) return;
    const v = parseHash().parts[0];
    if (v && v !== s.tab) history.replaceState(history.state, "", location.pathname + location.search);
  });
  if (location.hash) applyHash();
}
