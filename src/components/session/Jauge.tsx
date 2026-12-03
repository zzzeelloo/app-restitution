"use client";

import { useNiveauSonore } from "./useNiveauSonore";

/** Barre qui bouge avec la voix : preuve visible que le micro capte. */
export default function Jauge({ flux }: { flux: MediaStream | null }) {
  const niveau = useNiveauSonore(flux);
  return (
    <div
      className="h-3 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800"
      role="meter"
      aria-label="Niveau sonore du micro"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(niveau * 100)}
    >
      <div
        className="h-full rounded-full bg-emerald-500 transition-[width] duration-75"
        style={{ width: `${Math.round(niveau * 100)}%` }}
      />
    </div>
  );
}
