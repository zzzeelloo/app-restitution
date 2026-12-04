// Stockage de l'historique dans IndexedDB (via idb-keyval).
//
// Deux bases séparées : les entrées (petites) et les enregistrements (gros).
// Lister l'historique ne charge ainsi aucun fichier audio ; un enregistrement
// n'est lu que quand on ouvre la session correspondante.
// (idb-keyval gère un seul « magasin » par base, d'où deux bases.)

import { clear, createStore, get, set, values, type UseStore } from "idb-keyval";
import { trierParDate, type EntreeHistorique } from "./historique";

// Créés à la première utilisation : au build, IndexedDB n'existe pas.
let magasinEntrees: UseStore | null = null;
let magasinAudio: UseStore | null = null;

function entrees(): UseStore {
  magasinEntrees ??= createStore("restitution-historique", "sessions");
  return magasinEntrees;
}

function audios(): UseStore {
  magasinAudio ??= createStore("restitution-historique-audio", "audio");
  return magasinAudio;
}

/**
 * Ajoute une session à l'historique. Même id = remplacement : enregistrer deux
 * fois la même session (double clic, rechargement) ne crée pas de doublon.
 * L'audio est écrit en premier : une entrée qui annonce un audio l'a vraiment.
 */
export async function enregistrerDansHistorique(
  entree: EntreeHistorique,
  audio: Blob | null,
): Promise<void> {
  if (audio) await set(entree.id, audio, audios());
  await set(entree.id, entree, entrees());
}

export async function listerHistorique(): Promise<EntreeHistorique[]> {
  return trierParDate(await values<EntreeHistorique>(entrees()));
}

export async function chargerAudioHistorique(id: string): Promise<Blob | undefined> {
  return get<Blob>(id, audios());
}

export async function effacerHistorique(): Promise<void> {
  await Promise.all([clear(entrees()), clear(audios())]);
}
