import { ATLAS, bubble, fire, glow, noise, put, putBreathing, tile, type Pose } from "./cast";
import type { Painter } from "./pixel-canvas";

/**
 * How an episode is made, played by the characters on the author's own sets. Step 4 is in
 * camp.ts, because it shares the fire and the dialogue of the opening scene.
 */
export const SETS = { library: "/stories/set-library.png", garden: "/stories/set-garden.png", desert: "/stories/set-desert.png", path: "/stories/set-path.png" } as const;

type Img = HTMLImageElement | null;
const INK = "#1A0F24";

/** 1. Sources and script. Inès writes, Ammi Bachir questions a line, she corrects it, he agrees. */
export function makeScript(set: Img, sheet: Img): Painter {
  const lines = [30, 36, 26, 34, 38, 22, 31];
  const wrong = 3;
  return (c, w, h, time) => {
    c.fillStyle = "#3B2417";
    c.fillRect(0, 0, w, h);
    if (!set || !sheet) return;
    const t = time % 11;
    const mid = Math.round(w / 2);
    tile(c, set, mid - 90, h - 200, w);

    // The page held between them.
    const px = mid - 25;
    const py = 12;
    c.fillStyle = INK;
    c.fillRect(px - 3, py - 2, 56, 70);
    c.fillStyle = "#C9AE78";
    c.fillRect(px - 2, py - 1, 54, 4);
    c.fillRect(px - 2, py + 63, 54, 4);
    c.fillStyle = "#F4E2B4";
    c.fillRect(px, py + 3, 50, 60);
    c.fillStyle = "#B4622A";
    c.fillRect(px + 5, py + 7, 18, 2);
    const total = lines.reduce((a, b) => a + b, 0);
    let left = Math.min(1, t / 3.6) * total;
    const fixed = t > 6;
    lines.forEach((len, i) => {
      const y = py + 14 + i * 6;
      let n = Math.max(0, Math.min(len, Math.floor(left)));
      left -= len;
      if (i === wrong && fixed) n = Math.min(len, Math.floor((t - 6) * 40));
      if (!n) return;
      c.fillStyle = i === wrong ? (fixed ? "#2F8A3C" : "#5B3E54") : "#5B3E54";
      c.fillRect(px + 5, y, n, 2);
      if (i === wrong && t > 4.4 && !fixed) {
        c.fillStyle = "#C93A50";
        c.fillRect(px + 3, y + 1, Math.min(len + 4, Math.floor((t - 4.4) * 60)), 1);
      }
      if (n < len && Math.floor(t * 6) % 2 === 0) {
        c.fillStyle = "#B4622A";
        c.fillRect(px + 6 + n, y - 1, 1, 4);
      }
    });

    const beat = Math.floor(time / 0.7);
    putBreathing(c, sheet, "inesStand", mid - 78, h - 96, 40, beat % 2 === 0);
    putBreathing(c, sheet, "ammiStand", mid + 21, h - 94, 42, beat % 2 === 1);
    if (t > 0.4 && t < 3.6) bubble(c, mid - 58, h - 112, "dots", t);
    if (t > 4.1 && t < 5.8) bubble(c, mid + 32, h - 110, "?", t);
    if (t > 7.4 && t < 10.4) bubble(c, mid + 32, h - 110, "ok", t);
  };
}

/** 2. The sets. The garden comes out of the grid, big squares first, while Sami drinks his tea. */
export function makeGrid(set: Img, sheet: Img): Painter {
  const levels = [16, 8, 4, 2, 1];
  let cache: { key: string; at: HTMLCanvasElement[] } | null = null;
  const build = (w: number, h: number, img: HTMLImageElement) => {
    const full = document.createElement("canvas");
    full.width = w;
    full.height = h;
    tile(full.getContext("2d")!, img, Math.round(w / 2) - 90, h - 172, w);
    return levels.map((n) => {
      const small = document.createElement("canvas");
      small.width = Math.ceil(w / n);
      small.height = Math.ceil(h / n);
      const s = small.getContext("2d")!;
      s.drawImage(full, 0, 0, small.width * n, small.height * n, 0, 0, small.width, small.height);
      const back = document.createElement("canvas");
      back.width = w;
      back.height = h;
      const b = back.getContext("2d")!;
      b.imageSmoothingEnabled = false;
      b.drawImage(small, 0, 0, small.width * n, small.height * n);
      return back;
    });
  };
  return (c, w, h, time) => {
    c.fillStyle = "#1D3A44";
    c.fillRect(0, 0, w, h);
    if (!set || !sheet) return;
    const key = `${w}x${h}`;
    if (cache?.key !== key) cache = { key, at: build(w, h, set) };
    const t = time % 11;
    c.fillStyle = "#2C5560";
    for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 16) c.fillRect(0, y, w, 1);
    for (let y = 0; y < h; y += 16) {
      for (let x = 0; x < w; x += 16) {
        const start = 0.3 + (x / w) * 2.4 + noise(x, y) * 1.6;
        const level = Math.min(levels.length - 1, Math.floor((t - start) / 0.55));
        if (level < 0) continue;
        c.drawImage(cache.at[level], x, y, 16, 16, x, y, 16, 16);
        if (t - start < 0.18) {
          c.fillStyle = "#FFF1D2";
          c.fillRect(x, y, 16, 16);
        }
      }
    }
    const pose: Pose = t < 1.2 ? "samiSit" : t < 2.1 ? "samiSip" : t < 6.4 ? (Math.floor(t / 1.1) % 3 === 0 ? "samiSip" : "samiSit") : t < 7.2 ? "samiJump" : t < 8.2 ? "samiGasp" : "samiTouch";
    put(c, sheet, pose, Math.round(w / 2) - 122, h - 126 - (pose === "samiJump" && t < 6.8 ? 2 : 0));
  };
}

/** 3. Animation. First drawing after drawing, with the previous ones still showing; then it runs. */
export function makeRun(set: Img, sheet: Img): Painter {
  return (c, w, h, time) => {
    c.fillStyle = "#E98A55";
    c.fillRect(0, 0, w, h);
    if (!set || !sheet) return;
    const t = time % 10;
    const slow = t < 3.6;
    const run = Math.max(0, t - 3.6);
    // The planted foot goes back 12 pixels from one drawing to the next: the ground does too,
    // in the same step, so the foot never slides.
    const step = Math.floor(run * 11);
    tile(c, set, Math.round(w / 2) - 90 - step * 12, h - 172, w);
    const ground = h - 16;
    const frame = slow ? Math.floor(t / 0.45) % 8 : step % 8;
    const x = Math.round(w / 2) - 24;
    const y = ground - 82;
    c.fillStyle = "rgba(90,34,30,0.35)";
    c.fillRect(x + 6, ground - 1, 34, 2);
    if (slow) {
      for (const back of [2, 1]) {
        if (Math.floor(t / 0.45) < back) continue;
        c.globalAlpha = back === 2 ? 0.22 : 0.42;
        put(c, sheet, `run${(frame + 8 - back) % 8}` as Pose, x - 22 - back * 17, y);
      }
      c.globalAlpha = 1;
    } else {
      for (let i = 0; i < 5; i++) {
        const life = (run * 2.4 + i * 0.21) % 1;
        c.fillStyle = life < 0.5 ? "#FFD9A0" : "#E9A66F";
        c.fillRect(x + 6 - Math.round(life * 26), ground - 1 - Math.round(life * 6 + noise(i, 2) * 3), life < 0.5 ? 2 : 1, life < 0.5 ? 2 : 1);
      }
    }
    put(c, sheet, `run${frame}` as Pose, x - 22, y);

    // The strip of the eight drawings.
    const cell = 13;
    const sx = Math.round((w - cell * 8) / 2);
    c.fillStyle = INK;
    c.fillRect(0, 0, w, 17);
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i === frame ? "#FFC247" : "#4A3350";
      c.fillRect(sx + i * cell + 1, 4, cell - 2, 9);
      c.fillStyle = i === frame ? INK : "#7B5E7C";
      const lift = [0, 1, 2, 1, 0, 1, 2, 1][i];
      c.fillRect(sx + i * cell + 6, 5 + (lift === 2 ? 0 : 1), 2, 2);
      c.fillRect(sx + i * cell + 5, 8, 3, 2);
      c.fillRect(sx + i * cell + 5 - lift, 10, 2, 2);
      c.fillRect(sx + i * cell + 7 + lift, 10, 2, 2);
    }
    for (let i = 0; i < w; i += 6) {
      c.fillStyle = "#4A3350";
      c.fillRect(i + 1, 1, 3, 1);
      c.fillRect(i + 1, 15, 3, 1);
    }
  };
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Corner of the part of each poster shown on the sheet: where its characters are. */
const FACES = [[36, 22], [12, 20], [24, 38], [18, 34], [24, 34]] as const;

/** 5. Editing. The episodes play on a sheet hung in the night; Sami and Inès watch. */
export function makeScreening(bg: Img, sheet: Img, posters: Img[]): Painter {
  return (c, w, h, time) => {
    c.fillStyle = "#141233";
    c.fillRect(0, 0, w, h);
    if (!bg || !sheet) return;
    const mid = Math.round(w / 2);
    tile(c, bg, mid - 90, h - 250, w);
    c.fillStyle = "rgba(18,14,52,0.62)";
    c.fillRect(0, 0, w, h);

    const n = posters.length;
    const every = 3;
    const index = Math.floor(time / every);
    const t = time % every;
    const sw = 88;
    const sh = 56;
    const sx = mid - sw / 2;
    const sy = 8;
    c.fillStyle = "#6B4630";
    c.fillRect(sx - 6, sy - 5, 3, 82);
    c.fillRect(sx + sw + 3, sy - 5, 3, 82);
    c.fillRect(sx - 8, sy - 5, sw + 16, 3);
    c.fillStyle = INK;
    c.fillRect(sx - 2, sy - 2, sw + 4, sh + 4);
    const now = posters[index % n];
    const before = posters[(index + n - 1) % n];
    const show = (img: Img, k: number) => img && c.drawImage(img, FACES[k % n][0], FACES[k % n][1], sw, sh, sx, sy, sw, sh);
    if (t < 0.7 && index > 0) show(before, index + n - 1);
    else show(now, index);
    const [fx, fy] = FACES[index % n];
    if (t < 0.7 && index > 0 && now) {
      for (let y = 0; y < sh; y += 4) for (let x = 0; x < sw; x += 4) if (BAYER[((y >> 2) % 4) * 4 + ((x >> 2) % 4)] < (t / 0.7) * 16) c.drawImage(now, fx + x, fy + y, 4, 4, sx + x, sy + y, 4, 4);
    }
    // The cutting table under it: one block per episode, and the head that moves along.
    const bw = Math.floor(sw / n);
    const head = ((index % n) + t / every) * bw;
    c.fillStyle = INK;
    c.fillRect(sx - 2, sy + sh + 5, sw + 4, 9);
    for (let i = 0; i < n; i++) {
      c.fillStyle = ["#E5566A", "#5C7FD0", "#F58A1F", "#E0B443", "#7FB04A"][i % 5];
      c.fillRect(sx + i * bw, sy + sh + 7, bw - 1, 5);
    }
    c.fillStyle = "#FFF1D2";
    c.fillRect(Math.round(sx + head), sy + sh + 4, 1, 11);

    // The light of the picture flickers on the two of them.
    const seat = h - 82;
    put(c, sheet, t < 0.9 && index % 2 === 0 ? "samiGasp" : t > 1.9 && t < 2.6 ? "samiSip" : "samiSit", mid - 108, seat);
    put(c, sheet, index % 3 === 1 ? "inesGasp" : index % 3 === 2 ? "inesHands" : "inesSit", mid - 24, seat - 2);
  };
}

/**
 * The end of the page: night, the fire is still going. Ammi Bachir keeps watch, the dog of
 * episode 3 sleeps next to him. Nobody walks: only breathing, an ear, flames and fireflies.
 */
export function makeVigil(set: Img, sheet: Img): Painter {
  return (c, w, h, time) => {
    c.fillStyle = "#2E2D5F";
    c.fillRect(0, 0, w, h);
    if (!set || !sheet) return;
    const top = h - 312;
    tile(c, set, Math.round(w / 2) - 90, top, w);
    c.fillStyle = "rgba(16,12,48,0.34)";
    c.fillRect(0, 0, w, h);

    // The two of them fill a phone; on a wide screen they sit right of the middle.
    const x = Math.round(w < 260 ? w / 2 + 10 : w * 0.6);
    const y = top + 270;
    glow(c, x, y, time);

    // The dog, facing the fire. Its back rises and falls; sometimes an ear goes up.
    const nap = time % 9;
    const dog: Pose = (nap > 5.2 && nap < 5.6) || (nap > 5.9 && nap < 6.7) ? "dogEar" : "dogSleep";
    const [sx, sy, dw, dh] = ATLAS[dog];
    const dy = y + 6 - dh;
    const back = dh - 15;
    const out = time % 3.6 > 1.9 ? 1 : 0;
    c.fillStyle = "rgba(12,8,28,0.45)";
    c.fillRect(x - 100, y + 4, 66, 3);
    c.save();
    c.translate(x - 32, dy);
    c.scale(-1, 1);
    c.drawImage(sheet, sx, sy + back, dw, 15, 0, back, dw, 15);
    c.drawImage(sheet, sx, sy, dw, back, 0, out, dw, back);
    c.restore();

    const ax = x - 23 + ATLAS.ammiSit[4];
    const ay = y - 116 + ATLAS.ammiSit[5];
    putBreathing(c, sheet, "ammiSit", ax, ay, 34, time % 4.4 > 2.4);
    // His lantern.
    const flame = noise(Math.floor(time * 5), 21);
    c.fillStyle = `rgba(255,196,96,${(0.1 + flame * 0.05).toFixed(3)})`;
    for (let r = -8; r <= 8; r++) {
      const half = Math.round(Math.sqrt(81 - r * r));
      c.fillRect(ax + 60 - half, ay + 61 + r, half * 2, 1);
    }
    put(c, sheet, "pit", x - 49, y - 93);
    fire(c, x, y, time);

    // Fireflies in the bushes.
    for (let i = 0; i < Math.round(w / 34); i++) {
      const phase = (time * 0.4 + noise(i, 9) * 4) % 4;
      if (phase > 1.6) continue;
      c.fillStyle = phase < 0.3 || phase > 1.3 ? "rgba(255,226,120,0.4)" : "#FFE278";
      c.fillRect(Math.round(noise(i, 4) * w + Math.sin(time * 0.8 + i) * 5), Math.round(h - 14 - noise(i, 5) * 26 + Math.cos(time * 0.6 + i) * 4), 1, 1);
    }
  };
}

/** The jar of the counter. Empty while nothing was given; then the gold shows and coins drop in. */
export function makeJar(sheet: Img, ratio: number): Painter {
  return (c, w, h, time) => {
    c.clearRect(0, 0, w, h);
    if (!sheet) return;
    const [sx, sy, jw, jh] = ATLAS.jar;
    const x = Math.round((w - jw) / 2);
    const y = h - jh - 1;
    c.fillStyle = "rgba(20,8,14,0.45)";
    c.fillRect(x - 2, h - 3, jw + 5, 2);
    c.drawImage(sheet, sx, sy, jw, jh, x, y, jw, jh);
    if (ratio <= 0) {
      // No gold yet: the opening is dark.
      c.clearRect(x, y, jw, 4);
      c.fillStyle = INK;
      c.fillRect(x + 6, y + 3, jw - 12, 1);
      c.fillStyle = "#3A1D1A";
      c.fillRect(x + 6, y + 4, jw - 12, 4);
      return;
    }
    const drop = (time * 0.7) % 1;
    if (drop < 0.55) {
      c.fillStyle = "#FFC247";
      const flat = Math.floor(time * 10) % 2;
      c.fillRect(x + 12 + flat, Math.round(-3 + (drop / 0.55) * (y + 2)), 3 - flat, 3);
    }
    const glint = Math.floor(time * 2) % 5;
    c.fillStyle = "#FFF6D0";
    c.fillRect(x + 8 + glint * 3, y + 3 - (glint % 2), 1, 1);
  };
}
