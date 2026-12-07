"use client";

import { MAX_RECOMMENCEMENTS, peutRecommencer, type Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import Enregistreur from "./Enregistreur";
import Jauge from "./Jauge";
import type { Envoyer } from "./SessionApp";
import {
  boutonPrincipal,
  boutonSecondaire,
  Chrono,
  Ecran,
  EnTeteSujet,
  NotesEnLecture,
  TitreSection,
} from "./ui";

type Props = {
  sujet: Sujet;
  session: Session;
  restantMs: number;
  /** Flux du micro, en mode oral. */
  flux: MediaStream | null;
  envoyer: Envoyer;
};

export default function EcranRestitution({ sujet, session, restantMs, flux, envoyer }: Props) {
  const restants = MAX_RECOMMENCEMENTS - session.recommencements;

  function recommencer() {
    const message =
      session.mode === "oral"
        ? "Recommencer ? Cet enregistrement sera abandonné."
        : "Recommencer ? Ce texte sera effacé.";
    if (window.confirm(message)) envoyer({ type: "REFAIRE_RESTITUTION" });
  }

  return (
    <Ecran>
      <header className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="surtitre">04 — Restitution</p>
          <EnTeteSujet titre={sujet.titre} consigne={sujet.consigne} />
        </div>
        <Chrono restantMs={restantMs} libelle="Restitution" />
      </header>

      {session.mode === "oral" && flux ? (
        <section className="flex flex-col gap-4 bg-encre p-5 text-papier">
          <Enregistreur flux={flux} essai={session.recommencements} />
          <p className="flex items-center gap-3 font-mono text-sm uppercase tracking-[0.2em]">
            <span className="size-3 animate-pulse rounded-full bg-signal" aria-hidden />
            Enregistrement en cours
          </p>
          <p className="font-serif text-2xl italic leading-snug">
            Expliquez le sujet à voix haute, comme à quelqu&apos;un qui ne le connaît pas.
          </p>
          <Jauge flux={flux} sombre />
        </section>
      ) : (
        <section className="flex flex-col gap-3">
          <TitreSection>
            <label htmlFor="restitution">Votre restitution, à l&apos;écrit</label>
          </TitreSection>
          <textarea
            id="restitution"
            autoFocus
            value={session.texteRestitution}
            onChange={(e) => envoyer({ type: "ECRIRE_RESTITUTION", texte: e.target.value })}
            placeholder="Expliquez le sujet comme à quelqu'un qui ne le connaît pas…"
            className="champ min-h-56 resize-y leading-relaxed"
          />
        </section>
      )}

      <NotesEnLecture notes={session.notes} />

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className={`${boutonPrincipal} px-8 py-4 text-lg`}
          onClick={() => envoyer({ type: "TERMINER" })}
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
