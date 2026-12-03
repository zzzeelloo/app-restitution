// Format d'un sujet, décrit une seule fois avec Zod.
//
// Le schéma sert à deux choses :
//  - vérifier chaque fichier de `sujets/` au build (un sujet mal écrit fait échouer le build) ;
//  - en déduire le type TypeScript `Sujet` (`z.infer`), qui ne peut donc pas diverger du schéma.
//
// Les écrans n'importent que le *type* (`import type`), effacé à la compilation :
// Zod n'est pas envoyé au navigateur.

import { z } from "zod";
import { FORMATS } from "./formats";

const texte = z.string().trim().min(1);
/** Identifiant en minuscules et tirets : c'est aussi le nom du fichier. */
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "minuscules, chiffres et tirets");

export const schemaSujet = z.strictObject({
  id: slug,
  famille: slug,
  domaine: slug,
  format: z.enum(FORMATS),
  titre: texte,
  consigne: texte,
  niveau: z.int().min(1).max(3),
  references: z
    .array(
      z.strictObject({
        titre: texte,
        url: z.url({ protocol: /^https$/ }),
        licence: texte,
        a_lire: texte,
      }),
    )
    .min(1),
  corrige: z.strictObject({
    points_cles: z.array(texte).min(3),
    notions: z.array(texte).min(1),
    pieges: z.array(texte),
    pour_aller_plus_loin: z.array(texte),
  }),
});

export type Sujet = z.infer<typeof schemaSujet>;
export type Format = Sujet["format"];
export type Reference = Sujet["references"][number];
