import type { Metadata } from "next";
import { Cormorant_Garamond, IBM_Plex_Mono, Space_Grotesk } from "next/font/google";
import Link from "next/link";
import EffetsEncre from "@/components/EffetsEncre";
import { Fond } from "@/components/Illustration";
import Logo from "@/components/Logo";
import { VISUELS } from "@/lib/visuels";
import "./globals.css";

// Les trois polices de la charte. next/font les télécharge au build et les sert
// depuis le site (pas de requête vers Google chez l'utilisateur).
const grotesk = Space_Grotesk({
  variable: "--police-grotesk",
  subsets: ["latin"],
});

const garamond = Cormorant_Garamond({
  variable: "--police-garamond",
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
});

const mono = IBM_Plex_Mono({
  variable: "--police-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Culturizz : cherche, comprends, raconte",
  description:
    "Tirez un sujet, cherchez 30 minutes sans IA, racontez-le à l'oral, puis comparez-vous au corrigé.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${grotesk.variable} ${garamond.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <EffetsEncre />
        <header className="border-b-2 border-encre">
          <nav className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3">
            <Link
              href="/"
              aria-label="Culturizz, accueil"
              className="transition-transform hover:-rotate-2"
            >
              <Logo />
            </Link>
            <ul className="flex items-center gap-4 font-mono text-xs uppercase tracking-widest sm:gap-6">
              <li>
                <Link href="/session" className="hover:text-signal-fonce">
                  Session
                </Link>
              </li>
              <li>
                <Link href="/historique" className="hover:text-signal-fonce">
                  Historique
                </Link>
              </li>
            </ul>
          </nav>
        </header>

        <div className="contenu flex flex-1 flex-col">{children}</div>

        {/* Pied de page : une bande de collage déchirée, sur toutes les pages. */}
        <footer className="relative isolate mt-12 overflow-x-clip py-10">
          <Fond visuel={VISUELS.fondVertRouge} voile="papier" className="dechire-haut" />
          <p className="mx-auto w-full max-w-5xl px-4">
            <span className="meta inline-block -rotate-1 border border-encre bg-papier-clair px-3 py-1.5">
              Culturizz — cherche sans IA, raconte de mémoire.
            </span>
          </p>
        </footer>
      </body>
    </html>
  );
}
