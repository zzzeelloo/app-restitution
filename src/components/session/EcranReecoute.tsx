"use client";

import { MAX_RECOMMENCEMENTS, peutRecommencer, type Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import LecteurRestitution from "./LecteurRestitution";
import type { Envoyer } from "./SessionApp";
import { boutonPrincipal, boutonSecondaire, carte, EnTeteSujet } from "./ui";

type Props = {
  sujet: Sujet;
  session: Session;
  envoyer: Envoyer;
};

export default function EcranReecoute({ sujet, session, envoyer }: Props) {
  const restants = MAX_RECOMMENCEMENTS - session.recommencements;
  const oral = session.mode === "oral";

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
          {oral ? "Réécoute" : "Relecture"}
        </p>
        <EnTeteSujet titre={sujet.titre} />
      </header>

      <p className="text-neutral-600 dark:text-neutral-400">
        {oral ? "Réécoutez-vous" : "Relisez-vous"} avant de voir le corrigé : qu&apos;avez-vous
        bien expliqué ? Qu&apos;avez-vous oublié ?
      </p>

      {oral ? (
        <LecteurRestitution essai={session.recommencements} />
      ) : (
        <p className={`${carte} whitespace-pre-wrap`}>
          {session.texteRestitution.trim() || "Vous n'avez rien écrit."}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className={boutonPrincipal}
          onClick={() => envoyer({ type: "VOIR_CORRIGE" })}
        >
          Voir le corrigé
        </button>
        {peutRecommencer(session) && (
          <button
            type="button"
            className={boutonSecondaire}
            onClick={() => envoyer({ type: "REFAIRE_RESTITUTION" })}
          >
            Refaire ma restitution ({restants} restant{restants > 1 ? "s" : ""})
          </button>
        )}
      </div>
    </main>
  );
}
