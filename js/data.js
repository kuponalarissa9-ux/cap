/* CAP — données préchargées.
   Contenu repris des maquettes validées le 28 déc. 2026 (note de conception) :
   les détails du jour J (porte, comptoir) et les prix d'activités y sont
   indiqués comme exemples de démonstration, à brancher sur les données réelles. */

const FRESH_COMPAGNIE = "Source : compagnie · mis à jour le 28 déc. 2026";
const FRESH_ADRESSES = "Adresses vérifiées · mis à jour le 28 déc. 2026";

const TRIPS = [
  {
    id: "laini-johari",
    featured: true,
    countdown: "● Dans 6 jours",
    travelers: "Laïni & Johari",
    subtitle: "Retour à Kinshasa · 2 voyageurs",
    status: "Billet confirmé",
    from: { code: "BRU", city: "Bruxelles", time: "20h30" },
    to: { code: "FIH", city: "Kinshasa", time: "6h10" },
    flightLine: "ET 98 · Air Congo",
    legNote: "escale CDG 1h30",
    dateLabel: "Dim. 3 janv. 2027",
    demarchesDate: "3 janvier",
    demarchesBanner: "sources compagnie et autorités RDC · mis à jour le 28 déc. 2026",
    meta: ["Dim. 3 janv. 2027", "Arrivée lun. 4 janv.", "Billet Ethiopian"],
    freshness: "Horaires vérifiés · Source : compagnie · mis à jour le 28 déc. 2026",
    destination: "Kinshasa",
    jourJ: {
      eyebrow: "Jour J · Dimanche 3 janvier 2027",
      title: "Laïni & Johari partent",
      alert: "<b>Changement de porte :</b> l'embarquement se fera <b>porte B7</b> (au lieu de B5). Pensez-y en arrivant à l'aéroport.",
      flightName: "Vol ET 98 · Air Congo",
      status: "À l'heure",
      legFrom: { code: "BRU", city: "Bruxelles", time: "20h30" },
      legTo: { code: "CDG", city: "Paris", time: "22h35" },
      legMidTop: "2h05 de vol",
      legMidBottom: "Terminal 1",
      meta: ["Embarquement 19h50", "Porte B7", "Enregistrement comptoir 42"],
      freshness: "Source : compagnie · mis à jour le 28 déc. 2026 à 14h12",
      escale: {
        title: "L'escale à Paris, en simple",
        steps: [
          { time: "22h35", text: "Arrivée à Paris CDG, terminal 2E" },
          { note: "Escale de <b>1h30</b>. Vous restez dans le terminal : suivez les panneaux « Correspondances ». Vos bagages suivent jusqu'à Kinshasa." },
          { time: "6h10", text: "Arrivée à Kinshasa (lun. 4 janv.)" }
        ]
      },
      boardingPass: {
        flight: "ET 98 · Air Congo",
        date: "Dim. 3 janv. 2027",
        from: "BRU · 20h30",
        to: "CDG · 22h35",
        gate: "B7",
        boarding: "19h50",
        passengers: "Laïni & Johari"
      }
    },
    demarches: [
      { name: "Formulaire santé RDC", desc: "À remplir en ligne avant le départ et à présenter à l'arrivée.", state: "todo", chip: "À faire · avant le 3 janv.", action: "Ouvrir" },
      { name: "Passeports en cours de validité", desc: "Documents de voyage vérifiés pour ce trajet.", state: "done", chip: "Fait" },
      { name: "Conditions d'entrée en RDC", desc: "Relues pour ce voyage : visa, santé, documents à présenter à l'arrivée.", state: "done", chip: "Vérifié", action: "Relire" },
      { name: "Documents à préparer", desc: "Billet, passeports, formulaire santé : tout au même endroit.", state: "later", chip: "À vérifier · la veille du départ", action: "Voir" }
    ]
  },
  {
    id: "kahasha",
    featured: false,
    travelers: "M. Kahasha Ntumwa",
    subtitle: "Bruxelles → Kinshasa · 1 voyageur",
    status: "Billet confirmé",
    from: { code: "BRU", city: "Bruxelles", time: "12h15" },
    to: { code: "FIH", city: "Kinshasa", time: "20h25" },
    flightLine: "SN357 · Brussels Airlines",
    legNote: "vol direct",
    dateLabel: "Lun. 18 janv. 2027",
    demarchesDate: "18 janvier",
    demarchesBanner: "sources compagnie et autorités RDC · mis à jour le 28 déc. 2026",
    meta: ["Lun. 18 janv. 2027", "1 voyageur"],
    freshness: "Horaires vérifiés · Source : compagnie · mis à jour le 28 déc. 2026",
    destination: "Kinshasa",
    jourJ: null,
    demarches: [
      { name: "Formulaire santé RDC", desc: "À remplir en ligne avant le départ et à présenter à l'arrivée.", state: "todo", chip: "À faire · avant le 18 janv.", action: "Ouvrir" },
      { name: "Travel ID", desc: "Demandé pour ce trajet : à créer avant l'enregistrement.", state: "todo", chip: "À faire · avant le 18 janv.", action: "Ouvrir" },
      { name: "Passeport en cours de validité", desc: "Document de voyage vérifié pour ce trajet.", state: "done", chip: "Fait" },
      { name: "Conditions d'entrée en RDC", desc: "Relues pour ce voyage : visa, santé, documents à présenter à l'arrivée.", state: "done", chip: "Vérifié", action: "Relire" },
      { name: "Documents à préparer", desc: "Billet, passeport, formulaire santé : tout au même endroit.", state: "later", chip: "À vérifier · la veille du départ", action: "Voir" }
    ]
  }
];

/* ---- Destination : Kinshasa (maquette 04) ---- */
const DESTINATION = {
  city: "Kinshasa",
  subtitle: "Adresses à visiter, activités à vivre, boutiques utiles.",
  searchPlaceholder: "Que cherchez-vous ? Pharmacie, souvenirs, change…",
  activities: [
    {
      name: "Croisière sur le fleuve Congo",
      desc: "Embarcadère de la Gombe, face à Brazzaville.",
      price: "Dès 45 $", duration: "Demi-journée", zone: "ville", open: true,
      gradient: "linear-gradient(150deg,#12395e,#2c6e8f 60%,#c19a3f)",
      detail: "Balade en bateau sur le fleuve Congo, au départ de l'embarcadère de la Gombe, face à Brazzaville. Demi-journée, dès 45 $.",
      bookQuery: "croisière fleuve Congo Kinshasa réservation"
    },
    {
      name: "Musée national de Kinshasa",
      desc: "Masques, sculptures et histoire du pays, à la Gombe.",
      price: "Dès 10 $", duration: "2 heures", zone: "ville", open: true,
      gradient: "linear-gradient(150deg,#3d2c12,#8a6a25 55%,#16324f)",
      detail: "Le musée national de la RDC, à la Gombe : masques, sculptures et histoire du pays. Comptez 2 heures de visite, dès 10 $.",
      bookQuery: "musée national Kinshasa visite billets"
    },
    {
      name: "Marché des artisans et tissus",
      desc: "Pagnes, sculptures et peintures d'artistes kinois.",
      price: "Entrée libre", duration: "Visite libre", zone: "ville", open: true,
      gradient: "linear-gradient(150deg,#5b2333,#a0522d 60%,#2c6e8f)",
      detail: "Pagnes, sculptures et peintures d'artistes kinois. Entrée libre, visite à votre rythme.",
      bookQuery: "marché des artisans Kinshasa tissus pagne"
    }
  ],
  shops: [
    { name: "Duty Free · Aéroport", desc: "Parfums, chocolats, souvenirs.", zone: "aeroport", open: true, mapsQuery: "Duty Free aéroport de Ndjili Kinshasa" },
    { name: "Bureau de change", desc: "Dollars et francs congolais.", zone: "aeroport", open: true, mapsQuery: "bureau de change aéroport de Ndjili Kinshasa" }
  ],
  freshness: FRESH_ADRESSES
};

/* ---- Séjour : Kinshasa (maquette 05) ---- */
const SEJOUR = {
  eyebrow: "Séjour · Kinshasa",
  title: "Tout mon séjour, au même endroit",
  rows: [
    { icon: "bed", name: "Logement", desc: "Résidence à la Gombe · Arrivée lun. 4 janv. Code d'entrée gardé ici." },
    { icon: "car", name: "Transport", desc: "Accueil à l'aéroport à 6h10. Chauffeur joignable en un toucher." },
    { icon: "ticket", name: "Activités réservées", desc: "Croisière sur le fleuve Congo · billets et point de rendez-vous gardés ici." }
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

/* ---- Réservation d'exemple lue par l'ajout (photo / référence / e-mail) ----
   La lecture automatique est SIMULÉE dans ce prototype : quelle que soit la
   voie choisie, elle « retrouve » cette réservation d'exemple. */
const SAMPLE_BOOKING = {
  ref: "WDTDOS",
  travelers: "Larissa Kupona",
  subtitle: "Paris → Kinshasa · 1 voyageuse",
  status: "Billet confirmé",
  from: { code: "CDG", city: "Paris", time: "21h45" },
  to: { code: "FIH", city: "Kinshasa", time: "13h25" },
  flightLine: "ET 729 · Ethiopian Airlines",
  legNote: "escale Addis-Abeba 1h15",
  dateLabel: "Sam. 24 janv. 2027",
  demarchesDate: "24 janvier",
  demarchesBanner: "sources compagnie et autorités RDC",
  meta: ["Sam. 24 janv. 2027", "Arrivée dim. 25 janv.", "Réf. WDTDOS"],
  destination: "Kinshasa",
  demarches: [
    { name: "Formulaire santé RDC", desc: "À remplir en ligne avant le départ et à présenter à l'arrivée.", state: "todo", chip: "À faire · avant le 24 janv.", action: "Ouvrir" },
    { name: "Conditions d'entrée en RDC", desc: "Relues pour ce voyage : visa, santé, documents à présenter à l'arrivée.", state: "done", chip: "Vérifié", action: "Relire" },
    { name: "Documents à préparer", desc: "Billet, passeport, formulaire santé : tout au même endroit.", state: "later", chip: "À vérifier · la veille du départ", action: "Voir" }
  ]
};
