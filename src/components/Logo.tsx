/** Logo typographique : « CULTURI » à l'encre, « ZZ » en rouge signal, comme un coup de crayon. */
export default function Logo({ grand = false }: { grand?: boolean }) {
  return (
    <span
      className={`font-sans font-bold uppercase leading-none tracking-tight ${
        grand ? "text-5xl sm:text-7xl" : "text-xl"
      }`}
    >
      Culturi
      <span className="inline-block -rotate-3 text-signal">zz</span>
    </span>
  );
}
