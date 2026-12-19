"use client";

import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useState } from "react";
import { browser } from "react-dom";
import { tempsRestant } from "@/lib/chrono";
import { chargerEnregistrement, effacerEnregistrements } from "@/lib/enregistrement";
import { couperMedia, demanderMedia, type StatutMedia } from "@/lib/media";
import { creerPassage } from "@/lib/passage";
import { nouvelleSession, transition, type Evenement, type Session } from "@/lib/session";
import { chargerSession, sauvegarderSession } from "@/lib/stockage";
import { demanderStockagePersistant, enregistrerPassage } from "@/lib/stockage-passages";
import type { Sujet } from "@/lib/sujet";
import EcranCorrection from "./EcranCorrection";
import EcranLancement from "./EcranLancement";
import EcranPreparation from "./EcranPreparation";
import EcranRestitution from "./EcranRestitution";
import EcranTirage from "./EcranTirage";

/** Fréquence à laquelle on vérifie le chrono (le temps restant, lui, vient de l'heure de fin). */
const INTERVALLE_CHRONO_MS = 250;

export type Envoyer = (evenement: Evenement) => void;
/** Pour les événements qui ont besoin de l'heure : on la lit au moment du clic. */
export type EnvoyerAvecHeure = (creer: (maintenant: number) => Evenement) => void;

/** Caméra et micro : le flux vit dans l'onglet, jamais dans la session sauvegardée. */
export type Media = {
  statut: StatutMedia;
  flux: MediaStream | null;
  /** Demande (ou redemande) l'accès. `avecVideo: false` pour le micro seul. */
  activer: (avecVideo?: boolean) => Promise<StatutMedia>;
  enCours: boolean;
};

function sessionDeDepart(catalogue: readonly Sujet[]): Session {
  const sauvegardee = chargerSession((id) => catalogue.some((s) => s.id === id));
  if (!sauvegardee) return nouvelleSession();
  // Un rechargement coupe la caméra et perd l'enregistrement en cours : la
  // machine à états décide de la suite (nouvel essai, attente, ou correction).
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
  const [flux, setFlux] = useState<MediaStream | null>(null);
  const [statutMedia, setStatutMedia] = useState<StatutMedia>("inconnu");
  const [demandeEnCours, setDemandeEnCours] = useState(false);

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
  const { finChrono, phase } = session;
  useEffect(() => {
    if (finChrono === null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setMaintenant(t);
      envoyer({ type: "TEMPS_ECOULE", maintenant: t });
    }, INTERVALLE_CHRONO_MS);
    return () => clearInterval(id);
  }, [finChrono, envoyer]);

  const activer = useCallback(
    async (avecVideo = true): Promise<StatutMedia> => {
      setDemandeEnCours(true);
      const resultat = await demanderMedia(avecVideo);
      setDemandeEnCours(false);
      setStatutMedia(resultat.statut);
      setFlux((ancien) => {
        couperMedia(ancien);
        return "flux" in resultat ? resultat.flux : null;
      });
      return resultat.statut;
    },
    [],
  );

  // La caméra sert au test (lancement), au cadrage juste avant de parler (fin de
  // la préparation) et à l'enregistrement. Pendant les 15 à 30 min de réflexion,
  // elle est coupée : pas de voyant allumé pour rien.
  const cameraUtile =
    phase === "lancement" || phase === "restitution" || (phase === "preparation" && finChrono === null);
  useEffect(() => {
    if (!cameraUtile && flux) {
      couperMedia(flux);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- on synchronise avec le matériel
      setFlux(null);
    }
  }, [cameraUtile, flux]);
  // En quittant la page, on coupe tout.
  useEffect(() => () => couperMedia(flux), [flux]);

  const media: Media = { statut: statutMedia, flux, activer, enCours: demandeEnCours };

  const sujet = catalogue.find((s) => s.id === session.sujetId);
  const restantMs = finChrono === null ? 0 : tempsRestant(finChrono, maintenant);

  // « Enregistrer et verrouiller » : le passage est figé avec le dernier
  // enregistrement, qui ne sera visible qu'après 24 h.
  const terminer = useCallback(async () => {
    if (!sujet) return;
    const enregistrement =
      session.mode === "ecrit" ? undefined : await chargerEnregistrement(session.recommencements);
    const avecMedia = enregistrement !== undefined && enregistrement.size > 0;
    const passage = creerPassage(session, sujet, avecMedia);
    await demanderStockagePersistant();
    await enregistrerPassage(passage, avecMedia ? enregistrement : null);
    await effacerEnregistrements();
    // Sauvegardée tout de suite : on quitte la page juste après.
    const suivante = transition(session, { type: "NOUVELLE_SESSION" });
    sauvegarderSession(suivante);
    setSession(suivante);
    router.push(`/historique#${passage.id}`);
  }, [session, sujet, router]);

  if (phase === "tirage") {
    return <EcranTirage catalogue={catalogue} session={session} sujet={sujet} envoyer={envoyer} />;
  }
  // Après le tirage, le sujet existe toujours : la machine à états l'exige pour en
  // sortir, et une sauvegarde qui pointe vers un sujet retiré est ignorée au chargement.
  if (!sujet) throw new Error(`Sujet introuvable : ${session.sujetId}`);

  switch (phase) {
    case "lancement":
      return (
        <EcranLancement
          sujet={sujet}
          session={session}
          media={media}
          envoyer={envoyer}
          envoyerAvecHeure={envoyerAvecHeure}
        />
      );
    case "preparation":
      return (
        <EcranPreparation
          sujet={sujet}
          session={session}
          restantMs={restantMs}
          media={media}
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
          flux={flux}
          envoyer={envoyer}
          envoyerAvecHeure={envoyerAvecHeure}
        />
      );
    case "correction":
      return <EcranCorrection sujet={sujet} session={session} envoyer={envoyer} terminer={terminer} />;
  }
}

/** Efface les essais d'une session précédente avant d'en commencer une. */
export function nettoyerEssais(): void {
  void effacerEnregistrements();
}
