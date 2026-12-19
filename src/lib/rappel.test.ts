import { describe, expect, it } from "vitest";
import { JOUR_MS } from "./chrono";
import type { Passage } from "./passage";
import { creerIcs, dateIcs } from "./rappel";

const PASSAGE = {
  id: "passage-1",
  date: Date.UTC(2026, 11, 18, 16, 30),
  titre: "Comment un frigo produit du froid, vraiment ; test",
} as Passage;

describe("dateIcs", () => {
  it("écrit une date UTC au format iCalendar", () => {
    expect(dateIcs(Date.UTC(2026, 11, 19, 16, 30, 5))).toBe("20261219T163005Z");
  });
});

describe("creerIcs", () => {
  const ics = creerIcs(PASSAGE, "https://exemple.fr/revue#passage-1", Date.UTC(2026, 11, 18, 16, 31));

  it("place l'événement à l'heure du déverrouillage", () => {
    expect(ics).toContain(`DTSTART:${dateIcs(PASSAGE.date + JOUR_MS)}`);
  });

  it("échappe virgules et points-virgules", () => {
    expect(ics).toContain("du froid\\, vraiment \\; test");
  });

  it("utilise des fins de ligne CRLF et une alarme", () => {
    expect(ics.split("\r\n").length).toBeGreaterThan(10);
    expect(ics).toContain("BEGIN:VALARM");
  });
});
