"use client";

import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useState } from "react";
import { browser } from "react-dom";
import { chargerAudio, effacerAudios } from "@/lib/audio";
import { DUREE_RECHERCHE_MS, tempsRestant } from "@/lib/chrono";
import { creerEntree } from "@/lib/historique";
import { couperMicro, demanderMicro } from "@/lib/micro";
import {
  DELAI_CHANGEMENT_MS,
  nouvelleSession,
  peutChangerSujet,
  transition,
  type Evenement,
  type Session,
} from "@/lib/session";
import { chargerSession, sauvegarderSession } from "@/lib/stockage";
import { enregistrerDansHistorique } from "@/lib/stockage-historique";
import type { Sujet } from "@/lib/sujet";
import { tirerSujet } from "@/lib/tirage";
import EcranBilan from "./EcranBilan";
import EcranLancement from "./EcranLancement";
import EcranPreparation from "./EcranPreparation";
import EcranRecherche from "./EcranRecherche";
import EcranReecoute from "./EcranReecoute";
import EcranRestitution from "./EcranRestitution";
import EcranTirage from "./EcranTirage";

/** Fréquence à laquelle on vérifie le chrono (le temps restant, lui, vient de l'heure de fin). */
const INTERVALLE_CHRONO_MS = 250;

const ALERTES_MICRO = {
  refuse: "L'accès au micro est bloqué : vous ferez cette restitution à l'écrit.",
  absent: "Le micro n'est plus disponible : vous ferez cette restitution à l'écrit.",
};

export type Envoyer = (evenement: Evenement) => void;
/** Pour les événements qui ont besoin de l'heure : on la lit au moment du clic. */
export type EnvoyerAvecHeure = (creer: (maintenant: number) => Evenement) => void;

function sessionDeDepart(catalogue: readonly Sujet[]): Session {
  const sauvegardee = chargerSession((id) => catalogue.some((s) => s.id === id));
  if (!sauvegardee) return nouvelleSession();
  // Un rechargement pendant un enregistrement le perd : la machine à états
  // décide de la suite (nouvel essai, ou réécoute s'il n'en reste plus).
  return transition(sauvegardee, { type: "INTERRUPTION" });
}

type Props = {
  /** Tous les sujets, lus et validés au build par la page. */
  catalogue: readonly Sujet[];
};

export default function SessionApp({ catalogue }: Props) {
  // Ce composant lit localStorage : il ne s'exécute que dans le navigateur.
  use(browser("La session en cours est lue depuis localStorage."));

  const router = useRouter();
  const [session, setSession] = useState<Session>(() => sessionDeDepart(catalogue));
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

  // Changer de sujet : nouveau tirage avec les mêmes filtres, sans retomber sur le sujet actuel.
  const { filtres, sujetId } = session;
  const changerSujet = useCallback(() => {
    const nouveau = tirerSujet(catalogue, filtres, sujetId);
    if (!nouveau) return;
    const ok = window.confirm(
      "Changer de sujet ? Vos notes seront effacées et le chrono repartira à 30:00. " +
        "Vous ne pourrez le faire qu'une fois.",
    );
    if (ok) envoyerAvecHeure((t) => ({ type: "CHANGER_SUJET", sujetId: nouveau.id, maintenant: t }));
  }, [catalogue, filtres, sujetId, envoyerAvecHeure]);

  const sujet = catalogue.find((s) => s.id === sujetId);
  const restantMs = finChrono === null ? 0 : tempsRestant(finChrono, maintenant);

  // « Terminer et enregistrer » : le score est figé dans l'historique avec le
  // dernier enregistrement, puis on repart d'une session vierge.
  const terminer = useCallback(async () => {
    if (!sujet) return;
    const audio = session.mode === "oral" ? await chargerAudio(session.recommencements) : undefined;
    const avecAudio = audio !== undefined && audio.size > 0;
    const entree = creerEntree(session, sujet, Date.now(), avecAudio);
    await enregistrerDansHistorique(entree, avecAudio ? audio : null);
    await effacerAudios();
    // Sauvegardée tout de suite : on quitte la page juste après.
    const suivante = transition(session, { type: "NOUVELLE_SESSION" });
    sauvegarderSession(suivante);
    setSession(suivante);
    router.push(`/historique#${entree.id}`);
  }, [session, sujet, router]);

  if (phase === "tirage") {
    return <EcranTirage catalogue={catalogue} session={session} sujet={sujet} envoyer={envoyer} />;
  }
  // Après le tirage, le sujet existe toujours : la machine à états l'exige pour en
  // sortir, et une sauvegarde qui pointe vers un sujet retiré est ignorée au chargement.
  if (!sujet) throw new Error(`Sujet introuvable : ${sujetId}`);

  const changement =
    peutChangerSujet(session, maintenant) && tirerSujet(catalogue, filtres, sujetId) !== null
      ? { restantMs: restantMs - (DUREE_RECHERCHE_MS - DELAI_CHANGEMENT_MS), changer: changerSujet }
      : null;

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
        <EcranRecherche
          sujet={sujet}
          session={session}
          restantMs={restantMs}
          envoyer={envoyer}
          changement={changement}
        />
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
      return <EcranBilan sujet={sujet} session={session} envoyer={envoyer} terminer={terminer} />;
  }
}
