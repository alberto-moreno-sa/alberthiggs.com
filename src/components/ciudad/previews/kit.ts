/**
 * previews/kit.ts — go-service-kit: a service embeds the shared client in its
 * own and has its methods without writing them. The code is the README's,
 * and each call lights up the method it came with.
 */
import {
  INK,
  accent,
  cable,
  clamp,
  label,
  margins,
  panel,
  ramp,
  textWidth,
} from "./brush";
import { magnified, type Draw } from "./scene";

const LOOP = 11;
/** Seconds to type it all. */
const TYPING = 6.4;

/** A line in three: before, the name that matters, after. */
const CODE = [
  ["type ", "MyClient", " struct {"],
  ["  *", "contentful.Client", ""],
  ["}", "", ""],
  ["", "", ""],
  ["c := ", "NewMyClient", "(id, token)"],
  ["c.", "GetBuildLog", "(ctx)"],
  ["c.", "UpdateBuildLog", "(ctx, …)"],
  ["c.", "PublishEntry", "(ctx, id, v)"],
] as const;
const EMBEDDED_ON = 1;
const FIRST_CALL = 5;
const METHODS = CODE.slice(FIRST_CALL).map(([, name]) => name);
const LONGEST = Math.max(...CODE.map((line) => line.join("").length));

/** Characters typed before each line; an end of line takes a moment too. */
const PAUSE = 3;
const lineLength = (i: number) => CODE[i].join("").length;
const startOf = (i: number): number =>
  i === 0 ? 0 : startOf(i - 1) + lineLength(i - 1) + PAUSE;
const TOTAL = startOf(CODE.length - 1) + lineLength(CODE.length - 1);

const drawCode = (
  ctx: CanvasRenderingContext2D,
  x: number,
  top: number,
  size: number,
  leading: number,
  typed: number,
  blink: boolean,
) => {
  CODE.forEach((parts, i) => {
    const y = top + leading * (i + 1);
    label(ctx, String(i + 1), x - 6, y, {
      color: "rgba(212, 212, 212, 0.35)",
      align: "right",
    });
    let left = typed - startOf(i);
    let at = x;
    parts.forEach((part, j) => {
      const text = part.slice(0, Math.max(0, left));
      left -= part.length;
      if (!text) return;
      label(ctx, text, at, y, { size, color: j === 1 ? INK.accent : INK.copy });
      at += textWidth(text, size);
    });
    const here = left < PAUSE && left > -lineLength(i) - 1;
    if (here && blink && typed < TOTAL) {
      ctx.fillStyle = INK.accent;
      ctx.fillRect(at + 1, y - size * 0.8, size * 0.5, size);
    }
  });
};

/** What came back from the call, under the method's name. */
const drawResult = (
  ctx: CanvasRenderingContext2D,
  method: number,
  [x, y, w, h]: readonly [number, number, number, number],
) => {
  if (method === 0) {
    ctx.fillStyle = "rgba(212, 212, 212, 0.4)";
    [0.8, 0.6, 0.7].forEach((share, i) => {
      const line = y + 30 + i * 9;
      if (line < y + h - 6) ctx.fillRect(x + 7, line, (w - 14) * share, 2);
    });
    return;
  }
  const [text, color] =
    method === 1 ? ["+ success", INK.warm] : ["published", INK.accent];
  if (h > 38) label(ctx, text, x + 7, y + 33, { color, max: w - 14 });
};

const draw: Draw = (ctx, w, h, t) => {
  const u = t % LOOP;
  const { side, top, right, bottom } = margins(w, h);
  const code = w * 0.56;
  const width = Math.max(92, w * 0.28);
  const x = right - width;
  const height = (bottom - top - 16) / METHODS.length;
  const size = clamp((code - 22) / (LONGEST * 0.6), 9, 13);
  const leading = (bottom - top) / (CODE.length + 0.7);
  const typed = Math.floor(clamp(u / TYPING) * TOTAL);
  const done = (i: number) => typed >= startOf(i) + lineLength(i);

  ctx.save();
  ctx.globalAlpha = 1 - ramp(u, LOOP - 0.6, LOOP);
  label(ctx, "YOUR SERVICE", side, top - 9);
  label(ctx, "GO-SERVICE-KIT", x, top - 9, { max: width });
  panel(ctx, side, top, code, bottom - top, {
    stroke: accent(0.28),
    fill: accent(0.02),
  });
  drawCode(ctx, side + 18, top, size, leading, typed, u % 1 < 0.6);

  METHODS.forEach((name, i) => {
    const y = top + i * (height + 8);
    const called = done(FIRST_CALL + i);
    const strength = called ? 1 : done(EMBEDDED_ON) ? 0.55 : 0.2;
    if (called)
      cable(
        ctx,
        side + code,
        top + leading * (FIRST_CALL + i + 1) - size * 0.3,
        x,
        y + height / 2,
        accent(0.55),
      );
    panel(ctx, x, y, width, height, {
      stroke: accent(strength),
      fill: called ? accent(0.1) : undefined,
    });
    label(ctx, name, x + 7, y + 17, {
      size: 11.5,
      color: called ? INK.text : `rgba(212, 212, 212, ${0.4 + strength * 0.4})`,
      max: width - 14,
    });
    if (called) drawResult(ctx, i, [x, y, width, height]);
  });
  ctx.restore();
};

export const loadKit = async (): Promise<Draw> => magnified(draw);
