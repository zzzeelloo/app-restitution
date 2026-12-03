// Sauvegarde de la session en cours dans localStorage, pour survivre à un
// rechargement de page. La clé porte un numéro de version : quand le format de
// `Session` change, on change de version et les anciennes sauvegardes sont ignorées.

import type { Session } from "./session";

// v3 : étape 5 (phase tirage, filtres, changement de sujet, sujet null au tirage).
const CLE = "restitution:session:v3";
const PHASES = ["tirage", "lancement", "recherche", "preparation", "restitution", "reecoute", "bilan"];
const MODES = ["oral", "ecrit"];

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
    if (typeof session.changementUtilise !== "boolean") return null;
    if (typeof session.filtres !== "object" || session.filtres === null) return null;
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
