import type { Metadata } from "next";
import HistoriqueApp from "@/components/passages/HistoriqueApp";

export const metadata: Metadata = {
  title: "Mes passages · Culturizz",
};

// Les passages sont dans IndexedDB, sur l'appareil : le HTML statique contient
// seulement « Chargement… », puis le navigateur lit et affiche la liste.
export default function PageHistorique() {
  return <HistoriqueApp />;
}
