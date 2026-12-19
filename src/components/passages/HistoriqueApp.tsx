"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { formaterAttente } from "@/lib/chrono";
import {
  deverrouillage,
  fileARevoir,
  moyenneForme,
  pourcentageFond,
  prochaineEtape,
  statut,
  type Passage,
  type Statut,
} from "@/lib/passage";
import { GRILLES } from "@/lib/grilles";
import { calculerProgression } from "@/lib/progression";
import { activites, calculerSerie } from "@/lib/serie";
import { effacerTout } from "@/lib/stockage-passages";
import Fleche from "../Fleche";
import Souligne from "../Souligne";
import { Alerte, Annotation, boutonPrincipal, boutonSecondaire, Ecran, EtiquetteDomaine, TitreSection } from "../session/ui";
import BoutonRappel from "./BoutonRappel";
import { formaterDateCourte, formaterJourHeure } from "./format";
import Progression from "./Progression";
import { useMaintenant, usePassages } from "./usePassages";

const LIBELLES_STATUT: Record<Statut, string> = {
  verrouille: "Verrouillé",
  "a-revoir": "À revoir",
  termine: "Revu",
  "sans-revue": "Sans vidéo",
};

export default function HistoriqueApp() {
  const { etat, recharger } = usePassages();
  const maintenant = useMaintenant();
  // Le passage qu'on vient d'enregistrer est dans l'adresse (#passage-…).
  const [nouveau, setNouveau] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- l'adresse n'existe que dans le navigateur
    setNouveau(window.location.hash.slice(1));
  }, []);

  async function toutEffacer() {
    const ok = window.confirm("Effacer tous vos passages, vidéos comprises ? C'est définitif.");
    if (!ok) return;
    await effacerTout();
    recharger();
  }

  return (
    <Ecran large>
      <header className="flex flex-col gap-3">
        <p className="surtitre">Archives personnelles</p>
        <h1 className="text-4xl font-bold leading-[0.95] tracking-tight sm:text-6xl">
          Vos <Souligne>passages</Souligne>.
        </h1>
        <p className="font-serif text-xl italic text-encre/80">
          Tout reste sur cet appareil, dans ce navigateur.
        </p>
      </header>

      {etat.statut === "chargement" && <p className="meta">Chargement…</p>}
      {etat.statut === "erreur" && (
        <Alerte>
          Impossible de lire vos passages : le stockage du navigateur est indisponible (navigation
          privée ?).
        </Alerte>
      )}
      {etat.statut === "pret" && (
        <Contenu
          passages={etat.passages}
          maintenant={maintenant}
          nouveau={nouveau}
          toutEffacer={toutEffacer}
        />
      )}
    </Ecran>
  );
}

function Contenu({
  passages,
  maintenant,
  nouveau,
  toutEffacer,
}: {
  passages: Passage[];
  maintenant: number;
  nouveau: string;
  toutEffacer: () => void;
}) {
  if (passages.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <p>Aucun passage pour l&apos;instant. Faites votre première explication : elle apparaîtra ici.</p>
        <Link href="/session" className={`${boutonPrincipal} self-start`}>
          Lancer la roue <Fleche />
        </Link>
      </div>
    );
  }

  const file = fileARevoir(passages, maintenant);
  const serie = calculerSerie(activites(passages), maintenant);
  const courbes = calculerProgression(passages);
  const justeEnregistre = passages.find((p) => p.id === nouveau);

  return (
    <>
      {justeEnregistre && statut(justeEnregistre, maintenant) === "verrouille" && (
        <section className="carte flex animate-tampon flex-col gap-3 shadow-[6px_6px_0_var(--color-encre)]">
          <p className="surtitre">Enregistré</p>
          <p className="text-xl font-bold">« {justeEnregistre.titre} » est verrouillé.</p>
          <p>
            Rendez-vous {formaterJourHeure(deverrouillage(justeEnregistre))} pour vous revoir. Ajoutez
            un rappel pour ne pas oublier.
          </p>
          <div className="flex flex-wrap gap-3">
            <BoutonRappel passage={justeEnregistre} />
            <BoutonNotifications />
          </div>
        </section>
      )}

      <section className="grid grid-cols-2 gap-px border border-encre bg-encre sm:grid-cols-4">
        <Stat libelle="Série" valeur={`${serie.jours} j`} detail={texteSerie(serie.jours, serie.aujourdhui)} />
        <Stat libelle="Record" valeur={`${serie.record} j`} />
        <Stat libelle="À revoir" valeur={String(file.aRevoir.length)} />
        <Stat libelle="Passages" valeur={String(passages.length)} />
      </section>

      <Link href="/session" className={`${boutonPrincipal} self-start`}>
        Nouvelle explication <Fleche />
      </Link>

      <section className="flex flex-col gap-3">
        <TitreSection numero="01">À revoir maintenant</TitreSection>
        {file.aRevoir.length === 0 ? (
          <p className="meta normal-case tracking-normal">Rien pour l&apos;instant.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {file.aRevoir.map((p) => {
              const etape = prochaineEtape(p);
              return (
                <li key={p.id} id={p.id}>
                  <Link
                    href={`/revue#${p.id}`}
                    className="carte papier-survol flex flex-wrap items-center justify-between gap-3"
                  >
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="font-bold">{p.titre}</span>
                      <span className="meta">
                        Enregistré le {formaterDateCourte(p.date)} · étape suivante :{" "}
                        {etape ? GRILLES[etape].titre.toLowerCase() : "—"}
                      </span>
                    </span>
                    <span className="btn btn-principal">
                      Revoir <Fleche />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {file.verrouilles.length > 0 && (
        <section className="flex flex-col gap-3">
          <TitreSection numero="02">Verrouillés</TitreSection>
          <ul className="flex flex-col gap-3">
            {file.verrouilles.map((p) => (
              <li key={p.id} id={p.id} className="carte flex flex-wrap items-center justify-between gap-3">
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="font-bold">{p.titre}</span>
                  <span className="meta">
                    Se déverrouille dans {formaterAttente(deverrouillage(p) - maintenant)}
                  </span>
                </span>
                <BoutonRappel passage={p} className="text-sm" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {courbes.some((c) => c.points.length > 1) && (
        <section className="flex flex-col gap-3">
          <TitreSection numero="03">Progression</TitreSection>
          <Progression courbes={courbes} />
        </section>
      )}

      <section className="flex flex-col gap-3">
        <TitreSection numero="04">Tous les passages</TitreSection>
        <ul className="flex flex-col divide-y divide-encre/20 border-y border-encre">
          {passages.map((p) => {
            const forme = moyenneForme(p);
            const s = statut(p, maintenant);
            return (
              <li key={p.id}>
                <Link
                  href={`/revue#${p.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-papier-clair"
                >
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="font-medium">{p.titre}</span>
                    <span className="flex flex-wrap items-center gap-2">
                      <EtiquetteDomaine domaine={p.domaine} />
                      <span className="meta">
                        {formaterDateCourte(p.date)} · {LIBELLES_STATUT[s]}
                      </span>
                    </span>
                  </span>
                  <span className="font-mono text-sm tabular-nums">
                    Fond {pourcentageFond(p)} %{forme !== null && ` · Forme ${forme.toLocaleString("fr-FR")}/5`}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <Annotation>
        Les vidéos prennent de la place. Une fois revues, vous pouvez les supprimer depuis leur page :
        vos notes restent.
      </Annotation>

      <button type="button" className={`${boutonSecondaire} self-start`} onClick={toutEffacer}>
        Tout effacer
      </button>
    </>
  );
}

function texteSerie(jours: number, aujourdhui: boolean): string {
  if (jours === 0) return "Faites un passage ou une revue aujourd'hui";
  return aujourdhui ? "Fait aujourd'hui" : "À prolonger avant minuit";
}

function Stat({ libelle, valeur, detail }: { libelle: string; valeur: string; detail?: string }) {
  return (
    <p className="flex flex-col gap-1 bg-papier-clair p-4">
      <span className="meta">{libelle}</span>
      <span className="font-mono text-2xl font-semibold tabular-nums sm:text-3xl">{valeur}</span>
      {detail && <span className="text-xs text-encre/70">{detail}</span>}
    </p>
  );
}

const pasDAbonnement = () => () => {};
const permissionNotifications = () =>
  typeof Notification === "undefined" ? "indisponible" : Notification.permission;

/** Propose d'autoriser les notifications (bonus : elles ne sonnent que site ouvert). */
function BoutonNotifications() {
  const permission = useSyncExternalStore(pasDAbonnement, permissionNotifications, () => "indisponible");
  const [demandee, setDemandee] = useState<string | null>(null);
  const actuelle = demandee ?? permission;
  if (actuelle !== "default") return null;
  return (
    <button
      type="button"
      className={boutonSecondaire}
      onClick={async () => setDemandee(await Notification.requestPermission())}
    >
      Me notifier si le site est ouvert
    </button>
  );
}
