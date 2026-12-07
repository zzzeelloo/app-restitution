import { describe, expect, it } from "vitest";
import { genererEclats } from "./eclats";

describe("genererEclats", () => {
  it("produit le nombre demandé, avec les couleurs données", () => {
    const eclats = genererEclats(20, ["#000", "#fff"]);
    expect(eclats).toHaveLength(20);
    for (const e of eclats) expect(["#000", "#fff"]).toContain(e.couleur);
  });

  it("les éclats montent d'abord puis retombent", () => {
    for (const r of [0, 0.5, 0.999]) {
      const [e] = genererEclats(1, ["#000"], () => r);
      expect(e.monte).toBeLessThan(0);
      expect(e.tombe).toBeGreaterThan(0);
    }
  });

  it("est reproductible avec le même hasard", () => {
    const hasard = () => 0.3;
    expect(genererEclats(3, ["#000"], hasard)).toEqual(genererEclats(3, ["#000"], hasard));
  });
});
