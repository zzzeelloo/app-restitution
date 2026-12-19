// Série de jours : combien de jours d'affilée on a pratiqué, jusqu'à aujourd'hui.
// Un jour compte s'il y a eu au moins une explication enregistrée ou une étape
// de revue validée. La série tient encore si on n'a rien fait aujourd'hui mais
// qu'on a pratiqué hier : on a jusqu'à minuit pour la prolonger.
//
// Les jours sont ceux du fuseau de l'appareil (l'heure locale), pas l'UTC.

import type { Passage } from "./passage";

/** « 2026-12-18 » pour une heure donnée, en heure locale. */
export function cleJour(ms: number): string {
  const d = new Date(ms);
  const mois = String(d.getMonth() + 1).padStart(2, "0");
  const jour = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mois}-${jour}`;
}

/** La veille, en heure locale (setDate gère les changements d'heure et de mois). */
function veille(ms: number): number {
  const d = new Date(ms);
  d.setDate(d.getDate() - 1);
  return d.getTime();
}

/** Toutes les heures d'activité d'une liste de passages. */
export function activites(passages: readonly Passage[]): number[] {
  return passages.flatMap((p) => [
    p.date,
    ...Object.values(p.revues).flatMap((r) => (r ? [r.faite] : [])),
  ]);
}

export type Serie = {
  jours: number;
  /** A-t-on déjà pratiqué aujourd'hui ? Sinon, la série est à prolonger avant minuit. */
  aujourdhui: boolean;
  record: number;
};

export function calculerSerie(heures: readonly number[], maintenant: number): Serie {
  const jours = new Set(heures.map(cleJour));
  const aujourdhui = jours.has(cleJour(maintenant));

  let curseur = aujourdhui ? maintenant : veille(maintenant);
  let serie = 0;
  while (jours.has(cleJour(curseur))) {
    serie += 1;
    curseur = veille(curseur);
  }

  // Record : la plus longue suite de jours consécutifs.
  const tries = [...jours].sort();
  let record = 0;
  let courant = 0;
  let precedent: string | null = null;
  for (const jour of tries) {
    const [a, m, j] = jour.split("-").map(Number);
    const hier = cleJour(veille(new Date(a, m - 1, j, 12).getTime()));
    courant = precedent === hier ? courant + 1 : 1;
    record = Math.max(record, courant);
    precedent = jour;
  }

  return { jours: serie, aujourdhui, record };
}
