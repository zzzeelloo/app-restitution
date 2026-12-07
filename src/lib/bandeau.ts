// Tirage « bandeau » : une rangée de fiches défile sous un repère fixe, ralentit,
// et s'arrête sur le sujet tiré. Du calcul pur, sans React ni DOM.
//
// Repère : x est le décalage horizontal de la rangée, en pixels. La fiche `i`
// a son centre à (i + 0.5) × pas + x par rapport au repère. Pour amener la
// fiche `i` sous le repère, il faut donc x = -(i + 0.5) × pas.
//
// La trajectoire réutilise le Plan de la roue (élan, course, dépassement,
// retour) : c'est le même mouvement, sur une droite au lieu d'un cercle.

import type { Plan } from "./roue";

/** Nombre de fiches dans la rangée. */
export const LONGUEUR_BANDE = 72;
/** Place du sujet tiré dans la rangée : assez loin pour un long défilement. */
export const POSITION_TIREE = 62;
/** Fiches gardées de la rangée précédente au début de la suivante. */
export const RACCORD = 5;

/** Décalage qui amène le centre de la fiche `indice` (plus `decalage` fiche) sous le repère. */
export function positionFiche(indice: number, pas: number, decalage = 0): number {
  return -(indice + 0.5 + decalage) * pas;
}

/** La fiche qui est sous le repère pour un décalage donné. */
export function ficheSousLeRepere(x: number, pas: number): number {
  return Math.floor(-x / pas);
}

/**
 * Construit une rangée : d'abord les fiches `raccord` (celles qu'on voit déjà,
 * pour que le nouveau défilement parte sans saut), puis des sujets au hasard,
 * le sujet tiré à POSITION_TIREE. On évite deux fiches identiques côte à côte
 * quand il y a le choix.
 */
export function construireBande<T extends { id: string }>(
  sujets: readonly T[],
  tire: T,
  raccord: readonly T[] = [],
  aleatoire: () => number = Math.random,
): T[] {
  const bande: T[] = raccord.slice(0, RACCORD);
  while (bande.length < LONGUEUR_BANDE) {
    if (bande.length === POSITION_TIREE) {
      bande.push(tire);
      continue;
    }
    const voisins = [bande.at(-1)?.id, bande.length + 1 === POSITION_TIREE ? tire.id : undefined];
    const choix = sujets.length > 2 ? sujets.filter((s) => !voisins.includes(s.id)) : sujets;
    bande.push(choix[Math.floor(aleatoire() * choix.length)]);
  }
  return bande;
}

/**
 * Les fiches visibles autour du sujet tiré (deux avant, deux après), à reprendre
 * au début de la rangée suivante. `indice` : la place du sujet tiré dans ce raccord.
 */
export function finDeBande<T>(
  bande: readonly T[],
  indiceTire: number,
): { raccord: T[]; indice: number } {
  const debut = Math.max(0, indiceTire - 2);
  const raccord = bande.slice(debut, debut + RACCORD);
  return { raccord, indice: indiceTire - debut };
}

/**
 * Plan d'un défilement : petit recul (la main qui arme), longue course qui
 * ralentit et s'arrête un peu à côté du centre de la fiche (`decalage`, en
 * fraction de fiche), puis glissement doux jusqu'au centre.
 */
export function planBandeau(depart: number, cible: number, pas: number, decalage: number): Plan {
  return {
    depart,
    cible,
    recul: -pas * 0.18,
    dureeRecul: 320,
    dureeCourse: 5600,
    depassement: -decalage * pas,
    dureeRetour: 520,
  };
}
