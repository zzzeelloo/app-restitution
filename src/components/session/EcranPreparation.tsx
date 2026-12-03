"use client";

import { useState } from "react";
import { MAX_RECOMMENCEMENTS, type Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import { boutonPrincipal, carte, EnTeteSujet, NotesEnLecture } from "./ui";

type Props = {
  sujet: Sujet;
  session: Session;
  /** Message si le micro a fait défaut au dernier moment (on est alors passé à l'écrit). */
  alerteMicro: string | null;
  commencer: () => Promise<void>;
};

export default function EcranPreparation({ sujet, session, alerteMicro, commencer }: Props) {
  const [enCours, setEnCours] = useState(false);
  const essai = session.recommencements + 1;
  const oral = session.mode === "oral";

  async function onCommencer() {
    setEnCours(true); // évite un double clic pendant la demande d'accès au micro
    try {
      await commencer();
    } finally {
      setEnCours(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6">
      <EnTeteSujet titre={sujet.titre} consigne={sujet.consigne} />

      <div className={`${carte} flex flex-col gap-2`}>
        <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
          Restitution {essai} sur {MAX_RECOMMENCEMENTS + 1}
        </p>
        <p>
          Prenez le temps de relire vos notes et de souffler. Quand vous cliquerez sur « Je
          commence », le chrono de {session.dureeRestitution} minutes démarrera
          {oral ? " et votre voix sera enregistrée." : ", et vous écrirez votre restitution."}
        </p>
        {alerteMicro && (
          <p className="text-sm text-amber-700 dark:text-amber-400">{alerteMicro}</p>
        )}
      </div>

      <NotesEnLecture notes={session.notes} />

      <button
        type="button"
        className={`${boutonPrincipal} self-start`}
        onClick={onCommencer}
        disabled={enCours}
      >
        Je commence
      </button>
    </main>
  );
}
