"use client";

import { useEffect, useSyncExternalStore } from "react";

import { STORIES_COPY } from "@/lib/stories/config";

/**
 * Whether the scenes of the site play. They always start by themselves, whatever the computer
 * asks for (the author's choice: Windows with "Animation effects" off made the site look
 * frozen). The pause button of the header stills them, and that choice is remembered.
 */
const KEY = "st-motion";
const listeners = new Set<() => void>();
let choice: boolean | undefined;

function read(): boolean {
  if (choice === undefined) {
    try {
      choice = window.localStorage.getItem(KEY) !== "off";
    } catch {
      choice = true;
    }
  }
  return choice;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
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
