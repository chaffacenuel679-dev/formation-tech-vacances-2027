import { db } from "./firebase-config.js";
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const form = document.getElementById('form');
const msg = document.getElementById('msg');
const classe = document.getElementById('classe');
const statutWrap = document.getElementById('statutWrap');
const statut = statutWrap.querySelector('input');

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
    date: serverTimestamp()
  };
  const btn = document.getElementById('submit');
  btn.disabled = true;
  msg.textContent = 'Envoi en cours…';
  try {
    await addDoc(collection(db, 'inscriptions'), data);
    form.reset();
    statutWrap.hidden = true; statut.required = false;
    msg.textContent = `Merci ${data.prenom}, ton inscription est enregistrée ! Frais : 5 000 FCFA.`;
    msg.classList.add('ok');
  } catch (err) {
    console.error(err);
    msg.textContent = "L'envoi a échoué. Vérifie ta connexion et réessaie.";
    msg.classList.add('err');
  } finally {
    btn.disabled = false;
  }
});
