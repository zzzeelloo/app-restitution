"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import { couleurDomaine } from "@/lib/couleurs";
import { genererEclats, type Eclat } from "@/lib/eclats";
import { libelleDomaine } from "@/lib/libelles";
import { numeroDossier, toursPourVitesse, TOURS_PAR_LANCER } from "@/lib/roue";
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
import Fleche from "../Fleche";
import Bandeau, { type LancerBandeau } from "./Bandeau";
import Souligne from "../Souligne";
import Roue, { type Lancer } from "./Roue";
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

/** Deux façons de tirer au sort ; c'est un réglage d'affichage, gardé d'une visite à l'autre. */
type ModeTirage = "roue" | "bandeau";
const CLE_MODE = "restitution:reglage:tirage";

function lireMode(): ModeTirage {
  try {
    return localStorage.getItem(CLE_MODE) === "bandeau" ? "bandeau" : "roue";
  } catch {
    return "roue";
  }
}

/** Les éclats de papier lancés à l'arrivée, au-dessus de l'aiguille. */
function Eclats({ eclats }: { eclats: readonly Eclat[] }) {
  return (
    <div className="pointer-events-none absolute left-1/2 top-[2%] z-10" aria-hidden>
      {eclats.map((e, i) => (
        <span
          key={i}
          className="eclat"
          style={
            {
              "--dx": `${e.dx}px`,
              "--monte": `${e.monte}px`,
              "--tombe": `${e.tombe}px`,
              "--r": `${e.rotation}deg`,
              "--delai": `${e.delai}ms`,
              width: e.largeur,
              height: e.hauteur,
              backgroundColor: e.couleur,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

export default function EcranTirage({ catalogue, session, sujet, envoyer }: Props) {
  const { filtres } = session;
  const parts = filtrerSujets(catalogue, filtres);
  const domaines = domainesDisponibles(catalogue);
  // Le catalogue est trié par id : la place d'un sujet donne son numéro de dossier.
  const numeros = useMemo(() => new Map(catalogue.map((s, i) => [s.id, i + 1])), [catalogue]);

  // L'animation est un détail d'affichage : elle reste dans l'écran, pas dans la session.
  const [mode, setMode] = useState<ModeTirage>(lireMode);
  const [lancerEnCours, setLancer] = useState<Lancer | null>(null);
  const [lancerBandeau, setLancerBandeau] = useState<LancerBandeau | null>(null);
  const [enRotation, setEnRotation] = useState(false);
  const [eclats, setEclats] = useState<{
    numero: number;
    liste: Eclat[];
  } | null>(null);
  /** Le sujet tiré, envoyé à la machine à états seulement à l'arrêt de la roue. */
  const tireEnAttente = useRef<Sujet | null>(null);

  // Peut-on tirer quelque chose de différent du sujet affiché ?
  const autrePossible = tirerSujet(catalogue, filtres, session.sujetId) !== null;

  function changerMode(nouveau: ModeTirage) {
    setMode(nouveau);
    try {
      localStorage.setItem(CLE_MODE, nouveau);
    } catch {
      // Stockage indisponible (navigation privée) : le choix vaut pour cette visite.
    }
  }

  function filtrer(nouveaux: Filtres) {
    envoyer({ type: "FILTRER", filtres: nouveaux });
  }

  /** `vitesse` : celle du geste si on a lancé la roue à la main, sinon null (bouton). */
  function lancer(vitesse: number | null = null) {
    if (enRotation) return;
    // Le hasard est ici, dans l'écran ; la machine à états reçoit le résultat.
    const tire = tirerSujet(catalogue, filtres, session.sujetId);
    if (!tire) return;
    tireEnAttente.current = tire;
    setEclats(null);
    setEnRotation(true);
    if (mode === "bandeau") {
      setLancerBandeau((precedent) => ({
        numero: (precedent?.numero ?? 0) + 1,
        sujetId: tire.id,
        decalage: (Math.random() - 0.5) * 0.8,
      }));
      return;
    }
    setLancer((precedent) => ({
      numero: (precedent?.numero ?? 0) + 1,
      indice: parts.findIndex((s) => s.id === tire.id),
      nombre: parts.length,
      tours: vitesse === null ? TOURS_PAR_LANCER : toursPourVitesse(vitesse),
      // Pas toujours pile au milieu de la part : la roue paraît plus naturelle.
      decalage: (Math.random() - 0.5) * 0.7,
      vitesse,
    }));
  }

  function arrivee() {
    const tire = tireEnAttente.current;
    tireEnAttente.current = null;
    setEnRotation(false);
    if (!tire) return;
    envoyer({ type: "TIRER", sujetId: tire.id });
    if (!mouvementReduit()) {
      const { fond } = couleurDomaine(tire.domaine);
      const couleurs = [fond, fond, "#20201E", "#F8F6F0", "#E64B35", "#B8B5AC"];
      setEclats((e) => ({
        numero: (e?.numero ?? 0) + 1,
        liste: genererEclats(26, couleurs),
      }));
    }
  }

  const tous = filtres.domaines.length === 0;
  const puce =
    "puce flex items-center gap-2 border border-encre px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-transform hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-40";

  const roue = mode === "roue";
  const nomTirage = roue ? "la roue" : "le défilement";

  return (
    <Ecran plein>
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-3">
          <p className="surtitre">01 — Tirage</p>
          <h1 className="text-4xl font-bold leading-[0.95] tracking-tight sm:text-6xl">
            {roue ? (
              <>
                Faites tourner la <Souligne>roue</Souligne>.
              </>
            ) : (
              <>
                Faites défiler les <Souligne>dossiers</Souligne>.
              </>
            )}
          </h1>
          <p className="max-w-xl font-serif text-xl italic leading-snug text-encre/80">
            Choisissez les domaines qui vous tentent : seuls leurs sujets seront tirés. Relancez
            autant que vous voulez avant de commencer la recherche.
          </p>
        </div>
        <div className="flex border-2 border-encre" role="group" aria-label="Façon de tirer">
          {(["roue", "bandeau"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              disabled={enRotation}
              onClick={() => changerMode(m)}
              className={`px-4 py-2 font-mono text-xs uppercase tracking-wider transition-colors disabled:opacity-50 ${
                mode === m ? "bg-encre text-papier" : "bg-papier-clair hover:bg-papier"
              }`}
            >
              {m === "roue" ? "Roue" : "Défilement"}
            </button>
          ))}
        </div>
      </header>

      <div
        className={`grid items-start gap-10 ${
          roue ? "lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]" : ""
        }`}
      >
        <div className="relative">
          {!roue ? (
            <Bandeau
              sujets={parts}
              numeros={numeros}
              sujetId={session.sujetId}
              enRotation={enRotation}
              lancer={lancerBandeau}
              arrivee={arrivee}
            />
          ) : (
            <Roue
              sujets={parts}
              numeros={numeros}
              sujetId={session.sujetId}
              enRotation={enRotation}
              lancer={lancerEnCours}
              peutLancer={autrePossible}
              demanderLancer={lancer}
              arrivee={arrivee}
            />
          )}
          {eclats && <Eclats key={eclats.numero} eclats={eclats.liste} />}
        </div>

        {/* En mode défilement, le bandeau prend toute la largeur : filtres et résultat se partagent la ligne dessous. */}
        <div className={roue ? "flex flex-col gap-6" : "grid items-start gap-8 lg:grid-cols-2"}>
          <fieldset className="flex flex-col gap-3" disabled={enRotation}>
            <legend className="meta mb-3">Domaines tirés au sort</legend>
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
              {parts.length} sujet{parts.length > 1 ? "s" : ""} en jeu
            </p>
          </fieldset>

          <p className="sr-only" aria-live="polite">
            {enRotation ? "Tirage en cours…" : sujet ? `Sujet tiré : ${sujet.titre}` : ""}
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
                  Choisir ce sujet <Fleche />
                </button>
                <button
                  type="button"
                  className={boutonSecondaire}
                  onClick={() => lancer()}
                  disabled={!autrePossible}
                >
                  Relancer {nomTirage}
                </button>
              </div>
              {!autrePossible && <p className="meta">C&apos;est le seul sujet en jeu.</p>}
            </section>
          ) : (
            <button
              type="button"
              className={`${boutonPrincipal} self-start px-8 py-4 text-lg`}
              onClick={() => lancer()}
              disabled={enRotation || parts.length === 0}
            >
              {enRotation ? "Tirage en cours…" : `Lancer ${nomTirage}`}
            </button>
          )}
        </div>
      </div>
    </Ecran>
  );
}
