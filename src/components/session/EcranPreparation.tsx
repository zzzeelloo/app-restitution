"use client";

import { useState } from "react";
import { MAX_RECOMMENCEMENTS, type Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import Fleche from "../Fleche";
import { Alerte, boutonPrincipal, Ecran, EnTeteSujet, NotesEnLecture } from "./ui";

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
    <Ecran>
      <header className="flex flex-col gap-3">
        <p className="surtitre">
          04 — Préparation · essai {essai}/{MAX_RECOMMENCEMENTS + 1}
        </p>
        <EnTeteSujet titre={sujet.titre} consigne={sujet.consigne} />
      </header>

      <p className="border-l-2 border-signal pl-4 font-serif text-2xl italic leading-snug">
        Relisez vos notes, respirez. Quand vous cliquerez sur « Je commence », le chrono de{" "}
        {session.dureeRestitution} minutes démarrera
        {oral ? " et votre voix sera enregistrée." : ", et vous écrirez votre restitution."}
      </p>
      {alerteMicro && <Alerte>{alerteMicro}</Alerte>}

      <NotesEnLecture notes={session.notes} />

      <button
        type="button"
        className={`${boutonPrincipal} self-start px-8 py-4 text-lg`}
        onClick={onCommencer}
        disabled={enCours}
      >
        Je commence <Fleche />
      </button>
    </Ecran>
  );
}
