import type { Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import type { Envoyer } from "./SessionApp";
import { boutonPrincipal, carte, Chrono, EnTeteSujet } from "./ui";

type Props = {
  sujet: Sujet;
  session: Session;
  restantMs: number;
  envoyer: Envoyer;
};

export default function EcranRestitution({ sujet, session, restantMs, envoyer }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6">
      <header className="flex items-start justify-between gap-4">
        <EnTeteSujet titre={sujet.titre} consigne={sujet.consigne} />
        <Chrono restantMs={restantMs} libelle="Restitution" />
      </header>

      <p className="rounded-xl bg-indigo-50 p-4 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-100">
        À vous : expliquez le sujet à voix haute, comme à quelqu&apos;un qui ne le connaît pas.
      </p>

      <section className="flex flex-col gap-2">
        <h2 className="font-medium">Vos notes</h2>
        {session.notes.trim() ? (
          <p className={`${carte} whitespace-pre-wrap`}>{session.notes}</p>
        ) : (
          <p className="text-sm text-neutral-500">Pas de notes dans l&apos;app.</p>
        )}
      </section>

      <button
        type="button"
        className={`${boutonPrincipal} self-start`}
        onClick={() => envoyer({ type: "TERMINER" })}
      >
        J&apos;ai terminé
      </button>
    </main>
  );
}
