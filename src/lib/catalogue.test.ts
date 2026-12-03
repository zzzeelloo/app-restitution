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
  id: "infini",
  famille: "sciences",
  domaine: "mathematiques",
  format: "notion",
  titre: "L'infini",
  consigne: "Expliquez.",
  niveau: 2,
  references: [{ titre: "Wikipédia", url: "https://fr.wikipedia.org/wiki/Infini", licence: "CC BY-SA", a_lire: "Tout" }],
  corrige: { points_cles: ["a", "b", "c"], notions: ["n"], pieges: [], pour_aller_plus_loin: [] },
};

describe("chargerCatalogue", () => {
  it("lit un sujet valide", () => {
    const racine = dossierAvec({ "mathematiques/infini.json": VALIDE });
    expect(chargerCatalogue(racine).map((s) => s.id)).toEqual(["infini"]);
  });

  it("refuse un format inconnu", () => {
    const racine = dossierAvec({ "mathematiques/infini.json": { ...VALIDE, format: "debat" } });
    expect(() => chargerCatalogue(racine)).toThrow(/format/);
  });

  it("refuse un champ en trop (faute de frappe)", () => {
    const racine = dossierAvec({ "mathematiques/infini.json": { ...VALIDE, titr: "x" } });
    expect(() => chargerCatalogue(racine)).toThrow(/titr/);
  });

  it("refuse un id différent du nom de fichier", () => {
    const racine = dossierAvec({ "mathematiques/autre.json": VALIDE });
    expect(() => chargerCatalogue(racine)).toThrow(/attendu "autre"/);
  });

  it("refuse un domaine différent du dossier", () => {
    const racine = dossierAvec({ "physique/infini.json": VALIDE });
    expect(() => chargerCatalogue(racine)).toThrow(/attendu "physique"/);
  });

  it("refuse un JSON illisible", () => {
    const racine = dossierAvec({ "mathematiques/infini.json": "{ pas du json" });
    expect(() => chargerCatalogue(racine)).toThrow(/JSON illisible/);
  });

  it("liste toutes les erreurs d'un coup", () => {
    const racine = dossierAvec({
      "mathematiques/infini.json": { ...VALIDE, niveau: 7 },
      "physique/entropie.json": { ...VALIDE, id: "entropie", domaine: "physique", references: [] },
    });
    expect(() => chargerCatalogue(racine)).toThrow(/niveau[\s\S]*references/);
  });
});
