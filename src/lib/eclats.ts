// Éclats de papier lancés quand la roue s'arrête : de petits fragments
// (bouts de fiches, de photocopies) qui jaillissent du pointeur puis retombent.
//
// La génération est pure (hasard injecté) ; l'affichage est fait en CSS, chaque
// éclat recevant sa trajectoire dans des variables (--dx, --monte, --tombe, --r).

export type Eclat = {
  /** Déplacement horizontal final, en pixels. */
  dx: number;
  /** Hauteur du saut (négatif = vers le haut), en pixels. */
  monte: number;
  /** Position verticale finale, en pixels. */
  tombe: number;
  /** Rotation finale, en degrés. */
  rotation: number;
  largeur: number;
  hauteur: number;
  couleur: string;
  /** Retard au départ, en ms : les éclats ne partent pas tous ensemble. */
  delai: number;
};

const entre = (min: number, max: number, r: number) => min + (max - min) * r;

export function genererEclats(
  nombre: number,
  couleurs: readonly string[],
  aleatoire: () => number = Math.random,
): Eclat[] {
  return Array.from({ length: nombre }, () => {
    // Plutôt vers les côtés que tout droit : un éventail.
    const angle = entre(-Math.PI * 0.85, Math.PI * 0.85, aleatoire());
    const force = entre(60, 170, aleatoire());
    return {
      dx: Math.sin(angle) * force,
      monte: -entre(30, 110, aleatoire()),
      tombe: entre(40, 190, aleatoire()),
      rotation: entre(-540, 540, aleatoire()),
      largeur: entre(6, 14, aleatoire()),
      hauteur: entre(4, 10, aleatoire()),
      couleur: couleurs[Math.floor(aleatoire() * couleurs.length)],
      delai: entre(0, 120, aleatoire()),
    };
  });
}
