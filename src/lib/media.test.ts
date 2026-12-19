import { describe, expect, it } from "vitest";
import { choisirFormatAudio, classerErreurMicro } from "./micro";

describe("classerErreurMicro", () => {
  it("un accès bloqué donne « refuse »", () => {
    expect(classerErreurMicro(new DOMException("bloqué", "NotAllowedError"))).toBe("refuse");
    expect(classerErreurMicro(new DOMException("page non sécurisée", "SecurityError"))).toBe(
      "refuse",
    );
  });

  it("aucun micro, ou un micro déjà pris, donne « absent »", () => {
    expect(classerErreurMicro(new DOMException("aucun", "NotFoundError"))).toBe("absent");
    expect(classerErreurMicro(new DOMException("occupé", "NotReadableError"))).toBe("absent");
  });

  it("une erreur inconnue donne « absent »", () => {
    expect(classerErreurMicro("bizarre")).toBe("absent");
    expect(classerErreurMicro(null)).toBe("absent");
  });
});

describe("choisirFormatAudio", () => {
  it("préfère webm/opus quand il est disponible (Chrome, Firefox)", () => {
    expect(choisirFormatAudio(() => true)).toBe("audio/webm;codecs=opus");
  });

  it("se rabat sur mp4 (Safari)", () => {
    expect(choisirFormatAudio((format) => format === "audio/mp4")).toBe("audio/mp4");
  });

  it("laisse le navigateur choisir si rien n'est reconnu", () => {
    expect(choisirFormatAudio(() => false)).toBeUndefined();
  });
});
