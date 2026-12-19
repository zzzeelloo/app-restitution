import { describe, expect, it } from "vitest";
import type { Passage } from "./passage";
import { calculerProgression } from "./progression";

function p(date: number, regard: 1 | 2 | 3 | 4 | 5 | null, couverts: number): Passage {
  return {
    id: `passage-${date}`,
    date,
    pointsCles: ["a", "b", "c", "d"],
    pointsCouverts: Array.from({ length: couverts }, (_, i) => i),
    stats: { mots: 300, motsParMinute: 150, parasites: 0, detailParasites: [] },
    revues: regard === null ? {} : { video: { notes: { regard }, commentaire: "", faite: date } },
  } as unknown as Passage;
}

describe("calculerProgression", () => {
  const courbes = calculerProgression([p(3, 4, 4), p(1, 2, 1), p(2, null, 2)]);
  const courbe = (id: string) => courbes.find((c) => c.id === id)!;

  it("range les points du plus ancien au plus récent", () => {
    expect(courbe("fond").points.map((x) => x.valeur)).toEqual([25, 50, 100]);
  });

  it("n'utilise que les passages notés pour un critère", () => {
    expect(courbe("regard").points.map((x) => x.valeur)).toEqual([2, 4]);
  });

  it("calcule la tendance (fin moins début)", () => {
    expect(courbe("regard").tendance).toBe(2);
    expect(courbe("fond").tendance).toBe(75);
  });

  it("pas de tendance avec un seul point", () => {
    expect(courbe("intonation").points).toEqual([]);
    expect(courbe("intonation").tendance).toBeNull();
  });
});
