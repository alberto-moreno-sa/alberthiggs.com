/**
 * previews/site.ts — alberthiggs.com: this page, walked station by station
 * on a computer and a phone at once. The pictures are real captures, stacked
 * one station under the other.
 */
import { INK, accent, clamp, label, ramp } from "./brush";
import type { Draw } from "./scene";
import desktopUrl from "./site-desktop.webp";
import phoneUrl from "./site-phone.webp";

/** Stations in each strip; the strips are cut in as many equal parts. */
const STOPS = 7;
/** Seconds a station holds, the last third of them spent moving on. */
const HOLD = 2.4;
const BAR = 20;

/** Which stop the loop is at, a fraction while it moves to the next. */
const stopAt = (t: number): number => {
  const k = (t / HOLD) % STOPS;
  const stop = Math.floor(k);
  return stop === STOPS - 1 ? stop : stop + ramp(k % 1, 0.62, 1);
};

const drawStrip = (
  ctx: CanvasRenderingContext2D,
  strip: HTMLImageElement,
  stop: number,
  [x, y, w, h]: readonly [number, number, number, number],
) => {
  const part = strip.height / STOPS;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(strip, 0, stop * part, strip.width, part, x, y, w, h);
  ctx.restore();
};

const drawBrowser = (
  ctx: CanvasRenderingContext2D,
  strip: HTMLImageElement,
  stop: number,
  [x, y, w, h]: readonly [number, number, number, number],
) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h + BAR, 6);
  ctx.fillStyle = INK.stage;
  ctx.fill();
  drawStrip(ctx, strip, stop, [x + 1, y + BAR, w - 2, h - 1]);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h + BAR, 6);
  ctx.strokeStyle = accent(0.45);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = accent(0.6);
  for (let dot = 0; dot < 3; dot++) {
    ctx.beginPath();
    ctx.arc(x + 12 + dot * 9, y + BAR / 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  label(ctx, "alberthiggs.com", x + w / 2, y + 13.5, { align: "center" });
};

export const siteScene =
  (strips: { desktop: HTMLImageElement; phone: HTMLImageElement }): Draw =>
  (ctx, w, h, t) => {
    const stop = stopAt(t);
    const bw = Math.min(w * 0.76, h * 0.8 * 1.6);
    const bh = bw * 0.625;
    const ph = Math.min(h * 0.84, bh * 1.14);
    const pw = (ph * 390) / 844;
    // The pair is centred as one: the phone overlaps the browser by a third.
    const x = (w - bw - pw * 0.62) / 2;
    const y = (h - bh - BAR - 12) / 2;
    const px = x + bw - pw * 0.38;
    const py = clamp(y + bh + BAR + 10 - ph, 8, h - ph - 8);

    drawBrowser(ctx, strips.desktop, stop, [x, y, bw, bh]);
    ctx.beginPath();
    ctx.roundRect(px - 5, py - 5, pw + 10, ph + 10, 12);
    ctx.fillStyle = INK.stage;
    ctx.fill();
    ctx.strokeStyle = accent(0.75);
    ctx.stroke();
    drawStrip(ctx, strips.phone, stop, [px, py, pw, ph]);

    for (let i = 0; i < STOPS; i++) {
      ctx.fillStyle = Math.round(stop) === i ? INK.accent : accent(0.25);
      ctx.fillRect(x + i * 14, y + bh + BAR + 8, 10, 2);
    }
  };

const picture = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load ${src}`));
    image.src = src;
  });

export const loadSite = async (): Promise<Draw> => {
  const [desktop, phone] = await Promise.all([
    picture(desktopUrl),
    picture(phoneUrl),
  ]);
  return siteScene({ desktop, phone });
};
