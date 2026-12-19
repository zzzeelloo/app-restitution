import { GRILLES } from "@/lib/grilles";
import type { Courbe } from "@/lib/progression";
import { formaterDateCourte } from "./format";

const LARGEUR = 160;
const HAUTEUR = 40;
const MARGE = 5;

/** Échelle fixe pour les notes (1 à 5) et les pourcentages ; libre pour le débit. */
function bornes(courbe: Courbe): [number, number] {
  if (courbe.etape === "fond") return [0, 100];
  if (courbe.etape === "debit") {
    const valeurs = courbe.points.map((p) => p.valeur);
    return [Math.min(...valeurs, 80), Math.max(...valeurs, 200)];
  }
  return [1, 5];
}

/** Petite courbe d'une seule série : trait de 2 px, dernier point marqué. */
function Sparkline({ courbe }: { courbe: Courbe }) {
  const { points } = courbe;
  const [min, max] = bornes(courbe);
  const x = (i: number) =>
    points.length === 1 ? LARGEUR / 2 : MARGE + (i * (LARGEUR - 2 * MARGE)) / (points.length - 1);
  const y = (v: number) => HAUTEUR - MARGE - ((v - min) / (max - min || 1)) * (HAUTEUR - 2 * MARGE);
  const chemin = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.valeur)}`).join(" ");
  const dernier = points.length - 1;

  return (
    <svg viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`} className="h-10 w-40 shrink-0" aria-hidden>
      <line x1={0} x2={LARGEUR} y1={HAUTEUR - MARGE} y2={HAUTEUR - MARGE} stroke="currentColor" strokeOpacity={0.15} />
      <path d={chemin} fill="none" stroke="var(--color-encre)" strokeWidth={2} strokeLinejoin="round" />
      {points.map((p, i) => (
        // Zone de survol plus grande que le point : l'info-bulle native donne la valeur.
        <g key={i}>
          <circle cx={x(i)} cy={y(p.valeur)} r={8} fill="transparent">
            <title>
              {formaterDateCourte(p.date)} : {p.valeur}
            </title>
          </circle>
          {i === dernier && (
            <circle
              cx={x(i)}
              cy={y(p.valeur)}
              r={4}
              fill="var(--color-signal)"
              stroke="var(--color-papier-clair)"
              strokeWidth={2}
            />
          )}
        </g>
      ))}
    </svg>
  );
}

function Tendance({ courbe }: { courbe: Courbe }) {
  if (courbe.tendance === null || courbe.tendance === 0) return <span className="meta">—</span>;
  // Pour le débit, monter n'est ni bien ni mal : on affiche le chiffre sans flèche de couleur.
  const signe = courbe.tendance > 0 ? "+" : "";
  return (
    <span className="font-mono text-sm tabular-nums">
      {courbe.tendance > 0 ? "↗" : "↘"} {signe}
      {courbe.tendance.toLocaleString("fr-FR")}
    </span>
  );
}

const GROUPES = [
  { id: "general", titre: "Fond et débit", etapes: ["fond", "debit"] },
  { id: "audio", titre: GRILLES.audio.titre, etapes: ["audio"] },
  { id: "video", titre: GRILLES.video.titre, etapes: ["video"] },
  { id: "ensemble", titre: GRILLES.ensemble.titre, etapes: ["ensemble"] },
] as const;

/**
 * Une ligne par critère : dernière valeur, petite courbe, tendance (3 derniers
 * passages comparés aux 3 premiers). Les chiffres sont écrits en clair : la
 * courbe n'est jamais la seule façon de lire l'information.
 */
export default function Progression({ courbes }: { courbes: readonly Courbe[] }) {
  const avecDonnees = courbes.filter((c) => c.points.length > 0);
  if (avecDonnees.length === 0) return null;

  return (
    <div className="flex flex-col gap-6">
      {GROUPES.map((groupe) => {
        const lignes = avecDonnees.filter((c) => (groupe.etapes as readonly string[]).includes(c.etape));
        if (lignes.length === 0) return null;
        return (
          <div key={groupe.id} className="flex flex-col gap-1">
            <h3 className="meta">{groupe.titre}</h3>
            <table className="w-full text-sm">
              <thead className="sr-only">
                <tr>
                  <th>Critère</th>
                  <th>Dernière valeur</th>
                  <th>Évolution</th>
                  <th>Tendance</th>
                </tr>
              </thead>
              <tbody>
                {lignes.map((courbe) => (
                  <tr key={courbe.id} className="border-b border-encre/15">
                    <th scope="row" className="py-2 pr-3 text-left font-medium">
                      {courbe.nom}
                    </th>
                    <td className="py-2 pr-3 text-right font-mono text-lg font-semibold tabular-nums">
                      {courbe.points.at(-1)?.valeur}
                      {courbe.etape !== "fond" && courbe.etape !== "debit" && (
                        <span className="text-xs font-normal opacity-60">/5</span>
                      )}
                    </td>
                    <td className="hidden py-2 pr-3 sm:table-cell">
                      <Sparkline courbe={courbe} />
                    </td>
                    <td className="py-2 text-right">
                      <Tendance courbe={courbe} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
