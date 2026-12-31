"use client";

import { useEffect, useState } from "react";
import { RotateCw, Sparkles } from "lucide-react";

import { KOJI_CROP, RiveAnim } from "@/app/(sales)/commencer/ui";
import { Choice, MatchBoard, WordPrompt } from "@/app/lesson/exercises/choice";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { Translit } from "@/components/translit";
import { fx } from "@/components/fx";
import { ShinyButton } from "@/components/ui/shiny-button";
import { AFTER_ANSWER_MS, SpeakButton, playWord, preloadWords, stopWord, useUnlockWordAudio } from "@/components/word-audio";
import { cn } from "@/lib/utils";

/**
 * A short lesson made of the app's own exercises: four words to discover, to pair up, one
 * question, then the verse they make together (An-Nazi'at 79:41). All four have a voice clip,
 * whose exact spelling is the key in lib/word-audio-manifest.json.
 */
const WORDS = [
  { id: 1, arabicText: "جَنَّة", frenchText: "le Paradis" },
  { id: 2, arabicText: "مَأۡوَىٰ", frenchText: "le refuge" },
  { id: 3, arabicText: "هِيَ", frenchText: "elle, c'est" },
  { id: 4, arabicText: "إِنَّ", frenchText: "certes" },
];
const PAIRS = WORDS.map((w) => ({ ...w, pairIndex: null }));
const VERSE = [
  { ar: "فَإِنَّ", ph: "fa-inna", word: 4 },
  { ar: "ٱلْجَنَّةَ", ph: "al-jannata", word: 1 },
  { ar: "هِىَ", ph: "hiya", word: 3 },
  { ar: "ٱلْمَأْوَىٰ", ph: "al-ma'wâ", word: 2 },
];
const ASKED = WORDS[1];
const CHOICES = ["le cœur", "le refuge", "la lumière", "le chemin"];

const TITLES = ["Découvre les mots", "Relie les paires", "Que veut dire ce mot ?", "Tu comprends ce verset"];
type Step = 0 | 1 | 2 | 3;

export default function MiniLesson() {
  const [step, setStep] = useState<Step>(0);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [paired, setPaired] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [status, setStatus] = useState<"none" | "correct" | "wrong">("none");
  const [xp, setXp] = useState(0);

  useUnlockWordAudio();
  useEffect(() => preloadWords(WORDS.map((w) => w.arabicText)), []);

  const answered = (step === 1 && paired) || (step === 2 && status !== "none");
  const ok = step === 1 ? paired : status === "correct";
  const done = step + (answered ? 1 : 0);

  function go(next: Step) {
    stopWord();
    fx.next();
    setStep(next);
  }
  function check() {
    const right = picked === ASKED.frenchText;
    setStatus(right ? "correct" : "wrong");
    if (right) {
      fx.correct();
      setXp((x) => x + 10);
    } else fx.wrong();
    window.setTimeout(() => void playWord(ASKED.arabicText), AFTER_ANSWER_MS);
  }
  function restart() {
    setFlipped([]);
    setPaired(false);
    setPicked(null);
    setStatus("none");
    setXp(0);
    go(0);
  }

  return (
    <LocaleProvider locale="fr">
      <div className="my-5 flex min-h-[604px] flex-col overflow-hidden rounded-[28px] border-2 border-[#E8E8E8] bg-white tracking-normal text-brilliant-text" data-step={step}>
        <div className="flex items-center gap-4 px-5 pt-5">
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#E9E9EF]" role="progressbar" aria-label="Avancement" aria-valuemin={0} aria-valuemax={3} aria-valuenow={Math.min(done, 3)}>
            <div className="h-full rounded-full bg-[#6967FB] transition-[width] duration-500" style={{ width: `${Math.max(6, (Math.min(done, 3) / 3) * 100)}%` }} />
          </div>
          <span className="flex shrink-0 items-center gap-1 text-[0.9375rem] font-bold" aria-label={`${xp} XP`}>
            <Sparkles className="h-[17px] w-[17px] text-[#6967FB]" strokeWidth={2.4} fill="currentColor" fillOpacity={0.14} aria-hidden />
            {xp}
          </span>
        </div>

        <div key={step} className="flex flex-1 flex-col items-center justify-center gap-5 px-5 py-6 duration-300 animate-in fade-in slide-in-from-right-4">
          <div className="text-center">
            <h3 className="!text-[1.25rem] !font-extrabold !leading-tight">{TITLES[step]}</h3>
            {step === 0 && <div className="mt-1.5 text-[0.9375rem] leading-snug text-[#6B6B76]">Touche une carte pour la retourner</div>}
          </div>

          {step === 0 && (
            <div className="grid w-full max-w-md grid-cols-2 gap-3">
              {WORDS.map((w) => (
                <FlipCard key={w.id} arabic={w.arabicText} french={w.frenchText} open={flipped.includes(w.id)} onTurn={() => setFlipped((f) => (f.includes(w.id) ? f.filter((i) => i !== w.id) : [...f, w.id]))} />
              ))}
            </div>
          )}

          {step === 1 && <MatchBoard pairs={PAIRS} disabled={paired} label="Mots arabes et traductions" onDone={() => { fx.correct(); setXp((x) => x + 10); setPaired(true); }} />}

          {step === 2 && (
            <>
              <WordPrompt arabic={ASKED.arabicText} revealAids={status !== "none"} translitAlways size="lg" />
              <div className="grid w-full max-w-md grid-cols-2 gap-3" role="group" aria-label="Réponses">
                {CHOICES.map((c) => (
                  <Choice key={c} align="center" className="!gap-2 !px-2" selected={picked === c} status={status} correct={c === ASKED.frenchText} onClick={() => { fx.select(); setPicked(c); }}>
                    {c}
                  </Choice>
                ))}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="flex w-full flex-wrap justify-center gap-x-1.5 gap-y-3 rounded-3xl bg-[#F5F4FE] px-2 py-6" dir="rtl">
                {VERSE.map((v) => (
                  <button key={v.ph} type="button" className="rounded-xl px-1 active:bg-[#E4E3FF]" onClick={() => void playWord(WORDS.find((w) => w.id === v.word)?.arabicText)}>
                    <span className="block font-arabic text-[1.625rem] leading-[1.7]" lang="ar">{v.ar}</span>
                    <span className="block text-[0.8125rem] font-medium italic leading-tight text-[#6B6B76]" dir="ltr">{v.ph}</span>
                  </button>
                ))}
              </div>
              <div className="text-center">
                <div className="text-[1.125rem] font-bold leading-snug" style={{ textWrap: "balance" as never }}>« Le Paradis sera alors son refuge. »</div>
                <div className="mt-1.5 text-sm text-[#6B6B76]">An-Nazi&apos;at, verset 41</div>
              </div>
            </>
          )}
        </div>

        <div className={cn("relative px-5 pb-6 transition-colors duration-200", answered ? "rounded-t-3xl pt-4" : "pt-1", answered && (ok ? "bg-[#E9F9EC]" : "bg-[#FDEEEE]"))}>
          {answered && ok && (
            <div className="pointer-events-none absolute -top-[46px] right-6 h-[68px] w-[68px] animate-fade-in-up" aria-hidden>
              <RiveAnim src="/animations/okok_clear.riv" animation="yup" crop={KOJI_CROP} />
            </div>
          )}
          <div aria-live="polite">
            {answered && (
              <div className="mb-3.5">
                <div className={cn("font-heading text-[1.1875rem] font-extrabold", ok ? "text-[#15803D]" : "text-[#B42323]")}>{ok ? "Bien joué !" : "Presque"}</div>
                {!ok && <div className="mt-0.5 text-[0.9375rem]"><span className="text-[#555]">La réponse était</span> <span className="font-semibold">{ASKED.frenchText}</span></div>}
              </div>
            )}
          </div>
          {step === 0 && <LessonButton onClick={() => go(1)}>Continuer</LessonButton>}
          {step === 1 && !paired && <LessonButton disabled>Continuer</LessonButton>}
          {step === 2 && !answered && <LessonButton disabled={!picked} onClick={check}>Vérifier</LessonButton>}
          {answered && (ok ? (
            <button type="button" onClick={() => go(step === 1 ? 2 : 3)} className="h-[54px] w-full select-none rounded-2xl bg-[#22B455] text-base font-bold text-white shadow-[0_4px_0_0_#16873E] transition-[transform,box-shadow] duration-100 active:translate-y-[4px] active:!shadow-none">Suivant</button>
          ) : (
            <LessonButton dark onClick={() => go(3)}>Suivant</LessonButton>
          ))}
          {step === 3 && (
            <button type="button" onClick={restart} className="flex h-[52px] w-full select-none items-center justify-center gap-2 rounded-2xl border-2 border-[#E0E0E0] bg-white text-base font-bold shadow-[0_4px_0_0_#D4D4D4] transition-[transform,box-shadow] duration-100 active:translate-y-[4px] active:shadow-none">
              <RotateCw className="h-[18px] w-[18px]" strokeWidth={2.4} aria-hidden /> Recommencer
            </button>
          )}
        </div>
      </div>
    </LocaleProvider>
  );
}

function LessonButton({ children, onClick, disabled, dark }: { children: string; onClick?: () => void; disabled?: boolean; dark?: boolean }) {
  return (
    <ShinyButton variant={dark ? "dark" : disabled ? "gray" : "green"} disabled={disabled} onClick={onClick} className="text-base">
      <span className="block py-1">{children}</span>
    </ShinyButton>
  );
}

/** Same card as the app's discovery exercise: the word and how it reads, its meaning behind. */
function FlipCard({ arabic, french, open, onTurn }: { arabic: string; french: string; open: boolean; onTurn: () => void }) {
  const turn = () => {
    if (!open) void playWord(arabic);
    onTurn();
  };
  return (
    <div role="button" tabIndex={0} aria-pressed={open} aria-label={open ? french : arabic} className="card-flip aspect-[7/6] cursor-pointer max-[359px]:aspect-[1/1.05] select-none rounded-2xl" onClick={turn}
      onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); turn(); } }}>
      <div className={cn("card-flip-inner relative h-full w-full", open && "flipped")}>
        <div className="card-flip-front absolute inset-0 flex flex-col items-center justify-center rounded-2xl border-2 border-[#E0E0E0] bg-white px-2 pb-2 pt-9" style={{ boxShadow: "0 4px 0 0 #D4D4D4" }}>
          <span className="font-arabic text-[2rem] leading-[1.5]" dir="rtl" lang="ar">{arabic}</span>
          <Translit arabic={arabic} className="text-[0.875rem]" />
          <SpeakButton arabic={arabic} size="sm" className="absolute left-2 top-2" />
          <RotateCw className="absolute bottom-2.5 right-2.5 h-4 w-4 text-[#B4B4C2]" strokeWidth={2.2} aria-hidden />
        </div>
        <div className="card-flip-back absolute inset-0 flex items-center justify-center rounded-2xl border-2 border-[#6967FB]/30 bg-[#F4F4FF] p-3" style={{ boxShadow: "0 4px 0 0 #c8c7f0" }}>
          <span className="text-center text-[1.0625rem] font-bold leading-snug text-[#5452E0]">{french}</span>
        </div>
      </div>
    </div>
  );
}
