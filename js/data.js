/* CAP — données préchargées.
   Horaires des vols : horaires programmés RÉELS lus chez FlightAware
   (voir data/vols.json, régénéré par refresh_vols.py ; l'application lit
   ce fichier au démarrage et affiche sa source et son horodatage).
   Les valeurs ci-dessous sont le repli si le fichier ne peut pas être lu.
   Porte et comptoir d'enregistrement ne sont pas connus à l'avance :
   ils sont affichés « à confirmer », jamais inventés.

   Hébergements, transports et activités de Kinshasa : options RÉELLES
   vérifiées le 30 décembre 2026 (sites officiels et moteurs de
   réservation). Chaque bouton « réserver » mène à la page de
   réservation du prestataire — jamais à une recherche. Quand une offre
   n'a pas de réservation en ligne, l'action est nommée honnêtement
   (« Infos pratiques » ou « Itinéraire »). */

const FRESH_COMPAGNIE = "Source : compagnie · mis à jour le 28 déc. 2026";
const FRESH_ADRESSES = "Adresses vérifiées · mis à jour le 28 déc. 2026";
const FRESH_TARIFS = "Tarifs relevés le 30 déc. 2026 sur les sites officiels — à confirmer à la réservation";
const LIEN_DIPLOMATIE_RDC = "https://www.diplomatie.gouv.fr/fr/information-par-pays/republique-democratique-du-congo/conseils-aux-voyageurs-entree-sejour";
const LIEN_FRANCE_VISAS_VTA = "https://france-visas.gouv.fr/visa-de-transit-aeroportuaire";

const TRIPS = [
  {
    id: "laini-johari",
    featured: true,
    countdown: "● Dans 4 jours",
    dateISO: "2027-01-03",
    faIdent: "ET98",
    faDate: "2027-01-03",
    travelers: "Laïni & Johari",
    subtitle: "Retour à Kinshasa · 2 voyageurs",
    status: "Billet confirmé",
    from: { code: "BRU", city: "Bruxelles", time: "20h30" },
    to: { code: "FIH", city: "Kinshasa", time: "6h10" },
    flightLine: "ET 98 · Air Congo",
    legNote: "escale CDG 1h30",
    dateLabel: "Dim. 3 janv. 2027",
    demarchesDate: "3 janvier",
    demarchesBanner: "sources compagnie et autorités RDC · mis à jour le 30 déc. 2026",
    meta: ["Dim. 3 janv. 2027", "Arrivée lun. 4 janv.", "Billet Ethiopian"],
    freshness: "Source : FlightAware · horaires programmés",
    destination: "Kinshasa",
    jourJ: {
      eyebrow: "Jour J · Dimanche 3 janvier 2027",
      title: "Laïni & Johari partent",
      alert: null,
      flightName: "Vol ET 98 · Air Congo",
      status: "Programmé",
      legFrom: { code: "BRU", city: "Bruxelles", time: "20h30" },
      legTo: { code: "CDG", city: "Paris", time: "21h30" },
      legMidTop: "1h00 de vol",
      legMidBottom: "Boeing 787-9",
      meta: ["Départ 20h30", "Arrivée CDG 21h30", "Redécollage 23h00"],
      freshness: "Source : FlightAware · horaires programmés",
      escale: {
        title: "L'escale à Paris, en simple",
        steps: [
          { time: "21h30", text: "Arrivée à Paris CDG" },
          { note: "Escale de <b>1h30</b>. Redécollage à <b>23h00</b>. Vous restez dans le terminal : suivez les panneaux « Correspondances ». Vos bagages suivent jusqu'à Kinshasa." },
          { time: "6h10", text: "Arrivée à Kinshasa (lun. 4 janv.)" }
        ]
      },
      boardingPass: {
        flight: "ET 98 · Air Congo",
        date: "Dim. 3 janv. 2027",
        from: "BRU · 20h30",
        to: "CDG · 21h30",
        gate: "À confirmer",
        boarding: "À confirmer",
        passengers: "Laïni & Johari"
      }
    },
    demarches: [
      { name: "Santé — fièvre jaune", desc: "Le carnet de vaccination contre la fièvre jaune est contrôlé à l'arrivée de chaque vol à Kinshasa. Emportez l'original, avec les passeports.", state: "todo", chip: "À vérifier · avant le 3 janv.", action: "Relire", link: LIEN_DIPLOMATIE_RDC, linkLabel: "Conseils officiels (France Diplomatie)" },
      { name: "Transit à Paris CDG — visa de transit", desc: "Un titulaire de passeport de RDC sans titre de séjour européen en cours de validité a besoin d'un visa de transit aéroportuaire pour correspondre à CDG, même sans sortir de la zone internationale. Avec un titre de séjour UE valide, il en est dispensé.", state: "todo", chip: "À vérifier · avant le 3 janv.", action: "Vérifier", link: LIEN_FRANCE_VISAS_VTA, linkLabel: "La règle officielle (France-Visas)" },
      { name: "Passeports en cours de validité", desc: "Documents de voyage vérifiés pour ce trajet.", state: "done", chip: "Fait" },
      { name: "Conditions d'entrée en RDC", desc: "Relues pour ce voyage : visa, santé, documents à présenter à l'arrivée.", state: "done", chip: "Vérifié", action: "Relire", link: LIEN_DIPLOMATIE_RDC, linkLabel: "Conseils officiels (France Diplomatie)" },
      { name: "Documents à préparer", desc: "Billet, passeports, carnet de vaccination : tout au même endroit, dans le coffre du séjour.", state: "later", chip: "À vérifier · la veille du départ", action: "Voir" }
    ]
  },
  {
    id: "kahasha",
    featured: false,
    dateISO: "2027-01-18",
    faIdent: "SN357",
    faDate: "2027-01-18",
    travelers: "M. Kahasha Ntumwa",
    subtitle: "Bruxelles → Kinshasa · 1 voyageur",
    status: "Billet confirmé",
    from: { code: "BRU", city: "Bruxelles", time: "12h15" },
    to: { code: "FIH", city: "Kinshasa", time: "20h25" },
    flightLine: "SN357 · Brussels Airlines",
    legNote: "vol direct",
    dateLabel: "Lun. 18 janv. 2027",
    demarchesDate: "18 janvier",
    demarchesBanner: "sources compagnie et autorités RDC · mis à jour le 30 déc. 2026",
    meta: ["Lun. 18 janv. 2027", "1 voyageur"],
    freshness: "Source : FlightAware · horaires programmés",
    destination: "Kinshasa",
    jourJ: null,
    demarches: [
      { name: "Santé — fièvre jaune", desc: "Le carnet de vaccination contre la fièvre jaune est contrôlé à l'arrivée de chaque vol à Kinshasa. Emportez l'original, avec le passeport.", state: "todo", chip: "À vérifier · avant le 18 janv.", action: "Relire", link: LIEN_DIPLOMATIE_RDC, linkLabel: "Conseils officiels (France Diplomatie)" },
      { name: "Travel ID", desc: "Demandé pour ce trajet : à créer avant l'enregistrement.", state: "todo", chip: "À faire · avant le 18 janv.", action: "Ouvrir" },
      { name: "Passeport en cours de validité", desc: "Document de voyage vérifié pour ce trajet.", state: "done", chip: "Fait" },
      { name: "Conditions d'entrée en RDC", desc: "Relues pour ce voyage : visa, santé, documents à présenter à l'arrivée.", state: "done", chip: "Vérifié", action: "Relire", link: LIEN_DIPLOMATIE_RDC, linkLabel: "Conseils officiels (France Diplomatie)" },
      { name: "Documents à préparer", desc: "Billet, passeport, carnet de vaccination : tout au même endroit, dans le coffre du séjour.", state: "later", chip: "À vérifier · la veille du départ", action: "Voir" }
    ]
  }
];

/* ---- Destination : Kinshasa (maquette 04) ----
   action.type : "book" (page de réservation où l'on paie),
   "infos" (page officielle d'informations, pas de billetterie),
   "itineraire" (pas de réservation possible : on y va). */
const DESTINATION = {
  city: "Kinshasa",
  subtitle: "Adresses à visiter, activités à vivre, boutiques utiles.",
  searchPlaceholder: "Que cherchez-vous ? Pharmacie, souvenirs, change…",
  activities: [
    {
      name: "Excursion Bonobos, Ma Vallée & Lukaya",
      desc: "Lola ya Bonobo, le lac Ma Vallée et les chutes de la Lukaya, en une journée guidée.",
      price: "Prix à la réservation", duration: "Journée", zone: "ville", open: true,
      gradient: "linear-gradient(150deg,#12395e,#2c6e8f 60%,#c19a3f)",
      detail: "Excursion d'une journée de Congo Travel and Tours : le sanctuaire Lola ya Bonobo (le seul au monde pour les bonobos orphelins), le lac Ma Vallée et les chutes de la Lukaya. Véhicule climatisé, guide français/anglais, entrées et transferts inclus. Le prix dépend du nombre de participants : il s'affiche dans le moteur de réservation de l'opérateur, où se fait le paiement.",
      action: { type: "book", url: "https://congotravelandtours.com/eco-excursion-bonobos-ma-valle-lake-lukaya-cascades/", label: "Voir et réserver chez l'opérateur" }
    },
    {
      name: "Grand circuit Kinshasa, fleuve & Bonobos",
      desc: "7 jours guidés : croisière sur le fleuve, Bonobos, Zongo, Kisantu.",
      price: "Dès ~2 050 $", duration: "7 jours", zone: "ville", open: true,
      gradient: "linear-gradient(150deg,#3d2c12,#8a6a25 55%,#16324f)",
      detail: "Le grand circuit de Congo Travel and Tours, réservé et payé dans son moteur Rezdy : jour 2, croisière en bateau rapide de Kinshasa à Maluku sur le fleuve Congo ; jour 3, Lola ya Bonobo et le lac Ma Vallée ; puis les chutes de Zongo, le jardin botanique de Kisantu et la visite historique de Kinshasa. Transport, permis, entrées, taxes et hébergements du circuit inclus. Bon à savoir : la croisière d'une journée vendue autrefois par l'opérateur est arrêtée — c'est ce circuit qui la remplace.",
      action: { type: "book", url: "https://bluelatitudesgroup.rezdy.com/15294/kinshasa-7-day-tour?lang=en&currency=EUR", label: "Voir et réserver (moteur Rezdy)" }
    },
    {
      name: "Lola ya Bonobo, en direct",
      desc: "Le sanctuaire des bonobos, à 30 km au sud-ouest de la Gombe.",
      price: "Entrée 10 $ sur place", duration: "Demi-journée", zone: "ville", open: true,
      gradient: "linear-gradient(150deg,#1d4d2b,#5b8a3c 60%,#c19a3f)",
      detail: "Ouvert du mardi au dimanche (fermé le lundi). Visites guidées à 10h00, 11h30, 13h00 et 14h30, environ 1 heure. Entrée : 10 $ par adulte, 5 $ de 12 à 17 ans, gratuit pour les moins de 12 ans — à régler sur place, il n'y a pas de billetterie en ligne. Comptez 45 minutes à 1 h 30 de route depuis la Gombe. Le transfert aller-retour du sanctuaire (150 $ par véhicule, 3 personnes maximum) se réserve au moins une semaine à l'avance, par e-mail ou WhatsApp au +243 999 381 079.",
      action: { type: "infos", url: "https://www.bonobos.org", label: "Infos pratiques (site officiel)" }
    },
    {
      name: "Salon VIP Le Meilleur — Ndjili",
      desc: "Le salon de l'aéroport de Ndjili, ouvert 24 h/24, après les contrôles.",
      price: "Pass dès ~42 $", duration: "4 heures", zone: "aeroport", open: true,
      gradient: "linear-gradient(150deg,#5b2333,#a0522d 60%,#2c6e8f)",
      detail: "Le Meilleur VIP Lounge, dans le terminal principal de Ndjili, après le contrôle des passeports et la sûreté : repas chauds et froids (dont halal), boissons, Wi-Fi. Ouvert 24 h/24, séjour de 4 heures maximum, enfants de moins de 2 ans gratuits. Le pass s'achète en ligne et se présente en QR code à l'entrée, avec la carte d'embarquement.",
      action: { type: "book", url: "https://aff.loungepair.com/at/FIH/n-djili-international-airport-le-meilleur-vip-lounge/", label: "Acheter le pass du salon" }
    },
    {
      name: "Musée national de la RDC",
      desc: "Masques, sculptures et histoire du pays.",
      price: "Entrée sur place", duration: "2 heures", zone: "ville", open: true,
      gradient: "linear-gradient(150deg,#16324f,#43536a 60%,#8a6a25)",
      detail: "Le musée national de la République démocratique du Congo : masques, sculptures et histoire du pays. Il n'y a pas de billetterie en ligne : l'entrée se règle sur place. Comptez environ 2 heures de visite.",
      action: { type: "itineraire", label: "Itinéraire" }
    },
    {
      name: "Marché des artisans et tissus",
      desc: "Pagnes, sculptures et peintures d'artistes kinois.",
      price: "Entrée libre", duration: "Visite libre", zone: "ville", open: true,
      gradient: "linear-gradient(150deg,#7a3b12,#c1762a 60%,#16324f)",
      detail: "Pagnes, sculptures et peintures d'artistes kinois. Entrée libre, visite à votre rythme, paiement en espèces sur place (dollars ou francs congolais). Rien à réserver : on y va.",
      action: { type: "itineraire", label: "Itinéraire" }
    }
  ],
  shops: [
    { name: "Duty Free · Aéroport", desc: "Parfums, chocolats, souvenirs.", zone: "aeroport", open: true, mapsQuery: "Duty Free aéroport de Ndjili Kinshasa" },
    { name: "Bureau de change", desc: "Dollars et francs congolais.", zone: "aeroport", open: true, mapsQuery: "bureau de change aéroport de Ndjili Kinshasa" }
  ],
  freshness: FRESH_ADRESSES
};

/* ---- Hébergements vérifiés de Kinshasa (agent logement) ----
   priceUSD : ordre de prix relevé le 30 déc. 2026, sert au filtrage.
   bookUrl : page de réservation du prestataire ou de sa chaîne. */
const HOTELS = [
  {
    id: "khb", name: "KHB Holiday Homes — appartements", type: "appartement", typeLabel: "Appartement",
    quartier: "Gombe & GB Socimat", priceUSD: 89, priceLabel: "dès 89 $/nuit",
    bookUrl: "https://khbholidayhomes.hosted.ownerrez.com/", bookLabel: "Réserver en direct chez l'hôte",
    phone: "", breakfast: false, calm: true,
    why: "Appartements meublés avec cuisine, réservés en direct chez l'hôte : c'est l'adresse vérifiée la moins chère de Kinshasa, et la cuisine fait baisser le budget repas."
  },
  {
    id: "appt-gombe", name: "Appartement 2 chambres — Gombe", type: "appartement", typeLabel: "Appartement",
    quartier: "Gombe", priceUSD: 103, priceLabel: "dès ~103 $/nuit",
    bookUrl: "https://www.expedia.com/Kinshasa-Hotels-Appt-2ch-A-Gombemeuble-Tres-Confortablepres-Hotel-Rotanaquartier-Securise.h102756791.Hotel-Information", bookLabel: "Voir et réserver sur Expedia",
    phone: "", breakfast: false, calm: true,
    why: "Un vrai appartement de 2 chambres pour 5 personnes, près du boulevard du 30 Juin, dans un secteur sécurisé de la Gombe : l'espace d'une maison, au prix d'une chambre d'hôtel."
  },
  {
    id: "memling", name: "Hôtel Memling", type: "hotel", typeLabel: "Hôtel",
    quartier: "Gombe centre", priceUSD: 150, priceLabel: "dès ~150 $/nuit",
    bookUrl: "https://www.memling.net/", bookLabel: "Réserver sur le site de l'hôtel",
    phone: "+243817001111", breakfast: true, calm: true,
    why: "L'adresse historique au cœur de la Gombe, à deux pas du boulevard du 30 Juin : souvent le meilleur rapport qualité-prix des grands hôtels kinois. Petit-déjeuner souvent inclus (à confirmer à la réservation) et navette propre pour Ndjili."
  },
  {
    id: "rotana", name: "Kin Plaza Arjaan by Rotana", type: "residence", typeLabel: "Résidence · appart-hôtel",
    quartier: "Gombe", priceUSD: 170, priceLabel: "dès ~170 $/nuit",
    bookUrl: "https://www.rotana.com/arjaanhotelapartments/democraticrepublicofcongo/kinshasa/kinplazaarjaan", bookLabel: "Réserver chez Rotana",
    phone: "+243818978888", breakfast: false, calm: true,
    why: "Des appartements avec cuisine dans une tour de la Gombe, pensés pour les séjours de plusieurs jours : plus d'espace qu'une chambre, les services d'un hôtel, et une navette pour Ndjili."
  },
  {
    id: "hilton", name: "Hilton Kinshasa", type: "hotel", typeLabel: "Hôtel",
    quartier: "Gombe, bord du fleuve", priceUSD: 230, priceLabel: "dès ~230 $/nuit",
    bookUrl: "https://www.hilton.com/en/hotels/fihknhi-hilton-kinshasa/", bookLabel: "Réserver chez Hilton",
    phone: "+243815590080", breakfast: false, calm: false,
    why: "L'hôtel international le plus récent de Kinshasa (ouvert en 2023), au bord du fleuve : chambres modernes aux standards de la chaîne, et la traversée vers Brazzaville à 5 minutes à pied."
  },
  {
    id: "pullman", name: "Pullman Kinshasa Grand Hotel", type: "hotel", typeLabel: "Hôtel",
    quartier: "Gombe, vue sur le fleuve", priceUSD: 280, priceLabel: "dès ~265 €/nuit",
    bookUrl: "https://all.accor.com/hotel/9635/index.fr.shtml", bookLabel: "Réserver chez Accor",
    phone: "+243858000111", breakfast: true, calm: false,
    why: "La réservation se fait dans le moteur Accor, avec des tarifs annulables : précieux si vos dates peuvent bouger. Vue sur le fleuve, tarifs avec petit-déjeuner, et navette aéroport de l'hôtel à 50 $ par personne."
  },
  {
    id: "fleuve", name: "Fleuve Congo Hotel", type: "hotel", typeLabel: "Hôtel",
    quartier: "Gombe, au bord du fleuve", priceUSD: 275, priceLabel: "dès ~275 $/nuit",
    bookUrl: "https://fleuvecongohotel.com", bookLabel: "Réserver sur le site officiel",
    phone: "+243808500600", breakfast: false, calm: true,
    why: "L'hôtel construit directement au bord du fleuve, dans le quartier diplomatique : le plus calme des grands hôtels, et la référence pour recevoir. L'hôtel organise ses transferts depuis Ndjili, à environ 45 minutes hors trafic."
  }
];

/* ---- Transports vérifiés de Kinshasa (agent transport) ---- */
const TRANSPORTS = [
  {
    id: "kino-transfert", kind: "aeroport", name: "Kino Congo — Transfert aéroport",
    title: "Ndjili ↔ Gombe, prix fixe",
    priceLabel: "65 $ Compacte · 90 $ Business (6 places) · 180 $ Executive",
    priceUSD: 65,
    why: "Le chauffeur suit votre vol et vous attend avec une pancarte à la sortie : c'est la sortie de Ndjili la plus sûre, sans négociation au bord de la route. Prix affiché avant la réservation, carburant inclus jusqu'à la Gombe.",
    how: "Demande en ligne sur le site de l'opérateur : devis sous 48 h, acompte de 50 % par Mobile Money (Orange Money ou M-Pesa), solde avant la prise en charge.",
    bookUrl: "https://kinocongo.com", bookLabel: "Faire ma demande de réservation",
    phone: "+243853852129", whatsapp: "https://wa.me/243894886589"
  },
  {
    id: "kino-assistance", kind: "aeroport", name: "Kino Congo — Assistance aéroport",
    title: "Un agent à l'arrivée ou au départ",
    priceLabel: "65 $/pers. à l'arrivée · 55 $/pers. au départ",
    priceUSD: 55,
    why: "Un agent vous accueille à la sortie du hall, aide pour les bagages et les formalités ; au départ, il aide aussi pour l'enregistrement et le GO-PASS. Le bon complément d'un transfert, surtout pour des jeunes voyageurs.",
    how: "Se réserve en ligne, seul ou avec un transfert, sur le site de l'opérateur.",
    bookUrl: "https://kinocongo.com", bookLabel: "Faire ma demande de réservation",
    phone: "+243853852129", whatsapp: "https://wa.me/243894886589"
  },
  {
    id: "kino-journee", kind: "chauffeur", name: "Kino Congo — Chauffeur à la journée",
    title: "Un chauffeur pour toute la journée",
    priceLabel: "90 $ Compacte · 125 $ Business · 230 $ Executive — 8 h, de 7 h à 21 h",
    priceUSD: 90,
    why: "Un seul chauffeur qui attend entre vos rendez-vous au lieu d'être rappelé à chaque fois : à Kinshasa, c'est ce qui évite de renégocier chaque course. Carburant à votre charge en formule journée ; sorties hors Kinshasa sur devis.",
    how: "Demande en ligne : devis sous 48 h, acompte de 50 % par Mobile Money.",
    bookUrl: "https://kinocongo.com", bookLabel: "Faire ma demande de réservation",
    phone: "+243853852129", whatsapp: "https://wa.me/243894886589"
  },
  {
    id: "yango", kind: "ville", name: "Yango — courses en ville",
    title: "Pour les petites courses, à la demande",
    priceLabel: "dès ~3 000 CDF la course (grille publique)",
    priceUSD: 0,
    why: "Pratique pour une course ponctuelle en ville, commandée depuis l'application Yango, paiement en espèces. Confirmez le prix avec le chauffeur avant de monter : certains renégocient par téléphone.",
    how: "Pas de réservation web : la commande se fait dans l'application Yango, sur place.",
    bookUrl: "", bookLabel: "", phone: "", whatsapp: ""
  },
  {
    id: "navette-hotel", kind: "aeroport", name: "Navette de votre hôtel",
    title: "À demander à la réservation de la chambre",
    priceLabel: "ex. 50 $/pers. au Pullman",
    priceUSD: 50,
    why: "Si vous dormez dans un grand hôtel de la Gombe, sa navette est l'option la plus simple : le chauffeur connaît votre nom et votre vol. Le Pullman l'affiche à 50 $ par personne ; le Memling et le Rotana proposent aussi le transfert.",
    how: "Se demande au moment de réserver la chambre, sur la page de l'hôtel.",
    bookUrl: "https://all.accor.com/hotel/9635/index.fr.shtml", bookLabel: "Exemple : la page du Pullman",
    phone: "", whatsapp: ""
  }
];

/* ---- Jour J : pages et contenus pratiques officiels par aéroport ----
   Fini les bulles d'attente : chaque bouton ouvre un contenu réel et
   stable, et quand l'aéroport a une page officielle utile, le lien
   direct vers cette page. */
const AIRPORT_SERVICES = {
  BRU: {
    name: "Brussels Airport",
    entries: {
      "Boutiques": { text: "Duty-free Aelia, chocolats belges (Neuhaus, Leonidas, Godiva) et boutiques dans les deux jetées, après les contrôles.", url: "https://www.brusselsairport.be/en/passenger/at-the-airport/commercial/shopping-window/?utm_source=facebook&utm_medium=cpc&utm_campaign=paid-social_bru_be_2026_pex-eoy-influencers_wave1_aw_video-views&utm_term=travel-interest-jolien_nl-be_2026_pex-eoy-influencers_wave1_aw&utm_content=jolien_video_travel-inte", urlLabel: "Boutiques et restaurants — site officiel" },
      "Pharmacie": { text: "La pharmacie de l'aéroport se trouve dans le hall des départs, avant les contrôles. Pour un médicament précis, prévoyez-le en cabine : l'offre après les contrôles est réduite.", url: "", urlLabel: "" },
      "Manger": { text: "Exki, Panos, Starbucks et brasseries belges dans les deux jetées, avant et après les contrôles.", url: "https://www.brusselsairport.be/en/passenger/at-the-airport/commercial/shopping-window/?utm_source=facebook&utm_medium=cpc&utm_campaign=paid-social_bru_be_2026_pex-eoy-influencers_wave1_aw_video-views&utm_term=travel-interest-jolien_nl-be_2026_pex-eoy-influencers_wave1_aw&utm_content=jolien_video_travel-inte", urlLabel: "Restaurants et boutiques — site officiel" },
      "Salons": { text: "Diamond Lounge (jetée A, vols Schengen, 4 h 30 – 21 h) et The View (jetée B, vols non-Schengen, 5 h – 22 h). Le pass coûte 39 € en ligne et 44 € sur place. Le Loft de Brussels Airlines est en rénovation, réouverture annoncée fin janvier 2027.", url: "https://www.brusselsairport.be/en/passenger/at-the-airport/services/lounges/brussels-airport-lounges", urlLabel: "Les salons et le pass — site officiel" }
    }
  },
  CDG: {
    name: "Paris Aéroport — Charles de Gaulle",
    entries: {
      "Boutiques": { text: "L'essentiel des boutiques est après les contrôles : duty-free, parfums, gastronomie et luxe. Au terminal 2, suivez les panneaux « Boutiques » après la sûreté ; au terminal 1, l'espace duty-free est au niveau 4.", url: "http://www.parisaeroport.fr/docs/default-source/passager-fichiers/acces/plan-t2a.pdf?sfvrsn=6", urlLabel: "Plan officiel du terminal 2A (PDF, Paris Aéroport)" },
      "Pharmacie": { text: "Au terminal 1, la pharmacie est en zone publique, niveau 3, de 6 h à 21 h. D'autres pharmacies sont réparties dans les terminaux 2 : regardez les panneaux « Services ».", url: "", urlLabel: "" },
      "Manger": { text: "Paul, Brioche Dorée, Starbucks, McDonald's et plusieurs tables de chefs selon les terminaux. Le choix le plus large est après les contrôles.", url: "", urlLabel: "" },
      "Salons": { text: "Salons des compagnies et des alliances : au terminal 1, Star Alliance, Galaxy et Icare ; au terminal 2, les salons des compagnies (au 2A/2C, le salon partagé des compagnies partenaires). Accès selon votre billet, votre statut, ou pass payant selon le salon.", url: "http://www.parisaeroport.fr/docs/default-source/passager-fichiers/acces/plan-t2a.pdf?sfvrsn=6", urlLabel: "Plan officiel du terminal 2A (PDF, Paris Aéroport)" }
    }
  },
  FIH: {
    name: "Aéroport de Ndjili — Kinshasa",
    entries: {
      "Boutiques": { text: "L'offre à Ndjili est limitée : un duty-free et quelques boutiques après les contrôles. Pour les souvenirs et les tissus, le marché des artisans en ville est un bien meilleur choix (voir Destination).", url: "", urlLabel: "" },
      "Pharmacie": { text: "Aucune pharmacie confirmée dans le terminal : gardez vos médicaments et vos ordonnances en cabine, jamais en soute.", url: "", urlLabel: "" },
      "Manger": { text: "Quelques snacks et boissons au terminal, offre réduite : prévoyez de manger avant le départ, ou emportez de quoi attendre sereinement.", url: "", urlLabel: "" },
      "Salons": { text: "Le Meilleur VIP Lounge, après les contrôles, ouvert 24 h/24 : repas, boissons et Wi-Fi, 4 heures maximum. Le pass s'achète en ligne dès ~42 $ et se présente en QR code à l'entrée.", url: "https://aff.loungepair.com/at/FIH/n-djili-international-airport-le-meilleur-vip-lounge/", urlLabel: "Acheter le pass du salon" }
    }
  }
};

/* ---- Base de connaissances de l'assistant CAP, spécialiste voyage ----
   Chaque fait est sourcé (source officielle ou relevé daté) ; l'agent
   ne conseille qu'à partir de cette base et des données du voyage. */
const KB = [
  {
    id: "cdg-correspondance", keys: ["correspondance", "escale", "cdg", "paris", "transit à paris"],
    title: "Correspondance à Paris-CDG",
    text: "Paris Aéroport recommande 90 minutes pour une correspondance dans le même terminal, et 120 minutes en changeant de terminal. Ethiopian et son partenaire Air Congo opèrent au terminal 2 : une escale de 1 h 30 dans le même terminal est donc au minimum recommandé — suivez les panneaux jaunes « Correspondances / Transfer » dès la descente, sans repasser par la sortie, et ne vous arrêtez pas aux boutiques avant la porte du vol suivant.",
    source: "Paris Aéroport, temps de correspondance recommandés ; annuaire des compagnies de CDG (relevés le 30 déc. 2026)"
  },
  {
    id: "cdg-bagages", keys: ["bagage", "valise", "soute"],
    title: "Bagages en correspondance",
    text: "Sur un billet unique, les bagages enregistrés suivent jusqu'à la destination finale : l'étiquette porte le code de l'arrivée (FIH pour Kinshasa) et il n'y a rien à récupérer à l'escale. Sur deux billets séparés, au contraire, il faut récupérer les bagages, sortir et réenregistrer : prévoyez alors plus de 3 heures d'escale.",
    source: "Règles de correspondance Paris Aéroport (relevées le 30 déc. 2026)"
  },
  {
    id: "vta", keys: ["visa de transit", "transit aéroportuaire", "vta"],
    title: "Visa de transit aéroportuaire (France)",
    text: "Les titulaires d'un passeport ordinaire de la République démocratique du Congo doivent détenir un visa de transit aéroportuaire pour correspondre dans un aéroport français, même en restant en zone internationale. Sont dispensés : les titulaires d'un titre de séjour en cours de validité délivré par un État de l'Union européenne ou de l'EEE, d'un passeport diplomatique, ou d'un visa valide pour l'UE/EEE, le Canada, les États-Unis ou le Japon. Vérifiez le document de chaque voyageur avant le départ : c'est le point qui bloque le plus de correspondances.",
    source: "France-Visas, page officielle « Visa de transit aéroportuaire » (lue le 30 déc. 2026)"
  },
  {
    id: "rdc-entree", keys: ["fièvre jaune", "fievre jaune", "vaccin", "entrée en rdc", "formalités rdc", "visa rdc", "santé"],
    title: "Entrée en RDC",
    text: "Pour entrer en RDC : un passeport valable au moins 6 mois à compter de l'entrée, et le carnet de vaccination contre la fièvre jaune — les services sanitaires le contrôlent à l'arrivée de chaque vol. Les voyageurs qui ne sont pas ressortissants congolais doivent avoir un visa obtenu avant le départ : demande en ligne sur le portail e-visa de la Direction générale de migration (evisa.gouv.cd) ou auprès de l'ambassade de RDC. Sans les documents requis, le refoulement est possible dès l'arrivée.",
    source: "France Diplomatie, conseils aux voyageurs — RDC (mise à jour du 15 sept. 2026)"
  },
  {
    id: "rdc-depart", keys: ["go pass", "go-pass", "taxe", "départ de kinshasa", "retour"],
    title: "Au départ de Kinshasa",
    text: "À la sortie du territoire congolais, les justificatifs de paiement de deux taxes sont exigés : pour un vol international, 50 USD de « Go Pass » et 5 USD de taxe statistique d'embarquement (10 USD et 5 USD pour un vol domestique). Prévoyez ces montants en espèces, en dollars, le jour du départ.",
    source: "France Diplomatie, conseils aux voyageurs — RDC (mise à jour du 15 sept. 2026)"
  },
  {
    id: "fih-arrivee", keys: ["ndjili", "arrivée à kinshasa", "arrivee", "aéroport de kinshasa"],
    title: "Arrivée à Ndjili (FIH)",
    text: "L'aéroport international de Ndjili est à environ 25 km de la Gombe : comptez 45 minutes à 1 h 30 de route selon le trafic, davantage aux heures de pointe ou sous une forte pluie. À la sortie, la négociation avec les taxis peut être longue : un transfert réservé à l'avance (chauffeur identifié, pancarte, vol suivi en cas de retard) est la solution la plus sereine, surtout pour une arrivée tôt le matin ou tard le soir.",
    source: "Kino Congo, guide transport de Kinshasa ; relevés de temps de trajet (30 déc. 2026)"
  },
  {
    id: "argent", keys: ["argent", "change", "franc", "cdf", "dollar", "espèces", "payer"],
    title: "Argent à Kinshasa",
    text: "À Kinshasa, les hôtels et les grands services se paient en dollars ; les petites dépenses se font en francs congolais. Le taux de référence tourne autour de 2 460 CDF pour 1 € (marché des changes, 30 déc. 2026) ; le taux pratiqué dans la rue est souvent un peu plus favorable, mais changez dans les bureaux de change identifiés. Gardez des petites coupures de dollars propres et récents, et un peu de francs pour les courses et les pourboires.",
    source: "Taux de référence XE/Currsy du 30 déc. 2026 ; pratiques de paiement relevées à Kinshasa"
  },
  {
    id: "yango", keys: ["yango", "taxi", "course en ville", "vtc"],
    title: "Se déplacer en ville",
    text: "Pour les courses en ville, Yango fonctionne à Kinshasa : commande depuis l'application, paiement en espèces, grille publique à partir d'environ 3 000 CDF la course. Confirmez toujours le prix avec le chauffeur avant de monter — certains renégocient par téléphone. Pour une journée de rendez-vous, un chauffeur réservé à la journée revient souvent moins cher et sans attente.",
    source: "Grille tarifaire publique Yango ; retours d'usage relevés le 30 déc. 2026"
  },
  {
    id: "saison", keys: ["saison", "pluie", "météo", "quand partir", "croisière"],
    title: "Saisons à Kinshasa",
    text: "La saison des pluies court d'octobre à mai : averses fortes, souvent en fin de journée, et trafic ralenti — partez plus tôt pour l'aéroport. La croisière sur le fleuve est plus calme en saison sèche, de juin à septembre ; en saison des pluies, les opérateurs peuvent raccourcir ou reporter la partie « rapides ».",
    source: "Opentravelguide, excursion du fleuve Congo (relevé le 30 déc. 2026)"
  },
  {
    id: "enregistrement", keys: ["enregistrement", "check-in", "carte d'embarquement"],
    title: "Enregistrement",
    text: "L'enregistrement en ligne ouvre en général 24 heures avant le départ chez Ethiopian comme chez Brussels Airlines : faites-le dès l'ouverture, surtout pour une correspondance courte — la carte d'embarquement du second vol en main, l'escale devient une simple marche vers la porte suivante. Arrivez à l'aéroport 3 heures avant un départ long-courrier.",
    source: "Pratiques des compagnies suivies (relevées le 30 déc. 2026)"
  }
];

/* ---- Séjour : Kinshasa (maquette 05) ---- */
const SEJOUR = {
  eyebrow: "Séjour · Kinshasa",
  title: "Tout mon séjour, au même endroit",
  rows: [
    { icon: "bed", name: "Logement", desc: "L'assistant CAP vous aide à choisir : hôtels, résidences et appartements vérifiés à Kinshasa, réservables en direct." },
    { icon: "car", name: "Transport", desc: "Accueil à l'aéroport, chauffeur à la journée, courses en ville : l'assistant propose, vous réservez en direct." },
    { icon: "ticket", name: "Activités réservées", desc: "Les activités de Kinshasa qui se réservent vraiment en ligne, et celles qui se font sur place." }
  ],
  health: {
    title: "Je ne me sens pas bien",
    sub: "Les adresses utiles autour de vous, sans chercher.",
    items: [
      { name: "Pharmacie de garde", desc: "Ouverte 24h/24 · à 800 m", mapsQuery: "pharmacie de garde Gombe Kinshasa" },
      { name: "Hôpital le plus proche", desc: "Urgences · à 10 min en voiture", mapsQuery: "hôpital urgences Gombe Kinshasa" }
    ],
    freshness: FRESH_ADRESSES
  }
};
