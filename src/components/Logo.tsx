import Image from "next/image";

// Le logo Culturizz (fond transparent, marges rognées). Deux fichiers dans
// public/ : un petit pour l'en-tête, un grand pour l'accueil, pour ne pas
// charger 140 Ko quand on affiche 40 pixels de haut.
//
// `unoptimized` : avec l'export statique, il n'y a pas de serveur Next.js pour
// redimensionner les images à la volée ; on sert donc les fichiers tels quels.

const RATIO = 1400 / 533;

export default function Logo({ grand = false }: { grand?: boolean }) {
  if (grand) {
    return (
      <Image
        src="/logo-culturizz.webp"
        alt="Culturizz"
        width={1400}
        height={Math.round(1400 / RATIO)}
        priority
        unoptimized
        className="h-auto w-full max-w-[620px] animate-tampon"
      />
    );
  }
  return (
    <Image
      src="/logo-culturizz-petit.webp"
      alt="Culturizz"
      width={420}
      height={160}
      priority
      unoptimized
      className="h-10 w-auto sm:h-12"
    />
  );
}
