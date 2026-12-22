import { db } from "./firebase-config.js";
import { collection, addDoc, serverTimestamp, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
const $ = id => document.getElementById(id);

// ---------- Inscription ----------
const form = $('form');
const msg = $('msg');
const classe = $('classe');
const statutWrap = $('statutWrap');
const statut = statutWrap.querySelector('input');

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

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  msg.className = 'msg';
  if (!form.checkValidity()) {
    msg.textContent = 'Merci de remplir tous les champs.';
    msg.classList.add('err');
    form.reportValidity();
    return;
  }
  const f = Object.fromEntries(new FormData(form));
  const data = {
    nom: f.nom.trim().slice(0, 100),
    prenom: f.prenom.trim().slice(0, 100),
    classe: f.classe,
    statut: f.classe === 'Non élève' ? (f.statut || '').trim().slice(0, 100) : '',
    age: parseInt(f.age, 10),
    ordinateur: f.ordinateur,
    arduino: f.arduino,
    motivation: f.motivation.trim().slice(0, 2000),
    date: serverTimestamp(),
    paiement: 'en_attente', // plus utilisé, mais exigé par les règles Firestore
    code: nouveauCode()
  };
  const btn = $('submit');
  btn.disabled = true;
  msg.textContent = 'Envoi en cours…';
  try {
    await addDoc(collection(db, 'inscriptions'), data);
    form.reset();
    statutWrap.hidden = true; statut.required = false;
    form.hidden = true;
    const box = $('codeBox');
    box.hidden = false;
    box.innerHTML = '';
    const t1 = document.createElement('p');
    t1.textContent = `Merci ${data.prenom}, ton inscription est enregistrée ! Note bien ton code d'inscription :`;
    const c = document.createElement('div'); c.className = 'code'; c.textContent = joli(data.code);
    const t2 = document.createElement('p');
    t2.textContent = "Pour la suite ou pour toute question, écris-moi sur WhatsApp en indiquant ce code.";
    const wa = document.createElement('a');
    wa.className = 'btn'; wa.target = '_blank'; wa.rel = 'noopener';
    wa.href = 'https://wa.me/2290159168283?text=' + encodeURIComponent(`Bonjour, je viens de m'inscrire à la formation Vacances 2027. Mon code : ${joli(data.code)}`);
    wa.textContent = 'Écrire sur WhatsApp';
    box.append(t1, c, t2, wa);
  } catch (err) {
    console.error(err);
    msg.textContent = "L'envoi a échoué. Vérifie ta connexion et réessaie.";
    msg.classList.add('err');
  } finally {
    btn.disabled = false;
  }
});

// ---------- Lieu de la formation (modifiable dans l'espace admin) ----------
getDoc(doc(db, 'parametres', 'site')).then(snap => {
  const lieu = snap.exists() && snap.data().lieu;
  if (lieu) document.querySelectorAll('.lieu-txt').forEach(el => { el.textContent = lieu; });
}).catch(err => console.error(err));
