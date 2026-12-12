// Adresse à donner à FedaPay : https://<ton-projet>.vercel.app/api/webhook-fedapay
import { webhookFedapay } from "../serveur/logique.mjs";

export default {
  async fetch(request) {
    if (request.method !== "POST") return new Response("Méthode non autorisée", { status: 405 });
    const corpsBrut = await request.text(); // corps exact, nécessaire pour la signature
    const [statut, texte] = await webhookFedapay(corpsBrut, request.headers.get("x-fedapay-signature"));
    return new Response(texte, { status: statut });
  },
};
