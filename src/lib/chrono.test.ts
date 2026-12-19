import { describe, expect, it } from "vitest";
import { formaterAttente, formaterDuree, HEURE_MS, MINUTE_MS, tempsRestant } from "./chrono";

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
    expect(formaterDuree(30 * MINUTE_MS)).toBe("30:00");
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

describe("formaterAttente", () => {
  it("affiche les heures et les minutes", () => {
    expect(formaterAttente(23 * HEURE_MS + 5 * MINUTE_MS)).toBe("23 h 05");
  });

  it("affiche les minutes seules sous une heure, arrondies au-dessus", () => {
    expect(formaterAttente(11 * MINUTE_MS + 1)).toBe("12 min");
  });

  it("dit « moins d'une minute » quand c'est fini", () => {
    expect(formaterAttente(0)).toBe("moins d'une minute");
  });
});
