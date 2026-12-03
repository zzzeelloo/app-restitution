// Le chrono ne décompte rien : on stocke l'heure de fin, et le temps restant
// se calcule à chaque affichage. Un rechargement de page ou un onglet mis en
// veille ne le fait donc jamais dériver.

export const MINUTE_MS = 60_000;
export const DUREE_RECHERCHE_MS = 30 * MINUTE_MS;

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
