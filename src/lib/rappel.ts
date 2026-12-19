// Rappel de fin de verrou, sans serveur : un fichier agenda (.ics) que l'on
// ajoute à son calendrier (téléphone ou ordinateur). Le calendrier, lui, sait
// sonner même quand le site est fermé — ce qu'un site statique ne peut pas faire.

import { deverrouillage, type Passage } from "./passage";

/** Date au format iCalendar, en UTC : 20261219T162800Z. */
export function dateIcs(ms: number): string {
  return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Les virgules, points-virgules et retours à la ligne doivent être échappés. */
function echapperIcs(texte: string): string {
  return texte.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");
}

/**
 * Un événement de 15 minutes à l'heure du déverrouillage, avec une alarme.
 * `adresse` : la page où faire la revue.
 */
export function creerIcs(passage: Passage, adresse: string, maintenant: number): string {
  const debut = deverrouillage(passage);
  const lignes = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Culturizz//Revue//FR",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${passage.id}@culturizz`,
    `DTSTAMP:${dateIcs(maintenant)}`,
    `DTSTART:${dateIcs(debut)}`,
    `DTEND:${dateIcs(debut + 15 * 60_000)}`,
    `SUMMARY:${echapperIcs(`Culturizz : revoir « ${passage.titre} »`)}`,
    `DESCRIPTION:${echapperIcs(`Le verrou de 24 h est levé. Revoyez votre passage : ${adresse}`)}`,
    `URL:${adresse}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Votre passage est prêt à être revu",
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  // La norme veut des fins de ligne CRLF.
  return lignes.join("\r\n") + "\r\n";
}
