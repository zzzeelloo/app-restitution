import { describe, expect, it } from "vitest";
import { choisirFormat, classerErreur } from "./media";

describe("classerErreur", () => {
  it("un accès bloqué donne « refuse »", () => {
    expect(classerErreur(new DOMException("bloqué", "NotAllowedError"))).toBe("refuse");
    expect(classerErreur(new DOMException("page non sécurisée", "SecurityError"))).toBe("refuse");
  });

  it("aucun micro, ou un micro déjà pris, donne « absent »", () => {
    expect(classerErreur(new DOMException("aucun", "NotFoundError"))).toBe("absent");
    expect(classerErreur(new DOMException("occupé", "NotReadableError"))).toBe("absent");
  });

  it("une erreur inconnue donne « absent »", () => {
    expect(classerErreur("bizarre")).toBe("absent");
    expect(classerErreur(null)).toBe("absent");
  });
});

describe("choisirFormat", () => {
  it("préfère webm pour la vidéo quand il est disponible (Chrome, Firefox)", () => {
    expect(choisirFormat(true, () => true)).toBe("video/webm;codecs=vp9,opus");
  });

  it("se rabat sur mp4 (Safari)", () => {
    expect(choisirFormat(true, (f) => f === "video/mp4")).toBe("video/mp4");
    expect(choisirFormat(false, (f) => f === "audio/mp4")).toBe("audio/mp4");
  });

  it("ne propose jamais un format vidéo pour un enregistrement audio", () => {
    expect(choisirFormat(false, (f) => f.startsWith("video/"))).toBeUndefined();
  });

  it("laisse le navigateur choisir si rien n'est reconnu", () => {
    expect(choisirFormat(true, () => false)).toBeUndefined();
  });
});
