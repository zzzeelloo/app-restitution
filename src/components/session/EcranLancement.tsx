"use client";

import { useEffect, useState } from "react";
import { effacerAudios } from "@/lib/audio";
import { couperMicro, demanderMicro, type StatutMicro } from "@/lib/micro";
import type { DureeRestitution, Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import { VISUELS } from "@/lib/visuels";
import Fleche from "../Fleche";
import { Collage } from "../Illustration";
import Jauge from "./Jauge";
import type { Envoyer, EnvoyerAvecHeure } from "./SessionApp";
import {
  Alerte,
  BadgesSujet,
  boutonPrincipal,
  boutonSecondaire,
  ConseilPapier,
  Ecran,
  EnTeteSujet,
  TitreSection,
} from "./ui";

const DUREES: DureeRestitution[] = [2, 5];

type Props = {
  sujet: Sujet;
  session: Session;
  envoyer: Envoyer;
  envoyerAvecHeure: EnvoyerAvecHeure;
};

export default function EcranLancement({ sujet, session, envoyer, envoyerAvecHeure }: Props) {
  const [statut, setStatut] = useState<StatutMicro>("inconnu");
  const [flux, setFlux] = useState<MediaStream | null>(null);
  const [demandeEnCours, setDemandeEnCours] = useState(false);

  // Le micro ne sert ici qu'au test : on le coupe en quittant l'écran.
  useEffect(() => () => couperMicro(flux), [flux]);

  async function testerMicro() {
    setDemandeEnCours(true);
    const resultat = await demanderMicro();
    setDemandeEnCours(false);
    setStatut(resultat.statut);
    setFlux(resultat.statut === "autorise" ? resultat.flux : null);
  }

  function demarrer() {
    void effacerAudios(); // enregistrements d'une session précédente
    const mode = statut === "autorise" ? "oral" : "ecrit";
    envoyerAvecHeure((maintenant) => ({ type: "DEMARRER", maintenant, mode }));
  }

  return (
    <Ecran>
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="surtitre">02 — Avant de commencer</p>
          <button
            type="button"
            className="lien text-sm"
            onClick={() => envoyer({ type: "RETOUR_AU_TIRAGE" })}
          >
            ← Revenir à la roue
          </button>
        </div>
        <BadgesSujet sujet={sujet} />
        <EnTeteSujet titre={sujet.titre} consigne={sujet.consigne} />
      </header>

      <fieldset className="flex flex-col gap-3">
        <legend className="w-full">
          <TitreSection numero="A">Durée de votre restitution orale</TitreSection>
        </legend>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {DUREES.map((duree) => (
            <label key={duree} className="option papier-survol flex-col items-start gap-1 p-4">
              <input
                type="radio"
                name="duree"
                className="sr-only"
                checked={session.dureeRestitution === duree}
                onChange={() => envoyer({ type: "CHOISIR_DUREE", duree })}
              />
              <span className="font-mono text-4xl font-semibold tabular-nums">{duree}:00</span>
              <span className="text-sm">minutes pour raconter</span>
            </label>
          ))}
        </div>
      </fieldset>

      <section className="flex flex-col gap-3">
        <TitreSection numero="B">Micro</TitreSection>
        {statut === "inconnu" && (
          <>
            <p>
              Votre restitution sera enregistrée pour que vous puissiez la réécouter. Elle reste sur
              votre appareil.
            </p>
            <button
              type="button"
              className={`${boutonSecondaire} self-start`}
              onClick={testerMicro}
              disabled={demandeEnCours}
            >
              {demandeEnCours ? "En attente de votre accord…" : "Activer et tester le micro"}
            </button>
          </>
        )}
        {statut === "autorise" && (
          <>
            <p className="flex items-center gap-2 font-medium">
              <span className="font-mono text-document-fonce" aria-hidden>
                ✓
              </span>
              Micro activé. Parlez : la barre doit bouger.
            </p>
            <Jauge flux={flux} />
          </>
        )}
        {statut === "refuse" && (
          <>
            <Alerte>
              L&apos;accès au micro est bloqué. Pour l&apos;autoriser, cliquez sur l&apos;icône à
              gauche de l&apos;adresse du site, puis réessayez. Sinon, vous ferez votre restitution
              à l&apos;écrit.
            </Alerte>
            <button
              type="button"
              className={`${boutonSecondaire} self-start`}
              onClick={testerMicro}
            >
              Réessayer
            </button>
          </>
        )}
        {statut === "absent" && (
          <>
            <Alerte>
              Aucun micro utilisable n&apos;a été trouvé. Vous ferez votre restitution à
              l&apos;écrit.
            </Alerte>
            <button
              type="button"
              className={`${boutonSecondaire} self-start`}
              onClick={testerMicro}
            >
              Réessayer
            </button>
          </>
        )}
      </section>

      <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
        <div className="flex flex-col gap-3">
          <p>Vous avez ensuite 30 minutes pour chercher, sans IA. Vous pouvez finir plus tôt.</p>
          <ConseilPapier />
        </div>
        <Collage visuel={VISUELS.bureauRecherche} inclinaison={2} className="aspect-[16/10]" />
      </div>

      <button
        type="button"
        className={`${boutonPrincipal} self-start px-8 py-4 text-lg`}
        onClick={demarrer}
        disabled={statut === "inconnu"}
      >
        {statut === "inconnu" || statut === "autorise"
          ? "Démarrer les 30 minutes"
          : "Démarrer (restitution à l'écrit)"}{" "}
        <Fleche />
      </button>
    </Ecran>
  );
}
