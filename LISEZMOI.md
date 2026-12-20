# Formation technologique – Vacances 2027

Site d'information et d'inscription de la formation (du 15 juillet au 15 août 2027).

- `index.html` + `script.js` : le site public et le formulaire d'inscription.
- `admin.html` : l'espace administrateur (connexion Google) pour télécharger l'Excel des inscrits et le PDF des motivations.
- `firebase-config.js` : la configuration du projet Firebase `formation-tech-vacances-2027`.
- `firestore.rules` : les règles de sécurité de la base (copie de celles appliquées dans la console Firebase).
- `functions/` : les Cloud Functions du paiement FedaPay (`creerPaiement`, `etatInscription`, `webhookFedapay`, `verifierRecu` et `certifierPaiement`).
- `api/` + `serveur/` + `package.json` : la même partie serveur, version **Vercel** (si la carte n'est pas acceptée par Firebase).
- `api-client.js` : choisit le serveur utilisé par le site (Firebase ou Vercel).
- `recu.js` : la création du reçu PDF (utilisée par le site et par l'espace admin).
- `videos/` : la vidéo promo et la vidéo de présentation.

## Fonctionnement
- Chaque inscription est enregistrée dans **Cloud Firestore** (collection `inscriptions`).
- N'importe qui peut **s'inscrire**, mais personne ne peut lire les inscriptions, sauf le compte Google administrateur.
- Espace admin : `https://chaffacenuel679-dev.github.io/formation-tech-vacances-2027/admin.html`, puis « Se connecter avec Google » avec le compte administrateur.
- Les inscriptions sont aussi visibles dans la console Firebase > Firestore Database > `inscriptions`.

## Lieu de la formation
- Le lieu s'affiche en haut de la page et dans « Période et organisation ». Par défaut : Collège privé CMC.
- Pour le changer : espace admin > « Lieu de la formation » > Enregistrer. Le site affiche le nouveau lieu tout de suite.
- Il est stocké dans Firestore (`parametres/site`). Tout le monde peut le lire, seul le compte administrateur peut le modifier.
- Ça marche sur le forfait gratuit Spark, sans serveur. Il faut juste publier les nouvelles règles de `firestore.rules`.

## Modifier les règles de sécurité
Console Firebase > Firestore Database > **Règles** : coller le contenu de `firestore.rules`, puis **Publier**.

## Paiement FedaPay (5 000 FCFA) et reçus

**Payer à tout moment.** À l'inscription, chaque inscrit reçoit un **code d'inscription** (ex. `FT-7KQ2MX`), affiché à l'écran. La section « Payer mes frais / mon reçu » du site est toujours visible :
- en bas du formulaire, le bouton « S'inscrire et payer 5 000 FCFA » enregistre l'inscription puis ouvre directement la page FedaPay (l'autre bouton permet de payer plus tard) ;
- sur le téléphone utilisé pour s'inscrire, le site se souvient de l'inscription : un clic sur « Payer 5 000 FCFA » suffit ;
- depuis n'importe quel autre appareil, l'inscrit tape son code et son nom.

Le bouton appelle la fonction `creerPaiement`, qui crée la transaction chez FedaPay (le montant est fixé côté serveur) et ouvre la page de paiement FedaPay (MTN, Moov, Celtiis, carte). Une inscription déjà payée ne peut pas être payée une deuxième fois.

**Confirmation.** Quand le paiement réussit, FedaPay appelle `webhookFedapay`. La fonction vérifie la signature, relit la transaction chez FedaPay (statut payé, montant 5 000), passe l'inscription de `en_attente` à `paye` et lui donne un **numéro de reçu** qui se suit (`REC-2027-0001`, `REC-2027-0002`…, compteur dans `compteurs/recus`).

**Reçu.** De retour sur le site après le paiement, l'inscrit voit la vérification puis le bouton « Télécharger mon reçu » (PDF : numéro, nom, classe, code, date, moyen de paiement, référence FedaPay, montant). Il peut le retélécharger plus tard avec son code et son nom (fonction `etatInscription`). Dans l'espace admin : colonnes Code, Paiement et N° reçu, et un bouton « PDF » pour retélécharger le reçu de chaque inscrit payé.

Les inscriptions faites avant cette version n'ont pas de code : elles ne peuvent payer que depuis le téléphone utilisé pour s'inscrire, sinon il faut les réinscrire.

### Protection contre la triche
| Tentative | Ce qui la bloque |
|---|---|
| Se marquer « payé » soi-même depuis le navigateur | Les règles Firestore imposent `en_attente` à l'inscription et interdisent toute modification. Seule la Cloud Function écrit « payé ». |
| Envoyer un faux avis de paiement (faux webhook) | La signature FedaPay est vérifiée, puis la transaction est relue directement chez FedaPay avec la clé secrète. |
| Payer moins de 5 000 FCFA | Le montant est fixé par le serveur et revérifié à la confirmation (exactement 5 000). |
| Utiliser le paiement d'un autre élève | Chaque transaction porte l'identifiant de son inscription, posé par le serveur. Elle ne peut confirmer que celle-là. |
| Trafiquer l'adresse de retour (`?status=approved`) | Le site ne croit pas l'adresse : il attend la confirmation du serveur. |
| Fabriquer ou modifier un reçu PDF | Rubrique « Vérifier un reçu » sur le site (numéro + code) : seul un reçu enregistré passe. |
| Payer deux fois par erreur (deux onglets) | Le serveur reprend la transaction en attente au lieu d'en créer une nouvelle, et refuse de payer une inscription déjà payée. |
| Webhook en retard ou perdu | À chaque vérification, le serveur interroge FedaPay lui-même et confirme si le paiement est passé. |

### Certification dans l'espace admin
- Colonnes : Paiement, Montant, Payé le, Réf. FedaPay, N° reçu, et un bilan (payés, non payés, total encaissé).
- Bouton **Vérifier** sur chaque ligne (ou **Vérifier tous les paiements chez FedaPay**) : le serveur relit le paiement chez FedaPay à l'instant et affiche « Certifié par FedaPay » (montant, référence, date) ou « Non certifié » avec la raison (pas passé, remboursé, mauvais montant, paiement d'une autre inscription).
- Réservé au compte administrateur. La référence FedaPay se retrouve aussi dans ton tableau de bord FedaPay.

À la porte de la formation, vérifie chaque reçu dans « Vérifier un reçu » ou dans l'espace admin (colonne « N° reçu »). Ne te fie pas à une capture d'écran.

Option conseillée en plus : activer **Firebase App Check** (reCAPTCHA) pour que seules les pages du site puissent appeler les fonctions.

### Activer le paiement sur le site
Dans `api-client.js`, `PAIEMENT_ACTIF = false` cache tout ce qui concerne le paiement (boutons, rubrique « Payer », vérifications admin). Les inscriptions et le lieu marchent quand même. Une fois la partie serveur déployée et testée, mettre `PAIEMENT_ACTIF = true`.

Important : avant de mettre ce site en ligne, publier les règles de `firestore.rules` dans la console Firebase (Firestore Database > Règles). Les anciennes règles refusent les nouveaux champs `paiement` et `code`, donc les inscriptions échoueraient.

### Deux façons d'héberger la partie serveur
Le site reste sur GitHub Pages dans les deux cas. Seule la petite partie serveur (clé secrète FedaPay, webhook, reçus) change de place.

- **Option A, Firebase (plan Blaze)** : dossier `functions/`. Demande une carte Visa ou Mastercard (la part gratuite couvre ce site). Dans `api-client.js`, laisser `API_URL = ""`.
- **Option B, Vercel (sans carte)** : dossiers `api/` et `serveur/`. Firestore reste sur le plan gratuit Spark. Dans `api-client.js`, mettre l'adresse du projet Vercel.

Les deux versions font exactement la même chose (mêmes protections, même certification). Une fois l'option choisie, supprimer l'autre pour ne pas avoir deux copies à maintenir.

Attention pour Vercel : le plan gratuit Hobby est prévu pour un usage personnel non commercial, et les règles de Vercel rangent le fait de faire payer les visiteurs dans l'usage commercial. Vercel pourrait donc suspendre le projet. Le plan Pro (20 $/mois) demande une carte. Firebase n'a pas cette limite.

### Mise en place, option B : Vercel (mode test d'abord)
1. Créer un compte **test** sur FedaPay et copier la **clé secrète sandbox** (`sk_sandbox_...`) dans le menu API.
2. Console Firebase > Paramètres du projet > **Comptes de service** > « Générer une nouvelle clé privée ». Un fichier JSON se télécharge. Il donne un accès complet à la base : ne jamais le mettre sur GitHub ni l'envoyer à quelqu'un.
3. Console Firebase > Firestore Database > **Règles** : coller le contenu de `firestore.rules` et publier.
4. Sur vercel.com : créer un compte gratuit avec GitHub, « Add New » > Project, importer `formation-tech-vacances-2027`. Framework : **Other**, aucune commande de build.
5. Dans le projet Vercel > Settings > **Environment Variables**, ajouter :
   - `FIREBASE_SERVICE_ACCOUNT` : tout le contenu du fichier JSON de l'étape 2
   - `FEDAPAY_SECRET_KEY` : `sk_sandbox_...`
   - `FEDAPAY_WEBHOOK_SECRET` : `a` pour l'instant
   - `FEDAPAY_ENV` : `sandbox`
   - `SITE_URL` : `https://chaffacenuel679-dev.github.io/formation-tech-vacances-2027/`
   - `ALLOWED_ORIGINS` : `https://chaffacenuel679-dev.github.io`
6. Déployer (Deployments > Redeploy). Pour tester avant de fusionner, utiliser l'adresse du déploiement de la branche `paiement-fedapay`.
7. Dans FedaPay (sandbox) > Webhooks : créer un webhook vers `https://<ton-projet>.vercel.app/api/webhook-fedapay`, événement `transaction.approved`. Copier son secret (`wh_sandbox_...`, visible dans Workbench > Webhooks, « Click to reveal ») dans `FEDAPAY_WEBHOOK_SECRET`, puis redéployer.
8. Dans `api-client.js`, mettre `export const API_URL = "https://<ton-projet>.vercel.app";`.
9. Dans FedaPay > Applications, autoriser le domaine `chaffacenuel679-dev.github.io`.
10. Fusionner la branche `paiement-fedapay` dans `main`.

Passer en réel avec Vercel : remplacer les deux clés par `sk_live_...` et `wh_live_...` (webhook créé dans le compte live), mettre `FEDAPAY_ENV` à `live`, redéployer.

### Mise en place, option A : Firebase Blaze (mode test d'abord)
Prérequis : le projet Firebase doit être au **plan Blaze** (obligatoire pour les Cloud Functions), et la Firebase CLI installée (`npm install -g firebase-tools`, puis `firebase login`).

1. Créer un compte **test** sur FedaPay, puis copier la **clé secrète sandbox** (`sk_sandbox_...`) dans le menu API.
2. Enregistrer la clé dans Firebase (elle ne va jamais dans le code ni sur GitHub) :
   `firebase functions:secrets:set FEDAPAY_SECRET_KEY`
3. Mettre provisoirement un secret de webhook bidon pour le premier déploiement :
   `firebase functions:secrets:set FEDAPAY_WEBHOOK_SECRET` (taper `a`)
4. Installer et déployer **dans cet ordre** (les règles d'abord, sinon les nouvelles inscriptions sont refusées) :
   `cd functions && npm install && cd ..`
   `firebase deploy --only firestore:rules,functions`
5. Copier l'URL affichée pour `webhookFedapay`. Dans FedaPay (sandbox) > Webhooks : créer un webhook avec cette URL, événement `transaction.approved`. Révéler son secret (`wh_sandbox_...`, dans Workbench > Webhooks, « Click to reveal ») et le remettre dans Firebase :
   `firebase functions:secrets:set FEDAPAY_WEBHOOK_SECRET` puis `firebase deploy --only functions`
6. Dans FedaPay > Applications, autoriser le domaine du site (`chaffacenuel679-dev.github.io`).
7. Fusionner la branche `paiement-fedapay` dans `main` pour mettre le nouveau site en ligne.

### Tester
Faire une inscription, cliquer « Payer 5 000 FCFA », puis payer avec un numéro de test FedaPay : **66000001** (MTN, réussi), **64000001** (Moov, réussi), 66000000 / 64000000 (échec). Revenir sur le site : le reçu doit apparaître. Vérifier dans l'espace admin que la ligne passe à « Payé » avec un numéro de reçu. Tester aussi depuis un autre navigateur avec le code et le nom.

### Passer en réel (option A, Firebase)
Quand le compte FedaPay live est validé :
- `firebase functions:secrets:set FEDAPAY_SECRET_KEY` avec la clé `sk_live_...`
- créer le webhook dans le compte live et enregistrer son secret `wh_live_...` dans `FEDAPAY_WEBHOOK_SECRET`
- créer `functions/.env` contenant la ligne `FEDAPAY_ENV=live`
- `firebase deploy --only functions`
