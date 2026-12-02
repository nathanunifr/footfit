# Performance / Train + Fuel

Deux applications web statiques, responsive, sans dépendances externes, en français.

## Publication (GitHub Pages)
1. Créer un dépôt `personal-performance` (ou autre nom) et y déposer **le contenu** de cette archive publique, à la racine, pas le dossier privé.
2. Dans Settings → Pages, sélectionner Deploy from a branch → main → / (root) → Save. Attendre le déploiement indiqué par GitHub.
3. Ouvrir l’URL fournie par GitHub Pages. `index.html` ouvre Train ; `nutrition.html` ouvre Fuel. Les liens en haut permettent de passer de l’un à l’autre.
4. Importer localement `programme-prive.json` dans Train. Dans Fuel, le profil est repris si le stockage est partagé ; sinon Réglages → Importer le programme privé JSON.
5. Sur iPhone, Safari → Partager → Sur l’écran d’accueil ; procéder pour chaque page. Les manifests distincts et le service worker sont prévus pour une installation et une utilisation hors ligne après une première visite en HTTPS. Tester sur l’iPhone cible.

## Confidentialité et données
Ne jamais publier le programme privé, les sauvegardes personnelles, les identifiants Polar ou Strava, les données cardiaques ou les photos. Le site public ne contient ni calendrier privé ni mensurations personnalisées. Aucun compte, collecte réseau ou paiement. Le stockage local n'est pas chiffré par l'application et peut être effacé par le navigateur. Exporter régulièrement ; importer la sauvegarde sur l'autre appareil pour transférer manuellement. Les fichiers HTML privés autonomes sont destinés à un usage local uniquement, PAS à GitHub.

## Fonctionnement
- Train : planning interactif, séances par série, alternatives, import TCX, progression, mobilité et historique cardio. Les séances sportives de club sont indicatives/facultatives jusqu'à confirmation, et les absences planifiées sont exclues. Une séance peut être déplacée, excusée ou rendue prioritaire/facultative. Pénalité indicative configurable, aucun débit. Les données Polar sont manuelles ou importées via TCX, les zones restent manuelles. Les périodes ski conditionnelles s'affichent via Réglages.
- Fuel : guide nutritionnel sans journal, besoins estimés et ajustables selon activité, recettes par portion, favoris, meal prep et conseils football. Les quantités de recettes et besoins sont approximatifs et à ajuster. Le poids de référence se modifie dans Réglages.
- La version statique n'a pas de synchronisation automatique ni de stockage cloud. Polar AccessLink nécessite un backend sécurisé avec OAuth, secrets uniquement côté serveur, consentement, stockage protégé et gestion des tokens. Ne jamais intégrer les secrets dans les fichiers frontaux. Documentation : https://www.polar.com/accesslink-api/ ; Strava : https://developers.strava.com/ .
- Pour lancer localement les fichiers source avec Python installé : `python -m http.server 8000` dans ce dossier, puis `http://localhost:8000`. Ou utiliser la version autonome privée fournie séparément et ouvrir index.html. Les navigateurs peuvent traiter différemment le stockage `file://`. Pour transférer les données vers GitHub Pages, exporter avant de changer d'adresse puis restaurer sur le site hébergé.
- Le service worker utilise un cache versionné ; incrémenter la version dans `cacheName` dans `sw.js` lors des modifications de production.

## Références
ACSM 2026 : https://pubmed.ncbi.nlm.nih.gov/41843416/ ; UEFA nutrition football : https://doi.org/10.1136/bjsports-2019-101961 ; ISSN protéines : https://doi.org/10.1186/s12970-017-0177-8 ; créatine : https://doi.org/10.1186/s12970-017-0173-z . Fiches techniques du matériel : liens dans Train > Réglages.

Les illustrations sont des schémas SVG originaux, volontairement simplifiés, non des photos. Les applications ne remplacent pas un professionnel de santé, un entraîneur ou un diététicien. Ne pas pratiquer à l'échec les mouvements lourds ou les sprints. Adapter le volume et la récupération au football.

## Tests effectués
Syntaxe JavaScript vérifiée avec Node ; interactions principales testées dans Chromium sur viewport mobile en injectant les ressources localement et un stockage simulé (navigation et accès réseau bloqués dans l'environnement de test). Installation PWA, cache hors ligne réel, stockage durable sur Safari et publication GitHub non testés en conditions réelles. Aucun compte externe connecté.
