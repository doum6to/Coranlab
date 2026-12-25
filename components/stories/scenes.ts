import type { Painter } from "./pixel-canvas";

/**
 * The small scenes of the workshop and the thank-you page, drawn by code one rectangle at a
 * time. No image file: every pixel below is placed by these functions.
 */

type Ctx = CanvasRenderingContext2D;
const R = Math.round;
const rect = (c: Ctx, x: number, y: number, w: number, h: number, color: string) => {
  c.fillStyle = color;
  c.fillRect(R(x), R(y), R(w), R(h));
};
const dot = (c: Ctx, x: number, y: number, color: string) => rect(c, x, y, 1, 1, color);

/** Small repeatable random generator: the same seed always gives the same stars. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* The five small scenes of the workshop                               */

const BG = "#120E31";
const frameBg = (c: Ctx, w: number, h: number) => {
  rect(c, 0, 0, w, h, BG);
  for (let x = 0; x < w; x += 8) for (let y = 0; y < h; y += 8) dot(c, x, y, "#1D1746");
};

/** 1. The script: lines appearing on a page, one stroke at a time. */
export const paintScript: Painter = (c, w, h, t) => {
  frameBg(c, w, h);
  const pw = 40;
  const ph = 46;
  const x0 = R((w - pw) / 2);
  const y0 = R((h - ph) / 2);
  rect(c, x0 + 2, y0 + 2, pw, ph, "#0A0720");
  rect(c, x0, y0, pw, ph, "#F6ECD6");
  rect(c, x0 + pw - 6, y0, 6, 6, BG);
  rect(c, x0 + pw - 6, y0 + 5, 6, 1, "#D8C8A4");
  rect(c, x0 + pw - 7, y0, 1, 6, "#D8C8A4");
  const lines = [22, 30, 26, 30, 18, 28, 24, 12];
  const total = lines.reduce((a, b) => a + b, 0);
  const cycle = 7;
  const p = Math.min(1, (t % cycle) / (cycle - 1.5));
  let left = p * total;
  rect(c, x0 + 5, y0 + 6, 14, 2, "#B86A1E");
  lines.forEach((len, i) => {
    const y = y0 + 12 + i * 4;
    const drawn = Math.max(0, Math.min(len, Math.floor(left)));
    left -= len;
    if (drawn > 0) rect(c, x0 + 5, y, drawn, 1, "#4A3A78");
    if (drawn > 0 && drawn < len && Math.floor(t * 4) % 2 === 0) rect(c, x0 + 5 + drawn, y - 1, 1, 3, "#F5A742");
  });
};

const SPRITE = [
  "................",
  "..........mm....",
  ".........m......",
  ".........m......",
  "..........mm....",
  "....dd..........",
  "...dddd....g.g..",
  "..hhhhhhh.ggggg.",
  "..hhhhhhh..gtg..",
  "..hwhhhhh...t...",
  "..hhhoohh...t...",
  "..hhhoohh...t...",
  "ssssssssssssssss",
  "ssssssssssssssss",
];
const SPRITE_COLORS: Record<string, string> = { m: "#F8ECC4", d: "#7A5590", h: "#5B3E6E", w: "#FFC66B", o: "#F5A742", g: "#3C8473", t: "#3A2754", s: "#3A2763" };

/** 2. The sets: a small picture built one square at a time on a grid. */
export const paintGrid: Painter = (c, w, h, t) => {
  frameBg(c, w, h);
  const cell = 3;
  const cols = SPRITE[0].length;
  const rows = SPRITE.length;
  const x0 = R((w - cols * cell) / 2);
  const y0 = R((h - rows * cell) / 2);
  rect(c, x0 - 1, y0 - 1, cols * cell + 2, rows * cell + 2, "#0A0720");
  for (let i = 0; i <= cols; i++) rect(c, x0 + i * cell, y0, 1, rows * cell, "#1D1746");
  for (let j = 0; j <= rows; j++) rect(c, x0, y0 + j * cell, cols * cell + 1, 1, "#1D1746");
  const cells: { x: number; y: number; color: string }[] = [];
  SPRITE.forEach((row, y) => row.split("").forEach((ch, x) => {
    if (ch !== ".") cells.push({ x, y, color: SPRITE_COLORS[ch] });
  }));
  const rand = rng(7);
  const order = cells.map((cl) => ({ cl, k: rand() + (rows - cl.y) * 0.08 })).sort((a, b) => a.k - b.k).map((o) => o.cl);
  const cycle = 8;
  const p = Math.min(1, (t % cycle) / (cycle - 2));
  const placed = Math.floor(p * order.length);
  for (let i = 0; i < placed; i++) rect(c, x0 + order[i].x * cell + 1, y0 + order[i].y * cell + 1, cell - 1, cell - 1, order[i].color);
  if (placed < order.length) {
    const cur = order[placed];
    const cx = x0 + cur.x * cell;
    const cy = y0 + cur.y * cell;
    rect(c, cx, cy, cell + 1, 1, "#F5A742");
    rect(c, cx, cy + cell, cell + 1, 1, "#F5A742");
    rect(c, cx, cy, 1, cell + 1, "#F5A742");
    rect(c, cx + cell, cy, 1, cell + 1, "#F5A742");
  }
};

function flame(c: Ctx, x: number, y: number, shape: number) {
  rect(c, x - 2, y - 3, 5, 4, "#F5A742");
  rect(c, x - 1, y - 6, 3, 3, "#FFC66B");
  dot(c, x + (shape === 1 ? 1 : shape === 2 ? -1 : 0), y - 7, "#FFE3A3");
  dot(c, x + (shape === 1 ? 2 : shape === 2 ? -2 : 0), y - 5, "#F5A742");
  dot(c, x, y - 2, "#FFF3CF");
  rect(c, x - 3, y + 1, 7, 1, "#B86A1E");
}

/** 3. Animation: three drawings of the same flame, played one after the other. */
export const paintFrames: Painter = (c, w, h, t) => {
  frameBg(c, w, h);
  const fw = 22;
  const fh = 26;
  const gap = 5;
  const x0 = R((w - (fw * 3 + gap * 2)) / 2);
  const y0 = R((h - fh) / 2) - 2;
  const current = Math.floor(t * 3) % 3;
  for (let i = 0; i < 3; i++) {
    const x = x0 + i * (fw + gap);
    const on = i === current;
    rect(c, x - 1, y0 - 1, fw + 2, fh + 2, on ? "#F5A742" : "#3A3272");
    rect(c, x, y0, fw, fh, "#0A0720");
    flame(c, x + R(fw / 2), y0 + fh - 7, i);
    for (let k = 0; k < 4; k++) rect(c, x + 2 + k * 5, y0 + fh + 3, 3, 2, on ? "#F5A742" : "#3A3272");
  }
};

/** 4. Dialogue and sound: a line typed letter by letter in its box, and the sound that goes with it. */
export const paintDialogue: Painter = (c, w, h, t) => {
  frameBg(c, w, h);
  const bw = Math.min(w - 14, 84);
  const x0 = R((w - bw) / 2);
  const y0 = 13;
  // The box and its name tag, as in the episodes.
  rect(c, x0 - 1, y0, bw + 2, 22, "#0A0720");
  rect(c, x0, y0 - 1, bw, 24, "#0A0720");
  rect(c, x0, y0, bw, 22, "#2E2763");
  rect(c, x0 + 4, y0 - 5, 21, 6, "#0A0720");
  rect(c, x0 + 5, y0 - 4, 19, 4, "#9CC45A");
  const words = [[7, 4, 9, 6, 8], [5, 10, 4, 7]];
  const hot = 3;
  const letters = words.flat().reduce((a, b) => a + b, 0);
  const cycle = 5.5;
  const at = t % cycle;
  const shown = Math.min(letters, Math.floor(at * 16));
  const typing = shown < letters;
  let left = shown;
  let index = 0;
  words.forEach((row, line) => {
    let x = x0 + 6;
    for (const len of row) {
      const n = Math.max(0, Math.min(len, left));
      if (n > 0) rect(c, x, y0 + 6 + line * 7, n, 3, index === hot || index === hot + 1 ? "#F5A742" : "#F6ECD6");
      left -= len;
      x += len + 3;
      index++;
    }
  });
  if (!typing && Math.floor(t * 3) % 2 === 0) {
    rect(c, x0 + bw - 8, y0 + 17, 5, 1, "#F6ECD6");
    rect(c, x0 + bw - 7, y0 + 18, 3, 1, "#F6ECD6");
    dot(c, x0 + bw - 6, y0 + 19, "#F6ECD6");
  }
  // The sound under it: short beeps while the line is typed, then only the fire.
  const base = 47;
  const bars = Math.floor(bw / 3);
  for (let i = 0; i < bars; i++) {
    const beep = typing && (i + Math.floor(t * 12)) % 4 === 0 ? 5 + 2 * Math.sin(i * 1.7) : 0;
    const fire = 1.4 + Math.sin(i * 1.9 + Math.floor(t * 8) * 2.3);
    const len = Math.max(1, R(Math.max(beep, fire)));
    rect(c, x0 + i * 3, base - len, 2, len * 2, beep ? "#8CF0CB" : "#2F8F76");
  }
};

/** 5. Editing: clips on three tracks and a playhead running over them. */
export const paintTimeline: Painter = (c, w, h, t) => {
  frameBg(c, w, h);
  const x0 = 8;
  const x1 = w - 8;
  const span = x1 - x0;
  for (let x = x0; x <= x1; x += 4) rect(c, x, 9, 1, (x - x0) % 16 === 0 ? 4 : 2, "#6B6399");
  const tracks: [string, string, number[]][] = [
    ["#F5A742", "#B86A1E", [0, 0.3, 0.34, 0.62, 0.66, 1]],
    ["#D9647F", "#93405A", [0.08, 0.5, 0.56, 0.92]],
    ["#56D3A8", "#1F7F6B", [0, 0.22, 0.4, 0.78, 0.82, 1]],
  ];
  tracks.forEach(([color, dark, cuts], i) => {
    const y = 18 + i * 12;
    rect(c, x0, y, span, 9, "#0A0720");
    for (let k = 0; k < cuts.length; k += 2) {
      const a = x0 + R(cuts[k] * span);
      const b = x0 + R(cuts[k + 1] * span);
      rect(c, a, y + 1, b - a, 7, dark);
      rect(c, a, y + 1, b - a, 2, color);
      rect(c, a, y + 1, 1, 7, color);
    }
  });
  const p = (t % 6) / 6;
  const px = x0 + R(p * span);
  rect(c, px, 8, 1, 46, "#F6ECD6");
  rect(c, px - 2, 6, 5, 3, "#F6ECD6");
  dot(c, px - 1, 9, "#F6ECD6");
  dot(c, px + 1, 9, "#F6ECD6");
};

/* ------------------------------------------------------------------ */
/* Thank-you page: pixel fireworks                                     */

export const paintBurst: Painter = (c, w, h, t) => {
  c.clearRect(0, 0, w, h);
  const colors = ["#F5A742", "#FFD487", "#56D3A8", "#D9647F", "#F6ECD6"];
  for (let b = 0; b < 4; b++) {
    const period = 3.2;
    const local = (t + b * 0.8) % period;
    const round = Math.floor((t + b * 0.8) / period);
    const rand = rng(b * 101 + round * 13 + 5);
    const cx = w * (0.15 + rand() * 0.7);
    const cy = h * (0.2 + rand() * 0.35);
    if (local < 0.5) {
      const y = h - (h - cy) * (local / 0.5);
      rect(c, cx, y, 1, 3, "#F6ECD6");
      continue;
    }
    const age = local - 0.5;
    if (age > 2) continue;
    for (let i = 0; i < 26; i++) {
      const angle = rand() * 6.28;
      const speed = 8 + rand() * 20;
      const x = cx + Math.cos(angle) * speed * age;
      const y = cy + Math.sin(angle) * speed * age + 7 * age * age;
      if (age > 1.2 && (i + Math.floor(t * 8)) % 2 === 0) continue;
      dot(c, x, y, colors[(i + b) % colors.length]);
      if (age < 0.5) dot(c, x + 1, y, colors[(i + b) % colors.length]);
    }
  }
};
