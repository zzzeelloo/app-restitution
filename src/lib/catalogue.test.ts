import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { chargerCatalogue } from "./catalogue";

describe("le vrai catalogue (dossier sujets/)", () => {
  // Ce test valide les fichiers du dépôt : un sujet mal écrit fait échouer la CI.
  it("est valide", () => {
    const sujets = chargerCatalogue();
    expect(sujets.length).toBeGreaterThan(0);
  });
});

/** Crée un dossier temporaire sujets/<domaine>/<fichier> avec le contenu donné. */
function dossierAvec(fichiers: Record<string, unknown>): string {
  const racine = mkdtempSync(path.join(tmpdir(), "sujets-"));
  for (const [chemin, contenu] of Object.entries(fichiers)) {
    mkdirSync(path.join(racine, path.dirname(chemin)), { recursive: true });
    const texte = typeof contenu === "string" ? contenu : JSON.stringify(contenu);
    writeFileSync(path.join(racine, chemin), texte);
  }
  return racine;
}

const VALIDE = {
  id: "refrigerateur",
  domaine: "maison",
  niveau: "moyen",
  titre: "Comment un frigo produit du froid",
  consigne: "Expliquez.",
  fiche: { points_cles: ["a", "b", "c", "d"], notions: ["n"], pieges: [] },
  references: [{ titre: "Wikipédia", url: "https://fr.wikipedia.org/wiki/R%C3%A9frig%C3%A9rateur" }],
};

describe("chargerCatalogue", () => {
  it("lit un sujet valide", () => {
    const racine = dossierAvec({ "maison/refrigerateur.json": VALIDE });
    expect(chargerCatalogue(racine).map((s) => s.id)).toEqual(["refrigerateur"]);
  });

  it("refuse un niveau inconnu", () => {
    const racine = dossierAvec({ "maison/refrigerateur.json": { ...VALIDE, niveau: "facile" } });
    expect(() => chargerCatalogue(racine)).toThrow(/niveau/);
  });

  it("refuse une fiche avec moins de 4 points clés", () => {
    const fiche = { ...VALIDE.fiche, points_cles: ["a", "b", "c"] };
    const racine = dossierAvec({ "maison/refrigerateur.json": { ...VALIDE, fiche } });
    expect(() => chargerCatalogue(racine)).toThrow(/points_cles/);
  });

  it("refuse un champ en trop (faute de frappe)", () => {
    const racine = dossierAvec({ "maison/refrigerateur.json": { ...VALIDE, titr: "x" } });
    expect(() => chargerCatalogue(racine)).toThrow(/titr/);
  });

  it("refuse un id différent du nom de fichier", () => {
    const racine = dossierAvec({ "maison/autre.json": VALIDE });
    expect(() => chargerCatalogue(racine)).toThrow(/attendu "autre"/);
  });

  it("refuse un domaine différent du dossier", () => {
    const racine = dossierAvec({ "energie/refrigerateur.json": VALIDE });
    expect(() => chargerCatalogue(racine)).toThrow(/attendu "energie"/);
  });

  it("refuse un JSON illisible", () => {
    const racine = dossierAvec({ "maison/refrigerateur.json": "{ pas du json" });
    expect(() => chargerCatalogue(racine)).toThrow(/JSON illisible/);
  });

  it("liste toutes les erreurs d'un coup", () => {
    const racine = dossierAvec({
      "energie/eolienne.json": { ...VALIDE, id: "eolienne", domaine: "energie", titre: "" },
      "maison/refrigerateur.json": { ...VALIDE, niveau: 7 },
    });
    expect(() => chargerCatalogue(racine)).toThrow(/titre[\s\S]*niveau/);
  });
});

describe("le vrai catalogue, contenu", () => {
  it("a 50 sujets, chacun avec au moins 4 points clés", () => {
    const sujets = chargerCatalogue();
    expect(sujets).toHaveLength(50);
    for (const sujet of sujets) expect(sujet.fiche.points_cles.length).toBeGreaterThanOrEqual(4);
  });
});
