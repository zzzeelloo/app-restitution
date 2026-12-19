"use client";

import { useEffect, useRef } from "react";

/**
 * Retour caméra en direct, en miroir (comme dans une glace : c'est plus naturel
 * pour se cadrer). Le son est coupé pour éviter l'écho.
 */
export default function Apercu({ flux, className = "" }: { flux: MediaStream; className?: string }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    element.srcObject = flux;
    element.play().catch(() => {}); // lecture auto parfois refusée : l'image reste figée
    return () => {
      element.srcObject = null;
    };
  }, [flux]);

  if (flux.getVideoTracks().length === 0) return null;
  return (
    <video
      ref={video}
      muted
      playsInline
      aria-label="Retour de votre caméra"
      className={`aspect-[4/3] w-full -scale-x-100 border-2 border-encre bg-encre object-cover ${className}`}
    />
  );
}
