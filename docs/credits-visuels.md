# Crédits des visuels

Registre des images utilisées sur le site. Toute nouvelle image y est ajoutée
**avant** d'être publiée : source, auteur, licence, date, modifications.

## Logo

| Fichier | Origine | Modifications |
|---|---|---|
| `public/logo-culturizz.webp`, `public/logo-culturizz-petit.webp` | Logo fourni par le porteur du projet (2026-12-07) | Marges transparentes rognées, converti en WebP (1400 px et 420 px de large) |

## Banque visuelle originale (01–10)

Créations originales générées pour l'identité visuelle de Culturizz (banque
« CULTURIZZ — Banque de 20 visuels », reçue le 2026-12-07). Ce sont des
illustrations et des collages : **elles ne doivent jamais être présentées comme
des documents historiques authentiques**. Les textes alternatifs du site
(`src/lib/visuels.ts`) les décrivent comme des illustrations.

Modifications pour toutes : redimensionnées et converties en WebP (qualité 72)
pour alléger les pages.

| N° | Fichier source | Fichier du site | Utilisé sur |
|---|---|---|---|
| 01 | `01_fond_papier_archives.png` | `public/visuels/fond-papier-archives.webp` | Accueil : fond du titre |
| 02 | `02_colonne_architecture_collage.png` | `public/visuels/colonne.webp` | Accueil : « Le principe » |
| 03 | `03_collage_heritage_culturel.png` | `public/visuels/collage-heritage.webp` | Accueil : étape 3 |
| 04 | `04_salle_lecture_archives.png` | `public/visuels/salle-lecture.webp` | Accueil : étape 2 ; historique vide |
| 05 | `05_bureau_recherche.png` | `public/visuels/bureau-recherche.webp` | Session : écran « Avant de commencer » |
| 06 | `06_dossier_archivistique.png` | `public/visuels/dossier-archives.webp` | Accueil : étape 4 ; historique |
| 07 | `07_fond_collage_vert.png` | `public/visuels/fond-collage-vert.webp` | Accueil : bande « Les domaines » |
| 08 | `08_fond_site_papier.png` | `public/visuels/fond-papier-vert-rouge.webp` | Pied de page (toutes les pages) |
| 09 | `09_texture_abstraite.png` | `public/visuels/texture-abstraite.webp` | Accueil : bande finale |
| 10 | `10_fond_papier_fibres.png` | `public/visuels/rosace.webp` | Accueil : étape 1 |

## Ressources externes (11–20)

**Aucune n'est utilisée pour l'instant.** Les pistes de la banque (Unsplash,
Pexels, Wikimedia Commons, Smithsonian Open Access, Rijksmuseum, Openverse)
désignent des recherches, pas des fichiers : chaque image doit être choisie à la
main et sa licence vérifiée sur sa page source avant d'être ajoutée.

Pour en ajouter une : compléter une ligne de
[`credits-visuels.csv`](credits-visuels.csv) (créateur, URL de la page source,
licence, date de téléchargement, modifications), puis l'ajouter ici et dans
`src/lib/visuels.ts`.
