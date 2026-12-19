"use client";

import { useEffect, useRef, useState } from "react";

// Transcription en direct avec l'API Web Speech du navigateur.
//
// Ce n'est pas un enregistreur : le navigateur écoute le micro de son côté et
// nous envoie des morceaux de texte, d'abord provisoires (« interim »), puis
// définitifs (« final »). On n'envoie à la session que le texte définitif.
//
// Limites, à dire à l'utilisateur :
//   - Firefox ne la propose pas ;
//   - Chrome envoie l'audio aux serveurs de Google pour le reconnaître ;
//   - elle s'arrête d'elle-même après un silence : on la relance tant qu'on enregistre.

// Types minimaux : l'API n'est pas (encore) dans les types DOM de TypeScript.
type ResultatReconnaissance = { isFinal: boolean; 0: { transcript: string } };
type EvenementResultat = { resultIndex: number; results: ArrayLike<ResultatReconnaissance> };
type EvenementErreur = { error: string };
type Reconnaissance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: EvenementResultat) => void) | null;
  onerror: ((e: EvenementErreur) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type ConstructeurReconnaissance = new () => Reconnaissance;

function constructeur(): ConstructeurReconnaissance | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: ConstructeurReconnaissance;
    webkitSpeechRecognition?: ConstructeurReconnaissance;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function reconnaissanceDisponible(): boolean {
  return constructeur() !== null;
}

/** Colle deux morceaux de texte avec une espace, sans espace en double. */
function coller(a: string, b: string): string {
  const morceau = b.trim();
  if (!morceau) return a;
  return a ? `${a} ${morceau}` : morceau;
}

export type EtatReconnaissance = {
  /** Texte provisoire, pas encore confirmé. */
  provisoire: string;
  erreur: string | null;
};

/**
 * Tant que `actif` est vrai, écoute et appelle `surTexte` avec tout le texte
 * définitif reconnu depuis le début.
 */
export function useReconnaissanceVocale(
  actif: boolean,
  surTexte: (texte: string) => void,
): EtatReconnaissance {
  const [provisoire, setProvisoire] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  // Le rappel peut changer à chaque rendu : on garde le dernier dans une ref
  // pour ne pas relancer la reconnaissance à chaque fois.
  const rappel = useRef(surTexte);
  useEffect(() => {
    rappel.current = surTexte;
  }, [surTexte]);

  useEffect(() => {
    const Constructeur = constructeur();
    if (!actif || !Constructeur) return;

    let arrete = false;
    let definitif = "";
    const reconnaissance = new Constructeur();
    reconnaissance.lang = "fr-FR";
    reconnaissance.continuous = true;
    reconnaissance.interimResults = true;

    reconnaissance.onresult = (e) => {
      let enCours = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const resultat = e.results[i];
        if (resultat.isFinal) {
          definitif = coller(definitif, resultat[0].transcript);
          rappel.current(definitif);
        } else {
          enCours = coller(enCours, resultat[0].transcript);
        }
      }
      setProvisoire(enCours);
    };
    reconnaissance.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return; // silence : on relance
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        arrete = true;
        setErreur("La transcription a été refusée par le navigateur.");
      } else if (e.error === "network") {
        setErreur("La transcription a besoin d'Internet sur ce navigateur.");
      }
    };
    // Le navigateur arrête la reconnaissance après un silence : on la relance.
    reconnaissance.onend = () => {
      if (arrete) return;
      try {
        reconnaissance.start();
      } catch {
        // déjà relancée
      }
    };

    try {
      reconnaissance.start();
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- échec immédiat, rare
      setErreur("La transcription n'a pas pu démarrer.");
    }

    return () => {
      // stop() (et non abort()) : le navigateur envoie encore le dernier morceau
      // reconnu. On garde donc onresult ; la session l'accepte en correction.
      arrete = true;
      reconnaissance.stop();
      setProvisoire("");
    };
  }, [actif]);

  return { provisoire, erreur };
}
