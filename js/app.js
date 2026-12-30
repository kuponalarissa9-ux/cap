/* CAP — application statique mono-page : écrans repris des maquettes
   validées, navigation par onglets, statuts de vol réels lus dans
   data/vols.json (généré depuis FlightAware), ajout de vol réel par
   photo du billet (OCR dans le navigateur), référence + vol + date
   (enrichi par les données FlightAware) ou texte d'e-mail collé
   (extraction des champs). Données gardées sur l'appareil. */

"use strict";

/* ---------- état ---------- */
const LS_KEY = "suiviVoyage.v1";
let store = { userTrips: [], currentTripId: "laini-johari", demarcheStates: {} };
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
function loadVols() {
  fetch("data/vols.json", { cache: "no-cache" })
    .then(r => (r.ok ? r.json() : null))
    .then(d => { if (d && d.flights) { VOLS = d; applyVols(); render(); } })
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
        <span class="foot"><span style="font-size:12.5px;font-weight:700;color:#43536a">${esc(a.duration)}</span><span class="link-gold">Voir et réserver ›</span></span>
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
  const book = "https://www.google.com/search?q=" + encodeURIComponent(a.bookQuery);
  const maps = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(a.name + " Kinshasa");
  openSheet(`${sheetHead(esc(a.name))}
    <p style="font-size:14.5px;line-height:1.6;color:var(--txt);margin-top:10px">${esc(a.detail)}</p>
    <div class="meta"><span>${esc(a.price)}</span><span>${esc(a.duration)}</span></div>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:16px">
      <a class="btn gold" href="${book}" target="_blank" rel="noopener">Voir et réserver en ligne</a>
      <a class="btn ghost" href="${maps}" target="_blank" rel="noopener">Itinéraire</a>
    </div>
    <div class="fresh" style="margin-top:12px">${esc(DESTINATION.freshness)}</div>`);
}

/* ============================================================
   ÉCRAN 5 — Séjour (maquette 05)
   ============================================================ */
function viewSejour() {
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
      ${tripSwitcher(currentTrip().id)}
      ${rows}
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
      ${steps}
      <div class="banner-green">${ICONS.refresh}<div><b>Toujours à jour :</b> ${esc(t.demarchesBanner)}</div></div>
      <div style="text-align:center;font-size:12.5px;color:var(--mut)">Touchez le cercle d'une démarche pour la marquer comme faite.</div>
    </div>
  </div>`;
}
function demarcheSheet(t, d) {
  const isForm = /formulaire santé/i.test(d.name);
  const search = "https://www.google.com/search?q=" + encodeURIComponent(d.name + " RDC voyage officiel");
  openSheet(`${sheetHead(esc(d.name))}
    <p style="font-size:14.5px;line-height:1.6;margin-top:10px">${esc(d.desc)}</p>
    <div class="step-chip"><span class="chip amber">${esc(d.chip)}</span></div>
    ${isForm ? `<a class="btn gold" href="${search}" target="_blank" rel="noopener" style="margin-top:16px">Ouvrir le formulaire en ligne</a>` : ""}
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
  else html = (ROUTES[name] || viewVoyages)();
  $view.innerHTML = html;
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
          { name: "Formulaire santé du pays d'arrivée", desc: "À vérifier et remplir en ligne avant le départ, si le pays le demande.", state: "todo", chip: "À faire · avant le départ", action: "Ouvrir" },
          { name: "Conditions d'entrée", desc: "Visa, santé, documents à présenter à l'arrivée : à relire pour ce voyage.", state: "todo", chip: "À vérifier", action: "Relire" },
          { name: "Documents à préparer", desc: "Billet, passeport, formulaires : tout au même endroit.", state: "later", chip: "À vérifier · la veille du départ", action: "Voir" }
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
      el.addEventListener("click", () => toast(el.dataset.quick + " de l'aéroport : les plans arrivent avec les données en direct.")));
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
        window.open("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(el.dataset.maps), "_blank");
      }));
  }
  if (name === "sejour") {
    $view.querySelectorAll("[data-stay]").forEach(el =>
      el.addEventListener("click", () => {
        const r = SEJOUR.rows.find(x => x.name === el.dataset.stay);
        if (r) openSheet(`${sheetHead(esc(r.name))}
          <p style="font-size:14.5px;line-height:1.6;margin-top:10px">${esc(r.desc)}</p>
          <div class="fresh" style="margin-top:12px">${esc(SEJOUR.health.freshness)}</div>`);
      }));
    $view.querySelectorAll("[data-maps]").forEach(el =>
      el.addEventListener("click", () => {
        window.open("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(el.dataset.maps), "_blank");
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
render();
loadVols();
