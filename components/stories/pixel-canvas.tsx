"use client";

import { useEffect, useRef } from "react";

/** Draws one frame of a scene on a tiny canvas. `t` is the time in seconds. */
export type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;

/**
 * A scene drawn by code on a very small canvas (a few thousand pixels), then enlarged without
 * smoothing: that is what gives the pixel art look. The logical height is fixed; the width
 * follows the shape of the box, so the same scene fills a phone and a desktop card.
 *
 * It runs at a low frame rate on purpose (pixel art moves in steps), stops while it is off
 * screen or the tab is hidden, and shows one still frame to people who asked for less motion.
 */
export function PixelCanvas({ paint, height, minWidth = 60, maxWidth = 320, fps = 12, label, className, still = 2 }: {
  paint: Painter;
  /** Logical height, in drawn pixels. */
  height: number;
  minWidth?: number;
  maxWidth?: number;
  fps?: number;
  /** What the scene shows, for screen readers. */
  label: string;
  className?: string;
  /** The moment (in seconds) shown as a still frame when motion is reduced. */
  still?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let raf = 0;
    let visible = true;
    let last = 0;
    const started = performance.now();

    const fit = () => {
      const r = el.getBoundingClientRect();
      if (r.height < 1) return;
      const w = Math.max(minWidth, Math.min(maxWidth, Math.round((height * r.width) / r.height)));
      if (cv.width !== w || cv.height !== height) {
        cv.width = w;
        cv.height = height;
      }
      ctx.imageSmoothingEnabled = false;
      if (reduce) paint(ctx, cv.width, cv.height, still);
    };

    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      if (now - last >= 1000 / fps) {
        last = now;
        // The first frame can be stamped slightly before `started`: time never goes below zero.
        paint(ctx, cv.width, cv.height, Math.max(0, now - started) / 1000);
      }
      raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (!reduce && !raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };

    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    }, { rootMargin: "80px" });
    io.observe(el);
    document.addEventListener("visibilitychange", wake);
    wake();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", wake);
    };
  }, [paint, height, minWidth, maxWidth, fps, still]);

  return (
    <div ref={box} className={className} role="img" aria-label={label}>
      <canvas ref={canvas} width={minWidth} height={height} className="block h-full w-full" style={{ imageRendering: "pixelated" }} />
    </div>
  );
}
