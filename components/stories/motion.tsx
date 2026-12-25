"use client";

import { useEffect, useSyncExternalStore } from "react";

import { STORIES_COPY } from "@/lib/stories/config";

/**
 * Whether the scenes of the site play. The visitor's own choice comes first and is remembered;
 * without one, the site follows the computer. On Windows, "Animation effects" turned off reaches
 * every browser as "less motion": the scenes then start still, and a button offers to play them.
 */
const KEY = "st-motion";
const listeners = new Set<() => void>();
let choice: boolean | null | undefined;

function read(): boolean {
  if (choice === undefined) {
    try {
      const saved = window.localStorage.getItem(KEY);
      choice = saved === "on" ? true : saved === "off" ? false : null;
    } catch {
      choice = null;
    }
  }
  return choice ?? !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function subscribe(fn: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  listeners.add(fn);
  query.addEventListener("change", fn);
  return () => {
    listeners.delete(fn);
    query.removeEventListener("change", fn);
  };
}

function set(on: boolean) {
  choice = on;
  try {
    window.localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Private window: the choice holds until the page is closed.
  }
  listeners.forEach((fn) => fn());
}

export const useMotion = () => useSyncExternalStore(subscribe, read, () => true);

const T = STORIES_COPY.motion;

/** The switch in the header. It also tells the stylesheet what was chosen. */
export function MotionToggle() {
  const on = useMotion();
  useEffect(() => {
    document.querySelector<HTMLElement>(".st-root")?.setAttribute("data-motion", on ? "on" : "off");
  }, [on]);
  return (
    <button type="button" className="st-icon-btn" onClick={() => set(!on)} aria-label={on ? T.stop : T.play} title={on ? T.stop : T.play}>
      <svg viewBox="0 0 10 10" width={20} height={20} shapeRendering="crispEdges" fill="currentColor" aria-hidden>
        {on ? <path d="M2 1h2v8H2zM6 1h2v8H6z" /> : <path d="M2 0h2v1h1v1h1v1h1v1h1v2H7v1H6v1H5v1H4v1H2z" />}
      </svg>
    </button>
  );
}

/** Shown on the opening scene only while it stands still. */
export function MotionInvite({ className }: { className?: string }) {
  const on = useMotion();
  if (on) return null;
  return <button type="button" onClick={() => set(true)} className={`st-btn st-btn-dark ${className ?? ""}`}>{T.play}</button>;
}
