/**
 * Where each pose of the author's characters sits in public/stories/cast.png (one drawn pixel
 * per pixel): x, y, width, height, then the offset of the drawing in its own frame. The offsets
 * of the seated poses are set so that the rock never moves when a character changes pose.
 */
export const CAST_SRC = "/stories/cast.png";
export const CAST_SIZE = { width: 640, height: 372 } as const;

export const ATLAS = {
  samiSit: [451, 0, 66, 89, 38, 33],
  samiTalk: [518, 0, 74, 89, 38, 33],
  samiSip: [182, 0, 66, 91, 38, 31],
  samiTouch: [385, 0, 65, 90, 39, 32],
  samiGasp: [0, 112, 70, 89, 36, 33],
  samiJump: [57, 0, 80, 95, 26, 24],
  samiArms: [249, 0, 69, 91, 39, 30],
  inesSit: [148, 112, 62, 82, 37, 37],
  inesTalk: [342, 112, 66, 81, 33, 38],
  inesHands: [211, 112, 62, 82, 36, 37],
  inesGasp: [409, 112, 62, 81, 37, 38],
  ammiSit: [274, 112, 67, 82, 36, 37],
  ammiTalk: [71, 112, 76, 83, 27, 36],
  ammiFinger: [472, 112, 71, 81, 32, 38],
  samiStand: [0, 0, 56, 111, 0, 0],
  inesStand: [138, 0, 43, 93, 0, 0],
  ammiStand: [319, 0, 65, 91, 0, 0],
  jar: [148, 328, 27, 31, 22, 65],
  pit: [176, 328, 47, 25, 26, 81],
  run0: [320, 202, 46, 55, 22, 27],
  run1: [451, 202, 34, 51, 24, 31],
  run2: [241, 202, 35, 56, 24, 26],
  run3: [277, 202, 42, 56, 21, 26],
  run4: [367, 202, 46, 55, 22, 27],
  run5: [414, 202, 36, 52, 24, 30],
  run6: [165, 202, 32, 57, 24, 25],
  run7: [198, 202, 42, 57, 21, 25],
  dog0: [486, 202, 73, 48, 28, 52],
  dog1: [74, 279, 73, 47, 28, 54],
  dog2: [296, 279, 73, 46, 28, 55],
  dog3: [370, 279, 73, 46, 28, 55],
  dog4: [560, 202, 73, 48, 28, 53],
  dog5: [148, 279, 73, 47, 28, 52],
  dog6: [222, 279, 73, 47, 28, 52],
  dog7: [518, 279, 73, 45, 28, 54],
  dog8: [0, 328, 73, 44, 28, 55],
  dog9: [74, 328, 73, 44, 28, 55],
  dog10: [444, 279, 73, 46, 28, 53],
  dog11: [0, 279, 73, 48, 28, 52],
  man0: [37, 202, 42, 75, 42, 24],
  man1: [544, 112, 38, 76, 42, 23],
  man2: [583, 112, 35, 76, 43, 23],
  man3: [80, 202, 47, 74, 39, 25],
  man4: [128, 202, 36, 73, 43, 26],
  man5: [0, 202, 36, 76, 43, 23],
} as const;
export type Pose = keyof typeof ATLAS;

type Ctx = CanvasRenderingContext2D;

/** Draws a pose. (x, y) is the corner of its frame, so all the poses of a character share it. */
export function put(ctx: Ctx, sheet: HTMLImageElement, pose: Pose, x: number, y: number) {
  const [sx, sy, w, h, ox, oy] = ATLAS[pose];
  ctx.drawImage(sheet, sx, sy, w, h, Math.round(x) + ox, Math.round(y) + oy, w, h);
}

/** The same, mirrored. (x, y) is the top left corner of the drawing itself. */
export function putFlipped(ctx: Ctx, sheet: HTMLImageElement, pose: Pose, x: number, y: number) {
  const [sx, sy, w, h] = ATLAS[pose];
  ctx.save();
  ctx.translate(Math.round(x) + w, Math.round(y));
  ctx.scale(-1, 1);
  ctx.drawImage(sheet, sx, sy, w, h, 0, 0, w, h);
  ctx.restore();
}

/** A standing character that breathes: everything above `split` goes down one pixel and back. */
export function putBreathing(ctx: Ctx, sheet: HTMLImageElement, pose: Pose, x: number, y: number, split: number, down: boolean) {
  const [sx, sy, w, h] = ATLAS[pose];
  ctx.drawImage(sheet, sx, sy + split, w, h - split, x, y + split, w, h - split);
  ctx.drawImage(sheet, sx, sy, w, split, x, y + (down ? 1 : 0), w, split);
}

/** A repeatable number between 0 and 1 for a pair of integers. */
export const noise = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Repeats a set sideways, every other copy mirrored, so its edges always meet. */
export function tile(ctx: Ctx, img: HTMLImageElement, left: number, y: number, w: number) {
  const iw = img.width;
  for (let k = Math.floor(-left / iw); left + k * iw < w; k++) {
    const x = Math.round(left + k * iw);
    if (Math.abs(k) % 2 === 0) ctx.drawImage(img, x, y);
    else {
      ctx.save();
      ctx.translate(x + iw, y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    }
  }
}

/** The fire of the series: three colours drawn row by row, and sparks that go out as they rise. */
export function fire(ctx: Ctx, x: number, y: number, time: number) {
  const tick = Math.floor(time * 8);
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
      ctx.fillRect(x - left + sway, y - r - 1, left + right + 1, 1);
    }
  }
  for (let s = 0; s < 6; s++) {
    const run = time * 0.55 + s * 0.37;
    const life = run % 1;
    if (life > 0.85 || (tick + s) % 5 === 0) continue;
    ctx.fillStyle = life < 0.4 ? "#FFD76A" : life < 0.65 ? "#F58A1F" : "#B3401F";
    ctx.fillRect(x + Math.round((noise(s, Math.floor(run)) - 0.5) * 14 + Math.sin(life * 6 + s) * 2), y - 16 - Math.round(life * 34), 1, 1);
  }
}

/** The light of the fire on the ground, wider and narrower with the flames. */
export function glow(ctx: Ctx, x: number, y: number, time: number) {
  const breath = noise(Math.floor(time * 8), 7);
  for (let row = -9; row <= 12; row++) {
    const half = Math.round((44 + breath * 5) * Math.sqrt(Math.max(0, 1 - (row * row) / 150)));
    if (half < 2) continue;
    ctx.fillStyle = `rgba(255,138,48,${(0.07 + breath * 0.03).toFixed(3)})`;
    ctx.fillRect(x - half, y + 6 + row, half * 2, 1);
    ctx.fillStyle = `rgba(255,176,82,${(0.05 + breath * 0.02).toFixed(3)})`;
    ctx.fillRect(x - Math.round(half * 0.55), y + 6 + row, Math.round(half * 1.1), 1);
  }
}

const GLYPHS = {
  "?": ["01110", "10001", "00010", "00100", "00000", "00100"],
  ok: ["00001", "00010", "10100", "01000", "00000"],
} as const;

/** The small bubble above a head: dots that come one by one, a question, or a green tick. */
export function bubble(ctx: Ctx, x: number, y: number, what: "dots" | "?" | "ok", since: number) {
  ctx.fillStyle = "#1A0F24";
  ctx.fillRect(x + 1, y, 11, 10);
  ctx.fillRect(x, y + 1, 13, 8);
  ctx.fillRect(x + 3, y + 10, 3, 1);
  ctx.fillRect(x + 3, y + 11, 2, 1);
  ctx.fillStyle = "#FFF1D2";
  ctx.fillRect(x + 2, y + 1, 9, 8);
  ctx.fillRect(x + 1, y + 2, 11, 6);
  ctx.fillRect(x + 4, y + 9, 1, 1);
  ctx.fillStyle = what === "ok" ? "#2F8A3C" : what === "?" ? "#C93A50" : "#1A0F24";
  if (what === "dots") for (let d = 0; d <= Math.floor(since / 0.3) % 3; d++) ctx.fillRect(x + 3 + d * 3, y + 4, 1, 1);
  else GLYPHS[what].forEach((row, r) => row.split("").forEach((c, i) => c === "1" && ctx.fillRect(x + 4 + i, y + 2 + r, 1, 1)));
}
