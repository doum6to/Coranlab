import type { Metadata } from "next";

import { Episodes } from "@/components/stories/episodes";
import { COIN, HEART, PixelIcon, REEL } from "@/components/stories/pixel-icon";
import { CampScene, TrioScene, WorkshopScene } from "@/components/stories/scene-views";
import { SupportForm } from "@/components/stories/support-form";
import { Supporters, type BoardRow } from "@/components/stories/supporters";
import { STORIES, STORIES_COPY, euros } from "@/lib/stories/config";
import { SERIES } from "@/lib/stories/episodes";
import { getSupportState, type Supporter } from "@/lib/stories/donations";

// The figures come from the database at each visit.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Soutenir" };

const T = STORIES_COPY;
const BLOCKS = 30;

function ago(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  const f = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });
  if (s < 3600) return f.format(-Math.max(1, Math.round(s / 60)), "minute");
  if (s < 86400) return f.format(-Math.round(s / 3600), "hour");
  if (s < 86400 * 30) return f.format(-Math.round(s / 86400), "day");
  return f.format(-Math.round(s / (86400 * 30)), "month");
}
const row = (s: Supporter): BoardRow => ({ name: s.name, amount: euros(s.amountCents), when: ago(s.at), monthly: s.monthly });

export default async function SupportPage() {
  const state = await getSupportState();
  const goal = STORIES.goalCents;
  const ratio = goal ? Math.min(1, state.raisedCents / goal) : 0;
  const lit = state.raisedCents > 0 ? Math.max(1, Math.round(ratio * BLOCKS)) : 0;
  const percent = goal ? Math.floor(ratio * 100) : 0;

  return (
    <main className="mx-auto max-w-[1160px] px-5 pb-16 pt-8 sm:px-8 lg:pt-12">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_408px] lg:gap-10">
        <div className="flex min-w-0 flex-col gap-8">
          {/* Hero: the three main characters. The picture is the author's; what moves on it is drawn by code (components/stories/trio.ts). */}
          <section className="st-card overflow-hidden" aria-labelledby="st-hero">
            {/* Phone: the characters on top, the words under them. From a tablet up: words on the left, characters on the right. */}
            <div className="sm:flex sm:flex-row-reverse sm:items-stretch">
              <TrioScene className="shrink-0 sm:w-[46%]" />
              <div className="st-reveal flex min-w-0 flex-1 flex-col justify-center px-6 pb-8 pt-6 sm:px-8 sm:py-8 lg:pl-10">
                <p className="st-eyebrow">{T.hero.eyebrow}</p>
                <h1 id="st-hero" className="st-px mt-4 text-[2.75rem] !leading-[0.95] sm:text-[2.5rem] xl:text-[2.75rem]">
                  {T.hero.title[0]} <span className="block text-[var(--st-amber)]">{T.hero.title[1]}</span>
                </h1>
                <p className="mt-5 max-w-[34ch] text-[1.0625rem] leading-relaxed text-[#DCD3EE]">{T.hero.lead}</p>
                <a href="#soutien" className="st-btn mt-7 self-start lg:!hidden">{T.hero.cta}</a>
              </div>
            </div>
          </section>

          {/* Goal: real payments only. */}
          <section className="st-card px-6 py-8 sm:px-8 lg:px-10" aria-labelledby="st-goal">
            <h2 id="st-goal" className="st-px text-[2rem] sm:text-[2.25rem]">{T.goal.title}</h2>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <p className="st-figure text-[4.5rem] sm:text-[5.5rem]">{euros(state.raisedCents).replace(/\s?€$/, "")}<span className="ml-[0.18em] text-[0.62em]">€</span></p>
              {goal ? (
                <p className="pb-1 text-[1rem] text-[var(--st-muted)]">
                  {T.goal.raised} {T.goal.of} <strong className="font-bold text-[var(--st-cream)]">{euros(goal)}</strong> · {percent}&nbsp;%
                </p>
              ) : <p className="pb-1 text-[1rem] text-[var(--st-muted)]">{T.goal.raised}</p>}
            </div>
            {goal && (
              <div className="st-bar mt-5" style={{ ["--st-blocks" as string]: BLOCKS }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={T.goal.title}>
                {Array.from({ length: BLOCKS }, (_, i) => (
                  <i key={i} data-on={i < lit ? "" : undefined} data-next={i === lit ? "" : undefined} style={i < lit ? { animationDelay: `${300 + i * 45}ms` } : undefined} />
                ))}
              </div>
            )}
            <p className="mt-4 flex items-center gap-2.5 text-[0.9375rem] text-[var(--st-muted)]">
              <PixelIcon {...HEART} size={16} className="shrink-0" />
              {state.supporters === 0 ? T.goal.empty : `${state.supporters} ${state.supporters === 1 ? T.goal.supportersOne : T.goal.supportersMany}`}
            </p>
            <ul className="mt-8 grid gap-6 border-t-4 border-[#262052] pt-8 sm:grid-cols-2">
              {T.goal.points.map((p, i) => (
                <li key={p.title} className="flex gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-[var(--st-raised)]"><PixelIcon {...(i === 0 ? REEL : COIN)} size={22} /></span>
                  <div>
                    <h3 className="st-px text-[1.5rem] text-[var(--st-amber)]">{p.title}</h3>
                    <p className="mt-1 text-[0.9375rem] leading-relaxed text-[#DCD3EE]">{p.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* The amount picker stays in view on a wide screen. */}
        <aside id="soutien" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
          <section className="st-card px-6 py-8 sm:px-8" aria-labelledby="st-form">
            <p className="st-eyebrow">{T.form.eyebrow}</p>
            <h2 id="st-form" className="st-px mb-7 mt-3 text-[2rem]" style={{ textWrap: "balance" }}>{T.form.title}</h2>
            <SupportForm />
          </section>
        </aside>
      </div>

      {/* The finished episodes. Posters are frames of the episodes themselves. */}
      <section className="mt-16 lg:mt-24" aria-labelledby="st-episodes">
        <h2 id="st-episodes" className="st-px text-[2.5rem] sm:text-[2.75rem]">{T.episodes.title}</h2>
        <p className="mt-2 text-[1.0625rem] text-[var(--st-muted)]">{T.episodes.lead}</p>
        <Episodes />
      </section>

      {/* The three narrators around their fire: the author's drawings, brought to life by code (components/stories/camp.ts). */}
      <section className="st-card mt-16 overflow-hidden md:flex md:items-stretch lg:mt-24" aria-labelledby="st-camp">
        <CampScene className="aspect-[180/168] w-full shrink-0 md:w-[54%]" />
        <div className="flex min-w-0 flex-1 flex-col justify-center px-6 py-8 sm:px-8 lg:px-12">
          <h2 id="st-camp" className="st-px text-[2.5rem] sm:text-[2.75rem]">{T.camp.title}</h2>
          <p className="mt-3 max-w-[36ch] text-[1.0625rem] leading-relaxed text-[#DCD3EE]">{T.camp.lead}</p>
          <ul className="mt-7 grid gap-4">
            {SERIES.narrators.map((n) => (
              <li key={n.name} className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="st-tag st-px" style={{ background: n.color }}>{n.name}</span>
                <span className="text-[1.0625rem] text-[var(--st-muted)]">{n.kind}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* The workshop: five small scenes, each drawn and animated by code. */}
      <section className="mt-16 lg:mt-24" aria-labelledby="st-workshop">
        <h2 id="st-workshop" className="st-px text-[2.5rem] sm:text-[2.75rem]">{T.workshop.title}</h2>
        <p className="mt-2 text-[1.0625rem] text-[var(--st-muted)]">{T.workshop.lead}</p>
        <ol className="mt-8 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-5">
          {T.workshop.steps.map((s, i) => (
            <li key={s.title} className="flex gap-4 sm:block">
              <WorkshopScene index={i} className="st-card aspect-[8/5] w-[44%] shrink-0 self-start overflow-hidden sm:w-full" />
              <div className="min-w-0 sm:mt-5">
                <p className="st-px text-[1.25rem] text-[var(--st-amber)]">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="st-px mt-1 text-[1.625rem]">{s.title}</h3>
                <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-[var(--st-muted)]">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-10 max-w-[60ch] text-[1.0625rem] leading-relaxed text-[#DCD3EE]">{T.workshop.outro}</p>
      </section>

      <section className="mt-16 max-w-[720px] lg:mt-24" aria-labelledby="st-board">
        <h2 id="st-board" className="st-px text-[2.5rem] sm:text-[2.75rem]">{T.board.title}</h2>
        <Supporters recent={state.recent.map(row)} top={state.top.map(row)} />
      </section>
    </main>
  );
}
