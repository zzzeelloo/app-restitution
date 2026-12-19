"use client";

import { useSyncExternalStore } from "react";
import { DUREES_PREPARATION, type Mode, type Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import Fleche from "../Fleche";
import Apercu from "./Apercu";
import Jauge from "./Jauge";
import { nettoyerEssais, type Envoyer, type EnvoyerAvecHeure, type Media } from "./SessionApp";
import {
  Alerte,
  Annotation,
  BadgesSujet,
  boutonPrincipal,
  boutonSecondaire,
  Ecran,
  EnTeteSujet,
  TitreSection,
} from "./ui";
import { reconnaissanceDisponible } from "./useReconnaissanceVocale";

type Props = {
  sujet: Sujet;
  session: Session;
  media: Media;
  envoyer: Envoyer;
  envoyerAvecHeure: EnvoyerAvecHeure;
};

const pasDAbonnement = () => () => {};

export default function EcranLancement({ sujet, session, media, envoyer, envoyerAvecHeure }: Props) {
  const { statut, flux } = media;
  // Lu côté navigateur seulement (au build, `window` n'existe pas).
  const transcriptionPossible = useSyncExternalStore(pasDAbonnement, reconnaissanceDisponible, () => false);

  const mode: Mode = statut === "video" ? "video" : statut === "audio" ? "audio" : "ecrit";

  function demarrer() {
    nettoyerEssais();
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
        <p>
          Vous aurez <strong>{session.dureeCible} minutes</strong> pour l&apos;expliquer à voix haute,
          comme à quelqu&apos;un qui n&apos;y connaît rien. La fiche de réponse reste cachée
          jusqu&apos;à la fin.
        </p>
      </header>

      <fieldset className="flex flex-col gap-3">
        <legend className="w-full">
          <TitreSection numero="A">Temps de préparation</TitreSection>
        </legend>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {DUREES_PREPARATION.map((minutes) => (
            <label key={minutes} className="option papier-survol flex-col items-start gap-1 p-4">
              <input
                type="radio"
                name="preparation"
                className="sr-only"
                checked={session.dureePreparation === minutes}
                onChange={() => envoyer({ type: "CHOISIR_PREPARATION", minutes })}
              />
              <span className="font-mono text-3xl font-semibold tabular-nums sm:text-4xl">
                {minutes}
              </span>
              <span className="text-sm">minutes</span>
            </label>
          ))}
        </div>
        <p className="meta normal-case tracking-normal">
          La caméra est coupée pendant la préparation. À la fin, un signal sonore retentit : vous
          vous cadrez, puis vous lancez l&apos;enregistrement.
        </p>
      </fieldset>

      <section className="flex flex-col gap-3">
        <TitreSection numero="B">Caméra et micro</TitreSection>
        {statut === "inconnu" && (
          <>
            <p>
              Vous serez filmé pour vous revoir plus tard. La vidéo reste sur cet appareil, rien
              n&apos;est envoyé en ligne.
            </p>
            <button
              type="button"
              className={`${boutonSecondaire} self-start`}
              onClick={() => media.activer()}
              disabled={media.enCours}
            >
              {media.enCours ? "En attente de votre accord…" : "Activer la caméra et le micro"}
            </button>
          </>
        )}
        {(statut === "video" || statut === "audio") && (
          <>
            <p className="flex items-center gap-2 font-medium">
              <span className="font-mono text-document-fonce" aria-hidden>
                ✓
              </span>
              {statut === "video"
                ? "Caméra et micro activés. Cadrez-vous et parlez : la barre doit bouger."
                : "Micro activé, sans caméra : vous ferez seulement la revue audio."}
            </p>
            {flux && <Apercu flux={flux} className="max-w-sm" />}
            <Jauge flux={flux} />
            {statut === "audio" && (
              <button
                type="button"
                className="lien self-start text-sm"
                onClick={() => media.activer()}
              >
                Réessayer avec la caméra
              </button>
            )}
          </>
        )}
        {statut === "refuse" && (
          <>
            <Alerte>
              L&apos;accès au micro est bloqué. Pour l&apos;autoriser, touchez l&apos;icône à gauche
              de l&apos;adresse du site, puis réessayez. Sinon, vous écrirez votre explication (sans
              revue audio ni vidéo).
            </Alerte>
            <button type="button" className={`${boutonSecondaire} self-start`} onClick={() => media.activer()}>
              Réessayer
            </button>
          </>
        )}
        {statut === "absent" && (
          <>
            <Alerte>
              Aucun micro utilisable n&apos;a été trouvé. Vous écrirez votre explication (sans revue
              audio ni vidéo).
            </Alerte>
            <button type="button" className={`${boutonSecondaire} self-start`} onClick={() => media.activer()}>
              Réessayer
            </button>
          </>
        )}
      </section>

      {mode !== "ecrit" && (
        <section className="flex flex-col gap-3">
          <TitreSection numero="C">Transcription</TitreSection>
          {transcriptionPossible ? (
            <>
              <label className="option items-start gap-3 p-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={session.transcriptionActive}
                  onChange={(e) => envoyer({ type: "CHOISIR_TRANSCRIPTION", active: e.target.checked })}
                />
                <span>
                  Transcrire ce que je dis, pour me corriger sur le texte juste après.
                  <span className="meta mt-1 block normal-case tracking-normal">
                    La reconnaissance vocale est celle du navigateur : sur Chrome, le son passe par
                    les serveurs de Google pour être transcrit. La vidéo, elle, reste sur votre
                    appareil.
                  </span>
                </span>
              </label>
            </>
          ) : (
            <p className="meta normal-case tracking-normal">
              Ce navigateur ne sait pas transcrire la voix (c&apos;est le cas de Firefox). Après
              l&apos;enregistrement, vous noterez de mémoire ce que vous avez dit. Chrome, Edge ou
              Safari savent le faire.
            </p>
          )}
        </section>
      )}

      <Annotation>
        Après l&apos;enregistrement, vous vous corrigez sur la transcription et la fiche. La vidéo,
        elle, reste verrouillée 24 h : on se juge beaucoup mieux à froid.
      </Annotation>

      <button
        type="button"
        className={`${boutonPrincipal} self-start px-8 py-4 text-lg`}
        onClick={demarrer}
        disabled={statut === "inconnu" || media.enCours}
      >
        {mode === "ecrit" && statut !== "inconnu"
          ? "Commencer (explication écrite)"
          : `Lancer les ${session.dureePreparation} min de préparation`}{" "}
        <Fleche />
      </button>
    </Ecran>
  );
}
