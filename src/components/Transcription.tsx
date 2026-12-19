import { segmenter } from "@/lib/transcription";

/** Le texte d'une explication, avec les mots parasites surlignés en rouge. */
export default function Transcription({ texte }: { texte: string }) {
  if (!texte.trim()) {
    return <p className="meta normal-case tracking-normal">Aucun texte n&apos;a été reconnu.</p>;
  }
  return (
    <p className="carte max-h-[28rem] overflow-y-auto whitespace-pre-wrap leading-relaxed">
      {segmenter(texte).map((segment, i) =>
        segment.parasite ? (
          <mark key={i} className="bg-signal/25 px-0.5 text-signal-fonce" title="Mot parasite">
            {segment.texte}
          </mark>
        ) : (
          <span key={i}>{segment.texte}</span>
        ),
      )}
    </p>
  );
}
