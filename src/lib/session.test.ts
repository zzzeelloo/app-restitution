import { describe, expect, it } from "vitest";
import { DUREE_RECHERCHE_MS, MINUTE_MS } from "./chrono";
import {
  DELAI_CHANGEMENT_MS,
  nouvelleSession,
  peutChangerSujet,
  transition,
  type Evenement,
  type Mode,
  type Session,
} from "./session";

const T0 = 1_000_000;
const FILTRES = { domaine: "mathematiques", format: null };

function enchainer(session: Session, ...evenements: Evenement[]): Session {
  return evenements.reduce(transition, session);
}

function enLancement(): Session {
  return enchainer(
    nouvelleSession(FILTRES),
    { type: "TIRER", sujetId: "infini" },
    { type: "CHOISIR_SUJET" },
  );
}

function enRecherche(mode: Mode = "oral"): Session {
  return transition(enLancement(), { type: "DEMARRER", maintenant: T0, mode });
}

function enPreparation(mode: Mode = "oral"): Session {
  return transition(enRecherche(mode), { type: "PRET" });
}

function enRestitution(mode: Mode = "oral"): Session {
  return transition(enPreparation(mode), { type: "COMMENCER", maintenant: T0 + MINUTE_MS });
}

function enReecoute(): Session {
  return transition(enRestitution(), { type: "TERMINER" });
}

function enBilan(): Session {
  return transition(enReecoute(), { type: "VOIR_CORRIGE" });
}

describe("tirage", () => {
  it("une nouvelle session commence au tirage, sans sujet ni chrono", () => {
    const session = nouvelleSession();
    expect(session.phase).toBe("tirage");
    expect(session.sujetId).toBeNull();
    expect(session.finChrono).toBeNull();
    expect(session.changementUtilise).toBe(false);
  });

  it("on peut retirer autant qu'on veut avant le chrono", () => {
    const session = enchainer(
      nouvelleSession(),
      { type: "TIRER", sujetId: "infini" },
      { type: "TIRER", sujetId: "entropie" },
      { type: "TIRER", sujetId: "inflation" },
    );
    expect(session.sujetId).toBe("inflation");
    expect(session.phase).toBe("tirage");
  });

  it("changer les filtres retire le sujet tiré", () => {
    const tire = transition(nouvelleSession(), { type: "TIRER", sujetId: "infini" });
    const session = transition(tire, { type: "FILTRER", filtres: FILTRES });
    expect(session.filtres).toEqual(FILTRES);
    expect(session.sujetId).toBeNull();
  });

  it("on ne peut pas choisir avant d'avoir tiré", () => {
    const avant = nouvelleSession();
    expect(transition(avant, { type: "CHOISIR_SUJET" })).toBe(avant);
  });

  it("on ne peut pas démarrer la recherche depuis le tirage", () => {
    const avant = transition(nouvelleSession(), { type: "TIRER", sujetId: "infini" });
    expect(transition(avant, { type: "DEMARRER", maintenant: T0, mode: "oral" })).toBe(avant);
  });
});

describe("lancement", () => {
  it("« Choisir ce sujet » mène au lancement", () => {
    const session = enLancement();
    expect(session.phase).toBe("lancement");
    expect(session.sujetId).toBe("infini");
  });

  it("on peut revenir au tirage, en gardant le sujet tiré", () => {
    const session = transition(enLancement(), { type: "RETOUR_AU_TIRAGE" });
    expect(session.phase).toBe("tirage");
    expect(session.sujetId).toBe("infini");
  });

  it("on peut choisir la durée de restitution", () => {
    const session = transition(enLancement(), { type: "CHOISIR_DUREE", duree: 5 });
    expect(session.dureeRestitution).toBe(5);
  });

  it("DEMARRER lance 30 minutes de recherche et fixe le mode", () => {
    const session = enRecherche("ecrit");
    expect(session.phase).toBe("recherche");
    expect(session.mode).toBe("ecrit");
    expect(session.finChrono).toBe(T0 + DUREE_RECHERCHE_MS);
    expect(session.debut).toBe(T0);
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

  it("« Je suis prêt » mène à la préparation, sans chrono", () => {
    const session = enPreparation();
    expect(session.phase).toBe("preparation");
    expect(session.finChrono).toBeNull();
  });

  it("un TEMPS_ECOULE arrivé trop tôt est ignoré", () => {
    const avant = enRecherche();
    expect(transition(avant, { type: "TEMPS_ECOULE", maintenant: T0 + 1000 })).toBe(avant);
  });

  it("la fin du chrono mène aussi à la préparation, pas directement à la restitution", () => {
    const fin = T0 + DUREE_RECHERCHE_MS;
    const session = transition(enRecherche(), { type: "TEMPS_ECOULE", maintenant: fin });
    expect(session.phase).toBe("preparation");
  });
});

describe("changement de sujet", () => {
  const changer = (maintenant: number, sujetId = "entropie"): Evenement => ({
    type: "CHANGER_SUJET",
    sujetId,
    maintenant,
  });

  it("remplace le sujet, efface les notes et relance 30 minutes", () => {
    const avecNotes = transition(enRecherche(), { type: "ECRIRE_NOTES", notes: "Cantor" });
    const t = T0 + 5 * MINUTE_MS;
    const session = transition(avecNotes, changer(t));
    expect(session.sujetId).toBe("entropie");
    expect(session.notes).toBe("");
    expect(session.finChrono).toBe(t + DUREE_RECHERCHE_MS);
    expect(session.changementUtilise).toBe(true);
    expect(session.phase).toBe("recherche");
  });

  it("n'est possible qu'une fois", () => {
    const une = transition(enRecherche(), changer(T0 + MINUTE_MS));
    expect(transition(une, changer(T0 + 2 * MINUTE_MS, "inflation"))).toBe(une);
  });

  it("n'est plus possible après 10 minutes de recherche", () => {
    const avant = enRecherche();
    expect(peutChangerSujet(avant, T0 + DELAI_CHANGEMENT_MS - 1)).toBe(true);
    expect(peutChangerSujet(avant, T0 + DELAI_CHANGEMENT_MS)).toBe(false);
    expect(transition(avant, changer(T0 + DELAI_CHANGEMENT_MS))).toBe(avant);
  });

  it("vers le même sujet, est ignoré", () => {
    const avant = enRecherche();
    expect(transition(avant, changer(T0, "infini"))).toBe(avant);
  });

  it("est impossible hors de la recherche", () => {
    const avant = enPreparation();
    expect(peutChangerSujet(avant, T0)).toBe(false);
    expect(transition(avant, changer(T0))).toBe(avant);
  });
});

describe("double déclenchement", () => {
  it("si la fin du chrono arrive juste après « Je suis prêt », elle est ignorée", () => {
    const apresClic = transition(enRecherche(), { type: "PRET" });
    const apresChrono = transition(apresClic, {
      type: "TEMPS_ECOULE",
      maintenant: T0 + DUREE_RECHERCHE_MS,
    });
    expect(apresChrono).toBe(apresClic);
    expect(apresChrono.phase).toBe("preparation");
  });
});

describe("préparation", () => {
  it("« Je commence » lance le chrono de restitution", () => {
    const session = enRestitution();
    expect(session.phase).toBe("restitution");
    expect(session.finChrono).toBe(T0 + MINUTE_MS + 2 * MINUTE_MS);
  });

  it("si le micro manque au dernier moment, on passe à l'écrit", () => {
    const session = transition(enPreparation("oral"), { type: "PASSER_A_L_ECRIT" });
    expect(session.mode).toBe("ecrit");
    expect(session.phase).toBe("preparation");
  });

  it("les notes ne sont plus modifiables", () => {
    const avant = enPreparation();
    expect(transition(avant, { type: "ECRIRE_NOTES", notes: "triche" })).toBe(avant);
  });
});

describe("restitution", () => {
  it("TERMINER mène à la réécoute et arrête le chrono", () => {
    const session = enReecoute();
    expect(session.phase).toBe("reecoute");
    expect(session.finChrono).toBeNull();
  });

  it("la fin du chrono mène à la réécoute", () => {
    const avant = enRestitution();
    const session = transition(avant, { type: "TEMPS_ECOULE", maintenant: avant.finChrono! });
    expect(session.phase).toBe("reecoute");
  });

  it("en mode écrit, on écrit sa restitution", () => {
    const session = transition(enRestitution("ecrit"), {
      type: "ECRIRE_RESTITUTION",
      texte: "L'infini…",
    });
    expect(session.texteRestitution).toBe("L'infini…");
  });

  it("en mode oral, le texte de restitution est ignoré", () => {
    const avant = enRestitution("oral");
    expect(transition(avant, { type: "ECRIRE_RESTITUTION", texte: "x" })).toBe(avant);
  });
});

describe("refaire la restitution", () => {
  it("renvoie en préparation, compte l'essai et efface le texte", () => {
    const ecrit = transition(enRestitution("ecrit"), { type: "ECRIRE_RESTITUTION", texte: "x" });
    const session = transition(ecrit, { type: "REFAIRE_RESTITUTION" });
    expect(session.phase).toBe("preparation");
    expect(session.recommencements).toBe(1);
    expect(session.texteRestitution).toBe("");
    expect(session.finChrono).toBeNull();
  });

  it("est possible depuis la réécoute", () => {
    const session = transition(enReecoute(), { type: "REFAIRE_RESTITUTION" });
    expect(session.phase).toBe("preparation");
  });

  it("est limité à 2 fois : 3 restitutions en tout", () => {
    const refaireUneFois: Evenement[] = [
      { type: "COMMENCER", maintenant: T0 },
      { type: "REFAIRE_RESTITUTION" },
    ];
    const apresDeux = enchainer(enPreparation(), ...refaireUneFois, ...refaireUneFois);
    expect(apresDeux.recommencements).toBe(2);

    const troisieme = transition(apresDeux, { type: "COMMENCER", maintenant: T0 });
    expect(transition(troisieme, { type: "REFAIRE_RESTITUTION" })).toBe(troisieme);

    const reecoute = transition(troisieme, { type: "TERMINER" });
    expect(transition(reecoute, { type: "REFAIRE_RESTITUTION" })).toBe(reecoute);
  });
});

describe("interruption (rechargement pendant l'enregistrement)", () => {
  it("compte comme un essai et renvoie en préparation", () => {
    const session = transition(enRestitution(), { type: "INTERRUPTION" });
    expect(session.phase).toBe("preparation");
    expect(session.recommencements).toBe(1);
  });

  it("sans essai restant, mène à la réécoute", () => {
    const dernier = { ...enRestitution(), recommencements: 2 };
    expect(transition(dernier, { type: "INTERRUPTION" }).phase).toBe("reecoute");
  });

  it("est ignorée en mode écrit : le texte est sauvegardé", () => {
    const avant = enRestitution("ecrit");
    expect(transition(avant, { type: "INTERRUPTION" })).toBe(avant);
  });
});

describe("réécoute", () => {
  it("« Voir le corrigé » mène au bilan", () => {
    expect(enBilan().phase).toBe("bilan");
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

  it("on ne peut plus refaire sa restitution après avoir vu le corrigé", () => {
    const avant = enBilan();
    expect(transition(avant, { type: "REFAIRE_RESTITUTION" })).toBe(avant);
  });

  it("NOUVELLE_SESSION repart au tirage, en gardant les filtres", () => {
    const session = transition(enBilan(), { type: "NOUVELLE_SESSION" });
    expect(session).toEqual(nouvelleSession(FILTRES));
  });
});

describe("transitions interdites", () => {
  it("on ne peut pas cocher de point avant le bilan", () => {
    const avant = enReecoute();
    expect(transition(avant, { type: "BASCULER_POINT", index: 0 })).toBe(avant);
  });

  it("on ne peut pas commencer la restitution pendant la recherche", () => {
    const avant = enRecherche();
    expect(transition(avant, { type: "COMMENCER", maintenant: T0 })).toBe(avant);
  });

  it("on ne peut pas recommencer une session en pleine recherche", () => {
    const avant = enRecherche();
    expect(transition(avant, { type: "NOUVELLE_SESSION" })).toBe(avant);
  });
});
