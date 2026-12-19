"use client";

import { useEffect } from "react";
import { deverrouillage, statut } from "@/lib/passage";
import { listerPassages } from "@/lib/stockage-passages";

/** On ne programme que ce qui tombe pendant les prochaines 24 h (setTimeout ne va pas plus loin). */
const HORIZON_MS = 24 * 60 * 60 * 1000;

/**
 * Notification au déverrouillage, si l'utilisateur l'a autorisée. Sans serveur,
 * elle ne peut sonner que si un onglet du site est ouvert : le rappel d'agenda
 * (.ics) est la solution fiable, ceci est un bonus. Monté une fois, dans la mise en page.
 */
export default function Notifications() {
  useEffect(() => {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const minuteries: ReturnType<typeof setTimeout>[] = [];
    listerPassages()
      .then((passages) => {
        const maintenant = Date.now();
        for (const passage of passages) {
          if (statut(passage, maintenant) !== "verrouille") continue;
          const delai = deverrouillage(passage) - maintenant;
          if (delai > HORIZON_MS) continue;
          minuteries.push(
            setTimeout(() => {
              try {
                new Notification("Culturizz : c'est l'heure de vous revoir", {
                  body: `« ${passage.titre} » est déverrouillé.`,
                  tag: passage.id,
                });
              } catch {
                // Certains navigateurs mobiles refusent les notifications hors service worker.
              }
            }, delai),
          );
        }
      })
      .catch(() => {});
    return () => minuteries.forEach(clearTimeout);
  }, []);
  return null;
}
