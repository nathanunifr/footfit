# Performance / Train + Fuel

Deux applications web statiques, responsive, sans dépendances externes, en français.

## Version 2

### Train

- Dans **Exercices**, recherche par nom, muscle ou matériel. Les filtres couvrent le groupe principal, les sollicitations secondaires, le matériel, la mesure, les favoris, les exercices personnels et les utilisations des 30 derniers jours. Une fiche personnelle garde son identifiant après modification ou archivage.
- Dans une séance, choisis **Ajouter un exercice** pour sélectionner un mouvement ou le créer. Les notes et photos de la fiche sont communes à toutes les séances. Le ressenti de la séance reste indépendant. Touche une photo pour l’agrandir. Pour la remplacer, retire-la et ajoute la nouvelle avant d’enregistrer. La légende se modifie sur la fiche enregistrée.
- Les séries normales reprennent la charge de la série correspondante de la dernière séance terminée. La date, les répétitions et le RIR précédents servent de repères. Saisis les répétitions ou les secondes du jour puis coche la série. Les échauffements et paliers dégressifs se consignent séparément. Le graphique utilise les séries normales validées des séances terminées.
- Les flèches déplacent les exercices dans la séance ou dans le modèle ouvert. Attribue le même code à deux ou trois exercices pour former un superset. Le chronomètre reste accessible pendant la séance.
- Après un ajout, un retrait ou un remplacement, le premier choix ne modifie que la séance. Le deuxième met aussi à jour le modèle pour les prochaines programmations. Le troisième applique également cette modification aux occurrences ultérieures du même modèle encore vierges. Les séries retirées restent consultables. Une activité libre indépendante peut devenir un modèle.
- Dans **Mes modèles**, crée un modèle ou duplique une proposition. Le bouton **Programmer** permet de choisir une date et une fin de récurrence hebdomadaire. Les séances créées manuellement sont facultatives par défaut. Coche la participation au défi pour les rendre prioritaires.
- Dans **Planning**, copie une semaine ou prévisualise une période. L’option de remplacement porte sur la musculation future non commencée dans la période choisie. Vérifie les dates, les matchs et la récupération avant de confirmer. Les propositions saisonnières supposent que le calendrier du club est déjà renseigné.
- Dans **Progrès**, choisis une semaine pour comparer le travail direct aux deux précédentes. Les séries cochées comptent dès leur validation, hors échauffement. Les paliers dégressifs comptent comme des séries effectuées supplémentaires. Le reste planifié correspond aux séries normales. La catégorie principale et les groupes secondaires sont présentés séparément.

### Fuel

- **Courses** permet de saisir, modifier, rechercher, ordonner et cocher des produits. La quantité, l’unité et le rayon sont facultatifs.
- **Mes recettes** regroupe les fiches privées. Les ingrédients correspondent aux portions de base. Les valeurs nutritionnelles facultatives se saisissent par portion. Modifie le nombre de portions affiché pour recalculer les quantités, puis choisis les ingrédients et ajuste les quantités à transférer. La liste reste manuelle.
- Les recettes d’origine et les outils de nutrition restent disponibles dans leurs rubriques habituelles.

### Sauvegarder et restaurer

Avant la mise à jour, exporte séparément Train et Fuel dans **Réglages**. Les clés locales de la première version restent utilisées. La migration ajoute les nouvelles collections et la version 2 sans régénérer le programme. Les anciennes sauvegardes JSON sont acceptées. Restaurer remplace les données de l’application concernée. Exporte d’abord la version actuelle.

Les photos sont redimensionnées à 1 024 pixels maximum sur le grand côté et compressées en JPEG dans IndexedDB. Les JSON exportés incluent ces images. Une référence sans photo bloque l’export ou la restauration. Conserve ces fichiers en lieu privé. Les sauvegardes volumineuses restent soumises à la mémoire disponible et au quota du navigateur. Ne vide pas le stockage du site pour actualiser le cache. Rouvre les deux applications en ligne après le déploiement, puis vérifie le mode avion.

## Publication (GitHub Pages)
1. Utiliser le dépôt public `nathanunifr/footfit`. Garder le programme privé, les sauvegardes et les photos hors du dépôt.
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

## Vérifications reproductibles

Depuis la racine du dépôt avec Python, Playwright et Chromium installés, exécuter les commandes suivantes.

```sh
python tests/smoke.py
python tests/upgrade.py
```

Les tests utilisent un serveur local temporaire, des profils de navigateur isolés, des données fictives et les icônes du dépôt comme photos. Le premier couvre les formats 390 × 844 et 1280 × 900, les sauvegardes des deux générations, les exercices et modèles, les trois portées, le volume, les achats, les portions et la réouverture hors ligne. Le second nécessite le commit Git `1c43e84` et vérifie le passage du cache 2 au cache 3 puis deux chargements hors ligne.

Sur iPhone, vérifier encore la prise de vue et le format HEIC, le clavier, le téléchargement et la restauration via Fichiers, les quotas, l’installation des deux PWA et la persistance après fermeture complète. Safari et les applications installées peuvent utiliser des espaces de stockage distincts.
