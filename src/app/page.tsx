import Link from "next/link";

const ETAPES = [
  { titre: "Un sujet", texte: "Une question, une notion, un personnage, un événement…" },
  { titre: "30 minutes de recherche", texte: "Avec les sources proposées ou ailleurs, mais sans IA." },
  { titre: "2 ou 5 minutes à l'oral", texte: "Vous restituez ce que vous avez compris, à voix haute." },
  { titre: "Le corrigé", texte: "Vous comparez et vous vous notez sur une grille simple." },
];

export default function Accueil() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-10 px-4 py-12 sm:py-20">
      <header className="flex flex-col gap-4">
        <p className="text-sm font-medium uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
          Restitution
        </p>
        <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">
          Apprenez en cherchant vous-même, puis expliquez-le à voix haute.
        </h1>
        <p className="text-neutral-600 dark:text-neutral-400">
          Pas d&apos;IA, pas de réponse toute faite : c&apos;est en cherchant et en restituant
          qu&apos;on retient.
        </p>
      </header>

      <ol className="grid gap-4 sm:grid-cols-2">
        {ETAPES.map((etape, i) => (
          <li
            key={etape.titre}
            className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800"
          >
            <p className="text-sm text-neutral-500">{i + 1}</p>
            <p className="font-medium">{etape.titre}</p>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">{etape.texte}</p>
          </li>
        ))}
      </ol>

      <Link
        href="/session"
        className="self-start rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white hover:bg-indigo-500"
      >
        Commencer une session
      </Link>
    </main>
  );
}
