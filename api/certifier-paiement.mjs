import { pointAcces } from "../serveur/http.mjs";
import { certifierPaiement } from "../serveur/logique.mjs";

export default pointAcces(certifierPaiement);
