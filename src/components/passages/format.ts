// Dates lisibles, en français et à l'heure de l'appareil.

const JOUR_HEURE = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

const DATE_COURTE = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });

/** « jeudi 19 décembre à 17:28 » */
export function formaterJourHeure(ms: number): string {
  // Selon les navigateurs, l'heure vient après « à » ou après une virgule.
  return JOUR_HEURE.format(ms).replace(/,? (\d{2}:\d{2})$/, " à $1").replace(" à à ", " à ");
}

/** « 19 déc. » */
export function formaterDateCourte(ms: number): string {
  return DATE_COURTE.format(ms);
}
