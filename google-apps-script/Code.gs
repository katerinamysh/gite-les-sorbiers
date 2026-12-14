/**
 * Les Sorbiers — réception des demandes de réservation dans Google Sheets.
 *
 * Ce script est collé dans le tableau Google Sheets du propriétaire
 * (Extensions > Apps Script) puis déployé comme « application web ».
 * Le site lui envoie chaque demande ; le propriétaire gère tout à la main
 * dans le tableau, en changeant simplement la colonne « Statut ».
 *
 *   Nouvelle   → demande reçue, à traiter (le propriétaire reçoit un e-mail)
 *   Confirmée  → dates bloquées sur le site + e-mail de confirmation au client
 *   Refusée    → e-mail poli au client, dates restent libres
 *   Bloquée    → dates fermées à la main (travaux, séjour privé…)
 *
 * Voir README.md, partie « Réservations avec Google Sheets ».
 */

// ---------- RÉGLAGES ----------
const PROPRIETAIRE_EMAIL = 'contact@lessorbiers.fr';   // reçoit les nouvelles demandes
const NOM_GITE = 'Les Sorbiers';
const FEUILLE = 'Demandes';
const STATUTS = ['Nouvelle', 'Confirmée', 'Refusée', 'Bloquée'];
const COLONNES = ['Reçue le', 'Statut', 'Logement', 'Arrivée', 'Départ', 'Nuits', 'Voyageurs',
                  'Nom', 'E-mail', 'Téléphone', 'Message', 'Total estimé (€)', 'E-mail envoyé', 'Langue'];
const C = Object.fromEntries(COLONNES.map((n, i) => [n, i + 1]));   // numéro de colonne par nom
const LOGEMENTS = { ferme: 'La Ferme', cabane: 'La Cabane' };
const LOGEMENTS_EN = { 'La Ferme': 'The Farmhouse', 'La Cabane': 'The Cabin' };   // pour les e-mails en anglais

/** À lancer une fois à la main : crée la feuille, les en-têtes et la liste déroulante. */
function installer() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(FEUILLE) || ss.insertSheet(FEUILLE);
  sh.getRange(1, 1, 1, COLONNES.length).setValues([COLONNES]).setFontWeight('bold').setBackground('#1A211D').setFontColor('#EDE6DA');
  sh.setFrozenRows(1);
  const regle = SpreadsheetApp.newDataValidation().requireValueInList(STATUTS, true).build();
  sh.getRange(2, C['Statut'], 999).setDataValidation(regle);
  const logs = SpreadsheetApp.newDataValidation().requireValueInList(Object.values(LOGEMENTS), true).build();
  sh.getRange(2, C['Logement'], 999).setDataValidation(logs);
  sh.getRange(2, C['Arrivée'], 999, 2).setNumberFormat('dd/mm/yyyy');
  sh.getRange(2, C['Reçue le'], 999).setNumberFormat('dd/mm/yyyy hh:mm');
  // couleurs selon le statut
  const plage = sh.getRange(2, 1, 999, COLONNES.length);
  const f = s => `=$B2="${s}"`;
  sh.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(f('Nouvelle')).setBackground('#FFF4D6').setRanges([plage]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(f('Confirmée')).setBackground('#DDEFD9').setRanges([plage]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(f('Refusée')).setFontColor('#999999').setRanges([plage]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(f('Bloquée')).setBackground('#E6E1EF').setRanges([plage]).build()
  ]);
  sh.autoResizeColumns(1, COLONNES.length);
  // déclencheur : réagit quand le propriétaire change un statut
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('quandStatutChange').forSpreadsheet(ss).onEdit().create();
}

/** Le site lit les dates occupées (statut Confirmée ou Bloquée). */
function doGet(e) {
  const sh = SpreadsheetApp.getActive().getSheetByName(FEUILLE);
  const rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, COLONNES.length).getValues() : [];
  const cle = nom => Object.keys(LOGEMENTS).find(k => LOGEMENTS[k] === nom);
  const occupe = rows
    .filter(r => r[C['Statut'] - 1] === 'Confirmée' || r[C['Statut'] - 1] === 'Bloquée')
    .map(r => ({ logement: cle(r[C['Logement'] - 1]), arrivee: iso(r[C['Arrivée'] - 1]), depart: iso(r[C['Départ'] - 1]) }))
    .filter(r => r.logement && r.arrivee && r.depart);
  return ContentService.createTextOutput(JSON.stringify({ occupe })).setMimeType(ContentService.MimeType.JSON);
}

/** Le site envoie une nouvelle demande. */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (!LOGEMENTS[d.logement] || !d.arrivee || !d.depart || !d.email) throw new Error('Demande incomplète');
    const sh = SpreadsheetApp.getActive().getSheetByName(FEUILLE);
    const propre = v => String(v || '').replace(/^[=+\-@]/, "'").slice(0, 1000);  // évite les formules injectées
    sh.appendRow([
      new Date(), 'Nouvelle', LOGEMENTS[d.logement], date(d.arrivee), date(d.depart),
      Number(d.nuits) || '', Number(d.voyageurs) || '', propre(d.nom), propre(d.email),
      propre(d.telephone), propre(d.message), Number(d.total) || '', '', d.langue === 'en' ? 'EN' : 'FR'
    ]);
    MailApp.sendEmail({
      to: PROPRIETAIRE_EMAIL,
      replyTo: d.email,
      subject: `Nouvelle demande — ${LOGEMENTS[d.logement]}, du ${fr(date(d.arrivee))} au ${fr(date(d.depart))}`,
      body: `${d.nom} (${d.email}${d.telephone ? ', ' + d.telephone : ''}) demande ${LOGEMENTS[d.logement]} ` +
            `pour ${d.voyageurs} personne(s), du ${fr(date(d.arrivee))} au ${fr(date(d.depart))} (${d.nuits} nuits, ` +
            `environ ${d.total} €).\n\nMessage : ${d.message || '—'}\n\n` +
            `Pour répondre : ouvrez le tableau et passez la ligne en « Confirmée » ou « Refusée ».\n${SpreadsheetApp.getActive().getUrl()}`
    });
    const en = d.langue === 'en';
    const nomL = en ? LOGEMENTS_EN[LOGEMENTS[d.logement]] : LOGEMENTS[d.logement];
    MailApp.sendEmail({
      to: d.email,
      subject: en ? `${NOM_GITE} — we have received your request` : `${NOM_GITE} — nous avons bien reçu votre demande`,
      body: en
        ? `Hello ${d.nom},\n\nThank you for your request for ${nomL}, from ${fr(date(d.arrivee))} to ${fr(date(d.depart))}. ` +
          `We are checking and will get back to you within 24 hours to confirm.\n\nSee you soon at Les Sorbiers,\n${NOM_GITE}`
        : `Bonjour ${d.nom},\n\nMerci pour votre demande pour ${nomL}, du ${fr(date(d.arrivee))} ` +
          `au ${fr(date(d.depart))}. Nous vérifions et revenons vers vous sous 24 h pour confirmer.\n\n` +
          `À bientôt aux Sorbiers,\n${NOM_GITE}`
    });
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, erreur: String(err) })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

/** Quand le propriétaire passe une ligne en Confirmée ou Refusée, le client reçoit un e-mail (une seule fois). */
function quandStatutChange(e) {
  const r = e.range;
  if (r.getSheet().getName() !== FEUILLE || r.getColumn() !== C['Statut'] || r.getRow() < 2) return;
  const sh = r.getSheet();
  const row = sh.getRange(r.getRow(), 1, 1, COLONNES.length).getValues()[0];
  const statut = row[C['Statut'] - 1];
  const dejaEnvoye = String(row[C['E-mail envoyé'] - 1]);
  const email = row[C['E-mail'] - 1];
  if (!email || dejaEnvoye.indexOf(statut) !== -1) return;
  const en = row[C['Langue'] - 1] === 'EN';
  const logt = en ? (LOGEMENTS_EN[row[C['Logement'] - 1]] || row[C['Logement'] - 1]) : row[C['Logement'] - 1];
  const quoi = en ? `${logt}, from ${fr(row[C['Arrivée'] - 1])} to ${fr(row[C['Départ'] - 1])}`
                  : `${logt}, du ${fr(row[C['Arrivée'] - 1])} au ${fr(row[C['Départ'] - 1])}`;
  const nom = row[C['Nom'] - 1];
  const total = row[C['Total estimé (€)'] - 1];
  if (statut === 'Confirmée') {
    MailApp.sendEmail({ to: email, replyTo: PROPRIETAIRE_EMAIL,
      subject: en ? `${NOM_GITE} — your stay is confirmed` : `${NOM_GITE} — votre séjour est confirmé`,
      body: en
        ? `Hello ${nom},\n\nGood news: your stay (${quoi}) is confirmed.\nEstimated total: €${total}, payable on site. ` +
          `Check-in from 4 pm, check-out by 11 am.\nWe will send you directions a few days before.\n\nSee you soon,\n${NOM_GITE}`
        : `Bonjour ${nom},\n\nBonne nouvelle : votre séjour (${quoi}) est confirmé.\n` +
          `Total estimé : ${total} €, à régler sur place. Arrivée à partir de 16 h, départ avant 11 h.\n` +
          `Nous vous enverrons l'itinéraire d'accès quelques jours avant.\n\nÀ bientôt,\n${NOM_GITE}` });
  } else if (statut === 'Refusée') {
    MailApp.sendEmail({ to: email, replyTo: PROPRIETAIRE_EMAIL,
      subject: en ? `${NOM_GITE} — your request` : `${NOM_GITE} — votre demande`,
      body: en
        ? `Hello ${nom},\n\nThank you for your request (${quoi}). Unfortunately these dates are no longer available. ` +
          `Feel free to choose others on our website.\n\nKind regards,\n${NOM_GITE}`
        : `Bonjour ${nom},\n\nMerci pour votre demande (${quoi}). Malheureusement, ces dates ne sont plus ` +
          `disponibles. N'hésitez pas à en choisir d'autres sur notre site.\n\nBien à vous,\n${NOM_GITE}` });
  } else return;
  sh.getRange(r.getRow(), C['E-mail envoyé']).setValue((dejaEnvoye ? dejaEnvoye + ', ' : '') + statut + ' ' + fr(new Date()));
}

// ---------- outils dates ----------
function date(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); }
function iso(v) { if (!(v instanceof Date)) return ''; return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
function fr(v) { return v instanceof Date ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd/MM/yyyy') : String(v); }
