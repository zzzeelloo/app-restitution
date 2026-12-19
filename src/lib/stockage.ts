// Sauvegarde de la session en cours dans localStorage, pour survivre à un
// rechargement de page. La clé porte un numéro de version : quand le format de
// `Session` change, on change de version et les anciennes sauvegardes sont ignorées.

import type { Session } from "./session";

// v6 : étape 9 (préparation, vidéo, transcription, correction ; plus de recherche).
// v7 : préparation de 15 à 30 min au lieu de 1 à 3.
const CLE = "restitution:session:v7";
const PHASES = ["tirage", "lancement", "preparation", "restitution", "correction"];
const MODES = ["video", "audio", "ecrit"];

/**
 * Relit une sauvegarde. Renvoie null si elle est absente, illisible ou incohérente.
 * `sujetExiste` dit si un id est dans le catalogue (un sujet peut avoir été retiré).
 */
export function decoderSession(
  brut: string | null,
  sujetExiste: (id: string) => boolean,
): Session | null {
  if (brut === null) return null;
  try {
    const session = JSON.parse(brut) as Session;
    if (!PHASES.includes(session.phase)) return null;
    if (!MODES.includes(session.mode)) return null;
    if (typeof session.transcription !== "string") return null;
    if (!Array.isArray(session.filtres?.domaines)) return null;
    if (session.sujetId === null) {
      // Sans sujet, on ne peut être qu'au tirage.
      if (session.phase !== "tirage") return null;
    } else if (!sujetExiste(session.sujetId)) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function chargerSession(sujetExiste: (id: string) => boolean): Session | null {
  return decoderSession(localStorage.getItem(CLE), sujetExiste);
}

export function sauvegarderSession(session: Session): void {
  localStorage.setItem(CLE, JSON.stringify(session));
}
