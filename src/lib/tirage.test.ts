import { describe, expect, it } from "vitest";
import type { Format, Sujet } from "./sujet";
import { domainesDisponibles, filtrerSujets, SANS_FILTRE, tirerSujet } from "./tirage";

function sujet(id: string, domaine: string, format: Format): Sujet {
  return { id, domaine, format } as Sujet;
}

const CATALOGUE = [
  sujet("infini", "mathematiques", "notion"),
  sujet("entropie", "physique", "notion"),
  sujet("marie-curie", "physique", "personnage"),
  sujet("inflation", "economie", "notion"),
];

const ids = (sujets: Sujet[]) => sujets.map((s) => s.id);

describe("filtrerSujets", () => {
  it("sans filtre, garde tout", () => {
    expect(filtrerSujets(CATALOGUE, SANS_FILTRE)).toHaveLength(4);
  });

  it("filtre par domaine", () => {
    expect(ids(filtrerSujets(CATALOGUE, { domaine: "physique", format: null }))).toEqual([
      "entropie",
      "marie-curie",
    ]);
  });

  it("combine domaine et format", () => {
    const filtres = { domaine: "physique", format: "notion" as const };
    expect(ids(filtrerSujets(CATALOGUE, filtres))).toEqual(["entropie"]);
  });
});

describe("tirerSujet", () => {
  it("le hasard choisit l'indice parmi les candidats", () => {
    expect(tirerSujet(CATALOGUE, SANS_FILTRE, null, () => 0)?.id).toBe("infini");
    expect(tirerSujet(CATALOGUE, SANS_FILTRE, null, () => 0.99)?.id).toBe("inflation");
  });

  it("ne retombe jamais sur le sujet exclu", () => {
    const filtres = { domaine: "physique", format: null };
    for (const r of [0, 0.5, 0.99]) {
      expect(tirerSujet(CATALOGUE, filtres, "entropie", () => r)?.id).toBe("marie-curie");
    }
  });

  it("renvoie null quand aucun sujet ne correspond", () => {
    expect(tirerSujet(CATALOGUE, { domaine: "arts", format: null })).toBeNull();
  });

  it("renvoie null quand le seul candidat est exclu", () => {
    const filtres = { domaine: "mathematiques", format: null };
    expect(tirerSujet(CATALOGUE, filtres, "infini")).toBeNull();
  });
});

describe("domainesDisponibles", () => {
  it("liste chaque domaine une fois, trié", () => {
    expect(domainesDisponibles(CATALOGUE)).toEqual(["economie", "mathematiques", "physique"]);
  });
});
