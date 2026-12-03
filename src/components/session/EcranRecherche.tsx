import type { Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import type { Envoyer, EnvoyerAvecHeure } from "./SessionApp";
import { boutonPrincipal, carte, Chrono, ConseilPapier, EnTeteSujet } from "./ui";

type Props = {
  sujet: Sujet;
  session: Session;
  restantMs: number;
  envoyer: Envoyer;
  envoyerAvecHeure: EnvoyerAvecHeure;
};

export default function EcranRecherche({
  sujet,
  session,
  restantMs,
  envoyer,
  envoyerAvecHeure,
}: Props) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6">
      <header className="sticky top-0 z-10 -mx-4 flex items-start justify-between gap-4 border-b border-neutral-200 bg-background/95 px-4 py-3 backdrop-blur dark:border-neutral-800">
        <EnTeteSujet titre={sujet.titre} consigne={sujet.consigne} />
        <Chrono restantMs={restantMs} libelle="Recherche" />
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-3">
          <h2 className="font-medium">Références</h2>
          <ul className="flex flex-col gap-3">
            {sujet.references.map((reference) => (
              <li key={reference.url} className={carte}>
                <a
                  href={reference.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-indigo-700 underline-offset-2 hover:underline dark:text-indigo-400"
                >
                  {reference.titre}
                </a>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  À lire : {reference.a_lire}
                </p>
                <p className="text-xs text-neutral-500">Licence : {reference.licence}</p>
              </li>
            ))}
          </ul>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Vous pouvez aussi chercher ailleurs, sur l&apos;honneur : sans IA.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <label htmlFor="notes" className="font-medium">
            Bloc-notes
          </label>
          <textarea
            id="notes"
            value={session.notes}
            onChange={(e) => envoyer({ type: "ECRIRE_NOTES", notes: e.target.value })}
            placeholder="Vos notes, vos idées, votre plan…"
            className="min-h-64 flex-1 resize-y rounded-xl border border-neutral-300 bg-transparent p-3 outline-none focus:border-indigo-600 dark:border-neutral-700"
          />
          <ConseilPapier />
        </section>
      </div>

      <button
        type="button"
        className={`${boutonPrincipal} self-start`}
        onClick={() => envoyerAvecHeure((maintenant) => ({ type: "PRET", maintenant }))}
      >
        Je suis prêt
      </button>
    </main>
  );
}
