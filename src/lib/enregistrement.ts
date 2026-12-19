// Stockage des enregistrements dans IndexedDB (via idb-keyval).
// Un enregistrement par essai de la session en cours : `essai-0`, `essai-1`,
// `essai-2`. Quand la session est terminée, le dernier essai est recopié dans
// l'historique (stockage-historique.ts) et ceux-ci sont effacés.

import { clear, createStore, get, set, type UseStore } from "idb-keyval";

// Créé à la première utilisation : au build, IndexedDB n'existe pas.
let magasin: UseStore | null = null;
function store(): UseStore {
  magasin ??= createStore("restitution", "audio");
  return magasin;
}

/** Sauvegardes en cours, pour qu'une lecture attende la fin de l'écriture. */
const enCours = new Map<number, Promise<void>>();

const cle = (essai: number) => `essai-${essai}`;

/**
 * Prévient qu'une sauvegarde de l'essai `essai` va se terminer quand `fin` sera résolue.
 * Appelé au moment où l'on arrête l'enregistreur, avant même que le fichier soit prêt.
 */
export function annoncerSauvegarde(essai: number, fin: Promise<void>): void {
  enCours.set(essai, fin);
}

export async function sauvegarderAudio(essai: number, audio: Blob): Promise<void> {
  await set(cle(essai), audio, store());
}

export async function chargerAudio(essai: number): Promise<Blob | undefined> {
  await enCours.get(essai);
  return get<Blob>(cle(essai), store());
}

export async function effacerAudios(): Promise<void> {
  enCours.clear();
  await clear(store());
}
