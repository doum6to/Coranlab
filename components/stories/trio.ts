import type { Painter } from "./pixel-canvas";

/**
 * The three main characters (the mole, the tortoise and the camel). The picture itself is the
 * author's pixel art, kept on its own 128 x 128 grid (public/stories/trio.png). What moves is
 * drawn by code on top of it, pixel by pixel: eyes that blink, a glint on the glasses, stars,
 * a shooting star and a few fireflies. The coordinates below are positions on that grid.
 */
export const TRIO_SRC = "/stories/trio.png";
export const TRIO_SIZE = 128;

type Patch = readonly [x: number, y: number, w: number, h: number, color: string];

/** Closed eyelids, painted over the open eyes for a few frames. */
const BLINK: Record<"mole" | "camel" | "tortoise", readonly Patch[]> = {
  mole: [[23, 46, 4, 5, "#7F7075"], [23, 49, 4, 1, "#372134"], [37, 47, 4, 4, "#6B5663"], [37, 49, 4, 1, "#372134"]],
  camel: [[87, 35, 7, 1, "#C4844A"], [86, 36, 8, 1, "#DD9D58"], [85, 37, 1, 1, "#B16D36"], [86, 37, 7, 1, "#DD9D58"], [85, 38, 8, 1, "#2D1428"], [70, 41, 1, 1, "#341523"], [68, 42, 2, 1, "#341523"]],
  tortoise: [[72, 85, 7, 5, "#9AAD57"], [79, 87, 1, 3, "#9AAD57"], [73, 90, 6, 2, "#9AAD57"], [72, 90, 7, 1, "#291821"]],
};

/** Each one blinks at its own pace; the old tortoise takes his time. */
const RHYTHM = [
  { who: "mole", every: 4.3, lasts: 0.17, offset: 1.1, twice: true },
  { who: "camel", every: 5.9, lasts: 0.2, offset: 3.4, twice: false },
  { who: "tortoise", every: 8.3, lasts: 0.5, offset: 6.2, twice: false },
] as const;

const SKY = "#184E58";
/** The five stars of the picture, then more of them placed in the open sky. */
const STARS: readonly (readonly [number, number, string])[] = [
  [63, 9, "#96BEBA"], [42, 13, "#F0DEAA"], [60, 20, "#F0DEAA"], [30, 22, "#96BEBA"], [117, 40, "#F0DEAA"],
  [120, 51, "#96BEBA"], [103, 13, "#F0DEAA"], [14, 30, "#96BEBA"], [7, 40, "#F0DEAA"], [52, 30, "#96BEBA"], [3, 55, "#96BEBA"],
  [9, 4, "#F0DEAA"], [68, 16, "#96BEBA"], [86, 7, "#F0DEAA"], [39, 26, "#F0DEAA"], [110, 45, "#96BEBA"], [2, 15, "#F0DEAA"],
  [50, 47, "#F0DEAA"], [44, 2, "#96BEBA"], [125, 28, "#96BEBA"], [19, 17, "#F0DEAA"], [115, 3, "#96BEBA"], [28, 13, "#96BEBA"],
];
/** Where the fireflies hover: all in open sky, away from the faces. */
const FIREFLIES: readonly (readonly [number, number])[] = [[8, 46], [51, 41], [15, 26], [109, 47], [121, 31], [54, 52]];
/** The inside of the two lenses of the mole's glasses. */
const LENSES = [{ x: 23, y: 46, w: 6, h: 5 }, { x: 37, y: 47, w: 5, h: 4 }] as const;

/** Stars for the sky added above the picture when its box is taller than wide. Same every time. */
function upperStars(rows: number): [number, number, string][] {
  const out: [number, number, string][] = [];
  let seed = 97;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < Math.round(rows / 5); i++) out.push([Math.floor(next() * TRIO_SIZE), Math.floor(next() * rows), next() > 0.5 ? "#F0DEAA" : "#96BEBA"]);
  return out;
}

export function makeTrioPainter(img: HTMLImageElement | null): Painter {
  let above: { rows: number; stars: [number, number, string][] } | null = null;
  return (c, w, h, t) => {
    c.clearRect(0, 0, w, h);
    if (!img) return;
    const ox = Math.round((w - TRIO_SIZE) / 2);
    // The picture sits at the bottom; a taller box gets more of the same sky above it.
    const oy = h - TRIO_SIZE;
    if (oy > 0) {
      c.fillStyle = SKY;
      c.fillRect(0, 0, w, oy);
      if (!above || above.rows !== oy) above = { rows: oy, stars: upperStars(oy) };
      above.stars.forEach(([x, y, color], i) => {
        if (Math.sin(t * (0.6 + (i % 4) * 0.4) + i * 2.4) < -0.5) return;
        c.fillStyle = color;
        c.fillRect(ox + x, y, 1, 1);
      });
    }
    c.drawImage(img, ox, oy);
    const px = (x: number, y: number, color: string, pw = 1, ph = 1) => {
      c.fillStyle = color;
      c.fillRect(ox + Math.round(x), oy + Math.round(y), pw, ph);
    };

    // Stars breathe: now and then one goes dark, the bright ones grow a small cross.
    STARS.forEach(([x, y, color], i) => {
      const k = Math.sin(t * (0.7 + (i % 5) * 0.33) + i * 1.9);
      if (k < -0.55) px(x, y, SKY);
      else {
        px(x, y, k > 0.6 ? "#FFF6DA" : color);
        if (i % 4 === 0 && k > 0.85) {
          px(x - 1, y, "#3E7F86");
          px(x + 1, y, "#3E7F86");
          px(x, y - 1, "#3E7F86");
          px(x, y + 1, "#3E7F86");
        }
      }
    });

    // A shooting star crosses the sky above the mole.
    const cycle = t % 9.5;
    if (cycle > 2 && cycle < 2.7) {
      const p = (cycle - 2) / 0.7;
      const sx = 4 + p * 40;
      const sy = 3 + p * 15;
      for (let i = 0; i < 7; i++) px(sx - i * 1.6, sy - i * 0.6, i < 2 ? "#FFFFFF" : i < 4 ? "#BFE0DA" : "#4F8E92");
    }

    // Fireflies: a warm dot that drifts and glows on and off.
    FIREFLIES.forEach(([ax, ay], i) => {
      const glow = Math.sin(t * (0.9 + i * 0.17) + i * 2.3);
      if (glow < -0.1) return;
      const x = ax + Math.sin(t * 0.31 + i * 1.7) * 4 + Math.sin(t * 0.83 + i) * 1.5;
      const y = ay + Math.cos(t * 0.27 + i * 2.9) * 3;
      px(x, y, glow > 0.55 ? "#FFE9A8" : "#E7B863");
    });

    // Blinks.
    for (const r of RHYTHM) {
      const at = (t + r.offset) % r.every;
      const closed = at < r.lasts || (r.twice && at > r.lasts + 0.14 && at < r.lasts * 2 + 0.14 && Math.floor((t + r.offset) / r.every) % 3 === 0);
      if (closed) for (const [x, y, pw, ph, color] of BLINK[r.who]) px(x, y, color, pw, ph);
    }

    // A glint slides across the mole's glasses.
    const g = (t + 2) % 6.5;
    if (g < 0.55) {
      const p = g / 0.55;
      for (const lens of LENSES) {
        const d = Math.round(p * (lens.w + lens.h));
        for (let y = 0; y < lens.h; y++) {
          const x = d - y - 1;
          if (x >= 0 && x < lens.w) px(lens.x + x, lens.y + y, "#F6F1E2");
        }
      }
    }
  };
}
