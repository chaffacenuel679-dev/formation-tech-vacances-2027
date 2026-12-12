import { db } from "./firebase-config.js";
import { collection, addDoc, serverTimestamp, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { appel, PAIEMENT_ACTIF } from "./api-client.js?v=9";
import { telechargerRecu } from "./recu.js?v=6";

const creerPaiement = appel('creerPaiement');
const etatInscription = appel('etatInscription');
const $ = id => document.getElementById(id);

// Paiement pas encore branché : on cache tout ce qui concerne le paiement.
if (!PAIEMENT_ACTIF) {
  document.body.classList.add('sans-paiement');
  document.getElementById('submit').textContent = 'Envoyer mon inscription';
}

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
    paiement: 'en_attente',
    code: nouveauCode()
  };
  const veutPayer = e.submitter && e.submitter.id === 'submitPay';
  const btn = $('submit'), btnPay = $('submitPay');
  btn.disabled = btnPay.disabled = true;
  msg.textContent = 'Envoi en cours…';
  try {
    const ref = await addDoc(collection(db, 'inscriptions'), data);
    memoriser({ id: ref.id, code: data.code, prenom: data.prenom, nom: data.nom });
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
    t2.textContent = PAIEMENT_ACTIF
      ? "Avec ce code et ton nom, tu peux payer tes frais et télécharger ton reçu à tout moment, depuis n'importe quel téléphone."
      : "Garde bien ce code : il te servira pour payer tes frais (5 000 FCFA) dès que le paiement en ligne sera ouvert.";
    box.append(t1, c, t2);
    if (PAIEMENT_ACTIF) {
      const go = document.createElement('a'); go.href = '#payer'; go.className = 'btn'; go.textContent = 'Payer 5 000 FCFA maintenant';
      box.append(go);
    }
    if (PAIEMENT_ACTIF) afficherMoi();
    if (veutPayer && PAIEMENT_ACTIF) {
      // Inscription enregistrée : on part directement vers la page de paiement FedaPay.
      const p = document.createElement('p'); p.className = 'msg'; p.textContent = 'Ouverture de la page de paiement…';
      box.append(p);
      try {
        const { data: d } = await creerPaiement({ inscriptionId: ref.id });
        location.href = d.url;
      } catch (err) {
        console.error(err);
        p.className = 'msg err';
        p.textContent = (err.message || "Le paiement n'a pas pu démarrer.") + " Ton inscription est bien enregistrée : réessaie avec le bouton ci-dessus.";
      }
    }
  } catch (err) {
    console.error(err);
    msg.textContent = "L'envoi a échoué. Vérifie ta connexion et réessaie.";
    msg.classList.add('err');
  } finally {
    btn.disabled = btnPay.disabled = false;
  }
});

// ---------- Paiement et reçu (toujours disponibles) ----------
const payMsg = $('payMsg');
const KEY = 'formation2027_inscription';
const lire = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
function memoriser(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} }

function info(texte, type) { payMsg.textContent = texte; payMsg.className = 'msg' + (type ? ' ' + type : ''); }

// Inscription faite sur cet appareil : boutons directs, sans retaper le code.
async function afficherMoi() {
  const moi = lire();
  $('moi').hidden = !moi;
  $('payForm').hidden = !!moi;
  if (!moi) return;
  $('moiTxt').textContent = `Inscription de ${moi.prenom} ${moi.nom} · code ${joli(moi.code)}`;
  try {
    const { data } = await etatInscription({ inscriptionId: moi.id });
    const paye = data.statut === 'paye';
    $('payMoi').hidden = paye;
    $('recuMoi').hidden = !paye;
    if (paye) { moi.recu = data.recu; memoriser(moi); info('Paiement confirmé. Ton reçu est disponible.', 'ok'); }
  } catch (err) {
    if (err.code === 'functions/not-found') { localStorage.removeItem(KEY); afficherMoi(); }
  }
}

async function payer(params, btn) {
  btn.disabled = true;
  info('Ouverture de la page de paiement…');
  try {
    const { data } = await creerPaiement(params);
    location.href = data.url;
  } catch (err) {
    console.error(err);
    info(err.message || "Le paiement n'a pas pu démarrer. Réessaie.", 'err');
    btn.disabled = false;
  }
}

async function recu(params, btn) {
  btn.disabled = true;
  info('Recherche du reçu…');
  try {
    const { data } = await etatInscription(params);
    if (data.statut !== 'paye') { info("Le paiement de cette inscription n'est pas encore confirmé. Tu peux payer avec le bouton « Payer ».", 'err'); return; }
    telechargerRecu(data.recu);
    info('Reçu téléchargé.', 'ok');
  } catch (err) {
    info(err.message || 'Reçu introuvable.', 'err');
  } finally {
    btn.disabled = false;
  }
}

const paramsCode = () => {
  const f = new FormData($('payForm'));
  return { code: String(f.get('code') || ''), nom: String(f.get('nom') || '') };
};
const formOk = () => { const ok = $('payForm').checkValidity(); if (!ok) { info("Indique ton code d'inscription et ton nom.", 'err'); $('payForm').reportValidity(); } return ok; };

$('payMoi').onclick = () => payer({ inscriptionId: lire().id }, $('payMoi'));
$('recuMoi').onclick = () => recu({ inscriptionId: lire().id }, $('recuMoi'));
$('autre').onclick = () => { localStorage.removeItem(KEY); info(''); afficherMoi(); };
$('payForm').addEventListener('submit', e => { e.preventDefault(); if (formOk()) payer(paramsCode(), $('payCode')); });
$('recuCode').onclick = () => { if (formOk()) recu(paramsCode(), $('recuCode')); };

// ---------- Retour depuis la page FedaPay ----------
// On attend la confirmation du serveur (webhook) avant d'afficher le reçu.
async function verifierRetour() {
  const q = new URLSearchParams(location.search);
  if (q.get('paiement') !== 'retour') return false;
  const ins = q.get('ins');
  history.replaceState(null, '', location.pathname + '#payer');
  $('payer').scrollIntoView();
  if (!ins || q.get('status') === 'canceled' || q.get('status') === 'declined') {
    info("Le paiement n'a pas abouti. Tu peux réessayer avec le bouton « Payer ».", 'err');
    return false;
  }
  info('Vérification de ton paiement…');
  for (let i = 0; i < 12; i++) {
    try {
      const { data } = await etatInscription({ inscriptionId: ins });
      if (data.statut === 'paye') {
        const moi = lire();
        if (moi && moi.id === ins) { moi.recu = data.recu; memoriser(moi); }
        await afficherMoi();
        info(`Merci ${data.prenom} ! Ton paiement est confirmé. Ton reçu ${data.recu.numero} est prêt.`, 'ok');
        if (!lire()) telechargerRecu(data.recu);
        return true;
      }
    } catch (err) { console.error(err); }
    await new Promise(r => setTimeout(r, 5000));
  }
  info("Ton paiement n'est pas encore confirmé. Reviens dans quelques minutes : ton reçu sera disponible ici.", 'err');
  return false;
}

// ---------- Vérifier un reçu (contre les faux reçus) ----------
const verifierRecu = appel('verifierRecu');
$('verifForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, msg = $('verifMsg'), btn = $('verifBtn');
  const dire = (t, type) => { msg.textContent = t; msg.className = 'msg' + (type ? ' ' + type : ''); };
  if (!f.checkValidity()) { f.reportValidity(); return; }
  btn.disabled = true; dire('Vérification…');
  try {
    const { data } = await verifierRecu({ numero: f.numero.value, code: f.code.value });
    if (data.valide) {
      const d = new Date(data.date);
      dire(`Reçu authentique : ${data.numero}, ${data.prenom} ${data.nom} (${data.classe}), ${data.montant} FCFA payés le ${d.toLocaleDateString('fr-FR')}.`, 'ok');
    } else {
      dire("Reçu introuvable : il est faux, modifié, ou le numéro et le code ne vont pas ensemble.", 'err');
    }
  } catch (err) {
    console.error(err);
    dire(err.code === 'functions/invalid-argument' ? err.message : 'Vérification impossible pour le moment. Réessaie.', 'err');
  } finally { btn.disabled = false; }
});

// ---------- Lieu de la formation (modifiable dans l'espace admin) ----------
getDoc(doc(db, 'parametres', 'site')).then(snap => {
  const lieu = snap.exists() && snap.data().lieu;
  if (lieu) document.querySelectorAll('.lieu-txt').forEach(el => { el.textContent = lieu; });
}).catch(err => console.error(err));

if (PAIEMENT_ACTIF) afficherMoi().then(verifierRetour);
