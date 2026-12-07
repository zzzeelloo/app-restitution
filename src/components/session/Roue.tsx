"use client";

import { couleurDomaine } from "@/lib/couleurs";
import { cheminPart, milieuPart, numeroDossier, SEUIL_TITRES, tronquer } from "@/lib/roue";
import type { Sujet } from "@/lib/sujet";

/** Durée d'un lancer ; l'écran attend ce temps avant d'annoncer le résultat. */
export const DUREE_LANCER_MS = 4200;

const RAYON = 100;

type Props = {
  /** Les parts, dans l'ordre (voir filtrerSujets). */
  sujets: readonly Sujet[];
  /** Numéro de dossier de chaque sujet (sa place dans le catalogue complet). */
  numeros: ReadonlyMap<string, number>;
  /** Rotation en degrés ; la changer fait tourner la roue. */
  rotation: number;
  enRotation: boolean;
  /** Le sujet sous le pointeur, mis en valeur une fois la roue arrêtée. */
  sujetId: string | null;
};

/** Place pour le texte, le long du rayon, entre le moyeu et le bord. */
const LONGUEUR_ETIQUETTE = 74;

/** Taille du texte et longueur max d'un titre, selon le nombre de parts. */
function typo(nombre: number): { taille: number; max: number } {
  const taille = nombre <= 4 ? 8 : nombre <= 8 ? 6.5 : nombre <= 12 ? 5.5 : 4.6;
  // Une lettre fait à peu près 0,55 fois la taille du texte en largeur.
  return { taille, max: Math.floor(LONGUEUR_ETIQUETTE / (taille * 0.55)) };
}

/**
 * La roue, dessinée en SVG. Elle ne décide rien : l'écran de tirage tire le
 * sujet au sort, calcule la rotation qui l'amène sous le pointeur, et la roue
 * se contente d'y aller (transition CSS sur `transform`).
 */
export default function Roue({ sujets, numeros, rotation, enRotation, sujetId }: Props) {
  const nombre = sujets.length;
  const titres = nombre <= SEUIL_TITRES;
  const { taille, max } = typo(nombre);
  const resultat = !enRotation && sujetId !== null;

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[460px]" aria-hidden>
      {/* Ombre « imprimée » décalée, sous la roue. */}
      <div className="absolute inset-[3%] translate-x-2 translate-y-2 rounded-full bg-encre" />

      <svg
        viewBox="-106 -106 212 212"
        className="relative size-full"
        style={{
          transform: `rotate(${rotation}deg)`,
          transition: enRotation
            ? `transform ${DUREE_LANCER_MS}ms cubic-bezier(0.12, 0.8, 0.2, 1)`
            : "none",
        }}
      >
        <circle r={104} fill="var(--color-papier)" stroke="var(--color-encre)" strokeWidth={3} />
        {sujets.map((sujet, i) => {
          const { fond, texte } = couleurDomaine(sujet.domaine);
          const eteinte = resultat && sujet.id !== sujetId;
          // Sur la moitié gauche, le texte est retourné pour ne pas être à l'envers.
          const angle = milieuPart(i, nombre);
          const gauche = angle > 180;
          const etiquette = titres
            ? tronquer(sujet.titre, max)
            : `N° ${numeroDossier(numeros.get(sujet.id) ?? 0)}`;
          return (
            <g
              key={sujet.id}
              style={{ opacity: eteinte ? 0.3 : 1, transition: "opacity 0.4s" }}
            >
              <path
                d={cheminPart(i, nombre, RAYON)}
                fill={fond}
                stroke="var(--color-papier)"
                strokeWidth={nombre > 30 ? 0.4 : 0.8}
              />
              <text
                transform={`rotate(${gauche ? angle + 90 : angle - 90})`}
                x={gauche ? -(RAYON - 6) : RAYON - 6}
                textAnchor={gauche ? "start" : "end"}
                dominantBaseline="central"
                fill={texte}
                fontSize={taille}
                fontWeight={titres ? 600 : 500}
                fontFamily={titres ? "var(--font-sans)" : "var(--font-mono)"}
              >
                {etiquette}
              </text>
            </g>
          );
        })}
        {/* Moyeu */}
        <circle r={15} fill="var(--color-encre)" />
        <circle r={4} fill="var(--color-signal)" />
      </svg>

      {/* Pointeur fixe, à midi. */}
      <svg
        viewBox="0 0 24 28"
        className="absolute left-1/2 top-0 w-7 -translate-x-1/2 -translate-y-2 drop-shadow-[2px_2px_0_var(--color-encre)]"
      >
        <path
          d="M2 2 H22 L12 26 Z"
          fill="var(--color-signal)"
          stroke="var(--color-encre)"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
