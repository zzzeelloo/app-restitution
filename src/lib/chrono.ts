// Le chrono ne décompte rien : on stocke l'heure de fin, et le temps restant
// se calcule à chaque affichage. Un rechargement de page ou un onglet mis en
// veille ne le fait donc jamais dériver.

export const MINUTE_MS = 60_000;
export const HEURE_MS = 60 * MINUTE_MS;
export const JOUR_MS = 24 * HEURE_MS;

/** Millisecondes restantes avant `finChrono`, jamais négatives. */
export function tempsRestant(finChrono: number, maintenant: number): number {
  return Math.max(0, finChrono - maintenant);
}

/** Affiche une durée en « MM:SS ». On arrondit au-dessus : 29,4 s restantes affichent 00:30. */
export function formaterDuree(ms: number): string {
  const totalSecondes = Math.ceil(Math.max(0, ms) / 1000);
  const minutes = Math.floor(totalSecondes / 60);
  const secondes = totalSecondes % 60;
  return `${String(minutes).padStart(2, "0")}:${String(secondes).padStart(2, "0")}`;
}

/** Une attente longue, lisible : « 23 h 05 », « 12 min », « moins d'une minute ». */
export function formaterAttente(ms: number): string {
  const minutes = Math.ceil(Math.max(0, ms) / MINUTE_MS);
  if (minutes <= 0) return "moins d'une minute";
  if (minutes < 60) return `${minutes} min`;
  const heures = Math.floor(minutes / 60);
  return `${heures} h ${String(minutes % 60).padStart(2, "0")}`;
}
