import { describe, expect, it } from "vitest";
import { DUREE_RECHERCHE_MS, formaterDuree, tempsRestant } from "./chrono";

describe("tempsRestant", () => {
  it("renvoie l'écart entre la fin et maintenant", () => {
    expect(tempsRestant(10_000, 4_000)).toBe(6_000);
  });

  it("ne devient jamais négatif une fois la fin dépassée", () => {
    expect(tempsRestant(10_000, 15_000)).toBe(0);
  });
});

describe("formaterDuree", () => {
  it("affiche 30 minutes en 30:00", () => {
    expect(formaterDuree(DUREE_RECHERCHE_MS)).toBe("30:00");
  });

  it("complète avec des zéros", () => {
    expect(formaterDuree(61_000)).toBe("01:01");
    expect(formaterDuree(0)).toBe("00:00");
  });

  it("arrondit à la seconde supérieure", () => {
    expect(formaterDuree(59_001)).toBe("01:00");
    expect(formaterDuree(400)).toBe("00:01");
  });
});
