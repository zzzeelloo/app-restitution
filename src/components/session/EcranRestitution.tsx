"use client";

import { MAX_RECOMMENCEMENTS, peutRecommencer, type Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import Enregistreur from "./Enregistreur";
import Jauge from "./Jauge";
import type { Envoyer } from "./SessionApp";
import { boutonPrincipal, boutonSecondaire, Chrono, EnTeteSujet, NotesEnLecture } from "./ui";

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
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6">
      <header className="flex items-start justify-between gap-4">
        <EnTeteSujet titre={sujet.titre} consigne={sujet.consigne} />
        <Chrono restantMs={restantMs} libelle="Restitution" />
      </header>

      {session.mode === "oral" && flux ? (
        <section className="flex flex-col gap-3 rounded-xl bg-indigo-50 p-4 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-100">
          <Enregistreur flux={flux} essai={session.recommencements} />
          <p className="flex items-center gap-2 font-medium">
            <span className="size-2.5 animate-pulse rounded-full bg-red-600" aria-hidden />
            Enregistrement en cours
          </p>
          <p>Expliquez le sujet à voix haute, comme à quelqu&apos;un qui ne le connaît pas.</p>
          <Jauge flux={flux} />
        </section>
      ) : (
        <section className="flex flex-col gap-2">
          <label htmlFor="restitution" className="font-medium">
            Votre restitution, à l&apos;écrit
          </label>
          <textarea
            id="restitution"
            autoFocus
            value={session.texteRestitution}
            onChange={(e) => envoyer({ type: "ECRIRE_RESTITUTION", texte: e.target.value })}
            placeholder="Expliquez le sujet comme à quelqu'un qui ne le connaît pas…"
            className="min-h-56 resize-y rounded-xl border border-neutral-300 bg-transparent p-3 outline-none focus:border-indigo-600 dark:border-neutral-700"
          />
        </section>
      )}

      <NotesEnLecture notes={session.notes} />

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className={boutonPrincipal}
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
    </main>
  );
}
