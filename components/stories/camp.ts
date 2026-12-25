import { fire, glow, noise, put, tile, type Pose } from "./cast";
import type { Painter } from "./pixel-canvas";

/**
 * The campfire that opens the site: Sami, Inès and Ammi Bachir around the fire, on the author's
 * own set. The set is 180 pixels wide; on a wide screen it goes on, mirrored, on both sides,
 * which completes the tree and the tent it cuts.
 */
export const CAMP_BG = "/stories/camp-bg.png";
const SET_W = 180;
/** Height of the grid on a wide screen, where the words sit beside the characters. */
const WIDE_H = 190;

export type Who = "sami" | "ines" | "ammi";
/** Who is speaking now. Written by the dialogue box, read by the scene at each frame. */
export type Talk = { who: Who | null; typing: boolean };

const SEAT: Record<Who, readonly [number, number]> = { sami: [-23, 148], ines: [24, 133], ammi: [68, 151] };
const POSES: Record<Who, readonly [rest: Pose, talk: Pose]> = { sami: ["samiSit", "samiTalk"], ines: ["inesSit", "inesTalk"], ammi: ["ammiSit", "ammiTalk"] };
const FIRE = { x: 91, y: 267 };

const STARS: ReadonlyArray<readonly [number, number, number]> = [
  [14, 12, 0.0], [47, 30, 1.3], [83, 9, 2.1], [121, 24, 0.7], [158, 15, 3.2], [169, 52, 1.9], [30, 61, 2.7], [101, 47, 0.4], [139, 70, 3.8], [66, 78, 1.1],
];

/** What a character does: gestures while its line is typed, small habits the rest of the time. */
export function poseOf(who: Who, talk: Talk, time: number): Pose {
  const [rest, speak] = POSES[who];
  if (talk.who === who) {
    if (talk.typing) return Math.floor(time / 0.42) % 4 === 2 ? rest : speak;
    return speak;
  }
  if (who === "sami" && time % 9 > 7.6 && time % 9 < 8.5) return "samiSip";
  if (who === "ines" && talk.who === "ammi") return "inesHands";
  return rest;
}

/** The grid of the opening scene for a box on screen: bigger pixels on a wide screen. */
export function campGrid(boxW: number, boxH: number): readonly [number, number] {
  if (boxW < 640) return [SET_W, Math.min(520, Math.round((SET_W * boxH) / boxW))];
  const h = boxW >= 1024 ? WIDE_H : 262;
  return [Math.max(SET_W, Math.round((h * boxW) / boxH)), h];
}

export function makeCampPainter(bg: HTMLImageElement | null, sheet: HTMLImageElement | null, talk: { current: Talk }): Painter {
  return (ctx, w, h, time) => {
    // The top colour of the sky, for a box taller than the set.
    ctx.fillStyle = "#0B1B3C";
    ctx.fillRect(0, 0, w, h);
    if (!bg || !sheet) return;
    const wide = h === WIDE_H;
    const oy = h - (w > SET_W ? 306 : 320);
    // Words on the left and characters on the right; in the middle on a narrow screen.
    const ox = wide ? Math.min(w - 172, Math.round(w / 2 + Math.min(14, (w - 380) / 5))) : Math.round((w - SET_W) / 2);
    tile(ctx, bg, ox, oy, w);

    for (let k = -Math.ceil(ox / SET_W); ox + k * SET_W < w; k++) {
      for (const [x, y, shift] of STARS) {
        const phase = (time * 0.6 + shift + k) % 4;
        if (phase < 0.5) continue;
        ctx.fillStyle = phase < 1 || phase > 3.5 ? "rgba(255,236,200,0.45)" : "#FFECC8";
        ctx.fillRect(ox + k * SET_W + x, y + oy, 1, 1);
      }
    }
    // Now and then, a shooting star crosses the left of the sky.
    const pass = time % 11;
    if (pass > 6 && pass < 6.7) {
      const d = (pass - 6) * 90;
      const from = noise(Math.floor(time / 11), 3) * w * 0.5;
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = `rgba(255,241,210,${(1 - i / 9).toFixed(2)})`;
        ctx.fillRect(Math.round(from + d - i * 2), Math.round(Math.max(0, oy) + 8 + d * 0.4 - i * 0.8), 2, 1);
      }
    }

    glow(ctx, ox + FIRE.x, oy + FIRE.y, time);
    for (const who of ["ines", "sami", "ammi"] as const) put(ctx, sheet, poseOf(who, talk.current, time), ox + SEAT[who][0], oy + SEAT[who][1]);
    put(ctx, sheet, "pit", ox + 42, oy + 174);
    fire(ctx, ox + FIRE.x, oy + FIRE.y, time);
  };
}

/** Step 4 of the workshop: the same fire, close up, with only Sami and Ammi Bachir. */
export function makeDialoguePainter(bg: HTMLImageElement | null, sheet: HTMLImageElement | null, talk: { current: Talk }): Painter {
  return (ctx, w, h, time) => {
    ctx.fillStyle = "#3A2420";
    ctx.fillRect(0, 0, w, h);
    if (!bg || !sheet) return;
    const oy = h - 280;
    const mid = Math.round(w / 2);
    tile(ctx, bg, mid - 90, oy, w);
    glow(ctx, mid, oy + 262, time);
    put(ctx, sheet, talk.current.who === "ammi" ? "samiTouch" : poseOf("sami", talk.current, time), mid - 106, oy + 165);
    put(ctx, sheet, talk.current.who === "ammi" ? "ammiFinger" : "ammiSit", mid - 32, oy + 166);
    put(ctx, sheet, "pit", mid - 49, oy + 169);
    fire(ctx, mid, oy + 262, time);

    // The sound track under the picture: beeps while a line is typed, then only the fire.
    const base = h - 8;
    ctx.fillStyle = "#1A0F24";
    ctx.fillRect(0, h - 15, w, 15);
    for (let i = 0; i < w / 3; i++) {
      const beep = talk.current.typing && (i + Math.floor(time * 12)) % 4 === 0;
      const len = beep ? 5 + Math.round(2 * Math.sin(i * 1.7)) : 1 + Math.round(noise(i, Math.floor(time * 8)) * 1.6);
      ctx.fillStyle = beep ? (talk.current.who === "ammi" ? "#9CC45A" : "#FF6B78") : "#7A5B4A";
      ctx.fillRect(1 + i * 3, base - len, 2, len * 2);
    }
  };
}

