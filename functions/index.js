// Paiement FedaPay des frais de formation (5 000 FCFA) et reçus.
// - creerPaiement : crée la transaction chez FedaPay (montant fixé ici, côté serveur) et renvoie le lien de paiement.
//   Utilisable à tout moment tant que l'inscription n'est pas payée (juste après l'inscription ou plus tard avec le code).
// - etatInscription : dit si une inscription est payée et, si oui, renvoie les informations du reçu.
// - webhookFedapay : FedaPay l'appelle quand un paiement change d'état ; la fonction vérifie la signature,
//   relit la transaction chez FedaPay, marque l'inscription « paye » et lui attribue un numéro de reçu.

const { onCall, onRequest, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret, defineString } = require("firebase-functions/params");
const logger = require("firebase-functions/logger");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { FedaPay, Transaction, Webhook } = require("fedapay");

initializeApp();
const db = getFirestore();

const MONTANT = 5000; // FCFA
const FEDAPAY_SECRET_KEY = defineSecret("FEDAPAY_SECRET_KEY");         // sk_sandbox_... puis sk_live_...
const FEDAPAY_WEBHOOK_SECRET = defineSecret("FEDAPAY_WEBHOOK_SECRET"); // wh_sandbox_... puis wh_live_...
const FEDAPAY_ENV = defineString("FEDAPAY_ENV", { default: "sandbox" }); // "sandbox" ou "live"
const SITE_URL = defineString("SITE_URL", {
  default: "https://chaffacenuel679-dev.github.io/formation-tech-vacances-2027/",
});

function configurerFedapay() {
  FedaPay.setApiKey(FEDAPAY_SECRET_KEY.value());
  FedaPay.setEnvironment(FEDAPAY_ENV.value());
}

// « Hounkpè » -> « hounkpe » : pour comparer les noms sans souci de majuscules ni d'accents.
const normaliser = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "")
  .toLowerCase().replace(/[^a-z0-9]/g, "");

// Retrouve l'inscription soit par son identifiant (même appareil), soit par code d'inscription + nom.
async function trouverInscription(data) {
  data = data || {};
  if (typeof data.inscriptionId === "string") {
    if (!/^[A-Za-z0-9]{10,40}$/.test(data.inscriptionId)) throw new HttpsError("invalid-argument", "Inscription introuvable.");
    const snap = await db.collection("inscriptions").doc(data.inscriptionId).get();
    if (!snap.exists) throw new HttpsError("not-found", "Inscription introuvable.");
    return snap;
  }
  const code = String(data.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const nom = normaliser(data.nom);
  if (!/^FT[A-Z0-9]{6}$/.test(code) || !nom) {
    throw new HttpsError("invalid-argument", "Indique ton code d'inscription (FT-XXXXXX) et ton nom.");
  }
  const res = await db.collection("inscriptions").where("code", "==", code).limit(10).get();
  const docs = res.docs.filter((d) => normaliser(d.data().nom) === nom);
  if (docs.length === 0) throw new HttpsError("not-found", "Aucune inscription ne correspond à ce code et ce nom.");
  if (docs.length > 1) throw new HttpsError("failed-precondition", "Plusieurs inscriptions correspondent. Contacte l'organisateur.");
  return docs[0];
}

function recuDe(snap) {
  const d = snap.data();
  return {
    numero: d.recu_numero,
    nom: d.nom,
    prenom: d.prenom,
    classe: d.statut ? `${d.classe} (${d.statut})` : d.classe,
    code: d.code || "",
    montant: d.paiement_montant,
    date: d.paiement_date ? d.paiement_date.toDate().toISOString() : null,
    reference: d.paiement_reference || "",
    mode: d.paiement_mode || "",
  };
}

exports.etatInscription = onCall(async (request) => {
  const snap = await trouverInscription(request.data);
  const d = snap.data();
  if (d.paiement === "paye") return { statut: "paye", inscriptionId: snap.id, prenom: d.prenom, recu: recuDe(snap) };
  return { statut: "en_attente", inscriptionId: snap.id, prenom: d.prenom, code: d.code || "" };
});

exports.creerPaiement = onCall({ secrets: [FEDAPAY_SECRET_KEY] }, async (request) => {
  const snap = await trouverInscription(request.data);
  const insc = snap.data();
  if (insc.paiement === "paye") throw new HttpsError("already-exists", "Cette inscription est déjà payée. Tu peux télécharger ton reçu.");

  configurerFedapay();
  try {
    const transaction = await Transaction.create({
      description: `Formation Tech Vacances 2027 - ${insc.prenom} ${insc.nom}`.slice(0, 250),
      amount: MONTANT,
      currency: { iso: "XOF" },
      // « ins » permet au site de savoir quelle inscription vérifier au retour.
      callback_url: `${SITE_URL.value()}?paiement=retour&ins=${snap.id}`,
      custom_metadata: { inscription_id: snap.id },
    });
    const token = await transaction.generateToken();
    await snap.ref.update({ paiement_transaction_id: transaction.id });
    return { url: token.url };
  } catch (err) {
    logger.error("Création de la transaction FedaPay impossible", err);
    throw new HttpsError("internal", "Le paiement n'a pas pu démarrer. Réessaie dans un instant.");
  }
});

exports.webhookFedapay = onRequest({ secrets: [FEDAPAY_SECRET_KEY, FEDAPAY_WEBHOOK_SECRET] }, async (req, res) => {
  if (req.method !== "POST") { res.status(405).send("Méthode non autorisée"); return; }

  let event;
  try {
    // rawBody = le corps exact envoyé par FedaPay, nécessaire pour vérifier la signature.
    event = Webhook.constructEvent(req.rawBody.toString("utf8"), req.get("x-fedapay-signature"), FEDAPAY_WEBHOOK_SECRET.value());
  } catch (err) {
    logger.warn("Signature FedaPay invalide", err.message);
    res.status(400).send("Signature invalide");
    return;
  }

  if (event.name !== "transaction.approved") { res.json({ recu: true }); return; }

  try {
    const transactionId = (event.entity && event.entity.id) || event.object_id;
    if (!transactionId) throw new Error("Événement sans transaction");

    // On ne fait pas confiance au contenu du webhook seul : on relit la transaction chez FedaPay.
    configurerFedapay();
    const t = await Transaction.retrieve(transactionId);
    const inscriptionId = t.custom_metadata && t.custom_metadata.inscription_id;
    if (!t.wasPaid() || t.amount !== MONTANT || typeof inscriptionId !== "string") {
      logger.warn("Transaction ignorée", { transactionId, status: t.status, amount: t.amount, inscriptionId });
      res.json({ recu: true });
      return;
    }

    const ref = db.collection("inscriptions").doc(inscriptionId);
    const compteur = db.collection("compteurs").doc("recus");
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new Error("Inscription introuvable : " + inscriptionId);
      if (snap.data().paiement === "paye") {
        // Déjà payée. Si c'est une autre transaction, la personne a payé deux fois : à rembourser à la main.
        if (snap.data().paiement_transaction_id !== t.id) logger.error("Double paiement à vérifier", { inscriptionId, transactionId: t.id });
        return;
      }
      const c = await tx.get(compteur);
      const n = (c.exists ? c.data().dernier : 0) + 1;
      tx.set(compteur, { dernier: n });
      tx.update(ref, {
        paiement: "paye",
        paiement_montant: t.amount,
        paiement_transaction_id: t.id,
        paiement_reference: t.reference || "",
        paiement_mode: t.mode || "",
        paiement_date: FieldValue.serverTimestamp(),
        recu_numero: `REC-2027-${String(n).padStart(4, "0")}`,
      });
    });
    res.json({ recu: true });
  } catch (err) {
    logger.error("Traitement du webhook impossible", err);
    res.status(500).send("Erreur"); // FedaPay réessaiera plus tard
  }
});
