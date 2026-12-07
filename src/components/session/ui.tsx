// Petits éléments d'interface partagés par les écrans de la session.
// Les styles de base (.btn, .carte, .surtitre…) sont définis dans globals.css.

import type { CSSProperties, ReactNode } from "react";
import { formaterDuree } from "@/lib/chrono";
import { couleurDomaine } from "@/lib/couleurs";
import { LIBELLES_FORMAT, libelleDomaine } from "@/lib/libelles";
import type { Sujet } from "@/lib/sujet";

export const boutonPrincipal = "btn btn-principal";
export const boutonSecondaire = "btn btn-secondaire";
export const carte = "carte";

/** Conteneur d'un écran : il apparaît en glissant légèrement (sauf mouvement réduit). */
export function Ecran({
  children,
  large = false,
  plein = false,
}: {
  children: ReactNode;
  large?: boolean;
  /** Encore plus large : pour le tirage, où la roue a besoin de place. */
  plein?: boolean;
}) {
  return (
    <main
      className={`mx-auto flex w-full animate-entree flex-col gap-8 px-4 py-8 sm:py-10 ${
        plein ? "max-w-7xl" : large ? "max-w-5xl" : "max-w-2xl"
      }`}
    >
      {children}
    </main>
  );
}

/** Titre de section numéroté, façon sommaire de revue : « 01 — Références ». */
export function TitreSection({ numero, children }: { numero?: string; children: ReactNode }) {
  return (
    <h2 className="flex items-baseline gap-3 border-b border-encre pb-1 text-lg font-bold">
      {numero && <span className="font-mono text-sm font-medium text-signal-fonce">{numero}</span>}
      {children}
    </h2>
  );
}

/** Les notes de recherche, visibles mais plus modifiables (préparation, restitution). */
export function NotesEnLecture({ notes }: { notes: string }) {
  return (
    <section className="flex flex-col gap-3">
      <TitreSection>Vos notes</TitreSection>
      {notes.trim() ? (
        <p className="carte whitespace-pre-wrap font-mono text-sm leading-relaxed">{notes}</p>
      ) : (
        <p className="meta">Pas de notes dans l&apos;app.</p>
      )}
    </section>
  );
}

const SEUIL_ALERTE_MS = 60_000;
const SEUIL_URGENCE_MS = 10_000;

export function Chrono({ restantMs, libelle }: { restantMs: number; libelle: string }) {
  const alerte = restantMs <= SEUIL_ALERTE_MS;
  const urgence = restantMs <= SEUIL_URGENCE_MS;
  return (
    <div
      className={`flex shrink-0 flex-col items-end border-2 px-3 py-1 transition-colors ${
        alerte ? "border-signal bg-signal text-encre" : "border-encre"
      } ${urgence ? "animate-tremble" : ""}`}
      role="timer"
      aria-label={libelle}
    >
      <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em]">{libelle}</span>
      <span
        className={`font-mono text-3xl font-semibold tabular-nums sm:text-4xl ${
          alerte ? "animate-pulse" : ""
        }`}
      >
        {formaterDuree(restantMs)}
      </span>
    </div>
  );
}

export function EnTeteSujet({ titre, consigne }: { titre: string; consigne?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <h1 className="text-2xl font-bold leading-[1.05] tracking-tight sm:text-4xl">{titre}</h1>
      {consigne && (
        <p className="font-serif text-xl italic leading-snug text-encre/80">{consigne}</p>
      )}
    </div>
  );
}

/** Étiquette d'un domaine, à sa couleur (le nom reste écrit : la couleur ne suffit pas). */
export function EtiquetteDomaine({ domaine }: { domaine: string }) {
  const { fond, texte } = couleurDomaine(domaine);
  const style: CSSProperties = { backgroundColor: fond, color: texte };
  return (
    <span className="px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-wider" style={style}>
      {libelleDomaine(domaine)}
    </span>
  );
}

/** Domaine et format du sujet, en petites étiquettes. */
export function BadgesSujet({ sujet }: { sujet: Sujet }) {
  return (
    <p className="flex flex-wrap items-center gap-2">
      <EtiquetteDomaine domaine={sujet.domaine} />
      <span className="border border-encre px-2 py-0.5 font-mono text-xs uppercase tracking-wider">
        {LIBELLES_FORMAT[sujet.format]}
      </span>
    </p>
  );
}

/** Remarque en marge, façon annotation au crayon rouge. */
export function Annotation({ children }: { children: ReactNode }) {
  return (
    <p className="border-l-2 border-signal pl-3 font-serif text-lg italic leading-snug">
      {children}
    </p>
  );
}

export function ConseilPapier() {
  return (
    <Annotation>
      Conseil : prenez vos notes sur papier, on retient mieux ce qu&apos;on écrit à la main.
    </Annotation>
  );
}

/** Message d'avertissement (micro indisponible, erreur…). */
export function Alerte({ children }: { children: ReactNode }) {
  return (
    <p className="border-2 border-signal bg-papier-clair px-3 py-2 text-sm" role="status">
      <span className="mr-2 font-mono text-xs font-semibold uppercase tracking-wider text-signal-fonce">
        Attention
      </span>
      {children}
    </p>
  );
}
