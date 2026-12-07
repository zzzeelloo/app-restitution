"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { couleurDomaine } from "@/lib/couleurs";
import { libelleDomaine } from "@/lib/libelles";
import {
  cheminPart,
  groupesDomaines,
  milieuPart,
  modeEtiquettes,
  numeroDossier,
  planLancer,
  planRetour,
  rotationCible,
  taillePart,
  tronquer,
} from "@/lib/roue";
import type { Sujet } from "@/lib/sujet";
import { MoteurRoue, VITESSE_LANCER } from "./moteurRoue";

const RAYON = 100;

/** Un lancer demandé par l'écran : le sujet est déjà tiré, la roue n'a plus qu'à y aller. */
export type Lancer = {
  /** Change à chaque lancer (c'est lui qui déclenche l'animation). */
  numero: number;
  indice: number;
  nombre: number;
  tours: number;
  decalage: number;
  /** Vitesse du geste (degrés/ms, signe = sens), ou null pour un lancer au bouton. */
  vitesse: number | null;
};

type Props = {
  /** Les parts, dans l'ordre (voir filtrerSujets). */
  sujets: readonly Sujet[];
  /** Numéro de dossier de chaque sujet (sa place dans le catalogue complet). */
  numeros: ReadonlyMap<string, number>;
  /** Le sujet sous le pointeur, mis en valeur une fois la roue arrêtée. */
  sujetId: string | null;
  enRotation: boolean;
  lancer: Lancer | null;
  /** Y a-t-il un autre sujet à tirer ? */
  peutLancer: boolean;
  /** Clic, touche ou geste : l'écran tire un sujet au sort et renvoie un `lancer`. */
  demanderLancer: (vitesse: number | null) => void;
  /** La roue est arrêtée sur le sujet du dernier lancer. */
  arrivee: () => void;
};

/** Place pour le texte, le long du rayon, entre le moyeu et le bord. */
const LONGUEUR_ETIQUETTE = 72;

/** Taille du texte et longueur max d'un titre, selon le nombre de parts. */
function typo(nombre: number): { taille: number; max: number } {
  const taille =
    nombre <= 4 ? 8 : nombre <= 8 ? 6.5 : nombre <= 12 ? 5.5 : nombre <= 24 ? 4.6 : 4.2;
  // Une lettre fait à peu près 0,55 fois la taille du texte en largeur.
  return { taille, max: Math.floor(LONGUEUR_ETIQUETTE / (taille * 0.55)) };
}

function mouvementReduit(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * La roue, dessinée en SVG. Elle ne décide rien : l'écran tire le sujet au sort,
 * et la roue s'y rend. On peut aussi l'attraper et la lancer d'un geste.
 */
export default function Roue({
  sujets,
  numeros,
  sujetId,
  enRotation,
  lancer,
  peutLancer,
  demanderLancer,
  arrivee,
}: Props) {
  const nombre = sujets.length;
  const etiquettes = modeEtiquettes(nombre);
  const titres = etiquettes === "titres";
  const { taille, max } = typo(nombre);
  const groupes = etiquettes === "domaines" ? groupesDomaines(sujets) : [];
  const resultat = !enRotation && sujetId !== null;

  // Au chargement, la roue montre directement le sujet déjà tiré.
  const [angleInitial] = useState(() => {
    const indice = sujets.findIndex((s) => s.id === sujetId);
    return indice < 0 ? 0 : rotationCible(0, indice, nombre, 0);
  });
  const [saisie, setSaisie] = useState(false);

  const cadre = useRef<HTMLDivElement>(null);
  const rotor = useRef<HTMLDivElement>(null);
  const aiguille = useRef<HTMLDivElement>(null);
  const moteur = useRef<MoteurRoue | null>(null);

  // Le lecteur sous la roue affiche en direct le sujet sous l'aiguille. Il change
  // jusqu'à 60 fois par seconde : le moteur écrit directement dans le DOM.
  const lecteurPuce = useRef<HTMLSpanElement>(null);
  const lecteurNumero = useRef<HTMLSpanElement>(null);
  const lecteurTitre = useRef<HTMLSpanElement>(null);
  const partsCourantes = useRef(sujets);
  useEffect(() => {
    partsCourantes.current = sujets;
  });

  useEffect(() => {
    if (!rotor.current || !aiguille.current) return;
    const afficher = (indice: number) => {
      const sujet = partsCourantes.current[indice];
      if (!sujet || !lecteurTitre.current || !lecteurNumero.current || !lecteurPuce.current) return;
      lecteurTitre.current.textContent = sujet.titre;
      lecteurNumero.current.textContent = `N° ${numeroDossier(numeros.get(sujet.id) ?? 0)}`;
      lecteurPuce.current.style.backgroundColor = couleurDomaine(sujet.domaine).fond;
    };
    const m = new MoteurRoue(rotor.current, aiguille.current, angleInitial, afficher);
    moteur.current = m;
    return () => m.detruire();
  }, [angleInitial, numeros]);

  useEffect(() => {
    moteur.current?.changerNombre(nombre);
  }, [nombre]);

  // Les domaines changent : la roue rebondit, comme un jeu de cartes qu'on rebat.
  const cle = sujets.map((s) => s.id).join();
  const premiereCle = useRef(cle);
  useEffect(() => {
    if (cle === premiereCle.current || mouvementReduit()) return;
    cadre.current?.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(0.94) rotate(-2deg)" },
        { transform: "scale(1.02) rotate(1deg)" },
        { transform: "scale(1)" },
      ],
      { duration: 520, easing: "cubic-bezier(0.3, 1.4, 0.5, 1)" },
    );
  }, [cle]);

  // L'écran a demandé un lancer : on part de l'angle actuel vers la part tirée.
  const surArrivee = useRef(arrivee);
  useEffect(() => {
    surArrivee.current = arrivee;
  });
  useEffect(() => {
    const m = moteur.current;
    if (!lancer || !m) return;
    const sens = lancer.vitesse !== null && lancer.vitesse < 0 ? -1 : 1;
    const depart = m.angleActuel;
    const cible = rotationCible(
      depart,
      lancer.indice,
      lancer.nombre,
      lancer.tours,
      lancer.decalage,
      sens,
    );
    const fin = () => surArrivee.current();
    if (mouvementReduit()) {
      m.placer(cible);
      requestAnimationFrame(fin);
      return;
    }
    m.animer(planLancer(depart, cible, lancer.nombre, lancer.vitesse), fin);
  }, [lancer]);

  /** Lâchée sans élan : la roue revient se poser sur le sujet tiré (au plus court). */
  function revenir() {
    const m = moteur.current;
    const indice = sujets.findIndex((s) => s.id === sujetId);
    if (!m || indice < 0) return;
    const avant = rotationCible(m.angleActuel, indice, nombre, 0, 0, 1);
    const arriere = rotationCible(m.angleActuel, indice, nombre, 0, 0, -1);
    const cible = avant - m.angleActuel < m.angleActuel - arriere ? avant : arriere;
    if (mouvementReduit()) m.placer(cible);
    else m.animer(planRetour(m.angleActuel, cible), () => {});
  }

  function saisir(e: PointerEvent<HTMLDivElement>) {
    if (enRotation || e.button !== 0) return;
    if (!moteur.current?.saisir(e.clientX, e.clientY)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setSaisie(true);
  }

  function lacher() {
    const geste = moteur.current?.relacher();
    setSaisie(false);
    if (!geste) return;
    const lance = geste.clic || Math.abs(geste.vitesse) > VITESSE_LANCER;
    if (lance && peutLancer) demanderLancer(geste.clic ? null : geste.vitesse);
    else revenir();
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div ref={cadre} className="relative aspect-square w-full max-w-[min(680px,74vh)]">
        {/* Ombre « imprimée » décalée, sous la roue. */}
        <div className="absolute inset-[1%] translate-x-2 translate-y-2 rounded-full bg-encre" />

        <div
          ref={rotor}
          aria-hidden
          className={`absolute inset-0 rounded-full will-change-transform ${
            enRotation ? "" : saisie ? "cursor-grabbing" : "cursor-grab"
          }`}
          style={{
            transform: `rotate(${angleInitial}deg)`,
            touchAction: "pan-y",
          }}
          onPointerDown={saisir}
          onPointerMove={(e) => moteur.current?.glisser(e.clientX, e.clientY)}
          onPointerUp={lacher}
          onPointerCancel={lacher}
        >
          <svg
            viewBox="-106 -106 212 212"
            className="roue size-full select-none"
            data-occupee={enRotation || saisie || undefined}
          >
            <circle
              r={104}
              fill="var(--color-papier)"
              stroke="var(--color-encre)"
              strokeWidth={3}
            />
            {sujets.map((sujet, i) => {
              const { fond, texte } = couleurDomaine(sujet.domaine);
              const angle = milieuPart(i, nombre);
              // Sur la moitié gauche, le texte est retourné pour ne pas être à l'envers.
              const gauche = angle > 180;
              const etiquette = titres
                ? tronquer(sujet.titre, max)
                : `N° ${numeroDossier(numeros.get(sujet.id) ?? 0)}`;
              // Direction du milieu de la part : la part s'avance dans ce sens au survol.
              const rad = (angle * Math.PI) / 180;
              const style = {
                "--dx": `${(Math.sin(rad) * 3).toFixed(2)}px`,
                "--dy": `${(-Math.cos(rad) * 3).toFixed(2)}px`,
              } as CSSProperties;
              const classe = [
                "roue-part",
                resultat && sujet.id === sujetId && "roue-part-choisie",
                resultat && sujet.id !== sujetId && "roue-part-eteinte",
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <g key={sujet.id} className={classe} style={style}>
                  <title>{sujet.titre}</title>
                  <path
                    d={cheminPart(i, nombre, RAYON)}
                    fill={fond}
                    stroke="var(--color-papier)"
                    strokeWidth={nombre > 30 ? 0.4 : 0.8}
                  />
                  {etiquettes !== "domaines" && (
                    <text
                      transform={`rotate(${gauche ? angle + 90 : angle - 90})`}
                      x={gauche ? -(RAYON - 7) : RAYON - 7}
                      textAnchor={gauche ? "start" : "end"}
                      dominantBaseline="central"
                      fill={texte}
                      fontSize={taille}
                      fontWeight={titres ? 600 : 500}
                      fontFamily={titres ? "var(--font-sans)" : "var(--font-mono)"}
                    >
                      {etiquette}
                    </text>
                  )}
                </g>
              );
            })}
            {/* Roue pleine : un trait épais entre les domaines, et leur nom en travers. */}
            {groupes.map((g) => {
              const debut = g.debut * taillePart(nombre);
              const rad = (debut * Math.PI) / 180;
              const milieu = (g.debut + g.nombre / 2) * taillePart(nombre);
              const gauche = milieu > 180;
              const { texte } = couleurDomaine(g.domaine);
              const largeur = g.nombre * taillePart(nombre);
              return (
                <g key={`groupe-${g.domaine}`} className="pointer-events-none">
                  {groupes.length > 1 && (
                    <line
                      x1={0}
                      y1={0}
                      x2={Math.sin(rad) * RAYON}
                      y2={-Math.cos(rad) * RAYON}
                      stroke="var(--color-papier)"
                      strokeWidth={1.6}
                    />
                  )}
                  {largeur >= 12 && (
                    <text
                      transform={`rotate(${gauche ? milieu + 90 : milieu - 90})`}
                      x={gauche ? -(RAYON - 8) : RAYON - 8}
                      textAnchor={gauche ? "start" : "end"}
                      dominantBaseline="central"
                      fill={texte}
                      fontSize={largeur >= 24 ? 6.4 : 5}
                      fontWeight={600}
                      fontFamily="var(--font-mono)"
                      letterSpacing={0.8}
                      paintOrder="stroke"
                      stroke={couleurDomaine(g.domaine).fond}
                      strokeWidth={2.4}
                    >
                      {libelleDomaine(g.domaine).toUpperCase()}
                    </text>
                  )}
                </g>
              );
            })}
            {/* Petits clous entre les parts : ce sont eux qui font claquer l'aiguille. */}
            {nombre > 1 &&
              nombre <= 40 &&
              sujets.map((sujet, i) => {
                const rad = (i * 360 * Math.PI) / nombre / 180;
                return (
                  <circle
                    key={`clou-${sujet.id}`}
                    cx={Math.sin(rad) * 98}
                    cy={-Math.cos(rad) * 98}
                    r={1.6}
                    fill="var(--color-encre)"
                  />
                );
              })}
          </svg>
        </div>

        {/* Moyeu : c'est aussi le bouton, pour le clavier. */}
        <button
          type="button"
          className="moyeu group absolute left-1/2 top-1/2 flex aspect-square w-[16%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-papier bg-encre transition-transform duration-200 hover:scale-110 active:scale-95 disabled:cursor-not-allowed disabled:hover:scale-100"
          onClick={() => demanderLancer(null)}
          disabled={enRotation || !peutLancer}
          aria-label="Lancer la roue"
        >
          <span
            className={`size-1/3 rounded-full bg-signal transition-transform duration-300 group-hover:scale-150 ${
              enRotation ? "animate-ping" : ""
            }`}
          />
        </button>

        {/* Aiguille fixe, à midi ; le moteur la fait claquer au passage des clous. */}
        <div className="absolute left-1/2 top-0 w-8 -translate-x-1/2 -translate-y-3">
          <div ref={aiguille} className="origin-[50%_18%] will-change-transform">
            <svg viewBox="0 0 24 30" className="w-full drop-shadow-[2px_2px_0_var(--color-encre)]">
              <path
                d="M2 3 H22 L12 28 Z"
                fill="var(--color-signal)"
                stroke="var(--color-encre)"
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
              <circle cx={12} cy={7} r={2.2} fill="var(--color-encre)" />
            </svg>
          </div>
        </div>
      </div>
      {/* Lecteur : le sujet sous l'aiguille, mis à jour par le moteur pendant la rotation. */}
      <div
        aria-hidden
        className="flex w-full max-w-[min(680px,74vh)] items-center gap-3 border-2 border-encre bg-papier-clair px-4 py-3 shadow-[4px_4px_0_var(--color-encre)]"
      >
        <span ref={lecteurPuce} className="size-3.5 shrink-0 border border-encre" />
        <span
          ref={lecteurNumero}
          className="shrink-0 font-mono text-xs uppercase tracking-wider text-encre/70"
        />
        <span ref={lecteurTitre} className="truncate font-bold" />
      </div>
      <p className="meta" aria-hidden>
        Cliquez, ou attrapez la roue et lancez-la
      </p>
    </div>
  );
}
