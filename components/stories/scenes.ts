import type { Painter } from "./pixel-canvas";

/**
 * The pixel fireworks of the thank-you page, drawn by code one square at a time.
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
