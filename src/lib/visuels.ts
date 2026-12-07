// Banque visuelle de Culturizz : les illustrations originales, créées pour le
// projet (voir docs/credits-visuels.md). Ce sont des collages et des mises en
// scène, pas des documents d'archive : les textes alternatifs le disent.
//
// Un seul registre pour tout le site : chaque image a sa taille réelle (pour
// réserver la place avant le chargement, sans décalage de la page) et son alt.

export type Visuel = {
  src: string;
  largeur: number;
  hauteur: number;
  /** Vide pour une image purement décorative (fond, texture). */
  alt: string;
};

const v = (nom: string, largeur: number, hauteur: number, alt = ""): Visuel => ({
  src: `/visuels/${nom}.webp`,
  largeur,
  hauteur,
  alt,
});

export const VISUELS = {
  fondArchives: v("fond-papier-archives", 1672, 941),
  colonne: v(
    "colonne",
    1400,
    788,
    "Illustration en collage : un chapiteau de colonne antique traversé d'une bande de papier rouge déchiré.",
  ),
  collageHeritage: v(
    "collage-heritage",
    900,
    507,
    "Illustration en collage : buste antique, galerie de musée, globe, livre ouvert et pellicule.",
  ),
  salleLecture: v(
    "salle-lecture",
    900,
    507,
    "Illustration : une salle de lecture avec des documents étalés sur une grande table.",
  ),
  bureauRecherche: v(
    "bureau-recherche",
    900,
    507,
    "Illustration : un bureau de recherche avec des photos, un carnet, une loupe et un appareil photo.",
  ),
  dossierArchives: v(
    "dossier-archives",
    1400,
    788,
    "Illustration : un dossier vert fermé par une ficelle, avec un tampon rouge et des photos.",
  ),
  fondVert: v("fond-collage-vert", 1672, 941),
  fondVertRouge: v("fond-papier-vert-rouge", 1672, 941),
  textureAbstraite: v("texture-abstraite", 1672, 941),
  rosace: v(
    "rosace",
    900,
    600,
    "Illustration : une roue découpée en fragments — bibliothèque, statue, globe, pellicule.",
  ),
} as const satisfies Record<string, Visuel>;
