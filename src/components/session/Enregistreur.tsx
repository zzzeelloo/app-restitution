"use client";

import { useEffect } from "react";
import { annoncerSauvegarde, sauvegarderAudio } from "@/lib/audio";
import { choisirFormatAudio } from "@/lib/micro";

/**
 * Enregistre le flux du micro tant que ce composant est affiché.
 * Il n'affiche rien : il démarre l'enregistreur à l'apparition et l'arrête à la
 * disparition (fin du chrono, « J'ai terminé » ou « Recommencer »), puis
 * sauvegarde le fichier sous le numéro de l'essai.
 */
export default function Enregistreur({ flux, essai }: { flux: MediaStream; essai: number }) {
  useEffect(() => {
    const format = choisirFormatAudio((f) => MediaRecorder.isTypeSupported(f));
    const enregistreur = new MediaRecorder(flux, format ? { mimeType: format } : undefined);
    const morceaux: Blob[] = [];

    let signalerFin = () => {};
    const fin = new Promise<void>((resolve) => {
      signalerFin = resolve;
    });

    enregistreur.ondataavailable = (evenement) => {
      if (evenement.data.size > 0) morceaux.push(evenement.data);
    };
    enregistreur.onstop = () => {
      const audio = new Blob(morceaux, { type: enregistreur.mimeType });
      sauvegarderAudio(essai, audio)
        .catch(() => {}) // stockage plein ou bloqué : la réécoute dira qu'il n'y a rien
        .finally(signalerFin);
    };

    // Un morceau par seconde : si l'onglet plante, on ne perd pas tout d'un coup.
    enregistreur.start(1000);

    return () => {
      if (enregistreur.state !== "inactive") {
        // On prévient tout de suite : l'écran de réécoute attendra la fin de la sauvegarde.
        annoncerSauvegarde(essai, fin);
        enregistreur.stop();
      }
    };
  }, [flux, essai]);

  return null;
}
