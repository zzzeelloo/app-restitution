"use client";

import { useNiveauSonore } from "./useNiveauSonore";

/** Barre qui bouge avec la voix : preuve visible que le micro capte. */
export default function Jauge({ flux, sombre = false }: { flux: MediaStream | null; sombre?: boolean }) {
  const niveau = useNiveauSonore(flux);
  return (
    <div
      className={`h-4 w-full overflow-hidden border-2 ${
        sombre ? "border-papier bg-encre" : "border-encre bg-papier-clair"
      }`}
      role="meter"
      aria-label="Niveau sonore du micro"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(niveau * 100)}
    >
      <div
        className="h-full bg-signal transition-[width] duration-75"
        style={{ width: `${Math.round(niveau * 100)}%` }}
      />
    </div>
  );
}
