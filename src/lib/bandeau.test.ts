import { describe, expect, it } from "vitest";
import {
  construireBande,
  ficheSousLeRepere,
  finDeBande,
  LONGUEUR_BANDE,
  planBandeau,
  POSITION_TIREE,
  positionFiche,
  RACCORD,
} from "./bandeau";
import { angleAuTemps, dureePlan } from "./roue";

const sujets = ["a", "b", "c", "d", "e"].map((id) => ({ id }));

/** Hasard reproductible : une suite fixe qui tourne en boucle. */
function suite(...valeurs: number[]) {
  let i = 0;
  return () => valeurs[i++ % valeurs.length];
}

describe("construireBande", () => {
  it("a la bonne longueur et le sujet tiré à sa place", () => {
    const bande = construireBande(sujets, sujets[3], [], suite(0.1, 0.5, 0.9));
    expect(bande).toHaveLength(LONGUEUR_BANDE);
    expect(bande[POSITION_TIREE].id).toBe("d");
  });

  it("commence par les fiches du raccord", () => {
    const raccord = [sujets[0], sujets[1], sujets[2]];
    const bande = construireBande(sujets, sujets[4], raccord, suite(0.3));
    expect(bande.slice(0, 3)).toEqual(raccord);
  });

  it("évite deux fiches identiques côte à côte", () => {
    // Un hasard qui voudrait toujours la même fiche.
    const bande = construireBande(sujets, sujets[0], [], () => 0);
    for (let i = 1; i < bande.length; i++) expect(bande[i].id).not.toBe(bande[i - 1].id);
  });

  it("marche avec un seul sujet", () => {
    const bande = construireBande([sujets[0]], sujets[0], [], suite(0.5));
    expect(bande.every((s) => s.id === "a")).toBe(true);
  });
});

describe("positions", () => {
  it("positionFiche et ficheSousLeRepere sont réciproques", () => {
    for (const i of [0, 7, POSITION_TIREE]) {
      expect(ficheSousLeRepere(positionFiche(i, 180), 180)).toBe(i);
      expect(ficheSousLeRepere(positionFiche(i, 180, 0.45), 180)).toBe(i);
      expect(ficheSousLeRepere(positionFiche(i, 180, -0.45), 180)).toBe(i);
    }
  });
});

describe("finDeBande", () => {
  it("garde deux fiches avant le sujet tiré", () => {
    const bande = construireBande(sujets, sujets[2], [], suite(0.2, 0.7));
    const { raccord, indice } = finDeBande(bande, POSITION_TIREE);
    expect(raccord).toHaveLength(RACCORD);
    expect(indice).toBe(2);
    expect(raccord[indice].id).toBe("c");
  });

  it("sujet tout au début : le raccord commence à 0", () => {
    const { indice } = finDeBande(sujets, 1);
    expect(indice).toBe(1);
  });
});

describe("planBandeau", () => {
  it("recule d'abord vers la droite, finit pile sur la fiche tirée", () => {
    const pas = 180;
    const depart = positionFiche(2, pas);
    const cible = positionFiche(POSITION_TIREE, pas);
    const plan = planBandeau(depart, cible, pas, 0.3);
    expect(angleAuTemps(plan, plan.dureeRecul)).toBeGreaterThan(depart);
    expect(angleAuTemps(plan, dureePlan(plan))).toBe(cible);
    // À la fin de la course, on est encore sur la bonne fiche, mais pas au centre.
    const finCourse = angleAuTemps(plan, plan.dureeRecul + plan.dureeCourse - 1);
    expect(ficheSousLeRepere(finCourse, pas)).toBe(POSITION_TIREE);
  });
});
