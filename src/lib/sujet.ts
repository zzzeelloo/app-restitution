import infini from "../../sujets/mathematiques/infini.json";

export type Format = "question" | "notion" | "comment-ca-marche" | "personnage" | "evenement";

export type Reference = {
  titre: string;
  url: string;
  licence: string;
  a_lire: string;
};

export type Sujet = {
  id: string;
  famille: string;
  domaine: string;
  format: Format;
  titre: string;
  consigne: string;
  niveau: number;
  references: Reference[];
  corrige: {
    points_cles: string[];
    notions: string[];
    pieges: string[];
    pour_aller_plus_loin: string[];
  };
};

// Étape 3 : un seul sujet, en dur. Le JSON n'est pas encore validé au build
// (le schéma Zod arrive à l'étape 5), d'où le `as`.
export const SUJET_DEMO = infini as Sujet;

const SUJETS: Sujet[] = [SUJET_DEMO];

export function trouverSujet(id: string): Sujet | undefined {
  return SUJETS.find((sujet) => sujet.id === id);
}
