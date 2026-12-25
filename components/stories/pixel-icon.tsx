/**
 * A tiny pixel drawing described as rows of characters ("." is empty), rendered as crisp SVG
 * squares. Used for the logo and the small pictograms of the pixel stories site.
 */
export function PixelIcon({ rows, colors, size = 32, className, title }: { rows: readonly string[]; colors: Record<string, string>; size?: number; className?: string; title?: string }) {
  const w = rows[0].length;
  const h = rows.length;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={size} height={(size * h) / w} shapeRendering="crispEdges" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {rows.flatMap((row, y) => row.split("").map((ch, x) => (ch === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={colors[ch]} />)))}
    </svg>
  );
}

const WARM = { k: "#0B0719", a: "#F5A742", l: "#FFD487", w: "#FFF3CF", d: "#B86A1E", c: "#F6ECD6", m: "#A9A3CC", g: "#56D3A8", G: "#1F7F6B", r: "#D9647F" };

/** The lantern that serves as the logo. */
export const LANTERN = { colors: WARM, rows: [
  "....cc....",
  "...c..c...",
  "...cccc...",
  "..cccccc..",
  "..c.ll.c..",
  "..c.la.c..",
  "..claaac..",
  "..caawac..",
  "..c.aa.c..",
  "..cccccc..",
  ".cccccccc.",
] } as const;

export const HEART = { colors: WARM, rows: [
  ".rr..rr.",
  "rrrrrrrr",
  "rrrrrrrr",
  "rrrrrrrr",
  ".rrrrrr.",
  "..rrrr..",
  "...rr...",
] } as const;

export const REEL = { colors: WARM, rows: [
  "aaaaaaaaaa",
  "a.a.a.a.aa",
  "aaaaaaaaaa",
  "d........d",
  "d..l.....d",
  "d..ll....d",
  "d..lll...d",
  "d..ll....d",
  "d..l.....d",
  "dddddddddd",
] } as const;

export const COIN = { colors: WARM, rows: [
  "..aaaa..",
  ".alllla.",
  "alldllda",
  "alldllda",
  "alldllda",
  "alldllda",
  ".alllla.",
  "..aaaa..",
] } as const;

export const LOCK = { colors: WARM, rows: [
  "..mmmm..",
  ".m....m.",
  ".m....m.",
  "mmmmmmmm",
  "mmm..mmm",
  "mmm..mmm",
  "mmmmmmmm",
] } as const;
