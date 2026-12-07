# Projet : app de recherche et restitution (sans IA)

## Le projet

Webapp grand public. L'utilisateur tire un sujet parmi une vingtaine de domaines (sciences, histoire, économie, arts, technologie, philosophie…), a 30 minutes pour faire ses recherches **sans IA**, puis restitue ce qu'il a appris à l'oral en 2 ou 5 minutes. Ensuite, il compare sa restitution à un corrigé et s'auto-évalue.

Objectif double : projet portfolio (code propre, déployé, testé) et vrai produit (trouver des utilisateurs).

Cadrage complet (écrans, catalogue de sujets, format JSON, grille, périmètre) :
https://claude.ai/artifact/BJC9oL2U52UiLkekUgZcDi

### Décisions V1
- Public : curieux, grand public.
- Sources : corpus intégré à chaque sujet (références libres de droits ou liens) + recherche libre « sur l'honneur ».
- Restitution : orale, enregistrée dans le navigateur, **sans correction automatique** (correction IA = V2). Repli en restitution écrite si le micro est refusé ou absent.
- Lancement : environ 50 sujets, 5 par domaine sur 10 domaines.
- Cinq formats de sujet : question, notion, comment ça marche, personnage, événement. Le format « débat » du cadrage est **retiré** (2026-12-03) : l'app sert à restituer, pas à débattre.
- Format JSON : le corrigé a la même forme pour tous les sujets, une seule liste `points_cles`, sans listes « pour / contre ».
- Les « concepts à restituer » sont des sujets au format `notion` (pas de type à part) : le catalogue doit en contenir beaucoup.
- Hébergement : Vercel (déploiement à chaque push). Dépôt GitHub public.
- Navigation : une seule page `/session`, l'écran affiché dépend de la phase (machine à états). Pas d'URL par écran.
- Notes : bloc-notes pendant la recherche, **toujours visibles pendant la restitution**. L'app recommande de prendre des notes sur papier (on retient mieux en écrivant).
- Responsive : l'interface doit bien marcher sur mobile et sur ordinateur.
- On suit les étapes de réalisation **dans l'ordre** (l'audio avant le tirage).
- Tirage (étape 5, revu à l'étape 7) : une roue avec les sujets des domaines choisis (plus de filtre par format). Changement de sujet (décidé le 2026-12-03) : **un seul** par session, **pendant les 10 premières minutes** de recherche ; le chrono repart à 30:00 et le bloc-notes est vidé. Dans la machine à états : événement `CHANGER_SUJET`, ignoré hors de ces conditions ; l'état garde « changement utilisé ».
- Git : une branche et une PR par étape (`etape-N-…`).

### Stack V1
- Next.js + React + TypeScript, Tailwind CSS, export statique (`output: 'export'`).
- Sujets en fichiers JSON dans `sujets/`, validés par un schéma Zod au build.
- Tout tourne dans le navigateur : pas de serveur, pas de comptes.
- Micro : `getUserMedia` + `MediaRecorder`. Stockage : `localStorage` (session en cours, réglages) et IndexedDB via `idb-keyval` (audio, historique).
- Hébergement : Vercel ou GitHub Pages. Tests : Vitest (logique), Playwright (parcours complet).

### Principes d'implémentation déjà établis
- L'écran est une fonction de l'état. On stocke l'état **minimal** ; tout ce qui se calcule est dérivé (temps restant, score, références du sujet).
- État d'une session : phase, sujet, relance utilisée, durée de restitution, mode (oral/écrit), heure de fin du chrono, notes de recherche, enregistrement (ou texte), points cochés et notes des critères.
- Chrono : un callback régulier dit *quand* vérifier, l'heure de fin stockée dit *où on en est*. Jamais de compteur décrémenté, jamais de boucle bloquante.
- La session est sauvegardée dans `localStorage` pour survivre à un rechargement. Le score est calculé pendant la session et figé seulement dans l'historique.
- Le micro est demandé dès le début de la session. Gérer séparément « refusé » et « pas de micro ».

## Mode de travail (important)

L'utilisateur, Zackarya, vient de l'école 42 (C, C++, un peu de Python ; projets ft_irc, cub3D, so_long, pipex). Il découvre le développement web.

**Depuis le 2026-12-03 : on développe en se formant.** Claude écrit le code, mais **explique à chaque étape ce qu'il fait et pourquoi** (le choix, l'alternative écartée, ce que ça change pour la suite).

- Expliquer les concepts avec des analogies tirées du C et de ses projets (ex. : boucle d'événements ≈ `poll()` dans ft_irc ; rendu React ≈ redessiner la scène depuis l'état dans cub3D).
- Avancer par petites étapes vérifiables ; à la fin de chacune, résumer ce qui a été fait.
- **Aucune question de cours ni de vérification de ses connaissances.** Poser les questions **avant** d'implémenter, et seulement sur les choix de structure du projet (format, organisation, outils) ; ensuite, exécuter.
- S'il veut écrire une partie lui-même, le laisser faire : relire son code, signaler ce qui cloche et pourquoi, sans le réécrire.
- Toujours répondre en français.

## Avancement du parcours

1. Comment marche le web (DNS, HTTP, requêtes, SPA) — **fait**
2. JavaScript vu depuis le C (un seul thread, boucle d'événements, callbacks, promesses, async/await) — **fait**
3. React (écran = fonction de l'état, composants, état minimal vs valeurs dérivées) — **fait**
Le parcours théorique est mis en pause au profit du développement : les notions 4 à 8 seront vues au moment où le code en a besoin.

4. Machine à états de la session — **codée** (`src/lib/session.ts`) ; notes d'origine : il doit lister les événements et écrire la table « dans *état*, si *événement*, alors *nouvel état* » pour les phases Tirage, Recherche, Restitution, Bilan. Point à lui faire découvrir ensuite : le double déclenchement (fin du chrono et clic sur « Je suis prêt » presque en même temps), que la machine à états règle en ignorant les transitions invalides.
5. Le temps et le chrono
6. Les API du navigateur (micro, permissions)
7. Le stockage local
8. Le build et le déploiement

## Étapes de réalisation
1. Rédiger 6 sujets JSON (chaque format au moins une fois, 6 domaines différents) pour tester le format. — **fait** (dossier `sujets/`, 10 sujets dont 5 notions)
2. Monter le projet (Next.js, TypeScript, Tailwind), le dépôt GitHub et le déploiement automatique. — **fait** (dépôt https://github.com/zzzeelloo/app-restitution, site https://app-restitution-tau.vercel.app, déployé à chaque push sur `main`)
3. Boucle de base : écrans Recherche, Restitution, Bilan avec un sujet en dur. — **fait** (branche `etape-3-boucle-de-base`) : logique pure dans `src/lib/` (machine à états `session.ts`, `chrono.ts`, `score.ts`, `stockage.ts`) testée avec Vitest (`npm test`), écrans dans `src/components/session/`, CI GitHub Actions (lint, tests, build).
4. Enregistrement audio et réécoute. — **fait** (branche `etape-4-audio`). Décisions : test du micro avec jauge au lancement ; à la fin de la recherche, phase **Préparation** puis bouton « Je commence » (chrono + enregistrement) ; **3 restitutions max** (2 recommencements, `MAX_RECOMMENCEMENTS`) ; écran **Réécoute** avant le corrigé ; micro coupé hors restitution ; un enregistrement par essai dans IndexedDB (`src/lib/audio.ts`) ; rechargement pendant un enregistrement = événement `INTERRUPTION` (compte comme un essai). Phases : lancement → recherche → preparation → restitution → reecoute → bilan.
5. Fichiers de sujets, Accueil et tirage. — **fait** (branche `etape-5-tirage`). Décisions : catalogue lu et validé **au build** (schéma Zod dans `src/lib/sujet.ts`, lecture `src/lib/catalogue.ts`, appelée par les pages ; Zod n'est pas envoyé au navigateur, `FORMATS` est dans `formats.ts` pour ça) ; un test Vitest valide aussi le vrai dossier `sujets/` ; nouvelle phase **tirage** avant lancement (filtres domaine/format, **re-tirage libre avant le chrono**, « Choisir ce sujet », retour possible depuis lancement) ; le hasard reste hors de la machine à états (`tirage.ts`, l'id tiré arrive dans l'événement `TIRER` / `CHANGER_SUJET`) ; changement de sujet = **nouveau tirage avec les mêmes filtres**, sans retomber sur le sujet actuel ; « 10 premières minutes » dérivé de l'heure de fin (pas de champ en plus) ; sauvegarde passée en `v3`. Phases : tirage → lancement → recherche → preparation → restitution → reecoute → bilan.
6. Historique, score, README. — **fait** (branche `etape-6-historique`). Décisions : bouton **« Terminer et enregistrer »** au bilan (le bilan reste modifiable jusque-là) ; une entrée d'historique est une **photo** de la session (titre, points couverts en texte, score détaillé figé, notes, texte écrit) créée par `creerEntree` (`src/lib/historique.ts`, pur et testé) ; id = `session-<debut>` (champ `debut` ajouté à la session, fixé par `DEMARRER`) donc enregistrer deux fois ne crée pas de doublon ; on garde **l'audio du dernier essai** de chaque session ; stockage `src/lib/stockage-historique.ts` dans deux bases IndexedDB (entrées / audio, pour lister sans charger les fichiers) ; page **`/historique`** (stats, cartes dépliables, audio chargé à l'ouverture, « Effacer l'historique ») ; après « Terminer », on arrive sur `/historique#session-…` avec la session ouverte ; lecteur générique `src/components/LecteurAudio.tsx` ; sauvegarde de session en `v4` ; **README en anglais**.
7. Identité visuelle et roue de tirage. — **fait** (branche `etape-7-design`), demandé par l'utilisateur avant les tests. Décisions : le site s'appelle **Culturizz** (jeu de mot avec « culturise ») ; charte d'un kit fourni (palette papier/encre + rouge signal, bleu électrique, vert document, gris photocopie ; polices Space Grotesk, Cormorant Garamond, IBM Plex Mono ; boutons rectangulaires, annotations rouges, grain papier), tokens dans `globals.css` (`@theme`), classes `.btn`, `.carte`, `.surtitre`, `.meta`, `.lien`, `.champ`, `.option`, `.annotation` ; plus de thème sombre ; **une couleur par domaine** tirée de la charte (`src/lib/couleurs.ts`, contraste ≥ 4,5:1 vérifié par un test) ; tirage par **roue** contenant tous les sujets des domaines choisis (`Roue.tsx`, géométrie pure `src/lib/roue.ts`) ; titres sur les parts jusqu'à 16 sujets, numéro de dossier au-delà ; **filtre par domaines multiples, plus de filtre par format** (`Filtres = { domaines: string[] }`, vide = tous) ; sauvegarde en `v5`. Les noms internes (clés `restitution:…`, bases IndexedDB, dépôt) ne changent pas pour ne pas perdre l'historique.
8. Catalogue, puis tests avec 3 à 5 personnes. — **catalogue fait** (branche `etape-8-sujets`) : 210 sujets, 20 par domaine sur 10 domaines (physique, biologie, mathematiques, informatique, histoire, economie, geographie, psychologie, philosophie, arts) + les 10 d'origine ; liste validée dans `docs/propositions-sujets.md` ; références Wikipédia (CC BY-SA) vérifiées par `npm run liens` (`scripts/verifier-liens.mjs`, argument optionnel = un domaine) ; le domaine `actualite` est vide (nucleaire déplacé en physique), son libellé et sa couleur restent dans le code. Reste : tests avec 3 à 5 personnes. Tirage revu (branche `etape-8-tirage`, en essai) : deux modes au choix, bascule « Roue / Défilement » gardée dans `localStorage` (`restitution:reglage:tirage`) ; roue agrandie (jusqu'à 680 px) avec titres jusqu'à 24 parts, numéros jusqu'à 48, noms des domaines au-delà, et un lecteur en direct du sujet sous l'aiguille ; défilement = rangée de fiches sous un repère fixe (logique pure `src/lib/bandeau.ts`, moteur `moteurBandeau.ts`, même `Plan` que la roue). L'utilisateur choisira le mode à garder. Même branche : logo (`public/logo-culturizz*.webp`, en-tête + grand logo en fond derrière le titre de l'accueil) et banque visuelle originale (10 illustrations générées pour le projet, en WebP dans `public/visuels/`, registre `src/lib/visuels.ts`, composants `Collage` et `Fond` dans `src/components/Illustration.tsx`, bords déchirés `.dechire-haut/.dechire-bas`) ; crédits dans `docs/credits-visuels.md` + `.csv`. Ces visuels ne doivent jamais être présentés comme des archives authentiques. Ressources externes (Unsplash, Commons…) : aucune pour l'instant, à ajouter seulement après vérification de licence.
9. Publication sur le portfolio.
