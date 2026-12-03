// Petits éléments d'interface partagés par les écrans de la session.

import { formaterDuree } from "@/lib/chrono";

export const boutonPrincipal =
  "rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white hover:bg-indigo-500 disabled:opacity-50";

export const boutonSecondaire =
  "rounded-lg border border-neutral-300 px-5 py-3 font-medium hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700 dark:hover:bg-neutral-900";

export const carte = "rounded-xl border border-neutral-200 p-4 dark:border-neutral-800";

/** Les notes de recherche, visibles mais plus modifiables (préparation, restitution). */
export function NotesEnLecture({ notes }: { notes: string }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-medium">Vos notes</h2>
      {notes.trim() ? (
        <p className={`${carte} whitespace-pre-wrap`}>{notes}</p>
      ) : (
        <p className="text-sm text-neutral-500">Pas de notes dans l&apos;app.</p>
      )}
    </section>
  );
}

const SEUIL_ALERTE_MS = 60_000;

export function Chrono({ restantMs, libelle }: { restantMs: number; libelle: string }) {
  const alerte = restantMs <= SEUIL_ALERTE_MS;
  return (
    <div className="flex flex-col items-end" role="timer" aria-label={libelle}>
      <span className="text-xs uppercase tracking-wide text-neutral-500">{libelle}</span>
      <span
        className={`font-mono text-3xl font-semibold tabular-nums sm:text-4xl ${
          alerte ? "text-red-600 dark:text-red-400" : ""
        }`}
      >
        {formaterDuree(restantMs)}
      </span>
    </div>
  );
}

export function EnTeteSujet({ titre, consigne }: { titre: string; consigne?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h1 className="text-xl font-semibold leading-tight sm:text-2xl">{titre}</h1>
      {consigne && <p className="text-sm text-neutral-600 dark:text-neutral-400">{consigne}</p>}
    </div>
  );
}

export function ConseilPapier() {
  return (
    <p className="text-sm text-neutral-600 dark:text-neutral-400">
      Conseil : prenez vos notes sur papier, on retient mieux ce qu&apos;on écrit à la main.
    </p>
  );
}
