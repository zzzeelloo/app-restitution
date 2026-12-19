// Les trois niveaux de difficulté et le temps de parole qui va avec.
// Dans un fichier sans Zod : les écrans en ont besoin sans embarquer le schéma.
//
// Le temps cible n'est pas écrit dans les fichiers de sujets : il se déduit du
// niveau (une seule source de vérité, comme une valeur dérivée de l'état).

export const NIVEAUX = ["simple", "moyen", "expert"] as const;
export type Niveau = (typeof NIVEAUX)[number];

/** Temps de parole visé, en minutes. */
export const DUREE_CIBLE: Record<Niveau, 2 | 3 | 5> = { simple: 2, moyen: 3, expert: 5 };

export const LIBELLES_NIVEAU: Record<Niveau, string> = {
  simple: "Simple",
  moyen: "Moyen",
  expert: "Expert",
};
