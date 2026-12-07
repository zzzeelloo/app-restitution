"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  construireBande,
  finDeBande,
  planBandeau,
  POSITION_TIREE,
  positionFiche,
} from "@/lib/bandeau";
import { couleurDomaine } from "@/lib/couleurs";
import { libelleDomaine, LIBELLES_FORMAT } from "@/lib/libelles";
import { numeroDossier } from "@/lib/roue";
import type { Sujet } from "@/lib/sujet";
import { MoteurBandeau } from "./moteurBandeau";

/** Un défilement demandé par l'écran : le sujet est déjà tiré. */
export type LancerBandeau = {
  /** Change à chaque lancer (c'est lui qui déclenche l'animation). */
  numero: number;
  sujetId: string;
  /** Entre -0.4 et 0.4 : où la rangée s'arrête dans la fiche avant de se recentrer. */
  decalage: number;
};

type Props = {
  sujets: readonly Sujet[];
  numeros: ReadonlyMap<string, number>;
  sujetId: string | null;
  enRotation: boolean;
  lancer: LancerBandeau | null;
  arrivee: () => void;
};

/** Écart entre deux fiches, en pixels (doit suivre `gap-3` de la rangée). */
const ECART = 12;

function mouvementReduit(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type Etat = { bande: Sujet[]; indice: number };

/** Rangée de départ : centrée sur le sujet déjà tiré, sinon sur un sujet quelconque. */
function rangeeAuRepos(sujets: readonly Sujet[], sujetId: string | null): Etat {
  const centre = sujets.find((s) => s.id === sujetId) ?? sujets[0];
  if (!centre) return { bande: [], indice: 0 };
  return { bande: construireBande(sujets, centre), indice: POSITION_TIREE };
}

function Fiche({
  sujet,
  numero,
  etat,
}: {
  sujet: Sujet;
  numero: number;
  etat: "normale" | "tiree" | "eteinte";
}) {
  const { fond, texte } = couleurDomaine(sujet.domaine);
  return (
    <div
      className={`fiche flex h-[200px] w-[148px] shrink-0 flex-col border-2 border-encre bg-papier-clair sm:h-[220px] sm:w-[176px] ${
        etat === "tiree" ? "fiche-tiree" : etat === "eteinte" ? "fiche-eteinte" : ""
      }`}
    >
      <div
        className="flex items-center justify-between gap-2 border-b-2 border-encre px-2 py-1.5 font-mono text-[10px] uppercase tracking-wider"
        style={{ backgroundColor: fond, color: texte }}
      >
        <span className="truncate">{libelleDomaine(sujet.domaine)}</span>
        <span className="shrink-0">N° {numeroDossier(numero)}</span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <span className="self-start border border-encre px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider">
          {LIBELLES_FORMAT[sujet.format]}
        </span>
        <p className="line-clamp-5 text-[15px] font-bold leading-tight sm:text-base">
          {sujet.titre}
        </p>
      </div>
      <div className="h-2 border-t-2 border-encre" style={{ backgroundColor: fond }} />
    </div>
  );
}

/**
 * Le bandeau : une rangée de fiches qui défile sous un repère fixe et s'arrête
 * sur le sujet tiré. Comme la roue, il ne décide rien : l'écran tire au sort.
 */
export default function Bandeau({ sujets, numeros, sujetId, enRotation, lancer, arrivee }: Props) {
  const [etat, setEtat] = useState<Etat>(() => rangeeAuRepos(sujets, sujetId));
  const fenetre = useRef<HTMLDivElement>(null);
  const rangee = useRef<HTMLDivElement>(null);
  const repere = useRef<HTMLDivElement>(null);
  const moteur = useRef<MoteurBandeau | null>(null);
  /** Le défilement à lancer une fois la nouvelle rangée dans le DOM. */
  const aLancer = useRef<{ depart: number; decalage: number } | null>(null);

  /** Largeur d'une fiche plus l'écart : mesurée, car elle change sur mobile. */
  function pas(): number {
    // offsetWidth et non getBoundingClientRect : la largeur de mise en page, sans
    // l'effet de l'animation d'entrée de l'écran (un léger zoom fausserait tout).
    const fiche = rangee.current?.firstElementChild;
    return fiche instanceof HTMLElement ? fiche.offsetWidth + ECART : 188;
  }

  // useLayoutEffect, comme le placement plus bas : les effets « layout » passent
  // avant les effets ordinaires, et le moteur doit exister avant d'être placé.
  useLayoutEffect(() => {
    if (!rangee.current || !repere.current) return;
    const m = new MoteurBandeau(rangee.current, repere.current);
    moteur.current = m;
    return () => m.detruire();
  }, []);

  // Les domaines changent (au repos) : nouvelle rangée.
  const cle = sujets.map((s) => s.id).join();
  const premiereCle = useRef(cle);
  useEffect(() => {
    if (cle === premiereCle.current) return;
    premiereCle.current = cle;
    setEtat(rangeeAuRepos(sujets, sujetId));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seule la liste des sujets compte
  }, [cle]);

  // L'écran demande un défilement : on garde les fiches visibles au début de la
  // nouvelle rangée, pour partir sans saut.
  const surArrivee = useRef(arrivee);
  useEffect(() => {
    surArrivee.current = arrivee;
  });
  useEffect(() => {
    if (!lancer) return;
    const tire = sujets.find((s) => s.id === lancer.sujetId);
    if (!tire) return;
    setEtat((e) => {
      const { raccord, indice } = finDeBande(e.bande, e.indice);
      aLancer.current = { depart: indice, decalage: lancer.decalage };
      return {
        bande: construireBande(sujets, tire, raccord),
        indice: POSITION_TIREE,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- un lancer = un numéro
  }, [lancer]);

  // Après chaque rendu de la rangée : soit on lance le défilement, soit on se
  // place sur la fiche courante (premier affichage, changement de domaines).
  useLayoutEffect(() => {
    const m = moteur.current;
    if (!m) return;
    const p = pas();
    const lance = aLancer.current;
    aLancer.current = null;
    if (!lance) {
      if (!m.occupe) m.placer(positionFiche(etat.indice, p), p);
      return;
    }
    const depart = positionFiche(lance.depart, p);
    const cible = positionFiche(etat.indice, p);
    const fin = () => surArrivee.current();
    if (mouvementReduit()) {
      m.placer(cible, p);
      requestAnimationFrame(fin);
      return;
    }
    m.placer(depart, p);
    m.animer(planBandeau(depart, cible, p, lance.decalage), p, fin);
  }, [etat]);

  // La fenêtre change de taille (rotation du téléphone) : on se recale.
  useEffect(() => {
    const surRedimension = () => {
      const m = moteur.current;
      if (m && !m.occupe) {
        const p = pas();
        m.placer(positionFiche(etat.indice, p), p);
      }
    };
    window.addEventListener("resize", surRedimension);
    return () => window.removeEventListener("resize", surRedimension);
  }, [etat]);

  const resultat = !enRotation && sujetId !== null && etat.bande[etat.indice]?.id === sujetId;

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={fenetre}
        aria-hidden
        className="relative border-2 border-encre bg-encre shadow-[6px_6px_0_var(--color-signal)]"
      >
        {/* La rangée part du centre : la fiche `i` est sous le repère quand x = -(i + 0.5) × pas. */}
        <div className="bandeau overflow-hidden py-6">
          <div className="relative left-1/2 w-0">
            <div ref={rangee} className="flex w-max gap-3 will-change-transform">
              {etat.bande.map((sujet, i) => (
                <Fiche
                  key={i}
                  sujet={sujet}
                  numero={numeros.get(sujet.id) ?? 0}
                  etat={!resultat ? "normale" : i === etat.indice ? "tiree" : "eteinte"}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Le repère : un trait rouge au centre, et un taquet en haut qui claque. */}
        {/* Le trait reste dans les marges, pour ne pas barrer le titre de la fiche. */}
        <div className="pointer-events-none absolute left-1/2 top-0 h-6 w-[3px] -translate-x-1/2 bg-signal" />
        <div className="pointer-events-none absolute bottom-0 left-1/2 h-6 w-[3px] -translate-x-1/2 bg-signal" />
        <div className="pointer-events-none absolute left-1/2 top-0 w-7 -translate-x-1/2">
          <div ref={repere} className="origin-top will-change-transform">
            <svg viewBox="0 0 24 22" className="w-full">
              <path
                d="M2 0 H22 L12 20 Z"
                fill="var(--color-signal)"
                stroke="var(--color-papier)"
                strokeWidth={2}
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
        <div className="pointer-events-none absolute bottom-0 left-1/2 w-7 -translate-x-1/2">
          <svg viewBox="0 0 24 22" className="w-full">
            <path
              d="M2 22 H22 L12 2 Z"
              fill="var(--color-signal)"
              stroke="var(--color-papier)"
              strokeWidth={2}
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
      <p className="meta" aria-hidden>
        Les dossiers défilent, le repère rouge désigne votre sujet
      </p>
    </div>
  );
}
