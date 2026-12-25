import type { Painter } from "./pixel-canvas";

/**
 * The campfire of the series: Sami, Inès and Ammi Bachir tell the stories around it.
 *
 * The background and the characters are the author's own drawings, copied as they are
 * (public/stories/camp-bg.png and camp-sprites.png, one drawn pixel per pixel). What the code
 * adds is the life of the scene: who speaks and when, the poses that follow, the small mark
 * above the speaker, the flames, the sparks, the glow on the ground and the stars.
 */
export const CAMP_BG = "/stories/camp-bg.png";
export const CAMP_SHEET = "/stories/camp-sprites.png";

/** Width of the background, in drawn pixels: the scene is always this wide. */
export const CAMP_W = 180;
/** Shortest and tallest crop of the scene. A taller box shows more of the sky. */
export const CAMP_MIN_H = 150;
export const CAMP_MAX_H = 296;
/** The row of the background that sits on the bottom edge of the scene. */
const FLOOR = 296;

/** Size of one cell of the sprite sheet. Row = character, column = pose. */
const CELL = 124;
const SAMI = 0, INES = 1, AMMI = 2;
/** Where each cell goes on the background, and where the speech mark sits above the head. */
const SEAT = [
  { x: -23, y: 148, mark: [52, 171] },
  { x: 24, y: 133, mark: [88, 158] },
  { x: 68, y: 151, mark: [112, 178] },
] as const;
/**
 * The drawings are not centred the same way in their cells: this moves each pose sideways so
 * that the rock under the character stays exactly where it is. Row = character, column = pose.
 */
const NUDGE = [
  [0, 1, 7],
  [0, 4, 15],
  [0, 4, 9],
] as const;
const PIT = { x: 42, y: 174 };
/** Middle of the fire, at the height where the flames start. */
const FIRE = { x: 91, y: 267 };

/** One round of talk lasts this long, then starts again. */
const LOOP = 14;
/** Who speaks, from when to when (seconds in the round). */
const TURNS = [
  { who: SAMI, from: 0.4, to: 3.6 },
  { who: INES, from: 4.8, to: 8.2 },
  { who: AMMI, from: 9, to: 13 },
] as const;
/** The rhythm of a speaker's gestures: 1 = the speaking pose, 0 = back to rest. */
const GESTURE = [1, 1, 0, 1, 0, 1, 1, 0] as const;

const STARS: ReadonlyArray<readonly [number, number, number]> = [
  [14, 12, 0.0], [47, 30, 1.3], [83, 9, 2.1], [121, 24, 0.7], [158, 15, 3.2], [169, 52, 1.9], [30, 61, 2.7], [101, 47, 0.4], [139, 70, 3.8], [66, 78, 1.1],
];

/** A repeatable number between 0 and 1 for a pair of integers. */
const noise = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** The pose (column of the sheet) of a character at a moment of the round. */
function pose(who: number, t: number): number {
  const turn = TURNS.find((s) => s.who === who && t >= s.from && t < s.to);
  if (who === SAMI) {
    // Sami sips his tea after his line, and again while Ammi Bachir speaks.
    if ((t >= 3.9 && t < 4.7) || (t >= 11.3 && t < 12.1)) return 2;
  }
  if (who === INES && t >= 9.8 && t < 12.6) return 2; // hands joined while she listens
  if (who === AMMI && t >= 10.7 && t < 11.9) return 2; // one finger raised
  if (!turn) return 0;
  return GESTURE[Math.floor((t - turn.from) / 0.42) % GESTURE.length];
}

export function makeCampPainter(bg: HTMLImageElement | null, sheet: HTMLImageElement | null): Painter {
  return (ctx, w, h, time) => {
    const oy = h - FLOOR;
    if (!bg || !sheet) {
      ctx.fillStyle = "#2A1716";
      ctx.fillRect(0, 0, w, h);
      return;
    }
    ctx.drawImage(bg, 0, oy);
    const t = time % LOOP;
    const tick = Math.floor(time * 8);

    // Stars: a few of them fade in and out, one step at a time.
    for (const [x, y, shift] of STARS) {
      const phase = (time * 0.6 + shift) % 4;
      if (phase < 0.5) continue;
      ctx.fillStyle = phase < 1 || phase > 3.5 ? "rgba(255,236,200,0.45)" : "#FFECC8";
      ctx.fillRect(x, y + oy, 1, 1);
    }

    // The glow of the fire on the ground, wider and narrower with the flames.
    const breath = noise(tick, 7);
    for (let row = -9; row <= 12; row++) {
      const half = Math.round((44 + breath * 5) * Math.sqrt(Math.max(0, 1 - (row * row) / 150)));
      if (half < 2) continue;
      ctx.fillStyle = `rgba(255,138,48,${(0.07 + breath * 0.03).toFixed(3)})`;
      ctx.fillRect(FIRE.x - half, FIRE.y + 6 + row + oy, half * 2, 1);
      ctx.fillStyle = `rgba(255,176,82,${(0.05 + breath * 0.02).toFixed(3)})`;
      ctx.fillRect(FIRE.x - Math.round(half * 0.55), FIRE.y + 6 + row + oy, Math.round(half * 1.1), 1);
    }

    // Inès sits behind, the two others in front of her.
    for (const who of [INES, SAMI, AMMI]) {
      const seat = SEAT[who];
      const p = pose(who, t);
      ctx.drawImage(sheet, p * CELL, who * CELL, CELL, CELL, seat.x + NUDGE[who][p], seat.y + oy, CELL, CELL);
    }
    ctx.drawImage(sheet, 3 * CELL, 0, 110, 109, PIT.x, PIT.y + oy, 110, 109);

    // Flames: drawn row by row from the logs up, so the three colours sway together. The outline
    // changes eight times a second; the tip leans more than the base.
    const tall = 19 + Math.round(noise(tick, 11) * 6);
    for (const [color, height, width] of [["#D9481C", 1, 7], ["#F58A1F", 0.74, 5], ["#FFD76A", 0.46, 3]] as const) {
      ctx.fillStyle = color;
      const rows = Math.round(tall * height);
      for (let r = 0; r < rows; r++) {
        const u = r / rows;
        const half = width * Math.pow(1 - u, 0.75) * (0.82 + 0.3 * Math.sin(Math.min(1, u * 2.4) * Math.PI));
        const left = Math.round(half - noise(r >> 1, tick) * 1.6);
        const right = Math.round(half - noise((r >> 1) + 40, tick) * 1.6);
        if (left + right < 0) continue;
        const sway = Math.round(Math.sin(tick * 0.9 + r * 0.28) * (r / tall) * 2.4);
        ctx.fillRect(FIRE.x - left + sway, FIRE.y - r - 1 + oy, left + right + 1, 1);
      }
    }
    // Sparks rise from the fire and go out.
    for (let s = 0; s < 6; s++) {
      const life = ((time * 0.55 + s * 0.37) % 1);
      const round = Math.floor(time * 0.55 + s * 0.37);
      if (life > 0.85 || (tick + s) % 5 === 0) continue;
      const x = FIRE.x + Math.round((noise(s, round) - 0.5) * 14 + Math.sin(life * 6 + s) * 2);
      const y = FIRE.y - 16 - Math.round(life * 34);
      ctx.fillStyle = life < 0.4 ? "#FFD76A" : life < 0.65 ? "#F58A1F" : "#B3401F";
      ctx.fillRect(x, y + oy, 1, 1);
    }

    // The mark above whoever is speaking: a small bubble whose dots come one by one.
    const turn = TURNS.find((s) => t >= s.from && t < s.to);
    if (turn) {
      const [mx, my] = SEAT[turn.who].mark;
      const y = my + oy;
      ctx.fillStyle = "#1B1030";
      ctx.fillRect(mx + 1, y, 11, 9);
      ctx.fillRect(mx, y + 1, 13, 7);
      ctx.fillRect(mx + 3, y + 9, 3, 1);
      ctx.fillRect(mx + 3, y + 10, 2, 1);
      ctx.fillStyle = "#F6ECD6";
      ctx.fillRect(mx + 2, y + 1, 9, 7);
      ctx.fillRect(mx + 1, y + 2, 11, 5);
      ctx.fillRect(mx + 4, y + 8, 1, 1);
      const dots = 1 + (Math.floor((t - turn.from) / 0.3) % 3);
      ctx.fillStyle = "#1B1030";
      for (let d = 0; d < dots; d++) ctx.fillRect(mx + 3 + d * 3, y + 4, 1, 1);
    }
  };
}
