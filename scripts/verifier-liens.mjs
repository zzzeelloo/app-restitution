// Vérifie que chaque source citée dans sujets/ existe vraiment : on interroge
// chaque URL et on signale celles qui ne répondent pas « 200 OK ».
//
// Usage : npm run liens            (tous les sujets)
//         npm run liens -- physique (un seul domaine)
//
// Ce n'est pas un test Vitest : il dépend du réseau, il serait lent et fragile
// en CI. On le lance à la main quand on ajoute ou modifie des sujets.

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const RACINE = "sujets";
const EN_PARALLELE = 6;
const filtre = process.argv[2];

async function listerReferences() {
  const refs = [];
  for (const domaine of (await readdir(RACINE)).sort()) {
    if (filtre && domaine !== filtre) continue;
    for (const fichier of (await readdir(join(RACINE, domaine))).sort()) {
      const sujet = JSON.parse(await readFile(join(RACINE, domaine, fichier), "utf8"));
      for (const ref of sujet.references) refs.push({ fichier: `${domaine}/${fichier}`, url: ref.url });
    }
  }
  return refs;
}

async function verifier(url) {
  const essai = (methode) =>
    fetch(url, {
      method: methode,
      redirect: "follow",
      headers: { "User-Agent": "link-checker/1.0" },
      signal: AbortSignal.timeout(15_000),
    });
  try {
    let reponse = await essai("HEAD");
    if (reponse.status === 405 || reponse.status === 403) reponse = await essai("GET");
    return { statut: reponse.status, finale: reponse.url };
  } catch (erreur) {
    return { statut: 0, finale: url, erreur: String(erreur.cause?.code ?? erreur.name) };
  }
}

const refs = await listerReferences();
const problemes = [];
const redirections = [];
let suivant = 0;

async function ouvrier() {
  while (suivant < refs.length) {
    const ref = refs[suivant++];
    const r = await verifier(ref.url);
    if (r.statut !== 200) problemes.push({ ...ref, ...r });
    else if (decodeURI(r.finale) !== decodeURI(ref.url)) redirections.push({ ...ref, finale: r.finale });
  }
}

await Promise.all(Array.from({ length: EN_PARALLELE }, ouvrier));

console.log(`${refs.length} liens vérifiés.`);
for (const r of redirections) console.log(`REDIRIGÉ  ${r.fichier}\n  ${r.url}\n  → ${decodeURI(r.finale)}`);
for (const p of problemes) console.log(`CASSÉ (${p.statut || p.erreur})  ${p.fichier}\n  ${p.url}`);
if (problemes.length > 0) {
  console.log(`\n${problemes.length} lien(s) cassé(s).`);
  process.exit(1);
}
console.log("Aucun lien cassé.");
