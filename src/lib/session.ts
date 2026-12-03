// Machine à états d'une session.
//
// `transition(session, evenement)` est une fonction pure : elle ne lit pas
// l'horloge, ne touche pas au stockage et ne modifie pas `session`. Elle
// renvoie la nouvelle session, ou **la même** si l'événement n'a pas de sens
// dans la phase en cours (il est alors ignoré). C'est ce qui règle le double
// déclenchement : si « Je suis prêt » et la fin du chrono arrivent presque
// ensemble, le second événement tombe dans la phase suivante, où il est ignoré.

import { DUREE_RECHERCHE_MS, MINUTE_MS } from "./chrono";
import type { CritereId, Note, NotesCriteres } from "./score";

export type Phase = "lancement" | "recherche" | "restitution" | "bilan";
export type DureeRestitution = 2 | 5;

/** État minimal : tout le reste (temps restant, score, sujet complet) se calcule. */
export type Session = {
  phase: Phase;
  sujetId: string;
  dureeRestitution: DureeRestitution;
  /** Heure de fin du chrono en cours (ms depuis 1970), ou null s'il n'y en a pas. */
  finChrono: number | null;
  notes: string;
  /** Indices des points clés du corrigé que l'utilisateur a couverts. */
  pointsCoches: number[];
  notesCriteres: NotesCriteres;
};

export type Evenement =
  | { type: "CHOISIR_DUREE"; duree: DureeRestitution }
  | { type: "DEMARRER"; maintenant: number }
  | { type: "ECRIRE_NOTES"; notes: string }
  | { type: "PRET"; maintenant: number }
  | { type: "TERMINER" }
  | { type: "TEMPS_ECOULE"; maintenant: number }
  | { type: "BASCULER_POINT"; index: number }
  | { type: "NOTER_CRITERE"; critere: CritereId; note: Note }
  | { type: "RECOMMENCER" };

export function nouvelleSession(sujetId: string): Session {
  return {
    phase: "lancement",
    sujetId,
    dureeRestitution: 2,
    finChrono: null,
    notes: "",
    pointsCoches: [],
    notesCriteres: {},
  };
}

function versRestitution(session: Session, maintenant: number): Session {
  return {
    ...session,
    phase: "restitution",
    finChrono: maintenant + session.dureeRestitution * MINUTE_MS,
  };
}

function versBilan(session: Session): Session {
  return { ...session, phase: "bilan", finChrono: null };
}

/** Le chrono est-il vraiment fini ? Protège contre un TEMPS_ECOULE en retard ou en avance. */
function chronoFini(session: Session, maintenant: number): boolean {
  return session.finChrono !== null && maintenant >= session.finChrono;
}

export function transition(session: Session, evenement: Evenement): Session {
  switch (session.phase) {
    case "lancement":
      switch (evenement.type) {
        case "CHOISIR_DUREE":
          return { ...session, dureeRestitution: evenement.duree };
        case "DEMARRER":
          return {
            ...session,
            phase: "recherche",
            finChrono: evenement.maintenant + DUREE_RECHERCHE_MS,
          };
        default:
          return session;
      }

    case "recherche":
      switch (evenement.type) {
        case "ECRIRE_NOTES":
          return { ...session, notes: evenement.notes };
        case "PRET":
          return versRestitution(session, evenement.maintenant);
        case "TEMPS_ECOULE":
          return chronoFini(session, evenement.maintenant)
            ? versRestitution(session, evenement.maintenant)
            : session;
        default:
          return session;
      }

    case "restitution":
      switch (evenement.type) {
        case "TERMINER":
          return versBilan(session);
        case "TEMPS_ECOULE":
          return chronoFini(session, evenement.maintenant) ? versBilan(session) : session;
        default:
          return session;
      }

    case "bilan":
      switch (evenement.type) {
        case "BASCULER_POINT": {
          const { index } = evenement;
          if (!Number.isInteger(index) || index < 0) return session;
          const pointsCoches = session.pointsCoches.includes(index)
            ? session.pointsCoches.filter((i) => i !== index)
            : [...session.pointsCoches, index];
          return { ...session, pointsCoches };
        }
        case "NOTER_CRITERE":
          return {
            ...session,
            notesCriteres: { ...session.notesCriteres, [evenement.critere]: evenement.note },
          };
        case "RECOMMENCER":
          return nouvelleSession(session.sujetId);
        default:
          return session;
      }
  }
}
