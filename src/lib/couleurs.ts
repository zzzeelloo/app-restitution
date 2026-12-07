// Une couleur par domaine, tirée de la charte Culturizz.
//
// La charte a six couleurs (encre, papier, rouge signal, bleu électrique, vert
// document, gris photocopie). Pour distinguer une dizaine de domaines sans sortir
// de la palette, on utilise ces couleurs et leurs versions claires ou foncées.
// Chaque fond a sa couleur de texte, choisie pour un contraste suffisant (≥ 4,5:1).
//
// La couleur n'est jamais la seule information : le nom du domaine est toujours
// écrit à côté (accessibilité).

export type CouleurDomaine = { fond: string; texte: string };

const ENCRE = "#20201E";
const PAPIER = "#F1EEE5";

const COULEURS: Record<string, CouleurDomaine> = {
  physique: { fond: "#3155D9", texte: PAPIER }, // bleu électrique
  mathematiques: { fond: "#1F3A99", texte: PAPIER }, // bleu foncé
  informatique: { fond: "#93A7EC", texte: ENCRE }, // bleu clair
  biologie: { fond: "#9BA98C", texte: ENCRE }, // vert document
  geographie: { fond: "#56634B", texte: PAPIER }, // vert foncé
  litterature: { fond: "#C9D2BE", texte: ENCRE }, // vert clair
  histoire: { fond: "#EC6450", texte: ENCRE }, // rouge signal, un peu éclairci pour le contraste
  actualite: { fond: "#A3301F", texte: PAPIER }, // rouge foncé
  arts: { fond: "#F2A797", texte: ENCRE }, // rouge clair
  philosophie: { fond: ENCRE, texte: PAPIER }, // noir encre
  psychologie: { fond: "#66635C", texte: PAPIER }, // gris foncé
  economie: { fond: "#B8B5AC", texte: ENCRE }, // gris photocopie
  technologie: { fond: "#5A2A22", texte: PAPIER }, // encre rouge
};

/** Pour un domaine pas encore dans la table : une couleur stable, choisie d'après son nom. */
const RESERVE = Object.values(COULEURS);

export function couleurDomaine(domaine: string): CouleurDomaine {
  const connue = COULEURS[domaine];
  if (connue) return connue;
  let somme = 0;
  for (const lettre of domaine) somme = (somme * 31 + lettre.charCodeAt(0)) % 1_000_003;
  return RESERVE[somme % RESERVE.length];
}
