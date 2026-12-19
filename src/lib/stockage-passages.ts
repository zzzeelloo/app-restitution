// Stockage des passages dans IndexedDB (via idb-keyval).
//
// Deux bases séparées : les passages (petits) et les enregistrements (gros).
// Lister les passages ne charge ainsi aucune vidéo ; un enregistrement n'est lu
// qu'au moment de la revue, une fois le verrou levé.
// (idb-keyval gère un seul « magasin » par base, d'où deux bases.)
//
// Nouvelles bases à l'étape 9 : l'ancien historique (format différent) n'est pas repris.

import { clear, createStore, del, get, set, values, type UseStore } from "idb-keyval";
import { estVerrouille, trierParDate, type Passage } from "./passage";

// Créés à la première utilisation : au build, IndexedDB n'existe pas.
let magasinPassages: UseStore | null = null;
let magasinMedias: UseStore | null = null;

function passages(): UseStore {
  magasinPassages ??= createStore("culturizz-passages", "passages");
  return magasinPassages;
}

function medias(): UseStore {
  magasinMedias ??= createStore("culturizz-medias", "medias");
  return magasinMedias;
}

/**
 * Enregistre (ou remplace) un passage. Même id = remplacement : enregistrer deux
 * fois le même passage (double clic, rechargement) ne crée pas de doublon.
 * Le média est écrit en premier : un passage qui annonce un média l'a vraiment.
 */
export async function enregistrerPassage(passage: Passage, media: Blob | null = null): Promise<void> {
  if (media) await set(passage.id, media, medias());
  await set(passage.id, passage, passages());
}

export async function listerPassages(): Promise<Passage[]> {
  return trierParDate(await values<Passage>(passages()));
}

export async function chargerPassage(id: string): Promise<Passage | undefined> {
  return get<Passage>(id, passages());
}

/**
 * Lit l'enregistrement d'un passage. Refuse tant que le verrou de 24 h n'est pas
 * levé : l'écran ne peut pas le contourner par erreur.
 */
export async function chargerMedia(passage: Passage, maintenant: number): Promise<Blob | undefined> {
  if (estVerrouille(passage, maintenant)) return undefined;
  return get<Blob>(passage.id, medias());
}

/** Supprime la vidéo d'un passage pour libérer de la place ; les notes restent. */
export async function supprimerMedia(passage: Passage): Promise<Passage> {
  await del(passage.id, medias());
  const sans = { ...passage, media: false };
  await set(passage.id, sans, passages());
  return sans;
}

export async function effacerTout(): Promise<void> {
  await Promise.all([clear(passages()), clear(medias())]);
}

/**
 * Demande au navigateur de ne pas effacer nos données quand l'espace manque
 * (les vidéos prennent de la place). Sans garantie : il peut refuser.
 */
export async function demanderStockagePersistant(): Promise<void> {
  try {
    await navigator.storage?.persist?.();
  } catch {
    // pas grave : le stockage reste « au mieux »
  }
}
