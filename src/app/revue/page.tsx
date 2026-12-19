import type { Metadata } from "next";
import RevueApp from "@/components/passages/RevueApp";

export const metadata: Metadata = {
  title: "Revue · Culturizz",
};

// Le passage à revoir est désigné par l'adresse : /revue#passage-…
// (un fragment plutôt qu'un paramètre : le site est un export statique, sans serveur).
export default function PageRevue() {
  return <RevueApp />;
}
