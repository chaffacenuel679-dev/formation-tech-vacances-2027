import { db, functions } from "./firebase-config.js";
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js";

const creerPaiement = httpsCallable(functions, 'creerPaiement');

const form = document.getElementById('form');
const msg = document.getElementById('msg');
const classe = document.getElementById('classe');
const statutWrap = document.getElementById('statutWrap');
const statut = statutWrap.querySelector('input');
const payWrap = document.getElementById('payWrap');
const payBtn = document.getElementById('pay');
let inscriptionId = null;

// Retour depuis la page de paiement FedaPay : on informe, la confirmation réelle vient du serveur.
const retour = new URLSearchParams(location.search);
if (retour.get('paiement') === 'retour') {
  const ok = retour.get('status') === 'approved';
  msg.textContent = ok
    ? 'Merci ! Ton paiement est en cours de vérification. Ton inscription sera confirmée dès sa réception.'
    : "Le paiement n'a pas abouti. Tu peux réessayer ou nous contacter.";
  msg.className = 'msg ' + (ok ? 'ok' : 'err');
  document.getElementById('inscription').scrollIntoView();
  history.replaceState(null, '', location.pathname + '#inscription');
}

payBtn.addEventListener('click', async () => {
  if (!inscriptionId) return;
  payBtn.disabled = true;
  msg.className = 'msg';
  msg.textContent = 'Ouverture de la page de paiement…';
  try {
    const { data } = await creerPaiement({ inscriptionId });
    location.href = data.url;
  } catch (err) {
    console.error(err);
    msg.textContent = err.message || "Le paiement n'a pas pu démarrer. Réessaie.";
    msg.classList.add('err');
    payBtn.disabled = false;
  }
});

classe.addEventListener('change', () => {
  const nonEleve = classe.value === 'Non élève';
  statutWrap.hidden = !nonEleve;
  statut.required = nonEleve;
});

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
    paiement: 'en_attente'
  };
  const btn = document.getElementById('submit');
  btn.disabled = true;
  msg.textContent = 'Envoi en cours…';
  try {
    const ref = await addDoc(collection(db, 'inscriptions'), data);
    inscriptionId = ref.id;
    form.reset();
    statutWrap.hidden = true; statut.required = false;
    form.hidden = true;
    payWrap.hidden = false;
    msg.textContent = `Merci ${data.prenom}, ton inscription est enregistrée ! Il reste à payer les frais de 5 000 FCFA.`;
    msg.classList.add('ok');
  } catch (err) {
    console.error(err);
    msg.textContent = "L'envoi a échoué. Vérifie ta connexion et réessaie.";
    msg.classList.add('err');
  } finally {
    btn.disabled = false;
  }
});
