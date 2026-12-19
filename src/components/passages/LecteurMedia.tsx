"use client";

import { useEffect, useState } from "react";
import type { EtapeRevue } from "@/lib/grilles";
import type { Passage } from "@/lib/passage";
import { chargerMedia } from "@/lib/stockage-passages";

type Chargement = { id: string; url: string | null };

/**
 * Lit l'enregistrement d'un passage selon l'étape de revue :
 *   - audio    : le son seul, l'image n'est pas affichée ;
 *   - video    : l'image seule, le son est coupé et le reste ;
 *   - ensemble : les deux.
 * Le même fichier sert aux trois : un <audio> sait lire la piste son d'une vidéo.
 */
export default function LecteurMedia({ passage, etape }: { passage: Passage; etape: EtapeRevue }) {
  const [chargement, setChargement] = useState<Chargement | null>(null);

  useEffect(() => {
    let annule = false;
    let url: string | null = null;
    chargerMedia(passage, Date.now())
      .then((media) => {
        if (annule) return;
        url = media && media.size > 0 ? URL.createObjectURL(media) : null;
        setChargement({ id: passage.id, url });
      })
      .catch(() => !annule && setChargement({ id: passage.id, url: null }));
    return () => {
      annule = true;
      if (url) URL.revokeObjectURL(url); // libère la mémoire du fichier
    };
  }, [passage]);

  if (chargement?.id !== passage.id) return <p className="meta">Chargement de l&apos;enregistrement…</p>;
  if (chargement.url === null) return <p className="meta">Enregistrement introuvable sur cet appareil.</p>;

  if (etape === "audio" || passage.mode === "audio") {
    return (
      <div className="flex flex-col gap-3 bg-encre p-6 text-papier">
        <p className="font-mono text-xs uppercase tracking-[0.2em]">Son seul · fermez les yeux si besoin</p>
        <audio key={etape} controls src={chargement.url} className="w-full" />
      </div>
    );
  }
  return (
    <video
      key={etape}
      controls
      playsInline
      src={chargement.url}
      muted={etape === "video"}
      // En revue « vidéo seule », on empêche de remettre le son.
      onVolumeChange={(e) => {
        if (etape === "video") e.currentTarget.muted = true;
      }}
      className="aspect-[4/3] w-full border-2 border-encre bg-encre object-contain"
    />
  );
}
