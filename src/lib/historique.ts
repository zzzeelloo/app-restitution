// Historique des sessions terminées : la partie pure (création d'une entrée,
// statistiques). Le stockage dans IndexedDB est dans stockage-historique.ts.
//
// Une entrée est une **photo** de la session au moment où on la termine : on y
// recopie le titre du sujet et le texte des points couverts, et le score y est
// figé. Si le sujet change ou disparaît du catalogue, l'historique reste juste.

import { detailScore, type DetailScore, type NotesCriteres } from "./score";
import type { DureeRestitution, Mode, Session } from "./session";
import type { Format, Sujet } from "./sujet";

export type EntreeHistorique = {
  /** `session-<heure de début>` : terminer deux fois la même session ne crée pas de doublon. */
  id: string;
  /** Heure de fin (ms depuis 1970). */
  terminee: number;
  sujetId: string;
  titre: string;
  domaine: string;
  format: Format;
  dureeRestitution: DureeRestitution;
  mode: Mode;
  /** Nombre de restitutions faites (1 à 3). */
  essais: number;
  pointsCouverts: string[];
  nombrePoints: number;
  notesCriteres: NotesCriteres;
  score: DetailScore;
  notes: string;
  /** En mode écrit seulement. */
  texteRestitution: string;
  /** Un enregistrement du dernier essai est-il gardé ? */
  audio: boolean;
};

export function idSession(session: Session, maintenant: number): string {
  // `debut` existe toujours après le lancement ; l'heure de fin sert de secours.
  return `session-${session.debut ?? maintenant}`;
}

export function creerEntree(
  session: Session,
  sujet: Sujet,
  maintenant: number,
  audio: boolean,
): EntreeHistorique {
  const points = sujet.corrige.points_cles;
  return {
    id: idSession(session, maintenant),
    terminee: maintenant,
    sujetId: sujet.id,
    titre: sujet.titre,
    domaine: sujet.domaine,
    format: sujet.format,
    dureeRestitution: session.dureeRestitution,
    mode: session.mode,
    essais: session.recommencements + 1,
    pointsCouverts: points.filter((_, i) => session.pointsCoches.includes(i)),
    nombrePoints: points.length,
    notesCriteres: session.notesCriteres,
    score: detailScore(session.pointsCoches, points.length, session.notesCriteres),
    notes: session.notes,
    texteRestitution: session.mode === "ecrit" ? session.texteRestitution : "",
    audio,
  };
}

/** Les plus récentes d'abord. */
export function trierParDate(entrees: readonly EntreeHistorique[]): EntreeHistorique[] {
  return [...entrees].sort((a, b) => b.terminee - a.terminee);
}

export type Resume = {
  nombre: number;
  /** Score moyen sur 20, arrondi au dixième ; null sans session. */
  moyenne: number | null;
  meilleur: number | null;
};

export function resumer(entrees: readonly EntreeHistorique[]): Resume {
  if (entrees.length === 0) return { nombre: 0, moyenne: null, meilleur: null };
  const scores = entrees.map((e) => e.score.total);
  const somme = scores.reduce((a, b) => a + b, 0);
  return {
    nombre: entrees.length,
    moyenne: Math.round((10 * somme) / entrees.length) / 10,
    meilleur: Math.max(...scores),
  };
}
