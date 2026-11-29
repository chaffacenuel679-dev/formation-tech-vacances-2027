// Script à coller dans Google Sheets : Extensions > Apps Script (voir LISEZMOI.md)
// Le mot de passe admin se règle dans : Paramètres du projet > Propriétés du script
//   clé : ADMIN_PASSWORD   valeur : ton mot de passe

const HEADERS = ['Date', 'Nom', 'Prénom', 'Classe', 'Situation', 'Âge', 'Ordinateur', 'Kit Arduino', 'Motivation'];

function sheet_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sh.getLastRow() === 0) sh.appendRow(HEADERS);
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function clean_(v, max) {
  // retire les caractères qui déclencheraient une formule dans Excel/Sheets
  return String(v || '').slice(0, max || 200).replace(/^[=+\-@]/, "'$&").trim();
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action !== 'list' && (!d.nom || !d.prenom || !d.classe || !d.age || !d.motivation)) return json_({ ok: false, error: 'Champs manquants' });
    if (d.action === 'list') return list_(d.key);
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
    sheet_().appendRow([
      new Date(), clean_(d.nom), clean_(d.prenom), clean_(d.classe), clean_(d.statut),
      Number(d.age) || '', d.ordinateur === 'OUI' ? 'OUI' : 'NON', d.arduino === 'OUI' ? 'OUI' : 'NON',
      clean_(d.motivation, 2000)
    ]);
    } finally { lock.releaseLock(); }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet() {
  return json_({ ok: true, info: 'API des inscriptions – Formation technologique Vacances 2027' });
}

// Liste des inscrits (appelée par admin.html en POST, le mot de passe n'apparaît pas dans l'URL)
function list_(key) {
  const pass = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  if (!pass || key !== pass) return json_({ ok: false, error: 'Mot de passe incorrect' });
  const rows = sheet_().getDataRange().getValues();
  const head = rows.shift();
  const list = rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] instanceof Date ? Utilities.formatDate(r[i], 'Africa/Porto-Novo', 'dd/MM/yyyy HH:mm') : r[i]])));
  return json_({ ok: true, data: list });
}
