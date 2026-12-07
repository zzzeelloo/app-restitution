import { describe, expect, it } from "vitest";
import {
  angleAuTemps,
  cheminPart,
  dureePlan,
  groupesDomaines,
  modeEtiquettes,
  pasRessort,
  planLancer,
  ressortAuRepos,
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

  it("en sens inverse, recule et tombe quand même sur la bonne part", () => {
    for (const depart of [0, 37, -500]) {
      const fin = rotationCible(depart, 2, 7, 4, 0, -1);
      expect(fin).toBeLessThanOrEqual(depart - 4 * 360);
      expect(partSousLePointeur(fin, 7)).toBe(2);
    }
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

describe("angleAuTemps", () => {
  const plan = planLancer(10, 2000, 10, null);

  it("part du départ et finit exactement sur la cible", () => {
    expect(angleAuTemps(plan, 0)).toBe(10);
    expect(angleAuTemps(plan, dureePlan(plan))).toBe(2000);
    expect(angleAuTemps(plan, dureePlan(plan) + 500)).toBe(2000);
  });

  it("recule d'abord (élan), puis dépasse un peu la cible avant d'y revenir", () => {
    expect(angleAuTemps(plan, plan.dureeRecul)).toBeLessThan(10);
    expect(angleAuTemps(plan, plan.dureeRecul + plan.dureeCourse)).toBeGreaterThan(2000);
  });

  it("ne saute jamais : deux images proches donnent des angles proches", () => {
    let precedent = angleAuTemps(plan, 0);
    for (let t = 16; t <= dureePlan(plan); t += 16) {
      const angle = angleAuTemps(plan, t);
      expect(Math.abs(angle - precedent)).toBeLessThan(60);
      precedent = angle;
    }
  });
});

describe("planLancer à la main", () => {
  it("démarre à la vitesse du geste (si la durée n'est pas bornée)", () => {
    const vitesse = 1.2; // degrés par milliseconde
    const plan = planLancer(0, 1500, 10, vitesse);
    expect(plan.recul).toBe(0);
    const vitesseInitiale = (angleAuTemps(plan, 1) - angleAuTemps(plan, 0)) / 1;
    expect(vitesseInitiale).toBeCloseTo(vitesse, 1);
  });
});

describe("pasRessort", () => {
  it("une pichenette fait bouger l'aiguille, qui revient au repos", () => {
    let etat = pasRessort({ angle: 0, vitesse: 0 }, 1 / 60, -400);
    expect(etat.angle).toBeLessThan(0);
    for (let i = 0; i < 120; i++) etat = pasRessort(etat, 1 / 60);
    expect(ressortAuRepos(etat)).toBe(true);
  });
});

describe("modeEtiquettes et groupesDomaines", () => {
  it("titres, puis numéros, puis domaines quand la roue se remplit", () => {
    expect(modeEtiquettes(12)).toBe("titres");
    expect(modeEtiquettes(24)).toBe("titres");
    expect(modeEtiquettes(40)).toBe("numeros");
    expect(modeEtiquettes(210)).toBe("domaines");
  });

  it("regroupe les parts consécutives d'un même domaine", () => {
    const parts = ["arts", "arts", "biologie", "economie", "economie", "economie"].map(
      (domaine) => ({ domaine }),
    );
    expect(groupesDomaines(parts)).toEqual([
      { domaine: "arts", debut: 0, nombre: 2 },
      { domaine: "biologie", debut: 2, nombre: 1 },
      { domaine: "economie", debut: 3, nombre: 3 },
    ]);
  });
});
