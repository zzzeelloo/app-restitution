"use client";

import { useState } from "react";
import { MAX_RECOMMENCEMENTS, type Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import Fleche from "../Fleche";
import Apercu from "./Apercu";
import type { Envoyer, EnvoyerAvecHeure, Media } from "./SessionApp";
import { Alerte, boutonPrincipal, Chrono, Ecran, EnTeteSujet, TitreSection } from "./ui";

type Props = {
  sujet: Sujet;
  session: Session;
  restantMs: number;
  media: Media;
  envoyer: Envoyer;
  envoyerAvecHeure: EnvoyerAvecHeure;
};

/** Un fil simple qui marche pour tous les « comment ça marche ». */
const PLAN = [
  { titre: "Accroche", texte: "La question, et pourquoi elle est surprenante." },
  { titre: "Le principe", texte: "L'idée physique ou chimique de base, en une phrase." },
  { titre: "Le mécanisme", texte: "Les étapes, dans l'ordre : cause → effet → effet." },
  { titre: "Conclusion", texte: "Ce qu'il faut retenir, et une limite ou un exemple." },
];

export default function EcranPreparation({
  sujet,
  session,
  restantMs,
  media,
  envoyer,
  envoyerAvecHeure,
}: Props) {
  const [enCours, setEnCours] = useState(false);
  const [alerte, setAlerte] = useState<string | null>(null);
  const essai = session.recommencements + 1;
  const ecrit = session.mode === "ecrit";
  /** Après un rechargement ou un recommencement, il n'y a plus de chrono : on attend le clic. */
  const sansChrono = session.finChrono === null;
  const fluxManquant = !ecrit && media.flux === null;

  async function commencer() {
    setEnCours(true); // évite un double clic pendant la demande d'accès
    try {
      if (fluxManquant) {
        const statut = await media.activer(session.mode === "video");
        if (statut === "refuse" || statut === "absent") {
          setAlerte("Le micro n'est plus disponible : vous écrirez votre explication.");
          envoyer({ type: "CHANGER_MODE", mode: "ecrit" });
          return;
        }
        if (statut === "audio" && session.mode === "video") {
          setAlerte("La caméra n'est plus disponible : seul le son sera enregistré.");
          envoyer({ type: "CHANGER_MODE", mode: "audio" });
        }
      }
      envoyerAvecHeure((maintenant) => ({ type: "PRET", maintenant }));
    } finally {
      setEnCours(false);
    }
  }

  return (
    <Ecran>
      <header className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="surtitre">
            03 — Préparation · essai {essai}/{MAX_RECOMMENCEMENTS + 1}
          </p>
          <EnTeteSujet titre={sujet.titre} consigne={sujet.consigne} />
        </div>
        {!sansChrono && <Chrono restantMs={restantMs} libelle="Préparation" />}
      </header>

      <p className="border-l-2 border-signal pl-4 font-serif text-2xl italic leading-snug">
        {sansChrono
          ? "Quand vous êtes prêt, lancez-vous."
          : `Réfléchissez à votre fil. À la fin du chrono, ${
              ecrit ? "vous écrirez" : "l'enregistrement démarre tout seul"
            } : vous aurez ${session.dureeCible} minutes.`}
      </p>
      {alerte && <Alerte>{alerte}</Alerte>}

      <div className="grid gap-8 sm:grid-cols-2">
        <section className="flex flex-col gap-3">
          <TitreSection>Un fil qui marche</TitreSection>
          <ol className="flex flex-col gap-3">
            {PLAN.map((etape, i) => (
              <li key={etape.titre} className="flex gap-3">
                <span className="font-mono text-lg font-semibold text-signal">{i + 1}</span>
                <span>
                  <strong>{etape.titre}.</strong> {etape.texte}
                </span>
              </li>
            ))}
          </ol>
        </section>
        {media.flux && session.mode === "video" && (
          <section className="flex flex-col gap-3">
            <TitreSection>Votre cadre</TitreSection>
            <Apercu flux={media.flux} />
            <p className="meta normal-case tracking-normal">
              Visage et mains dans le cadre, la caméra à hauteur des yeux.
            </p>
          </section>
        )}
      </div>

      <button
        type="button"
        className={`${boutonPrincipal} self-start px-8 py-4 text-lg`}
        onClick={commencer}
        disabled={enCours}
      >
        {fluxManquant ? "Réactiver la caméra et commencer" : "Je suis prêt"} <Fleche />
      </button>
    </Ecran>
  );
}
