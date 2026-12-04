// Grille d'auto-évaluation du cadrage : score sur 20 =
//   10 points pour les points clés couverts + 5 critères notés de 0 à 2.

export const CRITERES = [
  {
    id: "comprehension",
    nom: "Compréhension du sujet",
    niveaux: ["Hors sujet", "Sujet traité en partie", "Enjeu expliqué dès le début"],
  },
  {
    id: "notions",
    nom: "Notions et références",
    niveaux: ["Aucune", "Citées sans être expliquées", "Citées et utilisées dans l'argument"],
  },
  {
    id: "structure",
    nom: "Structure",
    niveaux: ["Enchaînement d'idées", "Plan reconnaissable", "Intro, 2 ou 3 idées, conclusion"],
  },
  {
    id: "exemples",
    nom: "Exemples",
    niveaux: ["Aucun", "Un exemple générique", "Un exemple précis et pertinent"],
  },
  {
    id: "clarte",
    nom: "Clarté et temps",
    niveaux: ["Confus ou très hors temps", "Quelques hésitations", "Clair et dans le temps imparti"],
  },
] as const;

export type CritereId = (typeof CRITERES)[number]["id"];
export type Note = 0 | 1 | 2;
/** Un critère absent n'a pas encore été noté. */
export type NotesCriteres = Partial<Record<CritereId, Note>>;

/** Points clés : 10 × (cochés ÷ total), arrondi à l'unité. */
export function scorePointsCles(coches: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((10 * coches) / total);
}

/** Somme des critères notés (un critère non noté compte 0). Sur 10. */
export function scoreCriteres(notes: NotesCriteres): number {
  return CRITERES.reduce((somme, critere) => somme + (notes[critere.id] ?? 0), 0);
}

export type DetailScore = {
  /** Sur 10. */
  pointsCles: number;
  /** Sur 10. */
  criteres: number;
  /** Sur 20. */
  total: number;
};

/**
 * Score détaillé d'une session. Les indices cochés au-delà du nombre de points
 * clés sont ignorés (le corrigé a pu changer depuis la sauvegarde).
 */
export function detailScore(
  pointsCoches: readonly number[],
  nombrePoints: number,
  notes: NotesCriteres,
): DetailScore {
  const coches = pointsCoches.filter((i) => i < nombrePoints).length;
  const pointsCles = scorePointsCles(coches, nombrePoints);
  const criteres = scoreCriteres(notes);
  return { pointsCles, criteres, total: pointsCles + criteres };
}
