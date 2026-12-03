// Sauvegarde de la session en cours dans localStorage, pour survivre à un
// rechargement de page. La clé porte un numéro de version : si le format de
// `Session` change, on passe à v2 et les anciennes sauvegardes sont ignorées.

import type { Session } from "./session";
import { trouverSujet } from "./sujet";

const CLE = "restitution:session:v1";
const PHASES = ["lancement", "recherche", "restitution", "bilan"];

/** Relit une sauvegarde. Renvoie null si elle est absente, illisible ou incohérente. */
export function decoderSession(brut: string | null): Session | null {
  if (brut === null) return null;
  try {
    const session = JSON.parse(brut) as Session;
    if (!PHASES.includes(session.phase)) return null;
    if (!trouverSujet(session.sujetId)) return null;
    return session;
  } catch {
    return null;
  }
}

export function chargerSession(): Session | null {
  return decoderSession(localStorage.getItem(CLE));
}

export function sauvegarderSession(session: Session): void {
  localStorage.setItem(CLE, JSON.stringify(session));
}
