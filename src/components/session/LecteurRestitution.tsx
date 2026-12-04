"use client";

import { chargerAudio } from "@/lib/audio";
import LecteurAudio from "../LecteurAudio";

const chargerEssai = (cle: string) => chargerAudio(Number(cle));

/** Lecteur de l'enregistrement d'un essai de la session en cours. */
export default function LecteurRestitution({ essai }: { essai: number }) {
  return (
    <LecteurAudio
      cle={String(essai)}
      charger={chargerEssai}
      messageAbsent="Aucun enregistrement pour cette restitution (page rechargée pendant l'enregistrement ?)."
    />
  );
}
