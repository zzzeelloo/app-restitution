import type { DureeRestitution, Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import type { Envoyer, EnvoyerAvecHeure } from "./SessionApp";
import { boutonPrincipal, carte, ConseilPapier, EnTeteSujet } from "./ui";

const DUREES: DureeRestitution[] = [2, 5];

type Props = {
  sujet: Sujet;
  session: Session;
  envoyer: Envoyer;
  envoyerAvecHeure: EnvoyerAvecHeure;
};

export default function EcranLancement({ sujet, session, envoyer, envoyerAvecHeure }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-10">
      <EnTeteSujet titre={sujet.titre} consigne={sujet.consigne} />

      <fieldset className={`${carte} flex flex-col gap-3`}>
        <legend className="px-1 font-medium">Durée de votre restitution orale</legend>
        <div className="flex gap-3">
          {DUREES.map((duree) => (
            <label
              key={duree}
              className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-300 px-4 py-3 has-[:checked]:border-indigo-600 has-[:checked]:bg-indigo-50 dark:border-neutral-700 dark:has-[:checked]:bg-indigo-950"
            >
              <input
                type="radio"
                name="duree"
                className="accent-indigo-600"
                checked={session.dureeRestitution === duree}
                onChange={() => envoyer({ type: "CHOISIR_DUREE", duree })}
              />
              {duree} minutes
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2 text-sm text-neutral-600 dark:text-neutral-400">
        <p>Vous avez ensuite 30 minutes pour chercher, sans IA. Vous pouvez finir plus tôt.</p>
        <ConseilPapier />
      </div>

      <button
        type="button"
        className={`${boutonPrincipal} self-start`}
        onClick={() => envoyerAvecHeure((maintenant) => ({ type: "DEMARRER", maintenant }))}
      >
        Démarrer les 30 minutes de recherche
      </button>
    </main>
  );
}
