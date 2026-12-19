"use client";

import { creerIcs } from "@/lib/rappel";
import type { Passage } from "@/lib/passage";

/**
 * Télécharge un fichier agenda (.ics) pour l'heure du déverrouillage. Sur
 * téléphone comme sur ordinateur, l'ouvrir propose de l'ajouter au calendrier,
 * qui fera sonner le rappel même si le site est fermé.
 */
export default function BoutonRappel({ passage, className = "" }: { passage: Passage; className?: string }) {
  function telecharger() {
    const adresse = `${window.location.origin}/revue#${passage.id}`;
    const fichier = new Blob([creerIcs(passage, adresse, Date.now())], { type: "text/calendar" });
    const url = URL.createObjectURL(fichier);
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = `culturizz-${passage.sujetId}.ics`;
    lien.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  return (
    <button type="button" className={`btn btn-secondaire ${className}`} onClick={telecharger}>
      Ajouter un rappel à mon agenda
    </button>
  );
}
