import { describe, expect, it } from "vitest";
import { scoreCriteres, scorePointsCles, scoreTotal } from "./score";

describe("scorePointsCles", () => {
  it("donne 10 × cochés ÷ total, arrondi", () => {
    expect(scorePointsCles(3, 5)).toBe(6);
    expect(scorePointsCles(2, 3)).toBe(7);
    expect(scorePointsCles(5, 5)).toBe(10);
  });

  it("vaut 0 si le corrigé n'a aucun point (pas de division par zéro)", () => {
    expect(scorePointsCles(0, 0)).toBe(0);
  });
});

describe("scoreCriteres", () => {
  it("additionne les critères notés, les autres comptent 0", () => {
    expect(scoreCriteres({})).toBe(0);
    expect(scoreCriteres({ comprehension: 2, clarte: 1 })).toBe(3);
  });

  it("vaut 10 quand tout est au maximum", () => {
    expect(
      scoreCriteres({ comprehension: 2, notions: 2, structure: 2, exemples: 2, clarte: 2 }),
    ).toBe(10);
  });
});

describe("scoreTotal", () => {
  it("combine les deux parties sur 20", () => {
    expect(scoreTotal(3, 5, { comprehension: 2, structure: 1 })).toBe(9);
  });
});
