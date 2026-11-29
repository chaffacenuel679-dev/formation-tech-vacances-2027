# Formation technologique – Vacances 2027

Site d'information et d'inscription de la formation (du 15 juillet au 15 août 2027).

- `index.html` + `script.js` : le site public et le formulaire d'inscription.
- `admin.html` : l'espace administrateur (connexion Google) pour télécharger l'Excel des inscrits et le PDF des motivations.
- `firebase-config.js` : la configuration du projet Firebase `formation-tech-vacances-2027`.
- `firestore.rules` : les règles de sécurité de la base (copie de celles appliquées dans la console Firebase).
- `videos/` : la vidéo promo et la vidéo de présentation.

## Fonctionnement
- Chaque inscription est enregistrée dans **Cloud Firestore** (collection `inscriptions`).
- N'importe qui peut **s'inscrire**, mais personne ne peut lire les inscriptions, sauf le compte Google administrateur.
- Espace admin : `https://chaffacenuel679-dev.github.io/formation-tech-vacances-2027/admin.html`, puis « Se connecter avec Google » avec le compte administrateur.
- Les inscriptions sont aussi visibles dans la console Firebase > Firestore Database > `inscriptions`.

## Modifier les règles de sécurité
Console Firebase > Firestore Database > **Règles** : coller le contenu de `firestore.rules`, puis **Publier**.
