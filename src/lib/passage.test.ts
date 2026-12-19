import { describe, expect, it } from "vitest";
import { JOUR_MS } from "./chrono";
import {
  creerPassage,
  deverrouillage,
  estVerrouille,
  fileARevoir,
  moyenneForme,
  pourcentageFond,
  prochaineEtape,
  statut,
  validerEtape,
  type Passage,
} from "./passage";
import { nouvelleSession, type Session } from "./session";
import type { Sujet } from "./sujet";

const SUJET = {
  id: "refrigerateur",
  titre: "Comment un frigo produit du froid",
  domaine: "maison",
  niveau: "moyen",
  fiche: { points_cles: ["A", "B", "C", "D"], notions: [], pieges: [] },
} as unknown as Sujet;

const DEBUT = 1_000_000;
const FIN = DEBUT + 120_000;

function session(modif: Partial<Session> = {}): Session {
  return {
    ...nouvelleSession(),
    phase: "correction",
    sujetId: "refrigerateur",
    dureeCible: 3,
    mode: "video",
    debutEnregistrement: DEBUT,
    finEnregistrement: FIN,
    recommencements: 1,
    transcription: "euh le frigo déplace la chaleur",
    pointsCoches: [0, 2, 9],
    corrections: "oublié le compresseur",
    ...modif,
  };
}

const passage = (modif: Partial<Session> = {}, media = true) => creerPassage(session(modif), SUJET, media);

describe("creerPassage", () => {
  it("fige le sujet, la durée et les statistiques", () => {
    const p = passage();
    expect(p.id).toBe(`passage-${DEBUT}`);
    expect(p.date).toBe(FIN);
    expect(p.dureeMs).toBe(120_000);
    expect(p.essais).toBe(2);
    expect(p.pointsCles).toEqual(["A", "B", "C", "D"]);
    expect(p.stats.parasites).toBe(1);
    expect(p.corrections).toBe("oublié le compresseur");
  });

  it("ignore les points cochés au-delà de la fiche", () => {
    expect(passage().pointsCouverts).toEqual([0, 2]);
    expect(pourcentageFond(passage())).toBe(50);
  });

  it("sans média, le passage devient écrit", () => {
    expect(passage({}, false).mode).toBe("ecrit");
  });
});

describe("verrou de 24 h", () => {
  it("dure exactement 24 h après la fin de l'enregistrement", () => {
    const p = passage();
    expect(deverrouillage(p)).toBe(FIN + JOUR_MS);
    expect(estVerrouille(p, FIN + JOUR_MS - 1)).toBe(true);
    expect(estVerrouille(p, FIN + JOUR_MS)).toBe(false);
  });
});

const revue = (notes: Record<string, 1 | 2 | 3 | 4 | 5>, faite = FIN + JOUR_MS) => ({
  notes,
  commentaire: "",
  faite,
});
const AUDIO = { debit: 3, parasites: 2, intonation: 4, clarte: 5 } as const;
const VIDEO = { regard: 2, posture: 3, gestes: 4 } as const;
const ENSEMBLE = { coherence: 4, impact: 3 } as const;

describe("étapes de revue", () => {
  it("vidéo : audio, puis vidéo, puis les deux", () => {
    let p: Passage = passage();
    expect(prochaineEtape(p)).toBe("audio");
    p = validerEtape(p, "audio", revue(AUDIO));
    expect(prochaineEtape(p)).toBe("video");
    p = validerEtape(p, "video", revue(VIDEO));
    expect(prochaineEtape(p)).toBe("ensemble");
    p = validerEtape(p, "ensemble", revue(ENSEMBLE));
    expect(prochaineEtape(p)).toBeNull();
    expect(statut(p, FIN + 2 * JOUR_MS)).toBe("termine");
  });

  it("refuse une étape dans le désordre", () => {
    const p = passage();
    expect(validerEtape(p, "video", revue(VIDEO))).toBe(p);
  });

  it("refuse une revue avant la fin du verrou", () => {
    const p = passage();
    expect(validerEtape(p, "audio", revue(AUDIO, FIN + 1000))).toBe(p);
  });

  it("refuse une grille incomplète", () => {
    const p = passage();
    expect(validerEtape(p, "audio", revue({ debit: 3 }))).toBe(p);
  });

  it("audio seul : une seule étape", () => {
    const p = passage({ mode: "audio" });
    const fini = validerEtape(p, "audio", revue(AUDIO));
    expect(prochaineEtape(fini)).toBeNull();
  });

  it("moyenne de forme sur toutes les notes", () => {
    let p = validerEtape(passage(), "audio", revue(AUDIO));
    expect(moyenneForme(p)).toBe(3.5);
    p = validerEtape(p, "video", revue(VIDEO));
    expect(moyenneForme(p)).toBe(3.3);
    expect(moyenneForme(passage())).toBeNull();
  });
});

describe("statut et file à revoir", () => {
  it("verrouillé, puis à revoir", () => {
    const p = passage();
    expect(statut(p, FIN + 1)).toBe("verrouille");
    expect(statut(p, FIN + JOUR_MS)).toBe("a-revoir");
  });

  it("écrit, ou média supprimé : sans revue", () => {
    expect(statut(passage({}, false), FIN + JOUR_MS)).toBe("sans-revue");
    expect(statut({ ...passage(), media: false }, FIN + JOUR_MS)).toBe("sans-revue");
  });

  it("range la file : à revoir du plus ancien, verrouillés du plus proche", () => {
    const ancien = passage({ debutEnregistrement: 1, finEnregistrement: 2 });
    const recent = passage({ debutEnregistrement: FIN, finEnregistrement: FIN + 10 });
    const verrou1 = passage({ debutEnregistrement: FIN + JOUR_MS, finEnregistrement: FIN + JOUR_MS + 5 });
    const verrou2 = passage({ debutEnregistrement: FIN + JOUR_MS + 100, finEnregistrement: FIN + JOUR_MS + 200 });
    const maintenant = FIN + JOUR_MS + 1000;
    const file = fileARevoir([verrou2, recent, verrou1, ancien], maintenant);
    expect(file.aRevoir.map((p) => p.id)).toEqual([ancien.id, recent.id]);
    expect(file.verrouilles.map((p) => p.id)).toEqual([verrou1.id, verrou2.id]);
  });
});
