"use client";

import { useState } from "react";
import { CRITERES, detailScore, type Note } from "@/lib/score";
import type { Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import LecteurRestitution from "./LecteurRestitution";
import type { Envoyer } from "./SessionApp";
import { boutonPrincipal, carte, EnTeteSujet } from "./ui";

const NOTES: Note[] = [0, 1, 2];

type Props = {
  sujet: Sujet;
  session: Session;
  envoyer: Envoyer;
  /** Fige le score dans l'historique et passe à la page historique. */
  terminer: () => Promise<void>;
};

type Enregistrement = "pret" | "en-cours" | "erreur";

export default function EcranBilan({ sujet, session, envoyer, terminer }: Props) {
  const { corrige } = sujet;
  const score = detailScore(session.pointsCoches, corrige.points_cles.length, session.notesCriteres);
  const [enregistrement, setEnregistrement] = useState<Enregistrement>("pret");
  const criteresNotes = CRITERES.filter((c) => session.notesCriteres[c.id] !== undefined).length;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-6">
      <header className="flex flex-col gap-4">
        <p className="text-sm font-medium uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
          Bilan
        </p>
        <EnTeteSujet titre={sujet.titre} />
        <div className={`${carte} flex flex-wrap items-baseline gap-x-6 gap-y-1`}>
          <p className="text-3xl font-semibold tabular-nums">
            {score.total}
            <span className="text-lg text-neutral-500"> / 20</span>
          </p>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Points clés {score.pointsCles}/10 · Critères {score.criteres}/10 ({criteresNotes}/{CRITERES.length}{" "}
            notés)
          </p>
        </div>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">
          {session.mode === "oral" ? "Votre enregistrement" : "Votre restitution écrite"}
        </h2>
        {session.mode === "oral" ? (
          <LecteurRestitution essai={session.recommencements} />
        ) : (
          <p className={`${carte} whitespace-pre-wrap text-sm`}>
            {session.texteRestitution.trim() || "Vous n'avez rien écrit."}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Points clés : cochez ceux que vous avez couverts</h2>
        <ul className="flex flex-col gap-2">
          {corrige.points_cles.map((point, index) => (
            <li key={point}>
              <label className={`${carte} flex cursor-pointer items-start gap-3`}>
                <input
                  type="checkbox"
                  className="mt-1 size-4 accent-indigo-600"
                  checked={session.pointsCoches.includes(index)}
                  onChange={() => envoyer({ type: "BASCULER_POINT", index })}
                />
                <span>{point}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h2 className="font-semibold">Notions</h2>
          <ul className="flex flex-wrap gap-2">
            {corrige.notions.map((notion) => (
              <li
                key={notion}
                className="rounded-full bg-neutral-100 px-3 py-1 text-sm dark:bg-neutral-800"
              >
                {notion}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="font-semibold">Pièges classiques</h2>
          <ul className="list-disc pl-5 text-sm">
            {corrige.pieges.map((piege) => (
              <li key={piege}>{piege}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Grille : notez votre restitution</h2>
        <ul className="flex flex-col gap-3">
          {CRITERES.map((critere) => (
            <li key={critere.id}>
              <fieldset className={`${carte} flex flex-col gap-2`}>
                <legend className="px-1 font-medium">{critere.nom}</legend>
                <div className="grid gap-2 sm:grid-cols-3">
                  {NOTES.map((note) => (
                    <label
                      key={note}
                      className="flex cursor-pointer items-start gap-2 rounded-lg border border-neutral-300 p-2 text-sm has-[:checked]:border-indigo-600 has-[:checked]:bg-indigo-50 dark:border-neutral-700 dark:has-[:checked]:bg-indigo-950"
                    >
                      <input
                        type="radio"
                        name={critere.id}
                        className="mt-0.5 accent-indigo-600"
                        checked={session.notesCriteres[critere.id] === note}
                        onChange={() =>
                          envoyer({ type: "NOTER_CRITERE", critere: critere.id, note })
                        }
                      />
                      <span>
                        <span className="font-medium">{note}</span> · {critere.niveaux[note]}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </li>
          ))}
        </ul>
      </section>

      {corrige.pour_aller_plus_loin.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">Pour aller plus loin</h2>
          <ul className="list-disc pl-5 text-sm">
            {corrige.pour_aller_plus_loin.map((piste) => (
              <li key={piste}>{piste}</li>
            ))}
          </ul>
        </section>
      )}

      {session.notes.trim() && (
        <details className={carte}>
          <summary className="cursor-pointer font-medium">Vos notes de recherche</summary>
          <p className="mt-2 whitespace-pre-wrap text-sm">{session.notes}</p>
        </details>
      )}

      <section className="flex flex-col gap-2">
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Une fois votre auto-évaluation finie, enregistrez la session : son score sera figé dans
          votre historique, avec votre dernier enregistrement.
        </p>
        <button
          type="button"
          className={`${boutonPrincipal} self-start`}
          disabled={enregistrement === "en-cours"}
          onClick={async () => {
            setEnregistrement("en-cours");
            try {
              await terminer();
            } catch {
              setEnregistrement("erreur");
            }
          }}
        >
          {enregistrement === "en-cours" ? "Enregistrement…" : "Terminer et enregistrer"}
        </button>
        {enregistrement === "erreur" && (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            L&apos;enregistrement a échoué (stockage du navigateur indisponible ?). Réessayez.
          </p>
        )}
      </section>
    </main>
  );
}
