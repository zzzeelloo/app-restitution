import { describe, expect, it } from "vitest";
import { DUREE_RECHERCHE_MS, MINUTE_MS } from "./chrono";
import { nouvelleSession, transition, type Session } from "./session";

const T0 = 1_000_000;

function enRecherche(): Session {
  return transition(nouvelleSession("infini"), { type: "DEMARRER", maintenant: T0 });
}

function enRestitution(): Session {
  return transition(enRecherche(), { type: "PRET", maintenant: T0 + MINUTE_MS });
}

function enBilan(): Session {
  return transition(enRestitution(), { type: "TERMINER" });
}

describe("lancement", () => {
  it("une nouvelle session commence en lancement, sans chrono", () => {
    const session = nouvelleSession("infini");
    expect(session.phase).toBe("lancement");
    expect(session.finChrono).toBeNull();
  });

  it("on peut choisir la durée de restitution", () => {
    const session = transition(nouvelleSession("infini"), { type: "CHOISIR_DUREE", duree: 5 });
    expect(session.dureeRestitution).toBe(5);
  });

  it("DEMARRER lance 30 minutes de recherche", () => {
    const session = enRecherche();
    expect(session.phase).toBe("recherche");
    expect(session.finChrono).toBe(T0 + DUREE_RECHERCHE_MS);
  });
});

describe("recherche", () => {
  it("on peut écrire des notes", () => {
    const session = transition(enRecherche(), { type: "ECRIRE_NOTES", notes: "Cantor" });
    expect(session.notes).toBe("Cantor");
  });

  it("la durée ne peut plus changer une fois la recherche lancée", () => {
    const avant = enRecherche();
    expect(transition(avant, { type: "CHOISIR_DUREE", duree: 5 })).toBe(avant);
  });

  it("« Je suis prêt » passe en restitution et lance le chrono de restitution", () => {
    const session = enRestitution();
    expect(session.phase).toBe("restitution");
    expect(session.finChrono).toBe(T0 + MINUTE_MS + 2 * MINUTE_MS);
  });

  it("un TEMPS_ECOULE arrivé trop tôt est ignoré", () => {
    const avant = enRecherche();
    expect(transition(avant, { type: "TEMPS_ECOULE", maintenant: T0 + 1000 })).toBe(avant);
  });

  it("la fin du chrono passe en restitution", () => {
    const fin = T0 + DUREE_RECHERCHE_MS;
    const session = transition(enRecherche(), { type: "TEMPS_ECOULE", maintenant: fin });
    expect(session.phase).toBe("restitution");
  });
});

describe("double déclenchement", () => {
  it("si la fin du chrono arrive juste après « Je suis prêt », elle est ignorée", () => {
    const finRecherche = T0 + DUREE_RECHERCHE_MS;
    // L'utilisateur clique 10 ms avant la fin…
    const apresClic = transition(enRecherche(), { type: "PRET", maintenant: finRecherche - 10 });
    // …et le chrono de recherche se déclenche juste derrière.
    const apresChrono = transition(apresClic, { type: "TEMPS_ECOULE", maintenant: finRecherche });

    expect(apresChrono).toBe(apresClic);
    expect(apresChrono.phase).toBe("restitution");
  });
});

describe("restitution", () => {
  it("les notes restent visibles mais ne sont plus modifiables", () => {
    const avant = enRestitution();
    expect(transition(avant, { type: "ECRIRE_NOTES", notes: "triche" })).toBe(avant);
  });

  it("TERMINER passe au bilan et arrête le chrono", () => {
    const session = enBilan();
    expect(session.phase).toBe("bilan");
    expect(session.finChrono).toBeNull();
  });

  it("la fin du chrono de restitution passe au bilan", () => {
    const avant = enRestitution();
    const session = transition(avant, { type: "TEMPS_ECOULE", maintenant: avant.finChrono! });
    expect(session.phase).toBe("bilan");
  });
});

describe("bilan", () => {
  it("cocher deux fois un point le décoche", () => {
    const coche = transition(enBilan(), { type: "BASCULER_POINT", index: 1 });
    expect(coche.pointsCoches).toEqual([1]);
    const decoche = transition(coche, { type: "BASCULER_POINT", index: 1 });
    expect(decoche.pointsCoches).toEqual([]);
  });

  it("un index invalide est ignoré", () => {
    const avant = enBilan();
    expect(transition(avant, { type: "BASCULER_POINT", index: -1 })).toBe(avant);
  });

  it("on note un critère, et une nouvelle note remplace l'ancienne", () => {
    let session = transition(enBilan(), { type: "NOTER_CRITERE", critere: "structure", note: 1 });
    session = transition(session, { type: "NOTER_CRITERE", critere: "structure", note: 2 });
    expect(session.notesCriteres).toEqual({ structure: 2 });
  });

  it("un TEMPS_ECOULE égaré est ignoré", () => {
    const avant = enBilan();
    expect(transition(avant, { type: "TEMPS_ECOULE", maintenant: Number.MAX_SAFE_INTEGER })).toBe(
      avant,
    );
  });

  it("RECOMMENCER repart d'une session vierge sur le même sujet", () => {
    const session = transition(enBilan(), { type: "RECOMMENCER" });
    expect(session).toEqual(nouvelleSession("infini"));
  });
});

describe("transitions interdites", () => {
  it("on ne peut pas cocher de point avant le bilan", () => {
    const avant = enRecherche();
    expect(transition(avant, { type: "BASCULER_POINT", index: 0 })).toBe(avant);
  });

  it("on ne peut pas recommencer en pleine recherche", () => {
    const avant = enRecherche();
    expect(transition(avant, { type: "RECOMMENCER" })).toBe(avant);
  });
});
