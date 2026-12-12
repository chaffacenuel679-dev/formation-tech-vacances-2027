# Formation technologique – Vacances 2027

Site d'information et d'inscription de la formation (du 15 juillet au 15 août 2027).

- `index.html` + `script.js` : le site public et le formulaire d'inscription.
- `admin.html` : l'espace administrateur (connexion Google) pour télécharger l'Excel des inscrits et le PDF des motivations.
- `firebase-config.js` : la configuration du projet Firebase `formation-tech-vacances-2027`.
- `firestore.rules` : les règles de sécurité de la base (copie de celles appliquées dans la console Firebase).
- `functions/` : les Cloud Functions du paiement FedaPay (`creerPaiement` et `webhookFedapay`).
- `videos/` : la vidéo promo et la vidéo de présentation.

## Fonctionnement
- Chaque inscription est enregistrée dans **Cloud Firestore** (collection `inscriptions`).
- N'importe qui peut **s'inscrire**, mais personne ne peut lire les inscriptions, sauf le compte Google administrateur.
- Espace admin : `https://chaffacenuel679-dev.github.io/formation-tech-vacances-2027/admin.html`, puis « Se connecter avec Google » avec le compte administrateur.
- Les inscriptions sont aussi visibles dans la console Firebase > Firestore Database > `inscriptions`.

## Modifier les règles de sécurité
Console Firebase > Firestore Database > **Règles** : coller le contenu de `firestore.rules`, puis **Publier**.

## Paiement FedaPay (5 000 FCFA)

Après l'inscription, le site affiche « Payer 5 000 FCFA ». Le bouton appelle la fonction `creerPaiement`, qui crée la transaction chez FedaPay (le montant est fixé côté serveur) et ouvre la page de paiement FedaPay (MTN, Moov, Celtiis, carte).
Quand le paiement réussit, FedaPay appelle `webhookFedapay`. La fonction vérifie la signature, relit la transaction chez FedaPay (statut payé, montant 5 000), puis passe l'inscription de `en_attente` à `paye`. L'espace admin affiche une colonne « Paiement ».

### Mise en place (mode test d'abord)
Prérequis : le projet Firebase doit être au **plan Blaze** (obligatoire pour les Cloud Functions), et la Firebase CLI installée (`npm install -g firebase-tools`, puis `firebase login`).

1. Créer un compte **test** sur FedaPay, puis copier la **clé secrète sandbox** (`sk_sandbox_...`) dans le menu API.
2. Enregistrer la clé dans Firebase (elle ne va jamais dans le code ni sur GitHub) :
   `firebase functions:secrets:set FEDAPAY_SECRET_KEY`
3. Mettre provisoirement un secret de webhook bidon pour le premier déploiement :
   `firebase functions:secrets:set FEDAPAY_WEBHOOK_SECRET` (taper `a`)
4. Installer et déployer **dans cet ordre** (les règles d'abord, sinon les nouvelles inscriptions sont refusées) :
   `cd functions && npm install && cd ..`
   `firebase deploy --only firestore:rules,functions`
5. Copier l'URL affichée pour `webhookFedapay`. Dans FedaPay (sandbox) > Webhooks : créer un webhook avec cette URL, événement `transaction.approved`. Révéler son secret (`wh_sandbox_...`) et le remettre dans Firebase :
   `firebase functions:secrets:set FEDAPAY_WEBHOOK_SECRET` puis `firebase deploy --only functions`
6. Dans FedaPay > Applications, autoriser le domaine du site (`chaffacenuel679-dev.github.io`).
7. Fusionner la branche `paiement-fedapay` dans `main` pour mettre le nouveau site en ligne.

### Tester
Faire une inscription, cliquer « Payer 5 000 FCFA », puis payer avec un numéro de test FedaPay : **66000001** (MTN, réussi), **64000001** (Moov, réussi), 66000000 / 64000000 (échec). Vérifier dans l'espace admin que la ligne passe à « Payé ».

### Passer en réel
Quand le compte FedaPay live est validé :
- `firebase functions:secrets:set FEDAPAY_SECRET_KEY` avec la clé `sk_live_...`
- créer le webhook dans le compte live et enregistrer son secret `wh_live_...` dans `FEDAPAY_WEBHOOK_SECRET`
- créer `functions/.env` contenant la ligne `FEDAPAY_ENV=live`
- `firebase deploy --only functions`
