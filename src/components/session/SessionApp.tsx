"use client";

import { use, useCallback, useEffect, useState } from "react";
import { browser } from "react-dom";
import { tempsRestant } from "@/lib/chrono";
import { nouvelleSession, transition, type Evenement, type Session } from "@/lib/session";
import { chargerSession, sauvegarderSession } from "@/lib/stockage";
import { SUJET_DEMO, trouverSujet } from "@/lib/sujet";
import EcranBilan from "./EcranBilan";
import EcranLancement from "./EcranLancement";
import EcranRecherche from "./EcranRecherche";
import EcranRestitution from "./EcranRestitution";

/** Fréquence à laquelle on vérifie le chrono (le temps restant, lui, vient de l'heure de fin). */
const INTERVALLE_CHRONO_MS = 250;

export type Envoyer = (evenement: Evenement) => void;
/** Pour les événements qui ont besoin de l'heure : on la lit au moment du clic. */
export type EnvoyerAvecHeure = (creer: (maintenant: number) => Evenement) => void;

export default function SessionApp() {
  // Ce composant lit localStorage : il ne s'exécute que dans le navigateur.
  use(browser("La session en cours est lue depuis localStorage."));

  const [session, setSession] = useState<Session>(
    () => chargerSession() ?? nouvelleSession(SUJET_DEMO.id),
  );
  const [maintenant, setMaintenant] = useState(() => Date.now());

  const envoyer = useCallback<Envoyer>((evenement) => {
    setSession((courante) => transition(courante, evenement));
  }, []);

  const envoyerAvecHeure = useCallback<EnvoyerAvecHeure>(
    (creer) => {
      const t = Date.now();
      setMaintenant(t);
      envoyer(creer(t));
    },
    [envoyer],
  );

  // Chaque changement de session est sauvegardé : un rechargement reprend où on en était.
  useEffect(() => {
    sauvegarderSession(session);
  }, [session]);

  // Tant qu'un chrono tourne, on regarde l'heure régulièrement. TEMPS_ECOULE est
  // envoyé à chaque fois : la machine à états l'ignore tant que la fin n'est pas atteinte.
  const { finChrono } = session;
  useEffect(() => {
    if (finChrono === null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setMaintenant(t);
      envoyer({ type: "TEMPS_ECOULE", maintenant: t });
    }, INTERVALLE_CHRONO_MS);
    return () => clearInterval(id);
  }, [finChrono, envoyer]);

  const sujet = trouverSujet(session.sujetId) ?? SUJET_DEMO;
  const restantMs = finChrono === null ? 0 : tempsRestant(finChrono, maintenant);

  switch (session.phase) {
    case "lancement":
      return (
        <EcranLancement
          sujet={sujet}
          session={session}
          envoyer={envoyer}
          envoyerAvecHeure={envoyerAvecHeure}
        />
      );
    case "recherche":
      return (
        <EcranRecherche
          sujet={sujet}
          session={session}
          restantMs={restantMs}
          envoyer={envoyer}
          envoyerAvecHeure={envoyerAvecHeure}
        />
      );
    case "restitution":
      return (
        <EcranRestitution
          sujet={sujet}
          session={session}
          restantMs={restantMs}
          envoyer={envoyer}
        />
      );
    case "bilan":
      return <EcranBilan sujet={sujet} session={session} envoyer={envoyer} />;
  }
}
