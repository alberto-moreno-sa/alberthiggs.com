/** `t` in seconds, `w` and `h` in px */
export type Draw = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
) => void;

const NARROWEST = 300;

export const magnified =
  (draw: Draw): Draw =>
  (ctx, w, h, t) => {
    const by =
      w < NARROWEST
        ? w / NARROWEST
        : Math.min(1.5, Math.max(1, Math.min(w / 430, h / 300)));
    ctx.save();
    ctx.scale(by, by);
    draw(ctx, w / by, h / by, t);
    ctx.restore();
  };

export interface Preview {
  /** Text alternative. */
  description: string;
  caption: readonly [string, string];
  /** The moment shown under reduced motion. */
  still: number;
  load: () => Promise<Draw>;
}
