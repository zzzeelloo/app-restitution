"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { resumer, type EntreeHistorique } from "@/lib/historique";
import { effacerHistorique, listerHistorique } from "@/lib/stockage-historique";
import { Alerte, boutonPrincipal, boutonSecondaire, Ecran } from "../session/ui";
import { VISUELS } from "@/lib/visuels";
import Fleche from "../Fleche";
import { Collage } from "../Illustration";
import Souligne from "../Souligne";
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
    <Ecran>
      <header className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)]">
        <div className="flex flex-col gap-3">
          <p className="surtitre">Archives personnelles</p>
          <h1 className="text-4xl font-bold leading-[0.95] tracking-tight sm:text-6xl">
            Vos{" "}
            <span className="whitespace-nowrap">
              <Souligne>sessions</Souligne>.
            </span>
          </h1>
          <p className="font-serif text-xl italic text-encre/80">
            Tout reste sur cet appareil, dans ce navigateur.
          </p>
        </div>
        <Collage
          visuel={VISUELS.dossierArchives}
          inclinaison={2.5}
          priorite
          className="aspect-[16/10]"
        />
      </header>

      {etat.statut === "chargement" && <p className="meta">Chargement…</p>}
      {etat.statut === "erreur" && (
        <Alerte>
          Impossible de lire l&apos;historique : le stockage du navigateur est indisponible
          (navigation privée ?).
        </Alerte>
      )}
      {etat.statut === "pret" && (
        <Contenu entrees={etat.entrees} ouverte={ouverte} toutEffacer={toutEffacer} />
      )}
    </Ecran>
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
      <div className="flex flex-col gap-6">
        <Collage
          visuel={VISUELS.salleLecture}
          inclinaison={-1.5}
          className="aspect-[16/9] max-w-md"
        />
        <p>
          Aucune session pour l&apos;instant. Terminez votre première restitution : elle apparaîtra
          ici avec son score.
        </p>
        <Link href="/session" className={`${boutonPrincipal} self-start`}>
          Lancer la roue <Fleche />
        </Link>
      </div>
    );
  }

  const resume = resumer(entrees);
  return (
    <>
      <section className="grid grid-cols-3 gap-px border border-encre bg-encre">
        <Stat libelle="Sessions" valeur={String(resume.nombre)} />
        <Stat libelle="Score moyen" valeur={`${resume.moyenne?.toLocaleString("fr-FR")} / 20`} />
        <Stat libelle="Meilleur score" valeur={`${resume.meilleur} / 20`} />
      </section>

      <Link href="/session" className={`${boutonPrincipal} self-start`}>
        Nouvelle session <Fleche />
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
    <p className="flex flex-col gap-1 bg-papier-clair p-4">
      <span className="meta">{libelle}</span>
      <span className="font-mono text-2xl font-semibold tabular-nums sm:text-3xl">{valeur}</span>
    </p>
  );
}
