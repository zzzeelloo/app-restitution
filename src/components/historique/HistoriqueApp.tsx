"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { resumer, type EntreeHistorique } from "@/lib/historique";
import { effacerHistorique, listerHistorique } from "@/lib/stockage-historique";
import { boutonPrincipal, boutonSecondaire, carte } from "../session/ui";
import CarteSession from "./CarteSession";

type Etat =
  | { statut: "chargement" }
  | { statut: "erreur" }
  /** `ouverte` : id de la session à ouvrir (celle qu'on vient de terminer), ou "". */
  | { statut: "pret"; entrees: EntreeHistorique[]; ouverte: string };

export default function HistoriqueApp() {
  const [etat, setEtat] = useState<Etat>({ statut: "chargement" });

  useEffect(() => {
    let annule = false;
    listerHistorique()
      .then((entrees) => {
        if (annule) return;
        // La session qu'on vient de terminer est dans l'adresse (#session-…). On la lit
        // ici, une fois les données chargées : au tout premier rendu, après une
        // navigation, l'adresse n'est pas encore forcément à jour.
        setEtat({ statut: "pret", entrees, ouverte: window.location.hash.slice(1) });
      })
      .catch(() => !annule && setEtat({ statut: "erreur" }));
    return () => {
      annule = true;
    };
  }, []);

  async function toutEffacer() {
    const ok = window.confirm(
      "Effacer tout l'historique, enregistrements compris ? C'est définitif.",
    );
    if (!ok) return;
    await effacerHistorique();
    setEtat({ statut: "pret", entrees: [], ouverte: "" });
  }

  // La liste arrive après le chargement de la page : on fait défiler ensuite.
  const ouverte = etat.statut === "pret" ? etat.ouverte : "";
  useEffect(() => {
    if (ouverte) document.getElementById(ouverte)?.scrollIntoView({ block: "start" });
  }, [ouverte]);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
          Historique
        </p>
        <h1 className="text-2xl font-semibold leading-tight">Vos sessions</h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Tout reste sur cet appareil, dans ce navigateur.
        </p>
      </header>

      {etat.statut === "chargement" && <p className="text-neutral-500">Chargement…</p>}
      {etat.statut === "erreur" && (
        <p className="text-red-600 dark:text-red-400" role="alert">
          Impossible de lire l&apos;historique : le stockage du navigateur est indisponible
          (navigation privée ?).
        </p>
      )}
      {etat.statut === "pret" && (
        <Contenu entrees={etat.entrees} ouverte={ouverte} toutEffacer={toutEffacer} />
      )}
    </main>
  );
}

function Contenu({
  entrees,
  ouverte,
  toutEffacer,
}: {
  entrees: EntreeHistorique[];
  ouverte: string;
  toutEffacer: () => void;
}) {
  if (entrees.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-neutral-600 dark:text-neutral-400">
          Aucune session pour l&apos;instant. Terminez votre première restitution : elle
          apparaîtra ici avec son score.
        </p>
        <Link href="/session" className={`${boutonPrincipal} self-start`}>
          Commencer une session
        </Link>
      </div>
    );
  }

  const resume = resumer(entrees);
  return (
    <>
      <section className={`${carte} flex flex-wrap gap-x-8 gap-y-2`}>
        <Stat libelle="Sessions" valeur={String(resume.nombre)} />
        <Stat libelle="Score moyen" valeur={`${resume.moyenne?.toLocaleString("fr-FR")} / 20`} />
        <Stat libelle="Meilleur score" valeur={`${resume.meilleur} / 20`} />
      </section>

      <Link href="/session" className={`${boutonPrincipal} self-start`}>
        Nouvelle session
      </Link>

      <ul className="flex flex-col gap-3">
        {entrees.map((entree) => (
          <li key={entree.id} id={entree.id}>
            <CarteSession entree={entree} ouverteAuDepart={entree.id === ouverte} />
          </li>
        ))}
      </ul>

      <button type="button" className={`${boutonSecondaire} self-start`} onClick={toutEffacer}>
        Effacer l&apos;historique
      </button>
    </>
  );
}

function Stat({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <p className="flex flex-col">
      <span className="text-xs uppercase tracking-wide text-neutral-500">{libelle}</span>
      <span className="text-2xl font-semibold tabular-nums">{valeur}</span>
    </p>
  );
}
