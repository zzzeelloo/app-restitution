"use client";

import { useEffect } from "react";

/**
 * Tache d'encre au clic sur n'importe quel bouton `.btn` du site.
 *
 * Un seul écouteur pour toute la page, posé sur `document` (délégation
 * d'événements) : comme un seul poll() qui surveille tous les descripteurs,
 * plutôt qu'un écouteur par bouton. Il note où l'on a cliqué dans le bouton,
 * puis relance l'animation CSS `.tache`.
 */
export default function EffetsEncre() {
  useEffect(() => {
    function surClic(e: PointerEvent) {
      const cible = e.target instanceof Element ? e.target.closest<HTMLElement>(".btn") : null;
      if (!cible || cible.matches(":disabled")) return;
      const r = cible.getBoundingClientRect();
      cible.style.setProperty("--x", `${e.clientX - r.left}px`);
      cible.style.setProperty("--y", `${e.clientY - r.top}px`);
      cible.classList.remove("tache");
      void cible.offsetWidth; // force le navigateur à « oublier » l'animation précédente
      cible.classList.add("tache");
    }
    document.addEventListener("pointerdown", surClic);
    return () => document.removeEventListener("pointerdown", surClic);
  }, []);
  return null;
}
