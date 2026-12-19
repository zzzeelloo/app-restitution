// Progression : l'évolution de chaque critère au fil des passages revus.

import { TOUS_LES_CRITERES, type EtapeRevue } from "./grilles";
import { pourcentageFond, type Passage } from "./passage";

export type Point = { date: number; valeur: number };

export type Courbe = {
  id: string;
  nom: string;
  etape: EtapeRevue | "fond" | "debit";
  /** Du plus ancien au plus récent. */
  points: Point[];
  /** Différence entre la moyenne des 3 derniers points et celle des 3 premiers ; null sous 2 points. */
  tendance: number | null;
};

function tendance(points: readonly Point[]): number | null {
  if (points.length < 2) return null;
  const n = Math.min(3, Math.floor(points.length / 2));
  const moyenne = (liste: readonly Point[]) => liste.reduce((s, p) => s + p.valeur, 0) / liste.length;
  const ecart = moyenne(points.slice(-n)) - moyenne(points.slice(0, n));
  return Math.round(ecart * 10) / 10;
}

function courbe(id: string, nom: string, etape: Courbe["etape"], points: Point[]): Courbe {
  return { id, nom, etape, points, tendance: tendance(points) };
}

export function calculerProgression(passages: readonly Passage[]): Courbe[] {
  const chrono = [...passages].sort((a, b) => a.date - b.date);

  const criteres = TOUS_LES_CRITERES.map((critere) =>
    courbe(
      critere.id,
      critere.nom,
      critere.etape,
      chrono.flatMap((p) => {
        const note = p.revues[critere.etape]?.notes[critere.id];
        return note === undefined ? [] : [{ date: p.date, valeur: note }];
      }),
    ),
  );

  const fond = courbe(
    "fond",
    "Points clés couverts (%)",
    "fond",
    chrono.map((p) => ({ date: p.date, valeur: pourcentageFond(p) })),
  );

  const debit = courbe(
    "debit",
    "Mots par minute",
    "debit",
    chrono.flatMap((p) =>
      p.stats.motsParMinute === null || p.stats.mots === 0
        ? []
        : [{ date: p.date, valeur: p.stats.motsParMinute }],
    ),
  );

  return [fond, debit, ...criteres];
}
