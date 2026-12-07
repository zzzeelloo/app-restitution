// Tirage au sort d'un sujet, avec un filtre optionnel par domaines.
//
// Le hasard est injecté (`aleatoire`, par défaut Math.random) : en test, on passe
// une fonction qui renvoie une valeur fixe et le résultat devient prévisible.
// La machine à états, elle, ne tire jamais au sort : elle reçoit l'id déjà tiré
// dans l'événement, ce qui la garde pure.

import type { Sujet } from "./sujet";

/** Domaines mis dans la roue. Liste vide = tous les domaines. */
export type Filtres = { domaines: string[] };

export const SANS_FILTRE: Filtres = { domaines: [] };

/**
 * Les sujets qui passent le filtre, rangés par domaine puis par id : c'est
 * l'ordre des parts de la roue (les sujets d'un même domaine sont côte à côte).
 */
export function filtrerSujets(sujets: readonly Sujet[], filtres: Filtres): Sujet[] {
  return sujets
    .filter((s) => filtres.domaines.length === 0 || filtres.domaines.includes(s.domaine))
    .sort((a, b) => a.domaine.localeCompare(b.domaine) || a.id.localeCompare(b.id));
}

/**
 * Tire un sujet au hasard parmi ceux qui passent le filtre, sauf `exclu`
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

/** Coche ou décoche un domaine. */
export function basculerDomaine(filtres: Filtres, domaine: string): Filtres {
  const domaines = filtres.domaines.includes(domaine)
    ? filtres.domaines.filter((d) => d !== domaine)
    : [...filtres.domaines, domaine].sort();
  return { domaines };
}
