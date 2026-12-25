"use client";

import { useState } from "react";

import { STORIES_COPY } from "@/lib/stories/config";
import { EPISODES, POSTER_SIZE, duration } from "@/lib/stories/episodes";

const T = STORIES_COPY.episodes;

/** The finished episodes: a row of posters, and the summary of the chosen one under it. */
export function Episodes() {
  const [chosen, setChosen] = useState(0);
  const ep = EPISODES[chosen];
  return (
    <>
      <ul className="st-reel mt-6">
        {EPISODES.map((e, i) => (
          <li key={e.number} className="min-w-0">
            <button
              type="button"
              className="st-poster"
              aria-pressed={i === chosen}
              aria-controls="st-episode"
              onClick={(event) => {
                setChosen(i);
                event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={e.poster} alt={e.posterAlt} {...POSTER_SIZE} loading="lazy" decoding="async" />
              <span className="st-px mt-4 block text-[1.375rem] text-[var(--st-gold)]">{T.label} {e.number}</span>
              <span className="st-px mt-1 block text-[1.625rem]" style={{ textWrap: "balance" }}>{e.title}</span>
            </button>
          </li>
        ))}
      </ul>
      <article id="st-episode" aria-live="polite" className="st-card mt-6 px-6 py-7 sm:px-8 lg:px-10">
        <div key={ep.number} className="st-reveal gap-x-12 lg:grid lg:grid-cols-[minmax(0,1fr)_260px]">
          <div>
            <h3 className="st-px text-[2rem] sm:text-[2.25rem]">{ep.title}</h3>
            <p className="mt-3 max-w-[66ch] text-[1.0625rem] leading-relaxed text-[#E9DDEB]">{ep.summary}</p>
          </div>
          <div className="mt-6 border-t-4 border-[var(--st-raised)] pt-5 lg:mt-0 lg:border-l-4 lg:border-t-0 lg:pl-8 lg:pt-0">
            <p className="st-px text-[1.375rem] text-[var(--st-gold)]">{duration(ep.seconds)}</p>
            <p className="mt-4 text-[0.875rem] text-[var(--st-muted)]">{ep.sources.length > 1 ? T.sourcesMany : T.sources}</p>
            <ul className="mt-1 text-[1rem] leading-relaxed">
              {ep.sources.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </div>
        </div>
      </article>
    </>
  );
}
