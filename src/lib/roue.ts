// Géométrie de la roue de tirage : du calcul pur, sans React ni DOM.
//
// Repère : les angles sont en degrés, comptés dans le sens des aiguilles d'une
// montre depuis le haut (midi), là où se trouve le pointeur. La part `i` sur `n`
// couvre [i × 360/n, (i+1) × 360/n].
//
// La roue tourne d'un angle `rotation` (sens horaire). Le point de la roue qui
// se trouve sous le pointeur est donc à l'angle -rotation (modulo 360).

/** Au-delà, les titres ne tiennent plus : on écrit le numéro du dossier. */
export const SEUIL_TITRES = 16;

/** Tours complets ajoutés à chaque lancer, pour le spectacle. */
export const TOURS_PAR_LANCER = 5;

/** Ramène un angle dans [0, 360). */
export function normaliser(angle: number): number {
  return ((angle % 360) + 360) % 360;
}

export function taillePart(nombre: number): number {
  return 360 / nombre;
}

/**
 * La rotation à atteindre pour que la part `indice` s'arrête sous le pointeur.
 * - `rotation` : rotation actuelle (on repart de là, la roue ne recule jamais) ;
 * - `tours` : tours complets en plus (0 = placement direct, sans spectacle) ;
 * - `decalage` : entre -0.5 et 0.5, la position dans la part (0 = le milieu),
 *   pour que la roue ne s'arrête pas toujours pile au centre.
 */
export function rotationCible(
  rotation: number,
  indice: number,
  nombre: number,
  tours: number,
  decalage = 0,
): number {
  const angleDansLaRoue = (indice + 0.5 + decalage) * taillePart(nombre);
  // On veut : rotation finale ≡ -angleDansLaRoue (mod 360).
  const reste = normaliser(-angleDansLaRoue - rotation);
  return rotation + tours * 360 + reste;
}

/** La part qui est sous le pointeur pour une rotation donnée. */
export function partSousLePointeur(rotation: number, nombre: number): number {
  return Math.floor(normaliser(-rotation) / taillePart(nombre)) % nombre;
}

function point(angle: number, rayon: number): [number, number] {
  const rad = (angle * Math.PI) / 180;
  return [rayon * Math.sin(rad), -rayon * Math.cos(rad)];
}

const arrondi = (x: number) => Math.round(x * 1000) / 1000;

/** Chemin SVG d'une part (centre en 0,0). Une seule part : un disque entier. */
export function cheminPart(indice: number, nombre: number, rayon: number): string {
  if (nombre === 1) {
    return `M 0 ${-rayon} A ${rayon} ${rayon} 0 1 1 0 ${rayon} A ${rayon} ${rayon} 0 1 1 0 ${-rayon} Z`;
  }
  const debut = indice * taillePart(nombre);
  const fin = debut + taillePart(nombre);
  const [x1, y1] = point(debut, rayon).map(arrondi);
  const [x2, y2] = point(fin, rayon).map(arrondi);
  const grandArc = fin - debut > 180 ? 1 : 0;
  return `M 0 0 L ${x1} ${y1} A ${rayon} ${rayon} 0 ${grandArc} 1 ${x2} ${y2} Z`;
}

/** Angle du milieu de la part, pour y poser son étiquette. */
export function milieuPart(indice: number, nombre: number): number {
  return (indice + 0.5) * taillePart(nombre);
}

/** « 7 » → « 007 » : le numéro de dossier, en police mono. */
export function numeroDossier(numero: number): string {
  return String(numero).padStart(3, "0");
}

/** Coupe un titre trop long pour sa part, avec des points de suspension. */
export function tronquer(texte: string, max: number): string {
  return texte.length <= max ? texte : `${texte.slice(0, max - 1).trimEnd()}…`;
}
