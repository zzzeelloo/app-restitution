"use client";

import { useEffect, useState } from "react";
import { chargerAudio } from "@/lib/audio";

type Chargement = { essai: number; url: string | null };

/** Lecteur audio de l'enregistrement d'un essai, relu depuis IndexedDB. */
export default function LecteurRestitution({ essai }: { essai: number }) {
  const [chargement, setChargement] = useState<Chargement | null>(null);

  useEffect(() => {
    let annule = false;
    let url: string | null = null;
    chargerAudio(essai)
      .then((audio) => {
        if (annule) return;
        url = audio && audio.size > 0 ? URL.createObjectURL(audio) : null;
        setChargement({ essai, url });
      })
      .catch(() => {
        if (!annule) setChargement({ essai, url: null });
      });
    return () => {
      annule = true;
      if (url) URL.revokeObjectURL(url); // libère la mémoire du fichier
    };
  }, [essai]);

  if (chargement?.essai !== essai) {
    return <p className="text-sm text-neutral-500">Chargement de l&apos;enregistrement…</p>;
  }
  if (chargement.url === null) {
    return (
      <p className="text-sm text-neutral-500">
        Aucun enregistrement pour cette restitution (page rechargée pendant l&apos;enregistrement ?).
      </p>
    );
  }
  return <audio controls src={chargement.url} className="w-full" />;
}
