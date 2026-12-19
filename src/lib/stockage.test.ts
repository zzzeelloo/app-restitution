import { describe, expect, it } from "vitest";
import { nouvelleSession, transition, type Session } from "./session";
import { decoderSession } from "./stockage";

const existe = (id: string) => id === "gps";
const avecSujet = (sujetId: string): Session =>
  transition(nouvelleSession(), { type: "TIRER", sujetId, dureeCible: 5 });

describe("decoderSession", () => {
  it("relit une session sauvegardée", () => {
    const session = avecSujet("gps");
    expect(decoderSession(JSON.stringify(session), existe)).toEqual(session);
  });

  it("accepte une session au tirage sans sujet", () => {
    const session = nouvelleSession();
    expect(decoderSession(JSON.stringify(session), existe)).toEqual(session);
  });

  it("renvoie null s'il n'y a rien", () => {
    expect(decoderSession(null, existe)).toBeNull();
  });

  it("renvoie null pour du texte qui n'est pas du JSON", () => {
    expect(decoderSession("{pas du json", existe)).toBeNull();
  });

  it("renvoie null pour une phase de l'ancien format", () => {
    const session = { ...avecSujet("gps"), phase: "recherche" };
    expect(decoderSession(JSON.stringify(session), existe)).toBeNull();
  });

  it("renvoie null pour un mode de l'ancien format", () => {
    const session = { ...avecSujet("gps"), mode: "oral" };
    expect(decoderSession(JSON.stringify(session), existe)).toBeNull();
  });

  it("renvoie null pour un sujet qui n'existe plus", () => {
    expect(decoderSession(JSON.stringify(avecSujet("sujet-supprime")), existe)).toBeNull();
  });

  it("renvoie null si une phase après le tirage n'a pas de sujet", () => {
    const session = { ...nouvelleSession(), phase: "preparation" };
    expect(decoderSession(JSON.stringify(session), existe)).toBeNull();
  });
});
