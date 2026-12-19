// Noms affichés pour les domaines (les fichiers utilisent des identifiants).

export const LIBELLES_DOMAINE: Record<string, string> = {
  maison: "Maison",
  objets: "Objets",
  transports: "Transports",
  numerique: "Ondes et numérique",
  energie: "Énergie",
  vivant: "Chimie et vivant",
};

/** Un domaine absent de la table s'affiche quand même : « mon-domaine » → « Mon domaine ». */
export function libelleDomaine(domaine: string): string {
  const connu = LIBELLES_DOMAINE[domaine];
  if (connu) return connu;
  const mots = domaine.replaceAll("-", " ");
  return mots.charAt(0).toUpperCase() + mots.slice(1);
}
