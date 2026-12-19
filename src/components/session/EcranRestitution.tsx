"use client";

import { useState } from "react";
import { MAX_RECOMMENCEMENTS, peutRecommencer, type Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import Apercu from "./Apercu";
import Enregistreur from "./Enregistreur";
import Jauge from "./Jauge";
import type { Envoyer, EnvoyerAvecHeure } from "./SessionApp";
import { Alerte, boutonPrincipal, boutonSecondaire, Chrono, Ecran, EnTeteSujet, TitreSection } from "./ui";
import { useReconnaissanceVocale } from "./useReconnaissanceVocale";

type Props = {
  sujet: Sujet;
  session: Session;
  restantMs: number;
  /** Caméra et micro, ou micro seul (null en mode écrit). */
  flux: MediaStream | null;
  envoyer: Envoyer;
  envoyerAvecHeure: EnvoyerAvecHeure;
};

export default function EcranRestitution({
  sujet,
  session,
  restantMs,
  flux,
  envoyer,
  envoyerAvecHeure,
}: Props) {
  const restants = MAX_RECOMMENCEMENTS - session.recommencements;
  const oral = session.mode !== "ecrit" && flux !== null;
  // Se voir en parlant aide à se cadrer mais déconcentre : caché par défaut.
  const [voirApercu, setVoirApercu] = useState(false);
  const [voirTexte, setVoirTexte] = useState(false);

  const { provisoire, erreur } = useReconnaissanceVocale(
    oral && session.transcriptionActive,
    (texte) => envoyer({ type: "TRANSCRIRE", texte }),
  );

  function recommencer() {
    const message = oral
      ? "Recommencer ? Cet enregistrement sera abandonné."
      : "Recommencer ? Ce texte sera effacé.";
    if (window.confirm(message)) envoyer({ type: "REFAIRE" });
  }

  return (
    <Ecran>
      <header className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="surtitre">04 — Explication</p>
          <EnTeteSujet titre={sujet.titre} />
        </div>
        <Chrono restantMs={restantMs} libelle="Parole" />
      </header>

      {oral ? (
        <section className="flex flex-col gap-4 bg-encre p-5 text-papier">
          <Enregistreur flux={flux} essai={session.recommencements} />
          <p className="flex items-center gap-3 font-mono text-sm uppercase tracking-[0.2em]">
            <span className="size-3 animate-pulse rounded-full bg-signal" aria-hidden />
            {session.mode === "video" ? "Caméra et micro" : "Micro"} : enregistrement en cours
          </p>
          <p className="font-serif text-2xl italic leading-snug">
            Regardez la caméra et expliquez, comme à quelqu&apos;un qui ne connaît pas le sujet.
          </p>
          <Jauge flux={flux} sombre />
          <div className="flex flex-wrap gap-4 font-mono text-xs uppercase tracking-wider">
            {session.mode === "video" && (
              <button type="button" className="underline" onClick={() => setVoirApercu((v) => !v)}>
                {voirApercu ? "Cacher" : "Voir"} mon image
              </button>
            )}
            {session.transcriptionActive && (
              <button type="button" className="underline" onClick={() => setVoirTexte((v) => !v)}>
                {voirTexte ? "Cacher" : "Voir"} la transcription
              </button>
            )}
          </div>
          {voirApercu && <Apercu flux={flux} className="max-w-xs border-papier" />}
          {voirTexte && (
            <p className="max-h-40 overflow-y-auto text-sm leading-relaxed text-papier/80" aria-live="off">
              {session.transcription} <span className="text-papier/50">{provisoire}</span>
            </p>
          )}
        </section>
      ) : (
        <section className="flex flex-col gap-3">
          {session.mode !== "ecrit" && (
            <Alerte>La caméra et le micro sont coupés : écrivez votre explication.</Alerte>
          )}
          <TitreSection>
            <label htmlFor="restitution">Votre explication, à l&apos;écrit</label>
          </TitreSection>
          <textarea
            id="restitution"
            autoFocus
            value={session.transcription}
            onChange={(e) => envoyer({ type: "TRANSCRIRE", texte: e.target.value })}
            placeholder="Expliquez comme à quelqu'un qui ne connaît pas le sujet…"
            className="champ min-h-56 resize-y leading-relaxed"
          />
        </section>
      )}
      {erreur && <Alerte>{erreur} L&apos;enregistrement, lui, continue.</Alerte>}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className={`${boutonPrincipal} px-8 py-4 text-lg`}
          onClick={() => envoyerAvecHeure((maintenant) => ({ type: "TERMINER", maintenant }))}
        >
          J&apos;ai terminé
        </button>
        {peutRecommencer(session) && (
          <button type="button" className={boutonSecondaire} onClick={recommencer}>
            Recommencer ({restants} restant{restants > 1 ? "s" : ""})
          </button>
        )}
      </div>
    </Ecran>
  );
}
