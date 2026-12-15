# Combat le rhume

Guide pratique pour le rhume et la grippe : protocole, plantes, préparations et suivi des symptômes.

En ligne : https://passcool17.github.io/combat-le-rhume/

Version **4.2.1** (14 déc. 2026) : correctifs QA des liens (hors ligne, appli jamais ouverte → avis dans le tiroir ; cible visible en paysage 915×412 ; une seule pastille « Retour » quand la fiche en lecture seule est ouverte). Version 4.2.0 (14 déc. 2026) : liens avec Effet placebo et Carence en fer, liens profonds par adresse, garde contre un fichier vide dans le service worker.

Copie de l'appli Grok Build « Remèdes Naturels », renommée « Combat le rhume », publiée sur GitHub Pages
et installable sur téléphone (PWA, fonctionne hors ligne). Les données (suivi, favoris, préférences)
restent dans le téléphone (localStorage).

## Fonctions (refonte v4)

- Accueil de première visite : explication en 3 lignes, les deux modes, bouton « Commencer ».
- Onglet **Suivi** toujours accessible (aussi en Mode Combat) : journal du jour + point matin et soir du protocole,
  historique, **Exporter mes données** (JSON et CSV), **Importer** (JSON validé, avec aperçu et confirmation),
  **Tout effacer** (avec confirmation ; les préférences sont gardées).
- Sections repliables et menu « Sur cette page » (accueil du Mode Soutien, Remèdes).
- Bannière « Installer l’appli » (Android : invite du navigateur ; iPhone : instructions), bouton « Partager ».

## Liens avec les autres applis santé (depuis le 14 déc. 2026)

Les 3 applis santé (Effet placebo, Carence en fer, Combat le rhume) se renvoient l’une à l’autre par **5 liens sourcés** (FP1, FP2, CP1, CP2, FC1), décrits dans `liens.json` (même fichier dans les 3 dépôts, aussi dans le cache hors ligne).

- Sous chaque élément concerné, une section **« Liens avec les autres applis »** ouvre un tiroir (glisser vers le bas, Échap ou ✕ pour fermer) avec la raison du lien, son étiquette (fait établi, rapprochement pédagogique…), une note de prudence, les **sources** (PMID quand il y en a) et **« Ouvrir dans … »**. Petite vibration seulement après un geste ; animation désactivée si « réduire les animations » est actif.
- Le lien ouvre l’élément exact de l’autre appli (`#/<vue>/<élément>?de=<appli>&retour=<élément>`). Une pastille **« ← Retour à … »** reste dans la barre du haut et ramène à la section de liens d’origine.
- Pied de page commun « Les 3 applis santé » et, sur l’accueil, une petite constellation des 3 applis.
- Aucun nouveau conseil médical : chaque lien dit seulement ce que disent déjà les applis et leurs sources. Aucune source Cochrane qui contredirait les applis.
- Code : `app/src/lib/liens.js` et `app/src/lib/liens.css` (identiques dans les 3 dépôts). Test : `node app/tests/liens-applis.mjs [RACINE]` (les 3 applis servies côte à côte, par défaut http://127.0.0.1:38795/ ; ou https://passcool17.github.io/) : chaque lien dans les deux sens, pastille retour, tiroir, clair/sombre 412×915, paysage 915×412, mouvement réduit, hors ligne (y compris appli cible jamais ouverte : avis dans le tiroir), console propre.
- **En attente du test de Testeur QA.**
- Liens profonds (nouveau en 4.2.0) : `#/accueil`, `#/symptomes/<id>`, `#/remedes/<id>`, `#/references/<id>`… (`app/src/lib/routes.js`). En **Mode Combat** (ou en mode Enfant pour une fiche adulte), un élément caché s’ouvre en **fiche de lecture seule** dans le tiroir : l’onglet et les réglages enregistrés (`remedes-naturels-prefs-v1`) ne changent pas.
- Les données de `public/liens.json` sont incluses dans le paquet par un petit plugin de `vite.config.js` (`liensData`) : pas d’attente réseau avant le premier affichage.
- La 4.1.0 (fiche DMSO, branche `fiche-dmso`) n’est pas publiée ; cette version a donc pris le numéro 4.2.0.

## Code source (`app/`)

Appli Vite + React 19 + Tailwind CSS 4, en code lisible :

- `app/src/data/contenu.js` : tout le contenu (remèdes, plantes, recettes, symptômes, protocole, conseils…).
- `app/src/pages/` : les écrans (Accueil, Symptômes, Remèdes, Plantes, Recettes, Journal, Conseils).
- `app/src/combat/` : le Mode Combat (protocole de 3 jours, suivi matin et soir, « Quand arrêter et consulter », Kit Combat).
- `app/src/lib/suivi.js` : données du Suivi (une seule clé), migration, validation, export JSON/CSV.
- `app/src/lib/stockage.js` : préférences (localStorage).
- `app/src/lib/nav.js` : onglet courant et navigation.
- `app/src/fonts/` : polices Fraunces et Outfit hébergées avec l'appli (pas d'appel à Google Fonts) ;
  l’axe de graisse de Fraunces est limité aux graisses utilisées (560–650, italique 560) pour alléger les fichiers.
- `app/vite.config.js` : base `/combat-le-rhume/`, génération du service worker (`sw.js`, cache versionné par empreinte) et préchargement des polices.

## Déploiement : build commité à la racine

GitHub Pages sert la branche `main`, dossier racine (mode « legacy », sans Actions). Le site publié
(`index.html`, `assets/` aux noms hachés, `sw.js`, `manifest.webmanifest`, `icons/`, `404.html`, `.nojekyll`)
est donc le résultat du build, copié à la racine :

```sh
cd app
npm install
npm run dev            # développement local
npm run publish-site   # build + copie de app/dist vers la racine du dépôt
```

Ensuite, commiter les sources **et** les fichiers de la racine. Une fusion dans `main` met le site à jour.
Le cache hors ligne change automatiquement à chaque build (clé `clr-<empreinte>`).

L'ancien pipeline (rustines sur le bundle minifié d'origine : `tools/patch*.py`, `tools/build.sh`, `src/`)
a été remplacé par ces sources ; il reste consultable dans l'historique Git (avant la refonte v4).

## Données locales (localStorage)

| Clé | Contenu |
|---|---|
| `remedes-naturels-prefs-v1` | Adulte/Enfant, mode sombre, favoris, mode choisi, accueil vu, bannière masquée |
| `combat-le-rhume-suivi-v1` | Suivi unifié : `journal`, `checks` (matin/soir), `protocol`, `intakes`, `intervals`, `kit`, `reminders`, `history` |
| `remedes-naturels-journal-v1`, `combat-le-rhume-combat-v1` | Anciennes clés : lues une fois pour la migration, laissées en copie de secours, supprimées par « Tout effacer » |
