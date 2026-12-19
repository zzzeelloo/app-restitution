// Accès au micro. On distingue deux échecs, qui n'appellent pas le même message :
//   - « refuse » : l'utilisateur (ou le navigateur) a bloqué l'accès ;
//   - « absent » : pas de micro utilisable (aucun branché, déjà pris, ou
//     navigateur sans enregistrement audio).

export type StatutMicro = "inconnu" | "autorise" | "refuse" | "absent";

export type ResultatMicro =
  | { statut: "autorise"; flux: MediaStream }
  | { statut: "refuse" }
  | { statut: "absent" };

/** Traduit l'erreur de getUserMedia en statut. */
export function classerErreurMicro(erreur: unknown): "refuse" | "absent" {
  const nom =
    typeof erreur === "object" && erreur !== null && "name" in erreur ? String(erreur.name) : "";
  return nom === "NotAllowedError" || nom === "SecurityError" ? "refuse" : "absent";
}

/** Formats essayés dans l'ordre : webm/opus (Chrome, Firefox), puis mp4 (Safari). */
const FORMATS_AUDIO = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

/** Premier format accepté par le navigateur, ou undefined pour le laisser choisir. */
export function choisirFormatAudio(estSupporte: (format: string) => boolean): string | undefined {
  return FORMATS_AUDIO.find(estSupporte);
}

/** Demande l'accès au micro. Ne lève jamais d'erreur : tout échec devient un statut. */
export async function demanderMicro(): Promise<ResultatMicro> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    return { statut: "absent" };
  }
  try {
    const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
    return { statut: "autorise", flux };
  } catch (erreur) {
    return { statut: classerErreurMicro(erreur) };
  }
}

/** Coupe le micro (l'indicateur d'enregistrement du navigateur s'éteint). */
export function couperMicro(flux: MediaStream | null): void {
  flux?.getTracks().forEach((piste) => piste.stop());
}
