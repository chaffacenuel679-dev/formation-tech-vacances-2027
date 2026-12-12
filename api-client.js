// Choix du serveur de paiement.
// - Laisse API_URL vide : le site utilise les Cloud Functions Firebase (dossier functions/, forfait Blaze).
// - Version Vercel (sans carte) : mets l'adresse de ton projet Vercel, par exemple
//   export const API_URL = "https://formation-tech-vacances-2027.vercel.app";
export const API_URL = "";

// Mettre à true seulement quand la partie serveur est déployée (Firebase Blaze ou Vercel).
// Tant que c'est false, le site cache tout ce qui concerne le paiement : les inscriptions marchent normalement.
export const PAIEMENT_ACTIF = false;

import { functions } from "./firebase-config.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js";

const CHEMINS = {
  etatInscription: "etat-inscription", creerPaiement: "creer-paiement",
  verifierRecu: "verifier-recu", certifierPaiement: "certifier-paiement",
};

// Renvoie une fonction (data) => Promise<{ data }>, comme httpsCallable de Firebase.
// jeton : fonction qui renvoie le jeton de connexion (espace admin), utilisée par la version Vercel.
export function appel(nom, jeton) {
  if (!API_URL) return httpsCallable(functions, nom);
  return async (data) => {
    const headers = { "Content-Type": "application/json" };
    if (jeton) headers.Authorization = "Bearer " + await jeton();
    let rep, corps;
    try {
      rep = await fetch(`${API_URL.replace(/\/$/, "")}/api/${CHEMINS[nom]}`, { method: "POST", headers, body: JSON.stringify({ data }) });
      corps = await rep.json();
    } catch (e) {
      throw Object.assign(new Error("Serveur injoignable. Vérifie ta connexion."), { code: "functions/unavailable" });
    }
    if (!rep.ok || corps.error) {
      const err = corps.error || { code: "internal", message: "Erreur du serveur." };
      throw Object.assign(new Error(err.message), { code: "functions/" + err.code });
    }
    return { data: corps.data };
  };
}
