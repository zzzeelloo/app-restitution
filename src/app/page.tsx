import Link from "next/link";
import { chargerCatalogue } from "@/lib/catalogue";
import { libelleDomaine } from "@/lib/libelles";
import { domainesDisponibles } from "@/lib/tirage";

const ETAPES = [
  {
    titre: "Un sujet tiré au sort",
    texte: "Une question, une notion, un personnage, un événement… Filtrez si vous voulez.",
  },
  { titre: "30 minutes de recherche", texte: "Avec les sources proposées ou ailleurs, mais sans IA." },
  { titre: "2 ou 5 minutes à l'oral", texte: "Vous restituez ce que vous avez compris, à voix haute." },
  { titre: "Le corrigé", texte: "Vous comparez et vous vous notez sur une grille simple." },
];

export default function Accueil() {
  // Lu au build : la page d'accueil reste un fichier HTML statique.
  const catalogue = chargerCatalogue();
  const domaines = domainesDisponibles(catalogue);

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

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">
          {catalogue.length} sujets dans {domaines.length} domaines
        </h2>
        <ul className="flex flex-wrap gap-2">
          {domaines.map((domaine) => (
            <li
              key={domaine}
              className="rounded-full bg-neutral-100 px-3 py-1 text-sm dark:bg-neutral-800"
            >
              {libelleDomaine(domaine)}
            </li>
          ))}
        </ul>
      </section>

      <Link
        href="/session"
        className="self-start rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white hover:bg-indigo-500"
      >
        Commencer une session
      </Link>
      <Link
        href="/historique"
        className="-mt-6 self-start text-sm text-indigo-700 underline-offset-2 hover:underline dark:text-indigo-400"
      >
        Voir mon historique
      </Link>
    </main>
  );
}
