// Analyse d'une transcription : nombre de mots, débit et mots parasites.
// Fonctions pures : elles ne savent pas d'où vient le texte (reconnaissance
// vocale ou saisie au clavier).
//
// Attention : la reconnaissance vocale des navigateurs efface souvent les
// « euh ». Le compte de mots parasites est donc un minimum ; la vraie mesure se
// fait à l'oreille, pendant la revue audio.

/** Mots et expressions « béquilles ». Les expressions de plusieurs mots d'abord. */
export const PARASITES = [
  "tu vois",
  "vous voyez",
  "du coup",
  "en fait",
  "en gros",
  "on va dire",
  "je veux dire",
  "c'est-à-dire",
  "genre",
  "voilà",
  "euh",
  "heu",
  "hum",
  "bah",
  "ben",
  "bref",
  "style",
] as const;

export type Segment = { texte: string; parasite: boolean };

function echapper(texte: string): string {
  return texte.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Un parasite n'est reconnu qu'entier : « genre » oui, « engendrer » non.
// Les lettres accentuées comptent comme des lettres (\p{L}).
const MOTIF = new RegExp(
  `(?<![\\p{L}'’-])(${PARASITES.map((p) => echapper(p).replace("'", "['’]")).join("|")})(?![\\p{L}'’-])`,
  "giu",
);

/** Découpe le texte en morceaux normaux et en parasites, pour les surligner. */
export function segmenter(texte: string): Segment[] {
  const segments: Segment[] = [];
  let position = 0;
  for (const trouve of texte.matchAll(MOTIF)) {
    const debut = trouve.index;
    if (debut > position) segments.push({ texte: texte.slice(position, debut), parasite: false });
    segments.push({ texte: trouve[0], parasite: true });
    position = debut + trouve[0].length;
  }
  if (position < texte.length) segments.push({ texte: texte.slice(position), parasite: false });
  return segments;
}

export function compterMots(texte: string): number {
  return texte.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}

export type Statistiques = {
  mots: number;
  /** Mots par minute, arrondi ; null si la durée est inconnue ou nulle. */
  motsParMinute: number | null;
  parasites: number;
  /** Les parasites trouvés, du plus fréquent au moins fréquent. */
  detailParasites: { mot: string; nombre: number }[];
};

export function analyser(texte: string, dureeMs: number | null): Statistiques {
  const compte = new Map<string, number>();
  for (const segment of segmenter(texte)) {
    if (!segment.parasite) continue;
    const mot = segment.texte.toLowerCase().replace("’", "'");
    compte.set(mot, (compte.get(mot) ?? 0) + 1);
  }
  const detailParasites = [...compte]
    .map(([mot, nombre]) => ({ mot, nombre }))
    .sort((a, b) => b.nombre - a.nombre || a.mot.localeCompare(b.mot));
  const mots = compterMots(texte);
  return {
    mots,
    motsParMinute: dureeMs && dureeMs > 0 ? Math.round(mots / (dureeMs / 60_000)) : null,
    parasites: detailParasites.reduce((somme, p) => somme + p.nombre, 0),
    detailParasites,
  };
}

/**
 * Repère indicatif pour le débit en français : on comprend bien entre 120 et
 * 170 mots par minute environ.
 */
export function appreciationDebit(motsParMinute: number | null): string | null {
  if (motsParMinute === null) return null;
  if (motsParMinute < 100) return "plutôt lent";
  if (motsParMinute <= 170) return "dans la bonne zone";
  return "plutôt rapide";
}
