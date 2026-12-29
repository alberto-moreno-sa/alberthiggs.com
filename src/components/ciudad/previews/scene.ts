/**
 * previews/scene.ts — What a project's preview is.
 *
 * Not a screenshot: three of the five projects have no screen of their own.
 * Each preview is a short loop, drawn in the page's own line, that shows what
 * the project does.
 */

/** Draws the moment `t` (seconds since it began) in a box of `w` × `h` px. */
export type Draw = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
) => void;

/** The narrowest box a drawing is laid out for: the card of a 360 px phone. */
const NARROWEST = 300;

/**
 * The same drawing laid out for a card and magnified to fill a bigger frame,
 * so its small print grows with it instead of floating in empty boxes. In one
 * narrower than any it was laid out for it shrinks whole, and nothing lands on
 * top of anything.
 */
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
  /** What the loop shows, in words: the canvas's text alternative. */
  description: string;
  /** Under the frame: what is going on, and where it comes from. */
  caption: readonly [string, string];
  /** The moment that says the most, held under reduced motion. */
  still: number;
  /** The drawing and whatever it needs, fetched when it is about to be seen. */
  load: () => Promise<Draw>;
}
