import type { Metadata } from "next";
import { Suspense } from "react";
import SessionApp from "@/components/session/SessionApp";

export const metadata: Metadata = {
  title: "Session · Restitution",
};

// La session vit dans le navigateur (localStorage) : elle ne peut pas être
// pré-rendue au build. SessionApp suspend côté serveur, et le HTML statique
// contient seulement ce fallback.
export default function PageSession() {
  return (
    <Suspense fallback={<p className="p-6 text-neutral-500">Chargement de la session…</p>}>
      <SessionApp />
    </Suspense>
  );
}
