"use client";

import { useEffect, useState } from "react";

/**
 * Niveau sonore du micro, entre 0 et 1, mis à jour à chaque image (~60 fois par seconde).
 * On fait passer le flux dans un AnalyserNode de la Web Audio API et on calcule
 * l'amplitude moyenne (RMS) du signal.
 */
export function useNiveauSonore(flux: MediaStream | null): number {
  const [niveau, setNiveau] = useState(0);

  useEffect(() => {
    if (!flux) return;
    const contexte = new AudioContext();
    const source = contexte.createMediaStreamSource(flux);
    const analyseur = contexte.createAnalyser();
    analyseur.fftSize = 512;
    source.connect(analyseur);
    const echantillons = new Uint8Array(analyseur.fftSize);

    let image = 0;
    const mesurer = () => {
      analyseur.getByteTimeDomainData(echantillons);
      let somme = 0;
      for (const valeur of echantillons) {
        const x = (valeur - 128) / 128; // -1..1 autour du silence
        somme += x * x;
      }
      const rms = Math.sqrt(somme / echantillons.length);
      setNiveau(Math.min(1, rms * 4)); // une voix normale tourne autour de 0,05 à 0,2
      image = requestAnimationFrame(mesurer);
    };
    image = requestAnimationFrame(mesurer);

    return () => {
      cancelAnimationFrame(image);
      source.disconnect();
      void contexte.close();
    };
  }, [flux]);

  return flux ? niveau : 0;
}
