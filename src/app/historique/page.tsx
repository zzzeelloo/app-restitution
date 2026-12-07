import type { Metadata } from "next";
import HistoriqueApp from "@/components/historique/HistoriqueApp";

export const metadata: Metadata = {
  title: "Historique · Restitution",
};

// L'historique est dans IndexedDB, sur l'appareil : le HTML statique contient
// seulement « Chargement… », puis le navigateur lit et affiche les sessions.
export default function PageHistorique() {
  return <HistoriqueApp />;
}
