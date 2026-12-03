import { describe, expect, it } from "vitest";
import { nouvelleSession } from "./session";
import { decoderSession } from "./stockage";

describe("decoderSession", () => {
  it("relit une session sauvegardée", () => {
    const session = nouvelleSession("infini");
    expect(decoderSession(JSON.stringify(session))).toEqual(session);
  });

  it("renvoie null s'il n'y a rien", () => {
    expect(decoderSession(null)).toBeNull();
  });

  it("renvoie null pour du texte qui n'est pas du JSON", () => {
    expect(decoderSession("{pas du json")).toBeNull();
  });

  it("renvoie null pour une phase inconnue", () => {
    const session = { ...nouvelleSession("infini"), phase: "tirage" };
    expect(decoderSession(JSON.stringify(session))).toBeNull();
  });

  it("renvoie null pour un sujet qui n'existe plus", () => {
    expect(decoderSession(JSON.stringify(nouvelleSession("sujet-supprime")))).toBeNull();
  });
});
