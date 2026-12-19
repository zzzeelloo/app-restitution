"use client";

import { useState } from "react";
import { formaterDuree } from "@/lib/chrono";
import type { Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import { analyser, appreciationDebit } from "@/lib/transcription";
import Fleche from "../Fleche";
import Transcription from "../Transcription";
import type { Envoyer } from "./SessionApp";
import { Alerte, Annotation, boutonPrincipal, boutonSecondaire, Ecran, EnTeteSujet, TitreSection } from "./ui";

type Props = {
  sujet: Sujet;
  session: Session;
  envoyer: Envoyer;
  /** Fige le passage, verrouille l'enregistrement et passe à la liste des passages. */
  terminer: () => Promise<void>;
};

type Enregistrement = "pret" | "en-cours" | "erreur";

function Chiffre({ valeur, libelle, detail }: { valeur: string; libelle: string; detail?: string }) {
  return (
    <div className="flex flex-col gap-1 bg-papier-clair p-4">
      <span className="font-mono text-3xl font-semibold tabular-nums">{valeur}</span>
      <span className="text-sm font-medium">{libelle}</span>
      {detail && <span className="meta normal-case tracking-normal">{detail}</span>}
    </div>
  );
}

/** Case à cocher dessinée : la coche rouge se trace quand on coche (globals.css). */
function Coche() {
  return (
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
  );
}

export default function EcranCorrection({ sujet, session, envoyer, terminer }: Props) {
  const { fiche } = sujet;
  const [enregistrement, setEnregistrement] = useState<Enregistrement>("pret");
  const [ficheVisible, setFicheVisible] = useState(false);
  // Sans transcription automatique, on écrit de mémoire ce qu'on a dit. Décidé
  // une fois, à l'arrivée : sinon la zone de saisie disparaîtrait à la première lettre.
  const [saisieDeMemoire] = useState(session.mode !== "ecrit" && session.transcription.trim() === "");

  const dureeMs =
    session.debutEnregistrement !== null && session.finEnregistrement !== null
      ? session.finEnregistrement - session.debutEnregistrement
      : null;
  const stats = analyser(session.transcription, dureeMs);
  const debit = appreciationDebit(stats.motsParMinute);
  const oral = session.mode !== "ecrit";

  return (
    <Ecran large>
      <header className="flex flex-col gap-3 border-b-2 border-encre pb-6">
        <p className="surtitre">05 — Auto-correction</p>
        <EnTeteSujet titre={sujet.titre} />
        <p className="max-w-2xl">
          Relisez-vous à froid, comme un correcteur. D&apos;abord ce que vous avez dit, ensuite
          seulement la fiche.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-px border border-encre bg-encre sm:grid-cols-4">
        <Chiffre
          valeur={dureeMs === null ? "—" : formaterDuree(dureeMs)}
          libelle="Durée"
          detail={`Objectif : ${session.dureeCible}:00`}
        />
        <Chiffre valeur={String(stats.mots)} libelle="Mots" />
        <Chiffre
          valeur={stats.motsParMinute === null || stats.mots === 0 ? "—" : String(stats.motsParMinute)}
          libelle="Mots par minute"
          detail={stats.mots > 0 && debit ? debit : undefined}
        />
        <Chiffre
          valeur={String(stats.parasites)}
          libelle="Mots parasites repérés"
          detail={oral ? "Un minimum : la transcription efface souvent les « euh »" : undefined}
        />
      </section>

      <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col gap-10">
          <section className="flex flex-col gap-3">
            <TitreSection numero="A">
              {saisieDeMemoire ? (
                <label htmlFor="de-memoire">Ce que vous avez dit, de mémoire</label>
              ) : oral ? (
                "Ce que vous avez dit"
              ) : (
                "Ce que vous avez écrit"
              )}
            </TitreSection>
            {saisieDeMemoire ? (
              <>
                <p className="meta normal-case tracking-normal">
                  Pas de transcription automatique : notez les grandes lignes de ce que vous avez
                  dit, avec vos mots.
                </p>
                <textarea
                  id="de-memoire"
                  value={session.transcription}
                  onChange={(e) => envoyer({ type: "TRANSCRIRE", texte: e.target.value })}
                  className="champ min-h-40 resize-y leading-relaxed"
                />
              </>
            ) : (
              <>
                <Transcription texte={session.transcription} />
                {stats.parasites > 0 && (
                  <p className="meta normal-case tracking-normal">
                    Surlignés : {stats.detailParasites.map((p) => `« ${p.mot} » ×${p.nombre}`).join(", ")}
                  </p>
                )}
              </>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <TitreSection numero="B">
              <label htmlFor="corrections">Vos corrections</label>
            </TitreSection>
            <p className="meta normal-case tracking-normal">
              Ce qui était faux, flou ou mal dit, et comment vous le diriez maintenant. Ces notes
              vous attendront pour la revue de demain.
            </p>
            <textarea
              id="corrections"
              value={session.corrections}
              onChange={(e) => envoyer({ type: "ECRIRE_CORRECTIONS", texte: e.target.value })}
              placeholder={"Ex. : j'ai dit que le frigo « fabrique du froid » → il déplace la chaleur.\nJ'ai oublié le rôle du compresseur."}
              className="champ min-h-40 resize-y leading-relaxed"
            />
          </section>
        </div>

        <aside className="flex flex-col gap-8">
          {!ficheVisible ? (
            <section className="carte flex flex-col gap-3">
              <TitreSection numero="C">La fiche</TitreSection>
              <p>
                {fiche.points_cles.length} points clés vous attendent. Relisez-vous d&apos;abord,
                puis comparez.
              </p>
              <button
                type="button"
                className={`${boutonSecondaire} self-start`}
                onClick={() => setFicheVisible(true)}
              >
                Révéler la fiche
              </button>
            </section>
          ) : (
            <>
              <section className="flex animate-entree flex-col gap-3">
                <TitreSection numero="C">Points clés : cochez ce que vous avez dit</TitreSection>
                <ul className="flex flex-col gap-2">
                  {fiche.points_cles.map((point, index) => (
                    <li key={point}>
                      <label className="option items-start gap-3 p-3 text-sm">
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={session.pointsCoches.includes(index)}
                          onChange={() => envoyer({ type: "BASCULER_POINT", index })}
                        />
                        <Coche />
                        <span>{point}</span>
                      </label>
                    </li>
                  ))}
                </ul>
                <p className="meta">
                  {session.pointsCoches.length}/{fiche.points_cles.length} couverts
                </p>
              </section>

              <section className="flex flex-col gap-3">
                <TitreSection numero="D">Vocabulaire</TitreSection>
                <ul className="flex flex-wrap gap-2">
                  {fiche.notions.map((notion) => (
                    <li key={notion} className="border border-encre bg-papier-clair px-2 py-1 text-sm">
                      {notion}
                    </li>
                  ))}
                </ul>
              </section>

              {fiche.pieges.length > 0 && (
                <section className="flex flex-col gap-3">
                  <TitreSection numero="E">Pièges classiques</TitreSection>
                  <ul className="flex flex-col gap-2 text-sm">
                    {fiche.pieges.map((piege) => (
                      <li key={piege} className="border-l-2 border-signal pl-3">
                        {piege}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {sujet.references.length > 0 && (
                <section className="flex flex-col gap-2">
                  <TitreSection numero="F">Pour aller plus loin</TitreSection>
                  {sujet.references.map((ref) => (
                    <a key={ref.url} href={ref.url} target="_blank" rel="noreferrer" className="lien text-sm">
                      {ref.titre}
                    </a>
                  ))}
                </section>
              )}
            </>
          )}
        </aside>
      </div>

      <section className="flex flex-col gap-3 border-t-2 border-encre pt-6">
        {oral ? (
          <Annotation>
            Votre enregistrement sera verrouillé 24 h. Demain, vous le revoyez en trois temps : le son
            seul, l&apos;image seule, puis les deux.
          </Annotation>
        ) : (
          <p className="max-w-xl">Pas d&apos;enregistrement : le passage est gardé avec vos notes.</p>
        )}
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
              {oral ? "Enregistrer et verrouiller 24 h" : "Enregistrer"} <Fleche />
            </>
          )}
        </button>
        {enregistrement === "erreur" && (
          <Alerte>
            L&apos;enregistrement a échoué (stockage du navigateur plein ou indisponible ?). Réessayez.
          </Alerte>
        )}
      </section>
    </Ecran>
  );
}
