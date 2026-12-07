import { describe, expect, it } from "vitest";
import {
  cheminPart,
  normaliser,
  numeroDossier,
  partSousLePointeur,
  rotationCible,
  tronquer,
} from "./roue";

describe("rotationCible", () => {
  it("amène la part visée sous le pointeur, quel que soit le départ", () => {
    for (const depart of [0, 37, 359, 1000, -45]) {
      for (const indice of [0, 3, 9]) {
        const fin = rotationCible(depart, indice, 10, 5);
        expect(partSousLePointeur(fin, 10)).toBe(indice);
      }
    }
  });

  it("ne recule jamais et ajoute les tours demandés", () => {
    const fin = rotationCible(100, 2, 8, 5);
    expect(fin).toBeGreaterThanOrEqual(100 + 5 * 360);
    expect(fin).toBeLessThan(100 + 6 * 360);
  });

  it("le décalage reste dans la part", () => {
    for (const decalage of [-0.45, 0, 0.45]) {
      expect(partSousLePointeur(rotationCible(0, 4, 6, 0, decalage), 6)).toBe(4);
    }
  });

  it("sans tours, place la part au milieu sous le pointeur", () => {
    // 4 parts de 90° : la part 1 a son milieu à 135°, il faut tourner de -135 ≡ 225.
    expect(rotationCible(0, 1, 4, 0)).toBe(225);
  });
});

describe("normaliser", () => {
  it("ramène dans [0, 360)", () => {
    expect(normaliser(-90)).toBe(270);
    expect(normaliser(720)).toBe(0);
  });
});

describe("cheminPart", () => {
  it("un quart de roue part du haut vers la droite", () => {
    expect(cheminPart(0, 4, 100)).toBe("M 0 0 L 0 -100 A 100 100 0 0 1 100 0 Z");
  });

  it("une seule part dessine un disque", () => {
    expect(cheminPart(0, 1, 50)).not.toContain("L");
  });
});

describe("étiquettes", () => {
  it("numéro de dossier sur trois chiffres", () => {
    expect(numeroDossier(7)).toBe("007");
  });

  it("tronque les titres trop longs", () => {
    expect(tronquer("Court", 10)).toBe("Court");
    expect(tronquer("La chute du mur de Berlin", 12)).toBe("La chute du…");
  });
});
