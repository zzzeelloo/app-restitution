import Image from "next/image";
import type { Visuel } from "@/lib/visuels";

/**
 * Une illustration « collée » sur la page : un morceau de scotch en haut,
 * légèrement de travers, qui se redresse et s'avance au survol.
 * `unoptimized` : export statique, pas de serveur pour retailler les images.
 */
export function Collage({
  visuel,
  inclinaison = -1.5,
  className = "",
  priorite = false,
}: {
  visuel: Visuel;
  /** En degrés. */
  inclinaison?: number;
  className?: string;
  priorite?: boolean;
}) {
  return (
    <figure
      className={`collage ${className}`}
      style={{ "--inclinaison": `${inclinaison}deg` } as React.CSSProperties}
    >
      <Image
        src={visuel.src}
        alt={visuel.alt}
        width={visuel.largeur}
        height={visuel.hauteur}
        priority={priorite}
        unoptimized
        className="block h-full w-full object-cover"
      />
    </figure>
  );
}

/**
 * Une image de fond qui occupe toute la largeur de la fenêtre, derrière un
 * bloc de texte. `voile` éclaircit l'image pour que le texte reste lisible.
 */
export function Fond({
  visuel,
  voile = "papier",
  priorite = false,
  className = "",
}: {
  visuel: Visuel;
  voile?: "papier" | "gauche" | "aucun";
  priorite?: boolean;
  className?: string;
}) {
  return (
    <div aria-hidden className={`fond-pleine-largeur ${className}`}>
      <Image
        src={visuel.src}
        alt=""
        fill
        sizes="100vw"
        priority={priorite}
        unoptimized
        className="object-cover"
      />
      {voile !== "aucun" && <div className={`voile voile-${voile}`} />}
    </div>
  );
}
