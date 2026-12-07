"use client";

import { MAX_RECOMMENCEMENTS, peutRecommencer, type Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import Fleche from "../Fleche";
import LecteurRestitution from "./LecteurRestitution";
import type { Envoyer } from "./SessionApp";
import { boutonPrincipal, boutonSecondaire, Ecran, EnTeteSujet } from "./ui";

type Props = {
  sujet: Sujet;
  session: Session;
  envoyer: Envoyer;
};

export default function EcranReecoute({ sujet, session, envoyer }: Props) {
  const restants = MAX_RECOMMENCEMENTS - session.recommencements;
  const oral = session.mode === "oral";

  return (
    <Ecran>
      <header className="flex flex-col gap-3">
        <p className="surtitre">05 — {oral ? "Réécoute" : "Relecture"}</p>
        <EnTeteSujet titre={sujet.titre} />
      </header>

      <p className="border-l-2 border-signal pl-4 font-serif text-2xl italic leading-snug">
        {oral ? "Réécoutez-vous" : "Relisez-vous"} avant de voir le corrigé : qu&apos;avez-vous
        bien expliqué ? Qu&apos;avez-vous oublié ?
      </p>

      {oral ? (
        <div className="carte">
          <LecteurRestitution essai={session.recommencements} />
        </div>
      ) : (
        <p className="carte whitespace-pre-wrap leading-relaxed">
          {session.texteRestitution.trim() || "Vous n'avez rien écrit."}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className={`${boutonPrincipal} px-8 py-4 text-lg`}
          onClick={() => envoyer({ type: "VOIR_CORRIGE" })}
        >
          Voir le corrigé <Fleche />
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
    </Ecran>
  );
}
