import type { Painter } from "./pixel-canvas";

/**
 * The scenes of the pixel stories site, drawn by code one small rectangle at a time. No image
 * file: every pixel below is placed by these functions, which is why the scenes can move.
 * Places and objects only (a desert at night, a house, a well, a cave, a lantern): no figure
 * is drawn.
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
/* The night desert of the hero                                        */

const SKY = ["#0E0B26", "#120E31", "#18123F", "#1F174E", "#2A1C5F", "#3B226B", "#552A75", "#763379", "#9C4276", "#C1566F", "#DE7068"];
const HORIZON = 76;

const farRidge = (x: number, w: number) => {
  const u = x / w;
  // One tall mountain on the left third (it holds the cave), lower hills elsewhere.
  const peak = Math.max(0, 1 - Math.abs(u - 0.2) / 0.17) * 30;
  const hills = 6 + 5 * Math.sin(x / 19 + 1.3) + 3 * Math.sin(x / 7 + 0.4) + Math.max(0, 1 - Math.abs(u - 0.9) / 0.2) * 12;
  return HORIZON - Math.max(peak + 2 * Math.sin(x / 5), hills);
};
const midDune = (x: number) => 82 + 4 * Math.sin(x / 23 + 1) + 2 * Math.sin(x / 9 + 2);
const nearGround = (x: number) => 95 + 3 * Math.sin(x / 31 + 4) + 1.5 * Math.sin(x / 13);
const foreground = (x: number) => 111 + 2 * Math.sin(x / 17 + 1) + Math.sin(x / 6);

type Layers = { back: HTMLCanvasElement; front: HTMLCanvasElement; stars: { x: number; y: number; speed: number; phase: number; big: boolean }[] };
const layerCache = new Map<string, Layers>();

function layer(w: number, h: number, draw: (c: Ctx) => void): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const c = cv.getContext("2d")!;
  c.imageSmoothingEnabled = false;
  draw(c);
  return cv;
}

function desertLayers(w: number, h: number): Layers {
  const key = `${w}x${h}`;
  const hit = layerCache.get(key);
  if (hit) return hit;

  const moonX = R(w * 0.8);
  const moonY = 22;

  const back = layer(w, h, (c) => {
    // Sky in flat bands, with two dithered rows where one colour meets the next.
    const band = HORIZON / SKY.length;
    for (let i = 0; i < SKY.length; i++) {
      const y0 = R(i * band);
      const y1 = R((i + 1) * band);
      rect(c, 0, y0, w, y1 - y0 + 1, SKY[i]);
      if (i < SKY.length - 1) {
        for (let x = 0; x < w; x++) {
          if ((x + y1) % 2 === 0) dot(c, x, y1 - 1, SKY[i + 1]);
          if ((x + y1) % 4 === 0) dot(c, x, y1 - 2, SKY[i + 1]);
        }
      }
    }
    rect(c, 0, HORIZON, w, h - HORIZON, SKY[SKY.length - 1]);
    // Crescent moon with a thin dithered halo.
    for (let dy = -12; dy <= 12; dy++) {
      for (let dx = -12; dx <= 12; dx++) {
        const d = Math.hypot(dx, dy);
        const shadow = Math.hypot(dx - 4, dy + 2);
        if (d <= 8 && shadow > 7.2) dot(c, moonX + dx, moonY + dy, d > 6.8 ? "#E9D6A0" : "#F8ECC4");
        else if (d > 10 && d <= 11.4 && (dx + dy) % 2 === 0) dot(c, moonX + dx, moonY + dy, "#2C2064");
      }
    }
  });

  const houseX = R(w * 0.64);
  const houseBase = R(nearGround(houseX)) + 2;
  const wellX = R(w * 0.4);
  const wellBase = R(nearGround(wellX)) + 5;
  const caveX = R(w * 0.2);

  const front = layer(w, h, (c) => {
    // Far mountains, lit from behind by the last light.
    for (let x = 0; x < w; x++) {
      const y = R(farRidge(x, w));
      rect(c, x, y, 1, HORIZON + 8 - y, "#4A2E70");
      dot(c, x, y, "#6B3F86");
    }
    // The cave: a dark arch at the foot of the tall mountain.
    for (let dy = 0; dy < 8; dy++) {
      const half = dy < 2 ? 2 + dy : 4;
      rect(c, caveX - half, HORIZON - 7 + dy, half * 2 + 1, 1, "#150D2E");
    }
    // Dunes, nearer and darker each time.
    for (let x = 0; x < w; x++) {
      const m = R(midDune(x));
      rect(c, x, m, 1, h - m, "#3A2763");
      dot(c, x, m, "#5A3D86");
      if ((x + m) % 3 === 0) dot(c, x, m + 1, "#4A3275");
    }
    for (let x = 0; x < w; x++) {
      const n = R(nearGround(x));
      rect(c, x, n, 1, h - n, "#281C4C");
      dot(c, x, n, "#3D2C68");
    }
    // Stepping stones from the front of the scene to the door.
    for (let i = 0; i < 7; i++) {
      const p = i / 6;
      const x = R(w * 0.5 + (houseX - 4 - w * 0.5) * p + Math.sin(i * 1.7) * 3);
      const y = R(116 - (116 - houseBase - 3) * p);
      const size = i < 2 ? 4 : i < 5 ? 3 : 2;
      rect(c, x, y, size, 1, "#4B3A78");
      if (size > 2) rect(c, x + 1, y - 1, size - 2, 1, "#5A478C");
    }
    // The house: a mud-brick cube with a small dome.
    rect(c, houseX - 12, houseBase - 15, 24, 15, "#5B3E6E");
    rect(c, houseX + 6, houseBase - 15, 6, 15, "#47305B");
    rect(c, houseX - 13, houseBase - 16, 26, 1, "#7A5590");
    for (const dx of [-13, -7, -1, 5, 11]) rect(c, houseX + dx, houseBase - 18, 2, 2, "#5B3E6E");
    for (let dy = 0; dy < 5; dy++) {
      const half = [2, 4, 5, 6, 6][dy];
      rect(c, houseX - 4 - half, houseBase - 23 + dy, half * 2, 1, dy === 0 ? "#7A5590" : "#523766");
    }
    dot(c, houseX - 4, houseBase - 25, "#F5A742");
    dot(c, houseX - 4, houseBase - 24, "#7A5590");
    // The well: a stone ring, two posts and a beam.
    rect(c, wellX - 5, wellBase - 4, 11, 5, "#63527F");
    rect(c, wellX - 5, wellBase - 5, 11, 1, "#8B79A8");
    rect(c, wellX - 3, wellBase - 4, 7, 1, "#150D2E");
    rect(c, wellX - 5, wellBase - 13, 1, 8, "#4B3668");
    rect(c, wellX + 5, wellBase - 13, 1, 8, "#4B3668");
    rect(c, wellX - 6, wellBase - 14, 13, 1, "#6B5488");
    // A staff left leaning against the well.
    for (let i = 0; i < 13; i++) dot(c, wellX + 12 - R(i / 3), wellBase - i, i > 10 ? "#E2B56E" : "#B98A4E");
    // Palm trunk (the fronds move, they are drawn every frame).
    const palmX = houseX + 22;
    for (let i = 0; i < 22; i++) {
      const x = palmX + R(Math.sin(i / 9) * 2);
      rect(c, x, houseBase + 1 - i, 2, 1, i % 3 === 0 ? "#2B1D45" : "#3A2754");
    }
    // Foreground: the darkest strip, with a few tufts and rocks.
    for (let x = 0; x < w; x++) {
      const f = R(foreground(x));
      rect(c, x, f, 1, h - f, "#150E2E");
      if (x % 11 === 3) rect(c, x, f - 2, 1, 2, "#150E2E");
      if (x % 11 === 4) rect(c, x, f - 3, 1, 3, "#150E2E");
      if (x % 29 === 9) rect(c, x, f - 1, 4, 1, "#1F1640");
    }
  });

  const rand = rng(41);
  const stars = Array.from({ length: R(w * 0.42) }, () => ({ x: Math.floor(rand() * w), y: 1 + Math.floor(rand() * 58), speed: 0.6 + rand() * 1.8, phase: rand() * 6.28, big: rand() > 0.9 }));

  const made = { back, front, stars };
  layerCache.set(key, made);
  return made;
}

const CLOUD = [
  [3, 0, 9],
  [1, 1, 15],
  [0, 2, 19],
  [2, 3, 14],
] as const;

export const paintDesertNight: Painter = (c, w, h, t) => {
  const { back, front, stars } = desertLayers(w, h);
  c.drawImage(back, 0, 0);

  // Stars: each one breathes at its own pace.
  for (const s of stars) {
    const k = Math.sin(t * s.speed + s.phase);
    if (k < -0.75) continue;
    dot(c, s.x, s.y, k > 0.55 ? "#FFFFFF" : "#A9A0DC");
    if (s.big && k > 0.8) {
      dot(c, s.x - 1, s.y, "#A9A0DC");
      dot(c, s.x + 1, s.y, "#A9A0DC");
      dot(c, s.x, s.y - 1, "#A9A0DC");
      dot(c, s.x, s.y + 1, "#A9A0DC");
    }
  }

  // A shooting star now and then.
  const cycle = t % 11;
  if (cycle < 0.7) {
    const p = cycle / 0.7;
    const sx = w * 0.3 + p * 46;
    const sy = 8 + p * 17;
    for (let i = 0; i < 7; i++) dot(c, sx - i * 2, sy - i * 0.75, i < 2 ? "#FFFFFF" : i < 4 ? "#C9C1F2" : "#6E63B8");
  }

  // Thin clouds drifting in front of the sky, behind the mountains.
  for (let i = 0; i < 3; i++) {
    const span = w + 60;
    const x = ((i * 97 + t * (1.4 + i * 0.5)) % span) - 30;
    const y = 30 + i * 9;
    for (const [dx, dy, len] of CLOUD) {
      rect(c, x + dx, y + dy, len, 1, dy === 0 ? "#3D2A78" : "#2B1D60");
    }
  }

  c.drawImage(front, 0, 0);

  const houseX = R(w * 0.64);
  const houseBase = R(nearGround(houseX)) + 2;
  const wellX = R(w * 0.4);
  const wellBase = R(nearGround(wellX)) + 5;
  const caveX = R(w * 0.2);
  const flick = Math.sin(t * 9) * 0.5 + Math.sin(t * 13.7) * 0.5;

  // A fire deep inside the cave.
  dot(c, caveX, HORIZON - 1, flick > 0 ? "#FFC66B" : "#F5A742");
  dot(c, caveX - 1, HORIZON - 1, "#B86A1E");
  dot(c, caveX + 1, HORIZON - 1, "#B86A1E");
  if (flick > 0.3) dot(c, caveX, HORIZON - 2, "#F5A742");

  // The lit door and window of the house, and the light they throw on the sand.
  const warm = flick > 0.2 ? "#FFD487" : "#FFC66B";
  for (let dy = 0; dy < 9; dy++) {
    const half = dy === 0 ? 1 : 2;
    rect(c, houseX - 5 - half, houseBase - 9 + dy, half * 2 + 1, 1, dy < 3 ? warm : "#F5A742");
  }
  rect(c, houseX + 2, houseBase - 11, 3, 3, warm);
  dot(c, houseX + 3, houseBase - 10, "#B86A1E");
  for (let dy = 0; dy < 7; dy++) {
    const half = 3 + dy + (flick > 0.4 ? 1 : 0);
    for (let dx = -half; dx <= half; dx++) {
      const x = houseX - 5 + dx - R(dy * 0.6);
      const y = houseBase + dy;
      if ((x + y) % 2 === 0) dot(c, x, y, dy < 3 ? "#8A5A5E" : "#55365E");
    }
  }

  // Palm fronds swaying.
  const palmX = houseX + 22 + R(Math.sin(21 / 9) * 2);
  const palmY = houseBase - 21;
  const fronds = [
    { dir: -1, curve: 0.11, lift: 4 },
    { dir: -1, curve: 0.2, lift: 2 },
    { dir: -1, curve: 0.05, lift: 6 },
    { dir: 1, curve: 0.11, lift: 4 },
    { dir: 1, curve: 0.2, lift: 2 },
    { dir: 1, curve: 0.05, lift: 6 },
  ];
  fronds.forEach((f, i) => {
    for (let k = 0; k < 10; k++) {
      const sway = R((Math.sin(t * 1.3 + i * 0.7) * k) / 7);
      const x = palmX + f.dir * k + sway;
      const y = palmY + R(k * k * f.curve) - R((f.lift * Math.min(k, 4)) / 4);
      dot(c, x, y, k < 6 ? "#3C8473" : "#2A5F5A");
      if (k > 2 && k < 9) dot(c, x, y + 1, "#234B4E");
    }
  });
  rect(c, palmX - 1, palmY, 3, 2, "#2B1D45");

  // The bucket swings a little on its rope.
  const swing = R(Math.sin(t * 1.6) * 1.2);
  for (let i = 0; i < 4; i++) dot(c, wellX + R((swing * i) / 4), wellBase - 13 + i, "#A99BC4");
  rect(c, wellX - 1 + swing, wellBase - 9, 3, 3, "#8B79A8");
  rect(c, wellX - 1 + swing, wellBase - 9, 3, 1, "#B9AACF");

  // The lantern at the front: a flame of three shapes and a glow that breathes.
  const lx = R(Math.max(12, w * 0.11));
  const ly = R(foreground(lx)) - 1;
  const glow = 13 + (flick > 0 ? 1 : 0);
  for (let dy = -glow; dy <= glow; dy++) {
    for (let dx = -glow; dx <= glow; dx++) {
      const d = Math.hypot(dx, dy * 1.15);
      if (d > glow) continue;
      const x = lx + dx;
      const y = ly - 6 + dy;
      const every = d < glow * 0.45 ? 2 : d < glow * 0.75 ? 3 : 5;
      if ((x * 3 + y * 5) % every === 0) dot(c, x, y, d < glow * 0.45 ? "#7A4A35" : "#4A2E4A");
    }
  }
  rect(c, lx - 3, ly - 1, 7, 2, "#0B0719");
  rect(c, lx - 2, ly - 10, 5, 9, "#2A1A12");
  rect(c, lx - 3, ly - 11, 7, 1, "#0B0719");
  rect(c, lx - 1, ly - 13, 3, 2, "#0B0719");
  dot(c, lx, ly - 15, "#0B0719");
  dot(c, lx - 1, ly - 14, "#0B0719");
  dot(c, lx + 1, ly - 14, "#0B0719");
  const shape = Math.floor(t * 7) % 3;
  rect(c, lx - 1, ly - 5, 3, 3, "#F5A742");
  rect(c, lx - 1, ly - 7, 3, 2, "#FFC66B");
  dot(c, lx + (shape === 1 ? 1 : shape === 2 ? -1 : 0), ly - 8, "#FFE3A3");
  if (shape !== 0) dot(c, lx, ly - 8, "#FFC66B");
  dot(c, lx, ly - 4, "#FFF3CF");
  rect(c, lx - 3, ly - 10, 1, 9, "#0B0719");
  rect(c, lx + 3, ly - 10, 1, 9, "#0B0719");

  // Sparks rising from the lantern and drifting over the sand.
  for (let i = 0; i < 16; i++) {
    const life = (t * (0.09 + (i % 5) * 0.018) + i * 0.137) % 1;
    const baseX = i < 6 ? lx + (i - 3) * 2 : (w * (0.18 + ((i * 53) % 70) / 100)) % w;
    const x = baseX + Math.sin(t * 0.9 + i * 2.1) * 4;
    const y = (i < 6 ? ly - 12 : 104) - life * (i < 6 ? 46 : 34);
    if (Math.sin(t * 3 + i) < -0.5 || life > 0.92) continue;
    dot(c, x, y, life < 0.5 ? "#FFD487" : "#B86A1E");
  }
};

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

/** 4. Voice: a microphone and the sound wave it records. */
export const paintWave: Painter = (c, w, h, t) => {
  frameBg(c, w, h);
  const mx = 16;
  const my = R(h / 2);
  rect(c, mx - 3, my - 12, 7, 13, "#A9A3CC");
  rect(c, mx - 2, my - 13, 5, 1, "#A9A3CC");
  rect(c, mx - 2, my - 10, 5, 1, "#5F588F");
  rect(c, mx - 2, my - 7, 5, 1, "#5F588F");
  rect(c, mx - 2, my - 4, 5, 1, "#5F588F");
  rect(c, mx - 5, my - 3, 1, 5, "#6B6399");
  rect(c, mx + 5, my - 3, 1, 5, "#6B6399");
  rect(c, mx - 5, my + 2, 11, 1, "#6B6399");
  rect(c, mx, my + 3, 1, 5, "#6B6399");
  rect(c, mx - 3, my + 8, 7, 1, "#6B6399");
  const bars = Math.floor((w - 38) / 3);
  for (let i = 0; i < bars; i++) {
    const n = Math.sin(i * 0.55 - t * 5) * 0.5 + Math.sin(i * 1.3 + t * 3.1) * 0.3 + Math.sin(i * 0.17 + t * 1.2) * 0.2;
    const env = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + i * 0.08));
    const len = Math.max(1, R(Math.abs(n) * env * 20));
    const x = 30 + i * 3;
    rect(c, x, my - len, 2, len * 2, len > 12 ? "#8CF0CB" : "#56D3A8");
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
