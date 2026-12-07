import Link from "next/link";
import Fleche from "@/components/Fleche";
import Logo from "@/components/Logo";
import { EtiquetteDomaine } from "@/components/session/ui";
import Souligne from "@/components/Souligne";
import { chargerCatalogue } from "@/lib/catalogue";
import { domainesDisponibles } from "@/lib/tirage";

const ETAPES = [
  {
    titre: "La roue choisit",
    texte: "Une question, une notion, un personnage, un événement, dans les domaines qui vous tentent.",
  },
  { titre: "30 minutes pour chercher", texte: "Avec les sources proposées ou ailleurs, mais sans IA." },
  { titre: "2 ou 5 minutes pour raconter", texte: "À voix haute, ce que vous avez compris." },
  { titre: "Le corrigé", texte: "Vous comparez et vous vous notez sur une grille simple." },
];

export default function Accueil() {
  // Lu au build : la page d'accueil reste un fichier HTML statique.
  const catalogue = chargerCatalogue();
  const domaines = domainesDisponibles(catalogue);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 animate-entree flex-col gap-16 px-4 py-12 sm:py-20">
      {/* isolate : le logo de fond (z-index négatif) reste derrière le texte, mais devant le papier. */}
      <header className="relative isolate flex flex-col gap-6">
        <Logo fond />
        <p className="surtitre">Recherche sans IA · {catalogue.length} dossiers</p>
        <h1 className="text-5xl font-bold uppercase leading-[0.9] tracking-tight sm:text-8xl">
          {["Cherche.", "Comprends.", "Raconte."].map((mot, i) => (
            // Chaque ligne sort de sous sa ligne de base, l'une après l'autre.
            <span key={mot} className="block overflow-hidden pb-[0.08em]">
              <span
                className="block animate-monte"
                style={{ animationDelay: `${0.1 + i * 0.12}s` }}
              >
                {i === 1 ? <Souligne delai={0.75}>{mot}</Souligne> : mot}
              </span>
            </span>
          ))}
        </h1>
        <p className="max-w-xl font-serif text-2xl italic leading-snug">
          Pas d&apos;IA, pas de réponse toute faite : c&apos;est en cherchant vous-même puis en
          expliquant à voix haute qu&apos;on retient vraiment.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/session" className="btn btn-principal px-8 py-4 text-lg">
            Lancer la roue <Fleche />
          </Link>
          <Link href="/historique" className="btn btn-secondaire">
            Mon historique
          </Link>
        </div>
      </header>

      <section className="apparait flex flex-col gap-6">
        <h2 className="flex items-baseline justify-between gap-3 border-b-2 border-encre pb-2">
          <span className="text-2xl font-bold">Mode d&apos;emploi</span>
          <span className="meta">{ETAPES.length} étapes</span>
        </h2>
        <ol className="grid gap-px border border-encre bg-encre sm:grid-cols-2 lg:grid-cols-4">
          {ETAPES.map((etape, i) => (
            <li key={etape.titre} className="papier-survol flex flex-col gap-2 bg-papier-clair p-5">
              <p className="font-mono text-3xl font-semibold text-signal">
                {String(i + 1).padStart(2, "0")}
              </p>
              <p className="text-lg font-bold leading-tight">{etape.titre}</p>
              <p className="text-sm text-encre/75">{etape.texte}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="apparait flex flex-col gap-4">
        <h2 className="flex items-baseline justify-between gap-3 border-b-2 border-encre pb-2">
          <span className="text-2xl font-bold">Les domaines</span>
          <span className="meta">
            {catalogue.length} sujets · {domaines.length} domaines
          </span>
        </h2>
        <ul className="flex flex-wrap gap-2">
          {domaines.map((domaine) => (
            <li key={domaine} className="transition-transform hover:-translate-y-0.5 hover:-rotate-2">
              <EtiquetteDomaine domaine={domaine} />
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
