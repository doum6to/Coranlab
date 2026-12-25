"use client";

import { useEffect, useRef, useState } from "react";

import { SERIES } from "@/lib/stories/episodes";

import type { Talk, Who } from "./camp";
import { ATLAS, CAST_SIZE, CAST_SRC, type Pose } from "./cast";
import { useMotion } from "./motion";

/** One line of dialogue. The part between asterisks is shown in gold, as in the episodes. */
export type Line = { who: Who; text: string };

const NAMES: Record<Who, { name: string; color: string }> = { sami: SERIES.narrators[0], ines: SERIES.narrators[1], ammi: SERIES.narrators[2] };
const LETTER = 45;
const PAUSE = 2600;

/** Plays the lines one after the other, letter by letter. Stands on the first one while motion is off. */
export function useTalk(lines: readonly Line[]) {
  const motion = useMotion();
  const [at, setAt] = useState({ line: 0, letters: 0 });
  const talk = useRef<Talk>({ who: null, typing: false });
  const line = lines[at.line];
  const length = line.text.replace(/\*/g, "").length;
  const letters = motion ? at.letters : length;
  talk.current = { who: line.who, typing: motion && letters < length };

  useEffect(() => {
    if (!motion) return;
    const typing = at.letters < length;
    const id = setTimeout(() => setAt(typing ? { line: at.line, letters: at.letters + 1 } : { line: (at.line + 1) % lines.length, letters: 0 }), typing ? LETTER : PAUSE);
    return () => clearTimeout(id);
  }, [motion, at, length, lines.length]);

  return { line, letters, typing: motion && letters < length, talk };
}

/** The bust of a character, cut out of the pose sheet and enlarged. */
function Portrait({ pose, rows }: { pose: Pose; rows: number }) {
  const [x, y, w] = ATLAS[pose];
  return (
    <span aria-hidden className="st-portrait" style={{
      width: `calc(${w}px * var(--k))`, height: `calc(${rows}px * var(--k))`,
      backgroundImage: `url(${CAST_SRC})`, backgroundSize: `calc(${CAST_SIZE.width}px * var(--k)) auto`, backgroundPosition: `calc(${-x}px * var(--k)) calc(${-y}px * var(--k))`,
    }} />
  );
}
const BUST: Record<Who, Pose> = { sami: "samiArms", ines: "inesHands", ammi: "ammiSit" };

function Typed({ text, letters }: { text: string; letters: number }) {
  let left = letters;
  return (
    <>
      {text.split("*").map((part, i) => {
        const shown = part.slice(0, Math.max(0, left));
        left -= part.length;
        return <span key={i} className={i % 2 ? "text-[var(--st-gold)]" : undefined}>{shown}</span>;
      })}
    </>
  );
}

/** The dialogue box of the episodes: a name tag cut at an angle, the bust of who speaks, the line. */
export function SayBox({ lines, state, portrait = false, className }: { lines: readonly Line[]; state: ReturnType<typeof useTalk>; portrait?: boolean; className?: string }) {
  const { line, letters, typing } = state;
  const left = line.who === "sami";
  return (
    <div className={`st-say ${portrait ? "st-say-big" : ""} ${className ?? ""}`} data-side={left ? "left" : "right"}>
      <ul className="sr-only">
        {lines.map((l, i) => <li key={i}>{NAMES[l.who].name} : {l.text.replace(/\*/g, "")}</li>)}
      </ul>
      <span aria-hidden className="st-say-tag"><span className="st-tag st-px" style={{ background: NAMES[line.who].color }}>{NAMES[line.who].name}</span></span>
      {portrait && <Portrait pose={BUST[line.who]} rows={56} />}
      <p aria-hidden className="st-px st-say-text"><Typed text={line.text} letters={letters} /></p>
      {!typing && <i aria-hidden className="st-say-next" />}
    </div>
  );
}
