// Moteur d'animation du bandeau : même principe que moteurRoue.ts (une boucle
// requestAnimationFrame qui écrit directement le `transform`), mais en ligne
// droite. Le repère central reçoit une pichenette à chaque fiche qui passe.

import { ficheSousLeRepere } from "@/lib/bandeau";
import {
  angleAuTemps,
  dureePlan,
  pasRessort,
  ressortAuRepos,
  type Plan,
  type Ressort,
} from "@/lib/roue";

/** Pichenette donnée au repère au passage d'une fiche (degrés/s). */
const PICHENETTE = 360;

export class MoteurBandeau {
  private x = 0;
  private pas = 1;
  private fiche = 0;
  private ressort: Ressort = { angle: 0, vitesse: 0 };
  private lancer: { plan: Plan; debut: number; fin: () => void } | null = null;
  private raf: number | null = null;
  private derniereImage: number | null = null;

  constructor(
    private readonly rangee: HTMLElement,
    private readonly repere: HTMLElement,
  ) {}

  get position(): number {
    return this.x;
  }

  get occupe(): boolean {
    return this.lancer !== null;
  }

  /** Place la rangée sans animation. */
  placer(x: number, pas: number): void {
    this.x = x;
    this.pas = pas;
    this.fiche = ficheSousLeRepere(x, pas);
    this.appliquer();
  }

  animer(plan: Plan, pas: number, fin: () => void): void {
    this.pas = pas;
    this.lancer = { plan, debut: performance.now(), fin };
    if (this.raf === null) {
      this.derniereImage = null;
      this.raf = requestAnimationFrame(this.image);
    }
  }

  detruire(): void {
    if (this.raf !== null) cancelAnimationFrame(this.raf);
    this.raf = null;
  }

  private image = (t: number): void => {
    const dt =
      this.derniereImage === null ? 1 / 60 : Math.min((t - this.derniereImage) / 1000, 1 / 30);
    this.derniereImage = t;
    const avant = this.x;

    let fin: (() => void) | null = null;
    if (this.lancer) {
      const ecoule = Math.max(0, t - this.lancer.debut);
      this.x = angleAuTemps(this.lancer.plan, ecoule);
      if (ecoule >= dureePlan(this.lancer.plan)) {
        fin = this.lancer.fin;
        this.lancer = null;
      }
    }

    const fiche = ficheSousLeRepere(this.x, this.pas);
    let impulsion = 0;
    if (fiche !== this.fiche) {
      impulsion = Math.sign(this.x - avant) * PICHENETTE;
      this.fiche = fiche;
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
    this.rangee.style.transform = `translate3d(${this.x}px, 0, 0)`;
    this.repere.style.transform = `rotate(${this.ressort.angle}deg)`;
  }
}
