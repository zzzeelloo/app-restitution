import type { Metadata } from "next";
import { Suspense } from "react";
import SessionApp from "@/components/session/SessionApp";
import { chargerCatalogue } from "@/lib/catalogue";

export const metadata: Metadata = {
  title: "Session · Restitution",
};

// La session vit dans le navigateur (localStorage) : elle ne peut pas être
// pré-rendue au build. SessionApp suspend côté serveur, et le HTML statique
// contient seulement ce fallback.
//
// Le catalogue, lui, est lu ici, au build (composant serveur) : les fichiers de
// sujets/ sont validés, et un sujet invalide fait échouer le build. La liste est
// ensuite intégrée à la page et transmise à l'application.
export default function PageSession() {
  const catalogue = chargerCatalogue();
  return (
    <Suspense fallback={<p className="p-6 text-neutral-500">Chargement de la session…</p>}>
      <SessionApp catalogue={catalogue} />
    </Suspense>
  );
}
