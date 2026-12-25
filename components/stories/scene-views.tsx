"use client";

import { PixelCanvas } from "./pixel-canvas";
import { paintBurst, paintDesertNight, paintFrames, paintGrid, paintScript, paintTimeline, paintWave } from "./scenes";

/** The night desert at the top of the support page. */
export function HeroScene({ className }: { className?: string }) {
  return <PixelCanvas paint={paintDesertNight} height={120} minWidth={104} maxWidth={300} fps={12} still={3} className={className} label="Un désert la nuit, dessiné en pixel art : une maison à la porte éclairée, un puits, un palmier, une grotte au loin et une lanterne au premier plan." />;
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
