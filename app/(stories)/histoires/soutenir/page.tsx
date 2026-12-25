import type { Metadata } from "next";

import { Episodes } from "@/components/stories/episodes";
import { CampHero, JarScene, VigilScene, WorkshopScene } from "@/components/stories/scene-views";
import { SupportForm } from "@/components/stories/support-form";
import { Supporters, type BoardRow } from "@/components/stories/supporters";
import { STORIES_COPY, euros, goalFor } from "@/lib/stories/config";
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
  const { goal, reached, ratio } = goalFor(state.raisedCents);
  const lit = state.raisedCents > 0 ? Math.max(1, Math.floor(ratio * BLOCKS)) : 0;
  const percent = Math.floor(ratio * 100);
  const figure = euros(state.raisedCents).replace(/\s?€$/, "");

  return (
    <main>
      {/* The opening: the narrators around their fire (components/stories/camp.ts). */}
      <CampHero>
        <h1 id="st-hero" className="st-px st-title st-reveal order-1 max-w-[17ch] text-[3rem] max-[359px]:text-[2.5rem] !leading-[0.95] sm:max-w-[24ch] sm:text-[4rem] lg:mt-[3.5rem] lg:max-w-[14ch] lg:text-[4.75rem]">
          {T.hero.title[0]} <span className="text-[var(--st-gold)]">{T.hero.title[1]}</span>
        </h1>
        <p className="order-1 mt-16 hidden max-w-[36ch] xl:max-w-[42ch] text-[1.0625rem] leading-relaxed lg:block">{T.hero.lead}</p>
        <a href="#soutien" className="st-btn order-5 mt-auto w-full sm:w-auto sm:self-center lg:order-1 lg:ml-1 lg:mt-7 lg:self-start">{T.hero.cta}</a>
      </CampHero>

      <div className="st-soil">
        <div className="mx-auto grid max-w-[1160px] grid-cols-[minmax(0,1fr)] gap-14 px-5 pb-16 pt-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_428px] lg:gap-16 lg:pb-24 lg:pt-16">
          <section aria-labelledby="st-goal">
            <p className="mb-10 text-[1.0625rem] leading-relaxed text-[#EBD9CF] lg:hidden">{T.hero.lead}</p>
            <h2 id="st-goal" className="st-px text-[2.75rem] sm:text-[3.25rem]" style={{ textWrap: "balance" }}>{T.goal.title}</h2>
            {/* Real payments only. */}
            <div className="mt-7 flex items-end gap-5 sm:gap-8">
              <JarScene ratio={ratio} className="aspect-[34/38] w-[34%] max-w-[170px] shrink-0" />
              <div className="min-w-0 pb-2">
                <p className={`st-figure whitespace-nowrap ${figure.length <= 3 ? "text-[6rem] sm:text-[8rem]" : figure.length <= 5 ? "text-[4rem] sm:text-[7rem]" : figure.length <= 7 ? "text-[2.75rem] sm:text-[5rem]" : "text-[2.25rem] sm:text-[5rem] lg:text-[3.75rem] xl:text-[5rem]"}`}>{figure}<span className="ml-[0.12em] text-[0.6em]">€</span></p>
                <p className="mt-4 text-[1rem] text-[var(--st-muted)]">
                  {T.goal.raised} {T.goal.of} <strong className="font-bold text-[var(--st-cream)]">{euros(goal)}</strong> ·&nbsp;{percent}&nbsp;%
                </p>
              </div>
            </div>
            <div className="st-bar mt-6" style={{ ["--st-blocks" as string]: BLOCKS }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={T.goal.title}>
              {Array.from({ length: BLOCKS }, (_, i) => (
                <i key={i} data-on={i < lit ? "" : undefined} data-next={i === lit ? "" : undefined} style={i < lit ? { animationDelay: `${300 + i * 45}ms` } : undefined} />
              ))}
            </div>
            {reached !== null && (
              <p className="mt-4 text-[1rem] font-bold text-[var(--st-gold)]">
                {(reached < goal ? T.goal.reached : T.goal.allReached).replace("{done}", euros(reached)).replace("{goal}", euros(goal))}
              </p>
            )}
            <p className="mt-4 text-[1rem] text-[#EBD9CF]">
              {state.supporters === 0 ? T.goal.empty : `${state.supporters} ${state.supporters === 1 ? T.goal.supportersOne : T.goal.supportersMany}`}
            </p>
            <dl className="mt-10 grid gap-7 sm:grid-cols-2 sm:gap-10">
              {T.goal.points.map((p) => (
                <div key={p.title}>
                  <dt className="st-px text-[1.75rem] text-[var(--st-gold)]">{p.title}</dt>
                  <dd className="mt-2 text-[1rem] leading-relaxed text-[#EBD9CF]">{p.text}</dd>
                </div>
              ))}
            </dl>
          </section>

          <aside id="soutien" className="scroll-mt-20 lg:self-start">
            <section className="st-paper px-6 pb-8 pt-7 sm:px-8" aria-labelledby="st-form">
              <SupportForm />
            </section>
          </aside>
        </div>
      </div>

      {/* The finished episodes. Posters are frames of the episodes themselves. */}
      <section className="st-cave" aria-labelledby="st-episodes">
        <div className="st-dither bg-[#37231F]" aria-hidden />
        <div className="mx-auto max-w-[1160px] px-5 pb-16 pt-12 sm:px-8 lg:pb-24 lg:pt-16">
          <h2 id="st-episodes" className="st-px text-[2.75rem] sm:text-[3.5rem]">{T.episodes.title}</h2>
          <p className="mt-2 text-[1.0625rem] text-[var(--st-muted)]">{T.episodes.lead}</p>
          <Episodes />
        </div>
      </section>

      {/* The workshop: five scenes played by the characters (components/stories/workshop.ts). */}
      <section className="st-day" aria-labelledby="st-workshop">
        <div className="st-dither bg-[#17213F]" aria-hidden />
        <div className="mx-auto max-w-[1160px] px-5 pb-16 pt-12 sm:px-8 lg:pb-24 lg:pt-16">
          <h2 id="st-workshop" className="st-px text-[2.75rem] sm:text-[3.5rem]">{T.workshop.title}</h2>
          <p className="mt-2 text-[1.0625rem] text-[var(--st-muted)]">{T.workshop.lead}</p>
          <ol className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-6">
            {T.workshop.steps.map((s, i) => (
              <li key={s.title} className={i < 2 ? "md:col-span-3" : "md:col-span-2"}>
                <WorkshopScene index={i} className={i < 2 ? "aspect-[7/5]" : i === 3 ? "aspect-[8/7]" : "aspect-[7/5] md:aspect-[8/7]"} />
                <h3 className="st-px mt-6 text-[2rem]"><span className="text-[#B4354B]">{i + 1}.</span> {s.title}</h3>
                <p className="mt-1.5 max-w-[46ch] text-[1rem] leading-relaxed text-[var(--st-muted)]">{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-14 max-w-[56ch] text-[1.125rem] leading-relaxed">{T.workshop.outro}</p>
          <a href="#soutien" className="st-btn mt-6 ml-1">{T.hero.cta}</a>
        </div>
      </section>

      {/* Night falls again on the supporters and on the last fire. */}
      <section className="st-night relative overflow-hidden" aria-labelledby="st-board">
        <VigilScene className="absolute inset-0" />
        <div className="st-dither relative bg-[#F9E7B9]" aria-hidden />
        <div className="relative mx-auto max-w-[1160px] px-5 pb-[360px] pt-12 sm:px-8 sm:pb-[440px] lg:pb-[480px] lg:pt-16">
          <div className="max-w-[720px]">
            <h2 id="st-board" className="st-px text-[2.75rem] sm:text-[3.5rem]">{T.board.title}</h2>
            <Supporters recent={state.recent.map(row)} top={state.top.map(row)} />
          </div>
        </div>
      </section>
    </main>
  );
}
