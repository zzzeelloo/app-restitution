import { describe, expect, it } from "vitest";
import { MINUTE_MS } from "./chrono";
import { MAX_RECOMMENCEMENTS, nouvelleSession, transition, type Evenement, type Session } from "./session";

/** Applique une suite d'événements à partir d'une session. */
function jouer(depart: Session, ...evenements: Evenement[]): Session {
  return evenements.reduce(transition, depart);
}

const T0 = 1_000_000;

function auLancement(): Session {
  return jouer(
    nouvelleSession(),
    { type: "TIRER", sujetId: "refrigerateur", dureeCible: 3 },
    { type: "CHOISIR_SUJET" },
  );
}

function enPreparation(): Session {
  return jouer(auLancement(), { type: "DEMARRER", maintenant: T0, mode: "video" });
}

function enRestitution(): Session {
  return jouer(enPreparation(), { type: "PRET", maintenant: T0 + 10_000 });
}

describe("tirage et lancement", () => {
  it("le tirage garde le temps cible du sujet", () => {
    const s = auLancement();
    expect(s.phase).toBe("lancement");
    expect(s.dureeCible).toBe(3);
  });

  it("on ne peut pas choisir sans avoir tiré", () => {
    const s = transition(nouvelleSession(), { type: "CHOISIR_SUJET" });
    expect(s.phase).toBe("tirage");
  });

  it("changer de filtres retire le sujet tiré", () => {
    const s = jouer(
      nouvelleSession(),
      { type: "TIRER", sujetId: "gps", dureeCible: 5 },
      { type: "FILTRER", filtres: { domaines: ["maison"] } },
    );
    expect(s.sujetId).toBeNull();
  });

  it("on choisit la préparation (1 à 3 min) et la transcription", () => {
    const s = jouer(
      auLancement(),
      { type: "CHOISIR_PREPARATION", minutes: 3 },
      { type: "CHOISIR_TRANSCRIPTION", active: false },
    );
    expect(s.dureePreparation).toBe(3);
    expect(s.transcriptionActive).toBe(false);
  });

  it("démarrer lance le chrono de préparation", () => {
    const s = jouer(auLancement(), { type: "CHOISIR_PREPARATION", minutes: 1 }, {
      type: "DEMARRER",
      maintenant: T0,
      mode: "audio",
    });
    expect(s.phase).toBe("preparation");
    expect(s.mode).toBe("audio");
    expect(s.finChrono).toBe(T0 + MINUTE_MS);
  });
});

describe("préparation", () => {
  it("à la fin du chrono, l'enregistrement démarre tout seul", () => {
    const fin = enPreparation().finChrono!;
    const s = transition(enPreparation(), { type: "TEMPS_ECOULE", maintenant: fin });
    expect(s.phase).toBe("restitution");
    expect(s.debutEnregistrement).toBe(fin);
    expect(s.finChrono).toBe(fin + 3 * MINUTE_MS);
  });

  it("un TEMPS_ECOULE en avance est ignoré", () => {
    const s = transition(enPreparation(), { type: "TEMPS_ECOULE", maintenant: T0 + 1 });
    expect(s.phase).toBe("preparation");
  });

  it("« Je suis prêt » démarre l'enregistrement avant la fin", () => {
    const s = enRestitution();
    expect(s.phase).toBe("restitution");
    expect(s.debutEnregistrement).toBe(T0 + 10_000);
  });

  it("double déclenchement : la fin du chrono juste après « prêt » est ignorée", () => {
    const pret = enRestitution();
    const apres = transition(pret, { type: "TEMPS_ECOULE", maintenant: pret.debutEnregistrement! + 5 });
    expect(apres).toBe(pret);
  });

  it("après un rechargement, plus de chrono : on attend le clic", () => {
    const s = transition(enPreparation(), { type: "INTERRUPTION" });
    expect(s.phase).toBe("preparation");
    expect(s.finChrono).toBeNull();
  });

  it("on peut basculer en audio seul si la caméra lâche", () => {
    const s = transition(enPreparation(), { type: "CHANGER_MODE", mode: "audio" });
    expect(s.mode).toBe("audio");
  });
});

describe("restitution", () => {
  it("la transcription est mise à jour en direct", () => {
    const s = transition(enRestitution(), { type: "TRANSCRIRE", texte: "le frigo déplace la chaleur" });
    expect(s.transcription).toBe("le frigo déplace la chaleur");
  });

  it("« J'ai terminé » passe à la correction et note l'heure de fin", () => {
    const s = transition(enRestitution(), { type: "TERMINER", maintenant: T0 + 100_000 });
    expect(s.phase).toBe("correction");
    expect(s.finEnregistrement).toBe(T0 + 100_000);
    expect(s.finChrono).toBeNull();
  });

  it("la fin du temps de parole passe à la correction", () => {
    const fin = enRestitution().finChrono!;
    const s = transition(enRestitution(), { type: "TEMPS_ECOULE", maintenant: fin });
    expect(s.phase).toBe("correction");
    expect(s.finEnregistrement).toBe(fin);
  });

  it("recommencer revient à la préparation, sans chrono, et efface la transcription", () => {
    const s = jouer(enRestitution(), { type: "TRANSCRIRE", texte: "raté" }, { type: "REFAIRE" });
    expect(s.phase).toBe("preparation");
    expect(s.recommencements).toBe(1);
    expect(s.transcription).toBe("");
    expect(s.finChrono).toBeNull();
  });

  it(`on ne peut recommencer que ${MAX_RECOMMENCEMENTS} fois`, () => {
    let s = enRestitution();
    for (let i = 0; i < MAX_RECOMMENCEMENTS; i++) {
      s = jouer(s, { type: "REFAIRE" }, { type: "PRET", maintenant: T0 + i });
    }
    expect(s.recommencements).toBe(MAX_RECOMMENCEMENTS);
    expect(transition(s, { type: "REFAIRE" })).toBe(s);
  });

  it("un rechargement pendant l'enregistrement compte comme un essai", () => {
    const s = transition(enRestitution(), { type: "INTERRUPTION" });
    expect(s.phase).toBe("preparation");
    expect(s.recommencements).toBe(1);
  });

  it("au dernier essai, un rechargement mène à la correction, sans média", () => {
    let s = enRestitution();
    for (let i = 0; i < MAX_RECOMMENCEMENTS; i++) {
      s = jouer(s, { type: "REFAIRE" }, { type: "PRET", maintenant: T0 + i });
    }
    s = transition(s, { type: "INTERRUPTION" });
    expect(s.phase).toBe("correction");
    expect(s.mode).toBe("ecrit");
  });

  it("en mode écrit, un rechargement ne perd rien", () => {
    const ecrit = jouer(
      auLancement(),
      { type: "DEMARRER", maintenant: T0, mode: "ecrit" },
      { type: "PRET", maintenant: T0 },
      { type: "TRANSCRIRE", texte: "mon texte" },
    );
    expect(transition(ecrit, { type: "INTERRUPTION" })).toBe(ecrit);
  });
});

describe("correction", () => {
  const enCorrection = () => transition(enRestitution(), { type: "TERMINER", maintenant: T0 + 60_000 });

  it("cocher puis décocher un point clé", () => {
    const s = jouer(enCorrection(), { type: "BASCULER_POINT", index: 2 }, { type: "BASCULER_POINT", index: 0 });
    expect(s.pointsCoches).toEqual([0, 2]);
    expect(transition(s, { type: "BASCULER_POINT", index: 2 }).pointsCoches).toEqual([0]);
  });

  it("ignore un indice invalide", () => {
    const s = enCorrection();
    expect(transition(s, { type: "BASCULER_POINT", index: -1 })).toBe(s);
    expect(transition(s, { type: "BASCULER_POINT", index: 1.5 })).toBe(s);
  });

  it("on écrit ses corrections", () => {
    const s = transition(enCorrection(), { type: "ECRIRE_CORRECTIONS", texte: "oublié le compresseur" });
    expect(s.corrections).toBe("oublié le compresseur");
  });

  it("le dernier morceau de transcription, arrivé en retard, est accepté", () => {
    const s = transition(enCorrection(), { type: "TRANSCRIRE", texte: "fin de phrase" });
    expect(s.transcription).toBe("fin de phrase");
  });

  it("une nouvelle session garde les réglages", () => {
    const reglee = jouer(
      nouvelleSession(),
      { type: "FILTRER", filtres: { domaines: ["energie"] } },
      { type: "TIRER", sujetId: "eolienne", dureeCible: 3 },
      { type: "CHOISIR_SUJET" },
      { type: "CHOISIR_PREPARATION", minutes: 1 },
      { type: "DEMARRER", maintenant: T0, mode: "video" },
      { type: "PRET", maintenant: T0 },
      { type: "TERMINER", maintenant: T0 + 1 },
      { type: "NOUVELLE_SESSION" },
    );
    expect(reglee.phase).toBe("tirage");
    expect(reglee.filtres).toEqual({ domaines: ["energie"] });
    expect(reglee.dureePreparation).toBe(1);
    expect(reglee.sujetId).toBeNull();
  });
});

describe("événements hors phase", () => {
  it("sont ignorés (même objet renvoyé)", () => {
    const tirage = nouvelleSession();
    expect(transition(tirage, { type: "TERMINER", maintenant: T0 })).toBe(tirage);
    const lancement = auLancement();
    expect(transition(lancement, { type: "TRANSCRIRE", texte: "x" })).toBe(lancement);
    const prep = enPreparation();
    expect(transition(prep, { type: "BASCULER_POINT", index: 0 })).toBe(prep);
  });
});
