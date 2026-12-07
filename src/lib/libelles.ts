// Noms affichés pour les domaines et les formats (les fichiers utilisent des identifiants).

import type { Format } from "./sujet";

export const LIBELLES_FORMAT: Record<Format, string> = {
  question: "Question",
  notion: "Notion",
  "comment-ca-marche": "Comment ça marche",
  personnage: "Personnage",
  evenement: "Événement",
};

export const LIBELLES_DOMAINE: Record<string, string> = {
  actualite: "Actualité",
  arts: "Arts",
  biologie: "Biologie",
  economie: "Économie",
  geographie: "Géographie",
  histoire: "Histoire",
  informatique: "Informatique",
  litterature: "Littérature",
  mathematiques: "Mathématiques",
  philosophie: "Philosophie",
  physique: "Physique",
  psychologie: "Psychologie",
  technologie: "Technologie",
};

/** Un domaine absent de la table s'affiche quand même : « mon-domaine » → « Mon domaine ». */
export function libelleDomaine(domaine: string): string {
  const connu = LIBELLES_DOMAINE[domaine];
  if (connu) return connu;
  const mots = domaine.replaceAll("-", " ");
  return mots.charAt(0).toUpperCase() + mots.slice(1);
}
