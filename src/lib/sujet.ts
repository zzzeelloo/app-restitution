// Format d'un sujet, décrit une seule fois avec Zod.
//
// Le schéma sert à deux choses :
//  - vérifier chaque fichier de `sujets/` au build (un sujet mal écrit fait échouer le build) ;
//  - en déduire le type TypeScript `Sujet` (`z.infer`), qui ne peut donc pas diverger du schéma.
//
// Les écrans n'importent que le *type* (`import type`), effacé à la compilation :
// Zod n'est pas envoyé au navigateur.
//
// Depuis l'étape 9, tous les sujets sont des « comment ça marche » d'objets du
// quotidien. La `fiche` reste cachée jusqu'à la fin de l'enregistrement.

import { z } from "zod";
import { NIVEAUX } from "./niveaux";

const texte = z.string().trim().min(1);
/** Identifiant en minuscules et tirets : c'est aussi le nom du fichier. */
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "minuscules, chiffres et tirets");

export const schemaSujet = z.strictObject({
  id: slug,
  domaine: slug,
  niveau: z.enum(NIVEAUX),
  /** La question, telle qu'on la pose : « Comment un frigo produit du froid ». */
  titre: texte,
  /** Ce qu'on attend de l'explication, en une phrase. */
  consigne: texte,
  fiche: z.strictObject({
    /** Ce qu'une bonne explication doit contenir, dans l'ordre logique. */
    points_cles: z.array(texte).min(4),
    /** Le vocabulaire à savoir employer. */
    notions: z.array(texte).min(1),
    /** Les erreurs fréquentes. */
    pieges: z.array(texte),
  }),
  /** Pour aller plus loin, montré après la correction. */
  references: z.array(
    z.strictObject({
      titre: texte,
      url: z.url({ protocol: /^https$/ }),
    }),
  ),
});

export type Sujet = z.infer<typeof schemaSujet>;
export type Reference = Sujet["references"][number];
