// Un « passage » : une explication terminée, gardée dans l'historique.
// La partie pure est ici (création, verrou de 24 h, étapes de revue, file à
// revoir) ; le stockage dans IndexedDB est dans stockage-passages.ts.
//
// Un passage est une **photo** de la session au moment où on la termine : on y
// recopie le titre et les points clés du sujet, et les statistiques y sont
// figées. Si le sujet change ou disparaît du catalogue, l'historique reste juste.

import { JOUR_MS } from "./chrono";
import { ETAPES_REVUE, GRILLES, type EtapeRevue, type NoteRevue } from "./grilles";
import type { Niveau } from "./niveaux";
import type { Mode, Session } from "./session";
import type { Sujet } from "./sujet";
import { analyser, type Statistiques } from "./transcription";

/** L'enregistrement reste verrouillé 24 h : on se revoit à froid, avec un œil neuf. */
export const VERROU_MS = JOUR_MS;

export type Revue = {
  notes: Record<string, NoteRevue>;
  commentaire: string;
  /** Heure à laquelle l'étape a été validée. */
  faite: number;
};

export type Passage = {
  /** `passage-<début de l'enregistrement>` : enregistrer deux fois ne crée pas de doublon. */
  id: string;
  /** Fin de l'enregistrement : le verrou part de là. */
  date: number;
  sujetId: string;
  titre: string;
  domaine: string;
  niveau: Niveau;
  dureeCible: number;
  /** Durée réelle de l'explication. */
  dureeMs: number;
  mode: Mode;
  essais: number;
  transcription: string;
  corrections: string;
  pointsCles: string[];
  pointsCouverts: number[];
  stats: Statistiques;
  revues: Partial<Record<EtapeRevue, Revue>>;
  /** L'enregistrement est-il (encore) stocké ? On peut le supprimer après la revue. */
  media: boolean;
};

export function creerPassage(session: Session, sujet: Sujet, media: boolean): Passage {
  const debut = session.debutEnregistrement ?? 0;
  const fin = session.finEnregistrement ?? debut;
  const dureeMs = Math.max(0, fin - debut);
  const pointsCles = sujet.fiche.points_cles;
  return {
    id: `passage-${debut}`,
    date: fin,
    sujetId: sujet.id,
    titre: sujet.titre,
    domaine: sujet.domaine,
    niveau: sujet.niveau,
    dureeCible: session.dureeCible,
    dureeMs,
    mode: media ? session.mode : "ecrit",
    essais: session.recommencements + 1,
    transcription: session.transcription,
    corrections: session.corrections,
    pointsCles,
    pointsCouverts: session.pointsCoches.filter((i) => i < pointsCles.length),
    stats: analyser(session.transcription, dureeMs),
    revues: {},
    media,
  };
}

/** Heure à laquelle on pourra revoir l'enregistrement. */
export function deverrouillage(passage: Passage): number {
  return passage.date + VERROU_MS;
}

export function estVerrouille(passage: Passage, maintenant: number): boolean {
  return maintenant < deverrouillage(passage);
}

/** Les étapes de revue possibles : pas de vidéo sans caméra, rien en mode écrit. */
export function etapesDuPassage(passage: Pick<Passage, "mode">): EtapeRevue[] {
  if (passage.mode === "video") return [...ETAPES_REVUE];
  if (passage.mode === "audio") return ["audio"];
  return [];
}

/** La prochaine étape à faire : les étapes se font dans l'ordre. null = tout est fait. */
export function prochaineEtape(passage: Passage): EtapeRevue | null {
  return etapesDuPassage(passage).find((etape) => !passage.revues[etape]) ?? null;
}

export type Statut =
  /** Verrou de 24 h en cours. */
  | "verrouille"
  /** Verrou levé, au moins une étape de revue à faire. */
  | "a-revoir"
  /** Toutes les étapes faites. */
  | "termine"
  /** Pas d'enregistrement à revoir (mode écrit, ou enregistrement supprimé avant la revue). */
  | "sans-revue";

export function statut(passage: Passage, maintenant: number): Statut {
  if (etapesDuPassage(passage).length === 0) return "sans-revue";
  if (prochaineEtape(passage) === null) return "termine";
  if (!passage.media) return "sans-revue";
  return estVerrouille(passage, maintenant) ? "verrouille" : "a-revoir";
}

/**
 * Valide une étape de revue. Renvoie le passage tel quel si l'étape n'est pas la
 * suivante, si le verrou n'est pas levé, ou s'il manque une note : l'ordre
 * audio → vidéo → les deux est garanti ici, pas seulement par l'écran.
 */
export function validerEtape(
  passage: Passage,
  etape: EtapeRevue,
  revue: Revue,
): Passage {
  if (prochaineEtape(passage) !== etape) return passage;
  if (estVerrouille(passage, revue.faite)) return passage;
  const complet = GRILLES[etape].criteres.every((c) => revue.notes[c.id] !== undefined);
  if (!complet) return passage;
  return { ...passage, revues: { ...passage.revues, [etape]: revue } };
}

/** Part des points clés couverts, de 0 à 100. */
export function pourcentageFond(passage: Passage): number {
  if (passage.pointsCles.length === 0) return 0;
  return Math.round((100 * passage.pointsCouverts.length) / passage.pointsCles.length);
}

/** Moyenne de toutes les notes de revue (sur 5, au dixième), ou null sans revue. */
export function moyenneForme(passage: Passage): number | null {
  const notes = Object.values(passage.revues).flatMap((r) => Object.values(r?.notes ?? {}));
  if (notes.length === 0) return null;
  return Math.round((10 * notes.reduce((a, b) => a + b, 0)) / notes.length) / 10;
}

/** Les plus récents d'abord. */
export function trierParDate(passages: readonly Passage[]): Passage[] {
  return [...passages].sort((a, b) => b.date - a.date);
}

export type File = {
  /** Prêts à revoir, du plus ancien au plus récent (le plus ancien attend depuis longtemps). */
  aRevoir: Passage[];
  /** Encore verrouillés, du plus proche du déverrouillage au plus lointain. */
  verrouilles: Passage[];
};

export function fileARevoir(passages: readonly Passage[], maintenant: number): File {
  const parDate = [...passages].sort((a, b) => a.date - b.date);
  return {
    aRevoir: parDate.filter((p) => statut(p, maintenant) === "a-revoir"),
    verrouilles: parDate.filter((p) => statut(p, maintenant) === "verrouille"),
  };
}
