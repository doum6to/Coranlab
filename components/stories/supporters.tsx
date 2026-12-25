"use client";

import { useState } from "react";

import { STORIES_COPY } from "@/lib/stories/config";

const T = STORIES_COPY.board;

export type BoardRow = { name: string | null; amount: string; when: string; monthly: boolean };

/** The public list of supporters: most recent, or biggest. Names appear only when their owner asked. */
export function Supporters({ recent, top }: { recent: BoardRow[]; top: BoardRow[] }) {
  const [tab, setTab] = useState<"recent" | "top">("recent");
  const rows = tab === "recent" ? recent : top;
  if (recent.length === 0) return <p className="mt-4 text-[1rem] text-[var(--st-muted)]">{T.empty}</p>;
  return (
    <div>
      <div className="mt-5 inline-flex gap-1 bg-[var(--st-surface)] p-1" role="tablist" aria-label={T.title}>
        {(["recent", "top"] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className="st-tab st-px">{k === "recent" ? T.recent : T.top}</button>
        ))}
      </div>
      <ul className="mt-4">
        {rows.map((r, i) => (
          <li key={`${tab}-${i}`} className="st-row flex items-baseline gap-3 py-3.5" style={{ animationDelay: `${i * 45}ms` }}>
            <span className={`min-w-0 flex-1 truncate text-[1rem] ${r.name ? "font-semibold" : "italic text-[var(--st-muted)]"}`}>{r.name ?? T.anonymous}</span>
            <span className="shrink-0 text-right text-[0.8125rem] text-[var(--st-muted)]">{r.monthly ? `${T.monthly} · ${r.when}` : r.when}</span>
            <span className="st-px shrink-0 text-[1.5rem]">{r.amount}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
