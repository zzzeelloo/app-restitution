"use client";

import { useCallback, useEffect, useState } from "react";
import type { Passage } from "@/lib/passage";
import { listerPassages } from "@/lib/stockage-passages";

export type EtatPassages =
  | { statut: "chargement" }
  | { statut: "erreur" }
  | { statut: "pret"; passages: Passage[] };

/** Lit les passages dans IndexedDB. `recharger` relit après une modification. */
export function usePassages(): { etat: EtatPassages; recharger: () => void } {
  const [etat, setEtat] = useState<EtatPassages>({ statut: "chargement" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let annule = false;
    listerPassages()
      .then((passages) => !annule && setEtat({ statut: "pret", passages }))
      .catch(() => !annule && setEtat({ statut: "erreur" }));
    return () => {
      annule = true;
    };
  }, [version]);

  const recharger = useCallback(() => setVersion((v) => v + 1), []);
  return { etat, recharger };
}

/**
 * L'heure actuelle, rafraîchie régulièrement : les comptes à rebours du verrou
 * se mettent à jour, et un passage passe tout seul de « verrouillé » à « à revoir ».
 */
export function useMaintenant(intervalleMs = 30_000): number {
  const [maintenant, setMaintenant] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setMaintenant(Date.now()), intervalleMs);
    return () => clearInterval(id);
  }, [intervalleMs]);
  return maintenant;
}
