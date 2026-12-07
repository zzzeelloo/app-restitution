import { describe, expect, it } from "vitest";
import { couleurDomaine } from "./couleurs";
import { LIBELLES_DOMAINE } from "./libelles";

// Contraste WCAG entre deux couleurs « #RRGGBB ».
function luminance(hex: string): number {
  const canaux = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = canaux.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string): number {
  const [clair, sombre] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (clair + 0.05) / (sombre + 0.05);
}

describe("couleurDomaine", () => {
  it.each(Object.keys(LIBELLES_DOMAINE))("%s : texte lisible sur son fond (≥ 4,5:1)", (domaine) => {
    const { fond, texte } = couleurDomaine(domaine);
    expect(contraste(fond, texte)).toBeGreaterThanOrEqual(4.5);
  });

  it("un domaine inconnu a quand même une couleur, toujours la même", () => {
    expect(couleurDomaine("astronomie")).toEqual(couleurDomaine("astronomie"));
  });
});
