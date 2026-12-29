/**
 * previews/platform.ts — frontend-platform: somebody uses a component of the
 * UI kit and the dashboard counts it, live over server-sent events. The
 * components and what is tracked on each are the playground's own; the
 * traffic is made up, and the caption says so.
 */
import {
  INK,
  accent,
  alongCable,
  cable,
  clamp,
  label,
  margins,
  panel,
  ramp,
} from "./brush";
import { magnified, type Draw } from "./scene";

const COMPONENTS = [
  { name: "Button", action: "click", before: 46 },
  { name: "Input", action: "focus", before: 34 },
  { name: "Modal", action: "click", before: 27 },
  { name: "Badge", action: "click", before: 19 },
] as const;

/** Which component is used next, over and over. */
const ORDER = [0, 1, 0, 3, 2, 0, 1, 2, 0, 3] as const;
/** Seconds between one use and the next. */
const BEAT = 1.15;
const LOOP = 24;
/** Where in a beat the event reaches the dashboard. */
const ARRIVES = 0.68;

/** The component of beat `n`; before the loop there was traffic too. */
const usedAt = (n: number): number =>
  ORDER[((n % ORDER.length) + ORDER.length) % ORDER.length];

/** How often each was used by beat `n`, the event of that beat included. */
const counts = (n: number, arrived: boolean): number[] =>
  COMPONENTS.map(
    ({ before }, i) =>
      before +
      Array.from({ length: n + (arrived ? 1 : 0) }, (_, k) => usedAt(k)).filter(
        (used) => used === i,
      ).length,
  );

/** What the component looks like, in a few strokes around its middle. */
const ICONS: readonly ((
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
) => void)[] = [
  (ctx, x, y) => ctx.roundRect(x, y - 5, 24, 10, 3),
  (ctx, x, y) => {
    ctx.rect(x, y - 5, 24, 10);
    ctx.moveTo(x + 4, y - 2.5);
    ctx.lineTo(x + 4, y + 2.5);
  },
  (ctx, x, y) => {
    ctx.rect(x, y - 7, 24, 14);
    ctx.rect(x + 5, y - 4, 14, 8);
  },
  (ctx, x, y) => ctx.roundRect(x + 4, y - 4, 16, 8, 4),
];

const drawDashboard = (
  ctx: CanvasRenderingContext2D,
  [x, y, w, h]: readonly [number, number, number, number],
  beat: number,
  part: number,
  shown: number,
) => {
  panel(ctx, x, y, w, h, { stroke: accent(0.28), fill: accent(0.02) });
  const left = x + 10;
  const width = w - 20;
  const arrived = part >= ARRIVES;
  const total = counts(beat, arrived);
  const used = usedAt(beat);
  const flash = arrived ? 1 - clamp((part - ARRIVES) / (1 - ARRIVES)) : 0;

  const big = clamp(h * 0.09, 18, 30);
  label(ctx, "Total Interactions", left, y + 16, { max: width });
  label(ctx, String(total.reduce((sum, n) => sum + n, 0)), left, y + 18 + big, {
    size: big,
    color: INK.accent,
    weight: 700,
  });

  const barsY = y + big + 30;
  const row = (h * 0.36) / COMPONENTS.length;
  const most = Math.max(...total) * 1.06;
  COMPONENTS.forEach(({ name }, i) => {
    const middle = barsY + row * (i + 0.5);
    const lit = i === used ? flash : 0;
    label(ctx, name, left, middle + 3.5, {
      size: 10.5,
      color: lit > 0.1 ? INK.text : INK.muted,
    });
    ctx.beginPath();
    ctx.rect(
      left + 46,
      middle - row * 0.32,
      ((width - 46) * total[i]) / most,
      row * 0.64,
    );
    ctx.fillStyle = accent(0.16 + lit * 0.45);
    ctx.fill();
    ctx.strokeStyle = accent(0.8);
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  const feedY = barsY + row * COMPONENTS.length + 16;
  label(ctx, "Live Activity", left, feedY, { max: width });
  const rows = Math.max(1, Math.floor((y + h - 6 - feedY) / 16));
  for (let i = 0; i < rows; i++) {
    const { name, action } =
      COMPONENTS[usedAt(arrived ? beat - i : beat - 1 - i)];
    const line = feedY + 16 * (i + 1);
    ctx.globalAlpha = shown * Math.max(0.35, 1 - i * 0.2);
    ctx.fillStyle = INK.accent;
    ctx.fillRect(left, line - 6, 4, 4);
    label(ctx, `${name} · ${action}`, left + 10, line, { color: INK.copy });
    if (width > 170)
      label(
        ctx,
        i === 0 ? "just now" : `${Math.round(i * BEAT)}s ago`,
        left + width,
        line,
        { align: "right" },
      );
  }
  ctx.globalAlpha = shown;
};

const draw: Draw = (ctx, w, h, t) => {
  const u = t % LOOP;
  // The count starts over with the loop: it goes dark for that.
  const shown = ramp(u, 0, 0.4) * (1 - ramp(u, LOOP - 0.5, LOOP));
  const beat = Math.floor(u / BEAT);
  const part = (u / BEAT) % 1;
  const used = usedAt(beat);
  const { side, top, right, bottom } = margins(w, h);
  const kit = w * 0.27;
  const x = w * 0.46;
  const row = (bottom - top + 8) / COMPONENTS.length;
  const middle = (i: number) => top + i * row + (row - 8) / 2;
  const [from, to] = [side + kit, x];
  const inlet = (top + bottom) / 2;

  ctx.save();
  ctx.globalAlpha = shown;
  label(ctx, "UI KIT", side, top - 9);
  label(ctx, "DASHBOARD", x, top - 9);

  COMPONENTS.forEach(({ name }, i) => {
    const lit = i === used ? 1 - clamp(part * 1.8) : 0;
    const y = middle(i);
    cable(ctx, from, y, to, inlet, accent(0.18));
    panel(ctx, side, top + i * row, kit, row - 8, {
      stroke: accent(0.28 + lit * 0.72),
      fill: accent(0.03 + lit * 0.18),
    });
    label(ctx, name, side + 10, y + 4, {
      size: 12,
      color: lit > 0.1 ? INK.text : INK.copy,
      max: kit - 20,
    });
    if (kit < 110) return;
    ctx.beginPath();
    ICONS[i](ctx, side + kit - 36, y);
    ctx.strokeStyle = accent(0.55 + lit * 0.45);
    ctx.stroke();
  });

  for (let i = 0; i < 4; i++) {
    const way = (part - i * 0.022) / ARRIVES;
    if (way <= 0 || way >= 1) continue;
    const [px, py] = alongCable(from, middle(used), to, inlet, ramp(way, 0, 1));
    ctx.globalAlpha = shown * (1 - i * 0.24);
    ctx.fillStyle = INK.warm;
    ctx.fillRect(px - 2, py - 2, 4, 4);
  }
  ctx.globalAlpha = shown;

  const chip = (from + to) / 2;
  ctx.fillStyle = INK.stage;
  ctx.fillRect(chip - 13, inlet - 7, 26, 14);
  label(ctx, "SSE", chip, inlet + 3.5, { color: INK.warm, align: "center" });

  drawDashboard(ctx, [x, top, right - x, bottom - top], beat, part, shown);
  ctx.restore();
};

export const loadPlatform = async (): Promise<Draw> => magnified(draw);
