import { describe, expect, it } from "vitest";
import { analyser, appreciationDebit, compterMots, segmenter } from "./transcription";

describe("segmenter", () => {
  it("isole les mots parasites", () => {
    expect(segmenter("euh le frigo du coup refroidit")).toEqual([
      { texte: "euh", parasite: true },
      { texte: " le frigo ", parasite: false },
      { texte: "du coup", parasite: true },
      { texte: " refroidit", parasite: false },
    ]);
  });

  it("ne reconnaît que des mots entiers", () => {
    const texte = "engendrer un bénévolat stylé";
    expect(segmenter(texte)).toEqual([{ texte, parasite: false }]);
  });

  it("ignore la casse et accepte l'apostrophe typographique", () => {
    const parasites = segmenter("En fait, c’est-à-dire que Voilà.").filter((s) => s.parasite);
    expect(parasites.map((s) => s.texte)).toEqual(["En fait", "c’est-à-dire", "Voilà"]);
  });

  it("un texte vide donne une liste vide", () => {
    expect(segmenter("")).toEqual([]);
  });
});

describe("compterMots", () => {
  it("compte les mots, avec les mots composés et les élisions comme un seul mot", () => {
    expect(compterMots("L'air chaud, c'est-à-dire très chaud.")).toBe(5);
    expect(compterMots("   ")).toBe(0);
  });
});

describe("analyser", () => {
  it("calcule le débit et le détail des parasites", () => {
    const texte = "euh le gaz euh pousse la balle du coup";
    const stats = analyser(texte, 30_000);
    expect(stats.mots).toBe(9);
    expect(stats.motsParMinute).toBe(18);
    expect(stats.parasites).toBe(3);
    expect(stats.detailParasites).toEqual([
      { mot: "euh", nombre: 2 },
      { mot: "du coup", nombre: 1 },
    ]);
  });

  it("sans durée, pas de débit", () => {
    expect(analyser("bonjour", null).motsParMinute).toBeNull();
    expect(analyser("bonjour", 0).motsParMinute).toBeNull();
  });
});

describe("appreciationDebit", () => {
  it("situe le débit", () => {
    expect(appreciationDebit(80)).toBe("plutôt lent");
    expect(appreciationDebit(140)).toBe("dans la bonne zone");
    expect(appreciationDebit(200)).toBe("plutôt rapide");
    expect(appreciationDebit(null)).toBeNull();
  });
});
