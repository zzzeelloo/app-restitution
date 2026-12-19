"use client";

import Link from "next/link";
import { fileARevoir } from "@/lib/passage";
import { activites, calculerSerie } from "@/lib/serie";
import Fleche from "../Fleche";
import { useMaintenant, usePassages } from "./usePassages";

/** Sur l'accueil : la série en cours et ce qui attend d'être revu. Rien tant qu'il n'y a aucun passage. */
export default function TableauAccueil() {
  const { etat } = usePassages();
  const maintenant = useMaintenant();
  if (etat.statut !== "pret" || etat.passages.length === 0) return null;

  const serie = calculerSerie(activites(etat.passages), maintenant);
  const { aRevoir, verrouilles } = fileARevoir(etat.passages, maintenant);

  return (
    <section className="flex animate-entree flex-wrap items-center gap-x-8 gap-y-4 border-2 border-encre bg-papier-clair p-5">
      <p className="flex flex-col">
        <span className="meta">Série</span>
        <span className="font-mono text-3xl font-semibold tabular-nums">
          {serie.jours} jour{serie.jours > 1 ? "s" : ""}
        </span>
        {serie.jours > 0 && !serie.aujourdhui && (
          <span className="text-xs text-signal-fonce">À prolonger aujourd&apos;hui</span>
        )}
      </p>
      <p className="flex flex-col">
        <span className="meta">À revoir</span>
        <span className="font-mono text-3xl font-semibold tabular-nums">{aRevoir.length}</span>
        {verrouilles.length > 0 && (
          <span className="text-xs text-encre/70">+ {verrouilles.length} verrouillé{verrouilles.length > 1 ? "s" : ""}</span>
        )}
      </p>
      {aRevoir.length > 0 && (
        <Link href={`/revue#${aRevoir[0].id}`} className="btn btn-principal ml-auto">
          Revoir « {aRevoir[0].titre} » <Fleche />
        </Link>
      )}
    </section>
  );
}
