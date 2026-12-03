"use client";

import { useEffect, useState } from "react";
import { effacerAudios } from "@/lib/audio";
import { couperMicro, demanderMicro, type StatutMicro } from "@/lib/micro";
import type { DureeRestitution, Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import Jauge from "./Jauge";
import type { Envoyer, EnvoyerAvecHeure } from "./SessionApp";
import {
  BadgesSujet,
  boutonPrincipal,
  boutonSecondaire,
  carte,
  ConseilPapier,
  EnTeteSujet,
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
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-3">
        <BadgesSujet sujet={sujet} />
        <EnTeteSujet titre={sujet.titre} consigne={sujet.consigne} />
        <button
          type="button"
          className="self-start text-sm text-indigo-700 underline-offset-2 hover:underline dark:text-indigo-400"
          onClick={() => envoyer({ type: "RETOUR_AU_TIRAGE" })}
        >
          ← Tirer un autre sujet
        </button>
      </header>

      <fieldset className={`${carte} flex flex-col gap-3`}>
        <legend className="px-1 font-medium">Durée de votre restitution orale</legend>
        <div className="flex gap-3">
          {DUREES.map((duree) => (
            <label
              key={duree}
              className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-300 px-4 py-3 has-[:checked]:border-indigo-600 has-[:checked]:bg-indigo-50 dark:border-neutral-700 dark:has-[:checked]:bg-indigo-950"
            >
              <input
                type="radio"
                name="duree"
                className="accent-indigo-600"
                checked={session.dureeRestitution === duree}
                onChange={() => envoyer({ type: "CHOISIR_DUREE", duree })}
              />
              {duree} minutes
            </label>
          ))}
        </div>
      </fieldset>

      <section className={`${carte} flex flex-col gap-3`}>
        <h2 className="font-medium">Micro</h2>
        {statut === "inconnu" && (
          <>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Votre restitution sera enregistrée pour que vous puissiez la réécouter. Elle reste
              sur votre appareil.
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
            <p className="text-sm text-emerald-700 dark:text-emerald-400">
              Micro activé. Parlez : la barre doit bouger.
            </p>
            <Jauge flux={flux} />
          </>
        )}
        {statut === "refuse" && (
          <>
            <p className="text-sm text-amber-700 dark:text-amber-400">
              L&apos;accès au micro est bloqué. Pour l&apos;autoriser, cliquez sur l&apos;icône à
              gauche de l&apos;adresse du site, puis réessayez. Sinon, vous ferez votre restitution
              à l&apos;écrit.
            </p>
            <button type="button" className={`${boutonSecondaire} self-start`} onClick={testerMicro}>
              Réessayer
            </button>
          </>
        )}
        {statut === "absent" && (
          <>
            <p className="text-sm text-amber-700 dark:text-amber-400">
              Aucun micro utilisable n&apos;a été trouvé. Vous ferez votre restitution à
              l&apos;écrit.
            </p>
            <button type="button" className={`${boutonSecondaire} self-start`} onClick={testerMicro}>
              Réessayer
            </button>
          </>
        )}
      </section>

      <div className="flex flex-col gap-2 text-sm text-neutral-600 dark:text-neutral-400">
        <p>Vous avez ensuite 30 minutes pour chercher, sans IA. Vous pouvez finir plus tôt.</p>
        <ConseilPapier />
      </div>

      <button
        type="button"
        className={`${boutonPrincipal} self-start`}
        onClick={demarrer}
        disabled={statut === "inconnu"}
      >
        {statut === "inconnu" || statut === "autorise"
          ? "Démarrer les 30 minutes de recherche"
          : "Démarrer (restitution à l'écrit)"}
      </button>
    </main>
  );
}
