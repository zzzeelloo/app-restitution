// Moteur d'animation de la roue : une boucle requestAnimationFrame qui écrit
// directement dans le DOM, sans passer par React.
//
// Pourquoi pas un état React ? 60 rendus par seconde pour un seul angle, ce
// serait comme redessiner toute la scène de cub3D pour bouger un sprite : on
// garde React pour la structure (les parts, les couleurs) et on modifie ici
// seulement deux propriétés CSS `transform` — que le navigateur sait animer
// sur la carte graphique, sans recalculer la mise en page.
//
// La physique (trajectoire d'un lancer, ressort de l'aiguille) est dans
// src/lib/roue.ts, pure et testée ; ce fichier ne fait que l'appliquer.

import {
  angleAuTemps,
  dureePlan,
  partSousLePointeur,
  pasRessort,
  ressortAuRepos,
  type Plan,
  type Ressort,
} from "@/lib/roue";

/** Pichenette donnée à l'aiguille au passage d'une séparation (degrés/s). */
const PICHENETTE = 420;
/** Au-delà, un relâcher compte comme un lancer (degrés par milliseconde). */
export const VITESSE_LANCER = 0.25;

type Glisse = {
  dernierAngle: number;
  dernierT: number;
  debutT: number;
  vitesse: number;
  parcouru: number;
};

export type Relacher = { vitesse: number; clic: boolean };

export class MoteurRoue {
  private angle: number;
  private nombre = 1;
  private part = 0;
  private ressort: Ressort = { angle: 0, vitesse: 0 };
  private lancer: { plan: Plan; debut: number; fin: () => void } | null = null;
  private glisse: Glisse | null = null;
  private raf: number | null = null;
  private derniereImage: number | null = null;

  constructor(
    private readonly rotor: HTMLElement,
    private readonly aiguille: HTMLElement,
    angle: number,
    /** Appelé quand une autre part passe sous l'aiguille (pour l'afficher en direct). */
    private readonly surPart: (indice: number) => void = () => {},
  ) {
    this.angle = angle;
    this.appliquer();
  }

  get angleActuel(): number {
    return this.angle;
  }

  get occupe(): boolean {
    return this.lancer !== null || this.glisse !== null;
  }

  changerNombre(nombre: number): void {
    this.nombre = Math.max(1, nombre);
    this.part = partSousLePointeur(this.angle, this.nombre);
    this.surPart(this.part);
  }

  /** Place la roue sans animation (mouvement réduit). */
  placer(angle: number): void {
    this.angle = angle;
    this.part = partSousLePointeur(angle, this.nombre);
    this.surPart(this.part);
    this.appliquer();
  }

  animer(plan: Plan, fin: () => void): void {
    this.lancer = { plan, debut: performance.now(), fin };
    this.demarrer();
  }

  // ── Lancer à la main ──

  saisir(x: number, y: number): boolean {
    if (this.lancer) return false;
    const t = performance.now();
    this.glisse = {
      dernierAngle: this.anglePointeur(x, y),
      dernierT: t,
      debutT: t,
      vitesse: 0,
      parcouru: 0,
    };
    this.demarrer();
    return true;
  }

  glisser(x: number, y: number): void {
    const g = this.glisse;
    if (!g) return;
    const a = this.anglePointeur(x, y);
    // Écart ramené dans [-180, 180) : passer de 179° à -179° fait 2°, pas 358°.
    const ecart = ((((a - g.dernierAngle) % 360) + 540) % 360) - 180;
    const t = performance.now();
    const dt = Math.max(1, t - g.dernierT);
    this.angle += ecart;
    // Vitesse lissée : un seul mouvement de souris saccadé ne fausse pas le lancer.
    g.vitesse = 0.6 * g.vitesse + 0.4 * (ecart / dt);
    g.parcouru += Math.abs(ecart);
    g.dernierAngle = a;
    g.dernierT = t;
  }

  relacher(): Relacher | null {
    const g = this.glisse;
    if (!g) return null;
    this.glisse = null;
    const t = performance.now();
    // Le doigt s'est arrêté avant de lâcher : pas d'élan.
    const vitesse = t - g.dernierT > 90 ? 0 : g.vitesse;
    const clic = g.parcouru < 3 && t - g.debutT < 350;
    return { vitesse, clic };
  }

  detruire(): void {
    if (this.raf !== null) cancelAnimationFrame(this.raf);
    this.raf = null;
  }

  // ── Boucle ──

  private demarrer(): void {
    if (this.raf !== null) return;
    this.derniereImage = null;
    this.raf = requestAnimationFrame(this.image);
  }

  private image = (t: number): void => {
    // Pas de temps borné : après un onglet en arrière-plan, pas de saut énorme.
    const dt = this.derniereImage === null ? 1 / 60 : Math.min((t - this.derniereImage) / 1000, 1 / 30);
    this.derniereImage = t;
    const avant = this.angle;

    let fin: (() => void) | null = null;
    if (this.lancer) {
      const ecoule = Math.max(0, t - this.lancer.debut);
      this.angle = angleAuTemps(this.lancer.plan, ecoule);
      if (ecoule >= dureePlan(this.lancer.plan)) {
        fin = this.lancer.fin;
        this.lancer = null;
      }
    }

    // Une séparation est passée sous l'aiguille : pichenette, dans le sens opposé au mouvement.
    const part = partSousLePointeur(this.angle, this.nombre);
    let impulsion = 0;
    if (part !== this.part && this.nombre > 1) {
      impulsion = -Math.sign(this.angle - avant) * PICHENETTE;
      this.part = part;
      this.surPart(part);
    }
    this.ressort = pasRessort(this.ressort, dt, impulsion);
    this.appliquer();
    fin?.();

    if (this.occupe || !ressortAuRepos(this.ressort)) {
      this.raf = requestAnimationFrame(this.image);
    } else {
      this.raf = null;
      this.ressort = { angle: 0, vitesse: 0 };
      this.appliquer();
    }
  };

  private appliquer(): void {
    this.rotor.style.transform = `rotate(${this.angle}deg)`;
    this.aiguille.style.transform = `rotate(${this.ressort.angle}deg)`;
  }

  /** Angle du pointeur de la souris autour du centre de la roue (0 = midi, sens horaire). */
  private anglePointeur(x: number, y: number): number {
    // Une rotation ne déplace pas le centre du cadre : le calcul reste juste pendant le geste.
    const r = this.rotor.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    return (Math.atan2(x - cx, -(y - cy)) * 180) / Math.PI;
  }
}
