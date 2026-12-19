"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_RECOMMENCEMENTS, type Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import Fleche from "../Fleche";
import Apercu from "./Apercu";
import type { Envoyer, EnvoyerAvecHeure, Media } from "./SessionApp";
import { Alerte, boutonPrincipal, boutonSecondaire, Chrono, Ecran, EnTeteSujet, TitreSection } from "./ui";

type Props = {
  sujet: Sujet;
  session: Session;
  restantMs: number;
  media: Media;
  envoyer: Envoyer;
  envoyerAvecHeure: EnvoyerAvecHeure;
};

/** Un fil simple qui marche pour tous les « comment ça marche ». */
const PLAN = [
  { titre: "Accroche", texte: "La question, et pourquoi elle est surprenante." },
  { titre: "Le principe", texte: "L'idée physique ou chimique de base, en une phrase." },
  {
    titre: "Le mécanisme",
    texte: "Les étapes dans l'ordre, chacune entraînant la suivante (« le gaz pousse la culasse, qui comprime le ressort, qui… »).",
  },
  { titre: "Conclusion", texte: "Ce qu'il faut retenir, et une limite ou un exemple." },
];

export default function EcranPreparation({
  sujet,
  session,
  restantMs,
  media,
  envoyer,
  envoyerAvecHeure,
}: Props) {
  const [enCours, setEnCours] = useState(false);
  const [alerte, setAlerte] = useState<string | null>(null);
  const essai = session.recommencements + 1;
  const ecrit = session.mode === "ecrit";
  /** Chrono fini (ou « J'ai fini »), rechargement ou recommencement : on passe au cadrage. */
  const sansChrono = session.finChrono === null;

  // Fin du chrono : un bip et un titre d'onglet qui change, pour qui s'est éloigné de l'écran.
  const avaitChrono = useRef(!sansChrono);
  useEffect(() => {
    if (!sansChrono || !avaitChrono.current) return;
    avaitChrono.current = false;
    sonner();
    const titre = document.title;
    document.title = "⏰ À vous ! · Culturizz";
    return () => {
      document.title = titre;
    };
  }, [sansChrono]);
  const fluxManquant = !ecrit && media.flux === null;

  async function commencer() {
    setEnCours(true); // évite un double clic pendant la demande d'accès
    try {
      if (fluxManquant) {
        const statut = await media.activer(session.mode === "video");
        if (statut === "refuse" || statut === "absent") {
          setAlerte("Le micro n'est plus disponible : vous écrirez votre explication.");
          envoyer({ type: "CHANGER_MODE", mode: "ecrit" });
          return;
        }
        if (statut === "audio" && session.mode === "video") {
          setAlerte("La caméra n'est plus disponible : seul le son sera enregistré.");
          envoyer({ type: "CHANGER_MODE", mode: "audio" });
        }
      }
      envoyerAvecHeure((maintenant) => ({ type: "PRET", maintenant }));
    } finally {
      setEnCours(false);
    }
  }

  return (
    <Ecran>
      <header className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="surtitre">
            03 — Préparation · essai {essai}/{MAX_RECOMMENCEMENTS + 1}
          </p>
          <EnTeteSujet titre={sujet.titre} consigne={sujet.consigne} />
        </div>
        {!sansChrono && <Chrono restantMs={restantMs} libelle="Préparation" />}
      </header>

      <p className="border-l-2 border-signal pl-4 font-serif text-2xl italic leading-snug">
        {sansChrono
          ? ecrit
            ? "Quand vous êtes prêt, lancez-vous."
            : "Allumez la caméra, cadrez-vous, puis lancez-vous."
          : `Construisez votre explication. Notes sur papier bienvenues. Ensuite, vous aurez ${session.dureeCible} minutes pour parler.`}
      </p>
      {alerte && <Alerte>{alerte}</Alerte>}

      <div className="grid gap-8 sm:grid-cols-2">
        <section className="flex flex-col gap-3">
          <TitreSection>Un fil qui marche</TitreSection>
          <ol className="flex flex-col gap-3">
            {PLAN.map((etape, i) => (
              <li key={etape.titre} className="flex gap-3">
                <span className="font-mono text-lg font-semibold text-signal">{i + 1}</span>
                <span>
                  <strong>{etape.titre}.</strong> {etape.texte}
                </span>
              </li>
            ))}
          </ol>
        </section>
        {sansChrono && media.flux && session.mode === "video" && (
          <section className="flex flex-col gap-3">
            <TitreSection>Votre cadre</TitreSection>
            <Apercu flux={media.flux} />
            <p className="meta normal-case tracking-normal">
              Visage et mains dans le cadre, la caméra à hauteur des yeux.
            </p>
          </section>
        )}
      </div>

      {sansChrono ? (
        <div className="flex flex-wrap gap-3">
          {fluxManquant && (
            <button
              type="button"
              className={`${boutonSecondaire} px-8 py-4 text-lg`}
              onClick={() => media.activer(session.mode === "video")}
              disabled={media.enCours}
            >
              {media.enCours ? "En attente…" : session.mode === "video" ? "Allumer la caméra" : "Allumer le micro"}
            </button>
          )}
          <button
            type="button"
            className={`${boutonPrincipal} px-8 py-4 text-lg`}
            onClick={commencer}
            disabled={enCours || media.enCours}
          >
            {ecrit ? "Je commence" : "Lancer l'enregistrement"} <Fleche />
          </button>
        </div>
      ) : (
        <button
          type="button"
          className={`${boutonSecondaire} self-start`}
          onClick={() => {
            avaitChrono.current = false; // arrêt volontaire : pas de bip
            envoyer({ type: "FIN_PREPARATION" });
          }}
        >
          J&apos;ai fini de préparer
        </button>
      )}
    </Ecran>
  );
}

/** Un bip court (Web Audio), sans fichier son. Silencieux si le navigateur refuse. */
function sonner(): void {
  try {
    const contexte = new AudioContext();
    const oscillateur = contexte.createOscillator();
    const volume = contexte.createGain();
    oscillateur.frequency.value = 880;
    volume.gain.setValueAtTime(0.2, contexte.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.001, contexte.currentTime + 0.8);
    oscillateur.connect(volume).connect(contexte.destination);
    oscillateur.start();
    oscillateur.stop(contexte.currentTime + 0.8);
    oscillateur.onended = () => void contexte.close();
  } catch {
    // pas de son : le titre de l'onglet et l'écran suffisent
  }
}
