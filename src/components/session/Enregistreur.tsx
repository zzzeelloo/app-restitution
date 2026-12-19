"use client";

import { useEffect } from "react";
import { annoncerSauvegarde, sauvegarderEnregistrement } from "@/lib/enregistrement";
import { choisirFormat, OPTIONS_ENREGISTREMENT } from "@/lib/media";

/**
 * Enregistre le flux (caméra + micro, ou micro seul) tant que ce composant est affiché.
 * Il n'affiche rien : il démarre l'enregistreur à l'apparition et l'arrête à la
 * disparition (fin du chrono, « J'ai terminé » ou « Recommencer »), puis
 * sauvegarde le fichier sous le numéro de l'essai.
 */
export default function Enregistreur({ flux, essai }: { flux: MediaStream; essai: number }) {
  useEffect(() => {
    const video = flux.getVideoTracks().length > 0;
    const format = choisirFormat(video, (f) => MediaRecorder.isTypeSupported(f));
    const enregistreur = new MediaRecorder(flux, {
      ...(format ? { mimeType: format } : {}),
      ...OPTIONS_ENREGISTREMENT,
    });
    const morceaux: Blob[] = [];

    let signalerFin = () => {};
    const fin = new Promise<void>((resolve) => {
      signalerFin = resolve;
    });

    enregistreur.ondataavailable = (evenement) => {
      if (evenement.data.size > 0) morceaux.push(evenement.data);
    };
    enregistreur.onstop = () => {
      const media = new Blob(morceaux, { type: enregistreur.mimeType });
      sauvegarderEnregistrement(essai, media)
        .catch(() => {}) // stockage plein ou bloqué : le passage sera enregistré sans média
        .finally(signalerFin);
    };

    // Un morceau par seconde : si l'onglet plante, on ne perd pas tout d'un coup.
    enregistreur.start(1000);

    return () => {
      if (enregistreur.state !== "inactive") {
        // On prévient tout de suite : l'enregistrement du passage attendra la fin de la sauvegarde.
        annoncerSauvegarde(essai, fin);
        enregistreur.stop();
      }
    };
  }, [flux, essai]);

  return null;
}
