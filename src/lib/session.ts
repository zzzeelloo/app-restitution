// Machine à états d'une session.
//
// `transition(session, evenement)` est une fonction pure : elle ne lit pas
// l'horloge, ne touche pas au stockage ni à la caméra, et ne modifie pas `session`.
// Elle renvoie la nouvelle session, ou **la même** si l'événement n'a pas de
// sens dans la phase en cours (il est alors ignoré). C'est ce qui règle le
// double déclenchement : si « Je suis prêt » et la fin du chrono arrivent
// presque ensemble, le second événement tombe dans la phase suivante, où il
// est ignoré.
//
//   tirage ⇄ lancement → preparation (chrono → prêt à filmer) → restitution → correction
//                             ↑_______________________________________|
//                  recommencer (2 fois au plus)
//
// La correction se fait sur la transcription et la fiche. L'enregistrement,
// lui, n'est pas réécoutable ici : il est verrouillé 24 h (voir passage.ts).
//
// Le hasard reste hors de la machine : TIRER arrive avec l'id déjà tiré
// (voir tirage.ts).

import { MINUTE_MS } from "./chrono";
import { SANS_FILTRE, type Filtres } from "./tirage";

export type Phase = "tirage" | "lancement" | "preparation" | "restitution" | "correction";

/**
 * Ce qu'on enregistre : vidéo (caméra + micro), audio seul (pas de caméra), ou
 * écrit (pas de micro : on tape son explication, il n'y aura pas de revue).
 */
export type Mode = "video" | "audio" | "ecrit";

export type DureePreparation = 15 | 20 | 25 | 30;
export const DUREES_PREPARATION: readonly DureePreparation[] = [15, 20, 25, 30];

/** On peut recommencer son explication 2 fois : 3 essais en tout. */
export const MAX_RECOMMENCEMENTS = 2;

/** État minimal : tout le reste (temps restant, statistiques, sujet complet) se calcule. */
export type Session = {
  phase: Phase;
  /** null seulement en phase tirage, tant que rien n'a été tiré. */
  sujetId: string | null;
  /** Domaines mis dans la roue, gardés d'une session à l'autre. */
  filtres: Filtres;
  /** Temps de parole visé, en minutes (déduit du niveau du sujet au tirage). */
  dureeCible: number;
  dureePreparation: DureePreparation;
  mode: Mode;
  /** Transcription automatique demandée ? (Elle peut passer par un service en ligne.) */
  transcriptionActive: boolean;
  /** Heure de fin du chrono en cours (ms depuis 1970), ou null s'il n'y en a pas. */
  finChrono: number | null;
  /** Nombre d'essais recommencés (0 à MAX_RECOMMENCEMENTS). Sert aussi de numéro d'essai. */
  recommencements: number;
  /** Début et fin de l'essai en cours. */
  debutEnregistrement: number | null;
  finEnregistrement: number | null;
  /** Ce qui a été dit (reconnaissance vocale) ou écrit (mode écrit). */
  transcription: string;
  /** Indices des points clés de la fiche que l'utilisateur a couverts. */
  pointsCoches: number[];
  /** Ce qu'on a relevé en relisant sa transcription : erreurs, phrases à refaire. */
  corrections: string;
};

export type Evenement =
  | { type: "FILTRER"; filtres: Filtres }
  | { type: "TIRER"; sujetId: string; dureeCible: number }
  | { type: "CHOISIR_SUJET" }
  | { type: "RETOUR_AU_TIRAGE" }
  | { type: "CHOISIR_PREPARATION"; minutes: DureePreparation }
  | { type: "CHOISIR_TRANSCRIPTION"; active: boolean }
  | { type: "DEMARRER"; maintenant: number; mode: Mode }
  /** La caméra ou le micro ont fait défaut au dernier moment. */
  | { type: "CHANGER_MODE"; mode: Mode }
  /** « J'ai fini de préparer » avant la fin du chrono. */
  | { type: "FIN_PREPARATION" }
  /** « Je commence » : la caméra est prête, l'enregistrement démarre. */
  | { type: "PRET"; maintenant: number }
  | { type: "TEMPS_ECOULE"; maintenant: number }
  | { type: "TRANSCRIRE"; texte: string }
  | { type: "TERMINER"; maintenant: number }
  | { type: "REFAIRE" }
  /** La page a été rechargée : un enregistrement en cours est perdu. */
  | { type: "INTERRUPTION" }
  | { type: "BASCULER_POINT"; index: number }
  | { type: "ECRIRE_CORRECTIONS"; texte: string }
  | { type: "NOUVELLE_SESSION" };

/** Une nouvelle session commence au tirage ; on garde les réglages de la précédente. */
export function nouvelleSession(precedente?: Session): Session {
  return {
    phase: "tirage",
    sujetId: null,
    filtres: precedente?.filtres ?? SANS_FILTRE,
    dureeCible: 3,
    dureePreparation: precedente?.dureePreparation ?? 20,
    mode: "video",
    transcriptionActive: precedente?.transcriptionActive ?? true,
    finChrono: null,
    recommencements: 0,
    debutEnregistrement: null,
    finEnregistrement: null,
    transcription: "",
    pointsCoches: [],
    corrections: "",
  };
}

export function peutRecommencer(session: Session): boolean {
  return session.recommencements < MAX_RECOMMENCEMENTS;
}

function versRestitution(session: Session, maintenant: number): Session {
  return {
    ...session,
    phase: "restitution",
    debutEnregistrement: maintenant,
    finEnregistrement: null,
    transcription: "",
    finChrono: maintenant + session.dureeCible * MINUTE_MS,
  };
}

function versCorrection(session: Session, maintenant: number): Session {
  return { ...session, phase: "correction", finChrono: null, finEnregistrement: maintenant };
}

/** Recommencer : retour à la préparation, sans nouveau chrono (on s'est déjà préparé). */
function refaire(session: Session): Session {
  return {
    ...session,
    phase: "preparation",
    finChrono: null,
    recommencements: session.recommencements + 1,
    debutEnregistrement: null,
    transcription: "",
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
          return { ...session, sujetId: evenement.sujetId, dureeCible: evenement.dureeCible };
        case "CHOISIR_SUJET":
          return session.sujetId === null ? session : { ...session, phase: "lancement" };
        default:
          return session;
      }

    case "lancement":
      switch (evenement.type) {
        case "RETOUR_AU_TIRAGE":
          return { ...session, phase: "tirage" };
        case "CHOISIR_PREPARATION":
          return { ...session, dureePreparation: evenement.minutes };
        case "CHOISIR_TRANSCRIPTION":
          return { ...session, transcriptionActive: evenement.active };
        case "DEMARRER":
          return {
            ...session,
            phase: "preparation",
            mode: evenement.mode,
            finChrono: evenement.maintenant + session.dureePreparation * MINUTE_MS,
          };
        default:
          return session;
      }

    case "preparation":
      switch (evenement.type) {
        case "CHANGER_MODE":
          return { ...session, mode: evenement.mode };
        case "FIN_PREPARATION":
          return session.finChrono === null ? session : { ...session, finChrono: null };
        case "PRET":
          // Seulement une fois la préparation finie : on ne lance pas la caméra par erreur.
          return session.finChrono === null ? versRestitution(session, evenement.maintenant) : session;
        case "TEMPS_ECOULE":
          // Fin de la préparation : on n'enregistre pas tout seul (après 30 min, la
          // personne n'est peut-être plus devant l'écran). On attend « Je commence ».
          return chronoFini(session, evenement.maintenant) ? { ...session, finChrono: null } : session;
        case "INTERRUPTION":
          // Après un rechargement, la caméra est coupée : on attend « Je suis prêt ».
          return { ...session, finChrono: null };
        default:
          return session;
      }

    case "restitution":
      switch (evenement.type) {
        case "TRANSCRIRE":
          return { ...session, transcription: evenement.texte };
        case "TERMINER":
          return versCorrection(session, evenement.maintenant);
        case "TEMPS_ECOULE":
          return chronoFini(session, evenement.maintenant)
            ? versCorrection(session, evenement.maintenant)
            : session;
        case "REFAIRE":
          return peutRecommencer(session) ? refaire(session) : session;
        case "INTERRUPTION":
          // L'enregistrement est perdu : on recommence si c'est encore possible,
          // sinon on passe à la correction (sans média). En mode écrit, le texte est sauvegardé.
          if (session.mode === "ecrit") return session;
          if (peutRecommencer(session)) return refaire(session);
          return { ...versCorrection(session, session.debutEnregistrement ?? 0), mode: "ecrit" };
        default:
          return session;
      }

    case "correction":
      switch (evenement.type) {
        case "BASCULER_POINT": {
          const { index } = evenement;
          if (!Number.isInteger(index) || index < 0) return session;
          const pointsCoches = session.pointsCoches.includes(index)
            ? session.pointsCoches.filter((i) => i !== index)
            : [...session.pointsCoches, index].sort((a, b) => a - b);
          return { ...session, pointsCoches };
        }
        case "TRANSCRIRE":
          // Le dernier morceau reconnu arrive souvent juste après la fin de l'enregistrement.
          return session.mode === "ecrit" ? session : { ...session, transcription: evenement.texte };
        case "ECRIRE_CORRECTIONS":
          return { ...session, corrections: evenement.texte };
        case "NOUVELLE_SESSION":
          return nouvelleSession(session);
        default:
          return session;
      }
  }
}
