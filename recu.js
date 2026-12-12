// Génère le reçu PDF d'une inscription payée (utilisé par le site et par l'espace admin).
// Nécessite jsPDF (window.jspdf), chargé dans la page.

const MODES = [[/mtn/i, 'MTN Mobile Money'], [/moov/i, 'Moov Money'], [/celtiis/i, 'Celtiis Cash'],
  [/card|visa|master/i, 'Carte bancaire']];
export const libelleMode = m => (MODES.find(([re]) => re.test(m || '')) || [null, m || 'FedaPay'])[1];

// jsPDF (polices standard) : on remplace les caractères hors Latin-1
const P = s => String(s ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
  .replace(/[–—]/g, '-').replace(/…/g, '...').replace(/œ/g, 'oe').replace(/Œ/g, 'OE')
  .replace(/ /g, ' ').replace(/[^\x00-\xFF]/g, '');

const fcfa = n => Number(n || 0).toLocaleString('fr-FR').replace(/\s/g, ' ') + ' FCFA';

export function telechargerRecu(r) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a5' });
  const W = 148, M = 14;
  const date = r.date ? new Date(r.date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }) : '';

  doc.setFillColor(11, 22, 51); doc.rect(0, 0, W, 30, 'F');
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(15);
  doc.text('REÇU DE PAIEMENT', M, 13);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
  doc.text(P('Formation technologique – Vacances 2027'), M, 20);
  doc.text(P('Du 15 juillet au 15 août 2027'), M, 25);
  doc.setTextColor(255, 138, 31); doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
  doc.text(P(r.numero || ''), W - M, 13, { align: 'right' });

  let y = 42;
  const ligne = (k, v) => {
    doc.setTextColor(110); doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.text(P(k), M, y);
    doc.setTextColor(0); doc.setFont('helvetica', 'bold'); doc.text(P(v), M + 42, y);
    y += 8;
  };
  ligne('Reçu de', `${r.prenom} ${r.nom}`);
  ligne('Classe', r.classe || '');
  if (r.code) ligne("Code d'inscription", r.code.replace(/^FT/, 'FT-'));
  ligne('Objet', 'Frais de formation');
  ligne('Date du paiement', date);
  ligne('Moyen de paiement', libelleMode(r.mode));
  if (r.reference) ligne('Référence FedaPay', r.reference);

  y += 2;
  doc.setFillColor(255, 138, 31); doc.roundedRect(M, y, W - 2 * M, 16, 3, 3, 'F');
  doc.setTextColor(26, 13, 0); doc.setFontSize(10); doc.setFont('helvetica', 'normal');
  doc.text('Montant payé', M + 5, y + 10);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(14);
  doc.text(P(fcfa(r.montant)), W - M - 5, y + 10.5, { align: 'right' });
  y += 28;

  doc.setTextColor(0, 140, 90); doc.setFontSize(10); doc.setFont('helvetica', 'bold');
  doc.text(P('Paiement confirmé par FedaPay'), M, y);
  y += 16;
  doc.setTextColor(0); doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
  doc.text(P("L'organisateur : Cénuel CHAFFA"), W - M, y, { align: 'right' });
  doc.setTextColor(140); doc.setFontSize(8);
  doc.text(P('Conserve ce reçu : il prouve le paiement de tes frais de formation.'), M, 194);
  doc.text(P('Authenticité : vérifiable sur le site, rubrique « Vérifier un reçu » (numéro + code).'), M, 198);

  doc.save(`recu_${(r.numero || 'paiement').toLowerCase()}.pdf`);
}
