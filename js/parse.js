/* CAP — lecture réelle d'un billet ou d'un e-mail de confirmation.
   Extraction des champs (vol, aéroports, date, horaires, passager,
   référence) depuis un texte brut : texte lu par OCR sur la photo du
   billet, ou texte de l'e-mail collé par l'utilisateur.
   Aucune donnée inventée : ce qui n'est pas trouvé est signalé comme
   manquant, et l'écran d'ajout le dit honnêtement. */

"use strict";

/* Aéroports fréquents pour les voyages suivis (code -> ville affichée). */
const AIRPORTS = {
  BRU: "Bruxelles", CRL: "Charleroi", CDG: "Paris", ORY: "Paris", LYS: "Lyon",
  NTE: "Nantes", MRS: "Marseille", TLS: "Toulouse", BOD: "Bordeaux", NCE: "Nice",
  LHR: "Londres", LGW: "Londres", STN: "Londres", MAN: "Manchester",
  AMS: "Amsterdam", RTM: "Rotterdam", EIN: "Eindhoven",
  FRA: "Francfort", MUC: "Munich", BER: "Berlin", HAM: "Hambourg", DUS: "Düsseldorf", CGN: "Cologne", STR: "Stuttgart",
  ZRH: "Zurich", GVA: "Genève", BSL: "Bâle",
  VIE: "Vienne", PRG: "Prague", WAW: "Varsovie", BUD: "Budapest",
  MAD: "Madrid", BCN: "Barcelone", AGP: "Malaga", PMI: "Palma", LPA: "Grande Canarie",
  FCO: "Rome", MXP: "Milan", VCE: "Venise", NAP: "Naples",
  LIS: "Lisbonne", OPO: "Porto", FAO: "Faro",
  DUB: "Dublin", CPH: "Copenhague", ARN: "Stockholm", OSL: "Oslo", HEL: "Helsinki", KEF: "Reykjavik",
  ATH: "Athènes", SKG: "Thessalonique", HER: "Héraklion",
  IST: "Istanbul", SAW: "Istanbul", AYT: "Antalya", ADB: "Izmir",
  FIH: "Kinshasa", LBV: "Libreville", BZV: "Brazzaville", PNR: "Pointe-Noire",
  LAD: "Luanda", ADD: "Addis-Abeba", NBO: "Nairobi", EBB: "Entebbe", KGL: "Kigali",
  DSS: "Dakar", ABJ: "Abidjan", ACC: "Accra", LOS: "Lagos", ABV: "Abuja",
  CMN: "Casablanca", RAK: "Marrakech", AGA: "Agadir", ALG: "Alger", TUN: "Tunis",
  CAI: "Le Caire", HRG: "Hurghada", JNB: "Johannesburg", CPT: "Le Cap", DUR: "Durban",
  TNR: "Antananarivo", MRU: "Maurice", SEZ: "Seychelles", DAR: "Dar es Salaam",
  DXB: "Dubaï", AUH: "Abou Dabi", DOH: "Doha", RUH: "Riyad", JED: "Djeddah",
  JFK: "New York", EWR: "New York", LGA: "New York", IAD: "Washington", BOS: "Boston",
  ORD: "Chicago", ATL: "Atlanta", MIA: "Miami", LAX: "Los Angeles", SFO: "San Francisco",
  IAH: "Houston", DFW: "Dallas", SEA: "Seattle", YYZ: "Toronto", YUL: "Montréal", YVR: "Vancouver",
  MEX: "Mexico", CUN: "Cancún", PTY: "Panama", BOG: "Bogota", LIM: "Lima",
  GRU: "São Paulo", GIG: "Rio de Janeiro", EZE: "Buenos Aires", SCL: "Santiago",
  NRT: "Tokyo", HND: "Tokyo", ICN: "Séoul", PEK: "Pékin", PVG: "Shanghai",
  HKG: "Hong Kong", SIN: "Singapour", BKK: "Bangkok", KUL: "Kuala Lumpur",
  DEL: "Delhi", BOM: "Mumbai", SYD: "Sydney", MEL: "Melbourne", AKL: "Auckland"
};

/* Compagnies (code IATA -> nom affiché). */
const AIRLINES = {
  ET: "Ethiopian Airlines", "8Z": "Air Congo", SN: "Brussels Airlines",
  AF: "Air France", KL: "KLM", BA: "British Airways", LH: "Lufthansa",
  LX: "Swiss", OS: "Austrian Airlines", IB: "Iberia", TP: "TAP Air Portugal",
  TK: "Turkish Airlines", AT: "Royal Air Maroc", KQ: "Kenya Airways",
  WB: "RwandAir", SA: "South African Airways", DT: "TAAG Angola Airlines",
  HF: "Air Côte d'Ivoire", HC: "Air Sénégal", MS: "EgyptAir", TU: "Tunisair",
  AH: "Air Algérie", EK: "Emirates", QR: "Qatar Airways", EY: "Etihad Airways",
  DL: "Delta Air Lines", UA: "United Airlines", AA: "American Airlines",
  AC: "Air Canada", AS: "ASKY", KP: "ASKY", FA: "Air Austral",
  UU: "Air Austral", MK: "Air Mauritius", MD: "Air Madagascar",
  FR: "Ryanair", U2: "easyJet", VY: "Vueling", TO: "Transavia France",
  XK: "Air Corsica", SS: "Corsair", BF: "French bee"
};

const MONTHS = {
  JANV: 1, JAN: 1, JANUARY: 1,
  FEVR: 2, FEV: 2, FEB: 2, FEBRUARY: 2,
  MARS: 3, MAR: 3, MARCH: 3,
  AVRIL: 4, AVR: 4, APR: 4, APRIL: 4,
  MAI: 5, MAY: 5,
  JUIN: 6, JUN: 6, JUNE: 6,
  JUIL: 7, JUL: 7, JULY: 7,
  AOUT: 8, AUG: 8, AUGUST: 8,
  SEPT: 9, SEP: 9, SEPTEMBER: 9,
  OCT: 10, OCTOBER: 10,
  NOV: 11, NOVEMBER: 11,
  DEC: 12, DECEMBER: 12
};

function foldText(s) {
  return String(s || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
}
function titleCase(s) {
  return String(s || "").toLowerCase().replace(/(^|[\s\-'])(\p{L})/gu,
    (m, p, c) => p + c.toUpperCase()).trim();
}
function pad2(n) { return String(n).padStart(2, "0"); }
function hhmmFr(h, m) { return Number(h) + "h" + pad2(m); }

/* ---------- extraction ---------- */
function findFlight(T) {
  const re = /\b([A-Z]{2}|[A-Z][0-9]|[0-9][A-Z])\s?(\d{1,4})\b/g;
  let m, best = null;
  while ((m = re.exec(T)) !== null) {
    if (!AIRLINES[m[1]]) continue;
    const before = T.slice(Math.max(0, m.index - 30), m.index);
    const score = /\b(VOL|FLIGHT|FLUG|NUMERO|NO)\b/.test(before) ? 2 : 1;
    if (!best || score > best.score) {
      best = { code: m[1], num: m[2], iata: m[1] + m[2], score };
      if (score === 2) break;
    }
  }
  return best;
}

function findAirports(T) {
  // 1) forme explicite « CDG → DSS », « CDG - DSS », « CDG/DSS »
  const route = T.match(/\b([A-Z]{3})\s*(?:\u2192|->|\/|\s-\s)\s*([A-Z]{3})\b/);
  if (route && AIRPORTS[route[1]] && AIRPORTS[route[2]] && route[1] !== route[2]) {
    return { from: route[1], to: route[2] };
  }
  // 2) codes dans l'ordre d'apparition
  const found = [];
  for (const code of Object.keys(AIRPORTS)) {
    const re = new RegExp("\\b" + code + "\\b", "g");
    let m;
    while ((m = re.exec(T)) !== null) found.push({ code, idx: m.index });
  }
  found.sort((a, b) => a.idx - b.idx);
  const ordered = [];
  for (const f of found) if (!ordered.includes(f.code)) ordered.push(f.code);
  if (ordered.length >= 2) return { from: ordered[0], to: ordered[1] };
  if (ordered.length === 1) return { from: ordered[0], to: null };
  return { from: null, to: null };
}

function findDate(T) {
  const candidates = [];
  let m;
  // 14 FEV 2027 / 14 FEVRIER 2027 / 14 FEB 2027
  const reWords = /\b(\d{1,2})[\s-]+([A-Z]{3,9})[\s-]+(\d{4})\b/g;
  while ((m = reWords.exec(T)) !== null) {
    const mon = MONTHS[m[2]] || MONTHS[m[2].slice(0, 4)] || MONTHS[m[2].slice(0, 3)];
    if (mon) candidates.push({ idx: m.index, y: +m[3], mo: mon, d: +m[1] });
  }
  // 14/02/2027 ou 14.02.27 (jour/mois/année)
  const reNum = /\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})\b/g;
  while ((m = reNum.exec(T)) !== null) {
    let y = +m[3]; if (y < 100) y += 2000;
    const d = +m[1], mo = +m[2];
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) candidates.push({ idx: m.index, y, mo, d });
  }
  // 2027-02-14 (ISO)
  const reIso = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
  while ((m = reIso.exec(T)) !== null) {
    candidates.push({ idx: m.index, y: +m[1], mo: +m[2], d: +m[3] });
  }
  // 14FEB27 (compact, billets)
  const reCompact = /\b(\d{1,2})(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)(\d{2,4})\b/g;
  while ((m = reCompact.exec(T)) !== null) {
    let y = +m[3]; if (y < 100) y += 2000;
    candidates.push({ idx: m.index, y, mo: MONTHS[m[2]], d: +m[1] });
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => a.idx - b.idx);
  const c = candidates[0];
  if (!(c.y >= 2020 && c.y <= 2100)) return null;
  return c.y + "-" + pad2(c.mo) + "-" + pad2(c.d);
}

function findTimes(T) {
  const re = /\b(\d{1,2})[:H](\d{2})(?!\d)/g;
  const out = [];
  let m;
  while ((m = re.exec(T)) !== null) {
    const h = +m[1], mi = +m[2];
    if (h <= 23 && mi <= 59) out.push(hhmmFr(h, mi));
  }
  return out;
}

const NAME_STOPWORDS = ["REFERENCE", "REF", "VOL", "FLIGHT", "DATE", "DEPART", "DEPARTURE",
  "ARRIVEE", "ARRIVAL", "SIEGE", "SEAT", "CLASSE", "CLASS", "PORTE", "GATE",
  "EMBARQUEMENT", "BOARDING", "GROUPE", "GROUP", "ZONE", "TERMINAL"];
function cleanName(raw) {
  const tokens = String(raw || "").replace(/\s+/g, " ").trim().split(" ");
  const kept = [];
  for (const tok of tokens) {
    if (NAME_STOPWORDS.includes(tok)) break;
    kept.push(tok);
    if (kept.length >= 3) break;
  }
  return kept.length ? titleCase(kept.join(" ")) : null;
}

function findPassenger(T) {
  let m = T.match(/(?:PASSAGER|PASSENGER|VOYAGEUR|PAX|NOM|NAME)\s*[:.\-]?\s*([A-Z]{2,}(?:[ /][A-Z][A-Z' -]{1,30})?)/);
  if (m) {
    const name = cleanName(m[1]);
    // Écarter les captures qui sont en fait un aéroport ou une mention générique
    if (name && !AIRPORTS[name.toUpperCase()] && !/^(Madame|Monsieur|Mr|Mrs|Adulte|Enfant)$/i.test(name)) return name;
  }
  m = T.match(/\b([A-Z]{2,})\/([A-Z]{2,})\s*(?:MR|MRS|MS|MME|MLLE)?\b/);
  if (m && !AIRPORTS[m[1]] && !AIRPORTS[m[2]]) return titleCase(m[2] + " " + m[1]);
  m = T.match(/(?:^|\s)(?:MME|MLLE|MRS|MS|MR|M\.)\s+([A-Z][A-Z' -]{3,30})/);
  if (m) { const n = cleanName(m[1]); if (n) return n; }
  /* Repli pour les billets en deux colonnes, que la lecture d'image
     fusionne souvent sur une même ligne (« PASSAGER REFERENCE /
     MUKENDI JEAN QZK7TP ») : on cherche, après le mot PASSAGER, la
     première suite de 2 ou 3 mots en capitales qui ne sont ni des
     mentions du billet, ni des aéroports, ni des mois. */
  const block = new Set([].concat(NAME_STOPWORDS, Object.keys(AIRPORTS), Object.keys(MONTHS),
    ["AIR", "FRANCE", "TURKISH", "AIRLINES", "ETHIOPIAN", "BOARDING", "PASS", "CARTE",
     "ECONOMIE", "ECONOMY", "BILLET", "TICKET", "ELECTRONIQUE", "COMPAGNIE", "VOYAGE"]));
  const tokens = T.split(/[^A-Z0-9]+/).filter(Boolean);
  let start = 0;
  const kw = tokens.findIndex(tok => tok === "PASSAGER" || tok === "PASSENGER" || tok === "VOYAGEUR");
  if (kw >= 0) start = kw + 1;
  let run = [];
  for (let i = start; i < tokens.length; i++) {
    const tok = tokens[i];
    // Mot purement alphabétique : « QZK7TP » (la référence) ne doit pas
    // être pris pour un troisième mot du nom.
    if (tok.length >= 3 && /^[A-Z]+$/.test(tok) && !block.has(tok)) { run.push(tok); if (run.length === 3) break; }
    else if (run.length >= 2) break;
    else run = [];
  }
  if (run.length >= 2) return titleCase(run.join(" "));
  return null;
}

function findRef(T) {
  const KW = "(?:REFERENCE|PNR|BOOKING|RESERVATION|DOSSIER|RECORD LOCATOR|REF)";
  // 1) référence sur la même ligne que le mot-clé (« Référence : XKCD42 »)
  for (const line of T.split("\n")) {
    const m = line.match(new RegExp("\\b" + KW + "(?![A-Z])(?:\\s+DE\\s+RESERVATION)?\\s*[:.\\-]?\\s*([A-Z0-9]{6})\\b"));
    if (m) return m[1];
  }
  // 2) jeton de 6 caractères mélangeant lettres et chiffres (QZK7TP, XKCD42),
  //    fréquent pour les références — évite de confondre un nom de 6 lettres
  const mixed = T.match(/\b(?=[A-Z0-9]{6}\b)(?=[A-Z0-9]*\d)[A-Z0-9]{6}\b/);
  if (mixed) return mixed[0];
  // 3) dernier recours : le jeton qui suit le mot-clé
  const m = T.match(new RegExp("\\b" + KW + "(?![A-Z])(?:\\s+DE\\s+RESERVATION)?\\s*[:.\\-]?\\s*([A-Z0-9]{6})\\b"));
  return m ? m[1] : null;
}

/* Fonction principale : texte brut -> champs du voyage. */
function parseBookingText(raw) {
  const T = foldText(raw);
  const flight = findFlight(T);
  const ap = findAirports(T);
  const dateISO = findDate(T);
  const times = findTimes(T);
  const parsed = {
    passenger: findPassenger(T),
    ref: findRef(T),
    flightIata: flight ? flight.iata : null,
    flightDisplay: flight ? flight.code + " " + flight.num : null,
    airlineName: flight ? AIRLINES[flight.code] : null,
    fromCode: ap.from, fromCity: ap.from ? AIRPORTS[ap.from] : null,
    toCode: ap.to, toCity: ap.to ? AIRPORTS[ap.to] : null,
    dateISO,
    depTime: times[0] || null,
    arrTime: times[1] || null,
    ok: false, missing: []
  };
  if (!parsed.flightIata) parsed.missing.push("le numéro de vol");
  if (!parsed.fromCode) parsed.missing.push("l'aéroport de départ");
  if (!parsed.toCode) parsed.missing.push("l'aéroport d'arrivée");
  if (!parsed.dateISO) parsed.missing.push("la date du vol");
  parsed.ok = parsed.missing.length === 0;
  return parsed;
}

/* ---------- construction du voyage ---------- */
function dateLabelFr(dateISO) {
  if (!dateISO) return "";
  const d = new Date(dateISO + "T12:00:00");
  const s = d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function demarchesFor(toCode, dateISO) {
  const d = dateISO ? new Date(dateISO + "T12:00:00") : null;
  const dj = d ? d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) : "";
  const chipDate = dj ? "À faire · avant le " + dj : "À faire · avant le départ";
  if (toCode === "FIH") {
    return {
      demarchesDate: dj, demarchesBanner: "sources compagnie et autorités RDC",
      list: [
        { name: "Santé — fièvre jaune", desc: "Le carnet de vaccination contre la fièvre jaune est contrôlé à l'arrivée de chaque vol à Kinshasa. Emportez l'original, avec le passeport.", state: "todo", chip: chipDate, action: "Relire", link: "https://www.diplomatie.gouv.fr/fr/information-par-pays/republique-democratique-du-congo/conseils-aux-voyageurs-entree-sejour", linkLabel: "Conseils officiels (France Diplomatie)" },
        { name: "Conditions d'entrée en RDC", desc: "Relues pour ce voyage : visa, santé, documents à présenter à l'arrivée.", state: "todo", chip: "À vérifier", action: "Relire", link: "https://www.diplomatie.gouv.fr/fr/information-par-pays/republique-democratique-du-congo/conseils-aux-voyageurs-entree-sejour", linkLabel: "Conseils officiels (France Diplomatie)" },
        { name: "Documents à préparer", desc: "Billet, passeport, carnet de vaccination : tout au même endroit, dans le coffre du séjour.", state: "later", chip: "À vérifier · la veille du départ", action: "Voir" }
      ]
    };
  }
  return {
    demarchesDate: dj, demarchesBanner: "sources compagnie et autorités du pays de destination",
    list: [
      { name: "Santé et documents d'entrée", desc: "Vaccins et documents exigés par le pays d'arrivée : à vérifier pour ce voyage avant le départ.", state: "todo", chip: chipDate, action: "Relire" },
      { name: "Conditions d'entrée", desc: "Visa, santé, documents à présenter à l'arrivée : à relire pour ce voyage.", state: "todo", chip: "À vérifier", action: "Relire" },
      { name: "Documents à préparer", desc: "Billet, passeport, formulaires : tout au même endroit, dans le coffre du séjour.", state: "later", chip: "À vérifier · la veille du départ", action: "Voir" }
    ]
  };
}

function buildTripFromParsed(p, source) {
  const dem = demarchesFor(p.toCode, p.dateISO);
  const srcLabel = source === "photo" ? "photo de votre billet" : "texte de votre e-mail";
  const meta = [dateLabelFr(p.dateISO)];
  if (p.ref) meta.push("Réf. " + p.ref);
  meta.push(source === "photo" ? "Lu sur la photo" : "Extrait de l'e-mail");
  return {
    id: "ajoute-" + Date.now(),
    featured: false,
    travelers: p.passenger || "Voyageur",
    subtitle: p.fromCity + " → " + p.toCity + " · " + (p.passenger ? "1 voyageur" : "voyageur à préciser"),
    status: "Billet confirmé",
    from: { code: p.fromCode, city: p.fromCity, time: p.depTime || "" },
    to: { code: p.toCode, city: p.toCity, time: p.arrTime || "" },
    flightLine: p.flightDisplay + " · " + p.airlineName,
    legNote: (p.depTime && p.arrTime)
      ? (source === "photo" ? "horaires lus sur le billet" : "horaires extraits de l'e-mail")
      : "horaires à confirmer",
    dateLabel: dateLabelFr(p.dateISO),
    dateISO: p.dateISO,
    demarchesDate: dem.demarchesDate,
    demarchesBanner: dem.demarchesBanner,
    meta,
    freshness: "Source : " + srcLabel + " · ajouté le " +
      new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }),
    destination: p.toCity,
    jourJ: null,
    demarches: dem.list
  };
}
