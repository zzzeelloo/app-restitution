import type { ReactNode } from "react";

/**
 * Un mot souligné au feutre rouge : le trait se dessine tout seul à l'affichage.
 * Astuce : `pathLength={1}` dit au navigateur que le tracé mesure 1 ; on cache
 * alors le trait avec un pointillé de longueur 1 décalé de 1, puis on anime le
 * décalage jusqu'à 0 (classe `.trace` dans globals.css).
 */
export default function Souligne({ children, delai = 0.35 }: { children: ReactNode; delai?: number }) {
  return (
    <span className="relative inline-block">
      {children}
      <svg
        viewBox="0 0 200 12"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -bottom-[0.12em] left-0 h-[0.32em] w-full overflow-visible"
        aria-hidden
      >
        <path
          d="M2 8 C 40 3, 90 11, 140 5 S 190 6, 198 4"
          pathLength={1}
          fill="none"
          stroke="var(--color-signal)"
          strokeWidth={3.5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="trace"
          style={{ ["--delai" as string]: `${delai}s` }}
        />
      </svg>
    </span>
  );
}
