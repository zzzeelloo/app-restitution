"use client";

import { useState } from "react";
import { CRITERES, detailScore, type Note } from "@/lib/score";
import type { Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import Fleche from "../Fleche";
import LecteurRestitution from "./LecteurRestitution";
import type { Envoyer } from "./SessionApp";
import { Alerte, boutonPrincipal, Ecran, EnTeteSujet, TitreSection } from "./ui";

const NOTES: Note[] = [0, 1, 2];

type Props = {
  sujet: Sujet;
  session: Session;
  envoyer: Envoyer;
  /** Fige le score dans l'historique et passe à la page historique. */
  terminer: () => Promise<void>;
};

type Enregistrement = "pret" | "en-cours" | "erreur";

/** Le score, façon coup de tampon rouge. */
function Tampon({ total }: { total: number }) {
  return (
    <p
      className="flex size-32 shrink-0 -rotate-6 animate-tampon flex-col items-center justify-center rounded-full border-4 border-double border-signal text-signal-fonce"
      aria-label={`Score : ${total} sur 20`}
    >
      <span className="font-mono text-5xl font-semibold leading-none tabular-nums">{total}</span>
      <span className="font-mono text-xs uppercase tracking-[0.2em]">sur 20</span>
    </p>
  );
}

export default function EcranBilan({ sujet, session, envoyer, terminer }: Props) {
  const { corrige } = sujet;
  const score = detailScore(session.pointsCoches, corrige.points_cles.length, session.notesCriteres);
  const [enregistrement, setEnregistrement] = useState<Enregistrement>("pret");
  const criteresNotes = CRITERES.filter((c) => session.notesCriteres[c.id] !== undefined).length;

  return (
    <Ecran large>
      <header className="flex flex-wrap items-center justify-between gap-6 border-b-2 border-encre pb-6">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <p className="surtitre">06 — Bilan</p>
          <EnTeteSujet titre={sujet.titre} />
          <p className="meta">
            Points clés {score.pointsCles}/10 · Critères {score.criteres}/10 ({criteresNotes}/
            {CRITERES.length} notés)
          </p>
        </div>
        {/* key = score : à chaque changement, le tampon est réimprimé (animation rejouée). */}
        <Tampon key={score.total} total={score.total} />
      </header>

      <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col gap-10">
          <section className="flex flex-col gap-3">
            <TitreSection numero="A">Points clés : cochez ceux que vous avez couverts</TitreSection>
            <ul className="flex flex-col gap-2">
              {corrige.points_cles.map((point, index) => (
                <li key={point}>
                  <label className="option items-start gap-3 p-3">
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={session.pointsCoches.includes(index)}
                      onChange={() => envoyer({ type: "BASCULER_POINT", index })}
                    />
                    {/* Case dessinée : la coche rouge se trace quand on coche (globals.css). */}
                    <svg
                      viewBox="0 0 20 20"
                      className="coche mt-0.5 size-5 shrink-0 overflow-visible border-2 border-current"
                      aria-hidden
                    >
                      <path
                        d="M3 10.5 L8 15.5 L19 1"
                        pathLength={1}
                        fill="none"
                        stroke="var(--color-signal)"
                        strokeWidth={3.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="font-mono text-sm opacity-70">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span>{point}</span>
                  </label>
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col gap-3">
            <TitreSection numero="B">Grille : notez votre restitution</TitreSection>
            <ul className="flex flex-col gap-4">
              {CRITERES.map((critere) => (
                <li key={critere.id}>
                  <fieldset className="flex flex-col gap-2">
                    <legend className="mb-2 font-bold">{critere.nom}</legend>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {NOTES.map((note) => (
                        <label key={note} className="option items-start gap-2 p-2 text-sm">
                          <input
                            type="radio"
                            name={critere.id}
                            className="sr-only"
                            checked={session.notesCriteres[critere.id] === note}
                            onChange={() =>
                              envoyer({ type: "NOTER_CRITERE", critere: critere.id, note })
                            }
                          />
                          <span className="font-mono text-lg font-semibold leading-none">{note}</span>
                          <span>{critere.niveaux[note]}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="flex flex-col gap-8">
          <section className="flex flex-col gap-3">
            <TitreSection numero="C">
              {session.mode === "oral" ? "Votre enregistrement" : "Votre restitution écrite"}
            </TitreSection>
            {session.mode === "oral" ? (
              <LecteurRestitution essai={session.recommencements} />
            ) : (
              <p className="carte whitespace-pre-wrap text-sm leading-relaxed">
                {session.texteRestitution.trim() || "Vous n'avez rien écrit."}
              </p>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <TitreSection numero="D">Notions</TitreSection>
            <ul className="flex flex-wrap gap-2">
              {corrige.notions.map((notion) => (
                <li key={notion} className="border border-encre bg-papier-clair px-2 py-1 text-sm">
                  {notion}
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col gap-3">
            <TitreSection numero="E">Pièges classiques</TitreSection>
            <ul className="flex flex-col gap-2 text-sm">
              {corrige.pieges.map((piege) => (
                <li key={piege} className="border-l-2 border-signal pl-3">
                  {piege}
                </li>
              ))}
            </ul>
          </section>

          {corrige.pour_aller_plus_loin.length > 0 && (
            <section className="flex flex-col gap-3">
              <TitreSection numero="F">Pour aller plus loin</TitreSection>
              <ul className="flex flex-col gap-2 font-serif text-lg italic leading-snug">
                {corrige.pour_aller_plus_loin.map((piste) => (
                  <li key={piste}>→ {piste}</li>
                ))}
              </ul>
            </section>
          )}

          {session.notes.trim() && (
            <details className="carte">
              <summary className="cursor-pointer font-bold">Vos notes de recherche</summary>
              <p className="mt-2 whitespace-pre-wrap font-mono text-sm">{session.notes}</p>
            </details>
          )}
        </aside>
      </div>

      <section className="flex flex-col gap-3 border-t-2 border-encre pt-6">
        <p className="max-w-xl">
          Une fois votre auto-évaluation finie, enregistrez la session : son score sera figé dans
          votre historique, avec votre dernier enregistrement.
        </p>
        <button
          type="button"
          className={`${boutonPrincipal} self-start px-8 py-4 text-lg`}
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
          {enregistrement === "en-cours" ? (
            "Enregistrement…"
          ) : (
            <>
              Terminer et enregistrer <Fleche />
            </>
          )}
        </button>
        {enregistrement === "erreur" && (
          <Alerte>
            L&apos;enregistrement a échoué (stockage du navigateur indisponible ?). Réessayez.
          </Alerte>
        )}
      </section>
    </Ecran>
  );
}
