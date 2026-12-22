# Formation technologique – Vacances 2027

Site d'information et d'inscription de la formation (du 15 juillet au 15 août 2027).

- `index.html` + `script.js` : le site public et le formulaire d'inscription.
- `admin.html` : l'espace administrateur (connexion Google) pour télécharger l'Excel des inscrits et le PDF des motivations.
- `firebase-config.js` : la configuration du projet Firebase `formation-tech-vacances-2027`.
- `firestore.rules` : les règles de sécurité de la base (copie de celles appliquées dans la console Firebase).
- `page.js` : le menu mobile, les vidéos et le chargement de la 3D.
- `scene3d.js` + `vendor/three.min.js` : l'animation 3D de l'accueil (Three.js 0.170.0, licence MIT, réduit aux classes utilisées).
- `telephone.js` : la vérification des numéros de téléphone.
- `images/scene.webp` : image affichée à la place de la 3D si l'appareil ne la gère pas ou limite les données.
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

## Frais et contact
- Le site n'encaisse aucun paiement : il affiche seulement le prix (5 000 FCFA).
- Pour les renseignements, la section « Plus de renseignements » renvoie vers WhatsApp et le mail.
- Pour changer le numéro WhatsApp : le modifier dans `index.html` (lien et texte affiché) **et** dans `script.js` (bouton après l'inscription).
- Après l'inscription, chaque inscrit reçoit un code (ex. `FT-7KQ2MX`), visible dans l'espace admin, qui permet de le retrouver quand il écrit.
- L'ancien code de paiement FedaPay reste dans l'historique Git (commit `f574451`).

## Recontacter les inscrits
- Le formulaire demande un numéro (vérifié), à qui il est (inscrit ou parent) et l'accord pour être contacté.
- Espace admin : cliquer sur le numéro pour appeler, sur **WhatsApp** pour ouvrir un message déjà écrit, puis sur **Marquer contacté**.
- « Seulement les personnes à contacter » filtre la liste ; « Copier les numéros affichés » sert à créer un groupe ou une liste de diffusion.
- Il faut publier les règles de `firestore.rules` pour que « Marquer contacté » marche. Avant cela, les inscriptions passent quand même : le numéro est rangé dans la motivation et l'espace admin le relit.
- Les inscriptions se ferment seules après le 15 août 2027 (date à changer dans `script.js` pour une autre session).
