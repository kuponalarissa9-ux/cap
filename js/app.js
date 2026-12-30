/* CAP — application statique mono-page : écrans repris des maquettes
   validées, navigation par onglets, statuts de vol réels lus dans
   data/vols.json (généré depuis FlightAware), ajout de vol réel par
   photo du billet (OCR dans le navigateur), référence + vol + date
   (enrichi par les données FlightAware) ou texte d'e-mail collé
   (extraction des champs). Données gardées sur l'appareil. */

"use strict";

/* ---------- état ---------- */
const LS_KEY = "suiviVoyage.v1";
let store = {
  userTrips: [], currentTripId: "laini-johari", demarcheStates: {},
  /* Expansion « Je veux tout » : coffre de documents (métadonnées ici,
     fichiers dans IndexedDB), budget, frise manuelle, alertes. */
  docs: {},            // tripId -> [{id, cls, name, fields, addedAt, size, type}]
  expenses: {},        // tripId -> [{id, label, amount, currency, cat, date}]
  caps: {},            // tripId -> {total: EUR|null, cats: {cat: EUR}}
  stayItems: {},       // tripId -> [{id, kind, title, sub, dateISO, time, url, urlLabel}]
  volsSeen: {},        // "IDENT@date" -> signature des horaires vus
  changes: {},         // tripId -> [{text, at}]
  alertsSeen: {},      // tripId -> {alertKey: true}
  rateCDF: 2460        // francs congolais pour 1 € (modifiable)
};
try {
  const raw = localStorage.getItem(LS_KEY);
  if (raw) store = Object.assign(store, JSON.parse(raw));
} catch (e) { /* stockage indisponible : le prototype reste utilisable */ }

function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(store)); } catch (e) {}
}
function allTrips() { return TRIPS.concat(store.userTrips); }
function getTrip(id) { return allTrips().find(t => t.id === id) || allTrips()[0]; }
function currentTrip() { return getTrip(store.currentTripId); }
function setCurrentTrip(id) { store.currentTripId = id; save(); }

let pendingTrip = null;      // voyage lu par l'ajout, pas encore confirmé
let pendingPhotoURL = null;  // aperçu de la photo du billet
let destFilter = "tout";
let destSearch = "";

const $view = document.getElementById("view");
const $tabs = document.querySelectorAll("#tabbar .tab");

function todayFr() {
  return new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
/* Itinéraire direct vers la destination, dans Apple Plans (jamais une recherche). */
function appleDirections(dest) {
  return "https://maps.apple.com/?daddr=" + encodeURIComponent(dest);
}
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._h);
  toast._h = setTimeout(() => { t.hidden = true; }, 3200);
}

/* ---------- feuille modale ---------- */
const $backdrop = document.getElementById("sheetBackdrop");
const $sheet = document.getElementById("sheet");
function openSheet(html) {
  $sheet.innerHTML = html;
  $backdrop.hidden = false;
}
function closeSheet() { $backdrop.hidden = true; $sheet.innerHTML = ""; }
$backdrop.addEventListener("click", e => { if (e.target === $backdrop) closeSheet(); });
function sheetHead(title) {
  return `<div class="close-row"><h2>${title}</h2><button class="x" onclick="closeSheet()" aria-label="Fermer">×</button></div>`;
}

/* ---------- icônes ---------- */
const ICONS = {
  camera: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.6"/></svg>',
  ticketGold: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#7d5f14" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6z"/><path d="M13 5v2M13 11v2M13 17v2" stroke-dasharray="1 3"/></svg>',
  mailGold: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#7d5f14" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5 12 13l8.5-6.5"/></svg>',
  check: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#1e7d5a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex:none;margin-top:1px"><path d="M20 6 9 17l-5-5"/></svg>',
  checkWhite: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  checkBig: '<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  warn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#b97a1c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none;margin-top:1px"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
  refresh: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1e7d5a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/></svg>',
  cross: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#b3402e" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/><rect x="3.5" y="3.5" width="17" height="17" rx="5"/></svg>',
  search: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#68798c" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.6-4.6"/></svg>',
  bed: '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="#7d5f14" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6"/><path d="M3 18h18M5 10V6h14v4"/></svg>',
  car: '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="#7d5f14" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16 5.6 9.5A2 2 0 0 1 7.5 8h9a2 2 0 0 1 1.9 1.5L20 16"/><rect x="3" y="16" width="18" height="4" rx="1"/><circle cx="7.5" cy="20" r="1.6"/><circle cx="16.5" cy="20" r="1.6"/></svg>',
  ticket: '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="#7d5f14" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6z"/></svg>',
  bag: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0d2137" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 11a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8z"/><path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10"/></svg>',
  med: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0d2137" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/><rect x="3.5" y="3.5" width="17" height="17" rx="5"/></svg>',
  food: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0d2137" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3v7a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V3M7 3v18M17 3c-1.7 1-2.5 3-2.5 5.5V11H17v10"/></svg>',
  lounge: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0d2137" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10a2 2 0 0 1 2 2v2h10v-2a2 2 0 1 1 4 0v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2z"/></svg>',
  plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>'
};

/* ---------- briques ---------- */
function routeHTML(t, codeSize) {
  const s = codeSize || 27;
  return `<div class="route">
    <div><div class="code" style="font-size:${s}px">${esc(t.from.code)}</div><div class="city">${esc(t.from.city)} · ${esc(t.from.time)}</div></div>
    <div class="mid"><div class="dur">${esc(t.flightLine)}</div><div class="line"></div><div class="dur">${esc(t.legNote)}</div></div>
    <div style="text-align:right"><div class="code" style="font-size:${s}px">${esc(t.to.code)}</div><div class="city">${esc(t.to.city)} · ${esc(t.to.time)}</div></div>
  </div>`;
}
function headerHTML(eyebrow, title, subtitle, back) {
  return `<div class="header">
    ${back ? '<button class="backlink" data-go="voyages">‹ Retour</button>' : ""}
    <div class="eyebrow" ${back ? 'style="margin-top:8px"' : ""}>${esc(eyebrow)}</div>
    <h1>${esc(title)}</h1>
    ${subtitle ? `<div class="subtitle">${subtitle}</div>` : ""}
  </div>`;
}
function tripSwitcher(activeId) {
  return `<div class="trip-switcher">${allTrips().map(t =>
    `<button class="chip ${t.id === activeId ? "current" : "idle"}" data-trip="${esc(t.id)}">${esc(t.travelers)}</button>`).join("")}</div>`;
}

/* ============================================================
   ÉCRAN 1 — Accueil « Mes voyages » (maquette 01)
   ============================================================ */
function viewVoyages() {
  const trips = allTrips();
  const cards = trips.map((t, i) => {
    if (t.featured) {
      return `<div class="card gold-border" style="padding:14px 18px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="chip gold">${esc(countdownLabel(t))}</span>
          <span class="chip ok">${esc(t.status)}</span>
        </div>
        <div style="font-size:18px;font-weight:800;color:var(--ink);margin-top:11px">${esc(t.travelers)}</div>
        <div style="font-size:13.5px;color:var(--mut)">${esc(t.subtitle)}</div>
        ${routeHTML(t, 27)}
        <div class="meta">${t.meta.map(m => `<span>${esc(m)}</span>`).join("")}</div>
        <div class="trip-actions">
          <button class="btn primary" data-follow="${esc(t.id)}">Suivre ce voyage</button>
          <button class="btn ghost" data-demarches="${esc(t.id)}">Démarches</button>
        </div>
        <div class="fresh" style="margin-top:9px;text-align:center">${esc(t.freshness)}</div>
      </div>`;
    }
    return `<div class="card" style="padding:15px 18px">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span style="font-size:16px;font-weight:800;color:var(--ink)">${esc(t.travelers)}</span>
        <span class="chip ok">${esc(t.status)}</span>
      </div>
      ${routeHTML(t, 23)}
      <div class="meta">${t.meta.map(m => `<span>${esc(m)}</span>`).join("")}</div>
      <div class="trip-actions">
        <button class="btn ghost small" data-follow="${esc(t.id)}">Suivre ce voyage</button>
        <button class="btn ghost small" data-demarches="${esc(t.id)}">Démarches</button>
      </div>
      ${t.freshness ? `<div class="fresh" style="margin-top:9px">${esc(t.freshness)}</div>` : ""}
    </div>`;
  }).join("");

  return `<div class="screen">
    ${headerHTML("CAP", "Mes voyages", "Bonjour Larissa, tout est prêt pour vos prochains départs.")}
    <div class="content" style="gap:11px;padding-top:8px">
      ${cards}
      <button class="addbtn" data-go="ajout">${ICONS.plus} Ajouter un vol</button>
      <div style="text-align:center;font-size:12.5px;color:var(--mut)">Une photo du billet suffit. Aucun formulaire à remplir.</div>
    </div>
  </div>`;
}

/* ============================================================
   ÉCRAN 2 — Ajout de vol simple (maquette 02) + les 3 voies
   ============================================================ */
function viewAjout() {
  return `<div class="screen">
    ${headerHTML("Ajouter un vol", "Ajouter un vol", 'Choisissez la façon la plus simple pour vous.<br><b style="color:var(--ink)">Aucun formulaire à remplir.</b>', true)}
    <div class="content" style="gap:16px;padding-top:16px">
      <button class="card add-card gold-border" data-go="ajout-photo">
        <span class="add-icon dark">${ICONS.camera}</span>
        <span><span class="add-title">Photographier mon billet</span>
        <span class="add-desc" style="display:block">Une photo suffit. Nous lisons le vol, les horaires et les escales pour vous.</span></span>
      </button>
      <button class="card add-card" data-go="ajout-reference">
        <span class="add-icon soft">${ICONS.ticketGold}</span>
        <span><span class="add-title">Retrouver par ma référence</span>
        <span class="add-desc" style="display:block">Votre référence de réservation, le numéro de vol et la date : nous retrouvons le vol et son statut dans les données des compagnies.</span></span>
      </button>
      <button class="card add-card" data-go="ajout-email">
        <span class="add-icon soft">${ICONS.mailGold}</span>
        <span><span class="add-title">Coller mon e-mail</span>
        <span class="add-desc" style="display:block">Collez le texte de l'e-mail de confirmation de la compagnie : le vol apparaît tout seul.</span></span>
      </button>
      <div class="note-green">${ICONS.check}<div>Horaires, escales, cartes d'embarquement et alertes de changement sont ajoutés <b>automatiquement</b>.</div></div>
      <div class="manual-link">Un doute ? <button data-go="ajout-manuel">Saisir mon vol à la main</button></div>
    </div>
  </div>`;
}

function viewAjoutPhoto() {
  return `<div class="screen">
    ${headerHTML("Ajouter un vol", "Photographier mon billet", "Prenez votre billet en photo, ou choisissez la photo dans votre téléphone. Nous lisons tout pour vous.", true)}
    <div class="content" style="gap:16px;padding-top:14px">
      <label class="card" for="photoInput" style="display:block;text-align:center;padding:30px 18px;border:1.5px dashed var(--gold);cursor:pointer">
        <span class="add-icon dark" style="margin:0 auto 12px">${ICONS.camera}</span>
        <div class="add-title">Prendre ou choisir la photo</div>
        <div class="add-desc">Le billet entier, bien lisible, à plat.</div>
      </label>
      <input type="file" id="photoInput" accept="image/*" capture="environment" hidden>
      <div id="photoZone"></div>
      <div class="note-green">${ICONS.check}<div>Votre photo reste sur votre téléphone : la lecture du billet se fait dans l'application, rien n'est envoyé.</div></div>
    </div>
  </div>`;
}

function viewAjoutReference() {
  return `<div class="screen">
    ${headerHTML("Ajouter un vol", "Retrouver par ma référence", "La référence se trouve sur votre billet et dans l'e-mail de la compagnie. Avec le numéro de vol et la date, nous retrouvons le vol et son statut.", true)}
    <div class="content" style="gap:16px;padding-top:14px">
      <div class="field">
        <label for="refInput">Référence de réservation</label>
        <input id="refInput" type="text" placeholder="6 lettres et chiffres" autocomplete="off" autocapitalize="characters" style="text-transform:uppercase">
      </div>
      <div class="form-row" style="display:flex;gap:12px">
        <div class="field" style="flex:1">
          <label for="refFlight">N° de vol</label>
          <input id="refFlight" type="text" placeholder="Par exemple SN 357" autocomplete="off" autocapitalize="characters" style="text-transform:uppercase">
        </div>
        <div class="field" style="flex:1">
          <label for="refDate">Date du départ</label>
          <input id="refDate" type="date">
        </div>
      </div>
      <div class="field">
        <label for="refName">Nom du voyageur (si vous le connaissez)</label>
        <input id="refName" type="text" placeholder="Par exemple M. Kahasha Ntumwa" autocomplete="off">
      </div>
      <div id="refError"></div>
      <button class="btn gold" id="refBtn">Retrouver mon voyage</button>
      <div class="note-green">${ICONS.check}<div>Une référence seule ne peut pas être interrogée : les compagnies ne donnent pas accès à leurs réservations. Le numéro de vol et la date permettent de retrouver le vol dans les données récupérées.</div></div>
    </div>
  </div>`;
}

function viewAjoutEmail() {
  return `<div class="screen">
    ${headerHTML("Ajouter un vol", "Coller mon e-mail", "CAP ne lit pas votre boîte mail. Copiez le texte de l'e-mail de confirmation de la compagnie et collez-le ici : nous en extrayons le vol, les horaires et les escales.", true)}
    <div class="content" style="gap:16px;padding-top:14px">
      <div class="field">
        <label for="mailText">Texte de l'e-mail de confirmation</label>
        <textarea id="mailText" placeholder="Collez ici le texte de l'e-mail de confirmation de la compagnie…"></textarea>
      </div>
      <div id="mailError"></div>
      <button class="btn gold" id="mailBtn">Retrouver mon voyage</button>
      <div class="note-green">${ICONS.check}<div>Le texte reste sur votre téléphone : l'extraction se fait dans l'application, rien n'est envoyé.</div></div>
    </div>
  </div>`;
}

function viewAjoutManuel() {
  return `<div class="screen">
    ${headerHTML("Ajouter un vol", "Saisir mon vol à la main", "Pour les cas rares : quelques lignes suffisent.", true)}
    <div class="content" style="gap:16px;padding-top:14px">
      <form class="form-grid" id="manualForm">
        <div class="field"><label for="mTravelers">Voyageur(s)</label><input id="mTravelers" required placeholder="Par exemple Larissa Kupona"></div>
        <div class="field"><label for="mFlight">Compagnie et n° de vol</label><input id="mFlight" required placeholder="Par exemple SN357 · Brussels Airlines"></div>
        <div class="form-row">
          <div class="field"><label for="mFromCity">Départ · ville</label><input id="mFromCity" required placeholder="Bruxelles"></div>
          <div class="field"><label for="mFromCode">Code</label><input id="mFromCode" required maxlength="3" placeholder="BRU" autocapitalize="characters" style="text-transform:uppercase"></div>
        </div>
        <div class="form-row">
          <div class="field"><label for="mToCity">Arrivée · ville</label><input id="mToCity" required placeholder="Kinshasa"></div>
          <div class="field"><label for="mToCode">Code</label><input id="mToCode" required maxlength="3" placeholder="FIH" autocapitalize="characters" style="text-transform:uppercase"></div>
        </div>
        <div class="field"><label for="mDate">Date du départ</label><input id="mDate" type="date" required></div>
        <div class="form-row">
          <div class="field"><label for="mDep">Heure de départ</label><input id="mDep" type="time" required></div>
          <div class="field"><label for="mArr">Heure d'arrivée</label><input id="mArr" type="time" required></div>
        </div>
        <button class="btn gold" type="submit">Créer mon voyage</button>
      </form>
    </div>
  </div>`;
}

function viewLecture() {
  return `<div class="screen">
    ${headerHTML("Ajouter un vol", "Lecture de votre billet", "", true)}
    <div class="content"><div class="reading">
      ${pendingPhotoURL ? `<img class="photo-preview" src="${pendingPhotoURL}" alt="Photo de votre billet">` : ""}
      <div class="spinner" role="status" aria-label="Lecture en cours"></div>
      <div id="lectureMsg" style="font-size:15.5px;font-weight:700;color:var(--ink)">Nous lisons le vol, les horaires et les escales…</div>
      <div style="font-size:13.5px;color:var(--mut)">Cela peut prendre quelques secondes, la lecture se fait sur votre téléphone.</div>
    </div></div>
  </div>`;
}

function viewAjoutLu() {
  const t = pendingTrip;
  if (!t) return viewVoyages();
  const already = !!getTrip(t.id) && store.userTrips.some(u => u.id === t.id);
  return `<div class="screen">
    ${headerHTML("Ajouter un vol", "Voyage retrouvé", "", true)}
    <div class="content" style="gap:14px;padding-top:10px">
      <div>
        <div class="success-badge">${ICONS.checkBig}</div>
        <div style="text-align:center;font-size:15.5px;font-weight:700;color:var(--ink);margin-top:8px">Voici ce que nous avons lu. Vérifiez, puis ajoutez.</div>
      </div>
      <div class="card gold-border" style="padding:15px 18px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:17px;font-weight:800;color:var(--ink)">${esc(t.travelers)}</span>
          <span class="chip ok">${esc(t.status)}</span>
        </div>
        <div style="font-size:13.5px;color:var(--mut)">${esc(t.subtitle)}</div>
        ${routeHTML(t, 26)}
        <div class="meta">${t.meta.map(m => `<span>${esc(m)}</span>`).join("")}</div>
        <div class="fresh" style="margin-top:10px">${esc(t.freshness)}</div>
      </div>
      ${already
        ? `<button class="btn primary" data-follow="${esc(t.id)}">Suivre ce voyage</button>
           <button class="btn ghost" data-go="voyages">Retour à mes voyages</button>`
        : `<button class="btn gold" id="confirmAdd">Ajouter à mes voyages</button>
           <button class="btn ghost" data-go="ajout">Ce n'est pas le bon billet</button>`}
    </div>
  </div>`;
}

/* ============================================================
   Données de vol réelles — data/vols.json (généré depuis
   FlightAware par refresh_vols.py). L'application affiche la
   source et l'horodatage de la récupération ; pour un vol
   futur, le statut est « programmé », jamais un faux direct.
   ============================================================ */
let VOLS = null;
function volsFlight(identIata, dateISO) {
  if (!VOLS || !identIata || !dateISO) return null;
  return VOLS.flights.find(f => f.ident_iata === identIata && f.date === dateISO) || null;
}
function faFreshness() {
  return VOLS ? "Source : FlightAware · données récupérées le " + VOLS.generated_at_label
              : "Source : FlightAware · horaires programmés";
}
function applyVols() {
  if (!VOLS) return;
  TRIPS.forEach(t => {
    if (!t.faIdent) return;
    const f = volsFlight(t.faIdent, t.faDate);
    if (!f) return;
    t.fa = f;
    const first = f.legs[0], last = f.legs[f.legs.length - 1];
    t.from.time = first.dep;
    t.to.time = last.arr;
    t.freshness = faFreshness() + " · Statut : " + f.status_label.toLowerCase();
    if (t.jourJ) {
      const j = t.jourJ;
      j.status = f.status_label;
      j.legFrom.time = first.dep;
      j.legTo.time = first.arr;
      j.freshness = faFreshness();
      if (j.boardingPass) {
        j.boardingPass.from = j.legFrom.code + " · " + first.dep;
        j.boardingPass.to = j.legTo.code + " · " + first.arr;
      }
    }
  });
}
function flightSignature(f) {
  return f.status + "|" + f.legs.map(l => l.dep + ">" + l.arr).join("|");
}
/* Détection de changement d'horaire : à chaque récupération de
   vols.json, on compare la signature de chaque vol à celle vue à la
   récupération précédente. Un écart devient une alerte datée du
   voyage concerné. Honnêteté : la comparaison se fait à l'ouverture
   de l'application et à chaque rafraîchissement des données — une
   page statique ne peut pas surveiller en arrière-plan. */
function detectFlightChanges() {
  if (!VOLS) return;
  let dirty = false;
  VOLS.flights.forEach(f => {
    const key = f.ident_iata + "@" + f.date;
    const sig = flightSignature(f);
    const prev = store.volsSeen[key];
    if (prev && prev !== sig) {
      allTrips().forEach(t => {
        if (t.faIdent === f.ident_iata && t.faDate === f.date) {
          const oldLegs = prev.split("|").slice(1).join(", ");
          const newLegs = f.legs.map(l => l.dep + " → " + l.arr).join(", ");
          (store.changes[t.id] = store.changes[t.id] || []).push({
            text: "Horaire du vol " + f.ident_iata + " modifié depuis la dernière récupération : avant " + oldLegs + " ; maintenant " + newLegs + ".",
            at: VOLS.generated_at_label
          });
          dirty = true;
        }
      });
    }
    if (prev !== sig) { store.volsSeen[key] = sig; dirty = true; }
  });
  if (dirty) save();
}
function loadVols() {
  fetch("data/vols.json", { cache: "no-cache" })
    .then(r => (r.ok ? r.json() : null))
    .then(d => { if (d && d.flights) { VOLS = d; detectFlightChanges(); applyVols(); render(); } })
    .catch(() => { /* repli : les horaires intégrés, eux-mêmes lus chez FlightAware */ });
}
function countdownLabel(t) {
  if (!t.dateISO) return t.countdown || "";
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = new Date(t.dateISO + "T00:00:00");
  const days = Math.round((d - today) / 86400000);
  if (days < 0) return "Départ passé";
  if (days === 0) return "● Aujourd'hui";
  if (days === 1) return "● Demain";
  return "● Dans " + days + " jours";
}
function enrichWithVols(trip, identIata, dateISO) {
  const f = volsFlight(identIata, dateISO);
  if (!f) return;
  trip.fa = f;
  trip.freshness += " · Statut FlightAware : " + f.status_label.toLowerCase() +
    " (données récupérées le " + VOLS.generated_at_label + ")";
}

/* ============================================================
   Lecture réelle : OCR de la photo (Tesseract, dans le
   navigateur, fichiers locaux) et extraction des champs
   (voir parse.js) pour la photo comme pour l'e-mail collé.
   ============================================================ */
function startReading() { location.hash = "#/lecture"; }
function finishReading(trip) {
  pendingTrip = trip;
  location.hash = "#/ajout-lu";
}
function setLectureMsg(txt) {
  const el = document.getElementById("lectureMsg");
  if (el) el.textContent = txt;
}
let tesseractLoading = null;
function loadTesseract() {
  if (window.Tesseract) return Promise.resolve();
  if (!tesseractLoading) {
    tesseractLoading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "vendor/tesseract/tesseract.min.js";
      s.onload = resolve;
      s.onerror = () => reject(new Error("la bibliothèque de lecture n'a pas pu être chargée"));
      document.head.appendChild(s);
    });
  }
  return tesseractLoading;
}
async function ocrImage(file) {
  await loadTesseract();
  const worker = await Tesseract.createWorker(["fra", "eng"], 1, {
    workerPath: "vendor/tesseract/worker.min.js",
    corePath: "vendor/tesseract",
    langPath: "vendor/tessdata",
    gzip: true,
    logger: m => {
      if (m.status === "recognizing text") {
        setLectureMsg("Nous lisons le vol, les horaires et les escales… " + Math.round(m.progress * 100) + " %");
      }
    }
  });
  try {
    const { data } = await worker.recognize(file);
    return data.text;
  } finally {
    try { await worker.terminate(); } catch (e) {}
  }
}
function handleParsedText(text, source) {
  const parsed = parseBookingText(text);
  if (!parsed.ok) { showParseError(source, parsed.missing); return; }
  const trip = buildTripFromParsed(parsed, source);
  enrichWithVols(trip, parsed.flightIata, parsed.dateISO);
  finishReading(trip);
}
function showParseError(source, missing) {
  location.hash = source === "photo" ? "#/ajout-photo" : "#/ajout-email";
  const list = missing.map(x => esc(x)).join(", ");
  setTimeout(() => openSheet(`${sheetHead("Lecture incomplète")}
    <p style="font-size:14.5px;line-height:1.6;margin-top:10px">Nous n'avons pas réussi à lire ${list}.</p>
    <p style="font-size:14.5px;line-height:1.6">Si c'est une photo, reprenez-la bien à plat et en pleine lumière. Vous pouvez aussi saisir le vol à la main : tout ce qui compte, ce sont le numéro de vol, les aéroports et la date.</p>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:16px">
      <button class="btn gold" onclick="closeSheet()">Réessayer</button>
      <button class="btn ghost" onclick="closeSheet();location.hash='#/ajout-manuel'">Saisir mon vol à la main</button>
    </div>`), 60);
}

/* Voyage construit depuis un vol retrouvé chez FlightAware
   (voie référence : référence + n° de vol + date). */
function buildTripFromVols(f, ref, travelerName) {
  const first = f.legs[0], last = f.legs[f.legs.length - 1];
  const dem = demarchesFor(last.to.code, f.date);
  const display = f.ident_iata.replace(/^([A-Z0-9]{2})(\d+)$/, "$1 $2");
  const mid = f.legs.length > 1 ? f.legs[0].to.code : null;
  const meta = [dateLabelFr(f.date), "Réf. " + ref];
  if (f.aircraft) meta.push("Avion " + f.aircraft);
  return {
    id: "ajoute-" + Date.now(),
    featured: false,
    travelers: travelerName || "Voyageur",
    subtitle: first.from.city + " → " + last.to.city + " · retrouvé par référence",
    status: "Billet confirmé",
    from: { code: first.from.code, city: first.from.city, time: first.dep },
    to: { code: last.to.code, city: last.to.city, time: last.arr },
    flightLine: display + " · " + f.marketing,
    legNote: mid ? "escale " + mid : "vol direct",
    dateLabel: dateLabelFr(f.date),
    dateISO: f.date,
    demarchesDate: dem.demarchesDate,
    demarchesBanner: dem.demarchesBanner,
    meta,
    freshness: faFreshness() + " · Statut : " + f.status_label.toLowerCase(),
    destination: last.to.city,
    jourJ: null,
    fa: f,
    demarches: dem.list
  };
}

/* ============================================================
   ÉCRAN 3 — Jour J à l'aéroport (maquette 03)
   ============================================================ */
function viewJourJ() {
  const t = currentTrip();
  let body = "";
  if (t.jourJ) {
    const j = t.jourJ;
    const steps = j.escale.steps.map((s, i) => {
      const isLast = i === j.escale.steps.length - 1;
      const dot = s.time
        ? `<div class="dot" style="background:${i === 0 ? "var(--gold)" : "var(--ink)"}"></div>`
        : '<div class="dot" style="background:transparent"></div>';
      const line = !isLast ? '<div class="bar"></div>' : "";
      const main = s.time ? `<div style="font-size:13.5px;line-height:1.45"><b>${esc(s.time)}</b> · ${esc(s.text)}</div>`
        : `<div style="font-size:13px;color:var(--mut);line-height:1.5;margin:4px 0 8px">${s.note}</div>`;
      return `<div class="escale"><div class="rail">${dot}${line}</div><div style="flex:1">${main}</div></div>`;
    }).join("");
    body = `
      ${j.alert ? `<div class="alert-amber">${ICONS.warn}<div>${j.alert}</div></div>` : ""}
      <div class="card" style="padding:14px 18px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:15px;font-weight:800;color:var(--ink)">${esc(j.flightName)}</span>
          <span class="chip ok">${esc(j.status)}</span>
        </div>
        <div class="route" style="margin-top:10px">
          <div><div class="code" style="font-size:26px">${esc(j.legFrom.code)}</div><div class="city">${esc(j.legFrom.city)} · ${esc(j.legFrom.time)}</div></div>
          <div class="mid"><div class="dur">${esc(j.legMidTop)}</div><div class="line"></div><div class="dur">${esc(j.legMidBottom)}</div></div>
          <div style="text-align:right"><div class="code" style="font-size:26px">${esc(j.legTo.code)}</div><div class="city">${esc(j.legTo.city)} · ${esc(j.legTo.time)}</div></div>
        </div>
        <div class="meta">${j.meta.map(m => `<span>${esc(m)}</span>`).join("")}</div>
        <div class="fresh" style="margin-top:11px">${esc(j.freshness)}</div>
      </div>
      <div class="card" style="padding:14px 18px">
        <div style="font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--ink);margin-bottom:9px">${esc(j.escale.title)}</div>
        ${steps}
      </div>
      <div>
        <div class="sec-title" style="margin-bottom:9px">À l'aéroport, en un toucher</div>
        <div class="quick-grid">
          <button class="quick" data-quick="Boutiques">${ICONS.bag}Boutiques</button>
          <button class="quick" data-quick="Pharmacie">${ICONS.med}Pharmacie</button>
          <button class="quick" data-quick="Manger">${ICONS.food}Manger</button>
          <button class="quick" data-quick="Salons">${ICONS.lounge}Salons</button>
        </div>
      </div>
      <button class="btn gold" id="bpBtn" style="padding:13px">Voir la carte d'embarquement</button>`;
    return `<div class="screen">
      ${headerHTML(j.eyebrow, j.title, "")}
      <div class="content" style="gap:10px;padding-top:9px">
        ${tripSwitcher(t.id)}
        ${body}
      </div>
    </div>`;
  }
  body = `
    <div class="card" style="padding:14px 18px">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span style="font-size:15px;font-weight:800;color:var(--ink)">${esc(t.travelers)}</span>
        <span class="chip ok">${esc(t.status)}</span>
      </div>
      ${routeHTML(t, 26)}
      <div class="meta">${t.meta.map(m => `<span>${esc(m)}</span>`).join("")}</div>
      <div class="fresh" style="margin-top:11px">${esc(t.freshness || "")}</div>
    </div>
    <div class="note-soft">Le jour du départ, vous trouverez ici le statut du vol en direct, la porte d'embarquement, l'escale expliquée en simple et les accès rapides de l'aéroport : boutiques, pharmacie, manger, salons.</div>`;
  return `<div class="screen">
    ${headerHTML("Jour J · " + t.dateLabel, t.travelers, "")}
    <div class="content" style="gap:10px;padding-top:9px">
      ${tripSwitcher(t.id)}
      ${body}
    </div>
  </div>`;
}

/* Jour J — accès rapides de l'aéroport : contenu pratique réel et
   stable + lien direct vers la page officielle de l'aéroport quand
   elle existe. Aucune impasse « ça arrive ». */
function airportSheet(t, kind) {
  const code = t.jourJ ? t.jourJ.legFrom.code : (t.from ? t.from.code : "");
  const ap = AIRPORT_SERVICES[code];
  if (!ap) {
    openSheet(`${sheetHead(kind + " à l'aéroport")}
      <p style="font-size:14.5px;line-height:1.6;margin-top:10px">Pour cet aéroport, suivez les panneaux « ${esc(kind)} » après l'enregistrement : les services sont regroupés dans le hall des départs et après les contrôles.</p>`);
    return;
  }
  const e = ap.entries[kind] || { text: "", url: "", urlLabel: "" };
  openSheet(`${sheetHead(kind + " · " + ap.name)}
    <p style="font-size:14.5px;line-height:1.6;margin-top:10px">${esc(e.text)}</p>
    ${e.url ? `<a class="btn gold" href="${esc(e.url)}" target="_blank" rel="noopener" style="margin-top:16px">${esc(e.urlLabel)}</a>` : ""}
    <div class="fresh" style="margin-top:12px">Informations pratiques relevées le 30 déc. 2026 — les horaires d'ouverture peuvent varier le jour même.</div>`);
}

function boardingPassSheet(t) {
  const bp = t.jourJ.boardingPass;
  openSheet(`${sheetHead("Carte d'embarquement")}
    <div class="bp">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span style="font-size:15px;font-weight:800;color:var(--ink)">${esc(bp.flight)}</span>
        <span class="chip gold">${esc(bp.date)}</span>
      </div>
      <div class="bp-grid">
        <div><div class="lab">Départ</div><div class="val">${esc(bp.from)}</div></div>
        <div style="text-align:right"><div class="lab">Arrivée</div><div class="val">${esc(bp.to)}</div></div>
      </div>
      <div class="bp-grid">
        <div><div class="lab">Embarquement</div><div class="val">${esc(bp.boarding)}</div></div>
        <div><div class="lab">Porte</div><div class="val">${esc(bp.gate)}</div></div>
        <div style="text-align:right"><div class="lab">Voyageurs</div><div class="val">${esc(bp.passengers)}</div></div>
      </div>
      <div class="qr" aria-hidden="true"></div>
      <div style="text-align:center" class="fresh">Présentez cette carte à l'embarquement.</div>
    </div>`);
}

/* ============================================================
   ÉCRAN 4 — Destination (maquette 04)
   ============================================================ */
function destItems() {
  const q = destSearch.trim().toLowerCase();
  const matchQ = it => !q || (it.name + " " + it.desc).toLowerCase().includes(q);
  const matchF = it => destFilter === "tout" ? true
    : destFilter === "aeroport" ? it.zone === "aeroport"
    : destFilter === "ville" ? it.zone === "ville"
    : destFilter === "ouvert" ? it.open === true : true;
  return {
    activities: DESTINATION.activities.filter(a => matchQ(a) && matchF(a)),
    shops: DESTINATION.shops.filter(s => matchQ(s) && matchF(s))
  };
}
function viewDestination() {
  const { activities, shops } = destItems();
  const filters = [["tout", "Tout"], ["aeroport", "À l'aéroport"], ["ville", "En ville"], ["ouvert", "Ouvert"]];
  const actHTML = activities.map((a, i) => `
    <button class="card activity" data-activity="${esc(a.name)}">
      <span class="thumb" style="background:${a.gradient}"><span class="price-tag">${esc(a.price)}</span></span>
      <span class="body">
        <span class="name">${esc(a.name)}</span>
        <span class="desc" style="display:block">${esc(a.desc)}</span>
        <span class="foot"><span style="font-size:12.5px;font-weight:700;color:#43536a">${esc(a.duration)}</span><span class="link-gold">${a.action.type === "book" ? "Voir et réserver ›" : a.action.type === "infos" ? "Infos pratiques ›" : "Itinéraire ›"}</span></span>
      </span>
    </button>`).join("");
  const shopHTML = shops.map(s => `
    <button class="card shop" data-maps="${esc(s.mapsQuery)}">
      <div class="name">${esc(s.name)}</div>
      <div class="desc">${esc(s.desc)}</div>
      <div style="font-size:12.5px;color:var(--gold);font-weight:800;margin-top:7px">Itinéraire ›</div>
    </button>`).join("");
  return `<div class="screen">
    ${headerHTML("Destination", DESTINATION.city, DESTINATION.subtitle)}
    <div class="content" style="gap:10px;padding-top:8px">
      ${tripSwitcher(currentTrip().id)}
      <div class="searchbar">${ICONS.search}<input id="destSearch" type="search" placeholder="${esc(DESTINATION.searchPlaceholder)}" value="${esc(destSearch)}"></div>
      <div class="filters">${filters.map(([k, l]) => `<button class="chip filter ${destFilter === k ? "active" : ""}" data-filter="${k}">${l}</button>`).join("")}</div>
      <div class="sec-title">Activités à faire</div>
      ${actHTML || '<div class="empty-note">Aucune activité dans cette sélection pour le moment. Touchez « Tout » pour tout revoir.</div>'}
      <div class="sec-title">Boutiques près de vous</div>
      ${shops.length ? `<div class="shops-row">${shopHTML}</div>` : '<div class="empty-note">Aucune boutique dans cette sélection pour le moment.</div>'}
      <div class="fresh" style="padding:0 4px">${esc(DESTINATION.freshness)}</div>
    </div>
  </div>`;
}
function activitySheet(a) {
  const maps = appleDirections(a.name + " Kinshasa");
  let mainBtn = "";
  if (a.action.type === "book") {
    mainBtn = `<a class="btn gold" href="${esc(a.action.url)}" target="_blank" rel="noopener">${esc(a.action.label)}</a>`;
  } else if (a.action.type === "infos") {
    mainBtn = `<a class="btn gold" href="${esc(a.action.url)}" target="_blank" rel="noopener">${esc(a.action.label)}</a>`;
  }
  openSheet(`${sheetHead(esc(a.name))}
    <p style="font-size:14.5px;line-height:1.6;color:var(--txt);margin-top:10px">${esc(a.detail)}</p>
    <div class="meta"><span>${esc(a.price)}</span><span>${esc(a.duration)}</span></div>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:16px">
      ${mainBtn}
      <a class="btn ghost" href="${maps}" target="_blank" rel="noopener">Itinéraire</a>
    </div>
    <div class="fresh" style="margin-top:12px">${esc(DESTINATION.freshness)}</div>`);
}

/* ============================================================
   ÉCRAN 5 — Séjour (maquette 05)
   ============================================================ */
function viewSejour() {
  const t = currentTrip();
  const rows = SEJOUR.rows.map(r => `
    <button class="card stay-row" data-stay="${esc(r.name)}">
      <span class="stay-icon">${ICONS[r.icon]}</span>
      <span style="flex:1"><span class="name">${esc(r.name)}</span>
      <span class="desc" style="display:block">${esc(r.desc)}</span></span>
      <span style="color:var(--gold);font-weight:800;font-size:18px">›</span>
    </button>`).join("");
  const health = SEJOUR.health.items.map(it => `
    <button class="health-item" data-maps="${esc(it.mapsQuery)}">
      <span><span class="name">${esc(it.name)}</span><br><span class="desc">${esc(it.desc)}</span></span>
      <span class="link-gold">Itinéraire ›</span>
    </button>`).join("");
  return `<div class="screen">
    ${headerHTML(SEJOUR.eyebrow, SEJOUR.title, "")}
    <div class="content" style="gap:10px;padding-top:9px">
      ${tripSwitcher(t.id)}
      ${rows}
      <button class="btn gold" id="stayAgentBtn" style="padding:13px">Construire ce séjour avec l'assistant</button>
      <div class="sec-title">La frise du séjour</div>
      ${timelineHTML(t)}
      <div class="sec-title">Documents du voyage</div>
      ${docsHTML(t)}
      <div class="sec-title">Budget du voyage</div>
      ${budgetHTML(t)}
      <div class="sec-title">Partage famille</div>
      <div class="card" style="padding:14px 18px">
        <div style="font-size:14.5px;line-height:1.55">Envoyez l'itinéraire de <b>${esc(t.travelers)}</b> à la famille : un lien en lecture seule, ouvrable sans l'application. L'assistant compose aussi le message qui l'accompagne.</div>
        <div style="display:flex;flex-direction:column;gap:9px;margin-top:12px">
          <button class="btn primary" id="shareBtn" style="padding:13px">Préparer le partage avec l'assistant</button>
        </div>
      </div>
      <div class="health">
        <div style="display:flex;align-items:center;gap:10px">${ICONS.cross}<h3>${esc(SEJOUR.health.title)}</h3></div>
        <div class="sub">${esc(SEJOUR.health.sub)}</div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:11px">
          ${health}
          <a class="btn red" href="tel:112" style="padding:12px;font-size:15px">Appeler les urgences</a>
        </div>
        <div style="font-size:11.5px;color:#8a5a4f;margin-top:11px">${esc(SEJOUR.health.freshness)}</div>
      </div>
    </div>
  </div>`;
}

/* ============================================================
   ÉCRAN 6 — Démarches par voyage (maquette 06)
   ============================================================ */
function demarcheState(trip, idx) {
  const key = trip.id + ":" + idx;
  return store.demarcheStates[key] || trip.demarches[idx].state;
}
function viewDemarches(tripId) {
  const t = getTrip(tripId || store.currentTripId);
  const flightShort = t.flightLine.split(" · ")[0];
  const steps = t.demarches.map((d, i) => {
    const st = demarcheState(t, i);
    const check = st === "done"
      ? `<span class="step-check done">${ICONS.checkWhite}</span>`
      : `<span class="step-check ${st === "todo" ? "todo" : "later"}"></span>`;
    const chipCls = st === "done" ? "chip ok" : (d.state === "todo" ? "chip amber" : "chip grey");
    const chipTxt = st === "done" && d.state !== "done" ? "Fait" : d.chip;
    return `<div class="card step-card">
      <button data-step="${i}" aria-label="Marquer comme fait ou à faire" style="padding:0">${check}</button>
      <div class="step-body">
        <div class="step-name">${esc(d.name)}</div>
        <div class="step-desc">${esc(d.desc)}</div>
        <div class="step-chip"><span class="${chipCls}">${esc(chipTxt)}</span></div>
      </div>
      ${d.action ? `<button class="link-gold" data-step-action="${i}">${esc(d.action)} ›</button>` : ""}
    </div>`;
  }).join("");
  return `<div class="screen">
    ${headerHTML("Démarches · Voyage du " + t.demarchesDate, "Formalités du voyage", `${esc(t.travelers)} · ${esc(flightShort)}, ${esc(t.from.city)} → ${esc(t.to.city)}.`, true)}
    <div class="content" style="gap:9px;padding-top:7px">
      ${alertsHTML(t)}
      ${steps}
      <div class="banner-green">${ICONS.refresh}<div><b>Toujours à jour :</b> ${esc(t.demarchesBanner)}</div></div>
      <div style="text-align:center;font-size:12.5px;color:var(--mut)">Touchez le cercle d'une démarche pour la marquer comme faite.</div>
    </div>
  </div>`;
}
function demarcheSheet(t, d) {
  openSheet(`${sheetHead(esc(d.name))}
    <p style="font-size:14.5px;line-height:1.6;margin-top:10px">${esc(d.desc)}</p>
    <div class="step-chip"><span class="chip amber">${esc(d.chip)}</span></div>
    ${d.link ? `<a class="btn gold" href="${esc(d.link)}" target="_blank" rel="noopener" style="margin-top:16px">${esc(d.linkLabel || "Ouvrir la page officielle")}</a>` : ""}
    <div class="banner-green" style="margin-top:16px">${ICONS.refresh}<div><b>Toujours à jour :</b> ${esc(t.demarchesBanner)}</div></div>`);
}

/* ============================================================
   PROFIL (onglet présent dans la maquette, écran simple)
   ============================================================ */
function viewProfil() {
  const names = allTrips().map(t => t.travelers).join(" · ");
  return `<div class="screen">
    ${headerHTML("Profil", "Larissa Kupona", "Vous suivez les voyages de votre famille, au même endroit.")}
    <div class="content" style="gap:14px;padding-top:10px">
      <div class="card" style="padding:6px 18px">
        <div class="profile-row"><span class="k">Voyages suivis</span><span class="v">${allTrips().length}</span></div>
        <div class="profile-row"><span class="k">Voyageurs</span><span class="v" style="text-align:right">${esc(names)}</span></div>
        <div class="profile-row"><span class="k">Alertes de changement de vol</span><span class="v">Activées</span></div>
        <div class="profile-row"><span class="k">Langue</span><span class="v">Français</span></div>
      </div>
      <div class="note-soft">Vos voyages ajoutés restent gardés sur cet appareil. Les horaires affichés portent toujours leur source et leur date de mise à jour.</div>
    </div>
  </div>`;
}

/* ---------- routage ---------- */
const ROUTES = {
  "": viewVoyages, "voyages": viewVoyages,
  "ajout": viewAjout,
  "ajout-photo": viewAjoutPhoto,
  "ajout-reference": viewAjoutReference,
  "ajout-email": viewAjoutEmail,
  "ajout-manuel": viewAjoutManuel,
  "lecture": viewLecture,
  "ajout-lu": viewAjoutLu,
  "jourj": viewJourJ,
  "destination": viewDestination,
  "sejour": viewSejour,
  "profil": viewProfil
};
const TAB_OF = {
  "": "voyages", "voyages": "voyages", "ajout": "voyages", "ajout-photo": "voyages",
  "ajout-reference": "voyages", "ajout-email": "voyages", "ajout-manuel": "voyages",
  "lecture": "voyages", "ajout-lu": "voyages", "demarches": "voyages",
  "jourj": "jourj", "destination": "destination", "sejour": "sejour", "profil": "profil"
};

function render() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [name, param] = raw.split("/");
  let html;
  if (name === "demarches") html = viewDemarches(param);
  else if (name === "partage") html = viewPartage(param);
  else html = (ROUTES[name] || viewVoyages)();
  $view.innerHTML = html;
  const fab = document.getElementById("assistantFab");
  if (fab) fab.hidden = (name === "partage");
  const active = TAB_OF[name] || "voyages";
  $tabs.forEach(b => b.classList.toggle("active", b.dataset.nav === active));
  const content = $view.querySelector(".content");
  if (content) content.scrollTop = 0;
  bindView(name, param);
}

function bindView(name, param) {
  $view.querySelectorAll("[data-go]").forEach(el =>
    el.addEventListener("click", () => { location.hash = "#/" + el.dataset.go; }));
  $view.querySelectorAll("[data-follow]").forEach(el =>
    el.addEventListener("click", () => { setCurrentTrip(el.dataset.follow); location.hash = "#/jourj"; }));
  $view.querySelectorAll("[data-demarches]").forEach(el =>
    el.addEventListener("click", () => { location.hash = "#/demarches/" + el.dataset.demarches; }));
  $view.querySelectorAll("[data-trip]").forEach(el =>
    el.addEventListener("click", () => { setCurrentTrip(el.dataset.trip); render(); }));

  if (name === "ajout-photo") {
    const input = document.getElementById("photoInput");
    input.addEventListener("change", async () => {
      const f = input.files && input.files[0];
      if (!f) return;
      if (pendingPhotoURL) URL.revokeObjectURL(pendingPhotoURL);
      pendingPhotoURL = URL.createObjectURL(f);
      startReading();
      try {
        const text = await ocrImage(f);
        handleParsedText(text, "photo");
      } catch (e) {
        showParseError("photo", ["la lecture de l'image (" + (e && e.message ? e.message : "erreur inconnue") + ")"]);
      }
    });
  }
  if (name === "ajout-reference") {
    const btn = document.getElementById("refBtn");
    btn.addEventListener("click", () => {
      const err = document.getElementById("refError");
      const fail = msg => { err.innerHTML = '<div class="error-msg">' + msg + "</div>"; };
      const ref = document.getElementById("refInput").value.trim().toUpperCase();
      const flightRaw = document.getElementById("refFlight").value.trim().toUpperCase().replace(/[\s-]/g, "");
      const date = document.getElementById("refDate").value;
      const nameVal = document.getElementById("refName").value.trim();
      if (ref.length < 5) { fail("Cette référence semble trop courte : elle compte 6 lettres et chiffres sur votre billet."); return; }
      const fm = flightRaw.match(/^([A-Z]{2}|[A-Z][0-9]|[0-9][A-Z])(\d{1,4})$/);
      if (!fm || !AIRLINES[fm[1]]) { fail("Numéro de vol non reconnu. Écrivez-le comme sur le billet, par exemple SN 357 ou ET 98."); return; }
      if (!date) { fail("Choisissez la date du départ, elle est nécessaire pour retrouver le vol."); return; }
      const ident = fm[1] + fm[2];
      const f = volsFlight(ident, date);
      if (!f) {
        fail("Le vol " + esc(ident) + " du " + esc(dateLabelFr(date)) + " ne figure pas dans les données FlightAware récupérées" +
          (VOLS ? " le " + esc(VOLS.generated_at_label) : "") +
          ". Une référence seule ne peut pas être interrogée auprès des compagnies. Vous pouvez saisir les horaires à la main ci-dessous.");
        return;
      }
      pendingPhotoURL = null;
      finishReading(buildTripFromVols(f, ref, nameVal));
    });
  }
  if (name === "ajout-email") {
    const btn = document.getElementById("mailBtn");
    btn.addEventListener("click", () => {
      const text = document.getElementById("mailText").value;
      if (!text.trim()) {
        document.getElementById("mailError").innerHTML =
          '<div class="error-msg">Collez d\'abord le texte de l\'e-mail de confirmation de la compagnie.</div>';
        return;
      }
      pendingPhotoURL = null;
      startReading();
      setTimeout(() => handleParsedText(text, "email"), 500);
    });
  }
  if (name === "ajout-manuel") {
    document.getElementById("manualForm").addEventListener("submit", e => {
      e.preventDefault();
      const g = id => document.getElementById(id).value.trim();
      const dateVal = g("mDate");
      const d = dateVal ? new Date(dateVal + "T12:00:00") : null;
      const dateLabel = d ? d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "";
      const hh = v => v.replace(":", "h");
      const trip = {
        id: "ajoute-" + Date.now(), featured: false,
        travelers: g("mTravelers"), subtitle: g("mFromCity") + " → " + g("mToCity") + " · saisi à la main",
        status: "Billet confirmé",
        from: { code: g("mFromCode").toUpperCase(), city: g("mFromCity"), time: hh(g("mDep")) },
        to: { code: g("mToCode").toUpperCase(), city: g("mToCity"), time: hh(g("mArr")) },
        flightLine: g("mFlight"), legNote: "vol saisi à la main",
        dateLabel, demarchesDate: d ? d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) : "",
        demarchesBanner: "sources compagnie et autorités du pays de destination",
        meta: [dateLabel, "Saisie manuelle"],
        freshness: "Source : saisie manuelle · ajouté le " + todayFr(),
        destination: g("mToCity"), jourJ: null,
        demarches: [
          { name: "Santé et documents d'entrée", desc: "Vaccins et documents exigés par le pays d'arrivée : à vérifier pour ce voyage.", state: "todo", chip: "À faire · avant le départ", action: "Relire" },
          { name: "Conditions d'entrée", desc: "Visa, santé, documents à présenter à l'arrivée : à relire pour ce voyage.", state: "todo", chip: "À vérifier", action: "Relire" },
          { name: "Documents à préparer", desc: "Billet, passeport, formulaires : tout au même endroit, dans le coffre du séjour.", state: "later", chip: "À vérifier · la veille du départ", action: "Voir" }
        ]
      };
      store.userTrips.push(trip); setCurrentTrip(trip.id); save();
      toast("Voyage ajouté à Mes voyages");
      location.hash = "#/voyages";
    });
  }
  if (name === "ajout-lu") {
    const btn = document.getElementById("confirmAdd");
    if (btn) btn.addEventListener("click", () => {
      store.userTrips.push(pendingTrip); setCurrentTrip(pendingTrip.id); save();
      toast("Voyage ajouté à Mes voyages");
      render();
    });
  }
  if (name === "jourj") {
    const bp = document.getElementById("bpBtn");
    if (bp) bp.addEventListener("click", () => boardingPassSheet(currentTrip()));
    $view.querySelectorAll("[data-quick]").forEach(el =>
      el.addEventListener("click", () => airportSheet(currentTrip(), el.dataset.quick)));
  }
  if (name === "destination") {
    const input = document.getElementById("destSearch");
    input.addEventListener("input", () => {
      destSearch = input.value;
      const pos = input.selectionStart;
      render();
      const again = document.getElementById("destSearch");
      again.focus(); again.setSelectionRange(pos, pos);
    });
    $view.querySelectorAll("[data-filter]").forEach(el =>
      el.addEventListener("click", () => { destFilter = el.dataset.filter; render(); }));
    $view.querySelectorAll("[data-activity]").forEach(el =>
      el.addEventListener("click", () => {
        const a = DESTINATION.activities.find(x => x.name === el.dataset.activity);
        if (a) activitySheet(a);
      }));
    $view.querySelectorAll("[data-maps]").forEach(el =>
      el.addEventListener("click", () => {
        window.open(appleDirections(el.dataset.maps), "_blank");
      }));
  }
  if (name === "sejour") {
    $view.querySelectorAll("[data-stay]").forEach(el =>
      el.addEventListener("click", () => {
        const n = el.dataset.stay;
        if (n === "Logement") openAssistant("logement");
        else if (n === "Transport") openAssistant("transport");
        else activitiesSheet();
      }));
    const sab = document.getElementById("stayAgentBtn");
    if (sab) sab.addEventListener("click", () => openAssistant("sejour"));
    const shb = document.getElementById("shareBtn");
    if (shb) shb.addEventListener("click", () => openAssistant("partage"));
    bindSejourBlocks();
    $view.querySelectorAll("[data-maps]").forEach(el =>
      el.addEventListener("click", () => {
        window.open(appleDirections(el.dataset.maps), "_blank");
      }));
  }
  if (name === "demarches") {
    const t = getTrip(param || store.currentTripId);
    $view.querySelectorAll("[data-step]").forEach(el =>
      el.addEventListener("click", () => {
        const i = Number(el.dataset.step);
        const key = t.id + ":" + i;
        const cur = demarcheState(t, i);
        if (cur === "done") delete store.demarcheStates[key];
        else store.demarcheStates[key] = "done";
        save(); render();
      }));
    $view.querySelectorAll("[data-step-action]").forEach(el =>
      el.addEventListener("click", () => demarcheSheet(t, t.demarches[Number(el.dataset.stepAction)])));
  }
}

$tabs.forEach(b => b.addEventListener("click", () => { location.hash = "#/" + b.dataset.nav; }));
window.addEventListener("hashchange", render);
/* render() et loadVols() sont lancés tout en bas du fichier, après la
   déclaration de toutes les constantes des blocs ajoutés (frise,
   budget, assistant), pour qu'une ouverture directe sur #/sejour
   fonctionne aussi. */

/* ============================================================
   EXPANSION — « Je veux tout », avec l'assistant intégré partout.
   Frise du séjour, coffre de documents (hors ligne, sur l'appareil),
   budget EUR/CDF, alertes calculées, partage famille, et l'assistant
   CAP : un spécialiste du voyage, présent sur chaque écran, qui
   connaît le voyage en cours et mène aux réservations directes.
   Aucune fausse connexion : l'assistant travaille sur les données
   vérifiées embarquées (HOTELS, TRANSPORTS, KB) et sur les données
   réelles du voyage (FlightAware, coffre, budget).
   ============================================================ */

/* ---------- argent ---------- */
const USD_PER_EUR = 1.06; // ordre de grandeur relevé le 30 déc. 2026
const EXPENSE_CATS = ["Transport", "Repas", "Logement", "Activités", "Santé", "Achats", "Autre"];
function toEUR(amount, currency) {
  if (currency === "EUR") return amount;
  if (currency === "USD") return amount / USD_PER_EUR;
  if (currency === "CDF") return amount / (store.rateCDF || 2460);
  return amount;
}
function fmtEUR(v) { return Math.round(v).toLocaleString("fr-FR") + " €"; }
function fmtCDF(v) { return Math.round(v).toLocaleString("fr-FR") + " FC"; }
function fmtMoney(amount, currency) {
  if (currency === "EUR") return fmtEUR(amount);
  if (currency === "USD") return Math.round(amount).toLocaleString("fr-FR") + " $";
  return fmtCDF(amount);
}
function tripExpenses(t) { return store.expenses[t.id] || []; }
function spentEUR(t) { return tripExpenses(t).reduce((s, e) => s + toEUR(e.amount, e.currency), 0); }

/* ---------- alertes calculées ----------
   Calculées à l'ouverture de l'application et à chaque
   rafraîchissement des données de vol. CAP est une page statique :
   elle n'alerte pas en arrière-plan, et elle le dit. */
function depDateTime(t) {
  if (t.fa && t.fa.legs && t.fa.legs.length) return new Date(t.fa.legs[0].dep_iso);
  if (t.dateISO) {
    const tm = (t.from && t.from.time || "12h00").replace("h", ":");
    return new Date(t.dateISO + "T" + tm + ":00");
  }
  return null;
}
function computeAlerts(t) {
  const out = [];
  (store.changes[t.id] || []).forEach((c, i) =>
    out.push({ key: "chg" + i + c.at, level: "urgent", text: c.text + " Vérifiez la nouvelle heure avant de partir." }));
  const dep = depDateTime(t);
  const now = new Date();
  if (dep) {
    const checkinAt = new Date(dep.getTime() - 24 * 3600 * 1000);
    if (now >= checkinAt && now < dep) {
      out.push({ key: "checkin", level: "urgent", text: "L'enregistrement en ligne est ouvert pour le vol de " + t.travelers + " (il a ouvert le " + checkinAt.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) + " à " + checkinAt.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", "h") + "). Enregistrez-vous maintenant : pour une correspondance, avoir la carte du second vol change tout." });
    } else if (now < checkinAt && (checkinAt - now) < 72 * 3600 * 1000) {
      out.push({ key: "checkin-soon", level: "info", text: "L'enregistrement en ligne ouvre le " + checkinAt.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) + " à " + checkinAt.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", "h") + ", 24 heures avant le départ." });
    }
  }
  if (t.fa && t.fa.legs && t.fa.legs.length > 1) {
    const l1 = t.fa.legs[0], l2 = t.fa.legs[1];
    const mins = Math.round((new Date(l2.dep_iso) - new Date(l1.arr_iso)) / 60000);
    if (mins > 0 && mins <= 100) {
      out.push({ key: "escale", level: "info", text: "Correspondance de " + Math.floor(mins / 60) + " h " + (mins % 60 ? (mins % 60) + " min " : "") + "à " + l1.to.city + " (" + l1.to.code + ") : c'est le minimum recommandé par Paris Aéroport pour un même terminal. Enregistrez-vous en ligne dès l'ouverture, et à l'arrivée suivez les panneaux « Correspondances » sans repasser par la sortie. Les bagages suivent jusqu'à destination sur ce billet unique." });
    }
  }
  (t.demarches || []).forEach((d, i) => {
    if (/visa de transit/i.test(d.name) && demarcheState(t, i) !== "done") {
      out.push({ key: "vta", level: "info", text: "Point d'attention, transit à CDG : un passeport de RDC sans titre de séjour européen valide exige un visa de transit aéroportuaire pour cette correspondance. Vérifiez le document de chaque voyageur — c'est le point qui bloque le plus de voyages." });
    }
  });
  const docs = store.docs[t.id] || [];
  if (!docs.length) {
    out.push({ key: "docs-vide", level: "info", text: "Le coffre de documents de ce voyage est vide : ajoutez le billet et les passeports pour les avoir sous la main, même sans réseau." });
  }
  const todos = (t.demarches || []).filter((d, i) => demarcheState(t, i) !== "done").length;
  if (todos && dep && (dep - now) < 7 * 86400000 && dep > now) {
    out.push({ key: "demarches", level: "info", text: todos + " démarche" + (todos > 1 ? "s restent" : " reste") + " à boucler avant le départ de " + t.travelers + ". L'assistant peut vous les présenter une par une." });
  }
  const cap = (store.caps[t.id] || {}).total;
  if (cap) {
    const spent = spentEUR(t);
    if (spent >= cap) out.push({ key: "budget-over", level: "urgent", text: "Budget du séjour dépassé : " + fmtEUR(spent) + " dépensés pour un plafond de " + fmtEUR(cap) + "." });
    else if (spent >= cap * 0.8) out.push({ key: "budget-80", level: "info", text: "Budget du séjour : " + fmtEUR(spent) + " sur " + fmtEUR(cap) + " — vous approchez du plafond fixé." });
  }
  return out;
}
function alertsHTML(t) {
  const alerts = computeAlerts(t);
  const head = `<div class="fresh" style="padding:0 4px">Alertes calculées à l'ouverture de l'application et au rafraîchissement des données de vol — CAP ne surveille pas en arrière-plan.</div>`;
  if (!alerts.length) return head + `<div class="banner-green">${ICONS.check}<div>Aucune alerte pour ce voyage pour le moment.</div></div>`;
  return head + alerts.map(a => `<div class="${a.level === "urgent" ? "alert-amber" : "note-soft"}" style="${a.level === "urgent" ? "" : "border-color:#d8e2ec"}">${a.level === "urgent" ? ICONS.warn : ICONS.refresh}<div>${esc(a.text)}</div></div>`).join("");
}

/* ---------- frise du séjour ---------- */
function buildTimeline(t) {
  const items = [];
  if (t.fa && t.fa.legs) {
    t.fa.legs.forEach(l => items.push({
      dateISO: l.dep_date, time: l.dep, kind: "vol",
      title: t.fa.ident_iata.replace(/^([A-Z0-9]{2})(\d+)$/, "$1 $2") + " · " + l.from.code + " → " + l.to.code,
      sub: "Départ " + l.dep + " · arrivée " + l.arr + (l.arr_date !== l.dep_date ? " (le " + new Date(l.arr_date + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) + ")" : "") + " · statut : " + t.fa.status_label.toLowerCase(),
      url: "", urlLabel: "", manual: false
    }));
  } else if (t.dateISO) {
    items.push({
      dateISO: t.dateISO, time: t.from.time || "", kind: "vol",
      title: t.flightLine + " · " + t.from.code + " → " + t.to.code,
      sub: "Départ " + (t.from.time || "") + " · arrivée " + (t.to.time || ""),
      url: "", urlLabel: "", manual: false
    });
  }
  (store.stayItems[t.id] || []).forEach(it => items.push(Object.assign({ manual: true }, it)));
  items.sort((a, b) => (a.dateISO + " " + (a.time || "")) < (b.dateISO + " " + (b.time || "")) ? -1 : 1);
  return items;
}
const KIND_LABEL = { vol: "Vol", hotel: "Logement", transport: "Transport", train: "Train", voiture: "Location de voiture", activite: "Activité", autre: "Séjour" };
function timelineHTML(t) {
  const items = buildTimeline(t);
  if (!items.length) return `<div class="empty-note">La frise est vide pour ce voyage. Ajoutez vos vols et vos éléments de séjour, ou laissez l'assistant la construire avec vous.</div>
    <button class="btn ghost" data-add-stay style="margin-top:10px">Ajouter un élément au séjour</button>`;
  const rows = items.map(it => `
    <div class="tl-item">
      <div class="tl-dot"></div>
      <div style="flex:1">
        <div class="tl-when">${esc(new Date(it.dateISO + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }))}${it.time ? " · " + esc(it.time) : ""} · ${esc(KIND_LABEL[it.kind] || "Séjour")}</div>
        <div class="tl-title">${esc(it.title)}</div>
        ${it.sub ? `<div class="tl-sub">${esc(it.sub)}</div>` : ""}
        ${it.url ? `<a class="link-gold" href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.urlLabel || "Réserver")} ›</a>` : ""}
      </div>
      ${it.manual ? `<button class="mini-x" data-del-stay="${esc(it.id)}" aria-label="Retirer cet élément">×</button>` : ""}
    </div>`).join("");
  return `<div class="card" style="padding:14px 18px"><div class="tl">${rows}</div>
    <button class="btn ghost" data-add-stay style="margin-top:12px">Ajouter un élément (train, hôtel, voiture, activité…)</button></div>`;
}

/* ---------- coffre de documents (fichiers dans IndexedDB) ---------- */
let _db = null;
function docsDb() {
  return new Promise((res, rej) => {
    if (_db) return res(_db);
    const rq = indexedDB.open("cap-docs", 1);
    rq.onupgradeneeded = () => { rq.result.createObjectStore("files"); };
    rq.onsuccess = () => { _db = rq.result; res(_db); };
    rq.onerror = () => rej(rq.error);
  });
}
async function docPut(id, blob) {
  const db = await docsDb();
  return new Promise((res, rej) => {
    const tx = db.transaction("files", "readwrite");
    tx.objectStore("files").put(blob, id);
    tx.oncomplete = res; tx.onerror = () => rej(tx.error);
  });
}
async function docGet(id) {
  const db = await docsDb();
  return new Promise((res, rej) => {
    const rq = db.transaction("files").objectStore("files").get(id);
    rq.onsuccess = () => res(rq.result || null); rq.onerror = () => rej(rq.error);
  });
}
async function docDel(id) {
  const db = await docsDb();
  return new Promise((res, rej) => {
    const tx = db.transaction("files", "readwrite");
    tx.objectStore("files").delete(id);
    tx.oncomplete = res; tx.onerror = () => rej(tx.error);
  });
}
const DOC_CLASSES = ["Billet", "Réservation", "Assurance", "Visa", "Autre"];
function docsHTML(t) {
  const docs = store.docs[t.id] || [];
  const list = docs.length ? docs.map(d => `
    <div class="doc-row">
      <span class="chip gold">${esc(d.cls)}</span>
      <span style="flex:1"><span class="doc-name">${esc(d.name)}</span>
      <span class="doc-fields">${esc([d.fields && d.fields.ref ? "Réf. " + d.fields.ref : "", d.fields && d.fields.date ? d.fields.date : "", d.fields && d.fields.person ? d.fields.person : ""].filter(Boolean).join(" · ") || "Ajouté le " + esc(d.addedAt))}</span></span>
      <button class="link-gold" data-doc-open="${esc(d.id)}">Ouvrir</button>
      <button class="mini-x" data-doc-del="${esc(d.id)}" aria-label="Supprimer ce document">×</button>
    </div>`).join("") : `<div class="empty-note">Aucun document pour ce voyage. Ajoutez le billet, les réservations, l'assurance et le visa : ils restent sur ce téléphone, accessibles sans réseau.</div>`;
  return `<div class="card" style="padding:14px 18px">
    ${list}
    <div style="display:flex;flex-direction:column;gap:9px;margin-top:12px">
      <button class="btn primary" data-doc-add style="padding:13px">Ajouter un document (photo ou fichier)</button>
      <button class="btn ghost" data-doc-agent style="padding:13px">Ajouter avec l'assistant (il lit et classe)</button>
    </div>
    <div class="fresh" style="margin-top:11px">Vos documents vivent sur ce téléphone (stockage local du navigateur), jamais envoyés à un serveur : c'est un choix de confidentialité. Ils restent disponibles hors ligne, comme l'application.</div>
  </div>`;
}

/* Classification proposée par l'assistant : lecture du document
   (OCR local pour les images) puis proposition de classe et de
   champs — l'utilisateur confirme ou corrige avant rangement. */
let pendingDoc = null; // {file, tripId, viaChat, parsed, cls}
function classifyDocText(text) {
  const T = foldText(text || "");
  if (/VISA/.test(T)) return "Visa";
  if (/ASSURANCE|GARANTIE ASSISTANCE|CONTRAT D ASSURANCE/.test(T)) return "Assurance";
  if (parseBookingText(text).ok) return "Billet";
  if (/HOTEL|RESERVATION|BOOKING|CONFIRMATION DE SEJOUR|CHECK-IN/.test(T)) return "Réservation";
  return null;
}
async function handleDocFile(file, tripId, viaChat) {
  pendingDoc = { file, tripId, viaChat: !!viaChat, parsed: null, cls: null };
  if (file.type && file.type.startsWith("image/")) {
    toast("Lecture du document…");
    try {
      const text = await ocrImage(file);
      pendingDoc.parsed = parseBookingText(text);
      pendingDoc.cls = classifyDocText(text);
    } catch (e) { /* illisible : l'assistant le dira et demandera la classe */ }
  }
  docConfirmSheet();
}
function docConfirmSheet() {
  const p = pendingDoc; if (!p) return;
  const f = p.parsed;
  const fields = f && (f.ok || f.ref || f.dateISO) ? [f.flightDisplay ? "Vol " + f.flightDisplay : "", f.ref ? "Réf. " + f.ref : "", f.dateISO ? dateLabelFr(f.dateISO) : "", f.passenger || ""].filter(Boolean).join(" · ") : "";
  const read = p.file.type && p.file.type.startsWith("image/")
    ? (p.cls ? `J'ai lu ce document et je propose de le ranger comme <b>${esc(p.cls)}</b>${fields ? " — " + esc(fields) : ""}. Confirmez, ou corrigez la classe :`
             : `Je n'ai pas réussi à lire ce document de façon fiable. Dites-moi ce que c'est, je le range sans inventer son contenu :`)
    : `Ce fichier n'est pas une image lisible par l'assistant. Dites-moi ce que c'est, je le range tel quel :`;
  openSheet(`${sheetHead("Ranger ce document")}
    <p style="font-size:14.5px;line-height:1.6;margin-top:10px">${read}</p>
    <div class="chat-chips" style="margin-top:14px">${DOC_CLASSES.map(c =>
      `<button class="chat-chip ${p.cls === c ? "on" : ""}" data-doc-cls="${esc(c)}">${esc(c)}</button>`).join("")}</div>
    <div class="field" style="margin-top:14px"><label for="docName">Nom du document</label>
      <input id="docName" type="text" value="${esc(p.file.name || "Document")}"></div>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:16px">
      <button class="btn gold" id="docSave">Ranger dans le coffre du voyage</button>
      <button class="btn ghost" onclick="closeSheet()">Annuler</button>
    </div>
    <div class="fresh" style="margin-top:11px">Le document reste sur ce téléphone, jamais envoyé à un serveur.</div>`);
  document.querySelectorAll("[data-doc-cls]").forEach(b =>
    b.addEventListener("click", () => { pendingDoc.cls = b.dataset.docCls; docConfirmSheet(); }));
  document.getElementById("docSave").addEventListener("click", async () => {
    if (!pendingDoc.cls) { toast("Choisissez d'abord la classe du document"); return; }
    const id = "doc-" + Date.now();
    const name = (document.getElementById("docName").value || pendingDoc.file.name || "Document").trim();
    try { await docPut(id, pendingDoc.file); } catch (e) { toast("Le stockage du téléphone a refusé ce fichier"); return; }
    const fp = pendingDoc.parsed;
    (store.docs[pendingDoc.tripId] = store.docs[pendingDoc.tripId] || []).push({
      id, cls: pendingDoc.cls, name,
      fields: fp ? { ref: fp.ref || "", date: fp.dateISO ? dateLabelFr(fp.dateISO) : "", person: fp.passenger || "", flight: fp.flightDisplay || "" } : {},
      addedAt: todayFr(), size: pendingDoc.file.size || 0, type: pendingDoc.file.type || ""
    });
    save();
    const viaChat = pendingDoc.viaChat;
    pendingDoc = null;
    closeSheet();
    toast("Document rangé dans le coffre — disponible hors ligne");
    if (viaChat) { openAssistant(); setTimeout(() => botSay("C'est rangé : <b>" + esc(name) + "</b> est dans le coffre de ce voyage, lisible sans réseau. Vous pouvez l'ouvrir à tout moment depuis l'écran Séjour."), 80); }
    else render();
  });
}

/* ---------- budget ---------- */
function budgetHTML(t) {
  const exps = tripExpenses(t);
  const spent = spentEUR(t);
  const spentCDF = spent * (store.rateCDF || 2460);
  const cap = (store.caps[t.id] || {}).total;
  const capLine = cap ? `<div class="tl-sub">Plafond fixé : ${fmtEUR(cap)} — ${spent >= cap ? "<b style='color:var(--red)'>dépassé</b>" : "reste " + fmtEUR(cap - spent)}</div>` : "";
  const rows = exps.slice(-6).reverse().map(e => `
    <div class="exp-row"><span class="chip grey">${esc(e.cat)}</span>
      <span style="flex:1"><b>${esc(e.label)}</b> <span class="tl-sub">${esc(e.date || "")}</span></span>
      <span class="exp-amt">${esc(fmtMoney(e.amount, e.currency))}</span>
      <button class="mini-x" data-exp-del="${esc(e.id)}" aria-label="Supprimer cette dépense">×</button></div>`).join("");
  return `<div class="card" style="padding:14px 18px">
    <div style="display:flex;justify-content:space-between;align-items:baseline">
      <span style="font-size:21px;font-weight:800;color:var(--ink)">${fmtEUR(spent)}</span>
      <span class="tl-sub">≈ ${fmtCDF(spentCDF)}</span>
    </div>
    ${capLine}
    <div class="tl-sub">Taux utilisé : 1 € = ${Math.round(store.rateCDF || 2460).toLocaleString("fr-FR")} FC (référence du 30 déc. 2026) · <button class="link-gold" data-rate-edit>Modifier le taux</button></div>
    ${rows || '<div class="empty-note" style="margin-top:10px">Aucune dépense notée. Dites-la à l\'assistant (« taxi 25 $ ») ou ajoutez-la à la main. Saisie manuelle uniquement : aucune connexion bancaire.</div>'}
    <div style="display:flex;flex-direction:column;gap:9px;margin-top:12px">
      <button class="btn primary" data-exp-agent style="padding:13px">Ajouter une dépense via l'assistant</button>
      <button class="btn ghost" data-exp-add style="padding:13px">Ajouter à la main</button>
      <button class="btn ghost" data-cap-edit style="padding:13px">${cap ? "Modifier le plafond du séjour" : "Fixer un plafond pour ce séjour"}</button>
    </div>
  </div>`;
}
function budgetSummaryText(t) {
  const spent = spentEUR(t);
  const cap = (store.caps[t.id] || {}).total;
  const byCat = {};
  tripExpenses(t).forEach(e => { byCat[e.cat] = (byCat[e.cat] || 0) + toEUR(e.amount, e.currency); });
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([c, v]) => c + " " + fmtEUR(v)).join(" · ");
  return "Pour le séjour de <b>" + esc(t.travelers) + "</b> : <b>" + fmtEUR(spent) + "</b> dépensés (≈ " + fmtCDF(spent * (store.rateCDF || 2460)) + " au taux affiché)" +
    (cap ? ", pour un plafond de " + fmtEUR(cap) + (spent >= cap ? " — <b>dépassé</b>." : ", il reste " + fmtEUR(cap - spent) + ".") : ". Aucun plafond fixé pour l'instant.") +
    (top ? "<br>Postes principaux : " + esc(top) + "." : "");
}
function parseExpenseText(text) {
  const m = String(text).match(/(\d[\d\s.,]*)\s*(\$|usd|dollars?|€|euros?|eur|fc|cdf|francs?)?/i);
  if (!m) return null;
  const amount = parseFloat(m[1].replace(/\s/g, "").replace(",", "."));
  if (!amount || isNaN(amount)) return null;
  let currency = "EUR";
  const cur = (m[2] || "").toLowerCase();
  if (cur.startsWith("$") || cur.startsWith("usd") || cur.startsWith("dollar")) currency = "USD";
  else if (cur === "fc" || cur.startsWith("cdf") || cur.startsWith("franc")) currency = "CDF";
  const low = foldText(text);
  let cat = "Autre";
  if (/TAXI|COURSE|CHAUFFEUR|TRANSPORT|ESSENCE|CARBURANT|YANGO/.test(low)) cat = "Transport";
  else if (/REPAS|RESTAURANT|MANGER|DEJEUNER|DINER|CAFE|BOISSON/.test(low)) cat = "Repas";
  else if (/HOTEL|NUIT|LOGEMENT|CHAMBRE/.test(low)) cat = "Logement";
  else if (/EXCURSION|ACTIVITE|ENTREE|MUSEE|BONOBOS|CROISIERE|SALON|LOUNGE/.test(low)) cat = "Activités";
  else if (/PHARMACIE|MEDECIN|SANTE|MEDICAMENT/.test(low)) cat = "Santé";
  else if (/SOUVENIR|ACHAT|MARCHE|CADEAU|TISSU|PAGNE/.test(low)) cat = "Achats";
  const label = String(text).replace(m[0], "").trim().replace(/\s+/g, " ") || cat;
  return { amount, currency, cat, label: label.charAt(0).toUpperCase() + label.slice(1) };
}
function addExpense(t, exp) {
  (store.expenses[t.id] = store.expenses[t.id] || []).push(Object.assign({ id: "exp-" + Date.now(), date: todayFr() }, exp));
  save();
}

/* ---------- partage famille ---------- */
function sharePayload(t) {
  return {
    v: 1, travelers: t.travelers, subtitle: t.subtitle || "", dateLabel: t.dateLabel || "",
    route: (t.from ? t.from.code : "") + " → " + (t.to ? t.to.code : ""),
    items: buildTimeline(t).map(it => ({ date: new Date(it.dateISO + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }), time: it.time || "", kind: KIND_LABEL[it.kind] || "Séjour", title: it.title, sub: it.sub || "" })),
    note: "Itinéraire en lecture seule, généré par CAP le " + todayFr() + "."
  };
}
function encodeShare(p) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(p)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decodeShare(s) {
  return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/")))));
}
function shareLink(t) { return location.origin + location.pathname + "#/partage/" + encodeShare(sharePayload(t)); }
function shareMessage(t) {
  return "Bonjour, voici l'itinéraire de " + t.travelers + " (" + (t.from ? t.from.city : "") + " → " + (t.to ? t.to.city : "") + ", départ le " + (t.dateLabel || "") + ") : " + shareLink(t) + "\nTout est en lecture seule, ouvrable sans application ni compte.";
}
function viewPartage(param) {
  let p = null;
  try { p = decodeShare(param || ""); } catch (e) { /* lien illisible */ }
  if (!p) return `<div class="screen">${headerHTML("Partage famille", "Lien d'itinéraire illisible", "")}
    <div class="content"><div class="empty-note">Ce lien de partage est incomplet ou abîmé. Demandez à la personne qui vous l'a envoyé de le regénérer depuis CAP.</div></div></div>`;
  const rows = (p.items || []).map(it => `
    <div class="tl-item"><div class="tl-dot"></div><div style="flex:1">
      <div class="tl-when">${esc(it.date)}${it.time ? " · " + esc(it.time) : ""} · ${esc(it.kind)}</div>
      <div class="tl-title">${esc(it.title)}</div>
      ${it.sub ? `<div class="tl-sub">${esc(it.sub)}</div>` : ""}
    </div></div>`).join("");
  return `<div class="screen">
    ${headerHTML("Itinéraire partagé · lecture seule", p.travelers, esc(p.subtitle || ""))}
    <div class="content" style="gap:10px;padding-top:9px">
      <div class="card" style="padding:14px 18px"><div class="tl">${rows || '<div class="empty-note">Aucun élément dans cet itinéraire.</div>'}</div></div>
      <div class="fresh" style="text-align:center">${esc(p.note || "")}</div>
    </div>
  </div>`;
}

/* ---------- feuilles de saisie (séjour, budget, plafond, taux) ---------- */
function stayItemSheet(t) {
  openSheet(`${sheetHead("Ajouter un élément au séjour")}
    <form class="form-grid" id="stayItemForm" style="margin-top:12px">
      <div class="field"><label for="siKind">Type</label>
        <select id="siKind"><option value="hotel">Logement</option><option value="train">Train</option><option value="transport">Transport</option><option value="voiture">Location de voiture</option><option value="activite">Activité</option><option value="autre">Autre</option></select></div>
      <div class="field"><label for="siTitle">Titre</label><input id="siTitle" required placeholder="Par exemple : Hôtel Memling — 2 nuits"></div>
      <div class="form-row">
        <div class="field"><label for="siDate">Date</label><input id="siDate" type="date" value="${esc(t.dateISO || "")}" required></div>
        <div class="field"><label for="siTime">Heure (si utile)</label><input id="siTime" type="time"></div>
      </div>
      <div class="field"><label for="siSub">Détail (adresse, référence…)</label><input id="siSub" placeholder="Par exemple : Réf. de réservation, adresse"></div>
      <div class="field"><label for="siUrl">Lien de réservation (si vous l'avez)</label><input id="siUrl" type="url" placeholder="https://…"></div>
      <button class="btn gold" type="submit">Ajouter à la frise</button>
    </form>`);
  document.getElementById("stayItemForm").addEventListener("submit", e => {
    e.preventDefault();
    const g = id => document.getElementById(id).value.trim();
    const time = g("siTime") ? g("siTime").replace(":", "h") : "";
    (store.stayItems[t.id] = store.stayItems[t.id] || []).push({
      id: "stay-" + Date.now(), kind: g("siKind"), title: g("siTitle"), sub: g("siSub"),
      dateISO: g("siDate"), time, url: g("siUrl"), urlLabel: g("siUrl") ? "Voir la réservation" : ""
    });
    save(); closeSheet(); render();
    toast("Élément ajouté à la frise du séjour");
  });
}
function expenseSheet(t) {
  openSheet(`${sheetHead("Ajouter une dépense")}
    <form class="form-grid" id="expForm" style="margin-top:12px">
      <div class="field"><label for="exLabel">Libellé</label><input id="exLabel" required placeholder="Par exemple : Taxi Gombe"></div>
      <div class="form-row">
        <div class="field"><label for="exAmount">Montant</label><input id="exAmount" type="number" step="0.01" min="0" required placeholder="25"></div>
        <div class="field"><label for="exCur">Monnaie</label><select id="exCur"><option value="EUR">Euros (€)</option><option value="USD">Dollars ($)</option><option value="CDF">Francs congolais (FC)</option></select></div>
      </div>
      <div class="field"><label for="exCat">Catégorie</label><select id="exCat">${EXPENSE_CATS.map(c => `<option>${c}</option>`).join("")}</select></div>
      <button class="btn gold" type="submit">Ajouter au budget</button>
    </form>
    <div class="fresh" style="margin-top:11px">Saisie manuelle uniquement : CAP ne se connecte à aucune banque.</div>`);
  document.getElementById("expForm").addEventListener("submit", e => {
    e.preventDefault();
    const g = id => document.getElementById(id).value.trim();
    addExpense(t, { label: g("exLabel"), amount: parseFloat(g("exAmount")) || 0, currency: g("exCur"), cat: g("exCat") });
    closeSheet(); render(); toast("Dépense ajoutée au budget");
  });
}
function capSheet(t) {
  const cur = store.caps[t.id] || {};
  openSheet(`${sheetHead("Plafond du séjour")}
    <form class="form-grid" id="capForm" style="margin-top:12px">
      <div class="field"><label for="capTotal">Plafond total du séjour (en euros)</label><input id="capTotal" type="number" min="0" step="1" value="${cur.total || ""}" placeholder="Par exemple : 800"></div>
      <div class="form-row">
        <div class="field"><label for="capCat">Catégorie à plafonner (optionnel)</label><select id="capCat"><option value="">Aucune</option>${EXPENSE_CATS.map(c => `<option ${cur.cats && Object.keys(cur.cats)[0] === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>
        <div class="field"><label for="capCatAmt">Plafond de la catégorie (€)</label><input id="capCatAmt" type="number" min="0" step="1" value="${cur.cats ? (Object.values(cur.cats)[0] || "") : ""}"></div>
      </div>
      <button class="btn gold" type="submit">Enregistrer les plafonds</button>
    </form>
    <div class="fresh" style="margin-top:11px">L'assistant vous prévient quand un plafond est approché (80 %) ou dépassé — à l'ouverture de l'application, pas en arrière-plan.</div>`);
  document.getElementById("capForm").addEventListener("submit", e => {
    e.preventDefault();
    const g = id => document.getElementById(id).value.trim();
    const caps = { total: g("capTotal") ? parseFloat(g("capTotal")) : null, cats: {} };
    if (g("capCat") && g("capCatAmt")) caps.cats[g("capCat")] = parseFloat(g("capCatAmt"));
    store.caps[t.id] = caps; save(); closeSheet(); render(); toast("Plafonds enregistrés");
  });
}
function rateSheet(t) {
  openSheet(`${sheetHead("Taux de change du budget")}
    <form class="form-grid" id="rateForm" style="margin-top:12px">
      <div class="field"><label for="rateInput">Francs congolais pour 1 €</label><input id="rateInput" type="number" min="1" step="1" value="${Math.round(store.rateCDF || 2460)}"></div>
      <button class="btn gold" type="submit">Enregistrer ce taux</button>
    </form>
    <div class="fresh" style="margin-top:11px">Référence relevée le 30 déc. 2026 : environ 2 460 FC pour 1 € sur le marché des changes ; le taux de rue à Kinshasa est souvent un peu plus favorable. Ajustez-le à ce que vous pratiquez sur place.</div>`);
  document.getElementById("rateForm").addEventListener("submit", e => {
    e.preventDefault();
    const v = parseFloat(document.getElementById("rateInput").value);
    if (v > 0) { store.rateCDF = v; save(); }
    closeSheet(); render();
  });
}
function activitiesSheet() {
  const acts = DESTINATION.activities.map(a => `
    <div class="doc-row"><span style="flex:1"><span class="doc-name">${esc(a.name)}</span>
      <span class="doc-fields">${esc(a.price)} · ${esc(a.duration)}</span></span>
      ${a.action.type === "book" ? `<a class="link-gold" href="${esc(a.action.url)}" target="_blank" rel="noopener">Réserver ›</a>`
        : a.action.type === "infos" ? `<a class="link-gold" href="${esc(a.action.url)}" target="_blank" rel="noopener">Infos ›</a>`
        : `<span class="tl-sub">Sur place</span>`}
    </div>`).join("");
  openSheet(`${sheetHead("Activités réservées — et à réserver")}
    <p style="font-size:14px;line-height:1.55;margin-top:8px">Ce qui se réserve vraiment en ligne va droit à la page de paiement de l'opérateur. Le reste se fait sur place, et CAP le dit.</p>
    <div style="margin-top:10px">${acts}</div>
    <div class="fresh" style="margin-top:12px">${esc(FRESH_TARIFS)}</div>`);
}
function bindSejourBlocks() {
  const t = currentTrip();
  $view.querySelectorAll("[data-add-stay]").forEach(b => b.addEventListener("click", () => stayItemSheet(t)));
  $view.querySelectorAll("[data-del-stay]").forEach(b => b.addEventListener("click", () => {
    store.stayItems[t.id] = (store.stayItems[t.id] || []).filter(x => x.id !== b.dataset.delStay);
    save(); render();
  }));
  $view.querySelectorAll("[data-doc-add]").forEach(b => b.addEventListener("click", () => {
    window.__capDocCtx = { tripId: t.id, viaChat: false };
    document.getElementById("docInput").click();
  }));
  $view.querySelectorAll("[data-doc-agent]").forEach(b => b.addEventListener("click", () => openAssistant("documents")));
  $view.querySelectorAll("[data-doc-open]").forEach(b => b.addEventListener("click", async () => {
    const blob = await docGet(b.dataset.docOpen);
    if (blob) window.open(URL.createObjectURL(blob), "_blank");
    else toast("Document introuvable sur cet appareil");
  }));
  $view.querySelectorAll("[data-doc-del]").forEach(b => b.addEventListener("click", async () => {
    await docDel(b.dataset.docDel);
    store.docs[t.id] = (store.docs[t.id] || []).filter(d => d.id !== b.dataset.docDel);
    save(); render();
  }));
  $view.querySelectorAll("[data-exp-add]").forEach(b => b.addEventListener("click", () => expenseSheet(t)));
  $view.querySelectorAll("[data-exp-agent]").forEach(b => b.addEventListener("click", () => openAssistant("budget")));
  $view.querySelectorAll("[data-exp-del]").forEach(b => b.addEventListener("click", () => {
    store.expenses[t.id] = tripExpenses(t).filter(e => e.id !== b.dataset.expDel);
    save(); render();
  }));
  $view.querySelectorAll("[data-cap-edit]").forEach(b => b.addEventListener("click", () => capSheet(t)));
  $view.querySelectorAll("[data-rate-edit]").forEach(b => b.addEventListener("click", () => rateSheet(t)));
}
/* le contexte d'ajout de document vit sur window.__capDocCtx
   (posé par bindSejourBlocks et triggerDocPick, lu par index.html) */

/* ============================================================
   L'ASSISTANT CAP — spécialiste du voyage, intégré à toute
   l'application (bouton permanent), qui connaît le voyage en
   cours et agit dans chaque bloc : logement, transport, frise,
   documents, budget, démarches, partage. Même endroit, même voix.
   Il raisonne sur la base vérifiée (KB, HOTELS, TRANSPORTS) et
   sur les données réelles du voyage — jamais d'inventaire inventé.
   ============================================================ */
let chat = { flow: null, step: "", d: {}, greetedFor: "" };

function openAssistant(ctx) {
  const t = currentTrip();
  openSheet(`
    <div class="close-row"><h2>Assistant CAP · spécialiste voyage</h2><button class="x" onclick="closeSheet()" aria-label="Fermer">×</button></div>
    <div class="fresh" style="margin-top:4px">Je connais le voyage en cours — <b>${esc(t.travelers)}</b>, ${esc(t.from.city)} → ${esc(t.to.city)}. Je travaille sur les adresses et tarifs vérifiés embarqués dans CAP (relevés du 30 déc. 2026), pas sur un inventaire en direct.</div>
    <div class="chat-log" id="chatLog"></div>
    <div class="chat-chips" id="chatChips"></div>
    <div class="chat-input">
      <input id="chatText" type="text" placeholder="Écrivez-moi : « taxi 25 $ », « correspondance à CDG »…" autocomplete="off">
      <button id="chatSend">Envoyer</button>
    </div>`);
  chat = { flow: null, step: "", d: {}, greetedFor: t.id };
  document.getElementById("chatSend").addEventListener("click", sendChatText);
  document.getElementById("chatText").addEventListener("keydown", e => { if (e.key === "Enter") sendChatText(); });
  greetAssistant(ctx);
  if (ctx === "logement") startLogement();
  else if (ctx === "transport") startTransport();
  else if (ctx === "budget") budgetMenu();
  else if (ctx === "documents") docsIntro();
  else if (ctx === "sejour") startSejour();
  else if (ctx === "partage") shareFlow();
}
function chatEls() {
  return { log: document.getElementById("chatLog"), chips: document.getElementById("chatChips") };
}
function scrollChat() { const { log } = chatEls(); if (log) log.scrollTop = log.scrollHeight; }
function botSay(html) {
  const { log } = chatEls(); if (!log) return;
  log.insertAdjacentHTML("beforeend", `<div class="chat-msg bot">${html}</div>`);
  scrollChat();
}
function userSay(text) {
  const { log } = chatEls(); if (!log) return;
  log.insertAdjacentHTML("beforeend", `<div class="chat-msg user">${esc(text)}</div>`);
  scrollChat();
}
function setChips(list) {
  const { chips } = chatEls(); if (!chips) return;
  chips.innerHTML = list.map((c, i) => `<button class="chat-chip" data-chip="${i}">${esc(c.label)}</button>`).join("");
  chips.querySelectorAll("[data-chip]").forEach(b =>
    b.addEventListener("click", () => { const c = list[Number(b.dataset.chip)]; userSay(c.label); handleChip(c.value); }));
  scrollChat();
}
function menuChips() {
  setChips([
    { label: "Préparer mon logement", value: "menu:logement" },
    { label: "Organiser mes transports", value: "menu:transport" },
    { label: "Raconte-moi ton voyage (frise)", value: "menu:sejour" },
    { label: "Ajouter un document", value: "menu:documents" },
    { label: "Suivre mon budget", value: "menu:budget" },
    { label: "Démarches et alertes", value: "menu:demarches" },
    { label: "Partager avec la famille", value: "menu:partage" },
    { label: "Un conseil de spécialiste", value: "menu:conseil" }
  ]);
}
function greetAssistant(ctx) {
  const t = currentTrip();
  botSay("Bonjour Larissa. Je suis l'assistant voyage de CAP — je vous aide sur ce voyage comme le ferait un conseiller qui connaît Kinshasa, Bruxelles et vos correspondances.");
  const alerts = computeAlerts(t);
  const top = alerts.filter(a => a.level === "urgent").concat(alerts.filter(a => a.level === "info")).slice(0, 3);
  if (top.length && !ctx) {
    botSay("Pour <b>" + esc(t.travelers) + "</b>, voici ce qui compte vraiment avant le départ :");
    top.forEach(a => botSay(esc(a.text)));
  }
  if (!ctx) { botSay("Par quoi commençons-nous ?"); menuChips(); }
}
function handleChip(value) {
  if (value.startsWith("menu:")) {
    const m = value.slice(5);
    chat.flow = null;
    if (m === "logement") startLogement();
    else if (m === "transport") startTransport();
    else if (m === "sejour") startSejour();
    else if (m === "documents") docsIntro();
    else if (m === "budget") budgetMenu();
    else if (m === "demarches") demarchesBrief();
    else if (m === "partage") shareFlow();
    else if (m === "conseil") conseilLibre();
    return;
  }
  if (chat.flow === "logement") logementChip(value);
  else if (chat.flow === "transport") transportChip(value);
  else if (chat.flow === "sejour") sejourChip(value);
  else if (chat.flow === "budget") budgetChip(value);
  else if (chat.flow === "docs") { if (value === "doc:add") triggerDocPick(true); }
}
function sendChatText() {
  const input = document.getElementById("chatText");
  const text = (input.value || "").trim();
  if (!text) return;
  input.value = "";
  userSay(text);
  handleFreeText(text);
}
function kbLookup(text) {
  const low = foldText(text).toLowerCase();
  return KB.find(k => k.keys.some(key => low.includes(foldText(key).toLowerCase()))) || null;
}
function handleFreeText(text) {
  const t = currentTrip();
  /* saisie libre attendue par un flux en cours */
  if (chat.flow === "sejour" && chat.step === "sleep-name") {
    (store.stayItems[t.id] = store.stayItems[t.id] || []).push({
      id: "stay-" + Date.now(), kind: "hotel", title: "Logement — " + text,
      sub: "Arrivée " + (t.to.time || "") + " · ajouté avec l'assistant", dateISO: t.dateISO || "", time: "", url: "", urlLabel: ""
    });
    save();
    botSay("Noté dans la frise : <b>Logement — " + esc(text) + "</b>. Vous pourrez ajouter l'adresse et la référence depuis l'écran Séjour.");
    sejourAskTransfer();
    return;
  }
  if (chat.flow === "sejour" && chat.step === "activity-name") {
    (store.stayItems[t.id] = store.stayItems[t.id] || []).push({
      id: "stay-" + Date.now(), kind: "activite", title: text,
      sub: "Réservée · ajoutée avec l'assistant", dateISO: t.dateISO || "", time: "", url: "", urlLabel: ""
    });
    save();
    botSay("Ajoutée à la frise : <b>" + esc(text) + "</b>.");
    sejourEnd();
    return;
  }
  if (chat.flow === "budget" && chat.step === "expense") { proposeExpense(text); return; }
  if (chat.flow === "budget" && chat.step === "cap") {
    const m = text.match(/(\d[\d\s.,]*)/);
    if (m) {
      const v = parseFloat(m[1].replace(/\s/g, "").replace(",", "."));
      (store.caps[t.id] = store.caps[t.id] || { total: null, cats: {} }).total = v;
      save();
      botSay("Plafond du séjour fixé à <b>" + fmtEUR(v) + "</b>. Je vous préviendrai quand il sera approché ou dépassé — à l'ouverture de l'application.");
      chat.flow = null; menuChips();
    } else botSay("Dites-moi simplement un montant, par exemple « 800 € ».");
    return;
  }
  /* dépense en langage simple, depuis n'importe où */
  const exp = parseExpenseText(text);
  if (exp && /\$|€|eur|fc|cdf|franc|dollar/i.test(text)) { proposeExpense(text); return; }
  /* conseil de la base spécialiste */
  const kb = kbLookup(text);
  if (kb) {
    botSay("<b>" + esc(kb.title) + ".</b> " + esc(kb.text) + `<div class="fresh" style="margin-top:7px">Source : ${esc(kb.source)}</div>`);
    menuChips();
    return;
  }
  const low = foldText(text).toLowerCase();
  if (/logement|hotel|dormir|residence|appartement/.test(low)) { startLogement(); return; }
  if (/transport|taxi|chauffeur|accueil|aeroport/.test(low)) { startTransport(); return; }
  if (/budget|depense|depensé|combien/.test(low)) { budgetMenu(); return; }
  if (/document|passeport|billet|coffre/.test(low)) { docsIntro(); return; }
  if (/partage|famille|envoyer/.test(low)) { shareFlow(); return; }
  if (/demarche|formalite|visa|alerte/.test(low)) { demarchesBrief(); return; }
  if (/frise|sejour|itineraire|voyage entier/.test(low)) { startSejour(); return; }
  if (/bonjour|salut|merci/.test(low)) { botSay("Avec plaisir. Je reste à votre service pour ce voyage."); menuChips(); return; }
  botSay("Je suis le spécialiste voyage de CAP : je prépare le logement et les transports à Kinshasa, je construis la frise du séjour, je lis et je classe vos documents, je suis le budget en euros et en francs, je surveille les démarches et les alertes du voyage en cours, et je compose le partage pour la famille. Choisissez un point, ou posez-moi une question de voyage — correspondance, formalités, argent sur place.");
  menuChips();
}
function conseilLibre() {
  const t = currentTrip();
  botSay("Posez-moi votre question sur ce voyage : correspondance à Paris, bagages, visa de transit, fièvre jaune, arrivée à Ndjili, argent à Kinshasa, enregistrement… Je réponds à partir de faits vérifiés et des données de votre voyage, et je vous dis d'où vient chaque conseil.");
  if (t.id === "laini-johari") {
    const kb = KB.find(k => k.id === "cdg-correspondance");
    botSay("Par exemple, pour ce voyage : <b>" + esc(kb.title) + ".</b> " + esc(kb.text) + `<div class="fresh" style="margin-top:7px">Source : ${esc(kb.source)}</div>`);
  }
  setChips([
    { label: "La correspondance à CDG", value: "kb:cdg-correspondance" },
    { label: "Le visa de transit", value: "kb:vta" },
    { label: "L'entrée en RDC", value: "kb:rdc-entree" },
    { label: "L'arrivée à Ndjili", value: "kb:fih-arrivee" },
    { label: "L'argent à Kinshasa", value: "kb:argent" },
    { label: "Retour au menu", value: "menu:conseil-menu" }
  ]);
  chat.flow = "conseil";
}

/* ---------- flux LOGEMENT ---------- */
function startLogement() {
  chat.flow = "logement"; chat.step = "type"; chat.d = {};
  botSay("Pour le logement à Kinshasa, je vous propose uniquement des adresses réelles, vérifiées, avec leur page de réservation directe. D'abord : quel type de logement cherchez-vous ?");
  setChips([
    { label: "Hôtel", value: "hotel" }, { label: "Résidence · appart-hôtel", value: "residence" },
    { label: "Appartement", value: "appartement" }, { label: "Chez l'habitant", value: "habitant" },
    { label: "Peu importe", value: "tout" }
  ]);
}
function logementChip(v) {
  const d = chat.d;
  if (chat.step === "type") {
    d.type = v; chat.step = "budget";
    botSay("Quel budget par nuit ?");
    setChips([
      { label: "Moins de 120 $", value: "120" }, { label: "120 à 200 $", value: "200" },
      { label: "200 à 300 $", value: "300" }, { label: "Plus de 300 $", value: "99999" },
      { label: "Peu importe", value: "99999" }
    ]);
    return;
  }
  if (chat.step === "budget") {
    d.budget = Number(v); chat.step = "pax";
    botSay("Pour combien de voyageurs ?");
    setChips([{ label: "1 voyageur", value: "1" }, { label: "2 voyageurs", value: "2" }, { label: "3 et plus", value: "3" }]);
    return;
  }
  if (chat.step === "pax") {
    d.pax = Number(v); chat.step = "pref";
    botSay("Une préférence qui compte pour vous ?");
    setChips([
      { label: "Le calme avant tout", value: "calme" }, { label: "Petit-déjeuner inclus", value: "breakfast" },
      { label: "Peu importe", value: "none" }
    ]);
    return;
  }
  if (chat.step === "pref") { d.pref = v; logementResults(false); return; }
  if (chat.step === "results") {
    if (v === "widen-budget") { d.budget = 99999; botSay("Je relâche le critère budget, les autres restent."); logementResults(true); }
    else if (v === "widen-all") { chat.d = {}; botSay("Voici toutes les adresses vérifiées, sans filtre :"); logementResults(true, true); }
    else if (v === "again") startLogement();
    else { chat.flow = null; menuChips(); }
  }
}
function hotelCard(h, d) {
  const context = [];
  if (d && d.pax >= 3 && h.type === "appartement") context.push("ses chambres conviennent à votre groupe");
  if (d && d.pref === "calme" && h.calm) context.push("c'est une adresse calme, comme demandé");
  if (d && d.pref === "breakfast" && h.breakfast) context.push("le petit-déjeuner y est proposé");
  return `<div class="opt-card">
    <div class="opt-name">${esc(h.name)}</div>
    <div class="opt-meta">${esc(h.typeLabel)} · ${esc(h.quartier)} · <b>${esc(h.priceLabel)}</b></div>
    <div class="opt-why">${esc(h.why)}${context.length ? " Pour vous : " + esc(context.join(" ; ")) + "." : ""}</div>
    <div class="opt-actions">
      <a class="btn gold" href="${esc(h.bookUrl)}" target="_blank" rel="noopener">${esc(h.bookLabel)}</a>
      ${h.phone ? `<a class="btn ghost" href="tel:${esc(h.phone)}">Appeler l'hôtel</a>` : ""}
    </div>
  </div>`;
}
function logementResults(widened, all) {
  const d = chat.d;
  chat.step = "results";
  let list = HOTELS.slice();
  let habitantNote = false;
  if (!all) {
    if (d.type === "habitant") { habitantNote = true; list = list.filter(h => h.type === "appartement"); }
    else if (d.type && d.type !== "tout") list = list.filter(h => h.type === d.type);
    if (d.budget && d.budget < 99999) list = list.filter(h => h.priceUSD <= d.budget);
    if (d.pref === "breakfast") list = list.filter(h => h.breakfast);
    if (d.pref === "calme") list.sort((a, b) => (b.calm - a.calm) || (a.priceUSD - b.priceUSD));
    else list.sort((a, b) => a.priceUSD - b.priceUSD);
  } else list.sort((a, b) => a.priceUSD - b.priceUSD);
  if (habitantNote) {
    botSay("Je n'ai pas d'adresse « chez l'habitant » vérifiée avec une réservation en ligne à Kinshasa — je ne vous en inventerai pas. Ce qui s'en rapproche le plus : des appartements où l'on vit comme à la maison, avec cuisine.");
  }
  if (!list.length) {
    botSay("Aucune adresse vérifiée ne correspond à ces critères à la fois. Plutôt que d'inventer, je vous propose d'élargir un critère :");
    setChips([
      { label: "Élargir le budget", value: "widen-budget" },
      { label: "Voir toutes les adresses", value: "widen-all" },
      { label: "Recommencer", value: "again" }, { label: "Autre chose", value: "menu" }
    ]);
    return;
  }
  const best = list[0];
  botSay("Je retiens <b>" + list.length + " adresse" + (list.length > 1 ? "s" : "") + "</b> pour vos réponses. <b>Mon choix pour vous : " + esc(best.name) + "</b> — " + esc(best.priceLabel) + ", " + esc(best.quartier) + ". " + esc(best.why));
  list.forEach(h => botSay(hotelCard(h, d)));
  botSay(`<span class="fresh">${esc(FRESH_TARIFS)}. Je ne vois ni l'inventaire en direct ni les disponibilités : la page de réservation de chaque adresse vous les donne.</span>`);
  setChips([
    { label: "Élargir le budget", value: "widen-budget" },
    { label: "Voir toutes les adresses", value: "widen-all" },
    { label: "Recommencer la recherche", value: "again" }, { label: "Autre chose", value: "menu" }
  ]);
}

/* ---------- flux TRANSPORT ---------- */
function startTransport() {
  chat.flow = "transport"; chat.step = "besoin"; chat.d = {};
  botSay("Pour les transports à Kinshasa, je pars de votre besoin réel. Lequel est-ce ?");
  setChips([
    { label: "Accueil à l'aéroport", value: "aeroport" }, { label: "Chauffeur à la journée", value: "chauffeur" },
    { label: "Courses en ville", value: "ville" }, { label: "Trajet hors Kinshasa", value: "interurbain" }
  ]);
}
function transportChip(v) {
  const d = chat.d;
  if (chat.step === "besoin") {
    d.besoin = v;
    if (v === "aeroport" || v === "chauffeur") {
      chat.step = "pax";
      botSay(v === "aeroport" ? "Vous arrivez à combien, et avec quels bagages ?" : "Vous serez combien dans la voiture ?");
      setChips([
        { label: "1 à 2 personnes, peu de bagages", value: "light" },
        { label: "Famille ou groupe, plusieurs valises", value: "group" }
      ]);
      return;
    }
    transportResults();
    return;
  }
  if (chat.step === "pax") { d.pax = v; transportResults(); return; }
  if (chat.step === "results") {
    if (v === "again") startTransport();
    else { chat.flow = null; menuChips(); }
  }
}
function transportCard(o, reco) {
  return `<div class="opt-card">
    ${reco ? '<span class="chip gold">Mon choix pour vous</span>' : ""}
    <div class="opt-name">${esc(o.name)}</div>
    <div class="opt-meta">${esc(o.title)} · <b>${esc(o.priceLabel)}</b></div>
    <div class="opt-why">${esc(o.why)}</div>
    <div class="opt-how">${esc(o.how || "")}</div>
    <div class="opt-actions">
      ${o.bookUrl ? `<a class="btn gold" href="${esc(o.bookUrl)}" target="_blank" rel="noopener">${esc(o.bookLabel)}</a>` : ""}
      ${o.whatsapp ? `<a class="btn ghost" href="${esc(o.whatsapp)}" target="_blank" rel="noopener">WhatsApp direct</a>` : ""}
      ${o.phone ? `<a class="btn ghost" href="tel:${esc(o.phone)}">Appeler</a>` : ""}
    </div>
  </div>`;
}
function transportResults() {
  const d = chat.d;
  chat.step = "results";
  if (d.besoin === "interurbain") {
    botSay("Pour un trajet hors Kinshasa (Zongo, Kisantu, le Bas-Congo), il n'existe pas de réservation en ligne fiable au siège près : ça se monte soit avec un chauffeur à la journée — les sorties hors Kinshasa sont sur devis chez Kino Congo — soit dans une excursion organisée. Voici les deux voies honnêtes :");
    botSay(transportCard(TRANSPORTS.find(x => x.id === "kino-journee"), true));
    botSay(`<div class="opt-card"><div class="opt-name">Excursions organisées — Congo Travel and Tours</div>
      <div class="opt-why">Zongo et Kisantu font partie de leurs excursions et du grand circuit, réservables et payables dans leur moteur en ligne.</div>
      <div class="opt-actions"><a class="btn gold" href="https://congotravelandtours.com/kinshasa-day-tours/" target="_blank" rel="noopener">Voir les excursions et réserver</a></div></div>`);
    setChips([{ label: "Recommencer", value: "again" }, { label: "Autre chose", value: "menu" }]);
    return;
  }
  const list = TRANSPORTS.filter(o => o.kind === d.besoin);
  if (d.besoin === "aeroport") {
    if (d.pax === "group") botSay("Pour un groupe avec des valises, mon choix est clair : le <b>transfert Business à 90 $</b> (Toyota Alphard, 6 places) plutôt que la Compacte à 65 $, qui serait juste. Et pour des jeunes voyageurs, ajoutez l'assistance à l'arrivée : un agent les attend à la sortie du hall.");
    else botSay("Pour 1 à 2 personnes avec peu de bagages, la <b>Compacte à 65 $</b> suffit largement : prix fixe, carburant inclus jusqu'à la Gombe, chauffeur qui suit votre vol.");
  }
  if (d.besoin === "chauffeur") botSay("Le chauffeur à la journée est le bon réflexe à Kinshasa : un seul interlocuteur qui attend entre les rendez-vous. Pour une famille ou un groupe, la formule Business (6 places) est celle que je retiens.");
  if (d.besoin === "ville") botSay("Pour les petites courses, Yango fait le travail. Pour une journée entière de rendez-vous, comparez avec le chauffeur à la journée ci-dessous : au-delà de 3 courses, il revient souvent moins cher, sans attente.");
  list.forEach((o, i) => botSay(transportCard(o, i === 0 && d.besoin !== "ville")));
  if (d.besoin === "ville") botSay(transportCard(TRANSPORTS.find(x => x.id === "kino-journee"), false));
  botSay(`<span class="fresh">${esc(FRESH_TARIFS)}. Kino Congo confirme par devis sous 48 h ; l'acompte se paie par Mobile Money.</span>`);
  setChips([{ label: "Recommencer", value: "again" }, { label: "Autre chose", value: "menu" }]);
}

/* ---------- flux SÉJOUR (frise construite en conversation) ---------- */
function startSejour() {
  const t = currentTrip();
  chat.flow = "sejour"; chat.step = "sleep"; chat.d = {};
  botSay("Racontez-moi votre voyage, je construis la frise du séjour au fur et à mesure — vols suivis déjà inclus. Pour <b>" + esc(t.travelers) + "</b>, d'abord le logement : c'est déjà réservé ?");
  setChips([
    { label: "Oui, je vous dis où", value: "have" }, { label: "Pas encore", value: "no" },
    { label: "Je verrai sur place", value: "later" }
  ]);
}
function sejourChip(v) {
  if (chat.step === "sleep") {
    if (v === "have") { chat.step = "sleep-name"; botSay("Écrivez-moi le nom du logement (et l'adresse si vous l'avez) : je l'ajoute à la frise."); setChips([]); }
    else if (v === "no") { botSay("Alors commençons par là, c'est la pièce qui structure le séjour."); startLogement(); }
    else { botSay("Entendu — pensez-y avant le départ : à Kinshasa, les bonnes adresses de la Gombe partent vite."); sejourAskTransfer(); }
    return;
  }
  if (chat.step === "transfer") {
    const t = currentTrip();
    if (v === "yes") {
      (store.stayItems[t.id] = store.stayItems[t.id] || []).push({
        id: "stay-" + Date.now(), kind: "transport", title: "Accueil à l'aéroport organisé",
        sub: "Arrivée " + (t.to.time || ""), dateISO: t.dateISO || "", time: t.to.time || "", url: "", urlLabel: ""
      });
      save();
      botSay("Noté dans la frise. Un accueil organisé à Ndjili, c'est la moitié du stress de l'arrivée en moins.");
      sejourAskActivity();
    } else if (v === "no") { botSay("Réglons-le maintenant, c'est le moment du voyage où tout se joue."); startTransport(); }
    else {
      const kb = KB.find(k => k.id === "fih-arrivee");
      botSay("C'est possible, mais écoutez le spécialiste : " + esc(kb.text) + `<div class="fresh" style="margin-top:7px">Source : ${esc(kb.source)}</div>`);
      sejourAskActivity();
    }
    return;
  }
  if (chat.step === "activity") {
    if (v === "yes") { chat.step = "activity-name"; botSay("Écrivez-moi son nom : je l'ajoute à la frise."); setChips([]); }
    else sejourEnd();
  }
}
function sejourAskTransfer() {
  const t = currentTrip();
  chat.step = "transfer";
  botSay("À l'arrivée à " + esc(t.to.city) + " (" + esc(t.to.time || "") + "), quelqu'un vient-il chercher " + esc(t.travelers) + " à l'aéroport ?");
  setChips([
    { label: "Oui, c'est organisé", value: "yes" }, { label: "Pas encore", value: "no" },
    { label: "Un taxi sur place fera l'affaire", value: "taxi" }
  ]);
}
function sejourAskActivity() {
  chat.step = "activity";
  botSay("Une activité est-elle déjà réservée pendant le séjour ?");
  setChips([{ label: "Oui", value: "yes" }, { label: "Non, rien pour l'instant", value: "no" }]);
}
function sejourEnd() {
  chat.flow = null;
  botSay("Votre frise est à jour : vols suivis, logement, transport et activités au même endroit, dans l'écran Séjour. Chaque élément réservable garde son lien direct de réservation.");
  setChips([
    { label: "Voir ma frise", value: "goto:sejour" }, { label: "Ajouter un document", value: "menu:documents" },
    { label: "Suivre mon budget", value: "menu:budget" }, { label: "Autre chose", value: "menu:partage" }
  ]);
}

/* ---------- flux DOCUMENTS ---------- */
function docsIntro() {
  const t = currentTrip();
  const n = (store.docs[t.id] || []).length;
  chat.flow = "docs"; chat.step = "";
  botSay("Le coffre de ce voyage contient " + (n ? "<b>" + n + " document" + (n > 1 ? "s" : "") + "</b>" : "encore <b>aucun document</b>") + ". Ajoutez le billet, les réservations, l'assurance et le visa : je lis chaque document, je propose sa classe et ses champs utiles (dates, nom, référence) — vous confirmez ou corrigez avant le rangement. Si un document est illisible, je vous le dis et je vous demande sa classe, sans rien inventer.");
  botSay("Vos documents restent sur ce téléphone, jamais envoyés à un serveur, et lisibles sans réseau.");
  setChips([{ label: "Ajouter un document", value: "doc:add" }, { label: "Autre chose", value: "menu:budget" }]);
}
function triggerDocPick(viaChat) {
  window.__capDocCtx = { tripId: currentTrip().id, viaChat: !!viaChat };
  document.getElementById("docInput").click();
}

/* ---------- flux BUDGET ---------- */
function budgetMenu() {
  chat.flow = "budget"; chat.step = "";
  botSay(budgetSummaryText(currentTrip()));
  botSay("Dites-moi une dépense en une phrase — « taxi 25 $ », « repas 40 000 FC » — je la comprends, je la classe et je l'ajoute. Je vous préviens quand un plafond est approché ou dépassé.");
  setChips([
    { label: "Ajouter une dépense", value: "b:add" }, { label: "Fixer un plafond", value: "b:cap" },
    { label: "Autre chose", value: "menu:partage" }
  ]);
}
function budgetChip(v) {
  if (v === "b:add") { chat.step = "expense"; botSay("Dites-moi la dépense : par exemple « taxi 25 $ » ou « repas 40 000 FC »."); setChips([]); }
  else if (v === "b:cap") { chat.step = "cap"; botSay("Quel plafond pour tout le séjour ? Dites-moi un montant, par exemple « 800 € »."); setChips([]); }
  else if (v.startsWith("exp:ok")) {
    const p = chat.d.pendingExp;
    if (p) { addExpense(currentTrip(), p); botSay("Ajouté : <b>" + esc(p.label) + "</b> — " + esc(fmtMoney(p.amount, p.currency)) + " (" + esc(p.cat) + "). " + budgetCapNote()); }
    chat.step = ""; chat.d.pendingExp = null;
    setChips([{ label: "Ajouter une dépense", value: "b:add" }, { label: "Autre chose", value: "menu:partage" }]);
  }
  else if (v.startsWith("exp:cat:")) {
    if (chat.d.pendingExp) { chat.d.pendingExp.cat = v.slice(8); proposeExpenseConfirm(); }
  }
}
function budgetCapNote() {
  const t = currentTrip();
  const cap = (store.caps[t.id] || {}).total;
  if (!cap) return "Aucun plafond fixé pour ce séjour.";
  const spent = spentEUR(t);
  if (spent >= cap) return "<b>Attention : le plafond de " + fmtEUR(cap) + " est dépassé</b> (" + fmtEUR(spent) + ").";
  if (spent >= cap * 0.8) return "Vous approchez du plafond : " + fmtEUR(spent) + " sur " + fmtEUR(cap) + ".";
  return "Total du séjour : " + fmtEUR(spent) + " sur " + fmtEUR(cap) + " de plafond.";
}
function proposeExpense(text) {
  const p = parseExpenseText(text);
  if (!p) { botSay("Je n'ai pas repéré de montant. Dites-moi par exemple « taxi 25 $ » ou « repas 40 000 FC »."); return; }
  chat.flow = "budget"; chat.step = "confirm"; chat.d.pendingExp = p;
  proposeExpenseConfirm();
}
function proposeExpenseConfirm() {
  const p = chat.d.pendingExp;
  botSay("Je classe cette dépense ainsi : <b>" + esc(p.label) + "</b> — " + esc(fmtMoney(p.amount, p.currency)) + ", catégorie <b>" + esc(p.cat) + "</b> (≈ " + fmtEUR(toEUR(p.amount, p.currency)) + "). Je l'ajoute ?");
  setChips([{ label: "Oui, ajouter", value: "exp:ok" }].concat(
    EXPENSE_CATS.filter(c => c !== p.cat).slice(0, 4).map(c => ({ label: "Plutôt : " + c, value: "exp:cat:" + c }))));
}

/* ---------- démarches et partage ---------- */
function demarchesBrief() {
  const t = currentTrip();
  chat.flow = null;
  const alerts = computeAlerts(t);
  if (!alerts.length) botSay("Pour <b>" + esc(t.travelers) + "</b>, rien d'urgent ne ressort à l'ouverture de l'application : les démarches restantes sont dans l'écran Démarches, et je recalcule les alertes à chaque rafraîchissement des données de vol.");
  else {
    botSay("Voici ce qui mérite votre attention pour <b>" + esc(t.travelers) + "</b>, par ordre d'importance — calculé à l'ouverture de l'application, à partir des données du voyage :");
    alerts.forEach(a => botSay(esc(a.text)));
  }
  botSay("Rappel honnête : CAP est une page statique — je vous alerte à l'ouverture et au rafraîchissement des données, pas en arrière-plan.");
  setChips([
    { label: "Ouvrir mes démarches", value: "goto:demarches" },
    { label: "Le visa de transit, en détail", value: "kb:vta" },
    { label: "Autre chose", value: "menu:logement" }
  ]);
  chat.flow = "brief";
}
function shareFlow() {
  const t = currentTrip();
  chat.flow = null;
  const msg = shareMessage(t);
  botSay("Voici le partage pour la famille — le cas d'usage type : l'itinéraire de <b>" + esc(t.travelers) + "</b>, en lecture seule, ouvrable sans l'application. Relisez le message, puis envoyez-le :");
  botSay(`<div class="share-box">${esc(msg)}</div>
    <div class="opt-actions" style="margin-top:10px">
      <button class="btn gold" id="chatShareBtn">Partager…</button>
      <button class="btn ghost" id="chatCopyBtn">Copier le message</button>
    </div>`);
  const sb = document.getElementById("chatShareBtn");
  const cb = document.getElementById("chatCopyBtn");
  if (sb) sb.addEventListener("click", async () => {
    if (navigator.share) { try { await navigator.share({ title: "Itinéraire — " + t.travelers, text: msg }); } catch (e) {} }
    else if (navigator.clipboard) { await navigator.clipboard.writeText(msg); toast("Message copié — collez-le dans WhatsApp ou vos messages"); }
  });
  if (cb) cb.addEventListener("click", async () => {
    if (navigator.clipboard) { await navigator.clipboard.writeText(msg); toast("Message copié"); }
  });
  setChips([{ label: "Voir la frise partagée", value: "goto:sejour" }, { label: "Autre chose", value: "menu:logement" }]);
}

/* navigation depuis le chat */
const _handleChipBase = handleChip;
handleChip = function (value) {
  if (value.startsWith("goto:")) {
    const dest = value.slice(5);
    closeSheet();
    if (dest === "demarches") location.hash = "#/demarches/" + currentTrip().id;
    else location.hash = "#/" + dest;
    return;
  }
  if (value.startsWith("kb:")) {
    const kb = KB.find(k => k.id === value.slice(3));
    if (kb) { botSay("<b>" + esc(kb.title) + ".</b> " + esc(kb.text) + `<div class="fresh" style="margin-top:7px">Source : ${esc(kb.source)}</div>`); }
    return;
  }
  if (value === "menu:conseil-menu") { botSay("Par quoi commençons-nous ?"); menuChips(); return; }
  if (value === "menu") { chat.flow = null; botSay("Autre chose, donc."); menuChips(); return; }
  _handleChipBase(value);
};

/* ---- démarrage (après toutes les déclarations) ---- */
render();
loadVols();
