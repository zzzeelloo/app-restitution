import Link from "next/link";
import Fleche from "@/components/Fleche";
import { Collage, Fond } from "@/components/Illustration";
import Logo from "@/components/Logo";
import { EtiquetteDomaine } from "@/components/session/ui";
import Souligne from "@/components/Souligne";
import { chargerCatalogue } from "@/lib/catalogue";
import { domainesDisponibles } from "@/lib/tirage";
import { VISUELS, type Visuel } from "@/lib/visuels";

const ETAPES: { titre: string; texte: string; visuel: Visuel }[] = [
  {
    titre: "La roue choisit",
    texte:
      "Une question, une notion, un personnage, un événement, dans les domaines qui vous tentent.",
    visuel: VISUELS.rosace,
  },
  {
    titre: "30 minutes pour chercher",
    texte: "Avec les sources proposées ou ailleurs, mais sans IA.",
    visuel: VISUELS.salleLecture,
  },
  {
    titre: "2 ou 5 minutes pour raconter",
    texte: "À voix haute, ce que vous avez compris.",
    visuel: VISUELS.collageHeritage,
  },
  {
    titre: "Le corrigé",
    texte: "Vous comparez et vous vous notez sur une grille simple.",
    visuel: VISUELS.dossierArchives,
  },
];

/** Petites inclinaisons différentes : des photos collées à la main, pas alignées au cordeau. */
const INCLINAISONS = [-2, 1.5, -1, 2];

export default function Accueil() {
  // Lu au build : la page d'accueil reste un fichier HTML statique.
  const catalogue = chargerCatalogue();
  const domaines = domainesDisponibles(catalogue);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 animate-entree flex-col gap-20 px-4 pb-12 sm:pb-20">
      {/* isolate : les fonds (z-index négatif) restent derrière le texte, mais devant le papier. */}
      <header className="relative isolate flex flex-col gap-6 pb-16 pt-12 sm:pb-24 sm:pt-20">
        <Fond visuel={VISUELS.fondArchives} voile="gauche" priorite className="dechire-bas" />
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
          <Link href="/historique" className="btn btn-secondaire bg-papier-clair">
            Mon historique
          </Link>
        </div>
      </header>

      <section className="apparait flex flex-col gap-8">
        <h2 className="flex items-baseline justify-between gap-3 border-b-2 border-encre pb-2">
          <span className="text-2xl font-bold">Mode d&apos;emploi</span>
          <span className="meta">{ETAPES.length} étapes</span>
        </h2>
        <ol className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {ETAPES.map((etape, i) => (
            <li key={etape.titre} className="papier-survol flex flex-col gap-3 pt-3">
              <Collage
                visuel={etape.visuel}
                inclinaison={INCLINAISONS[i]}
                className="aspect-[4/3]"
              />
              <p className="mt-2 font-mono text-3xl font-semibold text-signal">
                {String(i + 1).padStart(2, "0")}
              </p>
              <p className="text-lg font-bold leading-tight">{etape.titre}</p>
              <p className="text-sm text-encre/75">{etape.texte}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="apparait grid items-center gap-10 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="devoile">
          <Collage visuel={VISUELS.colonne} inclinaison={-1} className="aspect-[16/9]" />
        </div>
        <div className="flex flex-col gap-4">
          <p className="surtitre">Le principe</p>
          <h2 className="text-3xl font-bold leading-tight sm:text-4xl">
            À l&apos;ancienne, <Souligne>exprès</Souligne>.
          </h2>
          <p className="font-serif text-xl italic leading-snug text-encre/85">
            Lire des sources, trier, comprendre, puis le dire avec ses mots : c&apos;est ce travail
            qui fait retenir. Une IA le ferait à votre place, et vous n&apos;en garderiez rien.
          </p>
          <p className="meta">
            Pendant 30 minutes, l&apos;IA reste au vestiaire. Sur l&apos;honneur.
          </p>
        </div>
      </section>

      <section className="apparait relative isolate flex flex-col gap-5 py-14">
        <Fond visuel={VISUELS.fondVert} voile="papier" className="dechire-haut dechire-bas" />
        <h2 className="flex items-baseline justify-between gap-3 border-b-2 border-encre pb-2">
          <span className="text-2xl font-bold">Les domaines</span>
          <span className="meta">
            {catalogue.length} sujets · {domaines.length} domaines
          </span>
        </h2>
        <ul className="flex flex-wrap gap-2">
          {domaines.map((domaine) => (
            <li
              key={domaine}
              className="transition-transform hover:-translate-y-0.5 hover:-rotate-2"
            >
              <EtiquetteDomaine domaine={domaine} />
            </li>
          ))}
        </ul>
      </section>

      <section className="apparait relative isolate flex flex-col items-start gap-5 py-16 text-papier">
        <Fond
          visuel={VISUELS.textureAbstraite}
          voile="aucun"
          className="dechire-haut dechire-bas"
        />
        <p className="inline-block -rotate-1 bg-encre px-3 py-1 font-mono text-xs uppercase tracking-widest">
          Premier dossier
        </p>
        <h2 className="max-w-xl bg-encre px-4 py-3 text-3xl font-bold leading-tight sm:text-5xl">
          Prêt à tirer votre sujet&nbsp;?
        </h2>
        <Link
          href="/session"
          className="btn btn-principal px-8 py-4 text-lg shadow-[5px_5px_0_var(--color-signal)]"
        >
          Lancer la roue <Fleche />
        </Link>
      </section>
    </main>
  );
}
