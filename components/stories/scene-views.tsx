"use client";

import { useEffect, useMemo, useState } from "react";

import { PixelCanvas } from "./pixel-canvas";
import { TRIO_SIZE, TRIO_SRC, makeTrioPainter } from "./trio";
import { paintBurst, paintDesertNight, paintFrames, paintGrid, paintScript, paintTimeline, paintWave } from "./scenes";

const TRIO_LABEL = "Les trois personnages des histoires, en pixel art sous un ciel étoilé : la taupe aux lunettes rondes et au foulard rose, la vieille tortue à la barbe blanche et le chameau à la tunique rayée.";

/**
 * The three main characters at the top of the support page. The picture is shown at once as a
 * plain image; the canvas above it redraws it with what moves (blinks, stars, fireflies).
 * The box is at least square. When its neighbour makes it taller, the sky goes on above.
 */
export function TrioScene({ className }: { className?: string }) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    const el = new Image();
    el.onload = () => setImg(el);
    el.src = TRIO_SRC;
  }, []);
  const paint = useMemo(() => makeTrioPainter(img), [img]);
  return (
    <div className={`relative bg-[#184E58] ${className ?? ""}`}>
      <div className="aspect-square w-full" aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={TRIO_SRC} alt={TRIO_LABEL} width={TRIO_SIZE} height={TRIO_SIZE} className="absolute inset-x-0 bottom-0 aspect-square h-auto w-full" style={{ imageRendering: "pixelated" }} />
      <PixelCanvas paint={paint} height={TRIO_SIZE} minWidth={TRIO_SIZE} maxWidth={TRIO_SIZE} maxHeight={TRIO_SIZE * 3} fps={12} still={1} className="absolute inset-0" label="" />
    </div>
  );
}

/** The night desert that closes the page. */
export function DesertScene({ className }: { className?: string }) {
  return <PixelCanvas paint={paintDesertNight} height={120} minWidth={150} maxWidth={460} fps={12} still={3} className={className} label="Un désert la nuit, dessiné en pixel art : une maison à la porte éclairée, un puits, un palmier, une grotte au loin et une lanterne au premier plan." />;
}

const WORKSHOP = [
  { paint: paintScript, label: "Des lignes s'écrivent sur une page." },
  { paint: paintGrid, label: "Une petite maison se construit carré par carré sur une grille." },
  { paint: paintFrames, label: "Trois dessins d'une flamme défilent l'un après l'autre." },
  { paint: paintWave, label: "Un micro et l'onde sonore qu'il enregistre." },
  { paint: paintTimeline, label: "Une table de montage dont la tête de lecture avance." },
] as const;

/** One of the five small scenes of the workshop. */
export function WorkshopScene({ index, className }: { index: number; className?: string }) {
  const scene = WORKSHOP[index % WORKSHOP.length];
  return <PixelCanvas paint={scene.paint} height={60} minWidth={80} maxWidth={140} fps={12} still={4.2} className={className} label={scene.label} />;
}

/** Pixel fireworks behind the thank-you message. */
export function BurstScene({ className }: { className?: string }) {
  return <PixelCanvas paint={paintBurst} height={110} minWidth={80} maxWidth={260} fps={14} still={1.4} className={className} label="Un feu d'artifice en pixel art." />;
}
