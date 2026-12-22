// Numéros de téléphone : une seule règle, utilisée par le formulaire et par l'espace admin.
// Renvoie le numéro au format international (ex. +2290159168283), ou '' s'il est incorrect.
// Au Bénin : 10 chiffres commençant par 01. Les anciens numéros à 8 chiffres reçoivent le 01.
// Un numéro d'un autre pays doit commencer par + ou 00.
export function international(saisie) {
  const s = String(saisie || '').trim();
  if (/[^\d\s+().\/-]/.test(s)) return '';
  let n = s.replace(/\D/g, '');
  const indicatif = s.startsWith('+') || n.startsWith('00');
  if (n.startsWith('00')) n = n.slice(2);
  if (n.startsWith('229') && (indicatif || n.length === 11 || n.length === 13)) n = n.slice(3);
  else if (indicatif) return n.length >= 8 && n.length <= 15 ? '+' + n : '';
  if (/^[2-9]\d{7}$/.test(n)) n = '01' + n;
  return /^01\d{8}$/.test(n) ? '+229' + n : '';
}
/** +2290159168283 → +229 01 59 16 82 83 */
export const lisible = tel => tel.replace(/^\+229(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, '+229 $1 $2 $3 $4 $5');
