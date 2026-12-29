/**
 * previews/brush.ts — The strokes the previews share: the page's colours,
 * its easing and its small print.
 */

export const INK = {
  stage: "#05070a",
  accent: "#66d9ed",
  text: "#f5f5f5",
  copy: "#d4d4d4",
  muted: "#a8a8a8",
  warm: "#f6c177",
} as const;

export const accent = (alpha: number): string =>
  `rgba(102, 217, 237, ${alpha})`;
export const stage = (alpha: number): string => `rgba(5, 7, 10, ${alpha})`;

export const clamp = (v: number, min = 0, max = 1): number =>
  Math.min(max, Math.max(min, v));

/** 0 before `from`, 1 after `to`, eased in between. */
export const ramp = (t: number, from: number, to: number): number => {
  const k = clamp((t - from) / (to - from));
  return k * k * (3 - 2 * k);
};

/** Below this the small print is decoration nobody can read. */
export const MIN_FONT = 9;

/** Every glyph of JetBrains Mono is this wide, in ems. */
const ADVANCE = 0.6;

export const textWidth = (text: string, size: number): number =>
  text.length * size * ADVANCE;

interface LabelStyle {
  size?: number;
  color?: string;
  weight?: 500 | 700;
  align?: "left" | "center" | "right";
  /** Room for it: shrinks down to MIN_FONT to fit, and is cut past that. */
  max?: number;
}

export const label = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  {
    size = 10,
    color = INK.muted,
    weight = 500,
    align = "left",
    max = Infinity,
  }: LabelStyle = {},
): void => {
  const fitted = Math.max(
    MIN_FONT,
    Math.min(size, max / (text.length * ADVANCE)),
  );
  const room = Math.floor(max / (fitted * ADVANCE) + 1e-6);
  ctx.font = `${weight} ${fitted}px "JetBrains Mono", monospace`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text.length > room ? `${text.slice(0, room - 1)}…` : text, x, y);
};

export const panel = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  { stroke, fill }: { stroke: string; fill?: string },
): void => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1;
  ctx.stroke();
};

/** A cable from one point to another, leaving and arriving level. */
export const cable = (
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stroke: string,
): void => {
  const mid = (x0 + x1) / 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.bezierCurveTo(mid, y0, mid, y1, x1, y1);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1;
  ctx.stroke();
};

/** The point `u` of the way along that same cable. */
export const alongCable = (
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  u: number,
): [number, number] => {
  const mid = (x0 + x1) / 2;
  const v = 1 - u;
  const near = v * v * v + 3 * v * v * u;
  return [
    v * v * v * x0 + 3 * v * u * mid + u * u * u * x1,
    near * y0 + (1 - near) * y1,
  ];
};

/** The margins every scene but the city's keeps. */
export const margins = (w: number, h: number) => {
  const side = Math.max(12, w * 0.045);
  const top = 30;
  return { side, top, right: w - side, bottom: h - Math.max(10, h * 0.04) };
};
