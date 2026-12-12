// Paiement FedaPay des frais de formation (5 000 FCFA).
// 1) creerPaiement : le site l'appelle après l'inscription ; la fonction crée la transaction
//    chez FedaPay (le montant est fixé ici, côté serveur) et renvoie le lien de paiement.
// 2) webhookFedapay : FedaPay l'appelle quand un paiement change d'état ; la fonction vérifie
//    la signature, relit la transaction chez FedaPay, puis marque l'inscription « paye ».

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

exports.creerPaiement = onCall({ secrets: [FEDAPAY_SECRET_KEY] }, async (request) => {
  const id = request.data && request.data.inscriptionId;
  if (typeof id !== "string" || !/^[A-Za-z0-9]{10,40}$/.test(id)) {
    throw new HttpsError("invalid-argument", "Inscription inconnue.");
  }
  const ref = db.collection("inscriptions").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpsError("not-found", "Inscription inconnue.");
  const insc = snap.data();
  if (insc.paiement === "paye") throw new HttpsError("already-exists", "Cette inscription est déjà payée.");

  configurerFedapay();
  try {
    const transaction = await Transaction.create({
      description: `Formation Tech Vacances 2027 - ${insc.prenom} ${insc.nom}`.slice(0, 250),
      amount: MONTANT,
      currency: { iso: "XOF" },
      callback_url: SITE_URL.value() + "?paiement=retour",
      custom_metadata: { inscription_id: id },
    });
    const token = await transaction.generateToken();
    await ref.update({ paiement_transaction_id: transaction.id });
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
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new Error("Inscription introuvable : " + inscriptionId);
      if (snap.data().paiement === "paye") return; // déjà traité (FedaPay peut renvoyer le même événement)
      tx.update(ref, {
        paiement: "paye",
        paiement_montant: t.amount,
        paiement_transaction_id: t.id,
        paiement_reference: t.reference || "",
        paiement_mode: t.mode || "",
        paiement_date: FieldValue.serverTimestamp(),
      });
    });
    res.json({ recu: true });
  } catch (err) {
    logger.error("Traitement du webhook impossible", err);
    res.status(500).send("Erreur"); // FedaPay réessaiera plus tard
  }
});
