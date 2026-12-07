import { formaterDuree } from "@/lib/chrono";
import type { Session } from "@/lib/session";
import type { Sujet } from "@/lib/sujet";
import Fleche from "../Fleche";
import type { Envoyer } from "./SessionApp";
import {
  BadgesSujet,
  boutonPrincipal,
  boutonSecondaire,
  Chrono,
  ConseilPapier,
  Ecran,
  EnTeteSujet,
  TitreSection,
} from "./ui";

type Props = {
  sujet: Sujet;
  session: Session;
  restantMs: number;
  envoyer: Envoyer;
  /** Présent tant que le changement de sujet est possible. */
  changement: { restantMs: number; changer: () => void } | null;
};

export default function EcranRecherche({ sujet, session, restantMs, envoyer, changement }: Props) {
  return (
    <Ecran large>
      <header className="sticky top-0 z-10 -mx-4 flex items-start justify-between gap-4 border-b-2 border-encre bg-papier px-4 py-3">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="surtitre">03 — Recherche</p>
          <EnTeteSujet titre={sujet.titre} consigne={sujet.consigne} />
        </div>
        <Chrono restantMs={restantMs} libelle="Recherche" />
      </header>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="flex flex-col gap-4">
          <TitreSection numero="A">Sources</TitreSection>
          <BadgesSujet sujet={sujet} />
          <ol className="flex flex-col gap-3">
            {sujet.references.map((reference, i) => (
              <li key={reference.url} className="carte papier-survol flex gap-4">
                <span className="font-mono text-sm font-semibold text-signal-fonce">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <a href={reference.url} target="_blank" rel="noreferrer" className="lien font-semibold">
                    {reference.titre} ↗
                  </a>
                  <p className="text-sm">
                    <span className="meta mr-1">À lire</span> {reference.a_lire}
                  </p>
                  <p className="meta">Licence : {reference.licence}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="text-sm">Vous pouvez aussi chercher ailleurs, sur l&apos;honneur : sans IA.</p>
        </section>

        <section className="flex flex-col gap-4">
          <TitreSection numero="B">
            <label htmlFor="notes">Bloc-notes</label>
          </TitreSection>
          <textarea
            id="notes"
            value={session.notes}
            onChange={(e) => envoyer({ type: "ECRIRE_NOTES", notes: e.target.value })}
            placeholder="Vos notes, vos idées, votre plan…"
            className="champ min-h-64 flex-1 resize-y font-mono text-sm leading-relaxed"
          />
          <ConseilPapier />
        </section>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={`${boutonPrincipal} px-8 py-4 text-lg`}
          onClick={() => envoyer({ type: "PRET" })}
        >
          Je suis prêt <Fleche />
        </button>
        {changement && (
          <button type="button" className={boutonSecondaire} onClick={changement.changer}>
            Changer de sujet{" "}
            <span className="font-mono tabular-nums">
              (encore {formaterDuree(changement.restantMs)})
            </span>
          </button>
        )}
      </div>
    </Ecran>
  );
}
