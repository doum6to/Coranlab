"use client";

import { useEffect, useMemo, useState } from "react";

import { STORIES_COPY } from "@/lib/stories/config";
import { EPISODES } from "@/lib/stories/episodes";

import { CAMP_BG, campGrid, makeCampPainter, makeDialoguePainter } from "./camp";
import { ATLAS, CAST_SIZE, CAST_SRC, type Pose } from "./cast";
import { MotionInvite, useMotion } from "./motion";
import { PixelCanvas } from "./pixel-canvas";
import { SayBox, useTalk } from "./say";
import { paintBurst } from "./scenes";
import { TRIO_SIZE, TRIO_SRC, makeTrioPainter } from "./trio";
import { SETS, makeGrid, makeJar, makeRun, makeScreening, makeScript, makeWalk } from "./workshop";

/** Loads pictures for a scene. Each one is null until it has arrived. */
function useImages(...srcs: string[]): (HTMLImageElement | null)[] {
  const key = srcs.join("|");
  const [images, setImages] = useState<(HTMLImageElement | null)[]>(() => srcs.map(() => null));
  useEffect(() => {
    let alive = true;
    key.split("|").forEach((src, i) => {
      const el = new Image();
      el.onload = () => alive && setImages((all) => all.map((old, k) => (k === i ? el : old)));
      el.src = src;
    });
    return () => { alive = false; };
  }, [key]);
  return images;
}

/** The opening of the page: the three narrators around their fire, talking to the visitor. */
export function CampHero({ children }: { children: React.ReactNode }) {
  const [bg, sheet] = useImages(CAMP_BG, CAST_SRC);
  const lines = STORIES_COPY.camp.lines;
  const state = useTalk(lines);
  const paint = useMemo(() => makeCampPainter(bg, sheet, state.talk), [bg, sheet, state.talk]);
  return (
    <section className="st-hero" aria-labelledby="st-hero">
      <PixelCanvas paint={paint} height={190} grid={campGrid} still={1} className="absolute inset-0" label={STORIES_COPY.camp.alt} />
      <div className="relative mx-auto flex h-full max-w-[1160px] flex-col px-5 pb-6 pt-7 sm:px-8 sm:pt-9 lg:pb-14 lg:pt-10">
        <div className="order-2 mt-10 w-full sm:max-w-[500px] sm:self-center lg:absolute lg:right-8 lg:top-12 lg:mt-0 lg:w-[480px]">
          <SayBox lines={lines} state={state} portrait />
        </div>
        {children}
        <MotionInvite className="order-4 mb-3 self-center lg:absolute lg:bottom-8 lg:right-8 lg:mb-0" />
      </div>
    </section>
  );
}

const STEP = "st-frame w-full";
const box = { height: 128, minWidth: 128, maxWidth: 200 } as const;

function ScriptScene({ className, label }: { className: string; label: string }) {
  const [set, sheet] = useImages(SETS.library, CAST_SRC);
  const paint = useMemo(() => makeScript(set, sheet), [set, sheet]);
  return <PixelCanvas {...box} paint={paint} still={8} className={className} label={label} />;
}
function GridScene({ className, label }: { className: string; label: string }) {
  const [set, sheet] = useImages(SETS.garden, CAST_SRC);
  const paint = useMemo(() => makeGrid(set, sheet), [set, sheet]);
  return <PixelCanvas {...box} paint={paint} still={3.2} className={className} label={label} />;
}
function RunScene({ className, label }: { className: string; label: string }) {
  const [set, sheet] = useImages(SETS.desert, CAST_SRC);
  const paint = useMemo(() => makeRun(set, sheet), [set, sheet]);
  return <PixelCanvas {...box} paint={paint} still={2.4} className={className} label={label} />;
}
function DialogueScene({ className, label }: { className: string; label: string }) {
  const [bg, sheet] = useImages(CAMP_BG, CAST_SRC);
  const lines = STORIES_COPY.workshop.dialogue;
  const state = useTalk(lines);
  const paint = useMemo(() => makeDialoguePainter(bg, sheet, state.talk), [bg, sheet, state.talk]);
  return (
    <div className={`relative ${className}`}>
      <PixelCanvas {...box} paint={paint} still={1} className="absolute inset-0" label={label} />
      <div className="absolute inset-x-4 top-7"><SayBox lines={lines} state={state} /></div>
    </div>
  );
}
function ScreeningScene({ className, label }: { className: string; label: string }) {
  const [bg, sheet, ...posters] = useImages(CAMP_BG, CAST_SRC, ...EPISODES.map((e) => e.poster));
  // The pictures arrive one by one: the painter is made again each time.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const paint = useMemo(() => makeScreening(bg, sheet, posters), [bg, sheet, ...posters]);
  return <PixelCanvas {...box} paint={paint} still={7.5} className={className} label={label} />;
}

const WORKSHOP = [ScriptScene, GridScene, RunScene, DialogueScene, ScreeningScene] as const;

/** One of the five scenes of the workshop, played by the characters. */
export function WorkshopScene({ index, className }: { index: number; className?: string }) {
  const Scene = WORKSHOP[index % WORKSHOP.length];
  return <Scene className={`${STEP} ${className ?? ""}`} label={STORIES_COPY.workshop.steps[index].alt} />;
}

/** Same pixel size whatever the height of the section: the sky simply goes on above. */
const walkGrid = (w: number, h: number) => {
  const px = w >= 1024 ? 2.75 : w >= 640 ? 2.4 : 2;
  return [Math.round(w / px), Math.round(h / px)] as const;
};

/** The man and his dog on the road at night, at the very end of the page. */
export function WalkScene({ className }: { className?: string }) {
  const [set, sheet] = useImages(SETS.path, CAST_SRC);
  const paint = useMemo(() => makeWalk(set, sheet), [set, sheet]);
  return <PixelCanvas paint={paint} height={170} grid={walkGrid} still={6} className={className} label={STORIES_COPY.board.alt} />;
}

/** The jar of the counter: empty at zero, then gold. */
export function JarScene({ ratio, className }: { ratio: number; className?: string }) {
  const [sheet] = useImages(CAST_SRC);
  const paint = useMemo(() => makeJar(sheet, ratio), [sheet, ratio]);
  return <PixelCanvas paint={paint} height={38} minWidth={34} maxWidth={34} still={0.3} className={className} label="" />;
}

/** Sami next to the amounts: he reacts to the one that is chosen. */
export function SamiReacts({ amount, className }: { amount: number; className?: string }) {
  const motion = useMotion();
  const settled: Pose = amount >= 25 ? "samiTouch" : "samiSit";
  const [pose, setPose] = useState<Pose>("samiSit");
  useEffect(() => {
    if (!motion) { setPose(settled); return; }
    setPose(amount >= 250 ? "samiJump" : amount >= 100 ? "samiGasp" : amount >= 25 ? "samiTouch" : "samiSip");
    const id = setTimeout(() => setPose(settled), 1300);
    return () => clearTimeout(id);
  }, [amount, settled, motion]);
  const [x, y, w, h, ox, oy] = ATLAS[pose];
  return (
    <span aria-hidden className={`st-sprite ${className ?? ""}`} style={{ width: "calc(92px * var(--k))", height: "calc(100px * var(--k))" }}>
      <span style={{
        left: `calc(${ox - 24}px * var(--k))`, top: `calc(${oy - 23}px * var(--k))`, width: `calc(${w}px * var(--k))`, height: `calc(${h}px * var(--k))`,
        backgroundImage: `url(${CAST_SRC})`, backgroundSize: `calc(${CAST_SIZE.width}px * var(--k)) auto`, backgroundPosition: `calc(${-x}px * var(--k)) calc(${-y}px * var(--k))`,
      }} />
    </span>
  );
}

/**
 * The picture of the three of them together, on the thank-you page. It is shown at once as a
 * plain image; the canvas above it redraws it with what moves (blinks, stars, fireflies).
 */
export function TrioScene({ className }: { className?: string }) {
  const [img] = useImages(TRIO_SRC);
  const paint = useMemo(() => makeTrioPainter(img), [img]);
  return (
    <div className={`relative bg-[#184E58] ${className ?? ""}`}>
      <div className="aspect-square w-full" aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={TRIO_SRC} alt={STORIES_COPY.thanks.alt} width={TRIO_SIZE} height={TRIO_SIZE} className="absolute inset-x-0 bottom-0 aspect-square h-auto w-full" style={{ imageRendering: "pixelated" }} />
      <PixelCanvas paint={paint} height={TRIO_SIZE} minWidth={TRIO_SIZE} maxWidth={TRIO_SIZE} maxHeight={TRIO_SIZE * 3} fps={12} still={1} className="absolute inset-0" label="" />
    </div>
  );
}

/** Pixel fireworks above the thank-you message. */
export function BurstScene({ className }: { className?: string }) {
  return <PixelCanvas paint={paintBurst} height={110} minWidth={80} maxWidth={260} fps={14} still={1.4} className={className} label="" />;
}
