import { pointAcces } from "../serveur/http.mjs";
import { creerPaiement } from "../serveur/logique.mjs";

export default pointAcces(creerPaiement);
