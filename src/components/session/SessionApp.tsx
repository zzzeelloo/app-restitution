"use client";

import { use, useCallback, useEffect, useState } from "react";
import { browser } from "react-dom";
import { tempsRestant } from "@/lib/chrono";
import { couperMicro, demanderMicro } from "@/lib/micro";
import { nouvelleSession, transition, type Evenement, type Session } from "@/lib/session";
import { chargerSession, sauvegarderSession } from "@/lib/stockage";
import { SUJET_DEMO, trouverSujet } from "@/lib/sujet";
import EcranBilan from "./EcranBilan";
import EcranLancement from "./EcranLancement";
import EcranPreparation from "./EcranPreparation";
import EcranRecherche from "./EcranRecherche";
import EcranReecoute from "./EcranReecoute";
import EcranRestitution from "./EcranRestitution";

/** Fréquence à laquelle on vérifie le chrono (le temps restant, lui, vient de l'heure de fin). */
const INTERVALLE_CHRONO_MS = 250;

const ALERTES_MICRO = {
  refuse: "L'accès au micro est bloqué : vous ferez cette restitution à l'écrit.",
  absent: "Le micro n'est plus disponible : vous ferez cette restitution à l'écrit.",
};

export type Envoyer = (evenement: Evenement) => void;
/** Pour les événements qui ont besoin de l'heure : on la lit au moment du clic. */
export type EnvoyerAvecHeure = (creer: (maintenant: number) => Evenement) => void;

function sessionDeDepart(): Session {
  const sauvegardee = chargerSession();
  if (!sauvegardee) return nouvelleSession(SUJET_DEMO.id);
  // Un rechargement pendant un enregistrement le perd : la machine à états
  // décide de la suite (nouvel essai, ou réécoute s'il n'en reste plus).
  return transition(sauvegardee, { type: "INTERRUPTION" });
}

export default function SessionApp() {
  // Ce composant lit localStorage : il ne s'exécute que dans le navigateur.
  use(browser("La session en cours est lue depuis localStorage."));

  const [session, setSession] = useState<Session>(sessionDeDepart);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  /** Flux du micro pendant la restitution orale. Jamais sauvegardé : il n'existe que dans cet onglet. */
  const [flux, setFlux] = useState<MediaStream | null>(null);
  const [alerteMicro, setAlerteMicro] = useState<string | null>(null);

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
  const { finChrono, phase, mode } = session;
  useEffect(() => {
    if (finChrono === null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setMaintenant(t);
      envoyer({ type: "TEMPS_ECOULE", maintenant: t });
    }, INTERVALLE_CHRONO_MS);
    return () => clearInterval(id);
  }, [finChrono, envoyer]);

  // Hors restitution, le micro est coupé (l'indicateur d'enregistrement du navigateur s'éteint).
  useEffect(() => {
    if (phase !== "restitution") couperMicro(flux);
  }, [phase, flux]);

  // « Je commence » : en mode oral, on reprend le micro (le navigateur se souvient
  // de l'accord donné au lancement). S'il fait défaut, on bascule à l'écrit.
  const commencer = useCallback(async () => {
    if (mode === "oral") {
      const resultat = await demanderMicro();
      if (resultat.statut !== "autorise") {
        setAlerteMicro(ALERTES_MICRO[resultat.statut]);
        envoyer({ type: "PASSER_A_L_ECRIT" });
        return;
      }
      setFlux(resultat.flux);
    }
    envoyerAvecHeure((t) => ({ type: "COMMENCER", maintenant: t }));
  }, [mode, envoyer, envoyerAvecHeure]);

  const sujet = trouverSujet(session.sujetId) ?? SUJET_DEMO;
  const restantMs = finChrono === null ? 0 : tempsRestant(finChrono, maintenant);

  switch (phase) {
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
        <EcranRecherche sujet={sujet} session={session} restantMs={restantMs} envoyer={envoyer} />
      );
    case "preparation":
      return (
        <EcranPreparation
          sujet={sujet}
          session={session}
          alerteMicro={alerteMicro}
          commencer={commencer}
        />
      );
    case "restitution":
      return (
        <EcranRestitution
          sujet={sujet}
          session={session}
          restantMs={restantMs}
          flux={flux}
          envoyer={envoyer}
        />
      );
    case "reecoute":
      return <EcranReecoute sujet={sujet} session={session} envoyer={envoyer} />;
    case "bilan":
      return <EcranBilan sujet={sujet} session={session} envoyer={envoyer} />;
  }
}
