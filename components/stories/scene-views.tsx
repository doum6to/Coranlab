"use client";

import { useEffect, useMemo, useState } from "react";

import { CAMP_BG, CAMP_MAX_H, CAMP_MIN_H, CAMP_SHEET, CAMP_W, makeCampPainter } from "./camp";
import { PixelCanvas } from "./pixel-canvas";
import { TRIO_SIZE, TRIO_SRC, makeTrioPainter } from "./trio";
import { paintBurst, paintDialogue, paintFrames, paintGrid, paintScript, paintTimeline } from "./scenes";

const TRIO_LABEL = "Les trois personnages des histoires sous un ciel étoilé : Inès la taupe, avec ses lunettes rondes et son foulard rose, Ammi Bachir la tortue, avec sa barbe blanche, et Sami le dromadaire, avec sa tunique rayée.";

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

/** The campfire where the three of them tell the stories: see camp.ts. */
export function CampScene({ className }: { className?: string }) {
  const [bg, setBg] = useState<HTMLImageElement | null>(null);
  const [sheet, setSheet] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    const load = (src: string, done: (el: HTMLImageElement) => void) => {
      const el = new Image();
      el.onload = () => done(el);
      el.src = src;
    };
    load(CAMP_BG, setBg);
    load(CAMP_SHEET, setSheet);
  }, []);
  const paint = useMemo(() => makeCampPainter(bg, sheet), [bg, sheet]);
  return <PixelCanvas paint={paint} height={CAMP_MIN_H} minWidth={CAMP_W} maxWidth={CAMP_W} maxHeight={CAMP_MAX_H} fps={12} still={1} className={className} label="Au coucher du soleil, Sami, Inès et Ammi Bachir discutent assis autour d'un feu de camp." />;
}

const WORKSHOP = [
  { paint: paintScript, label: "Des lignes s'écrivent sur une page." },
  { paint: paintGrid, label: "Une petite maison se construit carré par carré sur une grille." },
  { paint: paintFrames, label: "Trois dessins d'une flamme défilent l'un après l'autre." },
  { paint: paintDialogue, label: "Une réplique s'écrit lettre par lettre dans sa boîte de dialogue, avec le son qui l'accompagne." },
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
