import { describe, expect, it } from "vitest";
import type { Format, Sujet } from "./sujet";
import {
  basculerDomaine,
  domainesDisponibles,
  filtrerSujets,
  SANS_FILTRE,
  tirerSujet,
} from "./tirage";

function sujet(id: string, domaine: string, format: Format = "notion"): Sujet {
  return { id, domaine, format } as Sujet;
}

const CATALOGUE = [
  sujet("infini", "mathematiques"),
  sujet("marie-curie", "physique", "personnage"),
  sujet("entropie", "physique"),
  sujet("inflation", "economie"),
];

const ids = (sujets: Sujet[]) => sujets.map((s) => s.id);

describe("filtrerSujets", () => {
  it("sans filtre, garde tout, rangé par domaine puis par id", () => {
    expect(ids(filtrerSujets(CATALOGUE, SANS_FILTRE))).toEqual([
      "inflation",
      "infini",
      "entropie",
      "marie-curie",
    ]);
  });

  it("garde les sujets des domaines choisis", () => {
    const filtres = { domaines: ["physique", "economie"] };
    expect(ids(filtrerSujets(CATALOGUE, filtres))).toEqual(["inflation", "entropie", "marie-curie"]);
  });
});

describe("tirerSujet", () => {
  it("le hasard choisit l'indice parmi les candidats", () => {
    expect(tirerSujet(CATALOGUE, SANS_FILTRE, null, () => 0)?.id).toBe("inflation");
    expect(tirerSujet(CATALOGUE, SANS_FILTRE, null, () => 0.99)?.id).toBe("marie-curie");
  });

  it("ne retombe jamais sur le sujet exclu", () => {
    const filtres = { domaines: ["physique"] };
    for (const r of [0, 0.5, 0.99]) {
      expect(tirerSujet(CATALOGUE, filtres, "entropie", () => r)?.id).toBe("marie-curie");
    }
  });

  it("renvoie null quand aucun sujet ne correspond", () => {
    expect(tirerSujet(CATALOGUE, { domaines: ["arts"] })).toBeNull();
  });

  it("renvoie null quand le seul candidat est exclu", () => {
    expect(tirerSujet(CATALOGUE, { domaines: ["mathematiques"] }, "infini")).toBeNull();
  });
});

describe("domainesDisponibles", () => {
  it("liste chaque domaine une fois, trié", () => {
    expect(domainesDisponibles(CATALOGUE)).toEqual(["economie", "mathematiques", "physique"]);
  });
});

describe("basculerDomaine", () => {
  it("ajoute un domaine (liste triée) puis le retire", () => {
    const avec = basculerDomaine({ domaines: ["physique"] }, "arts");
    expect(avec.domaines).toEqual(["arts", "physique"]);
    expect(basculerDomaine(avec, "physique").domaines).toEqual(["arts"]);
  });
});
