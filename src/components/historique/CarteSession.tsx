"use client";

import { useState } from "react";
import { LIBELLES_FORMAT } from "@/lib/libelles";
import type { EntreeHistorique } from "@/lib/historique";
import { CRITERES } from "@/lib/score";
import { chargerAudioHistorique } from "@/lib/stockage-historique";
import LecteurAudio from "../LecteurAudio";
import { EtiquetteDomaine } from "../session/ui";

const DATE = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" });

/** Une session de l'historique : résumé, et détail au clic. */
export default function CarteSession({
  entree,
  ouverteAuDepart,
}: {
  entree: EntreeHistorique;
  ouverteAuDepart: boolean;
}) {
  // L'audio n'est chargé qu'une fois la carte ouverte.
  const [ouverte, setOuverte] = useState(ouverteAuDepart);

  return (
    <details
      className="carte group transition-shadow hover:shadow-[4px_4px_0_var(--color-encre)] open:shadow-[4px_4px_0_var(--color-encre)]"
      open={ouverteAuDepart}
      onToggle={(e) => setOuverte(e.currentTarget.open)}
    >
      <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
        <span className="flex min-w-0 flex-col gap-1">
          <span className="meta">{DATE.format(entree.terminee)}</span>
          <span className="text-lg font-bold leading-tight group-open:text-xl">{entree.titre}</span>
          <span className="flex flex-wrap items-center gap-2">
            <EtiquetteDomaine domaine={entree.domaine} />
            <span className="meta">{LIBELLES_FORMAT[entree.format]}</span>
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-3">
          <span className="font-mono text-2xl font-semibold tabular-nums text-signal-fonce">
            {entree.score.total}
            <span className="text-sm text-encre/70">/20</span>
          </span>
          <span
            className="font-mono text-lg transition-transform group-open:rotate-45"
            aria-hidden
          >
            +
          </span>
        </span>
      </summary>

      <div className="mt-4 flex animate-entree flex-col gap-4 border-t border-dashed border-encre pt-4 text-sm">
        <p className="meta normal-case">
          Restitution {entree.mode === "oral" ? "orale" : "écrite"} de {entree.dureeRestitution}{" "}
          minutes · {entree.essais} essai{entree.essais > 1 ? "s" : ""} · points clés{" "}
          {entree.score.pointsCles}/10 · critères {entree.score.criteres}/10
        </p>

        {entree.mode === "oral" &&
          (entree.audio ? (
            ouverte && (
              <LecteurAudio
                cle={entree.id}
                charger={chargerAudioHistorique}
                messageAbsent="Enregistrement introuvable."
              />
            )
          ) : (
            <p className="meta">Pas d&apos;enregistrement pour cette session.</p>
          ))}
        {entree.mode === "ecrit" && (
          <p className="whitespace-pre-wrap">
            {entree.texteRestitution.trim() || "Vous n'aviez rien écrit."}
          </p>
        )}

        <div className="flex flex-col gap-1">
          <h3 className="font-bold">
            Points clés couverts ({entree.pointsCouverts.length}/{entree.nombrePoints})
          </h3>
          {entree.pointsCouverts.length > 0 ? (
            <ul className="list-disc pl-5">
              {entree.pointsCouverts.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          ) : (
            <p className="meta">Aucun.</p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <h3 className="font-bold">Grille</h3>
          <ul className="grid gap-x-6 sm:grid-cols-2">
            {CRITERES.map((critere) => (
              <li key={critere.id} className="flex justify-between gap-2">
                <span>{critere.nom}</span>
                <span className="tabular-nums">{entree.notesCriteres[critere.id] ?? "–"}/2</span>
              </li>
            ))}
          </ul>
        </div>

        {entree.notes.trim() && (
          <div className="flex flex-col gap-1">
            <h3 className="font-bold">Notes de recherche</h3>
            <p className="whitespace-pre-wrap font-mono">{entree.notes}</p>
          </div>
        )}
      </div>
    </details>
  );
}
