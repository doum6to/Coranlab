"use client";

import { useEffect, useRef } from "react";

import { useMotion } from "./motion";

/** Draws one frame of a scene on a tiny canvas. `t` is the time in seconds. */
export type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;

/**
 * A scene drawn by code on a very small grid (a few thousand pixels), then enlarged without
 * smoothing: that is what gives the pixel art look. The logical height is fixed; the width
 * follows the shape of the box, so the same scene fills a phone and a desktop card.
 *
 * The grid is enlarged by a whole number onto the visible canvas, which the browser then fits
 * to the box: every drawn pixel keeps the same size on screen, whatever the box measures.
 *
 * It runs at a low frame rate on purpose (pixel art moves in steps), stops while it is off
 * screen or the tab is hidden, and shows one still frame once the visitor has paused (see motion.tsx).
 */
export function PixelCanvas({ paint, height, minWidth = 60, maxWidth = 320, maxHeight, grid: size, fps = 12, label, className, still = 2 }: {
  paint: Painter;
  /** Logical height, in drawn pixels. */
  height: number;
  minWidth?: number;
  maxWidth?: number;
  /**
   * For a scene of fixed width (minWidth = maxWidth) that may grow upwards instead: the
   * logical height then follows the box, between `height` and this value.
   */
  maxHeight?: number;
  /** Full control instead of the four values above: the grid for a box of this size on screen. */
  grid?: (boxWidth: number, boxHeight: number) => readonly [number, number];
  fps?: number;
  /** What the scene shows, for screen readers. Empty when something else already says it. */
  label: string;
  className?: string;
  /** The moment (in seconds) shown as a still frame when the visitor has paused. */
  still?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const motion = useMotion();

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const ctx = cv.getContext("2d");
    // The small grid the scene is painted on.
    const grid = document.createElement("canvas");
    const gctx = grid.getContext("2d");
    if (!ctx || !gctx) return;
    const reduce = !motion;

    let raf = 0;
    let visible = true;
    let last = 0;
    const started = performance.now();

    const fit = () => {
      const r = el.getBoundingClientRect();
      if (r.height < 1 || r.width < 1) return;
      const chosen = size?.(r.width, r.height);
      const w = chosen ? chosen[0] : Math.max(minWidth, Math.min(maxWidth, Math.round((height * r.width) / r.height)));
      const h = chosen ? chosen[1] : maxHeight ? Math.max(height, Math.min(maxHeight, Math.round((w * r.height) / r.width))) : height;
      if (grid.width !== w || grid.height !== h) {
        grid.width = w;
        grid.height = h;
      }
      const scale = Math.max(1, Math.min(Math.ceil((r.width * (window.devicePixelRatio || 1)) / w), Math.max(1, Math.floor(2600 / w))));
      if (cv.width !== w * scale || cv.height !== h * scale) {
        cv.width = w * scale;
        cv.height = h * scale;
      }
      draw(reduce ? still : shown);
    };

    let shown = 0;
    const draw = (t: number) => {
      shown = t;
      gctx.imageSmoothingEnabled = false;
      paint(gctx, grid.width, grid.height, t);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(grid, 0, 0, cv.width, cv.height);
    };

    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      if (now - last >= 1000 / fps) {
        last = now;
        // The first frame can be stamped slightly before `started`: time never goes below zero.
        draw(Math.max(0, now - started) / 1000);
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
  }, [paint, height, minWidth, maxWidth, maxHeight, size, fps, still, motion]);

  return (
    <div ref={box} className={className} role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true}>
      <canvas ref={canvas} width={minWidth} height={height} className="block h-full w-full" />
    </div>
  );
}
