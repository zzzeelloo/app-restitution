import { describe, expect, it } from "vitest";
import { calculerSerie, cleJour } from "./serie";

/** Midi, heure locale, le jour donné de décembre 2026. */
const dec = (jour: number, heure = 12) => new Date(2026, 11, jour, heure).getTime();

describe("cleJour", () => {
  it("utilise la date locale", () => {
    expect(cleJour(dec(18, 23))).toBe("2026-12-18");
    expect(cleJour(dec(1, 0))).toBe("2026-12-01");
  });
});

describe("calculerSerie", () => {
  it("compte les jours consécutifs jusqu'à aujourd'hui", () => {
    const s = calculerSerie([dec(16), dec(17), dec(18, 8), dec(18, 20)], dec(18, 21));
    expect(s).toEqual({ jours: 3, aujourdhui: true, record: 3 });
  });

  it("tient encore si on a pratiqué hier mais pas encore aujourd'hui", () => {
    const s = calculerSerie([dec(16), dec(17)], dec(18));
    expect(s.jours).toBe(2);
    expect(s.aujourdhui).toBe(false);
  });

  it("retombe à zéro après un jour sans pratique", () => {
    expect(calculerSerie([dec(15), dec(16)], dec(18)).jours).toBe(0);
  });

  it("garde le record", () => {
    const s = calculerSerie([dec(1), dec(2), dec(3), dec(4), dec(10), dec(11)], dec(11));
    expect(s.jours).toBe(2);
    expect(s.record).toBe(4);
  });

  it("passe le changement de mois", () => {
    const fin = new Date(2026, 10, 30, 12).getTime();
    expect(calculerSerie([fin, dec(1)], dec(1)).jours).toBe(2);
  });

  it("sans activité, tout est à zéro", () => {
    expect(calculerSerie([], dec(1))).toEqual({ jours: 0, aujourdhui: false, record: 0 });
  });
});
