// Accès à la caméra et au micro.
//
// On demande d'abord les deux. Si la caméra manque ou est refusée, on retente
// avec le micro seul : on pourra au moins faire la revue audio. On distingue
// deux échecs du micro, qui n'appellent pas le même message :
//   - « refuse » : l'utilisateur (ou le navigateur) a bloqué l'accès ;
//   - « absent » : pas de micro utilisable (aucun branché, déjà pris, ou
//     navigateur sans enregistrement).

export type ResultatMedia =
  | { statut: "video"; flux: MediaStream }
  | { statut: "audio"; flux: MediaStream }
  | { statut: "refuse" }
  | { statut: "absent" };

export type StatutMedia = ResultatMedia["statut"] | "inconnu";

/** Traduit l'erreur de getUserMedia en statut. */
export function classerErreur(erreur: unknown): "refuse" | "absent" {
  const nom =
    typeof erreur === "object" && erreur !== null && "name" in erreur ? String(erreur.name) : "";
  return nom === "NotAllowedError" || nom === "SecurityError" ? "refuse" : "absent";
}

/** Formats essayés dans l'ordre : webm (Chrome, Firefox), puis mp4 (Safari). */
const FORMATS_VIDEO = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
  "video/mp4",
];
const FORMATS_AUDIO = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

/** Premier format accepté par le navigateur, ou undefined pour le laisser choisir. */
export function choisirFormat(
  video: boolean,
  estSupporte: (format: string) => boolean,
): string | undefined {
  return (video ? FORMATS_VIDEO : FORMATS_AUDIO).find(estSupporte);
}

/**
 * Qualité volontairement modeste : 640×480 à environ 1 Mbit/s, soit ~40 Mo pour
 * 5 minutes. Assez pour juger le regard et les gestes, sans remplir le stockage.
 */
export const OPTIONS_ENREGISTREMENT = { videoBitsPerSecond: 1_000_000, audioBitsPerSecond: 96_000 };

const CONTRAINTES_VIDEO: MediaTrackConstraints = {
  facingMode: "user",
  width: { ideal: 640 },
  height: { ideal: 480 },
};

/** Demande caméra + micro, puis micro seul. Ne lève jamais d'erreur : tout échec devient un statut. */
export async function demanderMedia(avecVideo = true): Promise<ResultatMedia> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    return { statut: "absent" };
  }
  if (avecVideo) {
    try {
      const flux = await navigator.mediaDevices.getUserMedia({ audio: true, video: CONTRAINTES_VIDEO });
      return { statut: "video", flux };
    } catch {
      // pas de caméra, ou caméra refusée : on retente avec le micro seul
    }
  }
  try {
    const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
    return { statut: "audio", flux };
  } catch (erreur) {
    return { statut: classerErreur(erreur) };
  }
}

/** Coupe caméra et micro (les voyants du navigateur s'éteignent). */
export function couperMedia(flux: MediaStream | null): void {
  flux?.getTracks().forEach((piste) => piste.stop());
}
