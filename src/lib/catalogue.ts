// Lecture du catalogue de sujets, au moment du build.
//
// Ce module lit le disque (`node:fs`) : il ne tourne que côté Node, pendant
// `next build` (et dans les tests), jamais dans le navigateur. La page /session
// l'appelle au build et transmet la liste validée à l'application.
//
// Rangement attendu : sujets/<domaine>/<id>.json

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { schemaSujet, type Sujet } from "./sujet";

export const DOSSIER_SUJETS = path.join(process.cwd(), "sujets");

/**
 * Lit et valide tous les sujets. S'il y a la moindre erreur, lève une exception
 * qui les liste toutes : le build échoue et dit quoi corriger.
 */
export function chargerCatalogue(racine: string = DOSSIER_SUJETS): Sujet[] {
  const sujets: Sujet[] = [];
  const erreurs: string[] = [];
  const fichierParId = new Map<string, string>();

  // readdir ne garantit aucun ordre (il dépend du système de fichiers) : on trie.
  const dossiers = readdirSync(racine, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  for (const domaine of dossiers) {
    if (!domaine.isDirectory()) continue;
    for (const fichier of readdirSync(path.join(racine, domaine.name)).sort()) {
      if (!fichier.endsWith(".json")) continue;
      const chemin = `${domaine.name}/${fichier}`;

      let brut: unknown;
      try {
        brut = JSON.parse(readFileSync(path.join(racine, domaine.name, fichier), "utf8"));
      } catch (e) {
        erreurs.push(`${chemin} : JSON illisible (${(e as Error).message})`);
        continue;
      }

      const resultat = schemaSujet.safeParse(brut);
      if (!resultat.success) {
        for (const probleme of resultat.error.issues) {
          erreurs.push(`${chemin} : ${probleme.path.join(".") || "(racine)"} : ${probleme.message}`);
        }
        continue;
      }

      const sujet = resultat.data;
      const attendu = fichier.slice(0, -".json".length);
      if (sujet.id !== attendu) erreurs.push(`${chemin} : id "${sujet.id}", attendu "${attendu}"`);
      if (sujet.domaine !== domaine.name) {
        erreurs.push(`${chemin} : domaine "${sujet.domaine}", attendu "${domaine.name}"`);
      }
      const doublon = fichierParId.get(sujet.id);
      if (doublon) erreurs.push(`${chemin} : id "${sujet.id}" déjà utilisé par ${doublon}`);
      fichierParId.set(sujet.id, chemin);

      sujets.push(sujet);
    }
  }

  if (sujets.length === 0 && erreurs.length === 0) erreurs.push("aucun sujet trouvé");
  if (erreurs.length > 0) {
    throw new Error(`Catalogue de sujets invalide :\n- ${erreurs.join("\n- ")}`);
  }
  return sujets.sort((a, b) => a.id.localeCompare(b.id));
}
