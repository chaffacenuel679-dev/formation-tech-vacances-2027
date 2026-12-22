import { db } from "./firebase-config.js";
import { collection, doc, setDoc, getDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { international } from "./telephone.js?v=11";

const WHATSAPP = '2290159168283';
const $ = id => document.getElementById(id);

// ---------- Inscription ----------
const form = $('form');
const msg = $('msg');
const classe = $('classe');
const statutWrap = $('statutWrap');
const statut = statutWrap.querySelector('input');
const box = $('codeBox');

classe.addEventListener('change', () => {
  const nonEleve = classe.value === 'Non élève';
  statutWrap.hidden = !nonEleve;
  statut.required = nonEleve;
});

// Code d'inscription court (ex. FT7KQ2MX), sans lettres ambiguës (I, L, O, 0, 1).
function nouveauCode() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const r = crypto.getRandomValues(new Uint32Array(6));
  return 'FT' + Array.from(r, n => A[n % A.length]).join('');
}
const joli = code => code.replace(/^FT/, 'FT-');

function dire(texte, type) { msg.textContent = texte; msg.className = 'msg' + (type ? ' ' + type : ''); }

// Dernière inscription faite sur cet appareil : le code reste visible même si la page est rechargée.
const CLE = 'formation2027_inscription';
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; } };
const memoriser = o => { try { o ? localStorage.setItem(CLE, JSON.stringify(o)) : localStorage.removeItem(CLE); } catch {} };

function el(tag, texte, classeCss) {
  const e = document.createElement(tag);
  e.textContent = texte;
  if (classeCss) e.className = classeCss;
  return e;
}

function afficherCode({ prenom, code }) {
  const wa = el('a', 'Écrire sur WhatsApp', 'btn');
  wa.target = '_blank'; wa.rel = 'noopener';
  wa.href = `https://wa.me/${WHATSAPP}?text=` + encodeURIComponent(`Bonjour, je viens de m'inscrire à la formation Vacances 2027. Mon code : ${joli(code)}`);
  const autre = el('button', 'Inscrire une autre personne', 'btn btn-blanc');
  autre.type = 'button';
  autre.onclick = () => { memoriser(null); box.hidden = true; form.hidden = false; dire(''); form.nom.focus(); };
  const btns = el('div', '', 'btns');
  btns.append(wa, autre);
  box.replaceChildren(
    el('p', `Merci ${prenom}, ton inscription est enregistrée. Voici ton code :`),
    el('div', joli(code), 'code'),
    el('p', 'Note-le bien, et indique-le quand tu m\'écris sur WhatsApp.'),
    btns);
  form.hidden = true;
  box.hidden = false;
}

// Vérifie les champs un par un et dit précisément lequel corriger.
function champInvalide() {
  for (const c of form.querySelectorAll('input:not([type=radio], [type=checkbox]), textarea')) c.value = c.value.trim();
  form.telephone.setCustomValidity(international(form.telephone.value) ? '' : 'Numéro incorrect');
  for (const c of form.elements) if (c.willValidate) c.removeAttribute('aria-invalid');
  return [...form.elements].find(c => c.willValidate && !c.checkValidity());
}
const AIDE = {
  nom: 'Indique ton nom.', prenom: 'Indique ton prénom.', classe: 'Choisis ta classe.', statut: 'Indique ta situation.',
  age: 'Indique ton âge en chiffres (entre 6 et 99).', telephone: 'Ce numéro est incorrect. Au Bénin : 10 chiffres qui commencent par 01.', contact: 'Dis à qui est ce numéro.', accord: 'Coche la case pour que je puisse te contacter.',
  ordinateur: 'Dis si tu as déjà un ordinateur.', arduino: 'Dis si tu as un kit Arduino.', motivation: 'Explique pourquoi tu veux suivre la formation.'
};

async function enregistrer(ref, data) {
  try {
    await setDoc(ref, data);
  } catch (err) {
    // Tant que les nouvelles règles Firestore (champs « telephone » et « contact ») ne sont pas publiées, le numéro
    // est ajouté à la fin de la motivation pour ne pas être perdu. L'espace admin sait le relire.
    if (err.code !== 'permission-denied') throw err;
    const { telephone, contact, ...reste } = data;
    await setDoc(ref, { ...reste, motivation: `${data.motivation}\n\nTéléphone : ${telephone} (${contact})` });
  }
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const mauvais = champInvalide();
  if (mauvais) {
    mauvais.setAttribute('aria-invalid', 'true');
    mauvais.focus();
    dire(AIDE[mauvais.name] || 'Vérifie ce champ.', 'err');
    return;
  }
  if (!navigator.onLine) { dire('Pas de connexion Internet. Reconnecte-toi puis réessaie : tes réponses sont gardées.', 'err'); return; }

  const f = Object.fromEntries(new FormData(form));
  const data = {
    nom: f.nom, prenom: f.prenom, classe: f.classe,
    statut: f.classe === 'Non élève' ? f.statut : '',
    age: Number(f.age),
    telephone: international(f.telephone),
    contact: f.contact, // « moi » ou « parent »
    ordinateur: f.ordinateur, arduino: f.arduino,
    motivation: f.motivation,
    date: serverTimestamp(),
    paiement: 'en_attente', // plus utilisé, mais exigé par les règles Firestore
    code: nouveauCode()
  };
  const btn = $('submit');
  btn.disabled = true;
  dire('Envoi en cours…');
  // Si la connexion coupe, Firestore attend et renvoie tout seul : on prévient au lieu de laisser croire à un blocage.
  const lent = setTimeout(() => dire('Connexion lente. Garde cette page ouverte : l\'envoi se terminera tout seul.'), 10000);
  try {
    await enregistrer(doc(collection(db, 'inscriptions')), data);
    const moi = { prenom: data.prenom, code: data.code };
    memoriser(moi);
    form.reset();
    statutWrap.hidden = true; statut.required = false;
    dire('');
    afficherCode(moi);
    box.focus({ preventScroll: true });
    box.scrollIntoView({ block: 'center' });
  } catch (err) {
    console.error(err);
    dire(err.code === 'permission-denied'
      ? 'Le serveur a refusé l\'inscription. Écris-moi sur WhatsApp, je t\'inscrirai moi-même.'
      : 'L\'envoi a échoué. Vérifie ta connexion et réessaie.', 'err');
  } finally {
    clearTimeout(lent);
    btn.disabled = false;
  }
});

const deja = lire();
if (deja && deja.code && deja.prenom) afficherCode(deja);

// Après la fin de la formation (15 août 2027, heure du Bénin), les inscriptions se ferment seules.
if (Date.now() > Date.parse('2027-08-15T23:59:59+01:00')) {
  form.hidden = box.hidden = true;
  form.before(el('p', 'La formation Vacances 2027 est terminée, les inscriptions sont fermées. Contacte-moi pour connaître la prochaine session.', 'msg'));
}

// ---------- Lieu de la formation (modifiable dans l'espace admin) ----------
getDoc(doc(db, 'parametres', 'site')).then(snap => {
  const lieu = snap.exists() && snap.data().lieu;
  if (lieu) document.querySelectorAll('.lieu-txt').forEach(e => { e.textContent = lieu; });
}).catch(err => console.error(err));
