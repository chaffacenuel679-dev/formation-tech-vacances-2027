# Formation technologique – Vacances 2027

- `index.html` : le site public, avec le formulaire d'inscription.
- `admin.html` : ta page pour télécharger l'Excel des inscrits et le PDF des motivations (protégée par mot de passe).
- `google-apps-script/Code.gs` : le petit programme qui enregistre les inscriptions dans ta feuille Google.

## 1. Créer la feuille Google (5 min, une seule fois)
1. Va sur https://sheets.new et nomme la feuille « Inscriptions Tech 2027 ».
2. Menu **Extensions > Apps Script**. Efface tout, colle le contenu de `google-apps-script/Code.gs`, puis clique sur l'icône Enregistrer.
3. Clique sur la roue dentée **Paramètres du projet** > **Propriétés du script** > **Ajouter** : clé `ADMIN_PASSWORD`, valeur = ton mot de passe.
4. Clique sur **Déployer > Nouveau déploiement** > type **Application Web**.
   - Exécuter en tant que : **Moi**
   - Qui a accès : **Tout le monde**
   - Clique sur **Déployer**, autorise l'accès, puis copie l'**URL** qui se termine par `/exec`.

## 2. Brancher le site
Ouvre `config.js` et remplace `COLLE_ICI_L_URL_DU_SCRIPT_GOOGLE` par cette URL.

## 3. Mettre en ligne sur GitHub
Sur la page de ton dépôt : **Add file > Upload files**, glisse tous les fichiers et dossiers, puis clique sur **Commit**.
Ensuite : **Settings > Pages > Branch : main > Save**. Le site sera en ligne à l'adresse `https://chaffacenuel679-dev.github.io/formation-tech-vacances-2027/`.

> Le téléversement par le site GitHub refuse les fichiers de plus de 25 Mo : les deux vidéos ont été compressées sous cette limite (12 et 13 Mo).
> Si tu modifies le mot de passe ou le script plus tard, refais **Déployer > Gérer les déploiements > Modifier > Nouvelle version** pour que l'URL reste la même.

## Récupérer les inscriptions
Ouvre `.../admin.html`, entre ton mot de passe, puis clique sur **Excel** ou **PDF**. Les fichiers contiennent toujours toutes les inscriptions jusqu'à ce moment-là.
Tu peux aussi consulter la feuille Google directement.
