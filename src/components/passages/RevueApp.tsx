"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formaterAttente, formaterDuree } from "@/lib/chrono";
import { GRILLES, NOTES_REVUE, type EtapeRevue, type NoteRevue } from "@/lib/grilles";
import {
  deverrouillage,
  etapesDuPassage,
  moyenneForme,
  pourcentageFond,
  prochaineEtape,
  statut,
  validerEtape,
  type Passage,
} from "@/lib/passage";
import { chargerPassage, enregistrerPassage, supprimerMedia } from "@/lib/stockage-passages";
import Fleche from "../Fleche";
import Transcription from "../Transcription";
import { Alerte, Annotation, BadgesSujet, boutonPrincipal, boutonSecondaire, Ecran, EnTeteSujet, TitreSection } from "../session/ui";
import BoutonRappel from "./BoutonRappel";
import { formaterJourHeure } from "./format";
import LecteurMedia from "./LecteurMedia";
import { useMaintenant } from "./usePassages";

type Etat = { statut: "chargement" } | { statut: "introuvable" } | { statut: "pret"; passage: Passage };

export default function RevueApp() {
  const [etat, setEtat] = useState<Etat>({ statut: "chargement" });
  const maintenant = useMaintenant(10_000);

  useEffect(() => {
    let annule = false;
    const id = decodeURIComponent(window.location.hash.slice(1));
    chargerPassage(id)
      .then((passage) => !annule && setEtat(passage ? { statut: "pret", passage } : { statut: "introuvable" }))
      .catch(() => !annule && setEtat({ statut: "introuvable" }));
    return () => {
      annule = true;
    };
  }, []);

  if (etat.statut === "chargement") return <Ecran><p className="meta">Chargement…</p></Ecran>;
  if (etat.statut === "introuvable") {
    return (
      <Ecran>
        <Alerte>Ce passage n&apos;existe pas sur cet appareil.</Alerte>
        <Link href="/historique" className="lien">← Mes passages</Link>
      </Ecran>
    );
  }
  return (
    <Revue
      passage={etat.passage}
      maintenant={maintenant}
      mettreAJour={(passage) => setEtat({ statut: "pret", passage })}
    />
  );
}

function Revue({
  passage,
  maintenant,
  mettreAJour,
}: {
  passage: Passage;
  maintenant: number;
  mettreAJour: (p: Passage) => void;
}) {
  const s = statut(passage, maintenant);
  const etapes = etapesDuPassage(passage);
  const suivante = prochaineEtape(passage);

  return (
    <Ecran large>
      <header className="flex flex-col gap-3 border-b-2 border-encre pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="surtitre">Revue à froid</p>
          <Link href="/historique" className="lien text-sm">← Mes passages</Link>
        </div>
        <BadgesSujet sujet={passage} />
        <EnTeteSujet titre={passage.titre} />
        <p className="meta">
          Enregistré {formaterJourHeure(passage.date)} · {formaterDuree(passage.dureeMs)} pour{" "}
          {passage.dureeCible}:00 visées · fond {pourcentageFond(passage)} %
        </p>
      </header>

      {etapes.length > 0 && (
        <ol className="grid gap-px border border-encre bg-encre sm:grid-cols-3">
          {etapes.map((etape, i) => {
            const faite = passage.revues[etape] !== undefined;
            const courante = etape === suivante && s === "a-revoir";
            return (
              <li
                key={etape}
                className={`flex items-center gap-3 p-3 ${courante ? "bg-encre text-papier" : "bg-papier-clair"}`}
                aria-current={courante ? "step" : undefined}
              >
                <span className="font-mono text-2xl font-semibold">{faite ? "✓" : i + 1}</span>
                <span className="flex flex-col">
                  <span className="font-bold">{GRILLES[etape].titre}</span>
                  <span className="text-xs opacity-70">{faite ? "Fait" : courante ? "En cours" : "À venir"}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {s === "verrouille" && (
        <section className="carte flex flex-col gap-3">
          <p className="surtitre">Verrouillé</p>
          <p className="font-mono text-4xl font-semibold tabular-nums">
            {formaterAttente(deverrouillage(passage) - maintenant)}
          </p>
          <p>
            Encore un peu de patience : vous pourrez vous revoir {formaterJourHeure(deverrouillage(passage))}.
            Avec du recul, on repère ce qu&apos;on ne voit pas à chaud.
          </p>
          <BoutonRappel passage={passage} className="self-start" />
        </section>
      )}

      {s === "a-revoir" && suivante && (
        <EtapeEnCours key={suivante} passage={passage} etape={suivante} mettreAJour={mettreAJour} />
      )}

      {s === "termine" && <Bilan passage={passage} />}

      {s === "sans-revue" && (
        <p className="meta normal-case tracking-normal">
          {passage.mode === "ecrit"
            ? "Explication écrite : pas d'enregistrement à revoir."
            : "L'enregistrement a été supprimé : la revue n'est plus possible."}
        </p>
      )}

      <Notes passage={passage} ouvertes={s !== "a-revoir"} />

      {passage.media && s === "termine" && (
        <button
          type="button"
          className={`${boutonSecondaire} self-start`}
          onClick={async () => {
            if (!window.confirm("Supprimer la vidéo de ce passage ? Vos notes restent.")) return;
            mettreAJour(await supprimerMedia(passage));
          }}
        >
          Supprimer l&apos;enregistrement
        </button>
      )}
    </Ecran>
  );
}

function EtapeEnCours({
  passage,
  etape,
  mettreAJour,
}: {
  passage: Passage;
  etape: EtapeRevue;
  mettreAJour: (p: Passage) => void;
}) {
  const grille = GRILLES[etape];
  const [notes, setNotes] = useState<Record<string, NoteRevue>>({});
  const [commentaire, setCommentaire] = useState("");
  const [erreur, setErreur] = useState(false);
  const complet = grille.criteres.every((c) => notes[c.id] !== undefined);

  async function valider() {
    const suivant = validerEtape(passage, etape, { notes, commentaire, faite: Date.now() });
    if (suivant === passage) return;
    try {
      await enregistrerPassage(suivant);
      mettreAJour(suivant);
      window.scrollTo({ top: 0 });
    } catch {
      setErreur(true);
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <section className="flex flex-col gap-3">
        <TitreSection>{grille.titre}</TitreSection>
        <p className="font-serif text-xl italic leading-snug">{grille.consigne}</p>
        <LecteurMedia passage={passage} etape={etape} />
      </section>

      <section className="flex flex-col gap-5">
        <TitreSection>Votre grille</TitreSection>
        {grille.criteres.map((critere) => (
          <fieldset key={critere.id} className="flex flex-col gap-2">
            <legend className="mb-1 font-bold">{critere.nom}</legend>
            <p className="text-sm text-encre/75">{critere.question}</p>
            <div className="grid grid-cols-5 gap-1">
              {NOTES_REVUE.map((note) => (
                <label key={note} className="option justify-center p-2">
                  <input
                    type="radio"
                    name={critere.id}
                    className="sr-only"
                    checked={notes[critere.id] === note}
                    onChange={() => setNotes((n) => ({ ...n, [critere.id]: note }))}
                  />
                  <span className="font-mono text-lg font-semibold">{note}</span>
                </label>
              ))}
            </div>
            <p className="flex justify-between gap-3 text-xs text-encre/70">
              <span>1 : {critere.bas}</span>
              <span className="text-right">5 : {critere.haut}</span>
            </p>
          </fieldset>
        ))}
        <label className="flex flex-col gap-2">
          <span className="font-bold">Ce que je retiens (facultatif)</span>
          <textarea
            value={commentaire}
            onChange={(e) => setCommentaire(e.target.value)}
            placeholder="Un point fort, un point à travailler la prochaine fois…"
            className="champ min-h-24 resize-y"
          />
        </label>
        <button type="button" className={`${boutonPrincipal} self-start`} disabled={!complet} onClick={valider}>
          Valider cette étape <Fleche />
        </button>
        {!complet && <p className="meta normal-case tracking-normal">Notez chaque critère pour continuer.</p>}
        {erreur && <Alerte>La sauvegarde a échoué. Réessayez.</Alerte>}
      </section>
    </div>
  );
}

function Bilan({ passage }: { passage: Passage }) {
  const forme = moyenneForme(passage);
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-6">
        <p
          className="flex size-32 shrink-0 -rotate-6 animate-tampon flex-col items-center justify-center rounded-full border-4 border-double border-signal text-signal-fonce"
          aria-label={`Forme : ${forme} sur 5`}
        >
          <span className="font-mono text-4xl font-semibold leading-none tabular-nums">
            {forme?.toLocaleString("fr-FR")}
          </span>
          <span className="font-mono text-xs uppercase tracking-[0.2em]">sur 5</span>
        </p>
        <Annotation>
          Revue terminée. Comparez avec vos corrections d&apos;hier, et gardez un seul point à
          travailler pour la prochaine fois.
        </Annotation>
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        {etapesDuPassage(passage).map((etape) => {
          const revue = passage.revues[etape];
          if (!revue) return null;
          return (
            <div key={etape} className="carte flex flex-col gap-2">
              <p className="font-bold">{GRILLES[etape].titre}</p>
              <ul className="flex flex-col gap-1 text-sm">
                {GRILLES[etape].criteres.map((c) => (
                  <li key={c.id} className="flex justify-between gap-3">
                    <span>{c.nom}</span>
                    <span className="font-mono font-semibold">{revue.notes[c.id]}/5</span>
                  </li>
                ))}
              </ul>
              {revue.commentaire && <p className="border-l-2 border-signal pl-2 text-sm italic">{revue.commentaire}</p>}
            </div>
          );
        })}
      </div>

      {passage.media && (
        <details className="carte">
          <summary className="cursor-pointer font-bold">Revoir l&apos;enregistrement en entier</summary>
          <div className="mt-3">
            <LecteurMedia passage={passage} etape="ensemble" />
          </div>
        </details>
      )}
    </section>
  );
}

/** Ce qu'on a écrit juste après l'enregistrement. Replié pendant la revue, pour juger sans biais. */
function Notes({ passage, ouvertes }: { passage: Passage; ouvertes: boolean }) {
  return (
    <details className="carte" open={ouvertes}>
      <summary className="cursor-pointer font-bold">Vos notes d&apos;auto-correction</summary>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <p className="meta">Transcription</p>
          <Transcription texte={passage.transcription} />
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <p className="meta">Corrections</p>
            <p className="whitespace-pre-wrap text-sm">{passage.corrections.trim() || "Aucune."}</p>
          </div>
          <div className="flex flex-col gap-2">
            <p className="meta">
              Points clés couverts ({passage.pointsCouverts.length}/{passage.pointsCles.length})
            </p>
            <ul className="flex flex-col gap-1 text-sm">
              {passage.pointsCles.map((point, i) => (
                <li key={point} className={passage.pointsCouverts.includes(i) ? "" : "text-encre/60"}>
                  {passage.pointsCouverts.includes(i) ? "✓ " : "✗ "}
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </details>
  );
}
