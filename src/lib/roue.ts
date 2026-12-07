// Géométrie de la roue de tirage : du calcul pur, sans React ni DOM.
//
// Repère : les angles sont en degrés, comptés dans le sens des aiguilles d'une
// montre depuis le haut (midi), là où se trouve le pointeur. La part `i` sur `n`
// couvre [i × 360/n, (i+1) × 360/n].
//
// La roue tourne d'un angle `rotation` (sens horaire). Le point de la roue qui
// se trouve sous le pointeur est donc à l'angle -rotation (modulo 360).

/** Jusqu'à ce nombre de parts, le titre de chaque sujet tient dans sa part. */
export const SEUIL_TITRES = 24;
/** Au-delà, même les numéros se chevauchent : on écrit le nom des domaines. */
export const SEUIL_NUMEROS = 48;

export type Etiquettes = "titres" | "numeros" | "domaines";

/** Ce qu'on écrit sur la roue, selon le nombre de parts. */
export function modeEtiquettes(nombre: number): Etiquettes {
  if (nombre <= SEUIL_TITRES) return "titres";
  if (nombre <= SEUIL_NUMEROS) return "numeros";
  return "domaines";
}

/** Un domaine occupe une suite de parts consécutives (les sujets sont triés par domaine). */
export type Groupe = { domaine: string; debut: number; nombre: number };

/** Regroupe les parts consécutives d'un même domaine. */
export function groupesDomaines(sujets: readonly { domaine: string }[]): Groupe[] {
  const groupes: Groupe[] = [];
  sujets.forEach((s, i) => {
    const dernier = groupes.at(-1);
    if (dernier && dernier.domaine === s.domaine) dernier.nombre += 1;
    else groupes.push({ domaine: s.domaine, debut: i, nombre: 1 });
  });
  return groupes;
}

/** Tours complets ajoutés à chaque lancer, pour le spectacle. */
export const TOURS_PAR_LANCER = 5;

/** Ramène un angle dans [0, 360). */
export function normaliser(angle: number): number {
  return ((angle % 360) + 360) % 360;
}

export function taillePart(nombre: number): number {
  return 360 / nombre;
}

/** 1 = sens des aiguilles d'une montre, -1 = sens inverse (lancer à la main vers la gauche). */
export type Sens = 1 | -1;

/**
 * La rotation à atteindre pour que la part `indice` s'arrête sous le pointeur.
 * - `rotation` : rotation actuelle (on repart de là, sans jamais revenir en arrière) ;
 * - `tours` : tours complets en plus (0 = placement direct, sans spectacle) ;
 * - `decalage` : entre -0.5 et 0.5, la position dans la part (0 = le milieu),
 *   pour que la roue ne s'arrête pas toujours pile au centre ;
 * - `sens` : la roue avance (1) ou recule (-1).
 */
export function rotationCible(
  rotation: number,
  indice: number,
  nombre: number,
  tours: number,
  decalage = 0,
  sens: Sens = 1,
): number {
  const angleDansLaRoue = (indice + 0.5 + decalage) * taillePart(nombre);
  // On veut : rotation finale ≡ -angleDansLaRoue (mod 360).
  if (sens === 1) return rotation + tours * 360 + normaliser(-angleDansLaRoue - rotation);
  return rotation - tours * 360 - normaliser(rotation + angleDansLaRoue);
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

// ─── Animation ──────────────────────────────────────────────────────────────
//
// La roue est animée image par image (requestAnimationFrame), pas par une
// transition CSS : on sait ainsi à chaque image quelle part passe sous le
// pointeur (pour faire claquer l'aiguille), et un lancer à la main peut
// continuer à la vitesse donnée par le doigt. Ces fonctions calculent l'angle
// à un instant donné ; le composant se contente de les appeler.

export const easeOutQuint = (t: number) => 1 - (1 - t) ** 5;
export const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

/**
 * Un lancer en trois temps :
 * 1. l'élan : la roue recule un peu (`recul` degrés), comme une main qui arme ;
 * 2. la course : départ rapide, ralentissement très progressif jusqu'un peu
 *    après la cible (`depassement`) ;
 * 3. le retour : la roue revient se poser sur la cible.
 */
export type Plan = {
  depart: number;
  cible: number;
  recul: number;
  dureeRecul: number;
  dureeCourse: number;
  depassement: number;
  dureeRetour: number;
};

export function dureePlan(plan: Plan): number {
  return plan.dureeRecul + plan.dureeCourse + plan.dureeRetour;
}

/** L'angle de la roue `t` millisecondes après le début du lancer. */
export function angleAuTemps(plan: Plan, t: number): number {
  const { depart, cible, recul, dureeRecul, dureeCourse, depassement, dureeRetour } = plan;
  const elan = depart - recul;
  if (t < dureeRecul) return depart - recul * easeInOutSine(t / dureeRecul);
  t -= dureeRecul;
  const sommet = cible + depassement;
  if (t < dureeCourse) return elan + (sommet - elan) * easeOutQuint(t / dureeCourse);
  t -= dureeCourse;
  if (t < dureeRetour) return sommet + (cible - sommet) * easeInOutCubic(t / dureeRetour);
  return cible;
}

/**
 * Plan d'un lancer. Avec `vitesse` (degrés par milliseconde, donnée par le
 * doigt), pas d'élan, et la durée est choisie pour que la roue démarre
 * exactement à cette vitesse : le geste et l'animation se raccordent sans à-coup.
 * (La vitesse initiale d'easeOutQuint vaut 5 × distance / durée.)
 */
export function planLancer(
  depart: number,
  cible: number,
  nombre: number,
  vitesse: number | null,
): Plan {
  const sens = Math.sign(cible - depart) || 1;
  const depassement = sens * Math.min(taillePart(nombre) * 0.3, 5);
  const distance = Math.abs(cible + depassement - depart);
  const dureeCourse =
    vitesse === null
      ? 4600
      : Math.min(8000, Math.max(2500, (5 * distance) / Math.abs(vitesse)));
  return {
    depart,
    cible,
    recul: vitesse === null ? sens * 14 : 0,
    dureeRecul: vitesse === null ? 380 : 0,
    dureeCourse,
    depassement,
    dureeRetour: 650,
  };
}

/** Plan court pour revenir sur le sujet tiré quand on lâche la roue sans la lancer. */
export function planRetour(depart: number, cible: number): Plan {
  return {
    depart,
    cible,
    recul: 0,
    dureeRecul: 0,
    dureeCourse: 700,
    depassement: 0,
    dureeRetour: 0,
  };
}

/** Pour un lancer à la main : tours selon la force du geste. */
export function toursPourVitesse(vitesse: number): number {
  return Math.min(9, Math.max(3, Math.round(Math.abs(vitesse) * 4)));
}

// ─── Aiguille à ressort ─────────────────────────────────────────────────────
//
// L'aiguille est un petit ressort amorti : chaque fois qu'une séparation entre
// deux parts passe dessous, elle reçoit une pichenette puis revient en oscillant.
// Intégration d'Euler semi-implicite, comme dans un moteur physique de jeu.

export type Ressort = { angle: number; vitesse: number };

const RAIDEUR = 900; // 1/s² : rappel vers 0
const AMORTISSEMENT = 16; // 1/s : frottement
const ANGLE_MAX = 32; // degrés : l'aiguille bute

export function pasRessort(etat: Ressort, dtSecondes: number, impulsion = 0): Ressort {
  let vitesse = etat.vitesse + impulsion;
  vitesse += (-RAIDEUR * etat.angle - AMORTISSEMENT * vitesse) * dtSecondes;
  let angle = etat.angle + vitesse * dtSecondes;
  if (Math.abs(angle) > ANGLE_MAX) {
    angle = Math.sign(angle) * ANGLE_MAX;
    vitesse = 0;
  }
  return { angle, vitesse };
}

export function ressortAuRepos(etat: Ressort): boolean {
  return Math.abs(etat.angle) < 0.05 && Math.abs(etat.vitesse) < 0.5;
}
