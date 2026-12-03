"use client";

import { LIBELLES_FORMAT, libelleDomaine } from "@/lib/libelles";
import type { Session } from "@/lib/session";
import { FORMATS } from "@/lib/formats";
import type { Format, Sujet } from "@/lib/sujet";
import { domainesDisponibles, filtrerSujets, tirerSujet, type Filtres } from "@/lib/tirage";
import type { Envoyer } from "./SessionApp";
import { BadgesSujet, boutonPrincipal, boutonSecondaire, carte } from "./ui";

type Props = {
  catalogue: readonly Sujet[];
  session: Session;
  /** Le sujet déjà tiré, s'il y en a un. */
  sujet: Sujet | undefined;
  envoyer: Envoyer;
};

const champ =
  "rounded-lg border border-neutral-300 bg-background px-3 py-2 dark:border-neutral-700";

export default function EcranTirage({ catalogue, session, sujet, envoyer }: Props) {
  const { filtres } = session;
  const nombre = filtrerSujets(catalogue, filtres).length;
  // Peut-on tirer quelque chose de différent du sujet affiché ?
  const autrePossible = tirerSujet(catalogue, filtres, session.sujetId) !== null;

  function filtrer(modif: Partial<Filtres>) {
    envoyer({ type: "FILTRER", filtres: { ...filtres, ...modif } });
  }

  function tirer() {
    // Le hasard est ici, dans l'écran ; la machine à états reçoit le résultat.
    const tire = tirerSujet(catalogue, filtres, session.sujetId);
    if (tire) envoyer({ type: "TIRER", sujetId: tire.id });
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
          Tirage
        </p>
        <h1 className="text-2xl font-semibold leading-tight">Tirez votre sujet</h1>
        <p className="text-neutral-600 dark:text-neutral-400">
          Au hasard, ou dans un domaine ou un format qui vous tente. Vous pouvez retirer autant que
          vous voulez avant de lancer la recherche.
        </p>
      </header>

      <fieldset className={`${carte} grid gap-4 sm:grid-cols-2`}>
        <legend className="px-1 font-medium">Filtres (facultatifs)</legend>
        <label className="flex flex-col gap-1 text-sm">
          Domaine
          <select
            className={champ}
            value={filtres.domaine ?? ""}
            onChange={(e) => filtrer({ domaine: e.target.value || null })}
          >
            <option value="">Tous les domaines</option>
            {domainesDisponibles(catalogue).map((domaine) => (
              <option key={domaine} value={domaine}>
                {libelleDomaine(domaine)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Format
          <select
            className={champ}
            value={filtres.format ?? ""}
            onChange={(e) => filtrer({ format: (e.target.value || null) as Format | null })}
          >
            <option value="">Tous les formats</option>
            {FORMATS.map((format) => (
              <option key={format} value={format}>
                {LIBELLES_FORMAT[format]}
              </option>
            ))}
          </select>
        </label>
        <p className="text-sm text-neutral-600 sm:col-span-2 dark:text-neutral-400" aria-live="polite">
          {nombre === 0
            ? "Aucun sujet ne correspond à ces filtres."
            : `${nombre} sujet${nombre > 1 ? "s" : ""} possible${nombre > 1 ? "s" : ""}.`}
        </p>
      </fieldset>

      {sujet && (
        <section className={`${carte} flex flex-col gap-3`} aria-live="polite">
          <BadgesSujet sujet={sujet} />
          <h2 className="text-xl font-semibold leading-tight">{sujet.titre}</h2>
          <p className="text-neutral-600 dark:text-neutral-400">{sujet.consigne}</p>
        </section>
      )}

      <div className="flex flex-wrap gap-3">
        {sujet && (
          <button
            type="button"
            className={boutonPrincipal}
            onClick={() => envoyer({ type: "CHOISIR_SUJET" })}
          >
            Choisir ce sujet
          </button>
        )}
        <button
          type="button"
          className={sujet ? boutonSecondaire : boutonPrincipal}
          onClick={tirer}
          disabled={!autrePossible}
        >
          {sujet ? "Tirer un autre sujet" : "Tirer un sujet"}
        </button>
      </div>
      {sujet && !autrePossible && (
        <p className="-mt-4 text-sm text-neutral-500">
          C&apos;est le seul sujet avec ces filtres.
        </p>
      )}
    </main>
  );
}
