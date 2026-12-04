// Machine à états d'une session.
//
// `transition(session, evenement)` est une fonction pure : elle ne lit pas
// l'horloge, ne touche pas au stockage ni au micro, et ne modifie pas `session`.
// Elle renvoie la nouvelle session, ou **la même** si l'événement n'a pas de
// sens dans la phase en cours (il est alors ignoré). C'est ce qui règle le
// double déclenchement : si « Je suis prêt » et la fin du chrono arrivent
// presque ensemble, le second événement tombe dans la phase suivante, où il
// est ignoré.
//
//   tirage ⇄ lancement → recherche → preparation → restitution → reecoute → bilan
//                         ↺ changer de sujet  ↑______________|______________|
//                          (une fois)    refaire la restitution (2 fois au plus)
//
// Le hasard reste hors de la machine : TIRER et CHANGER_SUJET arrivent avec
// l'id déjà tiré (voir tirage.ts).

import { DUREE_RECHERCHE_MS, MINUTE_MS } from "./chrono";
import type { CritereId, Note, NotesCriteres } from "./score";
import { SANS_FILTRE, type Filtres } from "./tirage";

export type Phase =
  | "tirage"
  | "lancement"
  | "recherche"
  | "preparation"
  | "restitution"
  | "reecoute"
  | "bilan";
export type DureeRestitution = 2 | 5;
/** Oral si le micro est disponible, écrit sinon. */
export type Mode = "oral" | "ecrit";

/** On peut refaire sa restitution 2 fois : 3 restitutions en tout. */
export const MAX_RECOMMENCEMENTS = 2;

/** On peut changer de sujet une fois, pendant les 10 premières minutes de recherche. */
export const DELAI_CHANGEMENT_MS = 10 * MINUTE_MS;

/** État minimal : tout le reste (temps restant, score, sujet complet) se calcule. */
export type Session = {
  phase: Phase;
  /** null seulement en phase tirage, tant que rien n'a été tiré. */
  sujetId: string | null;
  /** Filtres du tirage, réutilisés pour un changement de sujet. */
  filtres: Filtres;
  /** Le changement de sujet (unique) a-t-il déjà servi ? */
  changementUtilise: boolean;
  /** Heure du début de la recherche : identifie la session dans l'historique. */
  debut: number | null;
  dureeRestitution: DureeRestitution;
  mode: Mode;
  /** Heure de fin du chrono en cours (ms depuis 1970), ou null s'il n'y en a pas. */
  finChrono: number | null;
  notes: string;
  /** Nombre de restitutions recommencées (0 à MAX_RECOMMENCEMENTS). Sert aussi de numéro d'essai. */
  recommencements: number;
  /** Texte de la restitution, en mode écrit. */
  texteRestitution: string;
  /** Indices des points clés du corrigé que l'utilisateur a couverts. */
  pointsCoches: number[];
  notesCriteres: NotesCriteres;
};

export type Evenement =
  | { type: "FILTRER"; filtres: Filtres }
  | { type: "TIRER"; sujetId: string }
  | { type: "CHOISIR_SUJET" }
  | { type: "RETOUR_AU_TIRAGE" }
  | { type: "CHOISIR_DUREE"; duree: DureeRestitution }
  | { type: "DEMARRER"; maintenant: number; mode: Mode }
  | { type: "ECRIRE_NOTES"; notes: string }
  | { type: "CHANGER_SUJET"; sujetId: string; maintenant: number }
  | { type: "PRET" }
  | { type: "TEMPS_ECOULE"; maintenant: number }
  | { type: "PASSER_A_L_ECRIT" }
  | { type: "COMMENCER"; maintenant: number }
  | { type: "ECRIRE_RESTITUTION"; texte: string }
  | { type: "TERMINER" }
  | { type: "REFAIRE_RESTITUTION" }
  /** La page a été rechargée pendant un enregistrement : il est perdu. */
  | { type: "INTERRUPTION" }
  | { type: "VOIR_CORRIGE" }
  | { type: "BASCULER_POINT"; index: number }
  | { type: "NOTER_CRITERE"; critere: CritereId; note: Note }
  | { type: "NOUVELLE_SESSION" };

/** Une nouvelle session commence au tirage ; on garde les filtres de la précédente. */
export function nouvelleSession(filtres: Filtres = SANS_FILTRE): Session {
  return {
    phase: "tirage",
    sujetId: null,
    filtres,
    changementUtilise: false,
    debut: null,
    dureeRestitution: 2,
    mode: "oral",
    finChrono: null,
    notes: "",
    recommencements: 0,
    texteRestitution: "",
    pointsCoches: [],
    notesCriteres: {},
  };
}

export function peutRecommencer(session: Session): boolean {
  return session.recommencements < MAX_RECOMMENCEMENTS;
}

/**
 * Le changement de sujet est-il encore possible ? Une seule fois, et seulement
 * pendant les 10 premières minutes : il reste alors plus de 20 minutes au chrono.
 * (Le début de la recherche se déduit de l'heure de fin : pas besoin de le stocker.)
 */
export function peutChangerSujet(session: Session, maintenant: number): boolean {
  return (
    session.phase === "recherche" &&
    !session.changementUtilise &&
    session.finChrono !== null &&
    session.finChrono - maintenant > DUREE_RECHERCHE_MS - DELAI_CHANGEMENT_MS
  );
}

function versPreparation(session: Session): Session {
  return { ...session, phase: "preparation", finChrono: null };
}

function versReecoute(session: Session): Session {
  return { ...session, phase: "reecoute", finChrono: null };
}

function refaire(session: Session): Session {
  return {
    ...session,
    phase: "preparation",
    finChrono: null,
    recommencements: session.recommencements + 1,
    texteRestitution: "",
  };
}

/** Le chrono est-il vraiment fini ? Protège contre un TEMPS_ECOULE en retard ou en avance. */
function chronoFini(session: Session, maintenant: number): boolean {
  return session.finChrono !== null && maintenant >= session.finChrono;
}

export function transition(session: Session, evenement: Evenement): Session {
  switch (session.phase) {
    case "tirage":
      switch (evenement.type) {
        case "FILTRER":
          // Le sujet tiré ne correspond peut-être plus aux filtres : on le retire.
          return { ...session, filtres: evenement.filtres, sujetId: null };
        case "TIRER":
          return { ...session, sujetId: evenement.sujetId };
        case "CHOISIR_SUJET":
          return session.sujetId === null ? session : { ...session, phase: "lancement" };
        default:
          return session;
      }

    case "lancement":
      switch (evenement.type) {
        case "RETOUR_AU_TIRAGE":
          return { ...session, phase: "tirage" };
        case "CHOISIR_DUREE":
          return { ...session, dureeRestitution: evenement.duree };
        case "DEMARRER":
          return {
            ...session,
            phase: "recherche",
            mode: evenement.mode,
            debut: evenement.maintenant,
            finChrono: evenement.maintenant + DUREE_RECHERCHE_MS,
          };
        default:
          return session;
      }

    case "recherche":
      switch (evenement.type) {
        case "ECRIRE_NOTES":
          return { ...session, notes: evenement.notes };
        case "CHANGER_SUJET":
          if (!peutChangerSujet(session, evenement.maintenant)) return session;
          if (evenement.sujetId === session.sujetId) return session;
          return {
            ...session,
            sujetId: evenement.sujetId,
            changementUtilise: true,
            notes: "",
            finChrono: evenement.maintenant + DUREE_RECHERCHE_MS,
          };
        case "PRET":
          return versPreparation(session);
        case "TEMPS_ECOULE":
          return chronoFini(session, evenement.maintenant) ? versPreparation(session) : session;
        default:
          return session;
      }

    case "preparation":
      switch (evenement.type) {
        case "PASSER_A_L_ECRIT":
          return { ...session, mode: "ecrit" };
        case "COMMENCER":
          return {
            ...session,
            phase: "restitution",
            finChrono: evenement.maintenant + session.dureeRestitution * MINUTE_MS,
          };
        default:
          return session;
      }

    case "restitution":
      switch (evenement.type) {
        case "ECRIRE_RESTITUTION":
          return session.mode === "ecrit" ? { ...session, texteRestitution: evenement.texte } : session;
        case "TERMINER":
          return versReecoute(session);
        case "TEMPS_ECOULE":
          return chronoFini(session, evenement.maintenant) ? versReecoute(session) : session;
        case "REFAIRE_RESTITUTION":
          return peutRecommencer(session) ? refaire(session) : session;
        case "INTERRUPTION":
          // L'enregistrement est perdu : on recommence si c'est encore possible,
          // sinon on passe à la réécoute (sans audio). Le texte, lui, est sauvegardé.
          if (session.mode === "ecrit") return session;
          return peutRecommencer(session) ? refaire(session) : versReecoute(session);
        default:
          return session;
      }

    case "reecoute":
      switch (evenement.type) {
        case "REFAIRE_RESTITUTION":
          return peutRecommencer(session) ? refaire(session) : session;
        case "VOIR_CORRIGE":
          return { ...session, phase: "bilan" };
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
        case "NOUVELLE_SESSION":
          return nouvelleSession(session.filtres);
        default:
          return session;
      }
  }
}
