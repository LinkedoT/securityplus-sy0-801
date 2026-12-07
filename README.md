# Security+ SY0-801 — Plateforme d'apprentissage Windows

Application de bureau **100 % hors ligne** couvrant l'intégralité des **27 objectifs officiels** de la certification CompTIA Security+ SY0-801 V8 (document v2.0, ©2025).

## Versions disponibles

- **Windows** : exécutable portable `release/SecurityPlus-SY0-801-Portable-0.1.0.exe`.
- **Android** : projet Capacitor dans `android/` et APK debug `android/app/build/outputs/apk/debug/app-debug.apk` (4,5 Mo, API 24+,arme APK universel). L'interface React est **la même base de code** — aucune application séparée.

## Lancer l'application

- **Exécutable portable** : `release/SecurityPlus-SY0-801-Portable-0.1.0.exe` (~106 Mo, aucun installateur, droits utilisateur suffisants).
- Le premier lancement peut être retardé de quelques secondes par l'analyse antivirus de Windows.
- **Depuis les sources** : `npm install` → `npm run build` → `npm start`
- **Mode développement** : `npm run dev` puis `SP801_DEV=1 npm start`
- **Reconstruire l'exe** : `npm run dist`
- **Android** :
  ```powershell
  npm run android:sync      # build web + copie des assets dans android/
  cd android; .\gradlew.bat assembleDebug
  ```
  APK généré dans `android/app/build/outputs/apk/debug/app-debug.apk`.
  Prérequis : JDK 17+ et SDK Android avec plateforme API 36 (le projet utilise `compileSdk 36`, `targetSdk 35`, `minSdk 24`).`local.properties` (non versionné) doit contenir `sdk.dir`.
  Installation : `adb install android/app/build/outputs/apk/debug/app-debug.apk`.
  Ouvrir le projet natif dans Android Studio : `npm run android:open`.

## Contenu livré

| Élément | Quantité |
|---|---|
| Objectifs officiels couverts | **27 / 27** (5 domaines, 716 sous-thèmes) |
| Leçons structurées | **64** |
| Flashcards (répétition espacée Leitner, 5 boîtes) | **520** |
| Quiz corrigés avec explication et source | **27** (6 questions chacun) |
| Exercices pratiques (PBQ : classement, ordre, association, tableau, calcul) | **28** |
| Scénarios d'évaluation à 3 niveaux de décision | **27** |
| Schémas interactifs SVG (Explorer / Quiz / Ordre) | **92** — au moins un dans chacune des 64 leçons, deux dans 28 d'entre elles ; bouton **Agrandir** pour un affichage plein écran |
| Simulations animées (TLS, crypto, attaque réseau, OSI, Zero Trust, RTO/RPO, IR, IAM) | **8** |

Chaque notion est rattachée à une **référence réelle** (livre, chapitre, page) ou, lorsqu'aucun des quatre livres ne la contient, au **référentiel officiel** avec un badge explicite « Hors livres ». Aucune attribution mensongère.

## Organisation du programme

- **Modules thématiques** : chaque objectif est découpé en 2–3 modules (titre court, objectif d'apprentissage, durée, notions), visibles dans sa fiche et dans le lecteur.
- **Dashboard en galerie de cartes** : un domaine = une carte avec aperçu, progression et accès direct au parcours ; boutons « Carte du programme » et « Toutes les notions ».
- **Carte du programme** : mind map zoomable et déplaçable (27 objectifs, 5 domaines, progression en couleur), toucher un nœud pour l'ouvrir.
- **Deck de notions** : 100 cartes filtrables par statut (à apprendre / à revoir / maîtrisées), par type (schéma / simulation) et triables, avec mini-aperçu.
- **Récapitulatif de module** : points clés et liste des notions, accessible depuis la fiche objectif et automatiquement à la fin d'un module.
- **Liens transversaux « Voir aussi »** : chaque notion propose 3 notions reliées par mots-clés, pour créer des connexions entre concepts.
- **Parcours vertical** : vue alternative à la carte mentale, en cinq jalons dépliables avec objectifs et progression.
- **Minimap de position** dans chaque notion : `D1 › 1.1 › M2 › N3`, chaque niveau cliquable.
- **Lien partageable** : bouton « Copier le lien » sur chaque notion (avec fallback presse-papiers).

## Optimisations complémentaires

- **Bouton « Suivant »** dans la barre supérieure : saute directement à la première notion jamais étudiée.
- **Onglets de domaines `D1`–`D5`** dans chaque fiche objectif, pour changer de domaine sans menu.
- **Favoris épinglés** (☆) et **historique « Retour à… »** des 5 dernières notions, dans le menu.
- **Navigation clavier** : `1/2/3` pour Visuel/Explication/Quiz, `J/K` ou flèches pour changer de notion.
- **Schémas en mode examen** : les étiquettes sont masquées, on touche une zone pour révéler le composant (correction immédiate).
- **Termes officiels surlignés** dans les explications : un toucher ouvre une mini-fiche définition + exemple + lien vers la notion (acronymes inclus).
- **Progression segmentée** par leçons / quiz / exercices / scénarios dans la fiche objectif.
- **Cartes de vocabulaire** (3–5 mots-clés) en fin d'explication.
- **Encadré « Pourquoi c'est à l'examen »** avec la référence `SY0-801 §X.Y` en haut de chaque notion.
- **Taille de police réglable** : boutons A− / A+ dans la barre supérieure (Windows) et dans le menu hamburger (Android), quatre paliers (Compact 0,9 · Confort 1 · Large 1,15 · Très large 1,3), sauvegardés dans `sp801-font`. Seuls les textes sont mis à l'échelle via `--font-scale`, pas les schémas ni les cibles tactiles.

## Examen blanc et remédiation

- **Simulateur d'examen** : 90 questions tirées de la banque officielle et réparties selon les poids des domaines, 90 minutes avec compte à rebours, grille de navigation et marquage des questions, score sur 900 (seuil 750), rapport par domaine et liste des questions à revoir.
- **Analyse des erreurs** : chaque mauvaise réponse (quiz ou examen) crée une fiche avec la question, la réponse attendue et un bouton « Revoir la notion » qui ouvre directement la notion et son schéma. Filtres Quiz / Examen.
- **Comparateurs interactifs** : cinq comparaisons « A vs B » (symétrique/asymétrique, site chaud/froid, DAC/MAC, scan authentifié/non, boîte blanche/noire) avec révélation progressive, conclusion et question de vérification.

## Parcours simplifié

- **Mode « Débutant » par défaut** : un seul chemin, un gros bouton « Continuer ». La carte, la timeline, le deck et les favoris sont regroupés derrière « Explorer tout le programme ».
- **Écran « Aujourd'hui »** : une seule notion à faire, une phrase de progression humaine (« Vous avez compris 12 notions sur 100… ») et un objectif de la semaine sur 5 notions.
- **Orientation en 3 écrans au premier lancement** : fonctionnement, date d'examen et rythme (douce / régulière / intensive), puis plan de la semaine.
- **Langage d'étapes** : « Étape 1/3 · Fondations », « Étape 2/3 · Construire et protéger », « Étape 3/3 · Piloter ». Les codes D1–D5 et 1.1 restent en sous-titre.
- **Interrupteur Débutant / Explorateur** dans le menu (rail Windows et tiroir Android).
- **Tutoriel contextuel** : trois astuces discrètes à la première notion (schéma, mots-clés, quiz), puis plus jamais affichées.
- **Vue « Les trois étapes »** regroupant les cinq domaines en trois phases lisibles.

## Révision espacée et rappel actif

- **Plan de révision jusqu'à l'examen** : à partir de la date saisie, les notions à découvrir sont réparties selon le rythme choisi ; les notions terminées et les erreurs reviennent automatiquement à J+1, J+3 et J+7. Vue agenda par semaine, accessible en permanence depuis le menu, l'écran « Aujourd'hui » et le tableau de bord. Ouvrir un élément depuis le plan marque la révision comme faite et relance le cycle.
- **Reprise exacte de la notion** : l'onglet actif (Visuel / Explication / Quiz), la réponse donnée au quiz et l'état du rappel sont mémorisés par notion. L'écran « Aujourd'hui » affiche « Reprise à l'étape 3 · Quiz » et le bouton devient « Reprendre ».
- **Rappel actif avant révélation** : l'étape 2 commence par la question clé de la notion, sans explication. On répond mentalement ou à voix haute, puis on révèle le cours. Un bouton « Rejouer le rappel » permet de recommencer. Aucun contenu nouveau : la question provient du quiz ou de la vérification déjà présents dans la notion.

## Micro-cours interactif (format par défaut)

Chaque notion, pour tout le programme, est désormais une suite de micro-écrans : **une courte explication qui tient sur un écran Android → un exercice interactif → une explication → un exercice…**, jusqu'à la notion suivante.

- Les explications sont découpées automatiquement en blocs courts (au plus ~320 caractères) à partir des leçons officielles : aucun contenu n'est réécrit ni inventé.
- Cinq formats d'exercices interactifs, tous générés depuis les données existantes : **QCM à une réponse**, **plusieurs réponses**, **mise en correspondance**, **toucher la bonne zone du schéma**, **remettre des étapes dans l'ordre**, plus un **appariage de vocabulaire bilingue** (terme officiel ↔ traduction).
- Correction immédiate avec l'explication d'origine, bouton « Réessayer » puis « Continuer ».
- Navigation au doigt (glisser) et au clavier (`←` / `→`), barre de progression « Micro-étape x/y », position mémorisée par notion.
- Bouton **« Vue classique »** pour revenir à l'ancien format Visuel / Explication / Quiz, et **« Micro-cours »** pour repasser au nouveau format.

## Réduction de la charge cognitive

- **Session 10 minutes** : exactement 2 explications courtes et 2 exercices, une seule action par écran, sans décision de navigation. Accessible depuis « Aujourd'hui », le plan de révision et le menu.
- **Une seule action évidente par écran** en mode Débutant : les commandes secondaires (favori, vue classique, retour, précédent, « passer », « réessayer ») sont regroupées dans un menu « ⋯ Outils » ; le mode Explorateur conserve l'accès direct à tout.
- **Manipulation tactile** : les étapes placées dans le bon ordre peuvent être **glissées pour être réordonnées** au doigt ou à la souris (un simple toucher les retire).

## Parcours en chapitres (remplace l'explorateur)

- **Tout le cours est en sessions de 10 minutes** : chaque notion = une session de 4 micro-écrans (2 explications courtes + 2 exercices).
- **Enchaînement automatique** : on commence par le premier chapitre, on enchaîne les sessions sans décision à prendre, puis on termine par le **QCM du chapitre** (questions officielles, une par écran, correction immédiate et score). Le chapitre suivant s'ouvre ensuite directement.
- **Mode explorateur masqué** : plus de carte, timeline, deck ni menu de domaines. L'information reste consultable « au cas où » via le bouton **« 🔍 Chercher une info »** présent dans les sessions, les quiz et l'examen blanc — il ouvre la recherche hors ligne (contenu, domaines, session, plan, examen, erreurs).
- Le menu ne conserve que trois entrées : **Aujourd'hui**, **Session 10 min**, **Plan de révision** — plus la taille de police.
- **Curseur de session unique** : les 100 sessions du programme sont numérotées et suivies dans le même compteur, que l'on passe par « Session 10 min » ou par le parcours en chapitres. Une session terminée ouvre automatiquement la suivante ; le chapitre enchaîne ensuite son QCM final, puis le chapitre suivant. La position est sauvegardée et restaurée au lancement.

## Refonte « session first »

- **Ouverture = une seule action** : l'accueil affiche directement « ▶ Reprendre ma session », la session courante, sa position dans la file et la suivante.
- **Lecteur plein écran** : en session, plus de barre supérieure, de menu ni d'onglets — uniquement la carte et une action.
- **Transition automatique** : écran de fin de session avec la session suivante et un compte à rebours de 5 secondes (bouton pour passer immédiatement).
- **File visible** : « Session x/N · Chapitre y · Suite : … » en permanence.
- **Sessions de révision intégrées** : les erreurs de quiz/examen deviennent des sessions du même format, ajoutées à la file après les sessions de cours.
- **Rendez-vous local** : date d'examen, jours restants et révisions prêtes affichés à l'ouverture, sans notification système.
- **Durée adaptable** : 5 / 10 / 15 minutes ; le nombre de micro-étapes par session s'ajuste et la file se recalcule.
- **Rotation des formats** : la session alterne QCM, choix multiple, appariement, zone à toucher et remise en ordre.
- **Aide sans quitter la session** : « Chercher une info » ouvre un tiroir coulissant par-dessus la carte ; la réponse en cours reste intacte. Glisser depuis le bord gauche ouvre le même tiroir.
- **Feuille de chapitre imprimable** : après le QCM final, bouton « Imprimer ma fiche » (notions, vocabulaire, référence `SY0-801 §X.Y`), impression A4 hors ligne.
- **Historique sobre** : activités par date, sans série ni record.
- **Navigation à trois gestes** : glisser = étape suivante, bord gauche = recherche, un seul bouton = action. Trois onglets en bas (Accueil, Session, Recherche).

## Apprentissage visuel — schéma → explication → quiz

Aucune gamification : pas de XP, niveaux, badges, mascotte, sons ni récompenses. Chaque notion est une petite leçon autonome en trois étapes :

1. **Visuel** : schéma interactif ou simulation, agrandissable.
2. **Explication** : texte court, mots-clés mis en évidence, exemples concrets et références sources.
3. **Quiz** : QCM avec correction immédiate et explication, rejouable autant de fois que nécessaire.

La notion est marquée comme étudiée quand vous passez à la suivante ; vous pouvez la revoir à tout moment. Le tableau de bord liste les notions étudiées et celles restant à apprendre, avec reprise exacte là où vous vous êtes arrêté.

## Expérience d'apprentissage interactive

- **Tableau de bord épuré** : progression pédagogique globale, cinq domaines officiels cliquables, notions étudiées / restantes, reprise de cours.
- **Lecteur de notion** : trois onglets Visuel / Explication / Quiz, navigation intuitive, compatibles souris et tactile.
- **Lecteur de leçon par étapes** : chaque leçon reste consultable en lecture continue avec ses schémas, simulations et vérifications.
- **Simulations animées** : échange TLS, symétrique vs asymétrique, attaque réseau, couches OSI, composants Zero Trust, RTO/RPO, cycle de réponse à incident, cycle IAM. Chaque simulation se joue étape par étape et se termine par une question de compréhension avec explication immédiate.
- **Feedback pédagogique** : toute réponse incorrecte est expliquée ; les notions mal maîtrisées (quiz < 70 % ou cartes avec ≥ 3 échecs) remontent automatiquement dans « À faire ensuite ».
- **Déblocage progressif** : le premier objectif de chaque domaine est ouvert ; les suivants s'ouvrent à 35 % de progression sur l'objectif précédent, avec possibilité d'ouverture manuelle.
- **Évaluation de fin d'objectif** : quiz corrigé, exercice pratique et scénario, reliés depuis la fiche objectif.
- **Adaptatif et tactile** : mise en page responsive, cibles tactiles larges, navigation souris ou toucher. La couche d'interface React est séparée de la logique (`lib/`) et des données (`content/`) pour une réutilisation ultérieure sur Android via Capacitor/WebView — une seule base de code, pas deux applications.

## Interface et design

- Thème **sombre véritable** par défaut (fond noir `#000`, surfaces gris neutre), accents cyan/bleu sobres.
- Thème clair **blanc cassé chaud** (`#f7f4ee`), textes encre brune à fort contraste.
- **Bouton clair/sombre** dans la barre supérieure (préférence conservée localement). Typographies et couleurs de texte revisées pour une lisibilité optimale dans les deux modes.
- **Navigation adaptative** : barre latérale complète sur Windows, rétractable en rail d'icônes (préférence sauvegardée) ; **menu hamburger** avec tiroir coulissant et voile de fond sur Android/mobile. Le bouton Android ferme d'abord le mode focus, puis le menu, puis la recherche.
- **Fil d'Ariane compact** sur mobile : seuls les deux derniers niveaux sont affichés, précédés de « … », avec troncature par ellipsis — plus de chevauchement lors des navigations profondes.
- **Schémas adaptés à Android** : sur écran étroit, chaque schéma est rendu comme une colonne de cartes tactiles (étapes reliées, explications au toucher) et chaque matrice comme une liste de lignes dépliables — **aucun défilement horizontal**. Sur Windows, le SVG interactif agrandissable est conservé.
- **Barre d'onglets basse sur Android** : Accueil / Domaines / Recherche / Progression, accessible au pouce.
- **Palette de commandes enrichie** : `Ctrl+K` (ou `/`) ouvre recherche + actions rapides (reprise, domaines, flashcards, progression, mode focus, bascule de thème).
- **Swipe entre notions** sur tactile et flèches ← → sur ordinateur ; indice affiché sous la leçon.
- **Mode focus** : masque la navigation pendant une notion ; sortie par bouton flottant, Échap ou bouton Retour Android.
- Icône Windows personnalisée (bouclier dégradé) intégrée à l'exécutable.
- Tableau de bord avec poids officiels des domaines (16 / 24 / 19 / 27 / 14 %) et progression pondérée.
- Navigation par domaine et objectif, recherche plein texte (`Ctrl+K`), glossaire bilingue, suivi de progression.
- Progression sauvegardée localement ; export/import JSON via le menu **Fichier**.

## Structure du code

```
src/content/objectives.json        # Les 27 objectifs officiels et leurs sous-thèmes
src/content/lessons/*.json         # 64 leçons (blocs typés)
src/content/flashcards/*.json      # 27 decks
src/content/quizzes/*.json         # 27 quiz
src/content/pbqs/*.json            # 28 exercices pratiques
src/content/scenarios/*.json       # 27 scénarios
src/content/diagrams.json          # Schémas du prototype initial
src/content/diagrams-extra/*.json  # Schémas des objectifs de production
src/content/diagrams-extra/        # Schémas interactifs par objectif et par lot
src/content/simulations.json       # 8 simulations animées
tools/insert_diagrams.py           # Insertion et validation des schémas dans les leçons
src/engines/                       # Moteurs de rendu leçons, schémas, simulations, lecteur par étapes
src/routes/                        # Écrans (dashboard, objectif, leçon, quiz, lab, scénario…)
src/lib/notions.ts                 # Découpage des leçons en notions (visuel → explication → quiz)
src/routes/VisualLesson.tsx        # Leçon visuelle autonome
src/lib/learning.ts                # Insights pédagogiques (recommandations, déblocage)
src/lib/platform.ts                # Détection Capacitor + stockage natif (Preferences)
capacitor.config.ts                # Configuration Android (appId, webDir)
android/                           # Projet natif Android généré par Capacitor
src/lib/                           # Chargement du contenu, progression, recherche, routeur
electron/                          # Processus principal Electron (fenêtre, menu, sauvegarde)
build/icon.ico                     # Icône Windows
tools/integrate.py                 # Validation et intégration des contenus
docs/CONTENT_SPEC.md               # Spécification de contenu
```

Ajouter ou corriger un objectif = modifier ses fichiers JSON puis lancer `python tools/integrate.py`. **Aucune modification du code n'est nécessaire.**

## Vérifications effectuées

- `python tools/integrate.py` : 27/27 objectifs complets, **0 problème** de référence.
- `npm run typecheck` : OK · `npm run build` : OK · `npm run dist` : OK.
- Version de production testée dans un navigateur : tableau de bord, leçons (domaines 1, 2, 4, 5), scénario 3.1, exercice 4.8, quiz 5.5, flashcards, progression — **aucune erreur console**.
- Exécutable lancé avec succès : fenêtre « Security+ SY0-801 — Plateforme d'apprentissage ».

## Pagination des sources

- *SOC Analyst Notes* : page PDF = page du livre.
- *11 Strategies of a World-Class SOC* (Knerler, Parker & Zimmerman, MITRE, 2ᵉ éd. 2022) : page imprimée = page PDF − 20.
- *Defensive Security Handbook* (Brotherston & Berlin, O'Reilly, 2017) : page imprimée = page PDF − 22.
- *Networking Fundamentals for SOC Analyst* (CyberSecXperts, OCR) : page PDF.
