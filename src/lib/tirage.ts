// Tirage au sort d'un sujet, avec filtres optionnels.
//
// Le hasard est injecté (`aleatoire`, par défaut Math.random) : en test, on passe
// une fonction qui renvoie une valeur fixe et le résultat devient prévisible.
// La machine à états, elle, ne tire jamais au sort : elle reçoit l'id déjà tiré
// dans l'événement, ce qui la garde pure.

import type { Format, Sujet } from "./sujet";

/** `null` = pas de filtre sur ce critère. */
export type Filtres = { domaine: string | null; format: Format | null };

export const SANS_FILTRE: Filtres = { domaine: null, format: null };

export function filtrerSujets(sujets: readonly Sujet[], filtres: Filtres): Sujet[] {
  return sujets.filter(
    (s) =>
      (filtres.domaine === null || s.domaine === filtres.domaine) &&
      (filtres.format === null || s.format === filtres.format),
  );
}

/**
 * Tire un sujet au hasard parmi ceux qui passent les filtres, sauf `exclu`
 * (le sujet actuel, pour ne pas retomber dessus). Renvoie null s'il n'y en a aucun.
 */
export function tirerSujet(
  sujets: readonly Sujet[],
  filtres: Filtres,
  exclu: string | null = null,
  aleatoire: () => number = Math.random,
): Sujet | null {
  const candidats = filtrerSujets(sujets, filtres).filter((s) => s.id !== exclu);
  if (candidats.length === 0) return null;
  return candidats[Math.floor(aleatoire() * candidats.length)];
}

/** Domaines présents dans le catalogue, triés : ce sont les choix du filtre. */
export function domainesDisponibles(sujets: readonly Sujet[]): string[] {
  return [...new Set(sujets.map((s) => s.domaine))].sort();
}
