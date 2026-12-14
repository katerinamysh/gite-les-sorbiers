/* ------------------------------------------------------------------
   RÉGLAGES DU SITE — c'est le seul fichier à modifier pour le client.
   ------------------------------------------------------------------ */
window.SORBIERS = {
  // URL de l'application web Google Apps Script (voir README, étape 3).
  // Laisser vide = mode démonstration : le formulaire ne s'envoie nulle part
  // et le calendrier affiche des dates occupées d'exemple.
  scriptUrl: '',

  // Logements : prix par nuit, frais de ménage, capacité, séjour minimum.
  logements: {
    ferme:  { nom: 'La Ferme',  nomEn: 'The Farmhouse',  prix: 145, menage: 60, max: 6, minNuits: 2 },
    cabane: { nom: 'La Cabane', nomEn: 'The Cabin', prix: 95,  menage: 35, max: 2, minNuits: 2 }
  },

  // Dates occupées d'exemple (mode démonstration uniquement).
  // Le départ est exclu : une arrivée est possible le jour d'un départ.
  demoOccupe: [
    { logement: 'ferme',  arrivee: '2027-01-02', depart: '2027-01-05' },
    { logement: 'ferme',  arrivee: '2027-01-15', depart: '2027-01-18' },
    { logement: 'ferme',  arrivee: '2027-02-05', depart: '2027-02-09' },
    { logement: 'cabane', arrivee: '2026-12-24', depart: '2026-12-27' },
    { logement: 'cabane', arrivee: '2027-01-08', depart: '2027-01-11' },
    { logement: 'cabane', arrivee: '2027-01-22', depart: '2027-01-26' }
  ]
};
