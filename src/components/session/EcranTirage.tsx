"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { couleurDomaine } from "@/lib/couleurs";
import { libelleDomaine } from "@/lib/libelles";
import { numeroDossier, rotationCible, TOURS_PAR_LANCER } from "@/lib/roue";
import type { Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import {
  basculerDomaine,
  domainesDisponibles,
  filtrerSujets,
  SANS_FILTRE,
  tirerSujet,
  type Filtres,
} from "@/lib/tirage";
import Roue, { DUREE_LANCER_MS } from "./Roue";
import type { Envoyer } from "./SessionApp";
import { BadgesSujet, boutonPrincipal, boutonSecondaire, Ecran } from "./ui";

type Props = {
  catalogue: readonly Sujet[];
  session: Session;
  /** Le sujet déjà tiré, s'il y en a un. */
  sujet: Sujet | undefined;
  envoyer: Envoyer;
};

function mouvementReduit(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function EcranTirage({ catalogue, session, sujet, envoyer }: Props) {
  const { filtres } = session;
  const parts = filtrerSujets(catalogue, filtres);
  const domaines = domainesDisponibles(catalogue);
  // Le catalogue est trié par id : la place d'un sujet donne son numéro de dossier.
  const numeros = useMemo(() => new Map(catalogue.map((s, i) => [s.id, i + 1])), [catalogue]);

  // La rotation est un détail d'affichage : elle reste dans l'écran, pas dans la
  // session. Au chargement, la roue montre directement le sujet déjà tiré.
  const [rotation, setRotation] = useState(() => {
    const indice = parts.findIndex((s) => s.id === session.sujetId);
    return indice < 0 ? 0 : rotationCible(0, indice, parts.length, 0);
  });
  const [enRotation, setEnRotation] = useState(false);
  const minuteur = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(minuteur.current), []);

  // Peut-on tirer quelque chose de différent du sujet affiché ?
  const autrePossible = tirerSujet(catalogue, filtres, session.sujetId) !== null;

  function filtrer(nouveaux: Filtres) {
    envoyer({ type: "FILTRER", filtres: nouveaux });
  }

  function lancer() {
    // Le hasard est ici, dans l'écran ; la machine à états reçoit le résultat.
    const tire = tirerSujet(catalogue, filtres, session.sujetId);
    if (!tire) return;
    const indice = parts.findIndex((s) => s.id === tire.id);

    if (mouvementReduit()) {
      setRotation(rotationCible(rotation, indice, parts.length, 0));
      envoyer({ type: "TIRER", sujetId: tire.id });
      return;
    }
    // Pas toujours pile au milieu de la part : la roue paraît plus naturelle.
    const decalage = (Math.random() - 0.5) * 0.7;
    setRotation(rotationCible(rotation, indice, parts.length, TOURS_PAR_LANCER, decalage));
    setEnRotation(true);
    // Le résultat n'est annoncé (et sauvegardé) qu'à l'arrêt de la roue.
    minuteur.current = setTimeout(() => {
      setEnRotation(false);
      envoyer({ type: "TIRER", sujetId: tire.id });
    }, DUREE_LANCER_MS);
  }

  const tous = filtres.domaines.length === 0;
  const puce =
    "flex items-center gap-2 border border-encre px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-transform hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-40";

  return (
    <Ecran large>
      <header className="flex flex-col gap-3">
        <p className="surtitre">01 — Tirage</p>
        <h1 className="text-4xl font-bold leading-[0.95] tracking-tight sm:text-6xl">
          Faites tourner la <span className="annotation">roue</span>.
        </h1>
        <p className="max-w-xl font-serif text-xl italic leading-snug text-encre/80">
          Choisissez les domaines qui vous tentent : la roue ne contiendra que leurs sujets.
          Relancez autant que vous voulez avant de commencer la recherche.
        </p>
      </header>

      <div className="grid items-start gap-10 lg:grid-cols-2">
        <Roue
          sujets={parts}
          numeros={numeros}
          rotation={rotation}
          enRotation={enRotation}
          sujetId={session.sujetId}
        />

        <div className="flex flex-col gap-6">
          <fieldset className="flex flex-col gap-3" disabled={enRotation}>
            <legend className="meta mb-3">Domaines dans la roue</legend>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={tous}
                className={`${puce} ${tous ? "bg-encre text-papier" : "bg-papier-clair"}`}
                onClick={() => filtrer(SANS_FILTRE)}
              >
                Tous
              </button>
              {domaines.map((domaine) => {
                const actif = filtres.domaines.includes(domaine);
                const { fond, texte } = couleurDomaine(domaine);
                const style: CSSProperties = actif ? { backgroundColor: fond, color: texte } : {};
                return (
                  <button
                    key={domaine}
                    type="button"
                    aria-pressed={actif}
                    className={`${puce} ${actif ? "" : "bg-papier-clair"}`}
                    style={style}
                    onClick={() => filtrer(basculerDomaine(filtres, domaine))}
                  >
                    <span
                      className="size-2.5 border border-encre"
                      style={{ backgroundColor: fond }}
                      aria-hidden
                    />
                    {libelleDomaine(domaine)}
                  </button>
                );
              })}
            </div>
            <p className="meta" aria-live="polite">
              {parts.length} sujet{parts.length > 1 ? "s" : ""} dans la roue
            </p>
          </fieldset>

          <p className="sr-only" aria-live="polite">
            {enRotation ? "La roue tourne…" : sujet ? `Sujet tiré : ${sujet.titre}` : ""}
          </p>

          {sujet && !enRotation ? (
            <section
              key={sujet.id}
              className="carte flex animate-tampon flex-col gap-3 shadow-[6px_6px_0_var(--color-encre)]"
            >
              <p className="surtitre">Dossier N° {numeroDossier(numeros.get(sujet.id) ?? 0)}</p>
              <BadgesSujet sujet={sujet} />
              <h2 className="text-2xl font-bold leading-tight sm:text-3xl">{sujet.titre}</h2>
              <p className="font-serif text-lg italic leading-snug text-encre/80">
                {sujet.consigne}
              </p>
              <div className="mt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  className={boutonPrincipal}
                  onClick={() => envoyer({ type: "CHOISIR_SUJET" })}
                >
                  Choisir ce sujet →
                </button>
                <button
                  type="button"
                  className={boutonSecondaire}
                  onClick={lancer}
                  disabled={!autrePossible}
                >
                  Relancer la roue
                </button>
              </div>
              {!autrePossible && (
                <p className="meta">C&apos;est le seul sujet dans la roue.</p>
              )}
            </section>
          ) : (
            <button
              type="button"
              className={`${boutonPrincipal} self-start px-8 py-4 text-lg`}
              onClick={lancer}
              disabled={enRotation || parts.length === 0}
            >
              {enRotation ? "La roue tourne…" : "Lancer la roue"}
            </button>
          )}
        </div>
      </div>
    </Ecran>
  );
}
