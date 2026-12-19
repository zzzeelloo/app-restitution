// Les grilles de revue, notées de 1 à 5. Une grille par étape :
//   1. audio seul  : ce qu'on entend (on ne regarde pas) ;
//   2. vidéo seule : ce qu'on voit (le son est coupé) ;
//   3. les deux    : l'effet d'ensemble.
// Séparer le son et l'image oblige à juger une chose à la fois.

export const ETAPES_REVUE = ["audio", "video", "ensemble"] as const;
export type EtapeRevue = (typeof ETAPES_REVUE)[number];

export type Critere = {
  id: string;
  nom: string;
  question: string;
  /** Ce que veulent dire 1 et 5. */
  bas: string;
  haut: string;
};

export type Grille = {
  titre: string;
  consigne: string;
  criteres: readonly Critere[];
};

export const GRILLES: Record<EtapeRevue, Grille> = {
  audio: {
    titre: "Audio seul",
    consigne: "Écoutez sans regarder. Jugez uniquement la voix.",
    criteres: [
      {
        id: "debit",
        nom: "Débit",
        question: "Ni trop vite ni trop lent, avec des pauses qui laissent respirer ?",
        bas: "Précipité ou traînant",
        haut: "Posé, pauses bien placées",
      },
      {
        id: "parasites",
        nom: "Mots parasites",
        question: "Combien de « euh », « du coup », « en fait » ?",
        bas: "Dans presque chaque phrase",
        haut: "Presque aucun",
      },
      {
        id: "intonation",
        nom: "Intonation",
        question: "La voix est-elle vivante, met-elle en valeur les idées importantes ?",
        bas: "Monotone",
        haut: "Expressive et variée",
      },
      {
        id: "clarte",
        nom: "Clarté",
        question: "Un inconnu comprendrait-il le mécanisme rien qu'en écoutant ?",
        bas: "On se perd",
        haut: "Limpide du début à la fin",
      },
    ],
  },
  video: {
    titre: "Vidéo seule",
    consigne: "Regardez sans le son. Jugez uniquement ce que montre le corps.",
    criteres: [
      {
        id: "regard",
        nom: "Regard",
        question: "Regardez-vous la caméra, comme si c'était votre public ?",
        bas: "Fuyant, vers le bas ou ailleurs",
        haut: "Franc, vers la caméra",
      },
      {
        id: "posture",
        nom: "Posture",
        question: "Êtes-vous stable, droit, détendu ?",
        bas: "Avachi, balancements, tension",
        haut: "Ancré et ouvert",
      },
      {
        id: "gestes",
        nom: "Gestes",
        question: "Vos mains aident-elles à expliquer, sans tics ?",
        bas: "Absents ou parasites",
        haut: "Naturels et utiles",
      },
    ],
  },
  ensemble: {
    titre: "Son et image",
    consigne: "Regardez et écoutez normalement. Jugez l'effet d'ensemble.",
    criteres: [
      {
        id: "coherence",
        nom: "Cohérence",
        question: "Le corps et la voix disent-ils la même chose ? Le fil logique tient-il ?",
        bas: "Décousu, contradictoire",
        haut: "Tout va dans le même sens",
      },
      {
        id: "impact",
        nom: "Impact",
        question: "Auriez-vous envie d'écouter cette personne jusqu'au bout ?",
        bas: "On décroche",
        haut: "Captivant",
      },
    ],
  },
};

export type NoteRevue = 1 | 2 | 3 | 4 | 5;
export const NOTES_REVUE: readonly NoteRevue[] = [1, 2, 3, 4, 5];

/** Tous les critères, dans l'ordre des étapes, avec l'étape à laquelle ils appartiennent. */
export const TOUS_LES_CRITERES = ETAPES_REVUE.flatMap((etape) =>
  GRILLES[etape].criteres.map((critere) => ({ ...critere, etape })),
);
