"use client";

import { useEffect, useState } from "react";

type Props = {
  /** Identifie l'enregistrement : quand elle change, on recharge. */
  cle: string;
  /** Lit l'enregistrement. Doit être une fonction stable (définie hors d'un composant). */
  charger: (cle: string) => Promise<Blob | undefined>;
  messageAbsent: string;
};

type Chargement = { cle: string; url: string | null };

/** Lecteur d'un enregistrement relu depuis IndexedDB. */
export default function LecteurAudio({ cle, charger, messageAbsent }: Props) {
  const [chargement, setChargement] = useState<Chargement | null>(null);

  useEffect(() => {
    let annule = false;
    let url: string | null = null;
    charger(cle)
      .then((audio) => {
        if (annule) return;
        url = audio && audio.size > 0 ? URL.createObjectURL(audio) : null;
        setChargement({ cle, url });
      })
      .catch(() => {
        if (!annule) setChargement({ cle, url: null });
      });
    return () => {
      annule = true;
      if (url) URL.revokeObjectURL(url); // libère la mémoire du fichier
    };
  }, [cle, charger]);

  if (chargement?.cle !== cle) {
    return <p className="text-sm text-neutral-500">Chargement de l&apos;enregistrement…</p>;
  }
  if (chargement.url === null) {
    return <p className="text-sm text-neutral-500">{messageAbsent}</p>;
  }
  return <audio controls src={chargement.url} className="w-full" />;
}
