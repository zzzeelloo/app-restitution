import { describe, expect, it } from "vitest";
import { creerEntree, resumer, trierParDate, type EntreeHistorique } from "./historique";
import { nouvelleSession, type Session } from "./session";
import type { Sujet } from "./sujet";

const SUJET = {
  id: "infini",
  titre: "L'infini",
  domaine: "mathematiques",
  format: "notion",
  corrige: { points_cles: ["A", "B", "C", "D"] },
} as Sujet;

function sessionTerminee(modif: Partial<Session> = {}): Session {
  return {
    ...nouvelleSession(),
    phase: "bilan",
    sujetId: "infini",
    debut: 1000,
    recommencements: 1,
    pointsCoches: [0, 2],
    notesCriteres: { structure: 2, clarte: 1 },
    notes: "Cantor",
    ...modif,
  };
}

describe("creerEntree", () => {
  it("fige le score et recopie le sujet", () => {
    const entree = creerEntree(sessionTerminee(), SUJET, 5000, true);
    expect(entree).toMatchObject({
      id: "session-1000",
      terminee: 5000,
      titre: "L'infini",
      essais: 2,
      pointsCouverts: ["A", "C"],
      nombrePoints: 4,
      score: { pointsCles: 5, criteres: 3, total: 8 },
      notes: "Cantor",
      audio: true,
    });
  });

  it("l'id ne dépend que du début : terminer deux fois donne la même entrée", () => {
    const a = creerEntree(sessionTerminee(), SUJET, 5000, true);
    const b = creerEntree(sessionTerminee(), SUJET, 9000, true);
    expect(a.id).toBe(b.id);
  });

  it("ne garde le texte qu'en mode écrit", () => {
    const oral = creerEntree(sessionTerminee({ texteRestitution: "x" }), SUJET, 5000, false);
    expect(oral.texteRestitution).toBe("");
    const ecrit = creerEntree(
      sessionTerminee({ mode: "ecrit", texteRestitution: "Mon texte" }),
      SUJET,
      5000,
      false,
    );
    expect(ecrit.texteRestitution).toBe("Mon texte");
  });
});

const entree = (terminee: number, total: number) =>
  ({ terminee, score: { total } }) as EntreeHistorique;

describe("trierParDate", () => {
  it("met les plus récentes en premier, sans modifier la liste d'origine", () => {
    const liste = [entree(1, 5), entree(3, 5), entree(2, 5)];
    expect(trierParDate(liste).map((e) => e.terminee)).toEqual([3, 2, 1]);
    expect(liste.map((e) => e.terminee)).toEqual([1, 3, 2]);
  });
});

describe("resumer", () => {
  it("sans session, pas de moyenne", () => {
    expect(resumer([])).toEqual({ nombre: 0, moyenne: null, meilleur: null });
  });

  it("calcule la moyenne au dixième et le meilleur score", () => {
    expect(resumer([entree(1, 10), entree(2, 13), entree(3, 14)])).toEqual({
      nombre: 3,
      moyenne: 12.3,
      meilleur: 14,
    });
  });
});
